"""LIN master over an FTDI (or any) serial adapter + LIN transceiver.

Nur Lese-/Diagnose-Funktionen und das dokumentierte Löschen des Fehler-Logs.
Es ist bewusst KEIN Challenge-Response-Entriegeln aktiver Störungen enthalten.

Transport abstraction so the same logic runs against a real COM port (SerialTransport)
or the built-in simulator (sim.SimTransport) for testing.
"""
import time, struct

# ---------------------------------------------------------------- LIN helpers
def lin_pid(fid):
    """6-bit frame id -> protected id (adds 2 parity bits)."""
    b = lambda n: (fid >> n) & 1
    p0 = b(0) ^ b(1) ^ b(2) ^ b(4)
    p1 = 1 - (b(1) ^ b(3) ^ b(4) ^ b(5))
    return (fid & 0x3F) | (p0 << 6) | (p1 << 7)

def lin_checksum(data, pid=None):
    """Enhanced checksum when pid given (LIN 2.x), classic when pid is None."""
    s = pid if pid is not None else 0
    for x in data:
        s += x
        if s > 0xFF:
            s -= 0xFF
    return (~s) & 0xFF

def get_signal(data, offset, size):
    """Extract a little-endian, LSB-first signal from up to 8 data bytes."""
    raw = 0
    for i in range(len(data) - 1, -1, -1):
        raw = (raw << 8) | data[i]
    return (raw >> offset) & ((1 << size) - 1)

def set_signal(data, offset, size, value):
    raw = 0
    for i in range(len(data) - 1, -1, -1):
        raw = (raw << 8) | data[i]
    mask = ((1 << size) - 1) << offset
    raw = (raw & ~mask) | ((value << offset) & mask)
    for i in range(len(data)):
        data[i] = raw & 0xFF
        raw >>= 8

# ---------------------------------------------------------------- transports
class SerialTransport:
    """Real adapter via pyserial. Import of pyserial happens here, at runtime."""
    def __init__(self, port, baud=9600):
        import serial  # pyserial
        self.baud = baud
        # DTR/RTS vor dem Öffnen aus, damit am Adapter nichts ungewollt geschaltet wird
        self.ser = serial.Serial()
        self.ser.port = port
        self.ser.baudrate = baud
        self.ser.timeout = 0
        self.ser.write_timeout = 0.5
        self.ser.dtr = False
        self.ser.rts = False
        self.ser.open()
        try:
            self.ser.set_buffer_size(rx_size=64 * 1024, tx_size=64 * 1024)
        except Exception:
            pass

    def set_baud(self, baud):
        if baud != self.baud:
            self.baud = baud
            self.ser.baudrate = baud

    def flush_input(self):
        self.ser.reset_input_buffer()

    def write(self, b):
        self.ser.write(bytes(b))

    def send_break(self):
        # Break = >=13 dominant bits. Send 0x00 at half baud -> start bit + 8 zero
        # data bits + stop give a long dominant period that the slave reads as a break.
        # flush() kehrt zurück, sobald der Treiber das Byte hat – nicht, wenn es auf der Leitung ist. Ohne kurzes
        # Warten schaltet die Baudrate mitten im Break um (an einer Combi 2018 mit FT232R: 2 von 30 Antworten,
        # mit 0,5–2 ms Warten 30 von 30). Gewartet wird aktiv, weil sleep() unter Windows zu grob ist.
        base = self.baud
        self.ser.baudrate = base // 2
        self.ser.write(b'\x00')
        self.ser.flush()
        ende = time.perf_counter() + 0.001
        while time.perf_counter() < ende:
            pass
        self.ser.baudrate = base

    def read(self, n, timeout):
        end = time.time() + timeout
        buf = bytearray()
        while len(buf) < n and time.time() < end:
            chunk = self.ser.read(n - len(buf))
            if chunk:
                buf += chunk
            else:
                time.sleep(0.001)
        return bytes(buf)

    def close(self):
        try: self.ser.close()
        except Exception: pass

# ---------------------------------------------------------------- frame + master
class Frame:
    __slots__ = ('fid', 'data', 'ok')
    def __init__(self, fid, data, ok):
        self.fid = fid; self.data = data; self.ok = ok
    def __repr__(self):
        return f'Frame(0x{self.fid:02X}, {self.data.hex(" ") if self.data else "-"}, ok={self.ok})'

class LinError(Exception):
    pass

class LinMaster:
    def __init__(self, transport, baud=9600, enhanced=True, inter_byte_echo=0.3):
        self.t = transport
        self.baud = baud
        self.enhanced = enhanced
        self.t.set_baud(baud) if hasattr(self.t, 'set_baud') else None
        # time to transmit one byte (10 bits) plus margin, for echo reads
        self.byte_time = 10.0 / baud

    # ---- low level
    def _header(self, fid):
        self.t.flush_input()
        self.t.send_break()
        pid = lin_pid(fid)
        self.t.write(bytes([0x55, pid]))
        return pid

    def send_frame(self, fid, data):
        """Master transmits a full frame (master is publisher)."""
        data = bytes(data)
        pid = self._header(fid)
        cs = lin_checksum(data, pid if self.enhanced else None)
        self.t.write(data + bytes([cs]))
        # drain the echo (header 2 + data + checksum)
        n = 2 + len(data) + 1
        self.t.read(n, timeout=0.05 + n * self.byte_time * 3)

    def _read_after_header(self, pid, need, timeout):
        """Liest, bis nach dem Header-Echo (0x55, PID) `need` Bytes da sind.
        Ein Echo des Breaks davor (0x00 / Rahmenfehler) wird übersprungen."""
        raw = bytearray()
        end = time.time() + timeout
        while True:
            i = raw.find(bytes([0x55, pid]))
            if i >= 0 and len(raw) - i - 2 >= need:
                return bytes(raw[i + 2:i + 2 + need])
            rest = end - time.time()
            if rest <= 0:
                break
            c = self.t.read(1, timeout=rest)
            if not c:
                break
            raw += c
        i = raw.find(bytes([0x55, pid]))
        return bytes(raw[i + 2:]) if i >= 0 else b''

    def request_frame(self, fid, length, timeout=0.1):
        """Master sends header only, slave answers; returns Frame or None on timeout."""
        pid = self._header(fid)
        payload = self._read_after_header(pid, length + 1, timeout + (length + 4) * self.byte_time * 3)
        if len(payload) < length + 1:
            return None
        data = payload[:length]
        ok = payload[length] == lin_checksum(data, pid if self.enhanced else None)
        return Frame(fid, data, ok)

    # ---- diagnostic transport (MasterReq 0x3C / SlaveResp 0x3D), classic checksum
    MRF = 0x3C
    SRF = 0x3D

    def _diag_send(self, eight):
        eight = bytes(eight)
        assert len(eight) == 8
        pid = lin_pid(self.MRF)
        self.t.flush_input()
        self.t.send_break()
        self.t.write(bytes([0x55, pid]))
        cs = lin_checksum(eight, None)   # diagnostic frames use classic checksum
        self.t.write(eight + bytes([cs]))
        self._read_after_header(pid, 9, 0.05 + 12 * self.byte_time * 3)   # eigenes Echo abholen

    def _diag_recv(self, timeout=0.2):
        f = self.request_frame_classic(self.SRF, 8, timeout=timeout)
        return f

    def request_frame_classic(self, fid, length, timeout=0.2):
        pid = self._header(fid)
        payload = self._read_after_header(pid, length + 1, timeout + (length + 4) * self.byte_time * 3)
        if len(payload) < length + 1:
            return None
        data = payload[:length]
        ok = payload[length] == lin_checksum(data, None)
        return Frame(fid, data, ok)

    def diag_single(self, nad, sid, data=b'', want_reply=True, timeout=0.3):
        """Single-frame diagnostic request (PCI 0x0N). Returns SlaveResp Frame or None."""
        payload = bytes([sid]) + bytes(data)
        pci = 0x00 | (len(payload) & 0x0F)
        msg = bytes([nad, pci]) + payload
        msg = msg + bytes([0xFF] * (8 - len(msg)))
        self._diag_send(msg)
        if not want_reply:
            return None
        end = time.time() + timeout
        while time.time() < end:
            f = self._diag_recv(timeout=0.08)
            if f and f.data and f.data[0] == nad and (f.data[1] >> 4) != 0x1:
                # ignore "just header" (info byte) frames; accept a single/first frame
                return f
            time.sleep(0.005)
        return None

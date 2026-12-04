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
        self.ser = serial.Serial(port, baud, timeout=0, write_timeout=0.5)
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
        base = self.baud
        self.ser.baudrate = base // 2
        self.ser.write(b'\x00')
        self.ser.flush()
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

    def request_frame(self, fid, length, timeout=0.1):
        """Master sends header only, slave answers; returns Frame or None on timeout."""
        pid = self._header(fid)
        want = 2 + length + 1  # echo of header + slave's data + checksum
        raw = self.t.read(want, timeout=timeout + want * self.byte_time * 3)
        # strip the 2-byte header echo (0x55, pid) if present
        i = 0
        if len(raw) >= 2 and raw[0] == 0x55 and raw[1] == pid:
            i = 2
        payload = raw[i:]
        if len(payload) < length + 1:
            return None
        data = payload[:length]
        cs = payload[length]
        ok = cs == lin_checksum(data, pid if self.enhanced else None)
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
        self.t.read(11, timeout=0.05 + 11 * self.byte_time * 3)

    def _diag_recv(self, timeout=0.2):
        f = self.request_frame_classic(self.SRF, 8, timeout=timeout)
        return f

    def request_frame_classic(self, fid, length, timeout=0.2):
        pid = self._header(fid)
        want = 2 + length + 1
        raw = self.t.read(want, timeout=timeout + want * self.byte_time * 3)
        i = 2 if (len(raw) >= 2 and raw[0] == 0x55 and raw[1] == pid) else 0
        payload = raw[i:]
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

"""Simuliertes Gerät am LIN-Bus, um den Master ohne Hardware zu testen.

Arbeitet auf Byte-Ebene: echot alles, was der Master sendet (Eindraht-Bus), und hängt die
Antworten des Slaves an. So laufen Rahmen, Prüfsumme und Diagnose-Code von LinMaster genau
wie an einem echten Adapter.
"""
import linbus
from linbus import lin_pid, lin_checksum, set_signal
from profiles import PROFILE


class SimGeraet:
    """Hält Signalwerte und beantwortet Frames nach Profil sowie B2/B7-Anfragen."""
    def __init__(self, profil_name, fid, vid, nad=0x01):
        self.profil = PROFILE[profil_name]
        self.frames = {f['id']: f for f in self.profil['frames']}
        self.fid = fid; self.vid = vid; self.nad = nad
        self.values = {}           # schlüssel -> Rohwert
        self.enabled_ids = set()   # per B7 freigeschaltete Frame-IDs

    def set(self, key, roh):
        self.values[key] = roh

    def frame_response(self, fid):
        f = self.frames.get(fid)
        if not f:
            return None
        if f['diag'] and fid not in self.enabled_ids:
            return None
        data = bytearray(f['len'])
        for s in f['sig']:
            k, _n, off, bits = s[0], s[1], s[2], s[3]
            if (off + bits + 7) // 8 <= len(data):
                set_signal(data, off, bits, self.values.get(k, 0))
        return bytes(data)

    def diag_response(self, msg):
        nad, pci = msg[0], msg[1]
        if nad not in (self.nad, 0x7F):
            return None
        if (pci >> 4) != 0x0:
            return None
        sid = msg[2]
        if sid == 0xB2 and msg[3] == 0x00:      # Produkt-ID
            return bytes([self.nad, 0x06, 0xB2 + 0x40, 0x00,
                          self.fid & 0xFF, (self.fid >> 8) & 0xFF, self.vid, 0xFF])
        if sid == 0xB7:                         # Frame-IDs zuweisen -> Diagnose-Frames frei
            for p in msg[4:8]:
                if p not in (0x00, 0xFF, 0x80):
                    self.enabled_ids.add(p & 0x3F)
            return bytes([self.nad, 0x01, 0xB7 + 0x40] + [0xFF] * 5)
        return None


class SimTransport:
    """Byte-Transport auf ein SimGeraet. Gleiche Schnittstelle wie SerialTransport."""
    def __init__(self, geraet, baud=9600):
        self.geraet = geraet
        self.baud = baud
        self.rx = bytearray()
        self._pending_srf = None
        self._reset_frame()

    def _reset_frame(self):
        self.state = 'break'
        self.hdr = bytearray()
        self.master_buf = bytearray()

    def set_baud(self, b): self.baud = b
    def flush_input(self): self.rx.clear()

    def send_break(self):
        self._reset_frame()
        self.rx.append(0x00)           # Echo des Breaks (am echten Bus: 0x00 mit Rahmenfehler)
        self.state = 'header'

    def write(self, b):
        for byte in bytes(b):
            self.rx.append(byte)       # Echo (Eindraht-Bus)
            self._feed(byte)

    def _feed(self, byte):
        if self.state == 'header':
            self.hdr.append(byte)
            if len(self.hdr) == 2:
                if self.hdr[0] != 0x55:
                    self.state = 'idle'; return
                fid = self.hdr[1] & 0x3F
                if fid == linbus.LinMaster.MRF:
                    self.state = 'mrf'; self.master_buf = bytearray()
                elif fid == linbus.LinMaster.SRF:
                    resp = self._pending_srf
                    if resp:
                        self.rx += resp + bytes([lin_checksum(resp, None)])
                    self.state = 'idle'
                else:
                    data = self.geraet.frame_response(fid)
                    if data is not None:
                        self.rx += data + bytes([lin_checksum(data, lin_pid(fid))])
                    self.state = 'idle'
        elif self.state == 'mrf':
            self.master_buf.append(byte)
            if len(self.master_buf) == 9:
                self._pending_srf = self.geraet.diag_response(bytes(self.master_buf[:8]))
                self.state = 'idle'

    def read(self, n, timeout):
        out = bytes(self.rx[:n]); del self.rx[:n]
        return out

    def close(self): pass

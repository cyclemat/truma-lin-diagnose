"""Simuliertes Gerät am LIN-Bus, um den Master ohne Hardware zu testen.

Arbeitet auf Byte-Ebene: echot alles, was der Master sendet (Eindraht-Bus), und hängt die
Antworten des Slaves an. So laufen Rahmen, Prüfsumme und Diagnose-Code von LinMaster genau
wie an einem echten Adapter. Der Fehlerspeicher (B9/BA/BC bzw. Log-Dienst B2/BE) ist nach dem
Ablauf nachgebildet, den errorlog.py erwartet – das prüft den eigenen Code, nicht das echte Gerät.
"""
import linbus
from linbus import lin_pid, lin_checksum, set_signal
from profiles import PROFILE, FEHLERSPEICHER


class SimGeraet:
    """Hält Signalwerte und beantwortet Frames nach Profil sowie B2/B7/B9/BA/BC/BE-Anfragen.

    log=False: ein Gerät mit Log-Dienst verhält sich wie ältere Software (nur das 'ersatz'-Layout).
    """
    def __init__(self, profil_name, fid, vid, nad=0x01, b7_starts=None, log=True, platzhalter=True):
        self.profil = PROFILE[profil_name]
        self.frames = {f['id']: f for f in self.profil['frames']}
        self.fid = fid; self.vid = vid; self.nad = nad
        self.platzhalter = platzhalter   # False = antwortet nur auf Hersteller 0x4617 + eigene Geräte-ID (wie echte Combi)
        self.values = {}           # schlüssel -> Rohwert
        self.enabled_ids = set()   # per B7 freigeschaltete Frame-IDs
        self.b7_starts = b7_starts # None = jeder Startindex passt, sonst nur diese (ältere Geräte)
        mem = FEHLERSPEICHER.get(fid)
        self.log = None            # Log-Einträge (älteste zuerst), wenn das Gerät den Log-Dienst kann
        self.speicher = None       # Speicherabbild bei 'speicher'-Geräten
        self.mem = mem
        if mem and mem.get('art') == 'log':
            if log:
                self.log = []; self.log_basis = 7        # Index des ältesten Eintrags (Ringpuffer)
            else:
                self.mem = mem.get('ersatz')
        if self.mem and self.mem.get('art') != 'log':
            self.speicher = bytearray(b'\xff' * (self.mem['blocksize'] * self.mem['usedblocks']))
        self._ff = None            # offener First Frame einer mehrteiligen Anfrage
        self._loescht = False      # BE: erste Antwort „läuft noch“

    def set(self, key, roh):
        self.values[key] = roh

    def eintrag(self, nr, daten):
        """Legt Testdaten in Satz nr (ab 0) des Fehlerspeichers bzw. hängt einen Log-Eintrag an."""
        if self.log is not None:
            self.log.append(bytes(daten).ljust(self.mem['satz'], b'\x00'))
            return
        bs, satz = self.mem['blocksize'], self.mem['satz']
        je = max(1, bs // satz)
        a = (nr // je) * bs + (nr % je) * satz
        self.speicher[a:a + len(daten)] = bytes(daten)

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

    def _log_antwort(self, ff, cf):
        if self.log is None or ff[5:7] != bytes([0x17, 0x46]) or ff[7] != self.fid & 0xFF \
                or cf[2] != (self.fid >> 8) & 0xFF:
            return None
        cmd = cf[3]
        letzter = self.log_basis + len(self.log) - 1
        if cmd in (0x00, 0x10):
            v = len(self.log) if cmd == 0x00 else max(letzter, 0)
            return bytes([self.nad, 0x05, 0xF2]) + v.to_bytes(4, 'little') + b'\xff'
        if cmd == 0x20:
            i = int.from_bytes(bytes(cf[4:8]), 'little') - self.log_basis
            if not 0 <= i < len(self.log):
                return bytes([self.nad, 0x03, 0x7F, 0xB2, 0x04, 0xFF, 0xFF, 0xFF])
            d = self.log[i]
            ln = len(d) + 1
            out = [bytes([self.nad, 0x10 | (ln >> 8), ln & 0xFF, 0xF2]) + d[:4]]
            for k, j in enumerate(range(4, len(d), 6)):
                out.append(bytes([self.nad, 0x20 | ((k + 1) & 0x0F)]) + d[j:j + 6].ljust(6, b'\xff'))
            return out
        return None

    def diag_response(self, msg):
        """Antwort(en) auf eine MasterReq: None, eine 8-Byte-Antwort oder eine Liste von Antworten."""
        nad, pci = msg[0], msg[1]
        if nad not in (self.nad, 0x7F):
            return None
        art = pci >> 4
        if art == 0x1:                          # erster Teil: merken, BA quittieren
            self._ff = bytes(msg)
            if msg[3] == 0xBA and self.speicher is not None:
                return bytes([self.nad, 0x10, 0x0B, 0xBA + 0x40]) + bytes(msg[4:8])
            return None
        if art == 0x2:                          # Folgeteil
            ff, self._ff = self._ff, None
            if not ff:
                return None
            if ff[3] == 0xB2 and ff[4] == 0x25:
                return self._log_antwort(ff, msg)
            if self.speicher is None:
                return None
            addr = (msg[2] << 8) | msg[3]
            off = addr - self.mem['ba']
            if ff[3] == 0xBA:                   # lesen: Echo der Adresse, dann Daten ab Zähler 2
                n = (ff[6] << 8) | ff[7]
                d = bytes(self.speicher[off:off + n])
                return [bytes([self.nad, 0x21, msg[2], msg[3], msg[4], 0xFF, 0xFF, 0xFF])] + \
                       [bytes([self.nad, 0x20 | ((i // 6 + 2) & 0x0F)]) + d[i:i + 6].ljust(6, b'\xff')
                        for i in range(0, len(d), 6)]
            if ff[3] == 0xBC:                   # Block löschen
                bs = self.mem['blocksize']
                self.speicher[off:off + bs] = b'\xff' * bs
            return None
        sid = msg[2]
        if sid == 0xB2 and msg[3] == 0x00:      # Produkt-ID: F2, Hersteller, Geräte-ID, Variante
            lief, fkt = msg[4] | (msg[5] << 8), msg[6] | (msg[7] << 8)
            if self.platzhalter:
                passt = lief in (0x7FFF, 0x4617) and fkt in (0xFFFF, self.fid)
            else:                               # wie die echte Combi: nur Hersteller + eigene Geräte-ID
                passt = lief == 0x4617 and fkt == self.fid
            if passt:
                return bytes([self.nad, 0x06, 0xB2 + 0x40, 0x17, 0x46,
                              self.fid & 0xFF, (self.fid >> 8) & 0xFF, self.vid])
            return None
        if sid == 0xB7:                         # Frame-IDs zuweisen -> Diagnose-Frames frei
            if self.b7_starts is None or msg[3] in self.b7_starts:
                for p in msg[4:8]:
                    if p not in (0x00, 0xFF, 0x80):
                        self.enabled_ids.add(p & 0x3F)
            return bytes([self.nad, 0x01, 0xB7 + 0x40] + [0xFF] * 5)
        if sid == 0xB9 and self.speicher is not None:     # Speicherbereich wählen
            return bytes([self.nad, 0x02, 0xB9 + 0x40, msg[5]] + [0xFF] * 4)
        if sid == 0xBE and msg[3] == 0x25 and msg[4] == 0x10 and self.log is not None:   # Log löschen
            if not self._loescht:
                self._loescht = True
                self.log_basis += len(self.log); self.log = []
                return bytes([self.nad, 0x03, 0x7F, 0xBE, 0x02, 0xFF, 0xFF, 0xFF])
            self._loescht = False
            return bytes([self.nad, 0x01, 0xBE + 0x40] + [0xFF] * 5)
        return None


# Beispiel-Einträge für den simulierten Fehlerspeicher (physikalische Werte, neuester zuerst)
SIM_FEHLER = {
    'combi_alt': [
        dict(fehler_uc1=21, betriebszeit=1234.5, brennerstarts=5120, bordspannung=12.6, raum_soll=21,
             raum_ist=14.5, wasser_soll=60, wasser_ist=38.5, luft_ist=42),
        dict(fehler_uc1=34, fehler_uc3=17, betriebszeit=1180.25, brennerstarts=4990, bordspannung=10.4,
             raum_soll=20, raum_ist=19.5, wasser_soll=40, wasser_ist=40, luft_ist=30)],
    'combi_diesel_alt': [
        dict(fehlercode=122, fehler_brenner=33, betriebszeit=812.5, bordspannung=11.8, brenner_stufe=2,
             raum_soll=22, raum_ist=16, wasser_soll=60, wasser_ist=45, luft_ist=55),
        dict(fehlercode=48, betriebszeit=790, bordspannung=12.4, brenner_stufe=1, raum_soll=20, raum_ist=20,
             wasser_soll=40, wasser_ist=40, luft_ist=35)],
    'varioheat': [
        dict(fehler=12, betriebszeit=356.5, brennerstarts=2210, bordspannung=12.45, raum_soll=21, raum_ist=17.5,
             temp_raumfuehler=17.5, temp_luftfuehler=85, temp_fuehler3=120, geblaese_ist=2400),
        dict(fehler=5, betriebszeit=340, brennerstarts=2100, bordspannung=10.9, raum_soll=20, raum_ist=20,
             temp_raumfuehler=20, temp_luftfuehler=40, temp_fuehler3=60, geblaese_ist=0)],
    'aquago': [
        dict(betriebszeit=145.25, fehler=27, heizleistung_pz=100, durchfluss_roh=52, wasser_aus=58, wasser_ein=12.5,
             wasser_zirk=45, bordspannung=12.8, luefter_strom_roh=310, pumpe_strom_roh=820),
        dict(betriebszeit=130, fehler=9, heizleistung_pz=0, durchfluss_roh=0, wasser_aus=20, wasser_ein=18,
             wasser_zirk=19, bordspannung=12.2)],
    'combi_2018': [
        dict(fehler=301, satznummer=58, betriebszeit=2045.5, brennerstarts=18342, bordspannung=12.712, raum_soll=21,
             raum_ist=15.5, wasser_soll=60, wasser_ist=52.25, luft_ist=48, temp_verbrennung=210.5,
             temp_elektronik=35.5, brennluft_ist=3150),
        dict(fehler=517, satznummer=57, betriebszeit=1999, brennerstarts=18100, bordspannung=10.85, raum_soll=20,
             raum_ist=20, wasser_soll=40, wasser_ist=40, luft_ist=25, temp_verbrennung=30, temp_elektronik=28)],
    'combi_diesel_2018': [
        dict(fehler=402, satznummer=12, betriebszeit=410.5, bordspannung=12.5, raum_soll=22, raum_ist=14,
             wasser_soll=60, wasser_ist=35, luft_ist=60, temp_verbrennung=180, temp_flamme=380.5,
             temp_elektronik=31, brennluft_ist=4200),
        dict(fehler=521, satznummer=11, betriebszeit=398, bordspannung=11.1, raum_soll=20, raum_ist=19,
             wasser_soll=40, wasser_ist=40, luft_ist=22, temp_verbrennung=25, temp_flamme=24, temp_elektronik=25)],
    'klima': [
        dict(satznummer=9, fehler=21, fehler_detail=3, betriebszeit=95.5, versorgung_5v=5.01, versorgung_12v=12.2,
             raum_soll=21.85, raum_ist=26.85, temp_vereisung=-2.15, temp_elektronik=41.85, klima_modus=1,
             luefter_innen=3, luefter_aussen=2, kompressor=1),
        dict(satznummer=8, fehler=7, betriebszeit=80, versorgung_5v=4.99, versorgung_12v=11.8, raum_soll=21.85,
             raum_ist=23.85, temp_vereisung=10.85, temp_elektronik=35.85, klima_modus=2, luefter_innen=1)],
}


def beispiel_eintraege(mem):
    """Rohbytes der Beispiel-Einträge für ein Layout (neuester zuerst). Ohne Satzaufbau: Zählmuster."""
    import errorlog
    if mem.get('satzaufbau'):
        return [errorlog.kodiere(mem['satzaufbau'], w, mem['satz']) for w in SIM_FEHLER[mem['satzaufbau']]]
    return [bytes(range(1, mem['satz'] + 1)), bytes([0x12, 0x34] + [0x00] * (mem['satz'] - 2))]


def fuelle_beispiele(geraet):
    """Legt die Beispiel-Einträge in ein SimGeraet (Log: älteste zuerst anhängen)."""
    if not geraet.mem:
        return
    daten = beispiel_eintraege(geraet.mem)
    if geraet.log is not None:
        daten = list(reversed(daten))
    for i, d in enumerate(daten):
        geraet.eintrag(i, d)


class SimTransport:
    """Byte-Transport auf ein SimGeraet. Gleiche Schnittstelle wie SerialTransport."""
    def __init__(self, geraet, baud=9600):
        self.geraet = geraet
        self.baud = baud
        self.rx = bytearray()
        self.srf = []              # wartende Antworten für SlaveResp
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
                    if self.srf:
                        resp = self.srf.pop(0)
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
                r = self.geraet.diag_response(bytes(self.master_buf[:8]))
                if isinstance(r, list):
                    self.srf = list(r)
                else:                      # neue Anfrage verwirft alte Antworten
                    self.srf = [r] if r is not None else []
                self.state = 'idle'

    def read(self, n, timeout):
        out = bytes(self.rx[:n]); del self.rx[:n]
        return out

    def close(self): pass

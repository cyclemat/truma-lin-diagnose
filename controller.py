"""Sitzung: verbinden, Gerät erkennen, Live-Werte abfragen, aktive Fehler anzeigen.

Nur Lesen/Diagnose. Das Löschen des Fehlerspeichers nach einer Reparatur liegt in
errorlog.py (Beta). Ein Entriegeln aktiver Störungen (Challenge-Response) gibt es nicht.
"""
import threading, time
import linbus
from linbus import LinMaster
from devices import Decoder, GeraeteDB, profil_fuer_fid
from profiles import FREISCHALTUNG

# Simulierte Geräte: Profil, Geräte-ID, Varianten-ID, Startwerte (roh)
SIM_GERAETE = {
    'combi_alt_gas': ('combi_alt_gas', 0x0301, 0x02, dict(
        raum_ist=505, wasser_ist=700, bordspannung=128, fehler_uc3=17)),
    'combi_2018_gas': ('combi_2018_gas', 0x0340, 0x2B, dict(
        raum_ist=2930, wasser_ist=3130, bordspannung=132, fehler_hauptplatine=301,
        ats_temp=2980, cats_temp=2950, bordspannung_brenner=131)),
    'combi_2018_diesel': ('combi_2018_diesel', 0x0320, 0x23, dict(
        raum_ist=2930, wasser_ist=3130, bordspannung=126, fehler_hauptplatine=0,
        heizleistung=2000, luftdruck=1013, ats_temp=2980, brenner_temp=2950, bordspannung_brenner=125)),
}


class Session:
    def __init__(self):
        self.master = None
        self.transport = None
        self.decoder = None
        self.db = GeraeteDB()
        self.profile_name = None
        self.fid = self.vid = None
        self.models = []
        self.model = None
        self.nad = 0x01
        self.live = {}
        self.lock = threading.Lock()
        self.poller = None
        self.running = False
        self.diag_enabled = False
        self.log = []

    def _logline(self, s):
        self.log.append(f'{time.strftime("%H:%M:%S")}  {s}')
        self.log[:] = self.log[-200:]

    # ------------------------------------------------ verbinden
    def _reset(self):
        self.stop()
        if self.transport:
            try: self.transport.close()
            except Exception: pass
        self.decoder = None; self.profile_name = None
        self.fid = self.vid = None; self.models = []; self.model = None
        self.diag_enabled = False
        with self.lock:
            self.live = {}

    def connect_serial(self, port, baud=9600):
        self._reset()
        self.transport = linbus.SerialTransport(port, baud)
        self.master = LinMaster(self.transport, baud=baud, enhanced=True)
        self._logline(f'Serielle Verbindung {port} @ {baud}')

    def connect_sim(self, which='combi_2018_gas'):
        from sim import SimGeraet, SimTransport
        self._reset()
        profil, fid, vid, werte = SIM_GERAETE[which]
        self.sim = SimGeraet(profil, fid, vid)
        for k, v in werte.items():
            self.sim.set(k, v)
        self.transport = SimTransport(self.sim)
        self.master = LinMaster(self.transport, baud=9600, enhanced=True)
        self._logline(f'Simuliertes Gerät ({which})')

    # ------------------------------------------------ erkennen
    def detect(self):
        f = self.master.diag_single(self.nad, 0xB2, bytes([0x00, 0xFF, 0x7F, 0xFF, 0xFF]))
        if not f or len(f.data) < 7:
            self._logline('Keine Antwort auf Produkt-ID (B2)')
            return False
        self.fid = f.data[4] | (f.data[5] << 8)
        self.vid = f.data[6]
        self.models = self.db.modelle(self.fid, self.vid)
        self.model = self.models[0] if self.models else None
        name, prof = profil_fuer_fid(self.fid)
        self.profile_name = name
        self.decoder = Decoder(name) if name else None
        self._logline(f'Erkannt: Geräte-ID 0x{self.fid:04X} Variante 0x{self.vid:02X} -> '
                      f'{self.model or "unbekannt"}' + (f' ({name})' if name else ' (kein Profil – nur Erkennung)'))
        return True

    # ------------------------------------------------ Diagnose freischalten (B7)
    def enable_diag(self):
        seq = FREISCHALTUNG.get(self.profile_name)
        if seq:
            for start, pids in seq:
                self.master.diag_single(self.nad, 0xB7, bytes([start] + pids), want_reply=True, timeout=0.2)
                time.sleep(0.02)
            self._logline('Diagnose-Frames freigeschaltet (B7)')
        self.diag_enabled = True
        return True

    # ------------------------------------------------ abfragen
    def _poll_once(self):
        if not self.decoder:
            return
        for fid, f in self.decoder.frames.items():
            if f['diag'] and not self.diag_enabled:
                continue
            fr = self.master.request_frame(fid, f['len'], timeout=0.06)
            if not fr or not fr.ok:
                continue
            now = time.time()
            for s in self.decoder.decode_frame(fid, fr.data):
                s['ts'] = now
                with self.lock:
                    self.live[s['name']] = s

    def start_poll(self):
        if self.running:
            return
        self.running = True
        self.poller = threading.Thread(target=self._poll_loop, daemon=True)
        self.poller.start()

    def _poll_loop(self):
        while self.running:
            try:
                self._poll_once()
            except Exception as e:
                self._logline(f'Abfrage-Fehler: {e}')
            time.sleep(0.2)

    def stop(self):
        self.running = False

    # ------------------------------------------------ aktive Fehler
    def active_errors(self):
        if not self.decoder:
            return []
        out = []
        for k in self.decoder.fehler_signale():
            with self.lock:
                s = self.live.get(k)
            if not s or s['raw'] in (0, None):
                continue
            code = s['raw']
            out.append(dict(signal=s['label'], code=code, text=self.db.fehlertext(self.model, code)))
        return out

    def snapshot(self):
        with self.lock:
            live = {k: dict(v) for k, v in self.live.items()}
        return dict(
            connected=self.master is not None,
            fid=('0x%04X' % self.fid) if self.fid is not None else None,
            vid=('0x%02X' % self.vid) if self.vid is not None else None,
            model=self.model, models=self.models,
            profile=self.decoder.profil['name'] if self.decoder else None,
            diag_enabled=self.diag_enabled,
            local_db=self.db.lokal,
            live=live,
            errors=self.active_errors(),
            log=self.log[-40:],
        )

"""Sitzung: verbinden, Gerät erkennen, Live-Werte abfragen, aktive Fehler anzeigen, Fehlerspeicher.

Lesen/Diagnose sowie das Löschen des Fehlerspeichers nach einer Reparatur (errorlog.py, Beta).
Ein Entriegeln aktiver Störungen (Challenge-Response) gibt es nicht.
"""
import threading, time
import linbus
import errorlog
from linbus import LinMaster
from devices import Decoder, GeraeteDB, profil_fuer_fid
from profiles import FREISCHALTUNG, FREISCHALTUNG_ALT, FEHLERSPEICHER, PROFIL_FUER_FID

# Mögliche Geräteadressen (NAD): Heizungen/Warmwasser 0x01, Klimaanlagen 0x02
NADS = (0x01, 0x02)
LIEFERANT = 0x4617
BEKANNTE_FIDS = sorted(set(PROFIL_FUER_FID) | set(FEHLERSPEICHER))


def b2_anfragen():
    """Produkt-ID-Anfragen (B2, Kennung 0): erst mit Platzhaltern (LIN-Norm), dann mit Hersteller-ID –
    am echten Gerät antwortet die Combi nicht auf Platzhalter, nur auf ihre Hersteller-/Geräte-ID."""
    yield bytes([0x00, 0xFF, 0x7F, 0xFF, 0xFF])
    yield bytes([0x00, LIEFERANT & 0xFF, LIEFERANT >> 8, 0xFF, 0xFF])
    for fid in BEKANNTE_FIDS:
        yield bytes([0x00, LIEFERANT & 0xFF, LIEFERANT >> 8, fid & 0xFF, fid >> 8])


def produkt_id(f):
    """Antwort auf B2/0: [NAD, PCI, F2, Hersteller lo, hi, Geräte-ID lo, hi, Variante] -> (fid, vid) oder None."""
    d = f.data if f else None
    if not d or len(d) < 8 or d[2] != 0xB2 + 0x40:
        return None
    return d[5] | (d[6] << 8), d[7]

# Simulierte Geräte: Profil, Geräte-ID, Varianten-ID, Startwerte (roh), Adresse
SIM_GERAETE = {
    'combi_alt_gas': ('combi_alt_gas', 0x0301, 0x02, dict(
        raum_ist=505, wasser_ist=700, bordspannung=128, fehler_uc3=17), 0x01),
    'combi_2018_gas': ('combi_2018_gas', 0x0340, 0x2B, dict(
        raum_ist=2930, wasser_ist=3130, bordspannung=132, fehler_hauptplatine=301,
        ats_temp=2980, cats_temp=2950, bordspannung_brenner=131), 0x01),
    'combi_2018_diesel': ('combi_2018_diesel', 0x0320, 0x23, dict(
        raum_ist=2930, wasser_ist=3130, bordspannung=126, fehler_hauptplatine=0,
        heizleistung=2000, luftdruck=1013, ats_temp=2980, brenner_temp=2950, bordspannung_brenner=125), 0x01),
    'varioheat': ('varioheat', 0x0620, 0x02, dict(
        raum_ist=2940, raum_soll=2950, bordspannung=34037, brenner_aktiv=1, fenster_zu=1, flamme=1,
        geblaese_ist=2400, geblaese_soll=2400, temp_raumfuehler=2940, fehler_a=0), 0x01),
    'aquago': ('aquago', 0x0903, 0x02, dict(
        wasser_soll=3330, pumpe=1, betriebsart=2, wasserheizung=1, entkalken_rest=40,
        wasser_aus=3310, wasser_ein=2880, durchfluss=52, flamme=1, bordspannung=129, heizleistung=5500), 0x01),
    'aventa_k2': ('aventa_k2', 0x0C00, 0x01, dict(
        raum_ist=2990, raum_soll=2950, luefter_innen=2, klima_modus=5, kompressor=1, licht=0,
        klima_leistung=12, temp_ice_ein=2900, temp_ice_aus=2850), 0x02),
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
        self.bus = threading.Lock()      # ein Master, ein Bus: Abfrage und Fehlerspeicher nie gleichzeitig
        self.poller = None
        self.running = False
        self.diag_enabled = False
        self.log = []
        self.sim = None
        self.errlog = self._errlog_leer()

    @staticmethod
    def _errlog_leer():
        return dict(busy=False, op=None, progress=0.0, error=None, size=0, entries=[], raw=None, gelesen=False)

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
        self.diag_enabled = False; self.sim = None; self.nad = 0x01
        self.errlog = self._errlog_leer()
        with self.lock:
            self.live = {}

    def connect_serial(self, port, baud=9600):
        self._reset()
        self.transport = linbus.SerialTransport(port, baud)
        self.master = LinMaster(self.transport, baud=baud, enhanced=True)
        self._logline(f'Serielle Verbindung {port} @ {baud}')

    def connect_sim(self, which='combi_2018_gas'):
        from sim import SimGeraet, SimTransport, fuelle_beispiele
        self._reset()
        profil, fid, vid, werte, nad = SIM_GERAETE[which]
        self.sim = SimGeraet(profil, fid, vid, nad=nad)
        for k, v in werte.items():
            self.sim.set(k, v)
        fuelle_beispiele(self.sim)
        self.transport = SimTransport(self.sim)
        self.master = LinMaster(self.transport, baud=9600, enhanced=True)
        self._logline(f'Simuliertes Gerät ({which})')

    # ------------------------------------------------ erkennen
    def detect(self):
        pid = None
        with self.bus:
            self.master.t.send_break()      # schlafende Geräte wecken, dann kurz warten
            time.sleep(0.15)
            for anfrage in b2_anfragen():
                for nad in NADS:
                    pid = produkt_id(self.master.diag_single(nad, 0xB2, anfrage, timeout=0.2))
                    if pid:
                        self.nad = nad
                        break
                if pid:
                    break
        if not pid:
            self._logline('Keine Antwort auf Produkt-ID (B2)')
            return False
        self.fid, self.vid = pid
        self.models = self.db.modelle(self.fid, self.vid)
        self.model = self.models[0] if self.models else None
        name, prof = profil_fuer_fid(self.fid)
        self.profile_name = name
        self.decoder = Decoder(name) if name else None
        self._logline(f'Erkannt: Geräte-ID 0x{self.fid:04X} Variante 0x{self.vid:02X} Adresse 0x{self.nad:02X} -> '
                      f'{self.model or "unbekannt"}' + (f' ({name})' if name else ' (kein Profil – nur Erkennung)'))
        return True

    # ------------------------------------------------ Diagnose freischalten (B7)
    def _b7(self, seq):
        for start, pids in seq:
            self.master.diag_single(self.nad, 0xB7, bytes([start] + pids), want_reply=True, timeout=0.2)
            time.sleep(0.3)

    def _diag_antwortet(self):
        f = next((f for f in self.decoder.profil['frames'] if f['diag']), None) if self.decoder else None
        if not f:
            return True
        fr = self.master.request_frame(f['id'], f['len'], timeout=0.1)
        return fr is not None

    def enable_diag(self):
        seq = FREISCHALTUNG.get(self.profile_name)
        if seq:
            with self.bus:
                self._b7(seq)
                alt = FREISCHALTUNG_ALT.get(self.profile_name)
                if alt and not self._diag_antwortet():
                    self._logline('Keine Antwort – zweiter Versuch für ältere Geräte')
                    self._b7(alt)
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
            with self.bus:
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

    # ------------------------------------------------ Fehlerspeicher (Beta)
    @property
    def mem(self):
        return FEHLERSPEICHER.get(self.fid) if self.fid is not None else None

    def _eintrag_json(self, x):
        t = self.db.fehlertext(self.model, x['fehler']) if x['fehler'] else None
        return dict(nr=x['nr'], adresse=('0x%04X' % x['adresse']) if x['adresse'] is not None else None,
                    leer=x['leer'], hex=x['daten'].hex(' '), fehler=x['fehler'], stunden=x['stunden'],
                    werte=x['werte'], text=(t or {}).get('user'))

    def _errlog_job(self, op):
        e = self.errlog
        def prog(p): e['progress'] = round(p, 3)
        pause = 0 if self.sim else 1.0
        try:
            with self.bus:
                if op == 'read':
                    r = errorlog.lesen(self.master, self.fid, self.mem, self.nad, progress=prog, pause=pause)
                    raw = r['raw']
                    e['raw'] = raw; e['size'] = len(raw); e['gelesen'] = True
                    e['entries'] = [self._eintrag_json(x) for x in errorlog.eintraege(raw, r['mem'])]
                    self._logline(f'Fehlerspeicher gelesen: {len(raw)} Byte, '
                                  f'{sum(1 for x in e["entries"] if not x["leer"])} belegte Einträge')
                else:
                    errorlog.loeschen(self.master, self.fid, self.mem, self.nad, confirm=True,
                                      progress=prog, pause=pause)
                    e['raw'] = None; e['entries'] = []; e['size'] = 0; e['gelesen'] = False
                    self._logline('Fehlerspeicher gelöscht – zur Kontrolle neu lesen')
        except Exception as ex:
            e['error'] = str(ex)
            self._logline(f'Fehlerspeicher: {ex}')
        finally:
            e['busy'] = False

    def errlog_start(self, op, confirm=False):
        """op = 'read' oder 'clear' (clear nur mit confirm=True). Läuft im Hintergrund."""
        if not self.master or self.fid is None:
            raise RuntimeError('kein Gerät erkannt')
        if not self.mem:
            raise RuntimeError('für dieses Gerät ist kein Fehlerspeicher bekannt')
        if op == 'clear' and not confirm:
            raise RuntimeError('Löschen nur mit Bestätigung')
        if self.errlog['busy']:
            raise RuntimeError('läuft schon')
        self.errlog.update(busy=True, op=op, progress=0.0, error=None)
        threading.Thread(target=self._errlog_job, args=(op,), daemon=True).start()

    def snapshot(self):
        with self.lock:
            live = {k: dict(v) for k, v in self.live.items()}
        e = self.errlog
        return dict(
            connected=self.master is not None,
            fid=('0x%04X' % self.fid) if self.fid is not None else None,
            vid=('0x%02X' % self.vid) if self.vid is not None else None,
            nad='0x%02X' % self.nad,
            model=self.model, models=self.models,
            profile=self.decoder.profil['name'] if self.decoder else None,
            diag_enabled=self.diag_enabled,
            local_db=self.db.lokal,
            live=live,
            errors=self.active_errors(),
            errlog=dict(available=self.mem is not None, busy=e['busy'], op=e['op'], progress=e['progress'],
                        error=e['error'], size=e['size'], gelesen=e['gelesen'], entries=e['entries']),
            log=self.log[-40:],
        )

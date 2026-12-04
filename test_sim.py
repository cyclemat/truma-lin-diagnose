"""Tests von LIN-Master, Profilen und Erkennung gegen das simulierte Gerät."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from linbus import LinMaster, lin_pid, lin_checksum, get_signal, set_signal
from sim import SimGeraet, SimTransport
from devices import Decoder, GeraeteDB
from profiles import PROFILE, FREISCHALTUNG, FEHLERSPEICHER, geraetefamilie
from controller import Session

def check(name, cond):
    print(('PASS' if cond else 'FAIL'), name)
    assert cond, name

# ---- PID + Prüfsumme
check('pid(0x3C)=0x3C', lin_pid(0x3C) == 0x3C)
check('pid(0x3D)=0x7D', lin_pid(0x3D) == 0x7D)
check('pid(0x00)=0x80', lin_pid(0x00) == 0x80)
check('pid(0x01)=0xC1', lin_pid(0x01) == 0xC1)
d = bytes([0x55, 0x93, 0xE5, 0x38, 0x25, 0x1B, 0x00, 0x00])
check('checksum enhanced != classic', lin_checksum(d, lin_pid(0x11)) != lin_checksum(d, None))

buf = bytearray(8)
set_signal(buf, 12, 12, 0xABC)
check('set/get signal 12@12', get_signal(buf, 12, 12) == 0xABC)

# ---- Profile in sich stimmig: Signale passen in den Frame, keine Überlappung
for pname, p in PROFILE.items():
    for f in p['frames']:
        belegt = 0
        for s in f['sig']:
            off, bits = s[2], s[3]
            check(f'{pname} 0x{f["id"]:02X} {s[0]} passt in {f["len"]} Byte', off + bits <= f['len'] * 8)
            maske = ((1 << bits) - 1) << off
            check(f'{pname} 0x{f["id"]:02X} {s[0]} überlappt nicht', belegt & maske == 0)
            belegt |= maske

from profiles import PROFIL_FUER_FID, NAMEN_EN, FREISCHALTUNG_ALT
check('Fehlerspeicher für alle Profile', all(fid in FEHLERSPEICHER for fid in PROFIL_FUER_FID))
check('Englische Namen für alle Signale',
      all(s[0] in NAMEN_EN for p in PROFILE.values() for f in p['frames'] for s in f['sig']))
check('Freischaltung für alle Profile mit Diagnose-Frames',
      all(n in FREISCHALTUNG for n, p in PROFILE.items() if n != 'combi_alt_gas' and any(f['diag'] for f in p['frames'])))
check('Familie VarioHeat', geraetefamilie(0x0620) == 'VarioHeat')

db = GeraeteDB(path='gibt_es_nicht.json')   # ohne lokale Daten (wie im Repo)

# =========================================================== Combi Gas bis 2018
g = SimGeraet('combi_alt_gas', fid=0x0301, vid=0x02)
g.set('raum_ist', 505); g.set('wasser_ist', 700); g.set('fehler_uc3', 17); g.set('bordspannung', 128)
m = LinMaster(SimTransport(g), baud=9600, enhanced=True)
dec = Decoder('combi_alt_gas')

f = m.diag_single(0x01, 0xB2, bytes([0x00, 0xFF, 0x7F, 0xFF, 0xFF]))
check('B2 Produkt-ID beantwortet', f is not None and f.data[2] == 0xB2 + 0x40)
check('B2 Antwort: Hersteller 0x4617', f.data[3] == 0x17 and f.data[4] == 0x46)
fid = f.data[5] | (f.data[6] << 8)
check('Geräte-ID vom Bus = 0x0301', fid == 0x0301)
check('Familie ohne lokale Daten', db.modelle(fid) == ['Combi Gas (bis 2018)'])

fr = m.request_frame(0x1E, 8)
check('Frame 0x1E beantwortet', fr is not None and fr.ok)
s = {x['name']: x for x in dec.decode_frame(0x1E, fr.data)}
check('Fehler µC3 = 17', s['fehler_uc3']['raw'] == 17)

fr = m.request_frame(0x1F, 8)
s = {x['name']: x for x in dec.decode_frame(0x1F, fr.data)}
check('Wasser 40,0 °C', s['wasser_ist']['value'] == 40.0 and s['wasser_ist']['unit'] == '°C')

fr = m.request_frame(0x24, 8)
s = {x['name']: x for x in dec.decode_frame(0x24, fr.data)}
check('Bordspannung 12,8 V', s['bordspannung']['value'] == 12.8)

# =========================================================== Combi Gas ab 2018
g2 = SimGeraet('combi_2018_gas', fid=0x0340, vid=0x2B)
g2.set('fehler_hauptplatine', 301); g2.set('wasser_ist', 3130)
m2 = LinMaster(SimTransport(g2), baud=9600, enhanced=True)
dec2 = Decoder('combi_2018_gas')

check('2018: Diagnose-Frame vor Freischaltung stumm', m2.request_frame(0x37, 8, timeout=0.05) is None)
for start, pids in FREISCHALTUNG['combi_2018_gas']:
    m2.diag_single(0x01, 0xB7, bytes([start] + pids), want_reply=True, timeout=0.2)
for fid in (0x37, 0x38, 0x39, 0x3A, 0x3B):
    check(f'2018: Frame 0x{fid:02X} nach Freischaltung', m2.request_frame(fid, 8, timeout=0.1) is not None)
fr = m2.request_frame(0x37, 8)
s = {x['name']: x for x in dec2.decode_frame(0x37, fr.data)}
check('2018: Fehler Hauptplatine = 301', s['fehler_hauptplatine']['raw'] == 301)
fr = m2.request_frame(0x21, 8)
s = {x['name']: x for x in dec2.decode_frame(0x21, fr.data)}
check('2018: Wasser 40,0 °C', s['wasser_ist']['value'] == 40.0)
check('2018: Raum Rohwert 0 = -273,0 °C', s['raum_ist']['value'] == -273.0)

# =========================================================== Diesel ab 2018: Freischaltung
g3 = SimGeraet('combi_2018_diesel', fid=0x0320, vid=0x23)
m3 = LinMaster(SimTransport(g3), baud=9600, enhanced=True)
for start, pids in FREISCHALTUNG['combi_2018_diesel']:
    m3.diag_single(0x01, 0xB7, bytes([start] + pids), want_reply=True, timeout=0.2)
for f in PROFILE['combi_2018_diesel']['frames']:
    if f['diag']:
        check(f'Diesel: Frame 0x{f["id"]:02X} nach Freischaltung', m3.request_frame(f['id'], 8, timeout=0.1) is not None)

# =========================================================== Ablauf wie in der Oberfläche
import time
from controller import SIM_GERAETE
for which in SIM_GERAETE:
    se = Session(); se.db = db
    se.connect_sim(which)
    check(f'Sitzung {which}: erkannt', se.detect())
    se.enable_diag(); se._poll_once()
    snap = se.snapshot()
    check(f'Sitzung {which}: Live-Werte', len(snap['live']) > 5)
    diag = [f['id'] for f in PROFILE[se.profile_name]['frames'] if f['diag']]
    check(f'Sitzung {which}: Diagnose-Frames antworten',
          all(any(x[0] in snap['live'] for x in se.decoder.frames[i]['sig']) for i in diag))
    print('   ', snap['model'], '| Adresse', snap['nad'], '|', len(snap['live']), 'Werte | Fehler:',
          [(e['signal'], e['code']) for e in snap['errors']])

# Wie an der echten Combi (04.12.2026): keine Antwort auf Platzhalter, nur auf Hersteller + eigene Geräte-ID
from sim import SimGeraet as _SG0, SimTransport as _ST0
se = Session(); se.db = db
se.sim = _SG0('combi_2018_gas', 0x0340, 0x2B, platzhalter=False)
se.transport = _ST0(se.sim); se.master = LinMaster(se.transport, baud=9600, enhanced=True)
check('Erkennung ohne Platzhalter-Antwort (echte Combi)', se.detect() and se.fid == 0x0340 and se.vid == 0x2B)

# Klimaanlage antwortet auf Adresse 0x02
se = Session(); se.db = db; se.connect_sim('aventa_k2'); se.detect()
check('Aventa: Adresse 0x02 erkannt', se.nad == 0x02 and se.fid == 0x0C00)
s = se.snapshot()

# Werte mit Einheit
se = Session(); se.db = db; se.connect_sim('varioheat'); se.detect(); se.enable_diag(); se._poll_once()
lv = se.snapshot()['live']
check('VarioHeat: Raum 21,0 °C', lv['raum_ist']['value'] == 21.0 and lv['raum_ist']['unit'] == '°C')
check('VarioHeat: Bordspannung 12,7 V', abs(lv['bordspannung']['value'] - 12.7) < 0.001)
se = Session(); se.db = db; se.connect_sim('aquago'); se.detect(); se.enable_diag(); se._poll_once()
lv = se.snapshot()['live']
check('AquaGo: Durchfluss 5,2 l/min', lv['durchfluss']['value'] == 5.2 and lv['durchfluss']['unit'] == 'l/min')
check('AquaGo: Auslauf 58,0 °C', lv['wasser_aus']['value'] == 58.0)

# AquaGo älterer Art: Freischaltung erst im zweiten Versuch (Startindex 4)
from sim import SimGeraet as _SG, SimTransport as _ST
se = Session(); se.db = db
se.sim = _SG('aquago', 0x0903, 0x01, b7_starts={0x04}); se.sim.set('wasser_aus', 3310)
se.transport = _ST(se.sim); se.master = LinMaster(se.transport, baud=9600, enhanced=True)
se.detect(); se.enable_diag(); se._poll_once()
check('AquaGo alt: zweiter Freischaltversuch', 'wasser_aus' in se.snapshot()['live'])

# =========================================================== Fehlerspeicher (eigener Ablauf gegen die Simulation)
import errorlog
from sim import SIM_FEHLER, fuelle_beispiele
from profiles import FEHLER_SATZ
check('Satzaufbau für alle Layouts bekannt',
      all(m.get('satzaufbau') in FEHLER_SATZ for m in FEHLERSPEICHER.values() if m.get('satzaufbau')))
for name, s_ in FEHLER_SATZ.items():
    satz = next(m['satz'] for m in FEHLERSPEICHER.values() if m.get('satzaufbau') == name)
    check(f'Satzaufbau {name}: Felder passen in {satz} Byte',
          all(f[2] + {'u8': 1, 'u16': 2, 's16': 2, 'u32': 4, 'u24be': 3}[f[3]] <= satz for f in s_['felder']))
    check(f'Satzaufbau {name}: englische Namen', all(f[0] in NAMEN_EN for f in s_['felder']))

erwartet_fehler = {'combi_alt': [21, 34], 'combi_diesel_alt': [33, 48], 'varioheat': [12, 5], 'aquago': [27, 9],
                   'combi_2018': [301, 517], 'combi_diesel_2018': [402, 521], 'klima': [21, 7]}
for which in ('combi_alt_gas', 'combi_2018_gas', 'combi_2018_diesel', 'varioheat', 'aquago', 'aventa_k2'):
    se = Session(); se.db = db; se.connect_sim(which); se.detect()
    mem = FEHLERSPEICHER[se.fid]
    r = errorlog.lesen(se.master, se.fid, mem, se.nad, pause=0)
    ein = [e for e in errorlog.eintraege(r['raw'], r['mem']) if not e['leer']]
    sa = r['mem']['satzaufbau']
    check(f'Fehlerspeicher {which}: 2 belegte Einträge ({r["mem"]["art"]})', len(ein) == 2)
    check(f'Fehlerspeicher {which}: Fehler {erwartet_fehler[sa]}', [e['fehler'] for e in ein] == erwartet_fehler[sa])
    soll = SIM_FEHLER[sa][0]
    werte = {w['key']: w['value'] for w in ein[0]['werte']}
    check(f'Fehlerspeicher {which}: Werte entschlüsselt (Betriebszeit {soll["betriebszeit"]} h)',
          ein[0]['stunden'] == soll['betriebszeit'] and all(abs(werte[k] - v) < 0.006 for k, v in soll.items()
                                                            if k in werte))
    if mem['art'] == 'log':
        check(f'Fehlerspeicher {which}: neuester zuerst', ein[0]['stunden'] > ein[1]['stunden'])
    errorlog.loeschen(se.master, se.fid, mem, se.nad, confirm=True, pause=0)
    r = errorlog.lesen(se.master, se.fid, mem, se.nad, pause=0)
    check(f'Fehlerspeicher {which}: nach Löschen leer', all(e['leer'] for e in errorlog.eintraege(r['raw'], r['mem'])))

try:
    errorlog.loeschen(se.master, se.fid, FEHLERSPEICHER[se.fid], se.nad, pause=0)
    check('Löschen ohne Bestätigung abgelehnt', False)
except RuntimeError:
    check('Löschen ohne Bestätigung abgelehnt', True)

# Klimaanlage mit älterer Software: kein Log-Dienst -> Speicher-Layout (roh)
g = SimGeraet('aventa_k2', 0x0C00, 0x01, nad=0x02, log=False); fuelle_beispiele(g)
mk = LinMaster(SimTransport(g), baud=9600, enhanced=True)
r = errorlog.lesen(mk, 0x0C00, FEHLERSPEICHER[0x0C00], 0x02, pause=0)
ein = [e for e in errorlog.eintraege(r['raw'], r['mem']) if not e['leer']]
check('Klima alt: Ersatz-Layout gelesen (442 Byte, roh)', len(r['raw']) == 442 and len(ein) == 2 and ein[0]['fehler'] is None)

# Teil-Einträge (an echter Combi 2018 gesehen: ab Byte 48 nur 0xFF) -> diese Felder fehlen statt Unsinnswerte;
# ein einzelnes 0xFF (AquaGo-Leistung) bleibt gültig = 100 %
from sim import beispiel_eintraege
teil = bytearray(beispiel_eintraege(FEHLERSPEICHER[0x0340])[0]); teil[48:] = b'\xff' * (len(teil) - 48)
dt = errorlog.dekodiere(bytes(teil), 'combi_2018'); kt = {w['key'] for w in dt['werte']}
check('Teil-Eintrag: Felder aus dem FF-Bereich fehlen, Betriebszeit bleibt',
      'bordspannung' not in kt and 'raum_ist' not in kt and dt['stunden'] is not None)
da = {w['key']: w['value'] for w in errorlog.dekodiere(beispiel_eintraege(FEHLERSPEICHER[0x0903])[0], 'aquago')['werte']}
check('AquaGo: Leistung 0xFF = 100 %', da.get('heizleistung_pz') == 100)

# Combi ab 2018 mit Software 1.x (kein Log-Dienst): klare Meldung, kein Löschversuch über andere Wege
g = SimGeraet('combi_2018_gas', 0x0340, 0x2B, log=False)
mk = LinMaster(SimTransport(g), baud=9600, enhanced=True)
try:
    errorlog.lesen(mk, 0x0340, FEHLERSPEICHER[0x0340], 0x01, pause=0); check('Combi 2018 SW 1.x: Meldung', False)
except RuntimeError as ex:
    check('Combi 2018 SW 1.x: Meldung „noch nicht unterstützt“', 'nicht unterstützt' in str(ex))

# Über die Sitzung (Hintergrund wie in der Oberfläche)
se = Session(); se.db = db; se.connect_sim('combi_2018_gas'); se.detect(); se.start_poll()
se.errlog_start('read')
for _ in range(300):
    if not se.errlog['busy']: break
    time.sleep(0.05)
e = se.snapshot()['errlog']
check('Sitzung: Fehlerspeicher gelesen (neben laufender Abfrage)', e['gelesen'] and e['size'] == 256 and not e['error'])
check('Sitzung: 2 Einträge, Fehler 301 mit Werten', len(e['entries']) == 2 and e['entries'][0]['fehler'] == 301
      and len(e['entries'][0]['werte']) > 5)
try:
    se.errlog_start('clear'); check('Sitzung: Löschen ohne Bestätigung abgelehnt', False)
except RuntimeError:
    check('Sitzung: Löschen ohne Bestätigung abgelehnt', True)
se.errlog_start('clear', confirm=True)
for _ in range(300):
    if not se.errlog['busy']: break
    time.sleep(0.05)
check('Sitzung: gelöscht', not se.errlog['error'])
se.errlog_start('read')
for _ in range(300):
    if not se.errlog['busy']: break
    time.sleep(0.05)
e = se.snapshot()['errlog']
check('Sitzung: nach Löschen gelesen, leer', e['gelesen'] and e['entries'] == [] and not e['error'])
se.stop()

# =========================================================== Online-Version: Profile aktuell?
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools'))
import export_profile
check('docs/profile.js passt zu profiles.py (sonst: python tools/export_profile.py)',
      open(export_profile.ZIEL, encoding='utf-8').read() == export_profile.text())

# =========================================================== optional: lokale Truma-Daten
lokal = GeraeteDB()
if lokal.lokal:
    mod = next(x for x in lokal.modelle(0x0301, 0x02) if 'Combi 6' in x)
    et = lokal.fehlertext(mod, 17)
    check('lokal: Fehler 17 mit Text', et and et['user'])
    print('   lokal:', mod, '->', et['user'])
else:
    print('   (keine lokalen Truma-Daten – Fehlertext-Test übersprungen)')

print('\nALL TESTS PASSED')

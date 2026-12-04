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

check('Fehlerspeicher für alle Profile', all(fid in FEHLERSPEICHER for fid in (0x0301, 0x0340, 0x0320)))
check('Familie VarioHeat', geraetefamilie(0x0620) == 'VarioHeat')

db = GeraeteDB(path='gibt_es_nicht.json')   # ohne lokale Daten (wie im Repo)

# =========================================================== Combi Gas bis 2018
g = SimGeraet('combi_alt_gas', fid=0x0301, vid=0x02)
g.set('raum_ist', 505); g.set('wasser_ist', 700); g.set('fehler_uc3', 17); g.set('bordspannung', 128)
m = LinMaster(SimTransport(g), baud=9600, enhanced=True)
dec = Decoder('combi_alt_gas')

f = m.diag_single(0x01, 0xB2, bytes([0x00, 0xFF, 0x7F, 0xFF, 0xFF]))
check('B2 Produkt-ID beantwortet', f is not None and f.data[2] == 0xB2 + 0x40)
fid = f.data[4] | (f.data[5] << 8)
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
for which in ('combi_alt_gas', 'combi_2018_gas', 'combi_2018_diesel'):
    se = Session(); se.db = db
    se.connect_sim(which)
    check(f'Sitzung {which}: erkannt', se.detect())
    se.enable_diag(); se._poll_once()
    snap = se.snapshot()
    check(f'Sitzung {which}: Live-Werte', len(snap['live']) > 5)
    print('   ', snap['model'], '|', len(snap['live']), 'Werte | Fehler:', [(e['signal'], e['code']) for e in snap['errors']])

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

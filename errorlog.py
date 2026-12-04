"""Fehlerspeicher (Fehler-Log) auslesen, entschlüsseln und – nach einer Reparatur – löschen.  (Beta)

Zwei Wege, je nach Gerät (profiles.FEHLERSPEICHER, Feld 'art'):

  'speicher'  ältere Geräte (Combi bis 2018, alte Diesel-Combi, VarioHeat, AquaGo, ältere Klimaanlagen):
              Speicherdienste B9 (Bereich wählen), BA (lesen), BC (löschen). Beim Lesen quittiert das Gerät
              jeden Teil der Anfrage (erst den ersten Teil, dann ein Echo der Adresse); danach kommen die Daten.
  'log'       neuere Geräte (Combi und Diesel ab 2018, Klimaanlagen mit neuer Elektronik):
              Fehler-Log-Dienst über B2 (Anzahl, letzter Index, Eintrag lesen) und BE (alle Einträge löschen).
              Kennt ein Gerät den Dienst nicht, wird – falls hinterlegt – das 'ersatz'-Layout gelesen.

Beides ist das normale Protokoll für den Fehler-SPEICHER und hat NICHTS mit der Sperre für aktive Störungen
zu tun. Die wird hier weder angefasst noch umgangen. Wo ein Gerät das Löschen nur über diese Sperre
erlaubt (Combi ab 2018 mit Software 1.x), wird nicht gelöscht.

⚠️  WICHTIG:
  * Noch NICHT an echter Hardware geprüft. Zuerst nur LESEN und die Rohframes mitschneiden.
  * Löschen erst NACH einer erfolgreichen Reparatur. Es ersetzt keine Fehlersuche und ist kein Mittel,
    eine Störabschaltung an einer Gas-/Dieselheizung wegzudrücken.
"""
import math
import struct
import time
import linbus
from linbus import LinMaster
from profiles import FEHLER_SATZ

NAD_DEFAULT = 0x01
LIEFERANT = 0x4617      # Hersteller-ID am LIN-Bus (in den Diensten Little Endian)
LOG_KENNUNG = 0x25      # Kennung „Fehler-Log“ bei B2 (lesen) und BE (löschen)
LOG_ANZAHL, LOG_LETZTER, LOG_EINTRAG = 0x00, 0x10, 0x20     # Befehl << 4 | Log-Art 0 (Fehler-Log)
LOG_ALLE_LOESCHEN = 0x10


def groesse(mem):
    """Größe des Abbilds bei 'speicher'-Geräten (bei 'log' hängt sie von der Anzahl der Einträge ab)."""
    if mem.get('art') == 'log':
        return None
    return mem.get('groesse') or mem['blocksize'] * mem['usedblocks']


# ---------------------------------------------------------------- Bus-Hilfen
def _srf(master, nad, timeout=1.0):
    """Wartet auf eine Slave-Antwort (SlaveResp) dieses Geräts. Gibt die 8 Datenbytes zurück oder None."""
    ende = time.time() + timeout
    while True:
        f = master.request_frame_classic(LinMaster.SRF, 8, timeout=0.08)
        if f and f.ok and f.data and f.data[0] == nad:
            return bytes(f.data)
        if time.time() >= ende:
            return None
        time.sleep(0.005)


def _u32(b):
    return struct.unpack('<I', bytes(b[:4]).ljust(4, b'\x00'))[0]


# ---------------------------------------------------------------- 'speicher': B9 / BA / BC
def _bereich(master, nad, fid, mem_type, mode, versuche=5):
    """Dienst B9: Speicherbereich wählen (mode 0) bzw. abschließen (mode 1). Antwort nennt den Speichertyp."""
    for _ in range(versuche):
        f = master.diag_single(nad, 0xB9, bytes([fid & 0xFF, (fid >> 8) & 0xFF, mem_type & 0xFF, mode & 0xFF]),
                               want_reply=True, timeout=0.3)
        if f and f.data[1] >> 4 == 0 and f.data[2] == 0xB9 + 0x40 and f.data[3] == mem_type & 0xFF:
            return True
    return False


def _ba_block(master, nad, fid, mem_type, addr, n):
    """Ein Stück lesen (BA). Ablauf: B9, erster Teil -> Quittung, Adresse -> Echo, dann Daten ab Zähler 2."""
    if not _bereich(master, nad, fid, mem_type, 0):
        return None
    master._diag_send(bytes([nad, 0x10, 0x0B, 0xBA, fid & 0xFF, (fid >> 8) & 0xFF, (n >> 8) & 0xFF, n & 0xFF]))
    f = _srf(master, nad)
    if not f or f[1] >> 4 != 1 or f[3] != 0xBA + 0x40:
        return None
    a_hi, a_lo = (addr >> 8) & 0xFF, addr & 0xFF
    master._diag_send(bytes([nad, 0x21, a_hi, a_lo, 0x22, 0xFF, 0xFF, 0xFF]))
    f = _srf(master, nad)
    if not f or f[1] != 0x21 or f[2] != a_hi or f[3] != a_lo or f[4] != 0x22:
        return None
    out = bytearray()
    zaehler = 2
    while len(out) < n:
        f = _srf(master, nad)
        if not f or f[1] >> 4 != 2 or (f[1] & 0x0F) != zaehler % 16:
            return None
        out += f[2:8]
        zaehler += 1
    return bytes(out[:n])


def _speicher_lesen(master, fid, mem, nad, progress, pause):
    bs, used = mem['blocksize'], mem['usedblocks']
    out = bytearray()
    for b in range(used):
        addr = mem['ba'] + b * bs
        teil = None
        for _ in range(5):
            teil = _ba_block(master, nad, fid, mem['type'], addr, bs)
            if teil is not None:
                break
            time.sleep(pause)
        if teil is None:
            if not out:
                return None
            raise RuntimeError('Lesen bei Adresse 0x%04X abgebrochen' % addr)
        out += teil
        if progress:
            progress((b + 1) / used)
    return bytes(out[:groesse(mem)])


def _speicher_loeschen(master, fid, mem, nad, progress, pause):
    ba, bs, used = mem['ba'], mem['blocksize'], mem['usedblocks']
    if not _bereich(master, nad, fid, mem['type'], 0):
        raise RuntimeError('Gerät antwortet nicht auf die Speicherauswahl (B9)')
    for block in range(used):
        addr = ba + block * bs
        master._diag_send(bytes([nad, 0x10, 0x0B, 0xBC, fid & 0xFF, (fid >> 8) & 0xFF, 0x00, 0x01]))
        _srf(master, nad, timeout=0.2)        # Quittung, falls das Gerät eine schickt
        master._diag_send(bytes([nad, 0x21, (addr >> 8) & 0xFF, addr & 0xFF, 0xFF, 0xFF, 0xFF, 0xFF]))
        _srf(master, nad, timeout=0.2)
        if progress:
            progress((block + 1) / used)
        if pause:
            time.sleep(min(pause, 0.2))
    _bereich(master, nad, fid, mem['type'], 1)
    return True


# ---------------------------------------------------------------- 'log': B2 / BE
def _log_einmal(master, nad, fid, cmd, param=b''):
    """Eine Log-Anfrage. Ergebnis: Daten (bytes), b'' = Gerät meldet „noch nicht fertig“, None = Fehler."""
    p = bytes(param)
    master._diag_send(bytes([nad, 0x10, 7 + len(p), 0xB2, LOG_KENNUNG,
                             LIEFERANT & 0xFF, LIEFERANT >> 8, fid & 0xFF]))
    master._diag_send((bytes([nad, 0x21, (fid >> 8) & 0xFF, cmd]) + p).ljust(8, b'\xff'))
    f = _srf(master, nad)
    if not f:
        return None
    art = f[1] >> 4
    if art == 0:                                    # eine Antwort
        ln = f[1] & 0x0F
        if f[2] == 0xB2 + 0x40 and 1 <= ln <= 6:
            return bytes(f[3:3 + ln - 1])
        if f[2] == 0x7F and f[3] == 0xB2 and f[4] in (0x02, 0x03):
            return b''
        return None
    if art == 1 and f[3] == 0xB2 + 0x40:            # mehrteilige Antwort
        ln = ((f[1] & 0x0F) << 8) | f[2]
        out = bytearray(f[4:8])
        for i in range(math.ceil((ln - 4 - 1) / 6)):
            c = _srf(master, nad)
            if not c or c[1] >> 4 != 2 or (c[1] & 0x0F) != (i + 1) % 16:
                return None
            out += c[2:8]
        return bytes(out[:ln - 1])
    return None


def _log_anfrage(master, nad, fid, cmd, param=b'', pause=0.1):
    """Wiederholt, solange das Gerät „noch nicht fertig“ meldet (mind. 10 Versuche bzw. 5 s)."""
    start = time.time()
    n = 0
    stumm = 0
    while n < 10 or time.time() - start < 5.0:
        d = _log_einmal(master, nad, fid, cmd, param)
        if d is None:
            # An der echten Combi 2018 bleibt die erste Anfrage nach einer Ruhepause oft ohne Antwort -> wiederholen
            stumm += 1
            if stumm >= 3:
                return None
            time.sleep(pause)
            continue
        if d:
            return d
        n += 1
        time.sleep(pause)
    return None


def _log_anzahl(master, nad, fid, pause):
    d = _log_anfrage(master, nad, fid, LOG_ANZAHL, pause=pause)
    return None if d is None else _u32(d)


def _log_lesen(master, fid, mem, nad, progress, pause, anzahl):
    satz = mem['satz']
    if anzahl == 0:
        return b''
    d = _log_anfrage(master, nad, fid, LOG_LETZTER, pause=pause)
    if d is None:
        raise RuntimeError('Gerät nennt den letzten Eintrag nicht')
    letzter = _u32(d)
    erster = max(1, letzter - anzahl + 1)            # Einträge sind ab 1 nummeriert
    out = bytearray()
    for k, i in enumerate(range(letzter, erster - 1, -1)):          # neuester zuerst
        d = _log_anfrage(master, nad, fid, LOG_EINTRAG, struct.pack('<I', i), pause=pause)
        if d is None:
            raise RuntimeError('Eintrag %d nicht lesbar' % i)
        out += d[:satz].ljust(satz, b'\xff')
        if progress:
            progress((k + 1) / (letzter - erster + 1))
    return bytes(out)


def _log_loeschen(master, fid, mem, nad, progress, pause, frist=30.0):
    msg = bytes([nad, 0x03, 0xBE, LOG_KENNUNG, LOG_ALLE_LOESCHEN, 0xFF, 0xFF, 0xFF])
    start = time.time()
    while True:
        antwort = None
        for _ in range(5):
            master._diag_send(msg)
            f = _srf(master, nad)
            if f and f[1] >> 4 == 0 and f[2] == 0xBE + 0x40:
                antwort = 'fertig'; break
            if f and f[1] >> 4 == 0 and f[2] == 0x7F and f[3] == 0xBE and f[4] in (0x02, 0x03):
                antwort = 'laeuft'; break
            time.sleep(pause)
        if antwort is None:
            raise RuntimeError('Gerät hat das Löschen nicht angenommen')
        if progress:
            progress(min(0.9, (time.time() - start) / frist))
        if antwort == 'fertig':
            break
        if time.time() - start > frist:
            raise RuntimeError('Löschen dauert zu lange – bitte neu lesen und prüfen')
        time.sleep(min(pause * 3, 0.3) if pause else 0)
    # Kontrolle: Anzahl muss 0 sein
    start = time.time()
    while True:
        n = _log_anzahl(master, nad, fid, pause)
        if n == 0:
            if progress:
                progress(1.0)
            return True
        if time.time() - start > (10.0 if pause else 0.5):
            raise RuntimeError('Fehler-Log nach dem Löschen nicht leer – das Gerät löscht so nicht '
                               '(Combi ab 2018 mit Software 1.x: nur mit dem Hersteller-Werkzeug)')
        time.sleep(pause or 0.05)


# ---------------------------------------------------------------- öffentlich
def lesen(master, fid, mem, nad=NAD_DEFAULT, progress=None, pause=1.0):
    """Liest den Fehlerspeicher. Gibt dict(raw=bytes, mem=tatsächlich benutztes Layout) zurück.

    pause = Wartezeit zwischen Wiederholungen (am Gerät 1 s, in der Simulation 0).
    """
    if mem.get('art') == 'log':
        n = _log_anzahl(master, nad, fid, pause)
        if n is not None:
            return dict(raw=_log_lesen(master, fid, mem, nad, progress, pause, n), mem=mem)
        if not mem.get('ersatz'):
            raise RuntimeError('keine Antwort auf den Fehler-Log-Dienst (Combi ab 2018 mit Software 1.x '
                               'wird noch nicht unterstützt)')
        mem = mem['ersatz']
    raw = _speicher_lesen(master, fid, mem, nad, progress, pause)
    if raw is None:
        raise RuntimeError('keine Antwort vom Fehlerspeicher')
    return dict(raw=raw, mem=mem)


def loeschen(master, fid, mem, nad=NAD_DEFAULT, confirm=False, progress=None, pause=1.0):
    """Löscht das Fehler-LOG. NUR nach erfolgreicher Reparatur. confirm=True ist Pflicht."""
    if not confirm:
        raise RuntimeError('Löschen nur mit Bestätigung (nur nach Reparatur).')
    if mem.get('art') == 'log':
        if _log_anzahl(master, nad, fid, pause) is not None:
            return _log_loeschen(master, fid, mem, nad, progress, pause)
        if not mem.get('ersatz'):
            raise RuntimeError('keine Antwort auf den Fehler-Log-Dienst')
        mem = mem['ersatz']
    return _speicher_loeschen(master, fid, mem, nad, progress, pause)


# ---------------------------------------------------------------- Einträge und Entschlüsselung
_TYP = {'u8': (1, 'B'), 'u16': (2, 'H'), 's16': (2, 'h'), 'u32': (4, 'I')}


def _rohwert(d, off, typ, endian):
    """Rohwert eines Feldes; None, wenn außerhalb des Satzes oder ungültig (mehrbytige Felder ganz 0xFF – so füllt
    die Combi 2018 Teil-Einträge auf; ein einzelnes 0xFF kann gültig sein, z. B. AquaGo-Leistung 100 %)."""
    n = 3 if typ == 'u24be' else _TYP[typ][0]
    if off + n > len(d) or (n > 1 and all(b == 0xFF for b in d[off:off + n])):
        return None
    if typ == 'u24be':
        return (d[off] << 16) | (d[off + 1] << 8) | d[off + 2]
    c = _TYP[typ][1]
    return struct.unpack(('>' if endian == 'be' else '<') + c, bytes(d[off:off + n]))[0]


def dekodiere(daten, satzaufbau):
    """Entschlüsselt einen Satz. Returns dict(fehler, stunden, werte=[dict(key, name, value, unit)]) oder None."""
    s = FEHLER_SATZ.get(satzaufbau) if satzaufbau else None
    if not s:
        return None
    werte, roh = [], {}
    for key, name, off, typ, faktor, versatz, einheit in s['felder']:
        r = _rohwert(daten, off, typ, s['endian'])
        if r is None:
            continue
        roh[key] = r
        werte.append(dict(key=key, name=name, value=round(r * faktor + versatz, 2), unit=einheit))
    regel = s['fehler']
    if regel[0] == 'feld':
        fehler = roh.get(regel[1])
    elif regel[0] == 'gruppe':                      # Gruppe * 100 + Abschnitt, sonst zweite Stelle
        g, a, g2, a2 = regel[1:]
        fehler = daten[g] * 100 + daten[a] or daten[g2] * 100 + daten[a2]
    else:                                           # 'ersatz': Code X heißt „siehe anderes Feld“
        k, x, k2 = regel[1:]
        fehler = roh.get(k2) if roh.get(k) == x and roh.get(k2) else roh.get(k)
    stunden = next((w['value'] for w in werte if w['key'] == 'betriebszeit'), None)
    return dict(fehler=fehler, stunden=stunden, werte=werte)


def kodiere(satzaufbau, werte, satz):
    """Gegenstück zu dekodiere (für die Simulation): physikalische Werte -> Satz-Bytes."""
    s = FEHLER_SATZ[satzaufbau]
    d = bytearray(satz)
    for key, name, off, typ, faktor, versatz, einheit in s['felder']:
        if key not in werte:
            continue
        r = int(round((werte[key] - versatz) / faktor))
        if typ == 'u24be':
            d[off:off + 3] = bytes([(r >> 16) & 0xFF, (r >> 8) & 0xFF, r & 0xFF])
        else:
            n, c = _TYP[typ]
            d[off:off + n] = struct.pack(('>' if s['endian'] == 'be' else '<') + c, r)
    regel = s['fehler']
    if regel[0] == 'gruppe' and 'fehler' in werte:
        d[regel[1]], d[regel[2]] = divmod(werte['fehler'], 100)
    return bytes(d)


def eintraege(raw, mem):
    """Zerlegt das Abbild in Einträge und entschlüsselt sie (wo der Satzaufbau bekannt ist).

    'speicher': feste Satzlänge, Sätze laufen nicht über Blockgrenzen; leer = nur 0xFF bzw. 0x00.
    'log': Einträge hintereinander, neuester zuerst.
    Returns: Liste von dict(nr, adresse (int oder None), leer, daten, fehler, stunden, werte).
    """
    out = []
    if not raw:
        return out
    satz = mem['satz']
    if mem.get('art') == 'log':
        stellen = [(a, None) for a in range(0, len(raw) - satz + 1, satz)]
    else:
        bs = mem['blocksize']
        je = max(1, bs // satz)
        stellen = [(b0 + i * satz, mem['ba'] + b0 + i * satz)
                   for b0 in range(0, len(raw), bs) for i in range(je) if b0 + (i + 1) * satz <= len(raw)]
    for a, adresse in stellen:
        d = bytes(raw[a:a + satz])
        leer = all(x == 0xFF for x in d) or all(x == 0x00 for x in d)
        e = dict(nr=len(out) + 1, adresse=adresse, leer=leer, daten=d, fehler=None, stunden=None, werte=[])
        if not leer:
            e.update(dekodiere(d, mem.get('satzaufbau')) or {})
        out.append(e)
    return out


# ---------------------------------------------------------------- Kommandozeile
if __name__ == '__main__':
    import sys
    from profiles import FEHLERSPEICHER
    args = sys.argv[1:]
    print(__doc__)
    if len(args) < 3 or args[0] in ('-h', '--help'):
        print('Benutzung:')
        print('  python errorlog.py read  <COMx> <fid hex> [nad hex]           # Fehler-Log auslesen (sicher)')
        print('  python errorlog.py clear <COMx> <fid hex> CONFIRM [nad hex]   # Fehler-Log loeschen (nach Reparatur)')
        sys.exit(0)
    cmd, port, fid = args[0], args[1], int(args[2], 16)
    mem = FEHLERSPEICHER.get(fid)
    if not mem:
        print('Kein Speicher-Layout fuer Geraete-ID 0x%04X bekannt.' % fid); sys.exit(1)
    rest = [a for a in args[3:] if a != 'CONFIRM']
    nad = int(rest[0], 16) if rest else NAD_DEFAULT
    master = LinMaster(linbus.SerialTransport(port, 9600), baud=9600, enhanced=True)
    zeige = lambda p: print('  %.0f%%' % (p * 100), end='\r')
    if cmd == 'read':
        r = lesen(master, fid, mem, nad, progress=zeige)
        print('\nRoh (%d Byte):' % len(r['raw']))
        for e in eintraege(r['raw'], r['mem']):
            if e['leer']:
                continue
            print('  %2d  %s  Fehler %s  %s h' % (e['nr'], '0x%04X' % e['adresse'] if e['adresse'] is not None else '  -   ',
                                                e['fehler'], e['stunden']))
            for w in e['werte']:
                print('        %-28s %s %s' % (w['name'], w['value'], w['unit']))
            print('        roh: %s' % e['daten'].hex(' '))
    elif cmd == 'clear':
        if 'CONFIRM' not in args:
            print('Abbruch: zum Loeschen "CONFIRM" angeben.'); sys.exit(1)
        print('>>> Loesche Fehler-Log (nur nach erfolgreicher Reparatur!) ...')
        loeschen(master, fid, mem, nad, confirm=True, progress=zeige)
        print('\nFertig. Bitte neu lesen und pruefen, dass der Speicher leer ist.')

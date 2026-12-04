"""Fehlerspeicher (Fehler-Log) auslesen und – nach einer Reparatur – löschen.  (Beta)

Speicherdienste B9 (Bereich wählen), BA (lesen) und BC (löschen) über MasterReq/SlaveResp.
Das ist das normale Speicherprotokoll und hat NICHTS mit der Sperre für aktive Störungen
zu tun – die wird hier nicht angefasst.

⚠️  WICHTIG:
  * Der Ablauf ist rekonstruiert und noch NICHT an echter Hardware geprüft. Byte-Layout und
    Timing bitte am Gerät gegenprüfen (zuerst nur LESEN und die Rohframes mitschneiden).
  * Löschen erst NACH einer erfolgreichen Reparatur. Es ersetzt keine Fehlersuche. Niemals
    benutzen, um eine Störabschaltung an einer Gas-/Dieselheizung wegzudrücken.
"""
import time
import linbus
from linbus import LinMaster

NAD_DEFAULT = 0x01

def _mrf_set_mem(master, nad, fid, mem_type, mode):
    """Dienst B9: Speicherbereich wählen. Einzel-MRF (PCI 0x05)."""
    fidl, fidh = fid & 0xFF, (fid >> 8) & 0xFF
    payload = bytes([0xB9, fidl, fidh, mem_type & 0xFF, mode & 0xFF])  # 5 Byte
    return master.diag_single(nad, 0xB9, payload[1:], want_reply=True, timeout=0.3)

def _mrf_edu_ff(master, nad, subfn, arg):
    """First Frame (mehrteilige Nachricht) mit Dienst 0xBA lesen / 0xBC löschen."""
    total_len = {0xBA: 11, 0xBC: 11, 0xBE: 7}.get(subfn, 11)
    b = bytearray(8)
    b[0] = nad
    b[1] = 0x10 | ((total_len >> 8) & 0x0F)   # FF PCI high nibble = 1
    b[2] = total_len & 0xFF
    b[3] = subfn
    # bytes 4..7 depend on caller; filled by wrapper below
    return b

def read_error_memory(master, fid, mem_layout, nad=NAD_DEFAULT, progress=None):
    """Liest den Fehlerspeicher (Rohbytes). mem_layout aus profiles.FEHLERSPEICHER.

    Returns: bytes (das rohe Speicherabbild), oder None bei Timeout.
    REKONSTRUIERT – vor dem produktiven Einsatz an Hardware prüfen.
    """
    mem_type = mem_layout['type']
    ba = mem_layout['ba']
    length = mem_layout['blocksize'] * mem_layout['usedblocks']
    # 1) Bereich wählen
    _mrf_set_mem(master, nad, fid, mem_type, 0)
    # 2) First Frame: lesen (0xBA) mit Länge
    ff = _mrf_edu_ff(master, nad, 0xBA, length)
    ff[4] = fid & 0xFF; ff[5] = (fid >> 8) & 0xFF
    ff[6] = (length >> 8) & 0xFF; ff[7] = length & 0xFF
    master._diag_send(bytes(ff))
    # 3) Consecutive Frame: Startadresse
    cf = bytearray(8)
    cf[0] = nad; cf[1] = 0x21; cf[2] = (ba >> 8) & 0xFF; cf[3] = ba & 0xFF
    cf[4] = 0x22; cf[5] = cf[6] = cf[7] = 0xFF
    master._diag_send(bytes(cf))
    # 4) Datenframes über SlaveResp einsammeln
    out = bytearray()
    deadline = time.time() + 5.0
    while len(out) < length and time.time() < deadline:
        f = master.request_frame_classic(LinMaster.SRF, 8, timeout=0.2)
        if f and f.data and f.data[0] == nad and (f.data[1] & 0xF0) == 0x20:
            out += f.data[2:8]
            if progress: progress(min(1.0, len(out) / length))
        else:
            time.sleep(0.01)
    return bytes(out[:length]) if out else None

def erase_error_memory(master, fid, mem_layout, nad=NAD_DEFAULT, confirm=False, progress=None):
    """Löscht das Fehler-LOG. NUR nach erfolgreicher Reparatur.

    confirm=True ist Pflicht. REKONSTRUIERT – an Hardware verifizieren.
    """
    if not confirm:
        raise RuntimeError('erase_error_memory: confirm=True erforderlich (nur nach Reparatur).')
    mem_type = mem_layout['type']
    ba = mem_layout['ba']
    blocksize = mem_layout['blocksize']
    used = mem_layout['usedblocks']
    _mrf_set_mem(master, nad, fid, mem_type, 0)
    for block in range(1, used + 1):
        addr = ba + (block - 1) * blocksize
        # First Frame: löschen (0xBC), Anzahl=1
        ff = _mrf_edu_ff(master, nad, 0xBC, 1)
        ff[4] = fid & 0xFF; ff[5] = (fid >> 8) & 0xFF; ff[6] = 0x00; ff[7] = 0x01
        master._diag_send(bytes(ff))
        # Consecutive Frame: Blockadresse
        cf = bytearray(8)
        cf[0] = nad; cf[1] = 0x21; cf[2] = (addr >> 8) & 0xFF; cf[3] = addr & 0xFF
        cf[4] = 0xFF; cf[5] = cf[6] = cf[7] = 0xFF
        master._diag_send(bytes(cf))
        if progress: progress(block / used)
        time.sleep(0.2)
    # Bereich abschließen (mode=1)
    _mrf_set_mem(master, nad, fid, mem_type, 1)
    return True


# ---------------------------------------------------------------- CLI
if __name__ == '__main__':
    import sys
    from profiles import FEHLERSPEICHER
    args = sys.argv[1:]
    print(__doc__)
    if not args or args[0] in ('-h', '--help'):
        print('Benutzung:')
        print('  python errorlog.py read  <COMx> <fid hex>          # Fehler-Log auslesen (sicher)')
        print('  python errorlog.py clear <COMx> <fid hex> CONFIRM  # Fehler-Log loeschen (nach Reparatur)')
        sys.exit(0)
    cmd, port, fidhex = args[0], args[1], args[2]
    fid = int(fidhex, 16)
    mem = FEHLERSPEICHER.get(fid)
    if not mem:
        print('Kein Speicher-Layout fuer FID 0x%04X bekannt.' % fid); sys.exit(1)
    master = LinMaster(linbus.SerialTransport(port, 9600), baud=9600, enhanced=True)
    if cmd == 'read':
        data = read_error_memory(master, fid, mem, progress=lambda p: print('  %.0f%%' % (p*100), end='\r'))
        print('\nRoh (%d Byte):' % (len(data) if data else 0))
        if data: print(data.hex(' '))
    elif cmd == 'clear':
        if len(args) < 4 or args[3] != 'CONFIRM':
            print('Abbruch: zum Loeschen "CONFIRM" als letztes Argument angeben.'); sys.exit(1)
        print('>>> Loesche Fehler-Log (nur nach erfolgreicher Reparatur!) ...')
        erase_error_memory(master, fid, mem, confirm=True, progress=lambda p: print('  %.0f%%' % (p*100), end='\r'))
        print('\nFertig. Bitte am Geraet pruefen, dass der Speicher leer ist.')

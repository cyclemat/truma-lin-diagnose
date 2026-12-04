"""Signale dekodieren (nach den eigenen Profilen in profiles.py) und Gerätenamen/Fehlertexte.

Fehlertexte und genaue Modellnamen werden NICHT mitgeliefert. Liegt lokal eine eigene
Datenbank unter truma_daten/truma_db.json, wird sie zusätzlich genutzt (nie im Repo).
"""
import os, json
from linbus import get_signal
from profiles import PROFILE, PROFIL_FUER_FID, geraetefamilie

HERE = os.path.dirname(os.path.abspath(__file__))
LOKALE_DB = os.path.join(HERE, 'truma_daten', 'truma_db.json')


class Decoder:
    """Dekodiert Frame-Inhalte nach einem Profil in Werte mit Einheit."""
    def __init__(self, profil_name):
        self.profil_name = profil_name
        self.profil = PROFILE[profil_name]
        self.frames = {f['id']: f for f in self.profil['frames']}
        self.reihenfolge = {}
        for f in self.profil['frames']:
            for s in f['sig']:
                self.reihenfolge.setdefault(s[0], len(self.reihenfolge))

    @staticmethod
    def wert(sig, roh):
        k, name, off, bits, faktor, versatz, einheit, art = sig
        if art == 'bool':
            return ('an' if roh else 'aus'), ''
        if art in ('roh', 'fehler'):
            return roh, ''
        if bits >= 8 and roh >= (1 << bits) - 2:   # Endwerte = ungültig / nicht verfügbar
            return None, einheit
        return round(roh * faktor + versatz, 3), einheit

    def decode_frame(self, fid, data):
        f = self.frames.get(fid)
        out = []
        if not f:
            return out
        for sig in f['sig']:
            k, name, off, bits, *_rest = sig
            if (off + bits + 7) // 8 > len(data):
                continue
            roh = get_signal(data, off, bits)
            val, einheit = self.wert(sig, roh)
            out.append(dict(name=k, label=name, raw=roh, value=val, unit=einheit,
                            kind=sig[7], order=self.reihenfolge[k]))
        return out

    def fehler_signale(self):
        return [s[0] for f in self.profil['frames'] for s in f['sig'] if s[7] == 'fehler']


class GeraeteDB:
    """Gerätefamilie aus der Geräte-ID; optional genaue Modelle + Fehlertexte aus lokaler Datei."""
    def __init__(self, path=LOKALE_DB):
        self.d = None
        if os.path.exists(path):
            try:
                self.d = json.load(open(path, encoding='utf-8'))
            except Exception:
                self.d = None
        self.err = {}
        if self.d:
            for p in self.d.get('products', []):
                m = {}
                for e in p.get('errors', []):
                    m.setdefault(e['code'], e)
                self.err[p['name']] = m

    @property
    def lokal(self):
        return self.d is not None

    def modelle(self, fid, vid=None):
        """Liste möglicher Modellnamen. Ohne lokale Daten nur die Gerätefamilie."""
        if self.d:
            key = '0x%04X' % fid
            vids = '0x%02X' % vid if vid is not None else None
            out = []
            for c in self.d.get('fid_map', {}).get(key, []):
                if vids and c.get('vid') and c['vid'].lower() != vids.lower():
                    continue
                if c['model'] not in out:
                    out.append(c['model'])
            if out:
                return out
        fam = geraetefamilie(fid)
        return [fam] if fam else []

    def fehlertext(self, modell, code):
        """Fehlertext nur mit lokalen Daten, sonst None."""
        e = self.err.get(modell, {}).get(code) if modell else None
        if not e:
            return None
        return dict(
            code=code,
            kind='Warnung' if e.get('severity') == 1 else 'Fehler',
            user=e.get('user_de') or e.get('user_en'),
            service=e.get('service_de') or e.get('service_en'),
            userhints=[h for h in (e.get('userhints_de') or []) if h],
            servicehints=[h for h in (e.get('servicehints_de') or []) if h],
        )


def profil_fuer_fid(fid):
    name = PROFIL_FUER_FID.get(fid)
    return name, (PROFILE[name] if name else None)

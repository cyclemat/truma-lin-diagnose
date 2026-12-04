"""Erzeugt docs/profile.js (für die Online-Version) aus profiles.py.

Aufruf: python tools/export_profile.py
Die Profile werden nur in profiles.py gepflegt; test_sim.py prüft, dass beide gleich sind.
"""
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
import profiles

ZIEL = os.path.join(HERE, 'docs', 'profile.js')

def daten():
    return dict(
        profile={k: dict(name=p['name'], gen=p['gen'], frames=[
            dict(id=f['id'], len=f['len'], diag=f['diag'], sig=[list(s) for s in f['sig']])
            for f in p['frames']]) for k, p in profiles.PROFILE.items()},
        profilFuerFid={str(k): v for k, v in profiles.PROFIL_FUER_FID.items()},
        freischaltung={k: [[a, b] for a, b in v] for k, v in profiles.FREISCHALTUNG.items()},
        familien=[list(x) for x in profiles.FAMILIEN],
        namenEn=profiles.NAMEN_EN,
        familienEn=profiles.FAMILIEN_EN,
        profilNameEn={k: profiles.FAMILIEN_EN.get(p['name'], p['name']) for k, p in profiles.PROFILE.items()},
    )

def text():
    return ('// AUTOMATISCH ERZEUGT aus profiles.py (python tools/export_profile.py) – nicht von Hand ändern.\n'
            'const LIN_PROFILE = ' + json.dumps(daten(), ensure_ascii=False, indent=1) + ';\n')

if __name__ == '__main__':
    with open(ZIEL, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text())
    print('geschrieben:', ZIEL)

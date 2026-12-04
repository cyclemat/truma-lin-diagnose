"""Erzeugt docs/bilder/rj12_truma.svg – Belegung der RJ12-Buchse am Truma-LIN-Bus (Stil wie die LIN-Bilder).

Aufruf: python tools/make_rj12_svg.py [zieldatei]
"""
import os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZIEL = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'docs', 'bilder', 'rj12_truma.svg')

BG, CARD, LINE, TX, TX2, TX3 = '#0F1215', '#181D22', '#272E36', '#E9EDF1', '#8D97A2', '#5E6873'
ORANGE, RED, GOLD = '#F3A43B', '#FF6A5C', '#D9B44A'

o = []
def t(x, y, s, size=13.5, fill=TX, weight=None, anchor='start'):
    w = f' font-weight="{weight}"' if weight else ''
    s = s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    o.append(f'<text x="{x}" y="{y}" fill="{fill}" font-size="{size}"{w} text-anchor="{anchor}">{s}</text>')
def r(x, y, w, h, fill=CARD, stroke=LINE, rx=14, sw=2, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

W, H = 1000, 560
o.append(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" '
         'font-family="Inter, Segoe UI, Arial, sans-serif">')
o.append(f'<rect width="{W}" height="{H}" rx="18" fill="{BG}"/>')
t(24, 38, 'Truma RJ12 (6P6C) am LIN-Bus · RJ12 pinout on the Truma LIN bus', 19, TX, 700)

# ---------------------------------------------------------------- Stecker (Blick auf die Kontakte)
r(24, 60, 400, 330)
t(44, 88, 'Stecker – Blick auf die Kontakte', 15, TX, 700)
t(44, 108, 'plug – looking at the contacts', 12.5, TX2)
px, py, pw, ph = 104, 130, 240, 150           # Steckerkörper
o.append(f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" rx="8" fill="#2A3038" stroke="#46505B" stroke-width="2"/>')
o.append(f'<rect x="{px + 70}" y="{py + ph}" width="100" height="70" rx="6" fill="#20262D" stroke="#46505B" stroke-width="2"/>')  # Kabel
t(px + 120, py + ph + 42, 'Kabel · cable', 12, TX2, anchor='middle')
cw, gap = 22, 14
x0 = px + (pw - (6 * cw + 5 * gap)) / 2
farbe = {3: ORANGE, 5: '#C9D1D9'}
for i in range(6):
    n = i + 1
    x = x0 + i * (cw + gap)
    f = farbe.get(n, GOLD)
    o.append(f'<rect x="{x:.1f}" y="{py + 14}" width="{cw}" height="56" rx="3" fill="{f}" stroke="#8A7330" stroke-width="1"/>')
    t(round(x + cw / 2, 1), py + 98, str(n), 15, TX if n not in farbe else farbe[n], 700, 'middle')
t(px + pw / 2, py + 128, 'Rastnase hinten · latch at the back', 12, TX2, anchor='middle')
t(44, 384, 'Pin 1 links: Kontakte zu dir, Rastnase weg von dir, Kabel nach unten.', 12, TX2)

# ---------------------------------------------------------------- Belegung
r(444, 60, 532, 330)
t(464, 88, 'Belegung · pinout', 15, TX, 700)
zeilen = [
    (1, '–', 'nicht anschließen · do not connect', TX3),
    (2, '–', 'nicht anschließen · do not connect', TX3),
    (3, 'LIN', 'an LIN am Transceiver · to transceiver LIN', ORANGE),
    (4, '–', 'nicht anschließen · do not connect', TX3),
    (5, 'Masse / GND', 'an GND am Transceiver · to transceiver GND', '#C9D1D9'),
    (6, '–', 'nicht anschließen · do not connect', TX3),
]
for i, (n, name, txt, c) in enumerate(zeilen):
    y = 126 + i * 40
    o.append(f'<circle cx="482" cy="{y - 5}" r="13" fill="{c if c != TX3 else "#2A3038"}" stroke="{LINE}" stroke-width="2"/>')
    t(482, y, str(n), 13, '#1E1206' if c != TX3 else TX2, 700, 'middle')
    t(508, y, name, 14, c if c != TX3 else TX2, 700)
    t(620, y, txt, 12.5, TX2 if c == TX3 else TX)
t(464, 372, 'Keine 12 V an der Buchse – den Transceiver aus dem Bordnetz versorgen (mit Sicherung).', 12, ORANGE)

# ---------------------------------------------------------------- Hinweise
r(24, 410, 466, 120, stroke=RED, dash='7 5')
t(44, 438, 'Vorsicht: gedrehte Kabel', 15, RED, 700)
t(44, 462, 'Viele Telefon-RJ12-Kabel sind gedreht: Pin n wird am anderen', 12.5, TX)
t(44, 481, 'Ende zu Pin 7−n. Dann liegt dort LIN auf Pin 4, Masse auf Pin 2.', 12.5, TX)
t(44, 506, 'reversed cables swap pin n to 7−n – use 1:1 cables or measure', 12, TX2)

r(510, 410, 466, 120)
t(530, 438, 'Vor dem Anschließen messen · measure first', 15, TX, 700)
t(530, 462, 'Pin 5 ↔ Karosserie: Durchgang (Masse).', 12.5, TX)
t(530, 481, 'Pin 3 ↔ Pin 5: etwa Bordspannung in Ruhe, schwankt bei Verkehr.', 12.5, TX)
t(530, 506, 'Alles andere: nicht belegt bzw. unbekannt – frei lassen.', 12, TX2)

o.append('</svg>')
with open(ZIEL, 'w', encoding='utf-8', newline='\n') as f:
    f.write('\n'.join(o) + '\n')
print('geschrieben:', ZIEL)

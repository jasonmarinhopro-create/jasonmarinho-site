#!/usr/bin/env python3
"""Marque Guidhôte (13/12/2026) : icône et logo complet en SVG.

Icône (fichiers de Jason) : anneau surmonté d'un toit doré.
Logo : icône à gauche, « Guidhôte » à droite en Jost SemiBold (600) converti
en tracés ; l'accent du « ô » est un toit doré aux pointes nettes, de la même
épaisseur que les lettres. Hauteur du texte (capitale) : moitié de l'icône,
centré verticalement sur elle.
Sortie : deploy/guidhote/marque/svg/. Dépendances : pip install fonttools uharfbuzz
"""
import os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
FONT = os.path.join(ROOT, 'scripts', 'marque', 'Jost-SemiBold.ttf')
OUT = os.path.join(HERE, 'svg')
GOLD = '#F2BE3D'
VARIANTS = {'clair': '#004C3F', 'sombre': '#F1EFE6', 'blanc': '#FFFFFF'}
TEXT = 'Guidhote'
O_INDEX = 5

def fmt(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')

# Icône : cadre d'origine 10 0 40 57.5
def icone(color):
    return (f'<path d="M14 18.25 L30 6.25 L46 18.25" fill="none" stroke="{GOLD}" stroke-width="9" '
            f'stroke-linejoin="miter" stroke-miterlimit="12"/>'
            f'<circle cx="30" cy="38" r="14" fill="none" stroke="{color}" stroke-width="9"/>')
# Contour visible de l'icône (anneau 11.5..48.5 ; toit jusqu'à y≈0.6)
I_X0, I_Y0, I_X1, I_Y1 = 11.3, 0.6, 48.7, 56.5
I_H = I_Y1 - I_Y0

font = TTFont(FONT)
UPM = font['head'].unitsPerEm
CAP = font['OS/2'].sCapHeight
XH = font['OS/2'].sxHeight
gs = font.getGlyphSet()
hbf = hb.Font(hb.Face(hb.Blob.from_file_path(FONT)))

def bounds_of(name):
    b = BoundsPen(gs); gs[name].draw(b); return b.bounds

# Épaisseur des lettres : largeur du fût du « l »
lb = bounds_of(font.getBestCmap()[ord('l')])
STEM = lb[2] - lb[0]

def wordmark(cap_h, x0, baseline):
    s = cap_h / CAP
    buf = hb.Buffer(); buf.add_str(TEXT); buf.guess_segment_properties()
    hb.shape(hbf, buf, {'kern': True})
    pen = SVGPathPen(gs, ntos=fmt); bp = BoundsPen(gs)
    x = 0.0; o_box = None
    for k, (info, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
        name = font.getGlyphName(info.codepoint)
        t = (s, 0, 0, -s, x0 + (x + pos.x_offset) * s, baseline - pos.y_offset * s)
        gs[name].draw(TransformPen(pen, t)); gs[name].draw(TransformPen(bp, t))
        if k == O_INDEX:
            b = bounds_of(name)
            o_box = (x0 + (x + b[0]) * s, x0 + (x + b[2]) * s)
        x += pos.x_advance
    # Toit doré au-dessus du « o » : même épaisseur que les lettres, pointes nettes
    sw = STEM * s
    ox0, ox1 = o_box
    w = (ox1 - ox0) * 0.98
    cx = (ox0 + ox1) / 2
    h = w * 12 / 32                      # proportions du toit de l'icône
    y_base = baseline - XH * s - sw * 1.15  # ligne des pointes basses (axe du trait)
    roof = (f'<path d="M{fmt(cx - w / 2)} {fmt(y_base)} L{fmt(cx)} {fmt(y_base - h)} '
            f'L{fmt(cx + w / 2)} {fmt(y_base)}" fill="none" stroke="{GOLD}" stroke-width="{fmt(sw)}" '
            f'stroke-linejoin="miter" stroke-miterlimit="12"/>')
    top = y_base - h - sw * 0.5 / (32 / (32**2 + 12**2) ** 0.5)  # pointe de l'onglet
    return pen.getCommands(), bp.bounds, roof, top

def svg(view, body, label, scale=4):
    x, y, w, h = view
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(x)} {fmt(y)} {fmt(w)} {fmt(h)}" '
            f'width="{fmt(w * scale)}" height="{fmt(h * scale)}" role="img" aria-label="{label}">'
            f'<title>{label}</title>{body}</svg>\n')

os.makedirs(OUT, exist_ok=True)
def write(name, content):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        f.write(content)

for v, color in VARIANTS.items():
    write(f'guidhote-icone-{v}.svg', svg((10, 0, 40, 57.5), icone(color), 'Guidhôte', 8))
    cap = I_H * 0.5
    cy = (I_Y0 + I_Y1) / 2
    d, (bx0, by0, bx1, by1), roof, top = wordmark(cap, I_X1 + I_H * 0.28, cy + cap / 2)
    pad = 1
    x0, y0 = I_X0 - pad, min(I_Y0, by0, top) - pad
    x1, y1 = max(I_X1, bx1) + pad, max(I_Y1, by1) + pad
    body = icone(color) + f'<path fill="{color}" d="{d}"/>' + roof
    write(f'guidhote-logo-{v}.svg', svg((x0, y0, x1 - x0, y1 - y0), body, 'Guidhôte'))
    # Texte seul (sans icône), pour les petites places
    d, (bx0, by0, bx1, by1), roof, top = wordmark(cap, 0, cap)
    x0, y0, x1, y1 = bx0 - pad, min(by0, top) - pad, bx1 + pad, by1 + pad
    write(f'guidhote-texte-{v}.svg', svg((x0, y0, x1 - x0, y1 - y0), f'<path fill="{color}" d="{d}"/>' + roof, 'Guidhôte'))

# Favicon : vert en clair, crème en sombre
style = '<style>.m{stroke:#004C3F}@media (prefers-color-scheme:dark){.m{stroke:#F1EFE6}}</style>'
side = 57.5
fav = icone('#004C3F').replace('stroke="#004C3F"', 'class="m"')
write('favicon.svg', svg((30 - side / 2, 0, side, side), style + fav, 'Guidhôte', 1))
print('stem', round(STEM), 'cap', CAP, 'xh', XH, '-> SVG dans', os.path.relpath(OUT, ROOT))

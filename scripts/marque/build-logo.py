#!/usr/bin/env python3
"""Logo JM (version A, 07/12/2026) : fichiers SVG du site et du dashboard.

Produit dans marque/ (servi par le site) et jason-app/public/marque/ :
  logo-jm-{clair,sombre,blanc}.svg              logo seul (cadre d'origine 100 x 100)
  signature-jm-h-{clair,sombre,blanc}.svg       logo + « JASON MARINHO », horizontale
  signature-jm-v-{clair,sombre,blanc}.svg       logo au-dessus du texte, empilée
  favicon.svg                                   logo seul, clair ou sombre selon le thème

Texte : Jost SemiBold (600, Google Fonts, licence OFL, fichier à côté),
capitales, espacement 0,08 em, converti en tracés (aucune police à charger).
Dépendances : pip install fonttools uharfbuzz
Ensuite : node scripts/marque/raster.mjs (PNG, ICO, WEBP).
"""
import os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
FONT = os.path.join(HERE, 'Jost-SemiBold.ttf')
OUT_DIRS = [os.path.join(ROOT, 'marque'), os.path.join(ROOT, 'jason-app', 'public', 'marque')]

GOLD = '#F2BE3D'
VARIANTS = {'clair': '#004C3F', 'sombre': '#F1EFE6', 'blanc': '#FFFFFF'}
TEXT = 'JASON MARINHO'
TRACKING = 0.08  # em

# Logo dessiné (unités du cadre 28.5 27 100 100), fichiers fournis par Jason.
DEFS = ('<defs><clipPath id="am"><path d="M0 0H156V98H100.5V156H56.5V98H0Z"/></clipPath>'
        '<clipPath id="at"><path d="M78.50 62.59 L30.81 0.78 L126.19 0.78 Z"/></clipPath></defs>')

def logo_body(color, cls=''):
    c = f' class="{cls}"' if cls else f' stroke="{color}"'
    return ('<g clip-path="url(#at)"><circle cx="78.5" cy="62" r="14" fill="none" '
            f'stroke="{GOLD}" stroke-width="9"/></g>'
            '<g clip-path="url(#am)" fill="none" stroke-width="9" stroke-linejoin="miter" stroke-miterlimit="12">'
            f'<path d="M118.20 104 L95.0 52.5 L78.50 73.88"{c}/>'
            f'<path d="M38.80 104 L62.0 52.5 L89.58 88.25 A14 14 0 1 1 74.85 83.28"{c}/></g>')

# Contour visible du logo (mesuré au rendu, 1000 px pour 100 unités).
L_X0, L_Y0, L_X1, L_Y1 = 36.5, 43.5, 120.5, 115.3
L_H = L_Y1 - L_Y0
L_CX, L_CY = (L_X0 + L_X1) / 2, (L_Y0 + L_Y1) / 2

font = TTFont(FONT)
UPM = font['head'].unitsPerEm
CAP = font['OS/2'].sCapHeight
glyphset = font.getGlyphSet()
hb_font = hb.Font(hb.Face(hb.Blob.from_file_path(FONT)))

def text_outline(cap_height, x0, baseline):
    """Tracé SVG du texte, capitale de hauteur cap_height, départ x0, ligne de base baseline."""
    s = cap_height / CAP
    buf = hb.Buffer()
    buf.add_str(TEXT)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf, {'kern': True})
    names = [font.getGlyphName(i.codepoint) for i in buf.glyph_infos]
    pen = SVGPathPen(glyphset, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    bounds = BoundsPen(glyphset)
    x = 0.0
    track = TRACKING * UPM
    for k, (name, pos) in enumerate(zip(names, buf.glyph_positions)):
        t = (s, 0, 0, -s, x0 + (x + pos.x_offset) * s, baseline - pos.y_offset * s)
        glyphset[name].draw(TransformPen(pen, t))
        glyphset[name].draw(TransformPen(bounds, t))
        x += pos.x_advance + (track if k < len(names) - 1 else 0)
    return pen.getCommands(), bounds.bounds, x * s

def fmt(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')

def svg(view, body, label):
    x, y, w, h = view
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(x)} {fmt(y)} {fmt(w)} {fmt(h)}" '
            f'width="{fmt(w * 4)}" height="{fmt(h * 4)}" role="img" aria-label="{label}">'
            f'<title>{label}</title>{DEFS}{body}</svg>\n')

def write(name, content):
    for d in OUT_DIRS:
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, name), 'w', encoding='utf-8') as f:
            f.write(content)

for v, color in VARIANTS.items():
    # Logo seul, cadre d'origine.
    write(f'logo-jm-{v}.svg', svg((28.5, 27, 100, 100), logo_body(color), 'Jason Marinho'))

    # Horizontale : capitales de la moitié de la hauteur du logo, centrées sur lui.
    cap = L_H * 0.5
    gap = L_H * 0.3
    d, (bx0, by0, bx1, by1), w = text_outline(cap, L_X1 + gap, L_CY + cap / 2)
    pad = 1
    x0, y0 = L_X0 - pad, min(L_Y0, by0) - pad
    x1, y1 = max(L_X1, bx1) + pad, max(L_Y1, by1) + pad
    body = logo_body(color) + f'<path fill="{color}" d="{d}"/>'
    write(f'signature-jm-h-{v}.svg', svg((x0, y0, x1 - x0, y1 - y0), body, 'Jason Marinho'))

    # Empilée : logo centré au-dessus, texte en dessous.
    cap = L_H * 0.2
    gap = L_H * 0.26
    _, _, w = text_outline(cap, 0, 0)
    d, (bx0, by0, bx1, by1), _ = text_outline(cap, L_CX - w / 2, L_Y1 + gap + cap)
    x0, y0 = min(L_X0, bx0) - pad, L_Y0 - pad
    x1, y1 = max(L_X1, bx1) + pad, max(L_Y1, by1) + pad
    body = logo_body(color) + f'<path fill="{color}" d="{d}"/>'
    write(f'signature-jm-v-{v}.svg', svg((x0, y0, x1 - x0, y1 - y0), body, 'Jason Marinho'))

# Favicon : carré serré autour du logo, vert en clair, crème en sombre.
side = (L_X1 - L_X0) + 8
style = ('<style>.m{stroke:#004C3F}@media (prefers-color-scheme:dark){.m{stroke:#F1EFE6}}</style>')
write('favicon.svg', svg((L_CX - side / 2, L_CY - side / 2, side, side), style + logo_body(None, 'm'), 'Jason Marinho'))
print('SVG écrits dans', ', '.join(os.path.relpath(d, ROOT) for d in OUT_DIRS))

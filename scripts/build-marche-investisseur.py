#!/usr/bin/env python3
"""Données de marché de l'espace investisseur (France), à refaire une fois par an.

Usage : python3 -I scripts/build-marche-investisseur.py <dossier des fichiers téléchargés>
Sortie : jason-app/lib/investor/data/{communes,nuits,saisons}.json

Sources, toutes en licence ouverte (vérifié le 25/12/2026) :
- l12.csv, l3.csv, lm.csv : Carte des loyers 2025, ministère du Logement et ANIL (Licence Ouverte 2.0),
  data.gouv.fr, fichiers pred-app12, pred-app3 et pred-mai. Loyers d'annonce, charges comprises.
- rdt.csv : prix au m2 des appartements par commune, Pillr d'après DVF 2022-2026 (Licence Ouverte 2.0), data.gouv.fr.
- ia-{paris,lyon,bordeaux,pb}.gz : Inside Airbnb, septembre 2026 (CC BY 4.0), listings.csv.gz.
- ol-*-par-taille.csv : Observatoire Olympe, Normandie, octobre et novembre 2026 (CC BY), olympe.services.
- eu-cities.json, eu-nuts2.json : Eurostat tour_ce_oarc et tour_ce_omn12, nuits louées en 2025.
AirDNA et Airbtics ne sont PAS repris : leurs conditions demandent un accord écrit.
"""
import csv, gzip, json, os, re, statistics as st, sys
csv.field_size_limit(10**9)
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'jason-app/lib/investor/data')
P = lambda f: os.path.join(src, f)
fr = lambda s: float(s.replace(',', '.'))

# ── Communes : loyers au m2 et prix d'achat au m2 ──
loy = {}
for i, f in enumerate(['l12.csv', 'l3.csv', 'lm.csv']):
    for r in csv.DictReader(open(P(f), encoding='latin-1'), delimiter=';'):
        c = r['INSEE_C'].zfill(5)
        loy.setdefault(c, [r['LIBGEO'], None, None, None])[i + 1] = round(fr(r['loypredm2']), 1)
prix = {r['code_insee'].zfill(5): (int(r['prix_m2_appartement']), int(float(r['population'] or 0)), r['etiquette_prix']) for r in csv.DictReader(open(P('rdt.csv'), encoding='utf-8'))}
rows = [[c, v[0], v[1], v[2], v[3], prix[c][0] if c in prix else None, prix[c][1] if c in prix else 0] for c, v in sorted(loy.items())]
json.dump(rows, open(f'{out}/communes.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ── Prix à la nuit et nuits louées, par nombre de chambres ──
q = lambda x, p: sorted(x)[int(p * (len(x) - 1))]
num = lambda s: float(re.sub(r'[^\d.]', '', s or '') or 0)
nuits, somme, commun = {}, {}, {b: [] for b in range(4)}
def ajoute(code, nom, lignes, source, date):
    t = {}
    for b in range(4):
        S = [r for r in lignes if (r['bedrooms'] or '').split('.')[0] == str(b)]
        if len(S) < 25: continue
        p = [num(r['price']) for r in S]; o = [int(r['estimated_occupancy_l365d'] or 0) for r in S]
        t[b] = {'n': len(S), 'prix': [round(q(p, .25)), round(st.median(p)), round(q(p, .75))], 'nuits': [round(st.median(o)), round(st.mean(o)), q(o, .75)]}
    if t: nuits[code] = {'nom': nom, 'source': source, 'date': date, 't': t}
PB = {'Biarritz': '64122', 'Anglet': '64024', 'Bayonne': '64102', 'Saint-Jean-de-Luz': '64483', 'Hendaye': '64260', 'Bidart': '64125', 'Ciboure': '64189', 'Urrugne': '64545', 'Cambo-les-Bains': '64160'}
for f, code, nom in [('paris', '75056', 'Paris'), ('lyon', '69123', 'Lyon'), ('bordeaux', '33063', 'Bordeaux'), ('pb', None, None)]:
    R = list(csv.DictReader(gzip.open(P(f'ia-{f}.gz'), 'rt', encoding='utf-8')))
    somme[f] = sum(int(r['estimated_occupancy_l365d'] or 0) for r in R)
    A = [r for r in R if r['room_type'] == 'Entire home/apt' and int(r['number_of_reviews_ltm'] or 0) >= 1 and r['price']]
    if f != 'paris':
        for r in A:
            b = (r['bedrooms'] or '').split('.')[0]
            if b in ('0', '1', '2', '3'): commun[int(b)].append(int(r['estimated_occupancy_l365d'] or 0))
    if code: ajoute(code, nom, A, 'Inside Airbnb', '2026-09')
    else:
        for n, c in PB.items(): ajoute(c, n, [r for r in A if r['neighbourhood_cleansed'] == n], 'Inside Airbnb', '2026-09')
print('nuits totales Inside Airbnb', somme)

OL = {'Caen': ('caen', '14118'), 'Le Havre': ('le-havre', '76351'), 'Deauville': ('deauville-trouville', '14220'), 'Trouville-sur-Mer': ('deauville-trouville', '14715'), 'Honfleur': ('honfleur', '14333'), 'Cabourg': ('cabourg-houlgate', '14117')}
TAILLE = {'studio': 0, 'T2 (1 chambre)': 1, 'T3 (2 chambres)': 2, '3 chambres': 3}
menage = {b: [] for b in range(4)}
for nom, (f, code) in OL.items():
    t = {}
    for r in csv.DictReader(open(P(f'ol-{f}-par-taille.csv'), encoding='utf-8')):
        b = TAILLE.get(r['taille'])
        if r['zone'] != nom or b is None or int(r['annonces_avec_prix'] or 0) < 25: continue
        m = float(r.get('menage_median_annonces_qui_en_facturent_eur') or r.get('menage_median_eur') or 0)
        menage[b].append(m)
        # Prix d'un séjour de 2 nuits, ménage compris, ramené à la nuit : même base que Inside Airbnb
        k = float(r['nuit_hors_menage_mediane_eur']); s = float(r['sejour_2_nuits_median_eur']) / 2 / k
        t[b] = {'n': int(r['annonces_avec_prix']), 'prix': [round(float(r['nuit_q1_eur']) * s), round(k * s), round(float(r['nuit_q3_eur']) * s)]}
    nuits[code] = {'nom': nom, 'source': 'Observatoire Olympe', 'date': '2026-10', 't': t}
json.dump({'villes': nuits,
  # Ville sans relevé : nuits louées de Lyon, Bordeaux et du Pays basque réunis (Paris à part, marché unique)
  'commun': {b: [round(st.median(x)), round(st.mean(x)), q(x, .75)] for b, x in commun.items()},
  'menage': {b: round(st.median(x)) for b, x in menage.items()}}, open(f'{out}/nuits.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ── Saisons par région (nuits louées par mois) et durée moyenne d'un séjour ──
def lire(f):
    d = json.load(open(P(f))); ids, sz = d['id'], d['size']; cat = [d['dimension'][k]['category']['index'] for k in ids]
    def g(**k):
        i = 0
        for n, s, c in zip(ids, sz, cat): i = i * s + c[k.get(n) or next(iter(c))]
        return d['value'].get(str(i))
    return d['dimension']['geo' if 'geo' in ids else 'cities']['category']['label'], g
lab, g = lire('eu-nuts2.json'); reg = {}
for c in lab:
    if not (c.startswith('FR') and (len(c) == 4 or c == 'FR')): continue
    m = [g(geo=c, indic_to='LSTY', month=f'M{x:02}', time='2025') for x in range(1, 13)]
    reg[c] = {'nom': lab[c], 'part': [round(x / sum(m) * 100, 1) for x in m], 'sejour': round(sum(m) / g(geo=c, indic_to='STY', month='TOTAL', time='2025'), 1)}
json.dump(reg, open(f'{out}/saisons.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rows), 'communes ;', len(prix), 'avec prix ;', len(nuits), 'villes avec prix à la nuit')

"""Musiques des Reels, Shorts et vidéos de Guidhôte (29/12/2026, demande de Jason :
les quatre premières, fabriquées par calcul, étaient répétitives).

Compositions originales jouées par de vrais instruments échantillonnés : banque
FluidR3 GM (Frank Wen, licence MIT) et FluidSynth. Aucune licence à citer, aucun
signalement de droits. Chaque morceau a un thème, un couplet et un refrain.
  apt-get install fluidsynth fluid-soundfont-gm ; pip install mido
  python3 compositions.py <dossier de sortie> [nom…]     → <nom>.m4a
Le contrôle refuse une note de mélodie qui frotte avec son accord.
"""
import random, subprocess, sys, os
import mido

SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
Q = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9),
     'maj9': (0, 4, 7, 11, 14), 'm9': (0, 3, 7, 10, 14), '9': (0, 4, 7, 10, 14), 'sus': (0, 5, 7), 'add9': (0, 4, 7, 14), 'dim': (0, 3, 6, 9)}
N = {'C': 0, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
KICK, RIM, SNARE, CLAP, HAT, OHAT, RIDE, TAMB, SHAK, CONGA_H, CONGA_L, CRASH = 36, 37, 38, 39, 42, 46, 51, 54, 70, 63, 64, 49


def acc(s):
    r = s[:2] if s[:2] in N else s[:1]
    return N[r], Q[s[len(r):]]


class Morceau:
    def __init__(self, nom, bpm, mesure=4, swing=0.0, graine=1):
        self.nom, self.bpm, self.m, self.swing, self.ev, self.pistes, self.fin = nom, bpm, mesure, swing, [], {}, 0
        self.r = random.Random(graine)

    def piste(self, canal, prog, vol=90, pan=64, rev=45, cho=10, banque=0):
        self.pistes[canal] = (prog, vol, pan, rev, cho, banque)

    def note(self, c, t, d, n, v=80, jeu=0.010):
        frac = (t * 2) % 2  # croche du contretemps retardée (swing)
        if self.swing and abs(frac - 1) < 0.01: t += self.swing
        s = 60 / self.bpm
        a = max(0, t * s + self.r.gauss(0, jeu / 2)); v = max(12, min(122, int(v + self.r.gauss(0, 4))))
        self.ev += [(a, 1, c, n, v), (a + max(0.05, d * s), 0, c, n, 0)]; self.fin = max(self.fin, t + d)

    def melodie(self, c, t0, notes, v=88, oct=0):
        for t, d, n in notes: self.note(c, t0 + t, d * 0.95, n + 12 * oct, v + (5 if t % self.m == 0 else 0))

    def ecrire(self, f):
        mid = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=500000))
        for c, (p, vol, pan, rev, cho, bk) in self.pistes.items():
            if c != 9: tr.append(mido.Message('control_change', channel=c, control=0, value=bk))
            tr.append(mido.Message('program_change', channel=c, program=p))
            for k, x in ((7, vol), (10, pan), (91, rev), (93, cho)): tr.append(mido.Message('control_change', channel=c, control=k, value=x))
        avant = 0
        for a, on, c, n, v in sorted(self.ev, key=lambda e: (e[0], e[1])):
            tk = int(a * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=c, note=n, velocity=v, time=tk - avant)); avant = tk
        mid.save(f)


def voix(s, bas, n=4):
    """Accord serré au-dessus de la note « bas » : les voix bougent peu d'un accord à l'autre."""
    r, q = acc(s); pcs = {(r + i) % 12 for i in (q[1:] if len(q) > 4 else q)}
    return [x for x in range(bas, bas + 14) if x % 12 in pcs][:n]


def grave(s, bas=36):
    r, _ = acc(s); return next(x for x in range(bas, bas + 12) if x % 12 == r)


def frottements(accords, notes, mesure):
    """Note tenue un demi-ton au-dessus d'une note de l'accord : elle sonne fausse."""
    out = []
    for t, d, n in notes:
        r, q = acc(accords[int(t // mesure) % len(accords)]); pcs = {(r + i) % 12 for i in q}
        if d >= 1 and n % 12 not in pcs and (n - 1) % 12 in pcs: out.append((t, n))
    return out


def rythme(m, b, motif, v=80):
    for son, temps, k in motif:
        for t in temps: m.note(9, b + t, 0.2, son, v * k, 0.006)


CONTROLE = {}
def theme(m, c, t0, accords, notes, v=88, oct=0):
    pb = frottements(accords, notes, m.m)
    CONTROLE.setdefault(m.nom, []).extend(pb); m.melodie(c, t0, notes, v, oct)


def terrasse():
    """Bossa légère : guitare nylon, contrebasse, vibraphone."""
    m = Morceau('terrasse', 126, graine=3); m.piste(0, 24, 100, 50, 40); m.piste(1, 32, 104, 64, 20); m.piste(2, 11, 82, 82, 60); m.piste(9, 40, 82, 64, 30)
    A = ['Dmaj9', 'Dmaj9', 'Em9', 'A9', 'F#m7', 'Bm7', 'Em9', 'A9']; B = ['Gmaj7', 'Gm6', 'F#m7', 'Bm7', 'Em9', 'A9', 'Dmaj9', 'A9']
    ta = [(0.5, .5, 78), (1, 1.5, 81), (2.5, 1, 78), (4, 2, 76), (6.5, .5, 74), (7, 1, 76), (8.5, .5, 79), (9, 1.5, 83), (10.5, 1, 79), (12, 2, 78), (14.5, .5, 76), (15, 1, 73),
          (16.5, .5, 73), (17, 1.5, 76), (18.5, 1, 73), (20, 2, 74), (22.5, .5, 71), (23, 1, 74), (24.5, .5, 71), (25, 1, 74), (26, 1.5, 78), (28, 2.5, 76)]
    tb = [(0, 2, 83), (2, 1, 81), (3, 1, 78), (4, 2.5, 82), (6.5, 1.5, 79), (8, 2, 81), (10, 1, 78), (11, 1, 76), (12, 3, 74), (16, 1.5, 79), (17.5, 1.5, 78), (19, 1, 76), (20, 2, 73), (22, 2, 76), (24, 4, 78)]
    for i, (pr, th) in enumerate([(A, ta), (B, tb), (A, ta)]):
        for k, a in enumerate(pr):
            b = (i * 8 + k) * 4; ac = voix(a, 55); g = grave(a, 33)
            for t in ((0, 1, 2.5) if k % 2 == 0 else (0.5, 1.5, 3)):
                for j, n in enumerate(ac): m.note(0, b + t + j * 0.018, 0.9, n, 70)
            m.note(1, b, 1.4, g, 92); m.note(1, b + 1.5, .5, g + 7, 74); m.note(1, b + 2, 1.4, g + 7, 86); m.note(1, b + 3.5, .5, g, 72)
            if i or k >= 2: rythme(m, b, [(SHAK, [x / 2 for x in range(8)], .62), (RIM, (0, 1.5, 3) if k % 2 == 0 else (1, 2.5), .75), (KICK, (0, 2), .5)])
        theme(m, 2, i * 32, pr, th, 84)
    for n in (50, 57, 62, 66, 69, 73, 76): m.note(0, 96 + (n - 50) * .012, 4, n, 74)
    m.note(1, 96, 4, 38, 90); return m


def guinguette():
    """Swing manouche : pompe de guitare, contrebasse, accordéon puis clarinette."""
    m = Morceau('guinguette', 176, swing=.10, graine=5); m.piste(0, 25, 92, 40, 25); m.piste(1, 32, 108, 64, 15); m.piste(2, 21, 84, 78, 35); m.piste(3, 71, 92, 84, 40); m.piste(4, 25, 78, 92, 25); m.piste(9, 40, 74)
    A = ['Am6', 'Am6', 'E7', 'E7', 'E7', 'E7', 'Am6', 'Am6', 'A7', 'A7', 'Dm6', 'Dm6', 'Am6', 'E7', 'Am6', 'E7']; B = ['Dm6', 'G7', 'Cmaj7', 'Cmaj7', 'Dm6', 'E7', 'Am6', 'A7'] * 2
    ta = [(0, 1, 76), (1, .5, 75), (1.5, .5, 76), (2, 1, 81), (3, 1, 84), (4, 2, 83), (6, 1, 81), (7, 1, 76), (8, 1, 80), (9, .5, 79), (9.5, .5, 80), (10, 1, 83), (11, 1, 86), (12, 3, 83),
          (16, 1, 80), (17, .5, 81), (17.5, .5, 83), (18, 1, 86), (19, 1, 83), (20, 2, 80), (22, 1, 76), (23, 1, 80), (24, 2, 81), (26, 1, 84), (27, 1, 81), (28, 3, 76),
          (32, 1, 79), (33, .5, 78), (33.5, .5, 79), (34, 1, 81), (35, 1, 85), (36, 2, 88), (38, 1, 85), (39, 1, 81), (40, 2, 86), (42, 1, 83), (43, 1, 81), (44, 3, 77),
          (48, 1, 76), (49, 1, 81), (50, 1, 84), (51, 1, 81), (52, 1, 83), (53, 1, 80), (54, 1, 76), (55, 1, 80), (56, 3, 81)]
    tb = [(0, 1.5, 86), (1.5, .5, 84), (2, 2, 81), (4, 1.5, 83), (5.5, .5, 81), (6, 2, 79), (8, 1, 76), (9, 1, 79), (10, 1, 84), (11, 1, 83), (12, 3, 79), (16, 1.5, 81), (17.5, .5, 83), (18, 2, 86), (20, 1.5, 83), (21.5, .5, 81), (22, 2, 80), (24, 3, 81), (28, 1, 79), (29, 1, 81), (30, 1, 85), (31, 1, 88)]
    tb = tb + [(t + 32, d, n) for t, d, n in tb]
    for i, (pr, th, c) in enumerate([(A, ta, 2), (B, tb, 3)]):
        for k, a in enumerate(pr):
            b = (i * 16 + k) * 4; ac = voix(a, 52); g = grave(a, 33)
            for t in range(4):
                for j, n in enumerate(ac): m.note(0, b + t + j * .012, .55 if t % 2 == 0 else .22, n, 64 if t % 2 == 0 else 88)
                for n in ac[1:]: m.note(4, b + t, .2, n + 12, 40 if t % 2 == 0 else 58)
            suiv = grave(pr[(k + 1) % len(pr)], 33)
            m.note(1, b, 1, g, 98); m.note(1, b + 2, .95, g + 7 if suiv == g or k % 2 == 0 else suiv + (1 if suiv < g else -1), 90)
            rythme(m, b, [(SNARE, (1, 3), .42), (HAT, (1, 3), .5)])
        theme(m, c, i * 64, pr, th, 92 if c == 3 else 86)
    for j, n in enumerate((45, 52, 57, 60, 64, 69)): m.note(0, 128 + j * .03, 2.5, n, 90)
    m.note(1, 128, 2, 33, 100); m.note(3, 128, 2.5, 81, 84); return m


def comptoir():
    """Lo-fi jazz : piano électrique, contrebasse, balais, trompette bouchée."""
    m = Morceau('comptoir', 84, swing=.13, graine=8); m.piste(0, 4, 100, 58, 45, 40); m.piste(1, 32, 110, 64, 15); m.piste(2, 59, 70, 80, 70); m.piste(3, 0, 74, 44, 50); m.piste(9, 32, 88, 64, 25)
    A = ['Dm9', 'G9', 'Cmaj9', 'Am7']; B = ['Fmaj7', 'Fm6', 'Em7', 'A7']
    ta = [(.5, .5, 77), (1, 1, 76), (2, .5, 72), (2.5, 1.5, 74), (4.5, .5, 77), (5, 1, 76), (6, .5, 74), (6.5, 1.5, 71), (8.5, .5, 74), (9, 1, 76), (10, .5, 79), (10.5, 1.5, 76), (12.5, .5, 72), (13, 1, 74), (14, 2, 72)]
    tb = [(0, 1.5, 81), (1.5, .5, 79), (2, 2, 76), (4, 1.5, 80), (5.5, .5, 77), (6, 2, 74), (8, 1.5, 79), (9.5, .5, 76), (10, 2, 74), (12, 1, 73), (13, 1, 76), (14, 2, 79)]
    for i, (pr, th, c) in enumerate([(A, ta, 3), (A, ta, 2), (B, tb, 2), (A, ta, 3)]):
        for k, a in enumerate(pr):
            b = (i * 4 + k) * 4; ac = voix(a, 53); g = grave(a, 31)
            for t, d in ((0, 1.4), (1.5, .4), (2.5, 1.3)):
                for j, n in enumerate(ac): m.note(0, b + t + j * .01, d, n, 68 if t else 78, .016)
            for t, n in ((0, g), (1, g + 7), (2, g + 12 if g < 38 else g), (3, grave(pr[(k + 1) % 4], 31) + 1)): m.note(1, b + t, .9, n, 90 if t % 2 == 0 else 78, .014)
            if i or k >= 1: rythme(m, b, [(KICK, (0, 2.5), .85), (SNARE, (1, 3), .62), (RIDE, (0, 1, 1.5, 2, 3, 3.5), .42), (44, (1, 3), .4)])
        theme(m, c, i * 16, pr, th, 74 if c == 3 else 82)
    for n in (41, 57, 60, 64, 67, 72): m.note(0, 64 + (n - 41) * .01, 4, n, 72)
    m.note(1, 64, 3, 36, 88); return m


def soleil():
    """Pop acoustique joyeuse : guitares, claps, piano, glockenspiel."""
    m = Morceau('soleil', 112, graine=11); m.piste(0, 25, 96, 34, 25); m.piste(1, 33, 104, 64, 10); m.piste(2, 9, 66, 86, 55); m.piste(3, 0, 88, 74, 35); m.piste(4, 24, 76, 96, 25); m.piste(9, 0, 92, 64, 25)
    A = ['C', 'G', 'Am7', 'F']; B = ['F', 'G', 'Em7', 'Am7', 'F', 'G', 'C', 'C']
    ta = [(0, .5, 79), (.5, .5, 76), (1, 1, 79), (2.5, .5, 81), (3, 1, 79), (4, .5, 74), (4.5, .5, 71), (5, 1, 74), (6.5, .5, 76), (7, 1, 74), (8, .5, 76), (8.5, .5, 72), (9, 1, 76), (10.5, .5, 79), (11, 1, 76), (12, 1.5, 77), (13.5, .5, 76), (14, 2, 72)]
    tb = [(0, 1, 81), (1, 1, 84), (2, 1.5, 81), (3.5, .5, 79), (4, 1, 83), (5, 1, 86), (6, 2, 83), (8, 1, 79), (9, 1, 83), (10, 1.5, 79), (11.5, .5, 76), (12, 3, 76), (16, 1, 81), (17, 1, 84), (18, 2, 81), (20, 1, 79), (21, 1, 83), (22, 2, 86), (24, 6, 84)]
    f = [(A, [], 0), (A, ta, 1), (B, tb, 2), (A, ta, 2), (A, ta, 2)]; pos = 0
    for i, (pr, th, inten) in enumerate(f):
        for k, a in enumerate(pr):
            b = pos + k * 4; ac = voix(a, 52, 5); g = grave(a, 33)
            for t, d, f_ in ((0, .9, 1), (1, .45, .8), (1.5, .45, .7), (2.5, .45, .85), (3, .45, .8), (3.5, .45, .7)):
                h = ac if t in (0, 2.5) else ac[::-1]
                for j, n in enumerate(h): m.note(0, b + t + j * .014, d, n, 80 * f_)
            for t, n in enumerate((0, 2, 1, 2, 3, 2, 1, 2)): m.note(4, b + t / 2, .5, ac[n % len(ac)] + 12, 56)
            if inten:
                for t in (0, 1.5, 2, 3.5): m.note(1, b + t, .6 if t % 1 else .9, g, 92)
                rythme(m, b, [(KICK, (0, 1.5, 2), .95), (CLAP, (1, 3), .8), (TAMB, [x / 2 for x in range(8)], .4)])
            if inten == 2:
                for n in voix(a, 60, 3): m.note(3, b, 1.8, n, 70); m.note(3, b + 2, 1.8, n, 62)
                rythme(m, b, [(SNARE, (1, 3), .5), (HAT, [x / 2 for x in range(8)], .4)])
        if th: theme(m, 3, pos, pr, th, 90); theme(m, 2, pos, pr, th, 64, 1)
        pos += len(pr) * 4
    for n in (48, 55, 60, 64, 67, 72): m.note(0, pos + (n - 48) * .01, 3, n, 88)
    m.note(1, pos, 3, 36, 96); return m


def groove():
    """Funk feutré : guitare étouffée, basse ronde, orgue, cuivres courts."""
    m = Morceau('groove', 104, graine=13); m.piste(0, 28, 88, 36, 20); m.piste(1, 33, 118, 64, 8); m.piste(2, 4, 90, 80, 30, 30); m.piste(3, 61, 74, 70, 35); m.piste(4, 65, 80, 60, 45); m.piste(9, 8, 98, 64, 18)
    A = ['Em9', 'A9', 'Em9', 'A9']; B = ['Cmaj7', 'D6', 'Bm7', 'Em7']
    ta = [(.5, .5, 71), (1, .25, 74), (1.25, .75, 76), (2.5, .5, 74), (3, .5, 71), (4.5, .5, 73), (5, .75, 76), (6, 1.5, 73), (8.5, .5, 71), (9, .25, 74), (9.25, .75, 76), (10.5, .5, 78), (11, .75, 79), (12, 1, 76), (13.5, .5, 73), (14, 1.5, 71)]
    tb = [(0, 1.5, 83), (1.5, .5, 79), (2, 1.5, 76), (4, 1.5, 81), (5.5, .5, 78), (6, 1.5, 74), (8, 1.5, 78), (9.5, .5, 74), (10, 1.5, 71), (12, 3, 76)]
    for i, (pr, th) in enumerate([(A, None), (A, ta), (B, tb), (A, ta), (B, tb)]):
        for k, a in enumerate(pr):
            b = (i * 4 + k) * 4; ac = voix(a, 57); g = grave(a, 28)
            for s, f_ in ((0, 1), (.75, .6), (1.5, .9), (2.25, .55), (2.5, .95), (3.25, .6), (3.75, .7)):
                for n in ac[1:]: m.note(0, b + s, .14, n + 7 - 7, 84 * f_, .005)
            for t, d, n, v in ((0, .6, g, 104), (.75, .2, g + 12, 80), (1.5, .4, g + 7, 90), (2, .3, g, 96), (2.75, .2, g + 10 if 'm' in a and 'maj' not in a else g + 9, 82), (3, .4, g + 12, 88), (3.5, .4, g + 7, 82)): m.note(1, b + t, d, n, v, .006)
            for n in ac: m.note(2, b + .5, .5, n, 66); m.note(2, b + 2.5, 1.2, n, 70)
            rythme(m, b, [(KICK, (0, .75, 2, 2.75) if k % 2 else (0, 1.5, 2.5), 1), (SNARE, (1, 3), .95), (SNARE, (1.75, 3.75), .28), (HAT, [x / 4 for x in range(16)], .38), (HAT, (0, 1, 2, 3), .55), (OHAT, (3.5,), .42)])
            if i in (2, 4):
                for n in voix(a, 62, 3): m.note(3, b + 3.5, .3, n, 82)
        if th: theme(m, 4, i * 16, pr, th, 88)
    for n in (28, 40): m.note(1, 80, 2, n, 100)
    for n in (59, 62, 66, 67): m.note(2, 80, 3, n, 80)
    return m


def rivage():
    """Tropical doux : marimba, guitare à contretemps, congas."""
    m = Morceau('rivage', 98, graine=17); m.piste(0, 12, 104, 78, 45); m.piste(1, 33, 112, 64, 10); m.piste(2, 27, 74, 36, 30, 40); m.piste(3, 73, 78, 60, 65); m.piste(4, 89, 46, 64, 70); m.piste(9, 0, 88, 64, 30)
    A = ['G', 'D', 'Em7', 'Cmaj7']; B = ['Cmaj7', 'D6', 'Bm7', 'Em7']
    ta = [(0, .75, 79), (.75, .75, 83), (1.5, .5, 86), (2.5, .5, 83), (3, 1, 81), (4, .75, 78), (4.75, .75, 81), (5.5, .5, 86), (6.5, .5, 81), (7, 1, 78), (8, .75, 79), (8.75, .75, 83), (9.5, .5, 86), (10.5, .5, 83), (11, 1, 79), (12, .75, 76), (12.75, .75, 79), (13.5, .5, 83), (14.5, 1.5, 79)]
    tb = [(0, 2.5, 88), (2.5, .5, 86), (3, 1, 83), (4, 2.5, 86), (6.5, .5, 83), (7, 1, 81), (8, 2.5, 86), (10.5, .5, 83), (11, 1, 81), (12, 3.5, 79)]
    for i, (pr, th, c) in enumerate([(A, ta, 0), (A, ta, 0), (B, tb, 3), (A, ta, 0), (B, tb, 3)]):
        for k, a in enumerate(pr):
            b = (i * 4 + k) * 4; ac = voix(a, 57); g = grave(a, 31)
            for t in range(4):
                for n in ac: m.note(2, b + t + .5, .22, n, 74)
            for t, d, n in ((0, .9, g), (1.5, .4, g), (2, .9, g + 7), (3.5, .4, g + 7)): m.note(1, b + t, d, n, 96)
            for n in ac[:3]: m.note(4, b, 3.9, n, 56)
            if c == 3:
                for t, j in ((0, 0), (.75, 1), (1.5, 2), (2.25, 1), (3, 2)): m.note(0, b + t, .5, ac[j] + 12, 62)
            rythme(m, b, [(CONGA_L, (0, 2.5, 3), .6), (CONGA_H, (1, 1.75, 3.5), .55), (SHAK, [x / 2 for x in range(8)], .5)] + ([(KICK, (0, 2), .85), (RIM, (1, 3), .7)] if i else []))
        theme(m, c, i * 16, pr, th, 90 if c == 0 else 80)
    for n in (55, 62, 67, 71, 74): m.note(0, 80 + (n - 55) * .015, 3, n, 86)
    m.note(1, 80, 3, 31, 96); return m


def horizon():
    """Cinématique et lumineux : piano, cordes, violoncelle, montée progressive."""
    m = Morceau('horizon', 92, graine=19); m.piste(0, 0, 100, 60, 60); m.piste(1, 48, 78, 64, 75); m.piste(2, 42, 92, 46, 65); m.piste(3, 33, 96, 64, 10); m.piste(4, 46, 74, 88, 70); m.piste(9, 48, 88, 64, 55)
    A = ['F', 'C', 'Dm7', 'Bb']; B = ['Bb', 'C', 'Am7', 'Dm7', 'Bb', 'C', 'F', 'F']
    ta = [(0, 3, 69), (3, 1, 72), (4, 3, 67), (7, 1, 72), (8, 2, 69), (10, 1, 74), (11, 1, 72), (12, 4, 70)]
    tb = [(0, 2, 77), (2, 2, 74), (4, 3, 76), (7, 1, 79), (8, 2, 76), (10, 2, 72), (12, 4, 77), (16, 2, 77), (18, 2, 82), (20, 2, 79), (22, 2, 76), (24, 7, 81)]
    pos = 0
    for i, (pr, th) in enumerate([(A, None), (A, ta), (B, tb)]):
        for k, a in enumerate(pr):
            b = pos + k * 4; ac = voix(a, 53); g = grave(a, 36)
            for t, j in enumerate((0, 2, 1, 2, 3, 2, 1, 2)): m.note(0, b + t / 2, .9, (ac + [ac[0] + 12])[j % 4] + 12, 62 + 6 * i + (8 if t % 4 == 0 else 0))
            m.note(0, b, 3.8, g, 78)
            if i:
                for n in ac: m.note(1, b, 4, n, 58 + 14 * i, .02)
                m.note(3, b, 3.8, g, 74 + 8 * i)
            if i == 2:
                for n in voix(a, 65, 3): m.note(1, b, 4, n, 70, .02)
                for t, n in enumerate(ac): m.note(4, b + t * .5, 2, n + 12, 58)
                rythme(m, b, [(KICK, (0, 1.5, 2.5), .75), (SHAK, [x / 2 for x in range(8)], .5), (CLAP, (3,), .4)])
        if th: theme(m, 2 if i == 1 else 0, pos, pr, th, 92)
        if i == 2: theme(m, 2, pos, pr, th, 82, -1)
        pos += len(pr) * 4
    for n in (41, 53, 60, 65, 69, 77): m.note(0, pos + (n - 41) * .01, 5, n, 78); m.note(1, pos, 5, n, 66)
    return m


def minuit():
    """House douce : piano électrique à contretemps, basse, cloches, puis piano."""
    m = Morceau('minuit', 118, graine=23); m.piste(0, 4, 96, 54, 35, 45); m.piste(1, 33, 112, 64, 5); m.piste(2, 89, 38, 64, 75); m.piste(3, 11, 92, 84, 55); m.piste(4, 0, 98, 74, 40); m.piste(5, 46, 80, 40, 55); m.piste(9, 25, 104, 64, 12)
    A = ['Am9', 'Fmaj7', 'Cmaj7', 'G6']; B = ['Dm9', 'Em7', 'Fmaj7', 'G6']; C = ['Fmaj7', 'G6', 'Em7', 'Am9']
    ta = [(0, .75, 76), (.75, .75, 72), (1.5, 1, 71), (3, .5, 72), (3.5, .5, 74), (4, .75, 76), (4.75, .75, 72), (5.5, 1.5, 69), (8, .75, 76), (8.75, .75, 79), (9.5, 1, 83), (11, .5, 79), (11.5, .5, 76), (12, .75, 74), (12.75, .75, 71), (13.5, 2, 74)]
    tb = [(0, 1.5, 81), (1.5, 1.5, 77), (3, 1, 76), (4, 1.5, 79), (5.5, 1.5, 76), (7, 1, 74), (8, 1.5, 81), (9.5, 1.5, 84), (11, 1, 81), (12, 3, 83)]
    tc = [(0, 1, 84), (1, .5, 81), (1.5, 1.5, 79), (3, 1, 76), (4, 1, 83), (5, .5, 79), (5.5, 2, 74), (8, 1, 83), (9, .5, 79), (9.5, 1.5, 76), (11, 1, 74), (12, 3, 76)]
    for i, (pr, th, c, corps) in enumerate([(A, ta, 3, 0), (B, tb, 4, 1), (C, tc, 4, 2), (A, ta, 3, 1), (C, tc, 4, 2)]):
        for k, a in enumerate(pr):
            b = (i * 4 + k) * 4; ac = voix(a, 55, 4); g = grave(a, 28)
            for t, d in (((0, .6), (.75, .4), (1.5, .6), (2.5, .5), (3.25, .5)) if corps != 1 else ((.5, .4), (1.5, .4), (2.5, .4), (3.5, .4))):
                for n in ac: m.note(0, b + t, d, n, 76 if t else 86, .006)
            for t, n in (((.5, g), (1.5, g), (2.5, g), (3.5, g)) if corps != 2 else ((0, g), (.75, g), (1.5, g + 7), (2.5, g), (3, g + 12), (3.5, g + 7))): m.note(1, b + t, .4, n, 96, .004)
            for n in ac[:3]: m.note(2, b, 4, n + 12, 50)
            if corps == 2:
                for t in range(8): m.note(5, b + t / 2, .5, ac[(0, 1, 2, 3, 2, 1, 2, 3)[t]] + 12, 66)
            if corps or k >= 2: rythme(m, b, [(KICK, (0, 1, 2, 3), 1), (CLAP, (1, 3), .62), (OHAT, (.5, 1.5, 2.5, 3.5), .62), (SHAK, [x / 4 for x in range(16)], .6)] + ([(TAMB, (1, 3), .6)] if corps == 2 else []))
        theme(m, c, i * 16, pr, th, 90)
    for n in (45, 57, 60, 64, 67, 71): m.note(0, 80, 4, n, 80)
    m.note(1, 80, 2, 33, 92); return m


MORCEAUX = [terrasse, guinguette, comptoir, soleil, groove, rivage, horizon, minuit]


def rendre(f, sortie):
    m = f(); mid, wav, m4a = (os.path.join(sortie, f'{m.nom}.{x}') for x in ('mid', 'wav', 'm4a'))
    if CONTROLE.get(m.nom): raise SystemExit(f'{m.nom} : notes qui frottent {CONTROLE[m.nom]}')
    m.ecrire(mid); duree = m.fin * 60 / m.bpm + 1.2
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', '48000', '-o', 'synth.reverb.room-size=0.55', '-o', 'synth.reverb.level=0.7', '-F', wav, SF, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    # Finition : graves nettoyés, un peu d'air, compression douce, niveau commun
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-t', f'{duree:.2f}', '-af', 'highpass=f=38,equalizer=f=320:t=q:w=1:g=-2,equalizer=f=3600:t=q:w=1:g=2.5,treble=f=7500:g=4.5,acompressor=threshold=-20dB:ratio=2.5:attack=18:release=180:makeup=2,'
                    f'loudnorm=I=-17:TP=-2:LRA=9,aresample=48000,afade=t=out:st={duree - 1.4:.2f}:d=1.4', '-c:a', 'aac', '-b:a', '128k', m4a], check=True)
    os.remove(mid); os.remove(wav); return m.nom, duree


if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for f in MORCEAUX:
        if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]: print(*rendre(f, sys.argv[1]))

"""Débruitage de la voix (22/12/2026, Jason : « un grésillement derrière »).

DeepFilterNet 3 (MIT / Apache 2.0), 48 kHz, hors ligne. Deux passages :
  nettoyer.py prise <entrée> <ref.wav>   prise de Jason : débruitée, bords coupés, niveau fixe, 24 kHz
                                         (le modèle recopie aussi le bruit de fond de la prise)
  nettoyer.py phrases <dossier>          phrases clonées, une par une, laissées à 48 kHz
Le binaire est donné par DEEP_FILTER. Le journal ne donne que des niveaux.
"""
import glob, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
BIN = os.environ['DEEP_FILTER']

def fond(x, sr):
    """Niveaux en dB : bruit entre les mots, parole."""
    n = int(.03 * sr); d = 20 * np.log10([np.sqrt((x[i:i + n] ** 2).mean()) + 1e-7 for i in range(0, len(x) - n, n)])
    return np.percentile(d, 5), np.percentile(d, 90)

def debruite(entrees, dossier):
    noms = []
    for k, f in enumerate(entrees):
        noms.append(f'{dossier}/{k:03d}.wav')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f, '-ac', '1', '-ar', '48000', noms[-1]], check=True)
    os.makedirs(dossier + '/net')
    subprocess.run([BIN, '-D', '-o', dossier + '/net', *noms], check=True, stdout=subprocess.DEVNULL)
    return [(n, f'{dossier}/net/{os.path.basename(n)}') for n in noms]

with tempfile.TemporaryDirectory() as tmp:
    if sys.argv[1] == 'prise':
        avant, apres = debruite([sys.argv[2]], tmp)[0]
        a, sr = sf.read(avant); x, sr = sf.read(apres)
        print(f'prise : {len(a) / sr:.0f} s, crête {abs(a).max():.2f}, écart parole / fond {fond(a, sr)[1] - fond(a, sr)[0]:.0f} dB, puis {fond(x, sr)[1] - fond(x, sr)[0]:.0f} dB')
        k = np.flatnonzero(np.abs(x) > .01); x = x[max(0, k[0] - sr // 10):k[-1] + sr // 5]
        # Gain fixe : un niveau automatique remonterait le fond entre les mots
        x = x * min(.12 / np.sqrt((x[np.abs(x) > .02] ** 2).mean()), .95 / np.abs(x).max())
        sf.write(tmp + '/fixe.wav', x, sr)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp + '/fixe.wav', '-af', 'highpass=f=70', '-ar', '24000', sys.argv[3]], check=True)
    else:
        fichiers = sorted(glob.glob(sys.argv[2] + '/*.wav')); m = []
        for f, (avant, apres) in zip(fichiers, debruite(fichiers, tmp)):
            a, sr = sf.read(avant); x, sr = sf.read(apres); m.append((fond(a, sr)[0], fond(x, sr)[0])); sf.write(f, x, sr)
        print('phrases : %d, fond médian %.0f dB, puis %.0f dB' % (len(m), *np.median(m, axis=0)))

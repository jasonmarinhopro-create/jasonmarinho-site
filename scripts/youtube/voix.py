"""Voix des vidéos YouTube de Guidhôte (22/12/2026).

Supertonic 3 (code MIT, 44,1 kHz, français), hors ligne, par sherpa-onnx.
Chaque phrase est synthétisée à part : sa durée exacte cale l'animation.
  python scripts/youtube/voix.py <video.json> <dossier> --modele <dossier du modèle>
Sortie : voix.wav et temps.json (début et fin de chaque phrase, par scène).
Une phrase enregistrée par Jason (<dossier>/jason/<scène>-<phrase>.wav) remplace
la synthèse de cette phrase.
"""
import argparse, hashlib, json, os, re
import numpy as np
import sherpa_onnx as so
import soundfile as sf

# Mots mal lus par la voix : écrits comme ils se prononcent
PRONONCIATION = [
    (r'\bAirbnb\b', 'Air bi enne bi'), (r'\bGuidhôte\b', 'Guide hôte'), (r'\bDriing\b', 'Dring'),
    (r'\bmicro-BIC\b', 'micro bic'), (r'\bTVA\b', 'T V A'), (r'\bLMNP\b', 'L M N P'), (r'\bDPE\b', 'D P E'),
]

def dire(s):
    for a, b in PRONONCIATION:
        s = re.sub(a, b, s)
    return s

def rogne(x, sr, seuil=0.006, marge=0.04):
    """Retire les silences de début et de fin, avec une petite marge."""
    k = np.flatnonzero(np.abs(x) > seuil)
    if not len(k): return x
    m = int(marge * sr)
    return x[max(0, k[0] - m):k[-1] + m]

def main():
    p = argparse.ArgumentParser()
    p.add_argument('video'); p.add_argument('sortie'); p.add_argument('--modele', required=True)
    a = p.parse_args()
    v = json.load(open(a.video, encoding='utf-8'))
    d = a.modele.rstrip('/') + '/'
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
        supertonic=so.OfflineTtsSupertonicModelConfig(
            duration_predictor=d + 'duration_predictor.int8.onnx', text_encoder=d + 'text_encoder.int8.onnx',
            vector_estimator=d + 'vector_estimator.int8.onnx', vocoder=d + 'vocoder.int8.onnx',
            tts_json=d + 'tts.json', unicode_indexer=d + 'unicode_indexer.bin', voice_style=d + 'voice.bin'),
        num_threads=os.cpu_count() or 2)))
    sr = tts.sample_rate
    voix = v.get('voix', {})
    os.makedirs(a.sortie, exist_ok=True)
    son, t, temps = [], 0.0, []
    def silence(s):
        nonlocal t
        son.append(np.zeros(int(s * sr), dtype=np.float32)); t += int(s * sr) / sr
    for i, sc in enumerate(v['scenes']):
        debut = t
        silence(sc.get('silence_avant', 0.55 if i else 0.25))
        phrases = []
        for j, brut in enumerate(sc['dit']):
            # « ce qui est dit || ce qui est écrit » : la seconde partie sert aux sous-titres
            texte, _, ecrit = brut.partition(' || ')
            perso = os.path.join(a.sortie, 'jason', f'{i + 1:02d}-{j + 1:02d}.wav')
            if os.path.exists(perso):
                x, s2 = sf.read(perso, dtype='float32')
                x = x if x.ndim == 1 else x.mean(axis=1)
                if s2 != sr:
                    # Vrai filtre : une simple interpolation ajoutait un voile métallique dans les aigus (22/12/2026)
                    from scipy.signal import resample_poly
                    g = np.gcd(sr, s2); x = resample_poly(x, sr // g, s2 // g).astype(np.float32)
                # Même niveau d'une phrase à l'autre (mesuré sur la parole, pas sur les silences)
                parle = x[np.abs(x) > 0.02]
                if len(parle): x = np.clip(x * (0.12 / np.sqrt((parle ** 2).mean())), -0.98, 0.98)
            else:
                # Phrase déjà synthétisée avec la même voix : reprise telle quelle
                sid, vitesse, etapes = voix.get('sid', 5), voix.get('vitesse', 1.0), voix.get('etapes', 12)
                cle = hashlib.sha1(f'{sid}|{vitesse}|{etapes}|{dire(texte)}'.encode()).hexdigest()[:16]
                cache = os.path.join(a.sortie, 'cache', f'{cle}.wav')
                if not os.path.exists(cache):
                    g = so.GenerationConfig()
                    g.sid = sid; g.speed = vitesse; g.num_steps = etapes; g.extra = {'lang': 'fr'}
                    os.makedirs(os.path.dirname(cache), exist_ok=True)
                    sf.write(cache, np.asarray(tts.generate(dire(texte), g).samples, dtype=np.float32), sr)
                x, _ = sf.read(cache, dtype='float32')
            x = rogne(x, sr)
            phrases.append({'debut': round(t, 3), 'fin': round(t + len(x) / sr, 3), 'texte': ecrit or texte})
            son.append(x); t += len(x) / sr
            if j < len(sc['dit']) - 1: silence(sc.get('pause', 0.32))
        silence(sc.get('silence_apres', 0.45))
        temps.append({'debut': round(debut, 3), 'fin': round(t, 3), 'phrases': phrases})
    silence(v.get('silence_fin', 2.5)); temps[-1]['fin'] = round(t, 3)
    x = np.concatenate(son); x = x / max(1e-6, np.abs(x).max()) * 0.9
    sf.write(os.path.join(a.sortie, 'voix.wav'), x, sr)
    json.dump({'duree': round(t, 3), 'scenes': temps}, open(os.path.join(a.sortie, 'temps.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'voix : {t:.1f} s, {sum(len(s["phrases"]) for s in temps)} phrases')

main()

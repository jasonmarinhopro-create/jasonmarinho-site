"""Contrôle de la voix clonée : chaque phrase est réécoutée par Whisper et comparée au script.
  controler.py <video.json> <dossier> <modèle whisper small sherpa-onnx>
Affiche les phrases qui s'écartent du texte (les nombres écrits en chiffres comptent comme un écart)
et la vivacité (variation de hauteur, en demi-tons)."""
import difflib, json, re, sys, unicodedata
import librosa, numpy as np, sherpa_onnx as so
d = sys.argv[3].rstrip('/') + '/small-'
r = so.OfflineRecognizer.from_whisper(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', tokens=d + 'tokens.txt', language='fr', num_threads=4)
n = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', re.sub(r"[’'-]", ' ', s.lower())).encode('ascii', 'ignore').decode())
ecarts, st, total = 0, [], 0
for i, sc in enumerate(json.load(open(sys.argv[1], encoding='utf-8'))['scenes']):
    for j, b in enumerate(sc['dit']):
        k, t = f'{i + 1:02d}-{j + 1:02d}', b.split(' || ')[0]
        x, sr = librosa.load(f'{sys.argv[2]}/jason/{k}.wav', sr=16000)
        s = r.create_stream(); s.accept_waveform(sr, x); r.decode_stream(s); total += 1
        q = difflib.SequenceMatcher(None, n(t), n(s.result.text)).ratio()
        if q < .93: ecarts += 1; print(k, round(q, 2), '|', t, '=>', s.result.text.strip())
        f0 = librosa.yin(x, fmin=65, fmax=350, sr=sr); e = librosa.feature.rms(y=x)[0][:len(f0)]; f0 = f0[:len(e)][e > e.max() * .15]
        if len(f0) > 5: st.append(np.std(12 * np.log2(f0 / np.median(f0))))
print(f'contrôle : {total} phrases, {ecarts} à relire, vivacité {np.median(st):.1f} demi-tons')

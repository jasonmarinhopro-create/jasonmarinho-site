"""Narration avec la voix clonée : une phrase = un fichier jason/<scène>-<phrase>.wav (repris par voix.py)."""
import json,os,re,sys,time,torch,numpy as np,soundfile as sf
from qwen_tts import Qwen3TTSModel
video,sortie,modele,ref,reftxt=sys.argv[1:6]; torch.set_num_threads(4); torch.manual_seed(7)
m=Qwen3TTSModel.from_pretrained(modele,device_map='cpu',dtype=torch.bfloat16 if '17' in modele else torch.float32)
pr=m.create_voice_clone_prompt(ref_audio=ref,ref_text=open(reftxt,encoding='utf-8').read().strip())
os.makedirs(sortie+'/jason',exist_ok=True); t0=time.time()
seul=set(sys.argv[6].split(',')) if len(sys.argv)>6 else None
for i,sc in enumerate(json.load(open(video,encoding='utf-8'))['scenes']):
    for j,b in enumerate(sc['dit']):
        k=f'{i+1:02d}-{j+1:02d}'; f=f'{sortie}/jason/{k}.wav'
        if (seul and k not in seul) or (not seul and os.path.exists(f)): continue
        txt=re.sub(r'\bDriing\b','Dring',b.partition(' || ')[0])
        # Débit normal : 10 à 23 caractères par seconde ; en dehors, le modèle a répété ou coupé : on refait
        for essai in range(4):
            w,sr=m.generate_voice_clone(text=txt,language='French',voice_clone_prompt=pr); debit=len(txt)/(len(w[0])/sr)
            if 10<=debit<=23: break
            print(k,'refaite',round(debit),flush=True)
        sf.write(f,w[0],sr); print(k,round(len(w[0])/sr,1),round(time.time()-t0),flush=True)

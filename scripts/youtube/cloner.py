import torch,time,soundfile as sf,sys
from qwen_tts import Qwen3TTSModel
torch.set_num_threads(4)
t=time.time(); m=Qwen3TTSModel.from_pretrained('models/qwen',device_map='cpu',dtype=torch.float32); print('charge',time.time()-t)
ref,txt=sys.argv[1],open(sys.argv[2]).read().strip()
t=time.time(); w,sr=m.generate_voice_clone(text="Tu affiches ton logement à cent euros la nuit sur Airbnb. Dans cet exemple, il t'en reste quarante-trois.",language='French',ref_audio=ref,ref_text=txt)
sf.write('clone.wav',w[0],sr); print('gen',time.time()-t,'pour',len(w[0])/sr,'s')

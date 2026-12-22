import onnxruntime as ort,numpy as np,cv2,time
from pymatting import estimate_foreground_ml
im=cv2.cvtColor(cv2.imread('/home/user/jasonmarinho-site/jason-marinho.webp'),cv2.COLOR_BGR2RGB)
s=ort.InferenceSession('models/portrait.onnx',providers=['CPUExecutionProvider'])
x=(cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255-[.485,.456,.406])/[.229,.224,.225]
t=time.time();y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[-1][0,0];print(time.time()-t)
a=1/(1+np.exp(-y)) if y.min()<0 or y.max()>1 else y
a=cv2.resize(a.astype(np.float64),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1)
f=estimate_foreground_ml(im/255.,a)
o=(np.dstack([f,a]).clip(0,1)*255).astype(np.uint8)
cv2.imwrite('mini/jason.png',cv2.cvtColor(o,cv2.COLOR_RGBA2BGRA))
bg=np.array([0,60,50]);c=(f*255*a[...,None]+bg*(1-a[...,None])).astype(np.uint8)
cv2.imwrite('mini/jason-test.jpg',cv2.cvtColor(c,cv2.COLOR_RGB2BGR))

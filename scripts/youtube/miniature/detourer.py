import onnxruntime as ort,numpy as np,cv2,sys
M='models/portrait.onnx'
from pymatting import estimate_foreground_ml
s=ort.InferenceSession(M,providers=['CPUExecutionProvider'])
for src,dst in zip(sys.argv[1::2],sys.argv[2::2]):
    im=cv2.cvtColor(cv2.imread(src),cv2.COLOR_BGR2RGB)
    x=(cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255-[.485,.456,.406])/[.229,.224,.225]
    y=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype(np.float32)})[-1][0,0]
    a=1/(1+np.exp(-y)) if y.min()<0 or y.max()>1 else y
    a=cv2.resize(a.astype(np.float64),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).clip(0,1)
    f=estimate_foreground_ml(im/255.,a)
    o=(np.dstack([f,a]).clip(0,1)*255).astype(np.uint8); cv2.imwrite(dst,cv2.cvtColor(o,cv2.COLOR_RGBA2BGRA)); print(dst,o.shape)

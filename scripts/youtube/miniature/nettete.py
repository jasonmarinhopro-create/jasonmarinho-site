import torch,cv2,numpy as np,time
from spandrel import ModelLoader
m=ModelLoader().load_from_file('models/esrgan.pth').model.eval(); torch.set_num_threads(4)
im=cv2.imread('/home/user/jasonmarinho-site/jason-marinho.webp')[325:1030,285:812]
im=cv2.resize(im,None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA)
x=torch.from_numpy(im[:,:,::-1].copy()).permute(2,0,1)[None].float()/255
t=time.time(); out=[]
with torch.inference_mode():
    H=x.shape[2]; 
    for a in range(0,H,130):
        a0=max(0,a-12); b0=min(H,a+142); y=m(x[:,:,a0:b0]); out.append(y[:,:,(a-a0)*4:(a-a0)*4+(min(H,a+130)-a)*4])
y=torch.cat(out,2)[0].clamp(0,1).permute(1,2,0).numpy()[:,:,::-1]*255
print(time.time()-t,y.shape); cv2.imwrite('mini/jason-x3.png',y.astype(np.uint8))

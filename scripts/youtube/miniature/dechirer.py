import numpy as np,cv2
from PIL import Image,ImageFilter
rng=np.random.default_rng(3)
b=np.array(Image.open('billet.png')).astype(np.float32); H,W=b.shape[:2]
y=np.arange(H)
def bruit(e,amp):
    n=int(H/e)+3; return np.interp(y,np.arange(n)*e,rng.normal(0,amp,n))
bord=1350+(y-880)*-.10+bruit(170,26)+bruit(45,11)+bruit(9,4)
X=np.arange(W)[None,:]; B=bord[:,None]
note=(y<1345)[:,None]
def papier(cote,decal):
    b2=B+cote*(9+np.abs(bruit(14,7)))[:,None]          # fibre blanche qui dépasse
    im=b.copy(); a=b[...,3]
    if cote>0: garde=(X<b2)|~note; fibre=(X>=B)&(X<b2)&note
    else: garde=(X>b2)&note; fibre=(X<=B)&(X>b2)&note
    im[...,3]=a*garde
    tex=238+rng.normal(0,7,(H,W)); 
    for c in range(3): im[...,c]=np.where(fibre,tex-(6 if c==2 else 0),im[...,c])
    d=np.clip(np.abs(X-B)/26,0,1); 
    for c in range(3): im[...,c]*=np.where(note&~fibre,.86+.14*d,1)
    return Image.fromarray(im.clip(0,255).astype(np.uint8),'RGBA')
g=papier(1,0); d=papier(-1,0)
g=g.crop(g.getbbox()); d=d.crop(d.getbbox()); g.save('billet-g.png'); d.save('billet-d.png'); print(g.size,d.size)
c=Image.new('RGB',(1500,620),(0,70,58)); a=g.copy(); a.thumbnail((700,600)); c.paste(a,(10,10),a); a=d.rotate(-14,expand=True,resample=3); a.thumbnail((600,500)); c.paste(a,(720,60),a); c.save('t.jpg')

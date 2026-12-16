"""Bake the licensed Qwantani pure-sky RGBE into one continuous display-referred panorama."""
import numpy as np
from PIL import Image
from pathlib import Path
with Path('public/assets/sunset.hdr').open('rb') as f:
 while not (line:=f.readline()).startswith(b'-Y'):pass
 _,h,_,w=line.split();h=int(h);w=int(w);data=np.zeros((h,w,4),np.uint8)
 for row in data:
  assert f.read(2)==b'\x02\x02';assert int.from_bytes(f.read(2),'big')==w
  for c in range(4):
   x=0
   while x<w:
    n=f.read(1)[0]
    if n>128:n-=128;row[x:x+n,c]=f.read(1)[0]
    else:row[x:x+n,c]=list(f.read(n))
    x+=n
rgb=(data[:,:,:3]+0.5)*np.exp2(data[:,:,3:].astype(float)-136);ex=rgb*.65;pic=np.power(ex/(1+ex),1/2.2);Image.fromarray((255*pic).astype('uint8')).save('public/assets/dusk-360.jpg',quality=95)
# Night exposure grade of the same sky, blended by latitude; fixed direction per star.
y,x=np.mgrid[:h,:w];u=(x+.5)/w;v=(y+.5)/h;l=pic@np.array([.21,.72,.07]);alt=np.clip((.52-v)*2.2,0,1);night=np.stack([.08+.17*l,.13+.19*l,.22+.20*l],-1);night+=np.exp(-((v-.50)/.085)**2)[:,:,None]*np.array([.115,.062,.012]);rng=np.random.default_rng(27)
for i in range(580):
 px=int(rng.random()*w);py=int(np.arccos(rng.uniform(.05,.995))/np.pi*h);night[py,px,:]+=rng.uniform(.05,.28)*alt[py,px]
Image.fromarray((255*np.clip(night,0,1)).astype('uint8')).save('public/assets/night-360.jpg',quality=96)

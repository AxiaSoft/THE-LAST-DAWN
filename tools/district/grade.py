# Art-direct local scan derivatives. Rerun surfaces.py into a clean directory before grading again.
from pathlib import Path
from PIL import Image,ImageEnhance,ImageOps
import numpy as np
p=Path('public/assets/district');grades={'brick':('#483e36','#c1a18d',.69),'steel':('#405759','#b4bbb1',.84),'slab':('#686e69','#bbb7a5',.75),'plaster':('#7a7269','#ded3bf',.87),'timber':('#4e443c','#c3ac88',.73),'road':('#4b4d49','#b4b1a6',.84),'salt':('#81887e','#dbdace',.88),'roof':('#5b6767','#a6a9a1',.77),'turf':('#334a37','#aaa775',.7),'cloth':('#7c8074','#c7c4a8',.9),'ballast':('#646765','#bebaae',.83)}
for key,(a,b,t) in grades.items():
 f=p/(key+'-c.webp');im=Image.open(f).convert('RGB');chan=ImageOps.autocontrast(ImageOps.grayscale(im),cutoff=1);tone=ImageOps.colorize(chan,a,b);Image.blend(im,tone,t).save(f,'WEBP',quality=86)
r=np.random.default_rng(14);y,x=np.mgrid[:384,:384];v=.50+.235*np.cos(y/384*2*np.pi)+.041*np.sin(x*.053+y*.026)+.026*r.normal(size=(384,384));img=np.array([89,112,119])+v[:,:,None]*[78,73,61];Image.fromarray(np.uint8(np.clip(img,0,255))).save(p/'glass-c.webp','WEBP',quality=90)

# Transparent branch spray: leaves tapered individually along a curved midrib.
from PIL import Image,ImageDraw
import math,random
r=random.Random(417);im=Image.new('RGBA',(512,512));d=ImageDraw.Draw(im);defc=(92,95,57,255)
def sprig(x,y,a,L,n):
 pts=[(x+math.cos(a+t*.19)*L*t,y+math.sin(a+t*.19)*L*t)for t in [k/18 for k in range(19)]];d.line(pts,fill=(99,91,57,255),width=4)
 for i in range(n):
  t=(i+.7)/(n+.2);cx,cy=pts[int(t*18)]
  for side in [-1,1]:
   ang=a+side*r.uniform(.50,1.12);le=r.uniform(30,52)*(1-.27*t);vx,vy=math.cos(ang)*le,math.sin(ang)*le;w=r.uniform(.12,.22);p1=(cx+vx*.39-vy*w,cy+vy*.39+vx*w);p2=(cx+vx*.68-vy*w*.6,cy+vy*.68+vx*w*.6);p3=(cx+vx*.46+vy*w,cy+vy*.46-vx*w);tip=(cx+vx,cy+vy);sh=r.randint(-16,20);d.polygon([(cx,cy),p1,p2,tip,p3],fill=(109+sh,136+sh,78+sh,255));d.polygon([(cx,cy),tip,p3],fill=(87+sh,114+sh,69+sh,255));d.line([(cx,cy),tip],fill=(147+sh,154+sh,93+sh,255),width=1)
for side in [-1,1]:
 for i in range(6):
  x=198+i*11;y=448-i*59;a=-math.pi/2+side*(.93-.07*i);sprig(x,y,a,165-i*15,7)
d.line([(198,460),(229,279),(259,83),(262,38)],fill=defc,width=5);sprig(257,86,-1.49,65,4);im.save('public/assets/district/willow-spray.png')

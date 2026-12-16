"""Build three original weighted character GLBs. No source avatar geometry or skeleton is used.
Elliptical garment pattern sections, continuous tube limbs, sewn accessories, projected facial
albedo, independent child proportions, jaw weights and hand-authored cyclic joint animation.
"""
import numpy as np, math as m, json,struct,io
from pathlib import Path
from PIL import Image,ImageDraw
from face_mesh import fit
S=m.sin;C=m.cos;pi=m.pi
for who,height in [('leila',1.72),('nika',1.31),('sami',1.05)]:
 kid=who!='leila';small=who=='sami';sc=height/1.72;headscale=(1.23 if small else 1.13 if kid else 1);legscale=.94 if kid else 1
 b=bytearray();j={'asset':{'version':'2.0','generator':'AxiaSoft GS / hand-authored cast'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'Figure','children':[]}],'meshes':[],'skins':[],'accessors':[],'materials':[],'bufferViews':[],'images':[],'textures':[],'animations':[]};nodes=j['nodes'];pts={};pieces={}
 def view(raw):
  b.extend(bytes(-len(b)%4));v={'buffer':0,'byteOffset':len(b),'byteLength':len(raw)};b.extend(raw);j['bufferViews'].append(v);return len(j['bufferViews'])-1
 def acc(a,t,dtype='<f4',bounds=False):
  ar=np.asarray(a,dtype=dtype);c={'<f4':5126,'<u2':5123,'<u4':5125}[dtype];v={'bufferView':view(ar.tobytes()),'componentType':c,'count':len(ar),'type':t}
  if bounds:v.update(min=ar.reshape(len(ar),-1).min(0).tolist(),max=ar.reshape(len(ar),-1).max(0).tolist())
  j['accessors'].append(v);return len(j['accessors'])-1
 def mat(name,color,texture=None):
  rgb=[int(color[i:i+2],16)/255 for i in (0,2,4)];rgb=[((v+.055)/1.055)**2.4 for v in rgb];p={'baseColorFactor':rgb+[1],'roughnessFactor':.91,'metallicFactor':0};i=len(j['materials']);j['materials'].append({'name':name,'doubleSided':True,'pbrMetallicRoughness':p});pieces[i]=[[],[],[],[],[]]
  if texture:
   img=Image.open(texture).convert('RGB');img.thumbnail((768,768));data=io.BytesIO();img.save(data,'JPEG',quality=90);j['images'].append({'bufferView':view(data.getvalue()),'mimeType':'image/jpeg'});j['textures'].append({'source':len(j['images'])-1});p['baseColorTexture']={'index':len(j['textures'])-1}
  return i
 skin=mat('Skin','ba896b');hair=mat('Chestnut hair','322622');coat=mat('Brushed wool',{'leila':'586e6b','nika':'aa8553','sami':'738da0'}[who]);edge=mat('Bound edges','475052');pants=mat('Gabardine','49484a');boots=mat('Worn leather','493d34');scarf=mat('Handwoven shawl',{'leila':'986d54','nika':'7a5446','sami':'a3885c'}[who]);thread=mat('Ochre stitching','bd9d73');book=mat('Blue exercise book','586e7e');cream=mat('Paper edges','c7baa2');black=mat('Sole','393836');pin=mat('Aged brass','ac8660');
 # Coordinates are in adult pattern space until final scale. Head scaling is anatomical, not a uniform shrink.
 def deform(v):
  x,y,z=v
  if y>1.43:x*=headscale;z*=headscale;y=1.43+(y-1.43)*headscale
  if y<.86:y*=legscale
  else:y-=.86*(1-legscale)
  return np.array([x,y,z])*sc
 bones={};world=[]
 def bone(name,p,pos):
  pos=deform(pos);idx=len(nodes);nodes.append({'name':name,'translation':(pos-(pts[p] if p else 0)).tolist(),'children':[]});nodes[bones[p] if p else 0]['children'].append(idx);bones[name]=idx;pts[name]=pos;world.append(pos);return name
 bone('Hips',None,(0,.88,0));bone('Spine','Hips',(0,1.01,0));bone('Chest','Spine',(0,1.22,0));bone('Neck','Chest',(0,1.43,0));bone('Head','Neck',(0,1.49,0));bone('Jaw','Head',(0,1.54,.01));
 for side,sg in [('Left',1),('Right',-1)]:
  for n,p,pos in [('Thigh','Hips',(.088,.86,0)),('Shin',side+'Thigh',(.09,.481,.013)),('Foot',side+'Shin',(.09,.091,-.015)),('Arm','Chest',(.162,1.385,0)),('ForeArm',side+'Arm',(.202,1.116,-.025)),('Hand',side+'ForeArm',(.212,.887,.012))]:bone(side+n,p,(pos[0]*sg,pos[1],pos[2]))
 bone('ScarfTail','Chest',(.09,1.371,.105));bone('Braid','Head',(0,1.55,-.083));
 def surface(material,fn,nu,nv,joint,uvfun=None):
  pos,uv,ji,we,inds=pieces[material];base=len(pos)
  for h in range(nv+1):
   v=h/nv
   for w in range(nu+1):
    u=w/nu;xyz=fn(u,v);pos.append(deform(xyz));uv.append(uvfun(xyz,u,v) if uvfun else [u,1-v]);wt=joint(xyz,u,v) if callable(joint) else [(joint,1)];ji.append([bones[k]-1 for k,a in wt]+[0]*(4-len(wt)));we.append([a for k,a in wt]+[0]*(4-len(wt)))
  for h in range(nv):
   for w in range(nu):
    a=base+h*(nu+1)+w;inds.extend([a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1])
 def loft(material,rows,joint,n=28,fold=0):
  def f(u,v):
   q=v*(len(rows)-1);i=min(int(q),len(rows)-2);x,y,z,rx,rz=np.array(rows[i])*(1-(q-i))+np.array(rows[i+1])*(q-i);a=u*2*pi;w=1+fold*(S(a*7+v*2)+.5*S(a*13-v*3));return x+rx*S(a)*w,y,z+rz*C(a)*w
  surface(material,f,n,(len(rows)-1)*2,joint)
 def orb(material,x,y,z,rx,ry,rz,joint,n=20):
  surface(material,lambda u,v:(x+rx*S(2*pi*u)*S(pi*v),y-ry*C(pi*v),z+rz*C(2*pi*u)*S(pi*v)),n,max(8,n//2),joint)
 def blend(a,b,l,h):return lambda p,u,v:[(a,1-np.clip((p[1]-l)/(h-l),0,1)),(b,np.clip((p[1]-l)/(h-l),0,1))]
 def tube(material,points,r,joint,n=8):
  p=np.array(points);rows=[]
  for idx,k in enumerate(p):
   d=p[min(idx+1,len(p)-1)]-p[max(0,idx-1)];d=d/max(.0001,np.linalg.norm(d));a=np.cross(d,[0,0,1]);a=a/max(.0001,np.linalg.norm(a));c=np.cross(d,a);rows.append([k+r*(a*S(i*2*pi/n)+c*C(i*2*pi/n)) for i in range(n+1)])
  surface(material,lambda u,v:rows[round(v*(len(rows)-1))][round(u*n)],n,len(rows)-1,joint)
 def patch(material,vertices,joint):surface(material,lambda u,v:(1-v)*((1-u)*np.array(vertices[0])+u*np.array(vertices[1]))+v*((1-u)*np.array(vertices[2])+u*np.array(vertices[3])),4,4,joint)
 torso=blend('Hips','Chest',.96,1.27);rows=[(0,.71 if not kid else .79,0,.191,.118),(0,.76 if not kid else .81,0,.196,.12),(0,.91,0,.169,.113),(0,1.07,0,.145,.104),(0,1.19,.003,.153,.111),(0,1.29,0,.169,.119),(0,1.37,-.002,.18,.101),(0,1.399,0,.148,.08),(0,1.412,0,.084,.061)];loft(coat,rows,torso,40,.015)
 # Coat placket, lapels, welt pockets, visible buttonholes, wrist facings and shoe soles.
 tube(edge,[(-.018,y,z) for y,z in [(.72,.12),(.89,.117),(1.07,.108),(1.2,.116),(1.3,.12),(1.37,.101)]],.004,torso)
 for y,z in [(.82,.12),(.94,.114),(1.07,.109),(1.2,.119),(1.32,.116)]:orb(pin,-.014,y,z,.008,.008,.004,torso,12)
 for sg in [-1,1]:
  patch(edge,[(sg*.137,1.38,.054),(sg*.057,1.411,.068),(sg*.076,1.26,.115),(sg*.01,1.29,.124)],'Chest');patch(edge,[(sg*.059,.954,.107),(sg*.14,.997,.075),(sg*.064,.937,.107),(sg*.145,.978,.076)],torso)
 loft(skin,[(0,1.36,0,.062,.062),(0,1.45 if kid else 1.465,0,.048,.048),(0,1.466 if kid else 1.497,.004,.044,.046)],'Neck');
 for side,sg in [('Left',1),('Right',-1)]:
  def B(n):return side+n
  loft(pants,[(sg*.09,.091,-.013,.052,.055),(sg*.091,.19,-.01,.06,.062),(sg*.09,.39,.012,.063,.067),(sg*.09,.485,.015,.068,.074),(sg*.09,.59,.004,.07,.081),(sg*.088,.79,0,.083,.095),(sg*.084,.9,0,.085,.093)],blend(B('Shin'),B('Thigh'),.44,.53),24,.024)
  loft(boots,[(sg*.09,.025,.033,.063,.129),(sg*.09,.047,.035,.066,.132),(sg*.09,.072,.034,.061,.122),(sg*.09,.115,.002,.058,.083),(sg*.09,.174,-.012,.057,.057),(sg*.09,.18,-.01,.052,.053)],B('Foot'),24);loft(black,[(sg*.09,.014,.035,.063,.13),(sg*.09,.033,.035,.067,.133)],B('Foot')); 
  for y in [.095,.11,.125]:tube(pants,[(sg*.09-.027,y,.071),(sg*.09,y-.005,.087),(sg*.09+.027,y,.071)],.003,B('Foot'))
  loft(coat,[(sg*.21,.904,.014,.039,.035),(sg*.212,.925,.013,.043,.042),(sg*.214,1.025,-.002,.05,.048),(sg*.203,1.11,-.018,.048,.05),(sg*.193,1.2,-.015,.054,.061),(sg*.177,1.32,0,.067,.067),(sg*.16,1.387,0,.062,.058),(sg*.155,1.407,0,.032,.034)],blend(B('ForeArm'),B('Arm'),1.085,1.151),24,.028)
  loft(edge,[(sg*.21,.898,.016,.042,.038),(sg*.212,.929,.012,.044,.042)],B('ForeArm'))
  orb(skin,sg*.215,.856,.023,.032,.052,.018,B('Hand'));orb(skin,sg*.19,.854,.043,.012,.031,.013,B('Hand')); 
  for f in range(4):orb(skin,sg*(.193+f*.014),.806+abs(f-1)*.005,.025,.0085,.034-f*.002,.011,B('Hand'),12)
 # Cuff piping and coat hem embroidery form a repeating woven chevron, not painted skin.
 for side,sg in [('Left',1),('Right',-1)]:
  for t in range(9):
   angle=(t-4)*.26;xx=sg*.21+.043*S(angle);zz=.014+.041*C(angle)
   tube(thread,[(xx-.004,.918,zz),(xx,.913,zz+.0008),(xx+.004,.918,zz)],.0012,side+'ForeArm',5)
 if not kid:
  for i in range(28):
   aa=i*2*pi/28
   tube(edge,[(.197*S(aa),.747,.124*C(aa)),(.197*S(aa+.095),.738,.124*C(aa+.095)),(.197*S(aa+.19),.747,.124*C(aa+.19))],.002,torso,5)
 # Fully modelled, native-UV head/eyes/mouth fitted to the unchanged neck, coat and skin rig.
 fit(who,pieces,bones,deform,mat)
 if not kid:
  for i in range(3):loft(scarf,[(0,1.352+i*.016,0,.12-i*.01,.105-i*.007),(0,1.383+i*.016,0,.11-i*.009,.103-i*.007)],'Chest',36,.039)
  for sg in [-1,1]:
   rows=[(.075*sg,1.112+(sg+1)*.035,.127,.036,.008),(.09*sg,1.23,.132,.04,.01),(.082*sg,1.32,.124,.044,.012),(.063*sg,1.39,.098,.037,.016)];loft(scarf,rows,'ScarfTail',24,.12)
   for k in range(5):tube(thread,[(sg*.075+(k-2)*.011,rows[0][1],.127),(sg*.075+(k-2)*.011,rows[0][1]-.021,.128)],.0018,'ScarfTail')
 else:
  orb(book if small else scarf,0,1.19,-.129,.138,.153,.06,'Chest');
  for sg in [-1,1]:tube(scarf,[(sg*.09,1.08,.094),(sg*.115,1.25,.099),(sg*.12,1.38,.064),(sg*.115,1.4,-.04),(sg*.1,1.28,-.14)],.012,'Chest')
 def export():
  prim=[]
  for k,(pos,uv,ji,we,indices) in pieces.items():
   if not pos:continue
   p=np.array(pos);ind=np.array(indices).reshape(-1,3);n=np.zeros_like(p);fn=np.cross(p[ind[:,1]]-p[ind[:,0]],p[ind[:,2]]-p[ind[:,0]]);
   for h in range(3):np.add.at(n,ind[:,h],fn)
   n/=np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True));prim.append({'material':k,'attributes':{'POSITION':acc(p,'VEC3',bounds=True),'NORMAL':acc(n,'VEC3'),'TEXCOORD_0':acc(uv,'VEC2'),'JOINTS_0':acc(ji,'VEC4','<u2'),'WEIGHTS_0':acc(we,'VEC4')},'indices':acc(indices,'SCALAR','<u2')})
  j['meshes']=[{'name':who+' couture','primitives':prim}];inv=[]
  for xyz in world:
   mtx=np.eye(4);mtx[:3,3]=-xyz;inv.append(mtx.T.ravel())
  j['skins']=[{'joints':list(bones.values()),'skeleton':bones['Hips'],'inverseBindMatrices':acc(inv,'MAT4')}];nodes[0]['children'].append(len(nodes));nodes.append({'name':'TailoredFigure','mesh':0,'skin':0});
  for n in nodes:
   if not n.get('children'):n.pop('children',None)
  b.extend(bytes(-len(b)%4));j['buffers']=[{'byteLength':len(b)}];h=json.dumps(j,separators=(',',':')).encode();h+=b' '*(-len(h)%4);Path('public/assets/'+who+'-original.glb').write_bytes(b'glTF'+struct.pack('<IIII',2,28+len(h)+len(b),len(h),0x4e4f534a)+h+struct.pack('<II',len(b),0x004e4942)+b)
 export();print(who,len(world),'joints',len(b),'bytes')

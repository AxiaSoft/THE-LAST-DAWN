"""Fit native UV face topologies into the original coat rig without changing the body.
Leila/Nika: RPM head from the Wawa Sensei dialogue example (see ASSETS); Sami: local Arman.
Supply the female reference with FACE_REFERENCE, used only offline by sculpt_cast.py.
"""
import numpy as np, os,struct,json,io,tempfile
from pathlib import Path
from PIL import Image,ImageEnhance

def bare_face(im,who):
 # The two RPM templates share a face UV layout. Borrow clean skin (not painted hair)
 # for the boy's lower cheeks, then retone the lips and brows to natural family colours.
 im=im.resize((768,768));a=np.asarray(im,dtype=float);yy,xx=np.mgrid[:768,:768]/768
 if who=='sami':
  d=Path(os.environ.get('FACE_REFERENCE','/tmp/face-source.glb')).read_bytes();n=int.from_bytes(d[12:16],'little');j=json.loads(d[20:20+n]);buf=d[28+n:];m=next(q for q in j['materials'] if q['name']=='Wolf3D_Skin');src=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];v=j['bufferViews'][j['images'][src]['bufferView']];off=v.get('byteOffset',0);clean=np.asarray(Image.open(io.BytesIO(buf[off:off+v['byteLength']])).convert('RGB').resize((768,768)),float);k=np.clip((yy-.332)/.037,0,1)[...,None];a=a*(1-k)+clean*k
 # Reduce lipstick and makeup; keep the lip seam, philtrum and native AO.
 lips=np.exp(-((xx-.5)/.095)**4-((yy-.487)/.038)**4)*np.clip((a[:,:,0]-a[:,:,1]-23)/38,0,1);k=lips[...,None]*(.86 if who!='leila' else .64);a=a*(1-k)+(np.array([168,109,91])+(a.mean(2)-95)[...,None]*.64)*k
 if who!='sami':
  brow=(yy>.231)&(yy<.304)&(abs(xx-.5)<.16)&(a[:,:,2]>a[:,:,1]*1.03);a[brow]=np.array([77,57,46])+(a[brow].mean(1)-118)[:,None]*.53
 if who!='leila':
  line=(yy>.288)&(yy<.34)&(abs(xx-.50)<.165)&(a.mean(2)<65);a[line]=a[line]*.62+[38,27,23]
 a=np.clip(a,0,255).astype('uint8');return Image.fromarray(a)

def fit(who,parts,bones,deform,mat):
 small=who=='sami';kid=who!='leila';path='public/assets/arman.glb' if small else os.environ.get('FACE_REFERENCE','/tmp/face-source.glb');raw=Path(path).read_bytes();size=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+size]);buf=raw[28+size:];
 def view(i):
  v=j['bufferViews'][i];s=v.get('byteOffset',0);return buf[s:s+v['byteLength']]
 def arr(i):
  a=j['accessors'][i];n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']];t=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);v=j['bufferViews'][a['bufferView']];return np.ndarray((a['count'],n),dtype=t,buffer=view(a['bufferView']),offset=a.get('byteOffset',0),strides=(v.get('byteStride',t.itemsize*n),t.itemsize))
 mats={}
 for mesh in j['meshes']:
  if mesh['name'] not in ['Wolf3D_Head','EyeLeft','EyeRight','Wolf3D_Teeth','Wolf3D_Hair']:continue
  for p in mesh['primitives']:
   mi=p['material'];m=j['materials'][mi];rgb=m['pbrMetallicRoughness'];im=j['images'][j['textures'][rgb['baseColorTexture']['index']]['source']];
   if mi not in mats:
    with tempfile.NamedTemporaryFile(suffix='.png') as f:
     img=Image.open(io.BytesIO(view(im['bufferView']))).convert('RGB');
     if mesh['name']=='Wolf3D_Head':img=bare_face(img,who)
     if mesh['name']=='Wolf3D_Hair':
      grey=np.asarray(img.convert('L'),float);base=np.array([30,22,20]) if who!='nika' else np.array([45,31,24]);img=Image.fromarray(np.clip(base+grey[:,:,None]*np.array([.25,.20,.16]),0,255).astype('uint8'))
     img=ImageEnhance.Color(img).enhance(.9);img.save(f.name);mats[mi]=mat('Head / '+m['name'],'ffffff',f.name)
   pos,uv,ji,we,inds=parts[mats[mi]];base=len(pos);verts=arr(p['attributes']['POSITION']);uv.extend(arr(p['attributes']['TEXCOORD_0']).tolist());inds.extend((arr(p['indices']).flatten().astype(int)+base).tolist());ey=1.726 if small else 1.631
   for x,y,z in verts:
    y0=float(y-ey);below=max(0,min(1,-y0/.12));# Children have a shorter lower face, fuller cheeks, flatter midface and a broader brow.
    px=float(x)*(1.0 if not kid else 1.07+.075*np.exp(-((y0+.052)/.043)**2));py=1.571+y0*(.9 if not kid else .91-.22*below);pz=(float(z)-(.008 if small else .035))*(.94 if not kid else .83)-(.003 if small else 0);
    neck=max(0,min(1,(-y0-.12)/.05)) if mesh['name']=='Wolf3D_Head' else 0;px*=1-.64*neck;pz*=1-.54*neck;py-=neck*.017+(.043 if kid else .016)
    if mesh['name']=='Wolf3D_Hair' and who=='nika':py+=max(0,1.61-py)*.28
    pos.append(deform([px,py,pz]));jaw=max(0,min(1,(1.548-py)/.061))*max(0,min(1,(pz-.018)/.065));ji.append([bones['Head']-1,bones['Jaw']-1,0,0]);we.append([1-jaw,jaw,0,0])

"""Only emits Kiarash. Reuse the studio’s native garment/rig exporter, never run the legacy cast bake."""
from pathlib import Path
s=Path('tools/sculpt_cast.py').read_text().replace('from face_mesh import fit','').replace("[('leila',1.72),('nika',1.31),('sami',1.05)]","[('kiarash',1.88)]").replace("kid=who!='leila'","kid=False").replace("{'leila':'586e6b','nika':'aa8553','sami':'738da0'}[who]","'253846'").replace("{'leila':'986d54','nika':'7a5446','sami':'a3885c'}[who]","'813c38'").replace("'ba896b'","'c69b7f'").replace("'322622'","'232635'")
a=s.index(' fit(who');b=s.index(' def export()',a);s=s[:a]+''' # Angular chin, brow ridge and tapered temples; rings have intentionally planar cheeks.
 loft(skin,[(0,1.478,.026,.028,.040),(0,1.496,.023,.051,.063),(0,1.536,.013,.077,.081),(0,1.585,.007,.091,.09),(0,1.64,-.001,.092,.094),(0,1.69,-.004,.078,.087),(0,1.728,-.01,.03,.053)],'Head',24)
 iris=mat('Honey amber','ab823f');white=mat('Warm sclera','ded2b5');ink=mat('Lash ink','281f29');lip=mat('Lip','895b51');silver=mat('White forelock','b4b4af')
 for sg in [-1,1]:
  orb(skin,sg*.089,1.571,-.001,.016,.027,.014,'Head');orb(white,sg*.037,1.594,.087,.027,.010,.006,'Head');orb(iris,sg*.037,1.594,.092,.009,.009,.003,'Head');orb(ink,sg*.037,1.594,.095,.004,.007,.002,'Head');orb(white,sg*.037+.002,1.598,.097,.002,.002,.001,'Head');tube(ink,[(sg*.012,1.595,.094),(sg*.039,1.605,.091),(sg*.068,1.606,.069)],.0024,'Head');tube(hair,[(sg*.012,1.611,.095),(sg*.045,1.625,.087),(sg*.068,1.624,.068)],.004,'Head');loft(pin,[(sg*.161,1.38,0,.055,.057),(sg*.155,1.401,0,.052,.057)],'Chest',16)
 loft(skin,[(0,1.55,.091,.014,.013),(0,1.561,.097,.012,.018),(0,1.6,.088,.007,.008)],'Head',12);tube(lip,[(-.027,1.531,.091),(0,1.53,.098),(.025,1.535,.091)],.0028,'Jaw');loft(hair,[(0,1.635,-.013,.096,.10),(-.004,1.68,-.014,.098,.105),(-.012,1.731,-.018,.074,.084),(-.019,1.753,-.013,.024,.043)],'Head',22)
 for i in range(13):
  a=(i-6)*.28;xx=.09*S(a);zz=.093*C(a);loft(silver if i in [4,5] else hair,[(xx+.025,1.595+.031*C(a+1),zz+.007,.001,.002),(xx+.006,1.65,zz+.005,.019,.012),(xx-.028,1.705,zz-.014,.023,.017),(xx-.025,1.732,zz-.039,.006,.003)],'Head',8)
 loft(scarf,[(0,1.363,0,.115,.086),(0,1.444,0,.069,.068)],'Chest',26);patch(scarf,[(-.165,1.362,.065),(-.109,1.386,.096),(.106,1.017,.104),(.143,1.043,.091)],'Chest');loft(edge,[(0,1.025,0,.157,.112),(0,1.06,0,.152,.111)],'Spine');
 for i in range(3):tube(pin,[(.087,1.292-i*.014,.107),(.124,1.304-i*.014,.091)],.003,'Chest')
''' +s[b:];s=s.replace("  j['meshes']=[{'name':who+' couture','primitives':prim}]", """  for pr in prim:
   material=pr['material'];pos=np.array(pieces[material][0]);db=np.zeros_like(pos);dr=np.zeros_like(pos);y=pos[:,1]/sc;x=pos[:,0]/sc
   eye=(y>1.57)&(y<1.611)&(np.abs(x)>.01)&(pos[:,2]/sc>.066)
   if material in [white,iris,ink]:db[eye,1]=(1.594-y[eye])*sc*.98
   if material==hair:
    brow=(y>1.60)&(y<1.636)&(pos[:,2]/sc>.068)&(np.abs(x)<.075);dr[brow,1]=(.035-np.abs(x[brow]))*.32
   pr['targets']=[{'POSITION':acc(db,'VEC3',bounds=True)},{'POSITION':acc(dr,'VEC3',bounds=True)}]
  j['meshes']=[{'name':'Commander','extras':{'targetNames':['Blink','SetBrow']},'weights':[0,0],'primitives':prim}]""")
exec(compile(s,'commander-bake','exec'));import base64
p=Path('public/assets/kiarash-original.glb');Path('src/commander-packed.js').write_text("export default '"+base64.b64encode(p.read_bytes()).decode()+"';\n")

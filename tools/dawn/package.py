from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json
root='The-Last-Dawn/';archive=Path('The-Last-Dawn.zip');tmp=archive.with_suffix('.tmp');lines=json.loads(Path('src/dawn-lines.json').read_text());assert len(lines)==72
for lang in ('en','fa'):
 env=json.loads(Path('public/audio',lang,'envelopes.json').read_text());assert set(lines)<=set(env);assert all(Path('public/audio',lang,k+'.mp3').stat().st_size>800 for k in lines)
with ZipFile(tmp,'w',ZIP_DEFLATED,compresslevel=6) as z:
 for p in Path('dist').rglob('*'):
  if p.is_file():z.write(p,root+'game/'+str(p.relative_to('dist')))
 for d in ['src','tools','story','preservation','tests','quality']:
  for p in Path(d).rglob('*'):
   if p.is_file() and '__pycache__' not in p.parts:z.write(p,root+'source/'+str(p))
 for n in ['restore-assets.py','README.md','ASSETS.md','index.html','package.json','package-lock.json','vite.config.js']:z.write(n,root+'source/'+n)
 for n in ['README.md','ASSETS.md','play.py']:z.write(n,root+n)
 z.write('quality/WORLD-QA.md',root+'WORLD-QA.md')
with ZipFile(tmp) as z:assert z.testzip() is None and b'BUILD 5.0.0' in z.read(root+'game/index.html')
tmp.replace(archive);print(archive,archive.stat().st_size)

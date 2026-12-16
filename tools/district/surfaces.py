"""Vendor CC0 1k scans locally; keep base colour, tangent normal and packed AO/roughness/metal."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
from io import BytesIO
import requests,json
out=Path('public/assets/district');out.mkdir(parents=True,exist_ok=True)
ids={'brick':'brick_wall_001','salt':'painted_worn_brick','plaster':'peeling_painted_wall','slab':'concrete_floor_worn_001','timber':'wood_planks_dirt','steel':'green_metal_rust','roof':'corrugated_iron_02','ballast':'gravel_floor','turf':'leafy_grass','bark':'bark_willow','cloth':'denim_fabric','road':'cobblestone_embedded_asphalt','mud':'forest_floor','tile':'brick_pavement_02'}
def get(v):
 name,asset=v;data=requests.get('https://api.polyhaven.com/files/'+asset,timeout=12).json();low={k.lower():k for k in data};rec={}
 for slot,opts,size in [('c',['diffuse','diff','col','color'],1024),('n',['nor_gl'],512),('r',['arm','rough'],384)]:
  key=next(low[k] for k in opts if k in low);url=data[key]['1k']['jpg']['url'];dst=out/(name+'-'+slot+'.webp');rec[slot]=url
  if not dst.exists():
   r=requests.get(url,timeout=23);r.raise_for_status();im=Image.open(BytesIO(r.content)).convert('RGB');im.thumbnail((size,size));im.save(dst,'WEBP',quality=86 if slot=='c' else 83)
 print(name,flush=True);return {'key':name,'source':asset,'maps':rec}
with ThreadPoolExecutor(max_workers=6) as ex:r=list(ex.map(get,ids.items()))
(out/'sources.json').write_text(json.dumps(r,indent=2))

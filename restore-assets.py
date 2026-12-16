"""From source in the release download: restore editable media from the adjacent playable game."""
import shutil
from pathlib import Path
p=Path(__file__).resolve().parent
for source in (p.parent/'game').rglob('*'):
 if not source.is_file() or source.suffix in {'.js','.css','.html'}:continue
 path=p/'public'/source.relative_to(p.parent/'game');path.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(source,path)
print('Local media ready.')

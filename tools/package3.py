from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from hashlib import sha256
import json
root=Path(__file__).resolve().parents[1]
files=[root/'package.json',root/'package-lock.json']
files += list((root/'src').glob('*'))
files += [root/'assets/stone.webp',root/'assets/beam.webp',root/'assets/THREE-LICENSE.txt']
files += list((root/'assets/voices').glob('*'))+list((root/'assets/foley').glob('*'))
files += list((root/'tools').glob('*3.*'))
files += [p for p in (root/'round3').rglob('*') if p.is_file() and p.suffix not in ('.zip','.webm') and p.name!='diagnostic.js']
files=sorted(set(p for p in files if p.is_file()))
manifest={p.relative_to(root).as_posix():sha256(p.read_bytes()).hexdigest() for p in files}
manifest_path=root/'round3/evidence/manifest.json'
manifest_path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
files.append(manifest_path)
target=root/'长安-第三轮角色诊断样板.zip'
with ZipFile(target,'w',ZIP_DEFLATED,compresslevel=5) as z:
 for p in files:z.write(p,p.relative_to(root).as_posix())
with ZipFile(target) as z:
 assert z.testzip() is None
 for name,h in manifest.items():assert sha256(z.read(name)).hexdigest()==h
print(len(files),'files verified;',target.stat().st_size,'bytes')

"""Create a separate V2 release and never touch the V1 rollback archive."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZIP_STORED
from hashlib import sha256
import json
root=Path(__file__).resolve().parents[1]
items=['README.md','ART.md','SOURCES.md','package.json','package-lock.json','.gitignore','长安万家灯火.html']
files=[root/n for n in items]
for name in ('src','tools','assets','round2'):
    files.extend(sorted(f for f in (root/name).rglob('*') if f.is_file()
      and '__pycache__' not in f.parts and f.name not in ('film.mjs','photos.mjs')))
assert len(list((root/'round2').glob('*.mp4')))==3
assert len(list((root/'round2/portraits').glob('*.jpg')))==8
assert len(list((root/'assets/foley').glob('*.mp3')))==17
for row in json.loads((root/'assets/voices/index.json').read_text('utf8')):
    assert (root/'assets/voices'/row['file']).is_file()
path=root/'长安万家灯火-第二版完整交付.zip'
with ZipFile(path,'w') as z:
    for f in files:
        z.write(f,f.relative_to(root).as_posix(),compress_type=ZIP_STORED if f.suffix in ('.jpg','.mp3','.mp4','.png','.webp') else ZIP_DEFLATED)
with ZipFile(path) as archive:
    assert archive.testzip() is None
    for f in files:
        assert sha256(archive.read(f.relative_to(root).as_posix())).digest()==sha256(f.read_bytes()).digest()
    print(len(files),'files verified,',path.stat().st_size,'bytes')

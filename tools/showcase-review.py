"""Sample the delivered cut around the edits and measure the final mix."""
from pathlib import Path
import subprocess
from PIL import Image

video = '发布版/长安万家灯火-竖屏展示.mp4'
temp = Path('tmp/v2-showcase')
times = [.95, 2.35, 4.43, 5.65, 7.5, 8.8, 11.0, 13.98, 16.8, 18.9, 21.05, 24.3, 27.75, 31.7, 33.72]
sheet = Image.new('RGB',(1200,1281),'#17141b')
for i,t in enumerate(times):
    out = temp/'inspect.jpg'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t),'-i',video,'-frames:v','1',
        '-vf','scale=240:426','-q:v','2',str(out)],check=True)
    with Image.open(out) as im:
        sheet.paste(im,((i % 5)*240,(i // 5)*427))
sheet.save(temp/'release-review.jpg',quality=95)
stats = subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',video,'-vn','-af',
    'loudnorm=I=-15:TP=-1.8:LRA=9:print_format=json','-f','null','-'],capture_output=True,check=True)
sample = stats.stderr.decode('utf8','replace')
print(sample[sample.rfind('{'):].strip())

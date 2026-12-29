"""Verify the exported live recordings and document the actual audio/video streams."""
from pathlib import Path
from subprocess import check_output,STDOUT
import json,re
root=Path('round2')
rows=[]
for name in sorted(root.glob('*.mp4')):
    info=json.loads(check_output(['ffprobe','-loglevel','error','-show_entries','stream=codec_name,width,height,r_frame_rate,channels,duration,nb_frames','-of','json',str(name)]))['streams']
    video=next(t for t in info if t['codec_name']=='h264')
    audio=next(t for t in info if t['codec_name']=='aac')
    assert audio['channels']==2 and video['width']==1600 and video['height']==900
    assert abs(float(video['duration'])-float(audio['duration']))<.2
    data=check_output(['ffmpeg','-v','info','-nostats','-i',str(name),'-af','volumedetect','-f','null','-'],stderr=STDOUT).decode('utf-8','replace')
    db={k:float(v) for k,v in re.findall(r'(max_volume|mean_volume): ([-.0-9]+) dB',data)}
    assert -45<db['mean_volume']<-6
    rows.append(dict(file=name.name,video=video,audio=audio,**db))
    print(name.name,video['duration'],audio['duration'],db)
assert len(rows)==3
(root/'test/media.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),'utf8')

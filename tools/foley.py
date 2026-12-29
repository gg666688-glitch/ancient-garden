"""Derive the small in-game layers from the CC0 high-quality MP3 files in tmp/fx."""
from pathlib import Path
import subprocess as sp
import math, json
root=Path(__file__).resolve().parents[1]
out=root/'assets/foley'
out.mkdir(parents=True,exist_ok=True)
clips=[
 ('bed','bed',2.15,38,2,1.3), ('talk','bed',42,18,1,1.4),
 ('laugh','laugh',.065,2.43), ('laughB','laugh2',.36,2.75),('chuckle','kid',.98,2.25),
 ('cheer','cheer',5.7,2.25),('china','cup',2.19,.8),('clink','cup',.46,.77),
 ('pot','soup',2.2,7,1,.48),('drum','drum',.15,2.48),('bell','bell',2.19,9.3,1,1.55)
]+[('step'+str(i),'step',s-.042,.37) for i,s in enumerate([.182,.825,2.111,3.447,4.104,6.012])]
for name,src,start,dur,*opts in clips:
    stereo,tail=opts or (1,.065)
    # Peak normalize isolated strikes. Longer ambiences are loudness matched.
    chain='highpass=f='+('32' if src in ('drum','bell') else '97')
    if src in ['bed','soup']:chain+=',lowpass=f=5300'
    if src=='bed':chain+=',loudnorm=I=-19:TP=-2:LRA=9'
    else:
        import array
        data=sp.check_output(['ffmpeg','-v','error','-ss',str(start),'-i',str(root/'tmp/fx'/(src+'.mp3')),'-t',str(dur),'-af',chain,'-ar','24000','-ac','1','-f','s16le','-'])
        pk=max(map(abs,array.array('h',data)))
        chain+=',volume='+str(round(24000/max(1,pk),4))
    chain+=f',afade=t=in:d={.6 if src=="bed" else .017},afade=t=out:st={dur-tail}:d={tail}'
    sp.run(['ffmpeg','-y','-v','error','-ss',str(start),'-i',str(root/'tmp/fx'/(src+'.mp3')),'-t',str(dur),'-af',chain,'-ar','32000','-ac',str(stereo),'-b:a','104k' if stereo==2 else '64k',str(out/(name+'.mp3'))],check=True)
print('clips',len(clips),'bytes',sum(f.stat().st_size for f in out.glob('*.mp3')))

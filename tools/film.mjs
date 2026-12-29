import {open,still} from './browser.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const {b,p,errors}=await open(1920,1080);
try{
 const len=await p.evaluate(()=>capture.duration);
 const fps=24;
 await mkdir('tmp',{recursive:true});
 await mkdir('shots',{recursive:true});
 await p.evaluate(async len=>{
   const shots=[];
   for(let cycle=0;cycle<4;cycle++)for(const s of [1.12,1.31,1.67,3.83,5.19,7.03,8.1,10.01,10.33,11,11.61]){
     const sec=s+13.52*cycle-1.61+.21;
     if(sec>=0&&sec<len)shots.push(sec)
   }
   const buf=await capture.score(len,shots);
   const left=buf.getChannelData(0),right=buf.getChannelData(1);
   const pcm=new Int16Array(left.length*2);
   for(let i=0;i<left.length;i++){
     pcm[2*i]=Math.min(32767,Math.max(-32767,left[i]*32767));
     pcm[2*i+1]=Math.min(32767,Math.max(-32767,right[i]*32767));
   }
   window.data=new Uint8Array(pcm.buffer)
 },len);
 const audio=[];
 for(let i=0;i<len*48000*4;i+=262144)audio.push(Buffer.from(await p.evaluate(i=>{
    let s='';for(let j=i;j<i+262144;j+=8192)s+=String.fromCharCode(...window.data.subarray(j,j+8192));return btoa(s)
 },i),'base64'));
 await writeFile('tmp/sound.pcm',Buffer.concat(audio));
 const ff=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','pipe:0','-f','s16le','-ar','48000','-ac','2','-i','tmp/sound.pcm','-c:v','libx264','-threads','6','-preset','fast','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-c:a','aac','-b:a','192k','-movflags','+faststart','长安夜游.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']});
 const end=once(ff,'close');
 const photos={10:'01-华灯初上',302:'02-灯下炊烟',424:'03-锦绣游街',593:'04-花间小院',734:'05-回望南市',993:'06-火树银花'};
 for(let i=0;i<len*fps;i++){
   const jpg=await still(p,i/fps,.963);
   if(photos[i])await writeFile('shots/'+photos[i]+'.jpg',jpg);
   if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
   if(i%168===0)console.log(i,'/',len*fps);
 }
 ff.stdin.end();
 if((await end)[0]!==0||errors.length)throw new Error('Check ffmpeg / renderer');
 console.log('video ready')
}finally{await b.close()}

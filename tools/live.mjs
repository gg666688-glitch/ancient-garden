// V2 evidence: record the live WebGL drawing buffer and its actual Web Audio
// destination together in Chrome. No frame stepping or external dub.
import {open} from './browser.mjs';
import {mkdir,writeFile,appendFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const scenes={
  chase:['01-逐灯小儿',14.2,0],
  street:['02-灯市众生',35,23],
  stroll:['03-沿街听市',19,18]
};
const quick=process.env.SAMPLE==='1';
await mkdir('round2',{recursive:true});await mkdir('tmp',{recursive:true});
for(const name of process.argv.slice(2).length?process.argv.slice(2):Object.keys(scenes)){
 const [title,duration,start]=scenes[name],w=quick?1152:1600,h=w*9/16;
 const {b,p,errors}=await open(w,h);
 try{
   const path='tmp/'+name+'.webm';
   await writeFile(path,Buffer.alloc(0));
   await p.exposeFunction('pushChunk',async str=>appendFile(path,Buffer.from(str,'base64')));
   await p.keyboard.press('m');
   await p.evaluate(async()=>{await capture.audio.data.ready});
   // Camera choreography only. The actors and audio run unmodified.
   await p.evaluate(({name,start})=>{
     const g=capture;
     g.walk(0,32.5,0,.025);
     if(name!=='stroll')g.camera((c,t)=>{
       const u=t-start;
       function aim(x,y,z,tx,ty,tz,fov){
         c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.fov=fov
       }
       if(name==='chase'){
         const kids=g.world.life.actors.filter(a=>a.role==='child');
         let X=0,Z=0;
         for(const a of kids){X+=a.x/3;Z+=a.z/3}
         // A moving three-quarter dolly leads the group, then rises over
         // the southern turn so their return stays visible in one shot.
         const smooth=q=>{q=Math.min(1,Math.max(0,q));return q*q*(3-2*q)};
         const pan=smooth((u-5.7)/4.6);
         const angle=.43+pan*2.3+.78*smooth((u-8.8)/2.65);
         const dx=4.25*Math.sin(angle);
         const dz=5.82*Math.cos(angle);
         const elev=2.17+.68*Math.sin(pan*Math.PI)+.12*Math.cos(.65*u);
         aim(X+dx,elev,Z+dz,X,.91,Z,40.5+pan*4.5)
       }else if(u<7.7){
         aim(2.36+.19*Math.sin(u*.35),1.63,29.79+u*.255,4.15,1.31,30.66,55)
       }else if(u<15.2){
         const s=u-7.7;aim(-2.22-s*.075,1.96+.12*Math.cos(s*.34),23.57-.27*s,-5.23,1.32,19.77,46)
       }else if(u<21.7){
         const s=u-15.2;aim(2.52-s*.15,1.85+.1*s,3.28-.43*s,5.4,1.46,.23,51)
       }else if(u<27.6){
         const s=u-21.7;aim(6.69+.41*s,2.17+.095*s,-8.29-.23*s,13,2.84,-6.84,59)
       }else{
         const s=u-27.6;aim(.8-.21*s,2.7+.67*s,-34+s*1.03,0,8.66+.92*s,-55,56)
       }
     });
     g.startTime(start);
   },{name,start});
   await p.evaluate(async()=>{
     const g=capture, c=g.renderer.domElement;
     const stream=c.captureStream(30);
     stream.addTrack(g.audio.stream().getAudioTracks()[0]);
     const type=['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus'].find(x=>MediaRecorder.isTypeSupported(x));
     const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:11500000,audioBitsPerSecond:178000});
     let queue=Promise.resolve();
     const samples=[];
     recorder.ondataavailable=e=>{queue=queue.then(async()=>{
       const data=new Uint8Array(await e.data.arrayBuffer());let str='';
       for(let i=0;i<data.length;i+=8192)str+=String.fromCharCode(...data.subarray(i,i+8192));
       await window.pushChunk(btoa(str));
     })};
     window.finishRecord=()=>new Promise(resolve=>{
       recorder.onstop=async()=>{await queue;resolve({events:g.audio.data.events,samples,elapsed:(performance.now()-origin)/1000,codec:type,frames,gl:g.renderer.getContext().getError()})};
       recorder.stop()
     });
     const origin=performance.now();let frames=0,last=-1;
     function inspect(ts){
       const t=(ts-origin)/1000;
       if(t-last>.4){
         last=t;
         const kids=g.world.life.actors.filter(a=>a.role==='child');
         samples.push({sec:+t.toFixed(3),game:+g.time().toFixed(3),kids:kids.map(a=>[+a.x.toFixed(2),+a.z.toFixed(2)]),pos:g.state().pos})
       }
       frames++;requestAnimationFrame(inspect)
     }
     recorder.start(650);g.play();requestAnimationFrame(inspect)
   });
   if(name==='stroll'){
     await p.waitForTimeout(5450);
     await p.mouse.move(800,404);await p.mouse.down();await p.mouse.move(585,425,{steps:32});await p.mouse.up();
     await p.waitForTimeout(1600);
     await p.mouse.down();await p.mouse.move(800,404,{steps:32});await p.mouse.up();
     await p.keyboard.down('w');await p.waitForTimeout(4370);await p.keyboard.up('w');
     await p.mouse.down();await p.mouse.move(1110,397,{steps:42});await p.mouse.up();
     await p.waitForTimeout(4650);
   }else await p.waitForTimeout(1000*duration);
   const stats=await p.evaluate(()=>window.finishRecord());
   assert.equal(errors.length,0);assert.equal(stats.gl,0);
   stats.fps=+(stats.frames/stats.elapsed).toFixed(1);
   console.log(name,stats.fps,stats.events.map(e=>e.kind+'@'+e.t).join(','));
   await writeFile('round2/'+name+'.json',JSON.stringify(stats,null,1));
   const out='round2/'+title+'.mp4';
   execFileSync('ffmpeg',['-v','error','-y','-i',path,'-vf','fps=30,format=yuv420p','-c:v','libx264','-threads','6','-crf','17','-preset','veryfast','-c:a','aac','-b:a','192k','-movflags','+faststart',out],{windowsHide:true});
   execFileSync('ffmpeg',['-v','error','-y','-i',out,'-vf','fps=12/'+(duration-.1)+',scale=416:234,tile=3x4','-frames:v','1','-q:v','2','tmp/'+name+'-sheet.jpg'],{windowsHide:true});
   execFileSync('ffmpeg',['-v','error','-y','-i',out,'-vn','-ac','1','-ar','16000','tmp/'+name+'-monitor.wav'],{windowsHide:true})
 }finally{await b.close()}
}

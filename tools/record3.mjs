import {chromium} from 'playwright-core';
import {writeFile,appendFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
try{
for(const [name,mode,view,selected,seconds]of [['行走','walk','quarter',-1,8],['儿童奔跑','run','side',2,7],['转身与待机','turn','front',-1,9],['身份动作','gesture','front',-1,7]].filter(a=>process.argv.length<3||process.argv.slice(2).includes(a[0]))){
 const p=await b.newPage({viewport:{width:1600,height:900}}),file='round3/evidence/'+name+'.webm';
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await writeFile(file,Buffer.alloc(0));
 await p.exposeFunction('saveChunk',data=>appendFile(file,Buffer.from(data,'base64')));
 await p.goto(pathToFileURL(process.cwd()+'/round3/角色样板.html').href);await p.waitForFunction(()=>window.ready);
 await p.evaluate(({mode,view,selected})=>{
  sample.select(selected);sample.view(view);sample.seek(0,mode);document.getElementById('ui').hidden=true;
  const recorder=new MediaRecorder(sample.renderer.domElement.captureStream(30),{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:10000000});
  let queue=Promise.resolve();
  recorder.ondataavailable=e=>{queue=queue.then(async()=>{const a=new Uint8Array(await e.data.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));await window.saveChunk(btoa(s))})};
  window.stopRecording=()=>new Promise(resolve=>{recorder.onstop=async()=>{await queue;resolve()};recorder.stop()});recorder.start(500);
 },{mode,view,selected});
 await p.waitForTimeout(seconds*1000);await p.evaluate(()=>stopRecording());
 if(errors.length)throw Error(errors.join('\n'));
 execFileSync('ffmpeg',['-y','-v','error','-i',file,'-vf','fps=30,format=yuv420p','-c:v','libx264','-crf','18','-threads','6','-movflags','+faststart','round3/'+name+'.mp4'],{windowsHide:true});
 execFileSync('ffmpeg',['-y','-v','error','-i','round3/'+name+'.mp4','-vf','fps=6/'+seconds+',scale=480:270,tile=3x2','-frames:v','1','round3/evidence/'+name+'-sheet.jpg'],{windowsHide:true});
 await p.close();console.log(name,'recorded');
}
}finally{await b.close()}

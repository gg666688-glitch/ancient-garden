import {open, still} from './browser.mjs';
import {mkdir,writeFile,appendFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {directPreview, clockStart, cuts, length} from './showcase-camera.mjs';
import {createHash} from 'node:crypto';

const directory = 'tmp/v2-showcase';
await mkdir(directory,{recursive:true});
const mock = process.argv.includes('--preview');
const {p,b,errors} = await open(mock ? 720 : 1080, mock ? 1280 : 1920);
try{
  const entry = await readFile('长安万家灯火.html');
  const expected = 'f138b24d27effbf1d4c0334ca112a5862734fe6d4b0325cb565a1b4c00d5ab0b';
  assert.equal(createHash('sha256').update(entry).digest('hex'),expected,'Expected the archived second edition');
  await p.evaluate(direct => {
    capture.walk(0,32.5,0,.025);
    capture.camera(eval('('+direct+')'));
  },directPreview.toString());
  if(mock){
    let i=0;
    for(const start of cuts.slice(0,-1)){
      for(const delta of [.26, 2.32]){
        await p.evaluate(t=>{capture.startTime(t);capture.startTime(t)},clockStart+start+delta);
        await writeFile(directory+'/preview-'+(i++)+'.jpg', await still(p,null,.94));
      }
    }
  }else{
    const path = directory+'/live.webm';
    await writeFile(path,Buffer.alloc(0));
    await p.exposeFunction('saveClipChunk',str=>appendFile(path,Buffer.from(str,'base64')));
    await p.keyboard.press('m');
    await p.evaluate(async()=>capture.audio.data.ready);
    await p.evaluate(({time,length})=>{
      capture.startTime(time);
      const canvas=capture.renderer.domElement;
      const stream=canvas.captureStream(30);
      stream.addTrack(capture.audio.stream().getAudioTracks()[0]);
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:18500000,audioBitsPerSecond:192000});
      let queue=Promise.resolve();
      recorder.ondataavailable=({data})=>{
        queue=queue.then(async()=>{
          const bytes=new Uint8Array(await data.arrayBuffer());
          let s='';
          for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
          await window.saveClipChunk(btoa(s));
        });
      };
      window.recording = new Promise(resolve=>{
        recorder.onstop=async()=>{
          await queue;
          resolve({actualEnd:capture.time(),size:[canvas.width,canvas.height],events:capture.audio.data.events});
        };
      });
      recorder.start(650);
      capture.play();
      const stop=()=>{
        if(capture.time() < time + length + .6)requestAnimationFrame(stop);
        else recorder.stop();
      };
      requestAnimationFrame(stop);
    },{time:clockStart,length});
    const timeout = setTimeout(()=>b.close(),70000);
    try{
      const stats = await p.evaluate(()=>window.recording);
      assert.deepEqual(stats.size,[1080,1920]);
      await writeFile(directory+'/recording.json',JSON.stringify(stats,null,2));
      console.log(stats.actualEnd,stats.events.map(e=>e.kind+'@'+e.t).join(' '));
    }finally{clearTimeout(timeout)}
  }
  assert.deepEqual(errors,[]);
}finally{await b.close()}


import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
const results=[];
try{
for(const edition of ['before','after']){
 const p=await b.newPage({viewport:{width:1440,height:900}});const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(pathToFileURL(process.cwd()+(edition==='after'?'/round3/角色样板.html':'/round3/before/第二版角色复现.html')).href);
 await p.waitForFunction(()=>window.ready);await p.evaluate(()=>{sample.pause(true);document.getElementById('ui').hidden=true});
 for(const [name,time,mode,view,selected] of [
 ['group',0,'idle','front',-1],['front',0,'idle','front',-1],['man-side',0,'idle','side',0],['man-back',0,'idle','back',0],['woman-side',0,'idle','side',1],['woman-back',0,'idle','back',1],['child-side',0,'idle','side',2],['child-back',0,'idle','back',2],
 ['child-defect',.124,'run','side',2],['man-defect',0,'walk','side',0],
 ['woman',0,'idle','front',1],['man',0,'idle','front',0],['child',0,'idle','front',2],
 ['stride',.27,'walk','side',0],['child-stride',.285,'run','front',2]]){
   await p.evaluate(({time,mode,view,selected})=>{sample.select(selected);sample.view(view);sample.seek(time,mode)}, {time,mode,view,selected});
   await p.screenshot({path:'round3/shots/'+edition+'-'+name+'.jpg',quality:95})
 }
 await p.evaluate(()=>{sample.select(-1);sample.view('front');sample.seek(0,'walk');sample.pause(false)});
 await p.waitForTimeout(700);
 const perf=await p.evaluate(async()=>{const intervals=[];let last=performance.now(),start=last;for(let i=0;i<150;i++){const t=await new Promise(requestAnimationFrame);intervals.push(t-last);last=t}intervals.sort((a,b)=>a-b);return {fps:150000/(last-start),p95:intervals[142],...sample.renderer.info.render}});
 if(errors.length)throw Error(errors.join('\n'));
 results.push({edition,...perf});await p.close();
}
await writeFile('round3/evidence/performance.json',JSON.stringify(results,null,2));console.log(results);
}finally{await b.close()}

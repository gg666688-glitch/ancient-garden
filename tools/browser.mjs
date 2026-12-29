import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
export async function open(width=1600,height=900,capture=true){
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
 const p=await b.newPage({viewport:{width,height}});const errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-1200));errors.push(m.text())}});
 await p.goto(pathToFileURL('长安万家灯火.html').href+(capture?'?capture':''));
 await p.waitForFunction(()=>window.ready,null,{timeout:35000});
 return {b,p,errors}
}
export async function still(p,time,q=.94){
 const url=await p.evaluate(([s,q])=>{
   if(s!=null)capture.frame(s);
   return document.querySelector('canvas').toDataURL('image/jpeg',q)
 },[time,q]);
 return Buffer.from(url.split(',')[1],'base64')
}

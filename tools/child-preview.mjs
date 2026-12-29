import {chromium} from 'playwright-core';import {pathToFileURL} from 'node:url';import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
try{const p=await b.newPage({viewport:{width:1440,height:1000}});p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,700))});
await p.goto(pathToFileURL(process.cwd()+'/round3-child/儿童样板.html').href);await p.waitForFunction(()=>window.ready,null,{timeout:60000});
console.log(await p.evaluate(()=>childSample.actor.meshes));
await p.evaluate(()=>{childSample.pause(true);document.getElementById('ui').hidden=true});
for(const [name,a]of [['front',0],['side',Math.PI/2],['back',Math.PI]]){await p.evaluate(a=>{childSample.view(a);childSample.seek(0)},a);await p.screenshot({path:'round3-child/shots/preview-'+name+'.jpg',quality:95})}
await writeFile('round3-child/evidence/source-meshes.json',JSON.stringify(await p.evaluate(()=>childSample.actor.meshes),null,2));
}finally{await b.close()}

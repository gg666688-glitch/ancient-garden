import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>长安 · 四类角色样板验收</title><style>body{margin:0;background:#122437;color:#ffe3b0;font:15px KaiTi,serif}canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#ui{position:fixed;bottom:20px;left:20px;right:20px;padding:15px 20px;background:#180e16d9;border:1px solid #bd8b51}b{font-size:23px;font-weight:normal}span{margin-left:20px;color:#ddab7b}p{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}button{font:inherit;color:#ffe3b0;padding:7px 13px;background:#59291f;border:1px solid #b98953;cursor:pointer}button:hover{background:#965329}small{color:#e4bf88}</style><div id="ui"></div><script>/*PROGRAM*/</script>`;

const r=await build({
  entryPoints:['round3/src/sample.js'],
  bundle:true,write:false,format:'iife',minify:true,
  loader:{'.webp':'dataurl'},
  plugins:[{name:'staged-characters',setup(b){
    b.onLoad({filter:/[\\/]crowd.js$/},async()=>({
      contents:await readFile('round3/src/crowd.js','utf8'),
      loader:'js',resolveDir:resolve('round3/src')
    }));
  }}]
});
await writeFile('round3/角色样板.html',html.replace('/*PROGRAM*/',()=>r.outputFiles[0].text.replaceAll('</script','<\\/script')));

const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
try{
  const p=await b.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.goto(pathToFileURL(process.cwd()+'/round3/角色样板.html').href);
  await p.waitForFunction(()=>window.ready);
  await p.evaluate(()=>{sample.pause(true);document.getElementById('ui').hidden=true});

  const shots=[
    ['group',0,'idle','front',-1],
    ['close-man',0,'idle','closeup',0],
    ['close-woman',0,'idle','closeup',1],
    ['close-child',0,'idle','closeup',2],
    ['close-elder',0,'idle','closeup',3],
    ['man',0,'idle','front',0],
    ['woman',0,'idle','front',1],
    ['child',0,'idle','front',2],
    ['elder',0,'idle','front',3],
    ['man-walk',.28,'walk','side',0],
    ['child-run',.14,'run','side',2],
    ['child-run-front',.28,'run','front',2]
  ];
  for(const [name,time,mode,view,selected] of shots){
    await p.evaluate(({time,mode,view,selected})=>{
      sample.select(selected);sample.view(view);sample.seek(time,mode);
    },{time,mode,view,selected});
    await p.screenshot({path:'round3/shots/v4-'+name+'.jpg',quality:95});
  }
  await p.evaluate(()=>{sample.select(-1);sample.view('front');sample.seek(0,'walk');sample.pause(false)});
  await p.waitForTimeout(600);
  const perf=await p.evaluate(async()=>{
    const intervals=[];let last=performance.now(),start=last;
    for(let i=0;i<120;i++){const t=await new Promise(requestAnimationFrame);intervals.push(t-last);last=t}
    intervals.sort((a,b)=>a-b);
    return {fps:Math.round(1200000/(last-start))/10,p95:Math.round(intervals[114]*10)/10,...sample.renderer.info.render};
  });
  if(errors.length)throw Error(errors.join('\n'));
  console.log('SAMPLES PASS:',perf);
}finally{await b.close()}

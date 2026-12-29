// Rebuild both editions in the same V1 street. Only actor placement is
// fixed: the scene, lights, renderer and shader pipeline are the game's.
// Usage: node tools/portraits.mjs [path-to-original-archive.zip]
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {mkdir,readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const archive=resolve(process.argv[2]||'长安万家灯火-完整交付.zip');
const trial=process.argv.includes('--trial');
const render=trial?'tmp':'round2/portraits';
await Promise.all([mkdir('tmp',{recursive:true}),mkdir(render,{recursive:true})]);
const root=await mkdtemp(resolve('tmp/tailor-static-'));
const extract=`
from pathlib import Path
from zipfile import ZipFile
import sys
with ZipFile(sys.argv[1]) as z:
    for name in z.namelist():
        p = Path(name)
        if len(p.parts) == 2 and p.parts[0] in ('src','assets') and p.suffix in ('.js','.html','.webp'):
            z.extract(name,sys.argv[2])
`;
execFileSync(process.env.PYTHON||(process.platform==='win32'?'py':'python3'),['-c',extract,archive,root]);
const [html,city,old,now]=await Promise.all([...['template.html','city.js','crowd.js'].map(f=>readFile(join(root,'src',f),'utf8')),readFile('src/crowd.js','utf8')]);
const styles=trial?(process.argv[4]||'5,2,3').split(',').map(Number):[5,2,3];
const actors=styles.map((style,i)=>({style,x:-2.04+.84*(i-(styles.length-1)/2),y:0,z:24,yaw:.13*(1-i),phase:i+.15,travel:0,speed:0,action:'idle',amount:1,talk:0,look:0}));
const on='const updateCrowd=makeCrowd(scene,routes,poses);';
if(!city.includes(on))throw Error('Need the unmodified V1 source archive.');
const withActors=city.replace(on,'const actors=window.actors='+JSON.stringify(actors)+';const updateCrowd=makeCrowd(scene,[],actors.map(a=>[a.x,a.y,a.z,a.yaw]),actors);window.testScene=scene;');
const views={
  group:[-2.04,1.32,27.34,-2.04,.94,24,34,1.86],
  woman:[-2.02,1.54,25.16,-2.04,1.43,24,43,1.86],
  man:[-2.66,1.61,25,-2.88,1.51,24,39,1.86],
  child:[-1.27,1.15,25,-1.2,1.05,24,41,1.86],
  ...(trial?{
    walk:[-2.04,1.22,27.38,-2.04,.94,24,35,2.15],
    action:[-2.04,1.22,27.38,-2.04,.94,24,35,3.21],
    talk:[-1.96,1.51,25.32,-2.04,1.35,24,45,3.21],
    side:[-.35,1.5,26.98,-2.05,.94,24,36,3.14],
    rear:[-2.04,1.57,21.13,-2.04,1,24,40,2.03],
    stride:[-2.04,1.22,27.38,-2.04,.94,24,35,2.51],
    sprint:[-.19,.74,25.36,-1.2,.68,24,48,2.37]
  }:{})
};
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
try{
 for(const version of trial?['trial']:['before','after']){
  const isOld=version==='before';
  const script=await build({entryPoints:[join(root,'src/main.js')],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},plugins:[{name:'portraits',setup(api){
    api.onLoad({filter:/city\.js$/},()=>({contents:withActors,loader:'js'}));
    api.onLoad({filter:/crowd\.js$/},()=>({contents:isOld?old.replace(/const type=pick\(route\?[^\n]+/,'const type=window.actors[actors.length].style;'):now,loader:'js',resolveDir:resolve('src')}));
  }}]});
  const target=join(root,version+'.html');
  await writeFile(target,html.replace('/*PROGRAM*/',()=>script.outputFiles[0].text.replaceAll('</script','<\\/script')));
  const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-1800))});
  await p.goto(pathToFileURL(target).href+'?capture');await p.waitForFunction(()=>window.ready,null,{timeout:35000});
  console.log(version,await p.evaluate(()=>testScene.children.filter(m=>m.name.startsWith('灯市')).map(m=>[m.name,m.geometry.index.count/3])));
  for(const [name,view] of Object.entries(views)){
    const url=await p.evaluate(([v,name])=>{
      for(const [i,a] of actors.entries()){
        const child=[3,7,10].includes(a.style);
        a.action=({walk:'walk',stride:'walk',action:['wave','shop','watch'][i%3],talk:'chat',side:'chat',sprint:'run'})[name]||'idle';
        a.speed=['walk','run'].includes(a.action)?child?3.21:1:0;
        a.travel=a.speed*v[7];a.talk=name==='talk'?.97:0;
      }
      shot(...v);return document.querySelector('canvas').toDataURL('image/jpeg',.964);
    },[view,name]);
    await writeFile(join(render,(trial?'tailor-':'')+version+'-'+name+'.jpg'),Buffer.from(url.split(',')[1],'base64'));
  }
  if(errors.length)throw Error(errors.join('\n'));
  await p.close();
 }
}finally{await b.close()}


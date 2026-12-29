import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
const entry=`import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from './round3/evidence/UAL2.glb';
import {city} from './src/city.js';import {materials} from './src/craft.js';import {illuminate,optics} from './src/light.js';
async function main(){
const scene=new T.Scene(),c=new T.PerspectiveCamera(42,16/10,.09,280),r=new T.WebGLRenderer({preserveDrawingBuffer:true});document.body.append(r.domElement);r.setSize(1440,900);r.info.autoReset=false;
const w=city(scene,await materials());for(const o of [...scene.children])if(o.name.startsWith('灯市行人')||o.name==='足底阴影')scene.remove(o);
const g=await new GLTFLoader().loadAsync(model),box=new T.Box3().setFromObject(g.scene);g.scene.scale.setScalar(1.7/(box.max.y-box.min.y));g.scene.position.set(-2.1,-.012,24);scene.add(g.scene);
illuminate(scene,w.lamps);scene.background=new T.Color(0x162c4e);const post=optics(r,scene,c);post.resize(1440,900,true);c.position.set(-.1,1.5,27.2);c.lookAt(-2.1,.9,24);const mixer=new T.AnimationMixer(g.scene);
let action;window.play=(name,t)=>{action?.stop();const clip=g.animations.find(a=>a.name===name);if(!clip)throw Error(name);action=mixer.clipAction(clip).play();mixer.setTime(t);c.updateMatrixWorld();r.info.reset();post.render();return {clip:clip.name,duration:clip.duration,tracks:clip.tracks.length,meshes:g.scene.getObjectsByProperty('type','SkinnedMesh').length}};
window.play('Walk_Fwd_Loop',.35);window.ready=true;
}main().catch(e=>{window.failure=String(e);console.error(e)});`;
const compiled=await build({stdin:{contents:entry,resolveDir:process.cwd()},write:false,bundle:true,format:'iife',loader:{'.webp':'dataurl','.glb':'dataurl'}});
await writeFile('round3/evidence/标准骨骼路线验证.html','<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#162c4e}</style><body><script>'+compiled.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>');
const b=await chromium.launch({channel:'chrome'});try{
const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,700))});await p.goto(pathToFileURL(process.cwd()+'/round3/evidence/标准骨骼路线验证.html').href);await p.waitForFunction(()=>window.ready||window.failure);if(await p.evaluate(()=>window.failure))throw Error(await p.evaluate(()=>window.failure));
const stats=[];for(const [name,t]of [['Walk_Fwd_Loop',.35],['Turn180_L',.6],['Sprint_Shield_Loop',.25]]){
stats.push(await p.evaluate(([n,t])=>window.play(n,t),[name,t]));await p.screenshot({path:'round3/evidence/asset-'+name+'.jpg',quality:93})}
await writeFile('round3/evidence/standard-rig.json',JSON.stringify(stats,null,2));console.log(stats);
}finally{await b.close()}

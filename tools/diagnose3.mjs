import * as T from 'three';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const dir=process.argv[2]||'round3/before';
let source=await readFile(dir+'/crowd.js','utf8');
source=source.replace('function animator(pixels)','export function animator(pixels)');
await writeFile(dir+'/diagnostic.js',source);
const {animator}=await import(pathToFileURL(process.cwd()+'/'+dir+'/diagnostic.js'));
const {tailor,styles,fit,joints:J}=await import(pathToFileURL(process.cwd()+'/'+dir+'/tailor.js'));
const rows=[];
for(const type of [5,2,3]){
 const geo=tailor(styles[type],true),p=geo.attributes.position,b=geo.attributes.binding;
 const pixels=new Float32Array(J.count*16),animate=animator(pixels);
 const state={speed:type===3?3.48:1.05,action:type===3?'run':'walk',amount:1,look:0,talk:0};
 const actor={state,style:styles[type],phase:0,size:1,tempo:1,slot:0,measure:fit(styles[type])};
 const gait={setXYZW(){}};
 let worst={ratio:0},maxEdge={length:0},maxAnkleGap=0;
 for(let frame=0;frame<180;frame++){
  const phase=frame/180*2*Math.PI;state.travel=phase/Math.PI*(type===3?1.12:.54);
  animate(actor,frame/60,gait,0);
  const bones=Array.from({length:J.count},(_,i)=>new T.Matrix4().fromArray(pixels,i*16));
  for(let k=0;k<2;k++){
   const x=(k===0?1:-1)*(type===3?.082:.09);
   const ankle=new T.Vector3(x,.097,0);
   maxAnkleGap=Math.max(maxAnkleGap,ankle.clone().applyMatrix4(bones[J.knee+k]).distanceTo(ankle.clone().applyMatrix4(bones[J.ankle+k])));
  }
  const v=[];
  for(let i=0;i<p.count;i++){
   const q=new T.Vector3().fromBufferAttribute(p,i),a=q.clone().applyMatrix4(bones[b.getX(i)]),c=q.clone().applyMatrix4(bones[b.getY(i)]);
   a.lerp(c,b.getZ(i));
   if(dir.endsWith('before')){
    if(b.getW(i)===5)a.z*=1-.91*T.MathUtils.smoothstep(a.y,.155,.313);
    if(b.getW(i)===6){let tuck=T.MathUtils.smoothstep(a.y,.524,.72);a.x*=1-.26*tuck;a.z*=1-.82*tuck}
   }
   v.push(a);
  }
  const ix=geo.index;
  for(let j=0;j<ix.count;j+=3)for(let k=0;k<3;k++){
   const a=ix.getX(j+k),c=ix.getX(j+(k+1)%3);
   if(![10,11,12,13,14,15].includes(b.getX(a)))continue;
   const original=new T.Vector3().fromBufferAttribute(p,a).distanceTo(new T.Vector3().fromBufferAttribute(p,c));
   const length=v[a].distanceTo(v[c]),ratio=length/Math.max(original,.00001);
   if(original>.002&&ratio>worst.ratio)worst={ratio,phase,frame,original,length,vertices:[a,c],bones:[b.getX(a),b.getX(c)],bind:[p.getY(a),p.getY(c)]};
   if(length>maxEdge.length)maxEdge={length,original,frame,vertices:[a,c]};
  }
 }
 const bindingValid=Array.from({length:b.count},(_,i)=>[b.getX(i),b.getY(i),b.getZ(i)]).every(([a,c,w])=>a>=0&&a<J.count&&c>=0&&c<J.count&&w>=0&&w<=1);
 const indicesValid=Array.from(geo.index.array).every(i=>i>=0&&i<p.count);
 rows.push({type,vertices:p.count,triangles:geo.index.count/3,indicesValid,bindingValid,maxAnkleGap,worst,maxEdge});
}
await writeFile('round3/evidence/'+(dir.endsWith('before')?'before':'after')+'-deformation.json',JSON.stringify(rows,null,2));
console.log(rows.map(r=>({type:r.type,...r.worst})));
if(process.argv.includes('--check')){
 const valid=rows.every(r=>r.indicesValid&&r.bindingValid&&r.maxAnkleGap<.005&&r.worst.ratio<2.5);
 console.log(valid?'PASS leg seam and excessive stretch':'FAIL leg seam or excessive stretch');
 if(!valid)process.exitCode=3;
}

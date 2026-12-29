// node tools/spacing.mjs reads the packaged city's actual colliders.
// An exported capture.world.layout JSON can also be passed as the first argument.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createLife} from '../src/life.js';
import {open} from './browser.mjs';

async function loadLayout() {
  if(process.argv[2]) return JSON.parse(await readFile(process.argv[2],'utf8'));
  const {p,b}=await open(640,360);
  try { return await p.evaluate(()=>capture.world.layout); }
  finally { await b.close(); }
}

const layout=await loadLayout();
const results=[];
const {abs,min,max,hypot,sqrt}=Math;

function simulate(name,x,z,seconds,fps,walk=false) {
  const life=createLife(layout);
  const ground=life.actors.filter(a=>a.y<.1);
  const moving=ground.filter(a=>a.role==='walker' || a.role==='child');
  const children=ground.filter(a=>a.role==='child');
  assert.deepEqual(children.map(a=>a.style),[3,7,10]);
  assert.equal(ground.filter(a=>a.role==='vendor').length,layout.stalls.length);
  const camera={position:{x,y:1.648,z}}, visitor=camera.position;
  const prev=moving.map(a=>({x:a.x,z:a.z,since:0}));
  let direction=-1,passes=0,minDistance=Infinity,minPairGap=Infinity;
  let childDistance=Infinity,maxChaseGap=0,minVisitor=Infinity,minProp=Infinity;
  let stopped=0,peakStep=0,walked=0,looking=0,browsing=0,elapsed=0;
  const firstPass=[];
  for(let f=0;f<=seconds*fps;f++) {
    const t=f/fps;
    if(walk && f){
      if(visitor.z< -56) direction=1;
      if(visitor.z>33) direction=-1;
      const dz=direction*2.57/fps;
      if(life.canEnter(visitor.x,visitor.z+dz)) {
        visitor.z+=dz; walked+=abs(dz);
      }
    }
    if(f===27*fps) life.watch(t,x,z-16);
    const start=performance.now();
    life.update(t,camera,true);
    elapsed+=performance.now()-start;
    for(const [i,a] of moving.entries()) {
      const p=prev[i];
      assert.ok(Number.isFinite(a.x+a.z+a.speed+a.travel+a.yaw+a.look+a.amount));
      if(a.role==='child' && p.z<32.5 && a.z>=32.5) {
        passes++;
        if(t<10) firstPass.push(+t.toFixed(3));
      }
      if(a.action==='shop') browsing++;
      if(a.action==='watch' && t>27 && t<30) looking++;
      p.since=a.speed<.18?p.since+1/fps:0;
      stopped=max(stopped,p.since);
      peakStep=max(peakStep,hypot(a.x-p.x,a.z-p.z));
      p.x=a.x; p.z=a.z;
      assert.ok(a.z> -61.89 && a.z<46.24);
      if(a.z< -50) assert.ok(abs(a.x)+a.radius<3.06);
      else if(a.x>7) assert.ok(a.x<15.69 && a.z> -12.49 && a.z< -3.07);
      else assert.ok(a.x> -7.05);
    }
    for(const [i,a] of ground.entries()) {
      // Check fixed stalls and conversation groups once. Only mobiles change
      // position, but the player also needs clearance from stationary people.
      minVisitor=min(minVisitor,hypot(a.x-visitor.x,a.z-visitor.z)-a.radius-.27);
      if(f && a.role!=='walker' && a.role!=='child') continue;
      for(let j=0;j<i;j++){
        const b=ground[j];
        if(abs(a.z-b.z)>2 || abs(a.x-b.x)>2) continue;
        const d=hypot(a.x-b.x,a.z-b.z);
        minDistance=min(d,minDistance);
        minPairGap=min(minPairGap,d-a.radius-b.radius);
      }
      for(const [l,r,c,d] of layout.bounds) {
        if(a.z<c-1 || a.z>d+1 || a.x<l-1 || a.x>r+1) continue;
        // A vendor stands inside their own stall's broad player exclusion box.
        const shop=layout.stalls[a.stallIndex];
        if(a.role==='vendor' && shop.x>l && shop.x<r && shop.z>c && shop.z<d) continue;
        const dx=max(0,l-a.x,a.x-r), dz=max(0,c-a.z,a.z-d);
        minProp=min(minProp,sqrt(dx*dx+dz*dz)-a.radius);
      }
    }
    for(let i=1;i<children.length;i++){
      const a=children[i],b=children[i-1],d=hypot(a.x-b.x,a.z-b.z);
      childDistance=min(childDistance,d); maxChaseGap=max(maxChaseGap,d);
    }
  }
  results.push({name,actors:life.actors.length,seconds,fps,firstPass,passes,
    minDistance:+minDistance.toFixed(3),childDistance:+childDistance.toFixed(3),
    maxChaseGap:+maxChaseGap.toFixed(3),playerWalked:+walked.toFixed(1),
    minPairGap:+minPairGap.toFixed(4),minProp:+minProp.toFixed(4),minVisitor:+minVisitor.toFixed(4),
    peakStep:+peakStep.toFixed(3),longestStop:+stopped.toFixed(2),
    msPerUpdate:+(elapsed/(seconds*fps+1)).toFixed(3)});
  assert.ok(min(minPairGap,minProp,minVisitor)>-.005,'More than 5 mm of capsule penetration');
  assert.ok(childDistance>.85 && maxChaseGap<4.5 && passes>=6,'Chase spacing or repetition');
  assert.ok(firstPass.length===3 && firstPass[0]>6.5 && firstPass[2]<8.1,'Opening chase');
  assert.ok(peakStep<6/fps && stopped<9,'Abrupt jump or blocked lane');
  assert.ok(looking && browsing,'Firework reactions and browsing');
  assert.ok(moving.every(a=>a.travel>seconds*.5),'A pedestrian failed to progress');
  if(walk) assert.ok(walked>170,'Visitor unable to reach the gate and return');
  for(const a of ground) assert.equal(life.canEnter(a.x,a.z),false);
}

simulate('birthplace',0,32.5,120,30);
simulate('sedan',-.1,8.45,80,24);
simulate('through the gate and back',0,32.5,76,30,true);
await import('node:fs/promises').then(fs=>fs.writeFile('round2/test/spacing.json',JSON.stringify(results,null,2)));
console.log('Spacing PASS',results.map(({name,minProp,minPairGap,minVisitor,passes})=>[name,minProp,minPairGap,minVisitor,passes]));

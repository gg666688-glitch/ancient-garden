// Full walk-through. Only keyboard events move the player. Reads of player
// positions are for steering and assertions, never for teleporting the player.
import {open} from './browser.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {p,b,errors}=await open(1440,900);
const result=[];
try{
 await mkdir('round2/test',{recursive:true});
 await p.keyboard.press('h');await p.keyboard.press('e');
 assert.match(await p.innerText('#toast'),/漫游/);
 await p.keyboard.press('c');await p.keyboard.press('e');
 assert.match(await p.innerText('#toast'),/方灯/);
 await p.evaluate(()=>capture.play());
 const travel=async(x,z,stopAt=-1)=>{
   const answer=await p.evaluate(({x,z,stopAt})=>new Promise(resolve=>{
     const start=performance.now(),sent=new Set();
     let keyChange=0,px=100,pz=100,block=0;
     function key(code,active){
       if(sent.has(code)===active)return;
       if(active)sent.add(code);else sent.delete(code);
       dispatchEvent(new KeyboardEvent(active?'keydown':'keyup',{code}));
     }
     function next(){
       const s=capture.state(),[a,y,b]=s.pos,dx=x-a,dz=z-b;
       const elapsed=(performance.now()-start)/1000;
       const hot=stopAt!==-1&&s.hot===stopAt;
       if(hot||Math.hypot(dx,dz)<.24||elapsed>13){
         for(const k of sent)key(k,false);
         resolve({elapsed,pos:s.pos,hot:s.hot,distance:s.distance});return
       }
       const dt=Math.hypot(px-a,pz-b);px=a;pz=b;
       block=dt<.005?block+1:0;
       if(block>8){keyChange=22;block=0}
       const drift=keyChange-->0;
       key('ShiftLeft',Math.abs(dz)>2);
       key('KeyW',dz<-.15);key('KeyS',dz>.15);
       key('KeyD',drift?a<0:dx>.15);key('KeyA',drift?a>=0:dx<-.15);
       requestAnimationFrame(next)
     } next()
   }),{x,z,stopAt});
   console.log('walk',answer.pos.map(n=>n.toFixed(2)),answer.hot);
   assert.ok(answer.elapsed<13,'Walk stalled '+JSON.stringify(answer));
   return answer
 };
 const stops=await p.evaluate(()=>capture.world.stops);
 for(let i=0;i<3;i++){
   const [x,z]=stops[i];await travel(0,z+1.32);const reach=await travel(Math.sign(x)*2.12,z+.99,i);
   assert.equal(reach.hot,i);await p.waitForTimeout(180);
   assert.equal(await p.isVisible('#prompt'),true);
   assert.match(await p.innerText('#prompt'),/按 E 猜灯谜/);
   await p.screenshot({path:'round2/test/'+(i+1)+'-灯下.jpg',quality:92});
   await p.keyboard.press('e');assert.ok(await p.isVisible('#riddle'));
   if(i===0){await p.keyboard.press('Escape');await p.keyboard.press('e');assert.ok(await p.isVisible('#riddle'))}
   const ok=[0,2,1][i],buttons=p.locator('#answers button');
   await buttons.nth((ok+1)%3).click();assert.match(await p.innerText('#feedback'),/再想/);
   const answer=await buttons.nth(ok).innerText();await buttons.nth(ok).click();
   await p.waitForTimeout(260);
   const s=await p.evaluate(()=>capture.state());
   assert.equal(s.done,i+1);assert.equal(s.nextStop,i===2?-1:i+1);
   const note=await p.innerText('#toast');assert.match(note,i===2?/三灯齐明/:/已解/);
   result.push({lamp:i+1,position:reach.pos,distance:reach.distance,wrongThenCorrect:true,answer,note,completed:s.done});
   if(i<2)await travel(0,z+.88);
 }
 await p.waitForTimeout(1720);
 assert.ok(await p.evaluate(()=>capture.renderer.info.render.points>1500));
 await p.screenshot({path:'round2/test/4-三灯齐明.jpg',quality:94});
 await p.keyboard.press('c');assert.ok(await p.evaluate(()=>capture.state().movie));
 assert.equal(errors.length,0);
 console.log('route PASS',result.map(x=>x.note));
 await writeFile('round2/test/riddles.json',JSON.stringify(result,null,2))
} finally {await b.close()}

import {open} from './browser.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('tmp',{recursive:true});
const {p,b,errors}=await open(1440,900);
try{
  const input=async key=>p.keyboard.press(key);
  const state=()=>p.evaluate(()=>capture.state());
  assert.ok((await state()).movie);
  await input('h');
  await p.screenshot({path:'tmp/ui.jpg',quality:94});
  await input('c');
  assert.equal((await state()).movie,false);
  await input('m');
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'true');
  const world=await p.evaluate(()=>{
    const {allowed,world,slide,player}=capture;
    slide(0,-11);slide(-16,0);
    const edge=player.x;
    return {...world.counts,edge,checks:[[0,-60],[5.53,27],[12,-8],[1.72,9],[-6.52,33],[0,42],[3.5,-54],[17,-8],[1,-62.1]].map(([x,z])=>allowed(x,z))}
  });
  assert.deepEqual(world.checks,[true,false,true,false,false,true,false,false,false]);
  assert.ok(world.edge> -7.1);
  console.log('World',world);
  for(const [index,answer] of [0,2,1].entries()){
    await p.evaluate(i=>{const [x,z]=capture.world.stops[i];capture.walk(x-Math.sign(x)*1.49,z+.69,x>0?-1.16:1.16,.17)},index);
    assert.equal((await state()).hot,index);
    if(!index)await p.screenshot({path:'tmp/quest.jpg',quality:93});
    await input('e');
    assert.ok(await p.locator('#riddle').isVisible());
    await p.locator('#answers button').nth((answer+1)%3).click();
    assert.match(await p.innerText('#feedback'),/再想/);
    await p.locator('#answers button').nth(answer).click();
    assert.equal((await state()).done,index+1);
  }
  await p.evaluate(()=>capture.play());
  await p.waitForTimeout(1650);
  await p.screenshot({path:'tmp/award.jpg',quality:92});
  await input('m');await input('Home');
  await p.keyboard.down('w');await p.waitForTimeout(940);await p.keyboard.up('w');
  assert.ok((await state()).pos[2]<32.3);
  await p.mouse.move(620,230);await p.mouse.down();await p.mouse.move(748,295,{steps:5});await p.mouse.up();
  assert.ok((await p.evaluate(()=>capture.player.yaw))<-.31);
  await input('r');await input('Space');assert.ok((await state()).paused);
  await input('Space');await input('q');assert.equal((await state()).level,0);
  await p.waitForTimeout(200);await input('q');await input('c');
  await p.locator('#help').click();assert.ok(await p.isVisible('#instructions'));await p.locator('#close').click();
  await p.waitForTimeout(500);
  const stats=await p.evaluate(async()=>{
    const times=[];let start=performance.now(),prev=start;
    for(let j=0;j<150;j++){const t=await new Promise(requestAnimationFrame);times.push(t-prev);prev=t}
    times.sort((a,b)=>a-b);
    const gl=capture.renderer.getContext();
    return {device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      fps:Math.round(times.length*10000/(prev-start))/10,median:times[75],p95:times[142],gl:gl.getError(),...capture.renderer.info.render}
  });
  console.log('1440x900',stats);assert.equal(stats.gl,0);
  const size=await p.evaluate(()=>({pixelWidth:capture.renderer.domElement.width,pixelHeight:capture.renderer.domElement.height}));
  await import('node:fs/promises').then(fs=>fs.writeFile('round2/test/performance.json',JSON.stringify({...stats,...size,actors:world.people,frames:150},null,2)));
  await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
  await p.screenshot({path:'tmp/phone.jpg',quality:89});
  await p.setViewportSize({width:1366,height:768});
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(p.url().split('?')[0]);await p.waitForFunction(()=>window.ready);
  assert.ok(await p.evaluate(()=>document.body.classList.contains('walk')));
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.reload();await p.waitForFunction(()=>window.ready);
  await p.waitForTimeout(1020);
  assert.equal(await p.evaluate(()=>document.body.classList.contains('walk')),false);
  await p.locator('#mode').click();await p.waitForTimeout(340);await p.screenshot({path:'tmp/play.jpg',quality:94});
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'true');
  await p.locator('#clear').click();assert.ok(await p.evaluate(()=>document.body.classList.contains('clean')));
  await p.mouse.click(400,330);assert.equal(await p.evaluate(()=>document.body.classList.contains('clean')),false);
  assert.equal(errors.length,0);console.log('PASS: file startup, controls, lamps, quiz, finale, display, motion, audio and WebGL')
}finally{await b.close()}

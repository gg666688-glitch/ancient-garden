import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

await mkdir('tmp',{recursive:true});
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-gpu','--force-high-performance-gpu']});
const p=await b.newPage({viewport:{width:1440,height:900}});
const errors=[];
p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-800));errors.push(m.text())}});

try{
  await p.goto(pathToFileURL('长安万家灯火.html').href+'?capture',{waitUntil:'domcontentloaded',timeout:45000});
  await p.waitForFunction(()=>window.ready,null,{timeout:35000});
  await p.evaluate(()=>capture.play());

  // 1. Walk into Zhuque Avenue facing north, exit clean mode, then show subtitle + 3D Fish Lantern Parade
  await p.evaluate(()=>{
    capture.walk(0.4, 28.0, 0.04, 0.14);
    __CHANGAN_API.fishParade.startParade(capture.time(), 20.5, false);
  });
  await p.keyboard.press('h'); // show HUD
  await p.evaluate(()=>__CHANGAN_API.showSubtitle('花灯娘子','瞧这盛唐锦鲤鱼灯，游过长街多气派！',5.0));
  await p.waitForTimeout(450);
  assert.ok(await p.locator('#subtitle').isVisible(),'Subtitle should be visible');
  assert.ok(await p.locator('#playMenuBtn').isVisible(),'Play drawer toggle button should be visible');
  assert.equal(await p.locator('#ironBtn').isVisible(),false,'Attraction buttons should be collapsed by default');
  await p.screenshot({path:'tmp/upg-01-parade-hud.jpg',quality:92});

  // 2. Open Play Drawer
  await p.locator('#playMenuBtn').click();
  await p.waitForTimeout(220);
  assert.ok(await p.locator('#ironBtn').isVisible(),'Attraction buttons should expand when clicking 游艺');
  await p.screenshot({path:'tmp/upg-02-drawer.jpg',quality:92});
  await p.locator('#playMenuBtn').click(); // collapse back

  // 3. Trigger Grand Festival Climax (O key: Fish Parade + 220 Sky Lanterns + Iron Flowers + Fireworks)
  await p.evaluate(()=>{capture.walk(0.2, 29.0, 0.0, 0.24)});
  await p.keyboard.press('o');
  await p.waitForTimeout(2400);
  await p.screenshot({path:'tmp/upg-03-grand-festival.jpg',quality:92});

  // 4. Solve riddle #0 (stand clearly in front of Tea Stall riddle lamp, away from Touhu pot at z=26.6) and verify 15-riddle bonus
  await p.evaluate(()=>{
    const [x,z]=capture.world.stops[0];
    capture.walk(x-Math.sign(x)*1.45,z-.5,x>0?-1.16:1.16,.15);
  });
  await p.waitForTimeout(220);
  await p.keyboard.press('e');
  await p.waitForTimeout(180);
  assert.ok(await p.locator('#riddle').isVisible());
  await p.locator('#answers button').nth(0).click();
  await p.waitForTimeout(250);
  assert.equal((await p.evaluate(()=>capture.state().done)),1);
  // Re-open solved stop for bonus riddle
  await p.keyboard.press('e');
  await p.waitForTimeout(180);
  assert.ok(await p.locator('#moreRiddle').isVisible(),'Bonus riddle button should appear');
  await p.screenshot({path:'tmp/upg-04-riddle-bonus.jpg',quality:92});
  await p.locator('#leave').click();
  await p.waitForTimeout(150);

  // 5. Open Tab Journal Dialog with Grand Festival & Reset Save buttons
  await p.keyboard.press('Tab');
  await p.waitForTimeout(220);
  assert.ok(await p.locator('#journalDialog').isVisible());
  assert.ok(await p.locator('#grandBtn').isVisible());
  assert.ok(await p.locator('#resetSaveBtn').isVisible());
  await p.screenshot({path:'tmp/upg-05-journal.jpg',quality:92});
  await p.locator('#journalClose').click();

  // 5b. Walk to roadside Tanghulu stall (kind===1), buy 冰糖葫芦, verify 3D handheld + bite (5->4) + stow in satchel
  await p.evaluate(()=>{
    const st=capture.world.layout.stalls.find(s=>s.kind===1);
    capture.walk(st.x-Math.sign(st.x)*2.1,st.z,st.x>0?-Math.PI/2:Math.PI/2,0.04);
  });
  await p.waitForTimeout(260);
  await p.keyboard.press('e');
  await p.waitForTimeout(200);
  assert.ok(await p.locator('#shopDialog').isVisible(),'Roadside stall shop dialog should open on E');
  await p.screenshot({path:'tmp/upg-07-stall-shop.jpg',quality:92});
  await p.locator('#shopList button').first().click();
  await p.waitForTimeout(350);
  assert.ok(await p.locator('#heldBar').isVisible(),'Held item bar should appear after buying');
  assert.equal(await p.evaluate(()=>__CHANGAN_API.stallShop.held?.id),'tanghulu');
  await p.screenshot({path:'tmp/upg-08-handheld-tanghulu.jpg',quality:92});
  // Bite one hawthorn berry (5 -> 4)
  await p.locator('#heldUseBtn').click();
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>__CHANGAN_API.stallShop.held?.usesLeft),4,'Biting tanghulu should reduce berries from 5 to 4');
  // Stow into satchel & verify bag dialog (I)
  await p.locator('#heldStowBtn').click();
  await p.waitForTimeout(160);
  assert.equal(await p.evaluate(()=>__CHANGAN_API.stallShop.held),null);
  await p.keyboard.press('i');
  await p.waitForTimeout(180);
  assert.ok(await p.locator('#bagDialog').isVisible(),'Satchel bag dialog should open on I');
  await p.locator('#bagClose').click();

  // 5c. Enter Iron Flower mode and verify spectators gather & cheer on strike
  await p.keyboard.press('b');
  await p.waitForTimeout(1600); // let nearby walkers gather around forge
  await p.evaluate(()=>__CHANGAN_API.triggerIronStrike());
  await p.waitForTimeout(450);
  await p.screenshot({path:'tmp/upg-09-crowd-cheer.jpg',quality:92});
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);

  // 6. Measure 1440x900 performance
  const stats=await p.evaluate(async()=>{
    const times=[];let start=performance.now(),prev=start;
    for(let j=0;j<120;j++){const t=await new Promise(requestAnimationFrame);times.push(t-prev);prev=t}
    times.sort((a,b)=>a-b);
    const gl=capture.renderer.getContext();
    return {fps:Math.round(times.length*10000/(prev-start))/10,p95:Math.round(times[114]*10)/10,gl:gl.getError(),calls:capture.renderer.info.render.calls}
  });
  console.log('Upgrade 1440x900 perf:',stats);
  assert.equal(stats.gl,0);

  // 7. Mobile portrait layout check (390x844)
  await p.setViewportSize({width:390,height:844});
  await p.waitForTimeout(350);
  await p.screenshot({path:'tmp/upg-06-mobile.jpg',quality:90});

  assert.equal(errors.length,0,'Page errors: '+errors.join('; '));
  console.log('PASS changan-integrated upgrade verification');
}finally{
  await b.close();
}

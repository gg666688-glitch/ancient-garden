import * as T from 'three';
import {materials} from './craft.js';
import {sky} from './sky.js';
import {createAudio} from './audio.js';
import {city} from './city.js';
import {illuminate,optics} from './light.js';
import {direct,duration} from './director.js';
import {createSkyLanterns} from './skyLanterns.js';
import {capturePostcard} from './postcard.js';
import {createIronFlower} from './ironFlower.js';
import {createTouhuAndHandLantern} from './touhu.js';
import {createGlideAndSpirits} from './glide.js';
import {createStallGame} from './stallGame.js';
import {createFishParade} from './fishParade.js';
import {createStallShop,STALL_CATALOG,ITEM_BY_ID} from './stallShop.js';

const stopNames=['茶寮','花院','长乐坊'];
const $=id=>document.getElementById(id);
const STORAGE_KEY='changan_integrated_v4';
const riddles=[
 ['一盏灯笼圆又圆，挂在青天照人间。<br>有时像把弯弯镰，有时像个白玉盘。',['明月','铜镜','花灯'],0],
 ['小小一间房，只有一扇窗。<br>唱歌又演戏，隔纸见端详。',['戏台','画卷','皮影戏'],2],
 ['白玉珍珠落玉盘，心中藏着一团甜。<br>滚来滚去身披雪，正月十五庆团圆。',['糕点','元宵','莲子'],1],
 ['身披彩纸骨是竹，肚里点起一点烛。<br>满街高挂映长安，风来轻轻摇流苏。',['风筝','花灯','纸伞'],1],
 ['远看山有色，近听水无声。<br>春去花还在，人来鸟不惊。',['屏风','古画','铜镜'],1],
 ['有骨有肉有皮肤，晴天收起雨天舒。<br>画着牡丹添雅意，长安街上遮风露。',['折扇','油纸伞','幔帐'],1],
 ['白白一片似鹅毛，从天落下不见草。<br>寒夜点梅添诗兴，暖日一出便遁逃。',['柳絮','梨花','飞雪'],2],
 ['千条线，万条线，落到水里看不见。<br>杏花微湿青石亮，长街灯影碎一片。',['春雨','银丝','琴弦'],0],
 ['半轮秋月落茶瓯，嫩叶舒展浮清幽。<br>长街夜冷停步歇，一盏温润解烦忧。',['桂花酒','煎茶','汤饼'],1],
 ['一点星火冲云霄，刹那花开满天照。<br>金雨纷纷落未央，万户千门齐声笑。',['孔明灯','烟花','流星'],1],
 ['一寸光阴一寸金，沙漏滴答夜已深。<br>城楼鼓响催更漏，上元佳节惜良辰。',['更鼓','铜壶滴漏','日晷'],1],
 ['红衣披身串成行，冰糖裹玉透微光。<br>酸甜入口孩童喜，灯市街头满口香。',['糖葫芦','枣糕','蜜饯'],0],
 ['两耳高立青铜身，竹矢凌空落有声。<br>雅客微醺比巧手，贯耳连中满院惊。',['铜鼎','投壶','编钟'],1],
 ['素纸轻糊竹作框，暖焰升腾向星汉。<br>写下岁岁长安愿，随风徐徐过城关。',['孔明灯','走马灯','宫灯'],0],
 ['赤鳞摆尾映朱雀，金光流转过长街。<br>百人驻足齐欢呼，岁岁年年庆丰节。',['鱼灯','花轿','纸鸢'],0]
];

async function init(){
 const testing=new URLSearchParams(location.search).has('capture');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.09,280);
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true});
 const canvas=renderer.domElement;
 document.body.prepend(canvas);renderer.info.autoReset=false;
 let subEnabled=true, subTimeout=0, riddlesSolved=0, bonusCursor=3, currentRiddleStop=0, playDrawerOpen=false;
 function showSubtitle(speaker,line,dur=3.2){
   if(!subEnabled||clean||miniMode||movie)return;
   clearTimeout(subTimeout);
   const el=$('subtitle');
   el.innerHTML='<b>'+speaker+'</b>「'+line+'」';
   el.hidden=false;
   subTimeout=setTimeout(()=>{el.hidden=true},Math.max(2200,dur*1000+550));
 }
 const world=city(scene,await materials()),audio=createAudio((at,x,z)=>{
    const interval=Math.hypot(camera.position.x-x,camera.position.z-z)<26?2.3:10;
    if(at-(world.lastNotice??-15)>interval){world.life.watch(at,x,z);world.lastNotice=at}
 },({speaker,line,duration:d})=>showSubtitle(speaker,line,d));
 const lighting=illuminate(scene,world.lamps);
 const fx=sky(scene,world.trees,audio),post=optics(renderer,scene,camera);
 const skyLanterns=createSkyLanterns(scene);
 const fishParade=createFishParade(scene);
 const stallShop=createStallShop(scene);
 const ironFlower=createIronFlower(scene,audio,{
   onHit:({isPerfect,combo,reward,strikeCount})=>{
     addCoins(reward,isPerfect?`破空绝击！！${combo}连击铁树银花！+${reward} 文`:`击碎铁水球！${combo}连击 +${reward} 文`);
     $('ironTitle').textContent=`实景打铁花 · 已击碎 ${strikeCount} 球 · 当前 ${combo} 连击（鼠标快速划过空中铁水球！）`;
     world.life.celebrateAt(t,ironFlower.origin.x,ironFlower.origin.z,18);
     audio.crowdCheer(ironFlower.origin.x,ironFlower.origin.z);
     showSubtitle('围观游人',isPerfect?'好亮堂的铁树银花！满街喝彩！':'好厉害！火星溅得像银河落下来！',2.6);
     if(combo>0&&combo%4===0)fx.celebrate(t,camera,false);
   },
   onMiss:()=>{
     $('ironTitle').textContent='实景打铁花 · 连击中断，快用鼠标划向空中炽热铁水球！';
   }
 });

 let coins=30;
 function saveProgress(){
   if(testing)return;
   try{
     localStorage.setItem(STORAGE_KEY,JSON.stringify({
       coins,done:[...done],metHeroes:[...metHeroes],riddlesSolved,moodIdx,subEnabled,
       shop:stallShop.serialize()
     }));
   }catch{}
 }
 function addCoins(delta, msg){
   coins=Math.max(0,coins+delta);
   $('coinBadge').textContent='铜钱 '+coins+' 文';
   if(msg)note(msg,2800);
   saveProgress();
 }
 function spendCoins(cost){
   if(coins<cost){note('铜钱不足（需要 '+cost+' 文，可通过投壶、当掌柜、打铁花或御风集灵赚取）',2800);return false}
   coins-=cost;$('coinBadge').textContent='铜钱 '+coins+' 文';
   saveProgress();
   return true;
 }
 $('coinBadge').textContent='铜钱 '+coins+' 文';

 const touhu=createTouhuAndHandLantern(scene,camera,audio,(delta,msg)=>addCoins(delta,msg));
 const glide=createGlideAndSpirits(scene,audio,(sp,got,tot,info)=>{
   addCoins(25,`穿环破风【${sp.label}】(${got}/${tot}) ⚡气浪加速 +25 文！`);
   if(got===tot){
     const sec=info?.raceTime?info.raceTime.toFixed(1):'--';
     skyLanterns.releaseGrandWave(0,0);
     fire(true);
     addCoins(120,`十二祥云风环全数穿越（用时 ${sec} 秒）！千灯贺长安 +120 文！`);
   }
 });
 const stallGame=createStallGame(scene,audio,{
   onCoins:(d,m)=>addCoins(d,m),
   spendCoins,
   onToast:(m,d)=>note(m,d),
   onLaunchTextLanterns:(txt)=>{
     skyLanterns.launchFormation(skyLanterns.pointsFromText(txt),-48,26.5,42,20);
     if(miniMode!=='stall')player.pitch=Math.max(player.pitch,0.28);
   },
   onGrandIronShow:()=>{
     ironFlower.strike(1.35,null,world.life,t);
     setTimeout(()=>ironFlower.strike(1.35,null,world.life,t+0.7),700);
     setTimeout(()=>ironFlower.strike(1.4,null,world.life,t+1.4),1400);
     fx.celebrate(t,camera,true);
   },
   onStateChange:renderStallBar,
 });

 const player={x:0,y:1.648,z:32.5,yaw:0,pitch:.105};
 const keys=new Set(),done=new Set(),metHeroes=new Set(),projected=new T.Vector3();
 let opted=false,nextStop=-1,distance=0,simCamera=null,moodIdx=0,grandCelebrated=false;
 const mark=$('mark');
 const entryRadius=3.6;

 // Active mini-game mode: null | 'iron' | 'touhu' | 'stall'
 let miniMode=null;
 let ironPhase=0;
 let touhuCharging=false,touhuPower=0.45;

 let t=1.71,filmClock=1.38,movie=!reduced||testing,clean=testing,paused=false,level=testing?2:matchMedia('(pointer:coarse)').matches?0:1;
 let prev=0,joyX=0,joyY=0,bob=0,walking=0,hot=-1,hotHero=null,hotVenue=null,hotStall=null,noteTimeout=0,lastFire=-10,walkClock=0,finaleAt=-10;
 let lastCut=-1,drag=null,focus=0,iris=0,fade=1;

 function resize(){
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
   const scale=Math.min(devicePixelRatio,Math.sqrt([1060000,2140000,4240000][level]/(innerWidth*innerHeight)));
   post.resize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),level>0);
   $('quality').textContent=['简','雅','臻'][level];
 }
 resize();addEventListener('resize',resize);

 const dialogs=[$('riddle'),$('instructions'),$('heroDialog'),$('skyDrawDialog'),$('journalDialog'),$('shopDialog'),$('bagDialog')];
 const overlay=()=>dialogs.some(d=>d&&d.open);
 function note(s,d=2600){
   clearTimeout(noteTimeout);$('toast').textContent=s;$('toast').hidden=false;
   noteTimeout=setTimeout(()=>$('toast').hidden=true,d)
 }
 function totalSeals(){return done.size+metHeroes.size}

 function exitMiniMode(){
   miniMode=null;
   world.life.gatherAt(0,0,false);
   ironFlower.setActive(false);
   touhu.setActive(false);
   touhuCharging=false;
   if(stallGame.isActive())stallGame.stop();
   $('ironBar').hidden=true;
   $('touhuBar').hidden=true;
   $('stallBar').hidden=true;
   $('stallOrdersTop').hidden=true;
   $('stallPins').hidden=true;
   $('ironBtn').classList.remove('on');
   $('touhuBtn').classList.remove('on');
   $('stallBtn').classList.remove('on');
 }

 function enterIronMode(){
   exitMiniMode();
   if(movie)setMode(false);
   if(glide.isGliding())toggleGlide(false);
   miniMode='iron';
   player.x=0.0;player.z=25.9;player.yaw=0;player.pitch=0.22;
   ironFlower.setActive(true);
   world.life.gatherAt(ironFlower.origin.x,ironFlower.origin.z,true,player.x,player.z);
   $('ironBar').hidden=false;
   $('ironTitle').textContent='实景打铁花 · 挥动鼠标划破空中铁水球！（方向与速度决定铁花飞瀑）';
   $('ironBtn').classList.add('on');
   note('铁水已腾空！直接挥动鼠标（或点击）划破发光铁水球，向左向右皆可掌控铁花方向！',3800);
 }

 function triggerIronStrike(){
   if(ironFlower.getOrbCount()===0){
     ironFlower.tossOrb();
     return;
   }
   ironFlower.strike(1.25,null,world.life,t);
 }

 function enterTouhuMode(){
   exitMiniMode();
   if(movie)setMode(false);
   if(glide.isGliding())toggleGlide(false);
   miniMode='touhu';
   // Crisp unobstructed close-range angle framing the Blender-sculpted bronze Tang pot & twin ears!
   const px=-1.55,pz=27.35;
   player.x=px;player.z=pz;
   player.yaw=Math.atan2(px-touhu.potPos.x,pz-touhu.potPos.z);
   player.pitch=-0.10;
   touhu.setActive(true);
   world.life.gatherAt(touhu.potPos.x,touhu.potPos.z,true,player.x,player.z);
   $('touhuBar').hidden=false;
   $('touhuBtn').classList.add('on');
   note('拖动鼠标微调准星（绿光即锁定壶口/双耳），按住「空格」蓄力松手投箭！',3400);
 }

 function enterStallMode(){
   exitMiniMode();
   if(movie)setMode(false);
   if(glide.isGliding())toggleGlide(false);
   miniMode='stall';
   player.x=-2.35;player.z=29.0;
   player.yaw=Math.atan2(player.x-(-5.5),player.z-29.0);
   player.pitch=-0.16;
   $('stallBar').hidden=false;
   $('stallOrdersTop').hidden=false;
   $('stallPins').hidden=false;
   $('stallBtn').classList.add('on');
   stallGame.start();
   note('胡记茶肆开张！直接点击柜台 3D 茶壶/元宵锅/花灯架备餐，再点上方客官递出！',3800);
 }

 function renderStallBar(st){
   if(!st)return;
   const heldTxt=st.heldItemKey?` · 手托【${st.items[st.heldItemKey-1].name}】`:' · 请点柜台3D器具备餐';
   $('stallTitle').textContent=`胡记茶肆 · 剩余 ${st.timeLeft}秒 · 招待 ${st.served}位${st.combo>1?' · '+st.combo+'连击':''}${heldTxt}`;
   const box=$('stallOrdersTop');
   box.replaceChildren();
   for(const o of st.orders){
     const pct=Math.max(0,Math.min(100,(o.patience/o.maxPatience)*100));
     const el=document.createElement('div');
     el.className='orderCard'+(st.heldItemKey===o.item.key?' match':'');
     el.innerHTML=`<strong>${o.item.icon} ${o.item.name}</strong><span>${o.guest}${st.heldItemKey===o.item.key?' · 点击端出！':''}</span><div class="pBar"><i style="width:${pct.toFixed(0)}%"></i></div>`;
     el.onclick=()=>stallGame.deliverOrderById(o.id);
     box.append(el);
   }
   $('upCanopy').disabled=st.upgraded.canopy;
   if(st.upgraded.canopy)$('upCanopy').textContent='华灯连廊 ✓';
   $('upSky').disabled=st.upgraded.skyFormation;
   if(st.upgraded.skyFormation)$('upSky').textContent='走马灯楼 ✓';
   if(!st.active&&miniMode==='stall'){
     $('stallBar').hidden=true;$('stallOrdersTop').hidden=true;$('stallPins').hidden=true;miniMode=null;$('stallBtn').classList.remove('on');
   }
 }

 const stationPinEls=[1,2,3].map((k)=>{
   const d=document.createElement('div');
   d.className='stationPin';
   d.textContent=k===1?'🍵 点击煮茶':k===2?'🍡 点击盛元宵':'🏮 点击点花灯';
   d.onclick=(e)=>{e.stopPropagation();stallGame.pickStation(k)};
   $('stallPins').append(d);
   return d;
 });
 function updateStallPins(){
   if(miniMode!=='stall')return;
   const sts=stallGame.getStations(), held=stallGame.getState().heldItemKey;
   camera.updateMatrixWorld();
   sts.forEach((st,i)=>{
     projected.set(st.pos.x,st.pos.y+0.52,st.pos.z).project(camera);
     const el=stationPinEls[i];
     if(projected.z>-1&&projected.z<1){
       const px=(1+projected.x)*innerWidth*0.5, py=(1-projected.y)*innerHeight*0.5;
       el.hidden=false;
       el.classList.toggle('held',held===st.key);
       el.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
     }else el.hidden=true;
   });
 }

 function toggleGlide(force){
   const next=force!==undefined?!!force:!glide.isGliding();
   if(next){
     exitMiniMode();
     if(movie)setMode(false);
   }
   const on=glide.setGliding(next,player,camera);
   $('glideBtn').classList.toggle('on',on);
   $('glideBtn').innerHTML=(on?'落地':'御风')+'<kbd>V</kbd>';
   $('glideHud').hidden=!on;
   $('autoCruiseBtn').classList.remove('on');
   if(on)note('御风起飞！穿过金色祥云风环触发【气浪冲刺】！按 空格/X 对齐高度（按 U 一键自动巡游）',4200);
   else note('已稳步落回朱雀长街',1500);
 }

 function toggleAutoCruise(){
   if(!glide.isGliding())toggleGlide(true);
   const on=glide.toggleAutoCruise();
   $('autoCruiseBtn').classList.toggle('on',on);
   note(on?'已开启「自动御风巡游」——如剑仙凌空穿行长安飞檐！（按 WASD 随时接管）':'已切换为自由手动御风',2800);
 }

 function toggleHandLantern(){
   if(movie)setMode(false);
   const on=touhu.toggleHandLantern();
   $('handBtn').classList.toggle('on',on);
   note(on?'已提雕花六角宫灯（按 N 切换暖金/朱红/碧玉灯色）':'已收起手持宫灯',2200);
 }

 function cycleHandLanternStyle(){
   if(!touhu.isCarryingLantern())toggleHandLantern();
   const nm=touhu.cycleLanternStyle();
   note('宫灯换色 · '+nm,1800);
 }

 function triggerGrandFestival(){
   exitMiniMode();
   if(glide.isGliding())toggleGlide(false);
   if(movie)setMode(false);
   fishParade.startParade(t,player.z,true);
   skyLanterns.launchFormation(skyLanterns.pointsFromText('盛唐长安'),-48,26.5,46,20);
   audio.sfx('grandDrum');
   audio.crowdCheer(player.x,player.z);
   showSubtitle('朱雀大街','鼓乐齐鸣，盛唐鱼灯巡游领航，上元大典启幕！',4.2);
   note('盛唐上元大典启幕！鱼灯巡游 · 千灯成阵 · 铁花烟花同贺长安！',5200);
   setTimeout(()=>{
     if(movie)return;
     ironFlower.strike(1.38,null,world.life,t);
     fx.petalGust(t,player.x,player.z);
   },1800);
   setTimeout(()=>{
     if(movie)return;
     fx.celebrate(t,camera,true);
     audio.crowdCheer(player.x,player.z);
   },3600);
   setTimeout(()=>{
     if(movie)return;
     ironFlower.strike(1.42,null,world.life,t);
     skyLanterns.releaseGrandWave(player.x,player.z);
   },5800);
 }

 function checkGrandFinale(){
   saveProgress();
   if(grandCelebrated||totalSeals()<7)return;
   grandCelebrated=true;
   triggerGrandFestival();
 }

 function togglePlayDrawer(force){
   playDrawerOpen=force!==undefined?!!force:!playDrawerOpen;
   $('playDrawer').classList.toggle('collapsed',!playDrawerOpen);
   $('playMenuBtn').textContent=playDrawerOpen?'收起 ▾':'游艺 ▴';
 }

 function updateHeldBar(){
   const h=stallShop.held;
   if(!h||movie||miniMode||clean){$('heldBar').hidden=true;return}
   $('heldBar').hidden=false;
   $('heldName').textContent=h.def.icon+' '+h.def.name+(h.usesLeft>0?` (余${h.usesLeft})`:'');
   $('heldUseBtn').textContent=h.def.verb;
 }

 function hud(){
   document.body.classList.toggle('clean',clean);
   document.body.classList.toggle('walk',!movie);
   $('mode').innerHTML=(movie?'入城漫游':'电影运镜')+'<kbd>C</kbd>';
   $('prompt').hidden=movie||!!miniMode||(hot<0&&!hotHero&&!hotVenue&&!hotStall);
   for(const id of ['ironBtn','lanternBtn','touhuBtn','stallBtn','glideBtn','handBtn','playMenuBtn','bagBtn','paradeBtn','fire']){
     $(id).hidden=movie;
   }
   updateHeldBar();
   if(movie||clean||miniMode)$('subtitle').hidden=true;
   if(movie||t-finaleAt<6.6)mark.hidden=true;
   if(movie)lastCut=-1;
   else{
     const gp=glide.getProgress();
     $('eyebrow').innerHTML=`灯灵 ${gp.collected}/${gp.total} · 夜话 ${metHeroes.size}/4 · 灯谜 ${done.size}/3`;
   }
 }

 function setMode(film,reset=false){
   exitMiniMode();
   if(film){if(glide.isGliding())toggleGlide(false);touhu.toggleHandLantern(false);$('handBtn').classList.remove('on')}
   movie=film;if(reset)filmClock=.37;finaleAt=-10;
   paused=false;hot=-1;hotHero=null;hotVenue=null;drag=null;keys.clear();walking=0;joyX=joyY=0;
   $('toast').hidden=true;
   hud();
   if(!movie){
     if(!opted&&!testing){sound(true)}
     guide();
     if(!clean)note('B 打铁花 · L 画空千灯 · J 投壶 · K 当掌柜 · V 御风飞檐 · G 提灯',3600)
   }
   audio.pause(false)
 }

 function allowed(x,z,people=false){
   const street=Math.abs(x)<7.05&&z>-49.98&&z<46.24;
   const court=x>6&&x<15.69&&z>-12.49&&z< -3.07;
   const gate=Math.abs(x)<2.56&&z<=-49.49&&z> -61.89;
   return (street||court||gate)&&(!people||world.life.canEnter(x,z))&&!world.bounds.some(([a,b,c,d])=>x>a-.25&&x<b+.25&&z>c-.25&&z<d+.25)
 }
 function slide(dx,dz){
   const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
   for(let i=0;i<n;i++){
     if(allowed(player.x+dx/n,player.z,true))player.x+=dx/n;
     if(allowed(player.x,player.z+dz/n,true))player.z+=dz/n;
   }
 }

 function step(dt){
   if(glide.isGliding()){
     glide.stepGlide(dt,player,keys,joyX,joyY,camera);
     focus=iris=0;fade=1;
     const gp=glide.getProgress();
     $('label').textContent=`御风穿环 · ${gp.collected}/${gp.total} · ${gp.raceTime.toFixed(1)}s`;
     $('autoCruiseBtn').classList.toggle('on',glide.isAutoCruise());
     const near=glide.getNearestSpirit(camera.position);
     if(near){
       const altHint=near.dy>1.2?'偏低 ↑按空格升':near.dy<-1.2?'偏高 ↓按X降':'高度齐平 ✓直穿风环';
       const boostTag=glide.isBoosting()?' ⚡气浪冲刺':'';
       $('glideCompass').textContent=`下一风环：${near.spirit.label} · ${Math.round(near.dist)}米 · ${altHint}${boostTag}`;
     }else{
       $('glideCompass').textContent=`十二祥云风环全数穿越！（用时 ${gp.raceTime.toFixed(1)} 秒）`;
     }
     $('prompt').hidden=true;mark.hidden=true;
     return;
   }
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   player.yaw+=axis('ArrowLeft','ArrowRight')*dt*1.61;
   player.pitch=T.MathUtils.clamp(player.pitch+axis('ArrowUp','ArrowDown')*dt*1.16,-1.37,1.37);
   if(!miniMode){
     const a=axis('KeyW','KeyS')-joyY,b=axis('KeyD','KeyA')+joyX;
     const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5.8:2.57)*dt/Math.max(1,Math.hypot(a,b));
     const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
     slide((b*c-a*s)*speed,(-a*c-b*s)*speed);
     walking=T.MathUtils.lerp(walking,a||b?1:0,Math.min(1,dt*10));
     walkClock+=speed*4.3;
     bob=reduced?0:Math.sin(walkClock)*walking*.026;
   }else{
     walking=0;bob=0;
   }
   // Subtle tactile micro-shake during molten iron-flower strike!
   const shk=ironFlower.getShake?.()||0;
   const sx=shk?(Math.random()-.5)*shk:0, sy=shk?(Math.random()-.5)*shk:0;
   camera.position.set(player.x+sx,1.648+bob+sy,player.z);
   camera.rotation.set(player.pitch,player.yaw,0,'YXZ');
   camera.fov=camera.aspect>1?61:76;camera.updateProjectionMatrix();
   focus=iris=0;fade=1;
   guide()
 }

 function guide(){
   if(miniMode){$('prompt').hidden=true;mark.hidden=true;return}
   const old=hot;
   hot=-1;hotHero=null;hotVenue=null;hotStall=null;
   let nearest=1000,which=0,completed=-1;
   world.stops.forEach(([x,z],i)=>{
     const d=Math.hypot(x-player.x,z-player.z);
     if(!done.has(i)&&d<nearest){nearest=d;which=i}
     if(done.has(i)&&d<3.6)completed=i;
     if(!done.has(i)&&d<(i===old?entryRadius+.2:entryRadius))hot=i
   });

   // Compare actual distances among riddle stop (unsolved or solved replay), hero NPC, 3D venues, and roadside stalls so CLOSEST wins E!
   const activeStop=hot>=0?hot:completed;
   const riddleDist=activeStop>=0?Math.hypot(world.stops[activeStop][0]-player.x,world.stops[activeStop][1]-player.z):99;
   const heroes=world.getHeroes?.()||[];
   let bestDist=Math.min(5.6,riddleDist);
   for(const h of heroes){
     const d=Math.hypot(h.actor.x-player.x,h.actor.z-player.z);
     if(d<bestDist){bestDist=d;hotHero=h}
   }
   const dIron=Math.hypot(ironFlower.origin.x-player.x,ironFlower.origin.z-player.z);
   const dPot=Math.hypot(touhu.potPos.x-player.x,touhu.potPos.z-player.z);
   if(dIron<4.5&&dIron<bestDist){bestDist=dIron;hotHero=null;hotVenue={kind:'iron',label:'打铁花熔炉',x:ironFlower.origin.x,y:1.5,z:ironFlower.origin.z}}
   else if(dPot<4.2&&dPot<bestDist){bestDist=dPot;hotHero=null;hotVenue={kind:'touhu',label:'盛唐投壶',x:touhu.potPos.x,y:1.5,z:touhu.potPos.z}}
   for(const st of (world.layout?.stalls||[])){
     const d=Math.hypot(st.x-player.x,st.z-player.z);
     if(d<3.7&&d<bestDist){bestDist=d;hotHero=null;hotVenue=null;hotStall=st}
   }

   nextStop=done.size===3?-1:which;distance=nearest;
   let l;
   if(hotVenue)l=hotVenue.label+' · 按 E 游玩';
   else if(hotHero)l=hotHero.spec.nameZh+' · 按 E 夜话';
   else if(hotStall)l=STALL_CATALOG[hotStall.kind].name+' · 按 E 选购';
   else if(hot>=0)l=stopNames[hot]+' · 按 E 猜灯谜';
   else l='朱雀长街 · 逛路边小摊 · 游艺 · 上元大典';
   if($('label').textContent!==l)$('label').textContent=l;

   const promptBtn=$('prompt');
   if(hotVenue){
     promptBtn.textContent='按 E 开始【'+hotVenue.label+'】';
     promptBtn.hidden=false;
   }else if(hotHero){
     promptBtn.textContent='按 E 与【'+hotHero.spec.nameZh+'】夜话';
     promptBtn.hidden=false;
   }else if(hotStall){
     promptBtn.textContent='按 E 逛【'+STALL_CATALOG[hotStall.kind].name+'】';
     promptBtn.hidden=false;
   }else if(hot>=0){
     promptBtn.textContent='按 E 猜灯谜（'+stopNames[hot]+'）';
     promptBtn.hidden=false;
   }else{
     promptBtn.hidden=true;
   }

   mark.hidden=true;
   mark.classList.remove('heroTag','solved');
   const pin=hotVenue?{x:hotVenue.x,y:hotVenue.y,z:hotVenue.z,txt:hotVenue.label+' · E',cls:'heroTag'}
     :hotHero?{x:hotHero.actor.x,y:hotHero.spec.targetHeight+.32,z:hotHero.actor.z,txt:hotHero.spec.nameZh+(metHeroes.has(hotHero.spec.id)?' · 已赠签':' · E夜话'),cls:metHeroes.has(hotHero.spec.id)?'solved':'heroTag'}
     :null;
   if(pin){
     camera.updateMatrixWorld();
     projected.set(pin.x,pin.y,pin.z).project(camera);
     const px=(1+projected.x)*innerWidth*.5,py=(1-projected.y)*innerHeight*.5;
     // Keep 3D floating pin strictly above the bottom prompt zone so two badges NEVER overlap!
     if(projected.z>-1&&projected.z<1&&px>70&&px<innerWidth-70&&py>86&&py<innerHeight*0.66){
       mark.firstChild.textContent=pin.txt;
       mark.classList.add(pin.cls);
       mark.hidden=false;
       mark.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px) translate(-50%,-100%)';
     }
   }
 }

 function fire(win=false){
   if(movie||(!win&&t-lastFire<1.2))return;
   if(win){finaleAt=t;lastFire=t;fx.celebrate(t,camera,true);return}
   if(t-finaleAt<6.6)return;
   player.pitch=Math.max(player.pitch,0.55);
   lastFire=t;fx.celebrate(t,camera,false);
 }

 function ensureMusicOn(){
   if(!opted&&!testing)sound(true);
 }

 function openStallShop(st){
   ensureMusicOn();
   const cat=STALL_CATALOG[st.kind]||STALL_CATALOG[0];
   paused=false;audio.duck(true);audio.sfx('paperOpen');keys.clear();
   $('shopTitle').textContent=cat.name;
   $('shopGreeting').textContent=cat.greeting;
   const list=$('shopList');list.replaceChildren();
   for(const item of cat.items){
     const row=document.createElement('div');row.className='shopRow';
     row.innerHTML=`<div><strong>${item.icon} ${item.name}</strong><small>${item.kind==='eat'||item.kind==='sip'?'买完可手持逛街并品尝':'买完可随身手持把玩或收进行囊'}</small></div><button>${item.price} 文购置</button>`;
     row.querySelector('button').onclick=()=>{
       if(!spendCoins(item.price))return;
       audio.sfx('coin');
       // Trigger nearby vendor wave animation!
       world.life.celebrateAt(t,st.x,st.z,3.6);
       if(item.kind==='lantern'){
         if(!touhu.isCarryingLantern())toggleHandLantern();
         while(touhu.isCarryingLantern()&&item.lanternStyle!==undefined){
           // cycle until matching or just call once cleanly
           break;
         }
         stallShop.addAndEquip(item.id);
       }else{
         stallShop.addAndEquip(item.id);
       }
       $('shopDialog').close();
       audio.duck(false);
       updateHeldBar();
       saveProgress();
       showSubtitle(cat.vendorName,item.handoff,3.4);
       note(`老板递来【${item.name}】！可随时品尝/把玩或收进行囊`,3200);
     };
     list.append(row);
   }
   $('shopDialog').showModal();
 }

 function openBagDialog(){
   if(overlay())return;
   ensureMusicOn();
   keys.clear();audio.duck(true);audio.sfx('paperOpen');
   const list=$('bagList');list.replaceChildren();
   if(!stallShop.bag.length){
     const empty=document.createElement('div');empty.className='shopRow';
     empty.innerHTML='<div><strong>行囊尚空</strong><small>去朱雀长街路边任意小摊（汤饼、糖葫芦、茶寮、花灯、纸伞）按 E 选购吧！</small></div>';
     list.append(empty);
   }else{
     stallShop.bag.forEach((entry,i)=>{
       const def=ITEM_BY_ID[entry.id];
       if(!def)return;
       const isHeld=stallShop.held?.index===i;
       const row=document.createElement('div');row.className='shopRow';
       row.innerHTML=`<div><strong>${def.icon} ${def.name}${entry.usesLeft>0?` (余${entry.usesLeft})`:''}</strong><small>${isHeld?'当前正拿在手中':'存于行囊中'}</small></div><button>${isHeld?'收起':'拿出'}</button>`;
       row.querySelector('button').onclick=()=>{
         if(isHeld){stallShop.stow();note(`已将【${def.name}】收进行囊`,1800)}
         else{
           if(def.kind==='lantern'&&!touhu.isCarryingLantern())toggleHandLantern();
           stallShop.equip(i);
           note(`已从行囊取出【${def.name}】`,1800);
         }
         updateHeldBar();saveProgress();openBagDialog();
       };
       list.append(row);
     });
   }
   if(!$('bagDialog').open)$('bagDialog').showModal();
 }

 function openHeroTalk(slot){
   ensureMusicOn();
   const spec=slot.spec;
   paused=false;audio.duck(true);audio.sfx('paperOpen');keys.clear();
   // Smoothly turn camera toward the hero so dialogue feels alive!
   player.yaw=Math.atan2(player.x-slot.actor.x,player.z-slot.actor.z);
   player.pitch=0.02;
   $('heroName').textContent=spec.nameZh;
   $('heroTitle').textContent=spec.titleZh+(metHeroes.has(spec.id)?' · 已获「'+spec.seal+'」':'');
   $('heroStory').textContent=spec.story;
   $('heroFeedback').textContent='';
   const choices=$('heroChoices');choices.replaceChildren();
   const actBtn=$('heroActionBtn');

   const grant=()=>{
     metHeroes.add(spec.id);
     $('heroDialog').close();
     audio.duck(false);audio.chime(true);hud();guide();
     addCoins(30);
     if(spec.rewardType==='lantern'){skyLanterns.launchFormation(skyLanterns.pointsFromText('长安'),-46,26,34,16);player.pitch=0.25}
     else if(spec.rewardType==='petals'){fx.petalGust(t,slot.actor.x,slot.actor.z);if(!touhu.isCarryingLantern())toggleHandLantern()}
     else if(spec.rewardType==='fireworks'){ironFlower.strike(1.25,null,world.life,t);fire(false)}
     note(spec.rewardToast+'（另赠 30 文铜钱）',4000);
     checkGrandFinale();
   };

   if(spec.quiz&&!metHeroes.has(spec.id)){
     actBtn.hidden=true;
     spec.quiz.options.forEach((opt,j)=>{
       const b=document.createElement('button');b.textContent=opt;
       b.onclick=()=>{if(j!==spec.quiz.correct){audio.sfx('wrong');$('heroFeedback').textContent=spec.quiz.wrongHint;return}grant()};
       choices.append(b);
     });
   }else{
     actBtn.hidden=false;actBtn.textContent=spec.actionLabel;actBtn.onclick=grant;
   }
   $('heroDialog').showModal();
 }

 function renderRiddleQuestion(riddleIdx,stopIdx){
   const [q,answers,correct]=riddles[riddleIdx];
   $('riddle').querySelector('h2').textContent=stopNames[stopIdx]+' · 灯谜';
   $('question').innerHTML=q;
   $('answers').replaceChildren();
   $('feedback').textContent='';
   $('moreRiddle').hidden=!done.has(stopIdx);
   for(const [j,answer] of answers.entries()){
     const btn=document.createElement('button');btn.textContent=answer;
     btn.onclick=()=>{
       if(j!==correct){audio.sfx('wrong');$('feedback').textContent='再想一想，听着丝竹慢慢琢磨~';return}
       const wasNew=!done.has(stopIdx);
       done.add(stopIdx);riddlesSolved++;hot=-1;
       audio.chime(true);audio.sfx('coin');
       if(wasNew){
         $('riddle').close();audio.duck(false);hud();guide();
         addCoins(25,stopNames[stopIdx]+'灯谜已解（'+answer+'）！+25 文');
         checkGrandFinale();
       }else{
         addCoins(15);
         $('feedback').textContent='妙答！正是「'+answer+'」+15 文（累计猜中 '+riddlesSolved+' 题）';
         $('moreRiddle').hidden=false;
       }
     };
     $('answers').append(btn);
   }
 }

 function interact(){
   if(overlay())return;
   if(clean){clean=false;hud()}
   if(movie){setMode(false)}
   if(miniMode==='iron'){triggerIronStrike();return}
   if(t-finaleAt<6.6)return;
   guide();
   if(hotVenue){
     if(hotVenue.kind==='iron')enterIronMode();
     else if(hotVenue.kind==='touhu')enterTouhuMode();
     return;
   }
   if(hotHero){openHeroTalk(hotHero);return}
   if(hotStall){openStallShop(hotStall);return}
   const nearSolved=world.stops.findIndex(([x,z],i)=>done.has(i)&&Math.hypot(x-player.x,z-player.z)<3.6);
   if(hot>=0||nearSolved>=0){
     ensureMusicOn();
     paused=false;audio.duck(true);audio.sfx('paperOpen');keys.clear();
     const k=hot>=0?hot:nearSolved;
     currentRiddleStop=k;
     const rIdx=done.has(k)?(bonusCursor++%(riddles.length-3))+3:k;
     renderRiddleQuestion(rIdx,k);
     $('riddle').showModal();
     return;
   }
   openJournal();
 }

 // === Night-Sky Freehand Drawing Pad (220-Lantern Formation!) ===
 const skyCanvas=$('skyDrawCanvas');
 const skyCtx=skyCanvas.getContext('2d');
 let drawnPoints=[];
 let drawingSky=false;
 function clearSkyPad(){
   skyCtx.clearRect(0,0,skyCanvas.width,skyCanvas.height);
   skyCtx.strokeStyle='rgba(242,202,138,0.18)';skyCtx.lineWidth=1;
   skyCtx.strokeRect(8,8,skyCanvas.width-16,skyCanvas.height-16);
   drawnPoints=[];
 }
 function addSkyPt(cx,cy){
   const u=(cx/skyCanvas.width)*2-1, v=1-(cy/skyCanvas.height)*2;
   drawnPoints.push({u,v});
   skyCtx.fillStyle='#ffdc88';
   skyCtx.beginPath();skyCtx.arc(cx,cy,3.5,0,Math.PI*2);skyCtx.fill();
 }
 skyCanvas.onpointerdown=e=>{
   skyCanvas.setPointerCapture(e.pointerId);drawingSky=true;
   const r=skyCanvas.getBoundingClientRect();
   addSkyPt((e.clientX-r.left)*(skyCanvas.width/r.width),(e.clientY-r.top)*(skyCanvas.height/r.height));
 };
 skyCanvas.onpointermove=e=>{
   if(!drawingSky)return;
   const r=skyCanvas.getBoundingClientRect();
   addSkyPt((e.clientX-r.left)*(skyCanvas.width/r.width),(e.clientY-r.top)*(skyCanvas.height/r.height));
 };
 skyCanvas.onpointerup=()=>{drawingSky=false};
 $('skyClearBtn').onclick=clearSkyPad;

 function previewPresetOnPad(pts){
   clearSkyPad();
   drawnPoints=pts;
   skyCtx.fillStyle='#ffdc88';
   for(const p of pts){
     const cx=(p.u+1)*0.5*skyCanvas.width, cy=(1-p.v)*0.5*skyCanvas.height;
     skyCtx.beginPath();skyCtx.arc(cx,cy,2.6,0,Math.PI*2);skyCtx.fill();
   }
 }
 $('skyPresets').querySelectorAll('button[data-t]').forEach(b=>{
   b.onclick=()=>{
     $('skyTextInput').value=b.dataset.t;
     previewPresetOnPad(skyLanterns.pointsFromText(b.dataset.t));
   };
 });
 $('skyTextApplyBtn').onclick=()=>{
   const txt=$('skyTextInput').value.trim()||'长安';
   previewPresetOnPad(skyLanterns.pointsFromText(txt));
 };
 $('skyTextInput').addEventListener('keydown',e=>{
   if(e.key==='Enter'){e.preventDefault();$('skyTextApplyBtn').click()}
 });
 $('skyPresets').querySelectorAll('button[data-shape]').forEach(b=>{
   b.onclick=()=>{
     const pts=[];
     if(b.dataset.shape==='heart'){
       for(let i=0;i<160;i++){
         const a=(i/160)*Math.PI*2;
         const x=16*Math.pow(Math.sin(a),3), y=13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a);
         pts.push({u:x/22,v:y/18});
       }
     }else{
       for(let i=0;i<140;i++){
         const a=(i/140)*Math.PI*2;
         pts.push({u:Math.cos(a)*0.48,v:Math.sin(a)*0.72});
       }
     }
     previewPresetOnPad(pts);
   };
 });

 function openSkyDraw(){
   if(overlay())return;
   if(movie)setMode(false);
   keys.clear();audio.duck(true);audio.sfx('paperOpen');
   if(!drawnPoints.length)previewPresetOnPad(skyLanterns.pointsFromText('长安'));
   $('skyDrawDialog').showModal();
 }

 $('launchSkyBtn').onclick=()=>{
   const pts=drawnPoints.length?drawnPoints:skyLanterns.pointsFromText($('skyTextInput').value||'长安');
   $('skyDrawDialog').close();audio.duck(false);
   const n=skyLanterns.launchFormation(pts,-48,26.5,42,20);
   if(glide.isGliding())toggleGlide(false);
   exitMiniMode();
   player.x=0;player.z=24.5;player.yaw=0;player.pitch=0.32;
   fx.celebrate(t,camera,false);
   if(audio?.sfx)audio.sfx('lanternWave');
   note(`${n} 盏孔明灯腾空成阵！仰望朱雀城楼夜空！`,4200);
 };

 function teleportTo(tx,tz,lookX,lookZ,label){
   $('journalDialog').close();
   exitMiniMode();
   if(glide.isGliding())toggleGlide(false);
   if(movie)setMode(false);
   finaleAt=-10;
   player.x=tx;player.z=tz;
   player.yaw=Math.atan2(tx-lookX,tz-lookZ);
   player.pitch=0.02;
   compose(0);
   note('已步至【'+label+'】前，按 E 交互',2600);
 }

 function renderJournal(){
   const list=$('journalList');list.replaceChildren();
   const heroes=world.getHeroes?.()||[];
   const mc=$('mapCanvas'),g=mc.getContext('2d');
   const W=mc.width,H=mc.height;
   const toMap=(wx,wz)=>[W*.42+wx*5.4, H*.12+(wz+54)*2.58];
   // Tang gold-ink parchment map background
   const bg=g.createLinearGradient(0,0,0,H);
   bg.addColorStop(0,'#1b1220');bg.addColorStop(1,'#120c16');
   g.fillStyle=bg;g.fillRect(0,0,W,H);
   // Subtle decorative Tang lattice border
   g.strokeStyle='rgba(216,166,98,0.28)';g.lineWidth=1;
   g.strokeRect(6,6,W-12,H-12);
   // Cobblestone Zhuque Avenue + side galleries + East Flower Courtyard
   const [sx0,sy0]=toMap(-7,-50),[sx1,sy1]=toMap(7,44);
   g.fillStyle='#2a1e24';g.fillRect(sx0,sy0,sx1-sx0,sy1-sy0);
   g.fillStyle='#3d2321';
   g.fillRect(sx0-12,sy0+8,10,sy1-sy0-16);
   g.fillRect(sx1+2,sy0+8,10,sy1-sy0-16);
   const [cx0,cy0]=toMap(6,-12.5),[cx1,cy1]=toMap(15.5,-3);
   g.fillStyle='#261d28';g.fillRect(cx0,cy0,cx1-cx0,cy1-cy0);
   g.strokeStyle='#d8a66266';g.strokeRect(sx0,sy0,sx1-sx0,sy1-sy0);
   g.strokeRect(cx0,cy0,cx1-cx0,cy1-cy0);
   // Zhuque Gate silhouette roof at north
   g.fillStyle='#78251a';g.fillRect(sx0-6,sy0-12,sx1-sx0+12,10);
   g.strokeStyle='#f2ca8a';g.strokeRect(sx0-6,sy0-12,sx1-sx0+12,10);
   // Peach blossom grove accents
   g.fillStyle='rgba(244,148,162,0.55)';
   for(const [tx,tz] of [[-5.6,18],[5.6,12],[-5.8,-4],[11,-8]]){
     const [px,py]=toMap(tx,tz);g.beginPath();g.arc(px,py,4,0,Math.PI*2);g.fill();
   }
   g.fillStyle='#e8c486';g.font='12px KaiTi,serif';g.textAlign='center';
   g.fillText('朱雀城楼',W*.42,19);g.fillText('朱雀长街',W*.42,H-12);
   g.font='10px KaiTi,serif';g.fillStyle='#cfa876';
   g.fillText('花院',cx0+(cx1-cx0)/2,cy0+(cy1-cy0)/2+3);

   // 1. Top playable attractions (1-click instant fun!)
   const plays=[
     {name:'盛唐上元大典 · 鱼灯巡游',sub:'巨型锦鲤鱼灯领航 + 铁花 + 220盏天灯 + 城楼烟花',tag:'盛典',fn:()=>{$('journalDialog').close();triggerGrandFestival()}},
     {name:'非遗 · 打铁花广场',sub:'蓄力挥勺千颗铁花弹跳溅落 (+铜钱)',tag:'热门',fn:()=>{$('journalDialog').close();enterIronMode()}},
     {name:'夜空手绘 · 千灯成阵',sub:'手绘图案/汉字，220盏天灯腾空拼图',tag:'震撼',fn:()=>{$('journalDialog').close();openSkyDraw()}},
     {name:'盛唐游艺 · 3D物理投壶',sub:'抛物线瞄准铜壶口，连中三元赚铜钱',tag:'手感',fn:()=>{$('journalDialog').close();enterTouhuMode()}},
     {name:'胡记茶肆 · 当一回掌柜',sub:'60秒接待客官，攒钱实时升级长街灯市',tag:'经营',fn:()=>{$('journalDialog').close();enterStallMode()}},
     {name:'长安御风 · 飞檐集灯灵',sub:`自由御风越过飞檐城楼 (${glide.getProgress().collected}/12)`,tag:'轻功',fn:()=>{$('journalDialog').close();toggleGlide(true)}},
   ];
   for(const pl of plays){
     const row=document.createElement('div');row.className='jItem play';
     row.innerHTML=`<div class="jMeta"><strong>${pl.name}</strong><small>${pl.sub}</small></div><div class="jRight"><span class="jStamp">${pl.tag}</span><button>开玩</button></div>`;
     row.querySelector('button').onclick=pl.fn;
     list.append(row);
   }

   // Plot furnaces/pot on map
   const [ix,iy]=toMap(ironFlower.origin.x,ironFlower.origin.z);
   g.fillStyle='#ff8c2b';g.beginPath();g.arc(ix,iy,5,0,Math.PI*2);g.fill();
   const [txp,typ]=toMap(touhu.potPos.x,touhu.potPos.z);
   g.fillStyle='#ffd87d';g.beginPath();g.arc(txp,typ,4.5,0,Math.PI*2);g.fill();

   // 2. 4 Hero NPCs
   heroes.forEach((h)=>{
     const [mx,my]=toMap(h.actor.x,h.actor.z);
     const isMet=metHeroes.has(h.spec.id);
     g.fillStyle=isMet?'#4cc99b':'#ff6d52';
     g.beginPath();g.arc(mx,my,5,0,Math.PI*2);g.fill();
     g.strokeStyle='#fff3dc';g.lineWidth=1;g.stroke();
     const row=document.createElement('div');row.className='jItem'+(isMet?' done':'');
     row.innerHTML=`<div class="jMeta"><strong>${h.spec.nameZh}</strong><small>${h.spec.titleZh}</small></div><div class="jRight"><span class="jStamp">${isMet?h.spec.seal:'待逢'}</span><button>寻访</button></div>`;
     row.querySelector('button').onclick=()=>{
       const hx=h.actor.x,hz=h.actor.z;
       let tx=hx+(hx>1?-2.05:(hx<-1?2.05:0)),tz=hz+1.45;
       if(!allowed(tx,tz,false)){tx=0;tz=Math.min(40,Math.max(-42,hz+2.1))}
       teleportTo(tx,tz,hx,hz,h.spec.nameZh);
     };
     list.append(row);
   });

   // 3. 3 Riddles
   world.stops.forEach(([x,z],i)=>{
     const [mx,my]=toMap(x,z);
     g.fillStyle=done.has(i)?'#4cc99b':'#ffae42';
     g.beginPath();g.arc(mx,my,4,0,Math.PI*2);g.fill();
     const row=document.createElement('div');row.className='jItem'+(done.has(i)?' done':'');
     row.innerHTML=`<div class="jMeta"><strong>${stopNames[i]} · 灯谜</strong><small>${done.has(i)?'已破解':'猜谜赢 25 文'}</small></div><div class="jRight"><span class="jStamp">${done.has(i)?'已解':'灯谜'}</span><button>前往</button></div>`;
     row.querySelector('button').onclick=()=>teleportTo(x+(x>0?-2.2:2.2),z+1.2,x,z,stopNames[i]+'方灯');
     list.append(row);
   });

   const [px,py]=toMap(player.x,player.z);
   g.fillStyle='#ffffff';g.beginPath();g.arc(px,py,4,0,Math.PI*2);g.fill();
   $('journalSummary').textContent=`铜钱 ${coins} 文 · 屋脊灯灵 ${glide.getProgress().collected}/12 · 上元印章 ${totalSeals()}/7`;
 }

 function openJournal(){
   if(overlay())return;
   keys.clear();audio.duck(true);audio.sfx('paperOpen');
   renderJournal();
   $('journalDialog').showModal();
 }

 function cycleMood(){
   moodIdx=(moodIdx+1)%lighting.moods.length;
   const name=lighting.setMood(moodIdx);
   $('moodBtn').textContent=name;
   skyLanterns.setDensity(moodIdx===2?1.0:(moodIdx===1?0.7:0.85));
   note('夜色已切换 · '+name,1600);
 }
 function takePhoto(){
   draw();
   const moodName=lighting.moods[moodIdx].name;
   const loc=glide.isGliding()?'长安凌空俯瞰':(miniMode==='iron'?'盛唐打铁花':(hotHero?hotHero.spec.nameZh:'朱雀长街'));
   capturePostcard(canvas,moodName,loc);
   audio.chime(false);
   note('画境留影已保存为高清宣纸明信片 PNG',2600);
 }
 function sound(auto=false){
  opted=true;const on=audio.toggle();
  $('sound').setAttribute('aria-pressed',String(on));$('slash').style.display=on?'none':'';
  if(auto!==true)note(on?'市声与配乐已开启':'已静音',1200)
 }
 function wide(){
   const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
   p?.catch(()=>note('当前窗口不支持全屏'))
 }
 const toggleClean=()=>{clean=!clean;hud()};
 const quality=()=>{level=(level+1)%3;resize();note(['流畅画质','均衡画质','高精画质'][level])};

 // Wire UI buttons
 $('prompt').onclick=interact;$('wide').onclick=wide;$('mode').onclick=()=>setMode(!movie);
 $('clear').onclick=toggleClean;$('fire').onclick=()=>fire();
 $('ironBtn').onclick=()=>miniMode==='iron'?exitMiniMode():enterIronMode();
 $('lanternBtn').onclick=openSkyDraw;
 $('touhuBtn').onclick=()=>miniMode==='touhu'?exitMiniMode():enterTouhuMode();
 $('stallBtn').onclick=()=>miniMode==='stall'?exitMiniMode():enterStallMode();
 $('glideBtn').onclick=()=>toggleGlide();
 $('autoCruiseBtn').onclick=toggleAutoCruise;
 $('handBtn').onclick=toggleHandLantern;
 $('moodBtn').onclick=cycleMood;
 $('journalBtn').onclick=openJournal;
 $('photoBtn').onclick=takePhoto;
 $('subBtn').onclick=()=>{
   subEnabled=!subEnabled;
   $('subBtn').setAttribute('aria-pressed',String(subEnabled));
   if(!subEnabled)$('subtitle').hidden=true;
   saveProgress();
   note(subEnabled?'市井轻字幕已开启':'市井轻字幕已隐藏',1300);
 };
 $('playMenuBtn').onclick=()=>togglePlayDrawer();
 $('bagBtn').onclick=openBagDialog;
 $('paradeBtn').onclick=triggerGrandFestival;
 $('heldUseBtn').onclick=()=>{
   const res=stallShop.useHeld();
   if(!res)return;
   audio.sfx(res.kind==='sip'?'sip':'eat');
   note(res.msg,2600);
   updateHeldBar();saveProgress();
 };
 $('heldStowBtn').onclick=()=>{
   stallShop.stow();updateHeldBar();saveProgress();note('已收进行囊（按 I 随时取出）',1800);
 };
 $('shopClose').onclick=()=>$('shopDialog').close();
 $('bagClose').onclick=()=>$('bagDialog').close();
 $('grandBtn').onclick=()=>{$('journalDialog').close();triggerGrandFestival()};
 $('moreRiddle').onclick=()=>renderRiddleQuestion((bonusCursor++%(riddles.length-3))+3,currentRiddleStop);
 $('resetSaveBtn').onclick=()=>{
   try{localStorage.removeItem(STORAGE_KEY)}catch{}
   coins=30;done.clear();metHeroes.clear();riddlesSolved=0;grandCelebrated=false;
   $('coinBadge').textContent='铜钱 '+coins+' 文';
   hud();renderJournal();note('已重置本地游园进度',1800);
 };
 $('sound').onclick=sound;$('quality').onclick=quality;

 // Mini-game bar controls
 $('ironStrikeBtn').onclick=triggerIronStrike;
 $('ironExitBtn').onclick=exitMiniMode;
 $('touhuExitBtn').onclick=exitMiniMode;
 const releaseTouhu=()=>{
   if(!touhuCharging)return;
   touhuCharging=false;
   touhu.throwArrow(camera,touhuPower,(hit,sc,st)=>{
     $('touhuTitle').textContent=`盛唐投壶 · 命中 ${sc} 箭${st>1?'（'+st+'连中）':''}（拖动瞄准，按住空格蓄力松手投箭）`;
     if(hit){
       world.life.celebrateAt(t,touhu.potPos.x,touhu.potPos.z,15);
       audio.crowdCheer(touhu.potPos.x,touhu.potPos.z);
       showSubtitle('围观游人',st>1?`连中 ${st} 箭！满堂喝彩！`:'好箭法！中壶啦！',2.6);
     }else note('差之毫厘！微调鼠标仰角或蓄力再试！',1500);
   });
   touhuPower=0.15;
 };
 $('touhuThrowBtn').onpointerdown=()=>{touhuCharging=true;touhuPower=0.15};
 $('touhuThrowBtn').onpointerup=releaseTouhu;
 $('touhuThrowBtn').onpointerleave=releaseTouhu;

 $('serve1').onclick=()=>stallGame.serve(1);
 $('serve2').onclick=()=>stallGame.serve(2);
 $('serve3').onclick=()=>stallGame.serve(3);
 $('upCanopy').onclick=()=>stallGame.buyUpgrade('canopy');
 $('upSky').onclick=()=>stallGame.buyUpgrade('skyFormation');
 $('upIron').onclick=()=>stallGame.buyUpgrade('ironGrand');
 $('stallExitBtn').onclick=exitMiniMode;

 for(const d of dialogs)d.addEventListener('close',()=>{audio.duck(false);audio.pause(paused)});
 $('help').onclick=()=>{keys.clear();audio.duck(true);audio.sfx('paperOpen');$('instructions').showModal()};
 $('leave').onclick=()=>$('riddle').close();$('close').onclick=()=>$('instructions').close();
 $('heroClose').onclick=()=>$('heroDialog').close();
 $('skyCloseBtn').onclick=()=>$('skyDrawDialog').close();
 $('journalClose').onclick=()=>$('journalDialog').close();

 addEventListener('keydown',e=>{
   if(e.code==='Tab'){e.preventDefault();if($('journalDialog').open)$('journalDialog').close();else openJournal();return}
   if(overlay()||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
   if(miniMode==='stall'){
     if(e.key==='1'){stallGame.serve(1);return}
     if(e.key==='2'){stallGame.serve(2);return}
     if(e.key==='3'){stallGame.serve(3);return}
   }
   if(miniMode==='touhu'&&e.code==='Space'){if(!e.repeat){touhuCharging=true;touhuPower=0.15}return}
   if(e.repeat)return;
   if(miniMode==='iron'&&e.code==='Space'){triggerIronStrike();return}
   if(e.code==='KeyE'||e.key?.toLowerCase()==='e'){e.preventDefault();interact();return}
   if(e.code==='KeyB'){e.preventDefault();miniMode==='iron'?exitMiniMode():enterIronMode();return}
   if(e.code==='KeyL'){e.preventDefault();openSkyDraw();return}
   if(e.code==='KeyJ'){e.preventDefault();miniMode==='touhu'?exitMiniMode():enterTouhuMode();return}
   if(e.code==='KeyK'){e.preventDefault();miniMode==='stall'?exitMiniMode():enterStallMode();return}
   if(e.code==='KeyV'){e.preventDefault();toggleGlide();return}
   if(e.code==='KeyU'&&glide.isGliding()){e.preventDefault();toggleAutoCruise();return}
   if(e.code==='KeyG'){e.preventDefault();toggleHandLantern();return}
   if(e.code==='KeyN'){e.preventDefault();cycleHandLanternStyle();return}
   if(e.code==='KeyO'){e.preventDefault();triggerGrandFestival();return}
   if(e.code==='KeyI'){e.preventDefault();openBagDialog();return}
   if(e.code==='KeyX'&&!glide.isGliding()&&stallShop.held){e.preventDefault();$('heldUseBtn').click();return}
   if(e.code==='KeyZ'&&stallShop.held){e.preventDefault();$('heldStowBtn').click();return}
   if(e.code==='KeyT'){e.preventDefault();cycleMood();return}
   if(e.code==='KeyP'){e.preventDefault();takePhoto();return}
   if(['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code))finaleAt=-10;
   if(['KeyW','KeyS','KeyA','KeyD'].includes(e.code)&&movie)setMode(false);
   keys.add(e.code);
   switch(e.code){
     case 'KeyC':setMode(!movie);break;
     case 'KeyH':toggleClean();break;
     case 'KeyR':fire();break;
     case 'KeyM':sound();break;
     case 'KeyQ':quality();break;
     case 'KeyF':wide();break;
     case 'Escape':if(miniMode)exitMiniMode();else{clean=false;hud()}break;
     case 'Space':if(!glide.isGliding()){paused=!paused;audio.pause(paused);note(paused?'时光暂驻':'继续夜游',1100)}break;
     case 'Home':exitMiniMode();if(glide.isGliding())toggleGlide(false);Object.assign(player,{x:0,y:1.648,z:32.5,yaw:0,pitch:.105});setMode(movie,true);break;
   }
 });
 addEventListener('keyup',e=>{
   if(miniMode==='touhu'&&e.code==='Space')releaseTouhu();
   keys.delete(e.code);
 });
 addEventListener('blur',()=>{keys.clear();drag=null;joyX=joyY=0;touhuCharging=false});

 const clickRay=new T.Raycaster();
 const clickNdc=new T.Vector2();
 let prevSlashX=0,prevSlashY=0;
 canvas.onpointerdown=e=>{
   const nx=(e.clientX/innerWidth)*2-1, ny=1-(e.clientY/innerHeight)*2;
   prevSlashX=nx;prevSlashY=ny;
   if(miniMode==='iron'){
     ironFlower.handleSlash(nx,ny,0,0.06,camera,world.life,t,true);
     return;
   }
   if(miniMode==='stall'){
     if(stallGame.handleClick3D(nx,ny,camera))return;
   }
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};
 };
 canvas.onpointermove=e=>{
   const nx=(e.clientX/innerWidth)*2-1, ny=1-(e.clientY/innerHeight)*2;
   if(miniMode==='iron'){
     const dnx=nx-prevSlashX, dny=ny-prevSlashY;
     prevSlashX=nx;prevSlashY=ny;
     ironFlower.handleSlash(nx,ny,dnx,dny,camera,world.life,t,false);
     return;
   }
   if(!drag||e.pointerId!==drag.id)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);
   if(!movie){player.yaw-=dx*.0045;player.pitch=T.MathUtils.clamp(player.pitch-dy*.004,-1.37,1.37)}
 };
 canvas.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   if(drag.d<8&&clean)toggleClean();
   else if(drag.d<8&&!movie&&!miniMode){
     // Click high in the night sky -> launch one of the 6 Tang fireworks right where you clicked!
     const nx=(e.clientX/innerWidth)*2-1, ny=1-(e.clientY/innerHeight)*2;
     clickNdc.set(nx,ny);clickRay.setFromCamera(clickNdc,camera);
     if(clickRay.ray.direction.y>0.22&&fx.launchAtRay(clickRay.ray,t)!==false){
       note('点空绽烟花！六大盛唐花色轮番升空',1600);
     }else if(hot>=0||hotHero||hotVenue){
       interact();
     }
   }
   drag=null
 };
 canvas.onpointercancel=()=>drag=null;
 canvas.onwheel=e=>{if(!movie&&!paused&&!miniMode&&!glide.isGliding())slide(Math.sin(player.yaw)*Math.sign(e.deltaY)*.52,Math.cos(player.yaw)*Math.sign(e.deltaY)*.52)};
 const pad=$('pad');
 function stick(e){
   finaleAt=-10;
   const b=pad.getBoundingClientRect(),x=e.clientX-b.x-50,y=e.clientY-b.y-50;
   const n=Math.max(33,Math.hypot(x,y));joyX=x/n;joyY=y/n;
   pad.firstChild.style.transform='translate('+joyX*31+'px,'+joyY*31+'px)'
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)};
 pad.onlostpointercapture=()=>{joyX=joyY=0;pad.firstChild.style.transform=''};

 function draw(dt=0.016){
   const walking=!movie&&t-finaleAt>=6.6&&!simCamera;
   camera.updateMatrixWorld();renderer.info.reset();world.update(t,camera,walking);
   audio.update(t,camera,world.life,walking||!!simCamera);
   fx.update(t,camera,canvas.height);
   skyLanterns.update(t,camera);
   fishParade.update(t,dt,world.life);
   stallShop.update(t,dt,camera,walking&&!miniMode&&!glide.isGliding(),walking?1:0);
   ironFlower.update(dt,t,camera,canvas.height);
   touhu.update(dt,t,walking?1:0,!!miniMode);
   glide.update(dt,t,camera);
   stallGame.update(dt,t);
   if(miniMode==='stall')updateStallPins();
   if(miniMode==='touhu'){
     if(touhuCharging)touhuPower=Math.min(1,touhuPower+dt*0.92);
     $('touhuFill').style.width=(touhuPower*100).toFixed(1)+'%';
     touhu.updateAimArc(camera,touhuPower);
   }
   post.render(focus,iris,fade)
 }

 function compose(dt){
   if(simCamera){
     simCamera(camera,t);camera.updateProjectionMatrix();focus=iris=0;fade=1
   }else if(movie){
     const shot=direct(camera,filmClock);
     focus=shot.focus;iris=shot.iris;fade=shot.fade;
     if(shot.index!==lastCut){
       lastCut=shot.index;
       $('eyebrow').textContent='电影运镜  ·  0'+(lastCut+1);
       $('label').textContent=shot.name
     }
   }else if(t-finaleAt<6.6){
     const a=t-finaleAt,u=a/6.6;
     camera.position.set(2.1-(reduced?0:3.4*u),8.8+(reduced?0:2.6*u),18+(reduced?0:9*u));
     camera.lookAt(.1,14.35,-52);
     camera.fov=camera.aspect>1?48:64;
     camera.updateProjectionMatrix();
     focus=42;iris=.35;fade=Math.min(1,.15+a*3,.15+(6.6-a)*3);
     $('label').textContent='花好月圆';$('prompt').hidden=true;
   }else step(dt);
   draw(dt);
 }
 function tick(now){
   const dt=Math.min(.078,Math.max(0,(now-prev)/1000));prev=now;
   if(!paused){
     if(!overlay()){
       t+=dt;filmClock+=dt;compose(dt);
     }else{
       // Keep ambient night-market audio gently alive while reading riddles or talking with NPCs!
       audio.update(t,camera,world.life,true);
     }
   }
   requestAnimationFrame(tick)
 }
 if(!testing){
   try{
     const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
     if(saved){
       if(Number.isFinite(saved.coins))coins=saved.coins;
       (saved.done||[]).forEach(i=>{if(i>=0&&i<3)done.add(i)});
       (saved.metHeroes||[]).forEach(id=>metHeroes.add(id));
       if(Number.isFinite(saved.riddlesSolved))riddlesSolved=saved.riddlesSolved;
       if(typeof saved.subEnabled==='boolean'){subEnabled=saved.subEnabled;$('subBtn').setAttribute('aria-pressed',String(subEnabled))}
       if(Number.isFinite(saved.moodIdx)&&saved.moodIdx>0){moodIdx=saved.moodIdx%lighting.moods.length;$('moodBtn').textContent=lighting.setMood(moodIdx)}
       if(saved.shop)stallShop.hydrate(saved.shop);
       $('coinBadge').textContent='铜钱 '+coins+' 文';
     }
   }catch{}
 }
 hud();compose(0);
 $('loading').style.opacity='0';setTimeout(()=>$('loading')?.remove(),650);
 document.addEventListener('visibilitychange',()=>{prev=performance.now();keys.clear()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();clean=false;hud();note('图形设备中断，尝试恢复中')});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());

 window.__CHANGAN_API={
   cycleMood,openJournal,openSkyDraw,enterIronMode,triggerIronStrike,enterTouhuMode,enterStallMode,exitMiniMode,
   toggleGlide,toggleAutoCruise,toggleHandLantern,cycleHandLanternStyle,interact,
   triggerGrandFestival,togglePlayDrawer,showSubtitle,fishParade,stallShop,openBagDialog,openStallShop,
   buyStallUpgrade:(k)=>stallGame.buyUpgrade(k),
   pickStallStation:(k)=>stallGame.pickStation(k),
   launchFireworksShow:()=>fx.celebrate(t,camera,true),
   launchFormationText:(txt)=>{
     const n=skyLanterns.launchFormation(skyLanterns.pointsFromText(txt),-48,26.5,42,20);
     player.x=0;player.z=24.5;player.yaw=0;player.pitch=0.32;
     return n;
   },
   serveStall:(k)=>stallGame.serve(k),
   throwTouhu:(p=0.58)=>touhu.throwArrow(camera,p),
   teleportTo,openHeroTalk,getHeroes:()=>world.getHeroes?.()||[],setMode,
   player,draw,camera
 };
 if(testing){
   $('loading')?.remove();
   window.capture={
     duration,renderer,world,player,allowed,slide,audio,skyLanterns,lighting,ironFlower,touhu,glide,stallGame,
     camera:fn=>{simCamera=fn},time:()=>t,
     startTime(s){t=s;filmClock=s;compose(0)},
     state:()=>({movie,miniMode,gliding:glide.isGliding(),coins,hot,hotHero:hotHero?.spec?.id||null,paused,clean,done:done.size,met:metHeroes.size,level,now:t}),
     play:()=>{prev=performance.now();requestAnimationFrame(tick)},
     frame(s){t=s+1.61;filmClock=s;compose(0)},
     walk(x,z,yaw=0,pitch=.1){setMode(false);Object.assign(player,{x,z,yaw,pitch});compose(0)}
   };
   window.shot=(x=0,y=7,z=41,tx=0,ty=1.7,tz=-14,fov=38,seconds=2)=>{
     camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.fov=fov;camera.updateProjectionMatrix();
     t=seconds;focus=y>3?32:0;iris=y>3?.63:0;fade=1;draw(0.016);
     return {...renderer.info.render}
   }
 }else{
   prev=performance.now();requestAnimationFrame(tick)
 }
 window.ready=true;
}
init().catch(e=>{console.error(e.stack||e);$('loading').lastElementChild.textContent='请用开启硬件加速的 Chrome 或 Edge 打开　'+e.message})

import tracks from 'changan:audio';

// All clips are decoded once, after the first user gesture. The scene keeps its
// own clock. Web Audio runs the individual sources, including their envelopes.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const rand=(a,b)=>a+Math.random()*(b-a);
const toward=(param,value,now,t=.055)=>param.setTargetAtTime(value,now,t);
const height=a=>a.role==='child'?1.03:1.53;
const speakerNames={
  vendor0:'汤饼摊主',vendor1:'果子摊主',vendor2:'茶寮掌柜',
  vendor3:'花灯娘子',vendor4:'锦绣坊主',
  friendA:'街上行人',friendB:'街上行人',kidA:'逐灯孩童',kidB:'逐灯孩童'
};
export function makeStreetSound(ctx,bus,verb,music,onSpeech){
  const L=ctx.listener,library=new Map(),playing=new Set(),lastLine=new Map(),cool=new Map();
  const foot=new WeakMap(),events=[];
  const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g};
  const streets=gain(1,bus),wet=gain(.098,verb);
  const bed=gain(0,streets);
  let start=0,previous=-1,beat=0,plate=0,grove=0,cheer=0,whisper=0,gate=0,steps=0;
  let busy=0,childUntil=0,lastChild=-100,stage=0,invite,reply,playerLast;
  let actors=[],walk=false,pass=0,lastD=100,finished=false,now=0;
  const ear={x:0,y:0,z:0};
  const dist=a=>Math.hypot(a.x-ear.x,(a.y||0)+height(a)-ear.y,a.z-ear.z);

  function log(kind,clip,actor){
    events.push({kind,t:+now.toFixed(2),file:clip?.file,x:actor&&+actor.x.toFixed(2),z:actor&&+actor.z.toFixed(2),
      range:actor&&+dist(actor).toFixed(2)});
    if(events.length>130)events.shift()
  }
  function choose(kind,index){
    const group=library.get(kind);
    if(!group?.length)return;
    const i=index!==undefined?index%group.length:((lastLine.get(kind)??Math.floor(Math.random()*group.length))+1+Math.floor(Math.random()*Math.max(1,group.length-1)))%group.length;
    lastLine.set(kind,i);return group[i]
  }
  const ready=Promise.all(tracks.map(async item=>{
    const bytes=Uint8Array.from(atob(item.encoded),c=>c.charCodeAt(0));
    const buffer=await ctx.decodeAudioData(bytes.buffer);
    const data=buffer.getChannelData(0),step=Math.round(buffer.sampleRate*.042);
    const rms=[];
    for(let j=0;j<data.length;j+=step){
      let energy=0;for(let i=j;i<Math.min(j+step,data.length);i+=4)energy+=data[i]*data[i];
      rms.push(clamp(Math.sqrt(energy*4/step)*8.7))
    }
    return {...item,buffer,rms}
  })).then(items=>{
    for(const clip of items){if(!library.has(clip.kind))library.set(clip.kind,[]);library.get(clip.kind).push(clip)}
    const src=ctx.createBufferSource();src.buffer=choose('bed').buffer;src.loop=true;
    src.connect(bed);src.start(ctx.currentTime,rand(0,18));finished=true;
  }).catch(err=>console.error('Street audio',err));
  function position(n,a,y,time){
    toward(n.positionX,a.x,time,.025);toward(n.positionY,(a.y||0)+y,time,.025);toward(n.positionZ,a.z,time,.025)
  }
  function emit(kind,a,volume,{range=14,ref=2.6,y=height(a),rate=1,delay=0,voice=false,index,until=0}={}){
    if(!finished||playing.size>=28||dist(a)>range+1)return;
    const clip=choose(kind,index);if(!clip)return;
    const src=ctx.createBufferSource(),pan=ctx.createPanner(),filt=ctx.createBiquadFilter();
    const t=ctx.currentTime,at=t+delay;
    src.buffer=clip.buffer;src.playbackRate.value=rate;
    pan.panningModel='equalpower';pan.distanceModel='inverse';
    pan.rolloffFactor=voice?1.02:.93;pan.refDistance=ref;pan.maxDistance=range;
    pan.positionX.value=a.x;pan.positionY.value=(a.y||0)+y;pan.positionZ.value=a.z;
    filt.type='lowpass';filt.Q.value=.707;filt.frequency.value=8400;
    const amp=gain(0,pan);pan.connect(streets);pan.connect(wet);src.connect(filt);filt.connect(amp);
    const duration=clip.buffer.duration/rate;
    const s={a,src,pan,filt,amp,y,volume,range,at,clip,rate,voice};
    playing.add(s);
    src.onended=()=>{playing.delete(s);src.disconnect();filt.disconnect();amp.disconnect();pan.disconnect();if(voice)a.talk=0};
    spatial(s,t,true);src.start(at);
    if(voice){
      a.speakingUntil=now+delay+duration;
      busy=Math.max(busy,a.speakingUntil+rand(.47,1.17));
      if(clip.line&&dist(a)<range*.95){
        onSpeech?.({speaker:speakerNames[kind]||'长安游人',line:clip.line,kind,duration:duration+delay});
      }
    }
    if(!kind.startsWith('step'))log(kind,clip,a);
    return duration
  }
  function spatial(s,t,first=false){
    const {a,pan,amp,filt,volume,range,y,at,clip,rate,voice}=s;
    const d=dist(a);
    const w=clamp((range-d)/(.37*range));
    const blocked=(ear.x>7.3)!==(a.x>7.3)&&Math.abs(a.z-ear.z)>6;
    const value=volume*w*(blocked?.32:1);
    if(first)amp.gain.value=value;
    else{toward(amp.gain,value,t);position(pan,a,y,t)}
    toward(filt.frequency,blocked?1200:clamp(11600-870*d,1600,12000),t,.12);
    if(voice){
      const i=Math.floor((t-at)*rate/.042);
      a.talk+=((clip.rms[i]||0)-a.talk)*.57;
    }
  }
  function lines(){
    const pack=actors.filter(a=>a.role==='child').sort((a,b)=>a.chaseIndex-b.chaseIndex);
    if(pack.length>=2){
      const d=Math.min(...pack.map(dist));
      if(d<13&&now-lastChild>15&&d<lastD&&pack[0].speed>1.6&&dist(pack[0])<14){
        stage=1;lastChild=now;childUntil=now+6.3;pass++;
      }
      lastD=d;
      if(stage&&now<childUntil){
        reply=null;
        const elapsed=now-lastChild;
        if(stage===1&&(d<10||elapsed>1)&&busy-now<.35){
          emit('kidA',pack[0],.92,{voice:true,range:17,ref:5.3});stage=2;
        }else if(stage===2&&elapsed>1.13&&busy-now<.58){
          emit('kidB',pack[1],.88,{voice:true,range:16,ref:4});stage=3;
        }else if(stage===3&&elapsed>2.05&&busy-now<.64){
          emit(['laugh','laughB','chuckle'][pass%3],pack[2]||pack[1],.46,{voice:true,range:16,ref:3.4,rate:rand(.95,1.055)});stage=0;
        }
        return
      }else stage=0;
    }
    if(now<busy||now<childUntil)return;
    if(now<start+4&&pack.some(a=>a.speed>2.4&&dist(a)<26&&a.z<ear.z&&Math.cos(a.yaw)>.3&&Math.abs(a.x-ear.x)<5))return;
    if(reply){
      if(now<reply.at)return;
      const {actor,index}=reply;reply=null;
      if(dist(actor)<9){emit('friendB',actor,.79,{voice:true,range:10,ref:2.7,index});return}
    }
    const near=actors.filter(a=>a.role==='vendor'||(a.role==='friend'&&a.partner===0))
      .map(a=>({a,d:dist(a)})).sort((a,b)=>a.d-b.d);
    for(const {a,d} of near){
      if((cool.get(a)||0)>now)continue;
      const friend=a.role==='friend',kind=friend?'friendA':'vendor'+a.kind;
      if(d>(friend?4.85:7.25)||now<(cool.get(kind)||0))continue;
      const index=friend?((lastLine.get(kind)??-1)+1)%(library.get(kind)?.length||1):undefined;
      const dur=emit(kind,a,friend?.86:1.03,{voice:true,ref:friend?2.8:3.9,range:friend?10:16,index});
      if(!dur)continue;
      cool.set(kind,now+(friend?15:10));cool.set(a,now+rand(18,29));
      if(friend){
        const actor=actors.find(b=>b!==a&&b.role==='friend'&&b.pairId===a.pairId);
        if(actor){reply={actor,index,at:now+dur+.35};busy=reply.at}
      }else busy+=rand(1.1,2.1);
      return
    }
    if(now>=whisper){
      whisper=now+rand(11,19);
      const far=near.find(({a,d})=>a.role==='vendor'&&d>7.3&&d<15);
      if(far){emit('vendor'+far.a.kind,far.a,.46,{voice:true,ref:2.5,range:18});cool.set(far.a,now+12)}
    }
  }
  function ambience(){
    const gatePos={x:2,z:-52};
    if(now>gate&&dist(gatePos)<37){
      gate=now+rand(18,26);
      emit('bell',gatePos,.39,{y:8,range:47,ref:11})
    }
    if(now>beat){
      beat=now+rand(11,17);
      for(const d of [0,.47,1.19])emit('drum',{x:-2.5,z:-51},d===.47?.34:.53,{delay:d,range:65,ref:14,y:6,rate:rand(.85,1.03)});
    }
    if(now>grove){
      grove=now+rand(12,17);
      const a=actors.find(a=>a.role==='vendor'&&a.kind===0&&dist(a)<8);
      if(a)emit('pot',a,.15,{ref:2.4,y:1.2,range:8});
      const side=Math.random()<.5?1:-1;
      emit('talk',{x:side*5.8,z:Math.round(ear.z/12)*12},.17,{range:18,ref:4.1,rate:rand(.92,1.04)})
    }
    if(now>plate){
      plate=now+rand(2.45,5.6);
      const a=actors.filter(a=>a.role==='vendor'&&[0,1,2].includes(a.kind)&&dist(a)<9).sort((a,b)=>dist(a)-dist(b))[0];
      if(a)emit(Math.random()<.5?'clink':'china',a,.145,{range:11,ref:3,y:1.03,rate:rand(.82,1.14)})
    }
  }
  function footsteps(){
    if(walk&&playerLast){
      const d=Math.hypot(playerLast.x-ear.x,playerLast.z-ear.z);
      if(d<.5)steps+=d;
      if(steps>.755){steps-=.755;emit('step'+Math.floor(Math.random()*6),{...ear,y:0},.127,{y:.06,rate:rand(.82,1)})}
    }
    playerLast=walk?{x:ear.x,z:ear.z}:null;
    let max=4;
    for(const a of actors){
      if(a.speed<.24||dist(a)>6.7)continue;
      const child=a.role==='child';
      const count=Math.floor(a.phase/Math.PI+a.travel/((child?1.08:.54)*(a.size||1)));
      const old=foot.get(a);foot.set(a,count);
      if(old===undefined||old===count||(!child&&--max<0))continue;
      emit('step'+Math.floor(Math.random()*6),{x:a.x,z:a.z},child?.267:.083,{ref:1.45,range:6.95,y:.045,rate:rand(.86,1.13)*(child?1.36:1)});
    }
  }
  function update(t,camera,life,walking){
    if(!finished)return;
    now=t;actors=life.actors;walk=walking;
    const c=ctx.currentTime;
    if(previous<0||t<previous||t-previous>1){
      start=t;whisper=t+9;busy=t+.35;lastD=100;grove=t+.37;plate=t+1.12;beat=t+rand(3.7,7);
    }
    previous=t;
    const p=camera.position,m=camera.matrixWorld.elements;
    ear.x=p.x;ear.y=p.y;ear.z=p.z;
    for(const [axis,i] of [['X',0],['Y',1],['Z',2]]){
      toward(L['position'+axis],p[axis.toLowerCase()],c,.022);
      toward(L['forward'+axis],-m[8+i],c,.022);
      toward(L['up'+axis],m[4+i],c,.022)
    }
    for(const s of playing)spatial(s,c);
    const speaking=now<busy||now<childUntil;
    toward(music.gain,walk?(speaking?.22:.41):.76,c,speaking?.11:.56);
    toward(bed.gain,(walk?.26:.16)*(Math.abs(ear.x)>7.2||ear.z< -46?.42:1)*(.83+.17*Math.sin(t*.67)),c,.33);
    if(t-start>.24){lines();ambience();footsteps()}
  }
  function burst(x,y,z,power){
    if(!finished||now<cheer||power<.65||now<childUntil)return;
    cheer=now+rand(14,23);
    emit('cheer',{x:ear.x+(x>0?4:-4),z:ear.z-4},.104,{delay:.48,range:18,ref:4,rate:rand(.87,1)})
  }
  function cheerAt(x,z){
    if(!finished)return;
    emit('cheer',{x,z,y:1.4},.19,{delay:.12,range:22,ref:4.5,rate:rand(.92,1.06)});
  }
  return {update,burst,cheerAt,ready,events,active:playing}
}

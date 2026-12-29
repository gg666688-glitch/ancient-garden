import {makeStreetSound} from './streetSound.js';
// 灯影 · an original sixteen-bar pentatonic tune, in eighth-note steps.
// Each entry gives a bass note, zither gestures and distant flute responses.
const tune = [
  [0, [[0,5],[2,8],[3,9],[5,8],[6,6]]],
  [3, [[1,5],[2,6],[4,8],[7,5]]],
  [4, [[0,7],[3,5],[4,4],[6,3]], [[1,10,2],[3,9,1],[4,8,3.6]]],
  [0, [[1,3],[3,5],[6,8]], [[0,6,1],[1,8,5]]],
  [0, [[0,8],[1,9],[2,10],[4,9],[5,8],[6,6]]],
  [4, [[0,7],[2,6],[4,5],[6,4],[7,3]]],
  [3, [[1,5],[3,8],[4,6]], [[0,8,2.7],[3,10,1],[4,11,3]]],
  [0, [[0,3],[1,5],[6,5]], [[0,10,5.6]]],
  [4, [[0,4],[1,7],[3,9],[5,7],[6,6]], [[1,12,2.7],[4,11,1.5],[6,10,1.5]]],
  [2, [[1,4],[2,7],[4,9],[5,10],[7,9]], [[0,9,4.2]]],
  [1, [[0,6],[2,8],[4,6],[5,5],[6,4]], [[0,11,1.7],[2,10,1.7],[4,8,3]]],
  [3, [[0,3],[2,6],[3,5],[6,3]], [[0,6,5.5]]],
  [4, [[0,4],[2,5],[4,7],[5,8],[6,9]]],
  [3, [[0,8],[2,6],[4,5],[6,3]], [[0,11,1.5],[2,10,1],[3,9,1],[4,8,3.6]]],
  [1, [[1,3],[2,6],[4,8],[6,6],[7,5]], [[0,6,2.9],[3,8,1],[4,9,3]]],
  [0, [[0,3],[1,5],[2,8]], [[0,10,5.4]]]
];

const hz = n=>146.8324*2**(Math.floor(n/5)+[0,2,4,7,9][n%5]/12);
const random=()=>2*Math.random()-1;

export function createAudio(onLight,onSpeech) {
  let field, output, music, ctx, master, room, bus, clock, hold, active=false;
  let next, step=0, lastBurst=-1, noise, boom, wind;
  const strings=new Map(), dt=.387;

  function sample(seconds,fill) {
    const buf=ctx.createBuffer(1,Math.ceil(24000*seconds),24000);
    fill(buf.getChannelData(0));
    return buf;
  }
  function gain(target,value) {
    const node=ctx.createGain();
    node.gain.value=value;
    node.connect(target);
    return node;
  }
  function pan(target,position) {
    const node=ctx.createStereoPanner();
    node.pan.value=position;
    node.connect(target);
    return node;
  }
  function play(data,t,vol,pos,rate=1,target=room,loop=false) {
    const src=ctx.createBufferSource();
    src.buffer=data;
    src.playbackRate.value=rate;
    src.loop=loop;
    src.connect(gain(pan(target,pos),vol));
    src.start(t);
    return src;
  }

  // Dispersive string modes. High partials lose energy first, with a small
  // second bridge resonance beating under the sustained fundamental.
  function string(n) {
    if(strings.has(n)) return strings.get(n);
    const f=hz(n), decay=3.15*(260/f)**.29;
    const buf=sample(decay,out=>{
      const harmonics=[.46,.32,.191,.109,.053,-.048,-.074,-.081,-.068,-.044,-.021,.018,.028,.024,.018];
      for(let j=-1;j<harmonics.length;j++) {
        const m=j<0?1:j+1;
        if(f*m>11400)break;
        const w=2*Math.PI*f*m*(1+.00014*m*m+(j<0?.0036:0))/24000;
        const loss=Math.exp(-(5+m*.72+m*m*.202)/out.length);
        const c=2*Math.cos(w)*loss, d=loss*loss;
        let a=0,b=Math.sin(w)*(j<0?.172:harmonics[j]);
        for(let i=0;i<out.length;i++) {
          out[i]+=b;
          const p=c*b-d*a; a=b; b=p;
        }
      }
      let bridge=0;
      for(let i=0;i<out.length;i++) {
        if(i<1000) {
          bridge+=.44*(random()-bridge);
          out[i]+=.21*bridge*(1-i/1000)**4;
        }
        out[i]*=Math.min(i/46,1,(out.length-i)/420);
      }
    });
    strings.set(n,buf);
    return buf;
  }
  function pluck(t,n,volume,bend=false,position=-.23) {
    const node=play(string(n),t,volume,position+random()*.12);
    const r=node.playbackRate;
    r.setValueAtTime(1.007,t);
    r.exponentialRampToValueAtTime(1,t+.052);
    if(bend) {
      r.linearRampToValueAtTime(1.038,t+.24);
      r.linearRampToValueAtTime(1,t+.57);
    }
  }
  function flute(t,n,length) {
    const dst=pan(room,.34);
    const env=gain(dst,0), a=env.gain, end=t+length;
    a.setValueAtTime(0,t);
    a.linearRampToValueAtTime(.086,t+Math.min(.153,length*.28));
    a.linearRampToValueAtTime(.065,t+length*.73);
    a.linearRampToValueAtTime(0,end);
    const pipe=ctx.createOscillator(), vibrato=ctx.createOscillator();
    pipe.setPeriodicWave(wind);
    pipe.frequency.value=hz(n);
    pipe.detune.setValueAtTime(-50,t);
    pipe.detune.linearRampToValueAtTime(2,t+.11);
    pipe.detune.linearRampToValueAtTime(-14,end);
    vibrato.frequency.value=4.87+.25*random();
    const depth=gain(pipe.detune,0);
    depth.gain.setValueAtTime(0,t);
    depth.gain.linearRampToValueAtTime(9,t+length*.63);
    vibrato.connect(depth); pipe.connect(env);
    const air=ctx.createBiquadFilter();
    air.type='bandpass';air.frequency.value=hz(n)*2.35;air.Q.value=1.2;
    air.connect(gain(env,.145));
    const breath=play(noise,t,1,0,.92+random()*.059,air,true);
    for(const osc of [pipe,vibrato]){osc.start(t);osc.stop(end);}
    breath.stop(end);
  }
  function schedule(until) {
    if(!active)return;
    if(next<ctx.currentTime)next=ctx.currentTime+.048;
    while(next<(until??ctx.currentTime+.47)) {
      const now=next, beat=step%8;
      const [bass,melody,lead]=tune[Math.floor(step/8)%tune.length];
      if(beat===0)pluck(now,bass,.235,false,-.1);
      if(beat===4)pluck(now,bass+3,.074,false,.12);
      for(const [k,n] of melody) if(k===beat) {
        const accented=k===0||k===4;
        const ornament=step%24===2 || (step>126 && Math.random()<.092);
        if(ornament)pluck(now,n-1,.073);
        pluck(now+(ornament?.086:.026)+random()*.011,n,(accented?.187:.156)+random()*.016,k===4&&n>6);
      }
      for(const [k,n,l] of lead||[]) if(k===beat)flute(now+.04,n,l*dt);
      step++; next+=dt;
    }
  }

  function setup(offline) {
    const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!AC)return false;
    ctx=offline||new AC();
    const limiter=output=ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;limiter.knee.value=7;limiter.ratio.value=5;
    limiter.attack.value=.004;limiter.release.value=.23;limiter.connect(ctx.destination);
    master=gain(limiter,0); bus=gain(master,1); music=gain(bus,offline?1:.45); room=gain(music,1);
    const ir=ctx.createBuffer(2,Math.floor(1.86*ctx.sampleRate),ctx.sampleRate);
    for(let c=0;c<2;c++){
      const data=ir.getChannelData(c);
      let lp=0;
      for(let i=0;i<data.length;i++){
        lp+=.31*(random()-lp);
        data[i]=lp*Math.min(1,i/1280)*(1-i/data.length)**3.8;
      }
    }
    const reverb=ctx.createConvolver();
    reverb.buffer=ir;
    room.connect(reverb);reverb.connect(gain(bus,.49));
    wind=ctx.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.23,.094,.036,.012]));
    noise=sample(1.4,out=>{for(let i=0;i<out.length;i++)out[i]=random()});
    boom=sample(2.24,out=>{
      let low=0,mid=0;
      for(let i=0;i<out.length;i++){
        const t=i/24000;
        mid+=.26*(random()-mid);low+=.039*(mid-low);
        out[i]=Math.min(1,t*430)*(
          2.4*low*Math.exp(-3.3*t)+.84*mid*Math.exp(-16*t)+
          .63*Math.sin(2*Math.PI*(47*t-2.4*Math.exp(-18*t)))*Math.exp(-6.1*t));
      }
      for(let j=0;j<72;j++){
        const at=Math.floor(4400+Math.random()*24500);
        const amount=.11*(1-at/32000)*Math.random();
        for(let i=0;i<1400;i++)out[i+at]+=random()*amount*(1-i/1400)**6;
      }
    });
    if(!offline)field=makeStreetSound(ctx,bus,room,music,onSpeech);
    next=ctx.currentTime+.079;
    return true;
  }

  function toggle() {
    if(!ctx && !setup())return false;
    active=!active;
    clearTimeout(hold);clearInterval(clock);
    const t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(active?.79:0,t,active?.17:.04);
    if(active) {
      ctx.resume().catch(()=>{});
      schedule();clock=setInterval(schedule,106);
    } else {
      hold=setTimeout(()=>{if(!active)ctx.suspend().catch(()=>{});},295);
    }
    return active;
  }
  function burst(power=1,when,x,y,z,sim) {
    if(sim!==undefined) onLight?.(sim,x,z);
    if(active&&x!==undefined)field?.burst(x,y,z,power);
    if(!active||(when??ctx.currentTime)-lastBurst<.125)return;
    const t=lastBurst=when??ctx.currentTime, strength=Math.max(0,Math.min(1.35,power));
    const p=.58*random(), r=.92+.185*random();
    play(boom,t,.205*strength,p,r,bus);
    play(boom,t+.212+Math.random()*.12,.068*strength,-p,r*.72,bus);
  }
  function duck(dim=false) {
    if(!ctx||!active)return;
    const t=ctx.currentTime;
    music.gain.cancelScheduledValues(t);
    // Keep warm pentatonic music clearly audible while reading riddles/dialogues!
    music.gain.setTargetAtTime(dim?0.42:0.54,t,0.16);
  }
  function chime(win=false) {
    if(!active)return;
    const t=ctx.currentTime;
    const notes=win?[5,8,9,10,13,15]:[8,10,13];
    notes.forEach((n,i)=>pluck(t+i*.112,n,.205-i*.011,false,(i-2)*.13));
  }
  // Rich tactile Tang-dynasty gameplay & firework SFX (plays cleanly even while dialogs are open!)
  function sfx(kind, power=1) {
    if(!active||!ctx)return;
    const t=ctx.currentTime, p=Math.max(0.45,Math.min(1.6,power));
    if(kind==='ironCrack'||kind==='ironSlash') {
      const crack=sample(1.4,out=>{
        let lp=0;
        for(let i=0;i<out.length;i++){
          const s=i/24000;
          const slap=Math.exp(-s*92)*Math.sin(2*Math.PI*230*s)*1.25 + Math.exp(-s*38)*random()*0.95;
          lp+=0.34*(random()-lp);
          const sizzle=lp*Math.exp(-s*2.4)*0.58;
          out[i]=slap+sizzle;
        }
        for(let j=0;j<110;j++){
          const at=Math.floor(1100+Math.random()*27000);
          const amp=(0.24+Math.random()*0.30)*Math.exp(-at/22000);
          for(let k=0;k<380&&at+k<out.length;k++)out[at+k]+=random()*amp*(1-k/380)**4;
        }
      });
      play(crack,t,0.36*p,random()*0.2,0.95+random()*0.1,bus);
      play(boom,t+0.025,0.20*p,0,1.12,bus);
    } else if(kind==='ironMiss') {
      const osc=ctx.createOscillator(), env=gain(bus,0);
      osc.type='triangle';osc.frequency.setValueAtTime(160,t);osc.frequency.exponentialRampToValueAtTime(82,t+0.16);
      env.gain.setValueAtTime(0.16,t);env.gain.exponentialRampToValueAtTime(0.001,t+0.18);
      osc.connect(env);osc.start(t);osc.stop(t+0.2);
    } else if(kind==='whistle') {
      // Rising firework shell whistle
      const osc=ctx.createOscillator(), env=gain(room,0);
      osc.type='sine';
      osc.frequency.setValueAtTime(720+random()*120,t);
      osc.frequency.exponentialRampToValueAtTime(2150+random()*240,t+0.55);
      env.gain.setValueAtTime(0.001,t);
      env.gain.linearRampToValueAtTime(0.042*p,t+0.18);
      env.gain.exponentialRampToValueAtTime(0.0008,t+0.62);
      osc.connect(env);osc.start(t);osc.stop(t+0.64);
    } else if(kind==='crackle') {
      // Secondary twinkling brocade star crackles (噼啪裂星)
      const crk=sample(0.95,out=>{
        for(let j=0;j<75;j++){
          const at=Math.floor(Math.random()*20000);
          const amp=0.22+Math.random()*0.32;
          for(let k=0;k<180&&at+k<out.length;k++)out[at+k]+=random()*amp*(1-k/180)**5;
        }
      });
      play(crk,t,0.22*p,random()*0.6,1.05+random()*0.15,room);
    } else if(kind==='windBoost') {
      // Exhilarating Cloud-Ring wind surge + ascending pentatonic harmonic!
      const filt=ctx.createBiquadFilter();
      filt.type='bandpass';filt.Q.value=1.6;
      filt.frequency.setValueAtTime(340,t);
      filt.frequency.exponentialRampToValueAtTime(1850,t+0.24);
      filt.frequency.exponentialRampToValueAtTime(520,t+0.72);
      const env=gain(bus,0);
      env.gain.setValueAtTime(0.001,t);
      env.gain.linearRampToValueAtTime(0.24*p,t+0.12);
      env.gain.exponentialRampToValueAtTime(0.001,t+0.78);
      filt.connect(env);
      const src=play(noise,t,1,0,1.0,filt);
      src.stop(t+0.8);
      const base=Math.min(12,Math.floor(power*2)+5);
      [base,base+2,base+4,base+5].forEach((n,i)=>pluck(t+i*0.055,n,0.17,false,(i-1.5)*0.15));
    } else if(kind==='teaPour') {
      // Hot water pouring into celadon tea cup
      const filt=ctx.createBiquadFilter();
      filt.type='bandpass';filt.Q.value=4.2;
      filt.frequency.setValueAtTime(920,t);
      filt.frequency.linearRampToValueAtTime(1680,t+0.42);
      const env=gain(room,0);
      env.gain.setValueAtTime(0.001,t);
      env.gain.linearRampToValueAtTime(0.16,t+0.08);
      env.gain.exponentialRampToValueAtTime(0.001,t+0.46);
      filt.connect(env);
      const src=play(noise,t,1,-0.15,1.2,filt);
      src.stop(t+0.48);
    } else if(kind==='yuanxiaoScoop') {
      // Ceramic bowl clink + warm broth splash
      [1340,2120].forEach((f,i)=>{
        const osc=ctx.createOscillator(), env=gain(room,0);
        osc.type='sine';osc.frequency.setValueAtTime(f,t+i*0.04);
        env.gain.setValueAtTime(0.12,t+i*0.04);env.gain.exponentialRampToValueAtTime(0.001,t+0.24);
        osc.connect(env);osc.start(t+i*0.04);osc.stop(t+0.26);
      });
    } else if(kind==='lanternLight') {
      // Flint spark + warm paper lantern ignition fwoosh
      const filt=ctx.createBiquadFilter();
      filt.type='lowpass';filt.frequency.setValueAtTime(1800,t);filt.frequency.exponentialRampToValueAtTime(420,t+0.32);
      const env=gain(room,0);
      env.gain.setValueAtTime(0.001,t);env.gain.linearRampToValueAtTime(0.18,t+0.05);env.gain.exponentialRampToValueAtTime(0.001,t+0.35);
      filt.connect(env);
      const src=play(noise,t,1,0.18,0.85,filt);src.stop(t+0.36);
      pluck(t+0.05,11,0.16,false,0.15);
    } else if(kind==='paperOpen') {
      // Xuan paper scroll unfold
      const filt=ctx.createBiquadFilter();filt.type='highpass';filt.frequency.value=2200;
      const env=gain(bus,0);
      env.gain.setValueAtTime(0.001,t);env.gain.linearRampToValueAtTime(0.09,t+0.03);env.gain.exponentialRampToValueAtTime(0.001,t+0.18);
      filt.connect(env);
      const src=play(noise,t,1,0,1.4,filt);src.stop(t+0.2);
    } else if(kind==='wrong') {
      // Soft wooden temple block knock
      const osc=ctx.createOscillator(), env=gain(room,0);
      osc.type='triangle';osc.frequency.setValueAtTime(320,t);osc.frequency.exponentialRampToValueAtTime(190,t+0.14);
      env.gain.setValueAtTime(0.18,t);env.gain.exponentialRampToValueAtTime(0.001,t+0.18);
      osc.connect(env);osc.start(t);osc.stop(t+0.2);
    } else if(kind==='touhuThrow') {
      const filt=ctx.createBiquadFilter();
      filt.type='bandpass';filt.Q.value=2.4;
      filt.frequency.setValueAtTime(520,t);
      filt.frequency.exponentialRampToValueAtTime(1450,t+0.12);
      filt.frequency.exponentialRampToValueAtTime(380,t+0.26);
      const env=gain(bus,0);
      env.gain.setValueAtTime(0.001,t);
      env.gain.linearRampToValueAtTime(0.18*p,t+0.06);
      env.gain.exponentialRampToValueAtTime(0.001,t+0.28);
      filt.connect(env);
      const src=play(noise,t,1,0,1.1,filt);
      src.stop(t+0.3);
    } else if(kind==='touhuHit'||kind==='touhuEar') {
      const freqs=kind==='touhuEar'?[523.25,784.0,1174.66,1568.0]:[392.0,618.0,932.0];
      freqs.forEach((f,i)=>{
        const osc=ctx.createOscillator();
        const env=gain(room,0);
        osc.type='sine';osc.frequency.setValueAtTime(f,t);
        env.gain.setValueAtTime(0.18/(i+1),t);
        env.gain.exponentialRampToValueAtTime(0.0008,t+(kind==='touhuEar'?1.6:1.05));
        osc.connect(env);osc.start(t);osc.stop(t+1.7);
      });
      if(kind==='touhuEar')chime(true);
      else pluck(t+0.04,10,0.22,false,0.1);
    } else if(kind==='spiritCollect') {
      [7,9,10,12,14,17].forEach((n,i)=>pluck(t+i*0.055,n,0.16,false,(i-2.5)*0.12));
      flute(t+0.12,14,0.85);
    } else if(kind==='coin') {
      [2180,3290].forEach((f,i)=>{
        const osc=ctx.createOscillator();
        const env=gain(bus,0);
        osc.type='triangle';osc.frequency.setValueAtTime(f+random()*40,t+i*0.032);
        env.gain.setValueAtTime(0.09,t+i*0.032);
        env.gain.exponentialRampToValueAtTime(0.0008,t+0.28+i*0.04);
        osc.connect(env);osc.start(t+i*0.032);osc.stop(t+0.34);
      });
    } else if(kind==='serve') {
      [1180,1760].forEach((f,i)=>{
        const osc=ctx.createOscillator();
        const env=gain(room,0);
        osc.type='sine';osc.frequency.setValueAtTime(f,t+i*0.045);
        env.gain.setValueAtTime(0.11,t+i*0.045);
        env.gain.exponentialRampToValueAtTime(0.001,t+0.22+i*0.05);
        osc.connect(env);osc.start(t+i*0.045);osc.stop(t+0.3);
      });
      pluck(t+0.06,8,0.15,false,-0.15);
    } else if(kind==='lanternWave') {
      [5,7,9,10,12,14,15].forEach((n,i)=>pluck(t+i*0.09,n,0.17,i===6,(i-3)*0.1));
    } else if(kind==='eat'||kind==='sip') {
      const filt=ctx.createBiquadFilter();
      filt.type='bandpass';filt.Q.value=kind==='eat'?2.6:1.4;
      filt.frequency.setValueAtTime(kind==='eat'?1450:680,t);
      filt.frequency.exponentialRampToValueAtTime(kind==='eat'?520:1150,t+0.16);
      const env=gain(bus,0);
      env.gain.setValueAtTime(0.001,t);
      env.gain.linearRampToValueAtTime(0.14,t+0.025);
      env.gain.exponentialRampToValueAtTime(0.001,t+0.19);
      filt.connect(env);
      const src=play(noise,t,1,0,kind==='eat'?1.35:0.85,filt);src.stop(t+0.21);
      pluck(t+0.04,kind==='eat'?10:12,0.14,false,0.08);
    } else if(kind==='grandDrum') {
      [0,0.28,0.56,0.92].forEach((d,i)=>{
        const osc=ctx.createOscillator(), env=gain(bus,0);
        osc.type='sine';osc.frequency.setValueAtTime(i===3?115:86,t+d);
        osc.frequency.exponentialRampToValueAtTime(42,t+d+0.34);
        env.gain.setValueAtTime(0.001,t+d);
        env.gain.linearRampToValueAtTime(i===3?0.34:0.24,t+d+0.015);
        env.gain.exponentialRampToValueAtTime(0.001,t+d+0.38);
        osc.connect(env);osc.start(t+d);osc.stop(t+d+0.42);
      });
      [5,8,10,13,15].forEach((n,i)=>pluck(t+0.35+i*0.09,n,0.19,i===4,(i-2)*0.14));
    }
  }
  function crowdCheer(x,z) {
    if(active)field?.cheerAt(x,z);
  }
  async function score(seconds,accents) {
    const offline=new OfflineAudioContext(2,48000*seconds,48000);
    setup(offline);active=true;
    master.gain.setTargetAtTime(.86,0,.19);
    master.gain.setTargetAtTime(0,seconds-1.64,.43);
    schedule(seconds);
    for(const t of accents)burst(.72,t);
    return offline.startRendering()
  }
  return {toggle,burst,chime,sfx,duck,crowdCheer,score,
    update(t,camera,life,walking){if(active)field?.update(t,camera,life,walking)},
    get data(){return field},
    get enabled(){return active},
    stream(){
      const sink=ctx.createMediaStreamDestination();
      output.connect(sink);
      return sink.stream
    },
    pause(v){
      if(active){if(v)ctx.suspend();else ctx.resume().catch(()=>{})}
    }
  };
}

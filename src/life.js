import {CatmullRomCurve3, Vector3} from 'three';

const {abs, atan2, cos, exp, hypot, max, min, PI, sin, sqrt} = Math;
const tau = 2 * PI, floor = 0, playerRadius = .27;
const clamp = (x,lo,hi) => max(lo,min(x,hi));
const angle = x => atan2(sin(x),cos(x));
function smooth(x) {
  x = clamp(x,0,1);
  return x*x*(3-2*x);
}

// Sample by arc length, once. Paths are continuous at both ends of the city.
function loop(points) {
  const curve = new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true);
  curve.arcLengthDivisions = 1600;
  const length = curve.getLength(), n = Math.ceil(length*6);
  const samples = curve.getSpacedPoints(n);
  return {length, sample(m,s) {
    const p = (s/length % 1 + 1) % 1 * n;
    const k = min(n-1,Math.floor(p)), t = p-k, a = samples[k], b = samples[k+1];
    const dx = b.x-a.x, dz = b.z-a.z, scale = 1/hypot(dx,dz);
    m.x = a.x+t*dx; m.z = a.z+t*dz;
    m.fx = dx*scale; m.fz = dz*scale;
  }};
}

export function createLife({routes,poses,stalls,bounds,stops}) {
  let seed=183;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const actors=[], ground=[], moving=[], children=[];
  function add(role,style,x,z,yaw,y=floor,extra) {
    // Clearance includes the hem and wide cuffs. Lantern bearers need more room.
    const radius = role==='child' ? .335 : style===1 || style===6 ? .555 : style===0 ? .475 : .445;
    const phase=random()*tau;
    const a={role,style,x,y,z,yaw,phase,radius,travel:0,speed:0,talk:0,
      look:0,action:'idle',amount:0,baseYaw:yaw,...extra};
    actors.push(a);
    if(y<.1) ground.push(a);
    return a;
  }

  // The original pose array includes the shop floor as well as balconies.
  for(const [x,y,z,yaw] of poses) if(y>.1)
    add('balcony',random()<.35?13:random()<.7?2:11,x,z,yaw,y);

  stalls.forEach(({x,z,yaw,kind},stallIndex)=>{
    const s=Math.sign(x), extra={kind,stallIndex};
    const seller=kind>=2 ? [2,13,12][stallIndex%3] : [12,14,11,5,12,8][stallIndex%6];
    add('vendor',seller,x+s*(kind===3?.29:.405),z,yaw,floor,extra);
    const busy=kind===0 || kind===2 || stallIndex===2;
    const style=[9,4,13,11,4,9,14,0,9,2,11,0][stallIndex%12];
    add('customer',style,x-s*1.68,z-(busy?.54:.12),-yaw-s*.22,floor,extra);
    if(busy) add('customer',style===4 || style===11?13:4,x-s*1.81,z+.65,-yaw+s*.34,floor,extra);
  });

  const pairs=[
    [3.98,30,4.2,31.25],[-4.6,16.5,-4.4,17.75],
    [9.2,-5.97,10.47,-5.56],[-4.02,-9.2,-4.45,-8.06],
    [4.48,-33.1,4.17,-31.83],[-3.73,-44.42,-4.02,-43.16]
  ];
  pairs.forEach(([x,z,u,v],pairId)=>{
    const yaw=atan2(u-x,v-z), turn=Math.sign(x)*.26;
    add('friend',[0,13,9,2,11,0][pairId%6],x,z,yaw-turn,floor,{pairId,partner:0});
    add('friend',[4,8,14,5,4,11][pairId%6],u,v,yaw+PI+turn,floor,{pairId,partner:1});
  });

  // The market circuit runs outside the sedan, the through traffic inside.
  // Both pass in the same direction along each side of the street.
  const market=loop([
    [-2.42,0],[-2.24,11],[-2.55,19],[-2.08,25],[-2.48,34],[-2.12,40],
    [-1.6,41.72],[0,42.4],[1.77,41.51],[2.31,39],[2.13,32],[2.47,20],
    [2.29,15.3],[3.27,11.84],[3.46,9],[3.27,6.31],[2.22,3.47],[2.58,-4],
    [2.17,-10],[2.46,-17],[2.31,-24],[2.55,-32],[2.24,-42],[1.82,-50],
    [1.7,-57],[1.26,-59],[0,-59.86],[-1.41,-59],[-1.73,-57],[-1.79,-50],
    [-2.58,-43],[-2.01,-36],[-2.55,-30],[-2.33,-23],[-2.46,-16],[-2.21,-9]
  ]);
  const inner=loop([
    [-1.1,0],[-1.23,9],[-1.15,20],[-.94,27],[-1.17,35],[-1.06,37],
    [-.73,37.83],[0,38.14],[.71,37.89],[1.05,37],[1.11,34],[.94,24],
    [1.16,15],[.08,11.6],[.01,8],[.21,6],[1.15,2],[.87,-9],
    [1.2,-20],[.98,-28],[1.15,-40],[1.1,-44],[.75,-44.82],[0,-45.15],
    [-.72,-44.83],[-1.05,-44],[-1.16,-40],[-.94,-33],[-1.25,-18],[-.99,-9]
  ]);
  const court=loop([
    [6,-9.2],[6.43,-8.55],[8,-8.18],[12,-8.35],[14,-8.46],[14.7,-9.24],
    [14.01,-10.17],[11,-10.23],[7,-10.29]
  ]);
  const chase=loop([
    [-.96,9],[-.96,19],[-.96,34],[-1.22,38.2],[-.94,39.57],[0,40.02],
    [1.06,39.45],[1.27,38],[.81,29],[1.12,17],[.03,11.9],[-.12,8],[.1,6],
    [.9,1],[.82,-10],[1.23,-24],[.96,-34],[1.22,-40],[.89,-41.35],
    [0,-41.77],[-.89,-41.41],[-1.21,-40],[-.85,-28],[-1.15,-18],[-.96,-2]
  ]);
  function pedestrian(path,s,pace,style,chaseIndex) {
    const m={path,s,pace,v:pace,drift:0,nextStop:3+random()*19,until:-1};
    path.sample(m,s);
    const child=path===chase;
    const a=add(child?'child':'walker',style,m.x,m.z,atan2(m.fx,m.fz),floor,
      child ? {chaseIndex} : {});
    a.speed=pace; a.action=child?'run':'walk'; a.amount=1;
    m.actor=a;
    moving.push(m);
    if(child) children.push(m);
  }
  [3,7,10].forEach((style,i)=>pedestrian(chase,-[0,1.65,3.35][i],3.48,style,i));
  const palette=[1,8,13,6,4,0,11,9,14,2,1,5,12,13,6,0,11,8];
  const count=routes.reduce((n,r)=>n+r.count,0);
  for(const [path,n,start] of [[market,Math.round(count*.45),1],[inner,Math.round(count*.19),4],[court,4,.6]]) {
    for(let i=0;i<n;i++) {
      const s=start+path.length/n*(i+.45*(random()-.5));
      pedestrian(path,s,(path===market?.84:1.05)+random()*.29,palette[(i+actors.length*2)%palette.length]);
    }
  }

  const interests=[...stops,...stalls.map(s=>[s.x,s.z])];
  let time=0,fire=-20,fireX=0,fireZ=-62,aim=false;
  let gatherOn=false,gatherX=0,gatherZ=0,gatherViewX=0,gatherViewZ=0;
  let cheerAt=-20,cheerX=0,cheerZ=0,cheerRadius=15;
  const spectators=new Map();
  const forward=new Vector3();
  function watch(t,x,z) {
    fire=t;
    aim=!Number.isFinite(x) || !Number.isFinite(z);
    if(!aim) { fireX=x; fireZ=z; }
  }
  function celebrateAt(t,x,z,radius=15) {
    cheerAt=t; cheerX=x; cheerZ=z; cheerRadius=radius;
  }
  function gatherAt(x,z,active,viewX=0,viewZ=0) {
    gatherOn=!!active;
    spectators.clear();
    if(!gatherOn) return;
    gatherX=x; gatherZ=z; gatherViewX=viewX; gatherViewZ=viewZ;
    const viewAng=atan2(viewX-x,viewZ-z);
    // Pick up to 7 nearest walkers to gather in a natural semi-circle leaving the player's sightline wide open!
    const cands=moving
      .filter(m=>m.path!==chase)
      .map(m=>({m,d:hypot(m.actor.x-x,m.actor.z-z)}))
      .filter(o=>o.d<24)
      .sort((a,b)=>a.d-b.d)
      .slice(0,7);
    const arcOffsets=[-1.45,-1.08,-0.78,0.78,1.08,1.45,1.88];
    cands.forEach(({m},i)=>{
      const ang=viewAng+arcOffsets[i%arcOffsets.length];
      const rad=3.15+(i%3)*0.55;
      const sx=clamp(x+sin(ang)*rad,-6.2,6.2);
      const sz=clamp(z+cos(ang)*rad,-46,42);
      spectators.set(m,{tx:sx,tz:sz,arrived:false});
    });
  }
  function canEnter(x,z) {
    for(const a of ground){
      const dx=x-a.x,dz=z-a.z,r=playerRadius+a.radius;
      if(dx*dx+dz*dz<r*r) return false;
    }
    return true;
  }

  function attention(a,t) {
    // Stagger the response to a local firework, and occasionally to a distant burst.
    const delay=.24+a.phase*.103;
    const since=t-fire-delay;
    if(t-fire<18) {
      if(since<0 || since>=3.25) return 0;
      const threshold=hypot(fireX-a.x,fireZ-a.z)<33 ? 4.9 : 1.24;
      if((a.phase+fire*2.4)%tau<threshold) {
        a.focusX=fireX; a.focusZ=fireZ;
        return min(smooth(since*2),smooth((3.25-since)*2));
      }
      return 0;
    }
    const show=(t+13.52*Math.floor(2*a.phase))%54.08-3.88-delay;
    if(show>0 && show<2.22 && a.phase>3.9) {
      a.focusX=-42; a.focusZ=-58;
      return min(smooth(show*2),smooth((2.22-show)*2));
    }
    return 0;
  }

  // Look ahead before changing lanes. Moving the path sideways in advance
  // keeps a child from bouncing off the player or clipping a slower walker.
  function dodge(m,p,r,reach,side,behind=2) {
    const dx=p.x-m.x,dz=p.z-m.z;
    const along=dx*m.fx+dz*m.fz, cross=dx*m.fz-dz*m.fx;
    if(along>reach || along< -behind || abs(cross)>r) return 0;
    const weight=smooth((along>0?reach-along:behind+along)/(along>0?reach-.55:behind-.55));
    // The sedan leaves no room for a pedestrian between it and a visitor.
    if(!side && m.fz<-.8 && abs(m.x)<.65 && p.z>6.2 && p.z<11.7 && p.x>-.5)
      return weight*(r+cross);
    return weight*(side || (cross>.01?-1:1))*(r-abs(cross));
  }

  function advance(m,player,t,dt) {
    const a=m.actor, child=m.path===chase;
    const spec=spectators.get(m);
    if(spec){
      m.oldX=a.x; m.oldZ=a.z;
      const dx=spec.tx-a.x, dz=spec.tz-a.z, d=hypot(dx,dz);
      if(d>0.28){
        spec.arrived=false;
        const spd=min(1.55,max(0.65,d*1.4))*dt;
        a.x+=(dx/d)*spd; a.z+=(dz/d)*spd;
      }else{
        spec.arrived=true;
      }
      return;
    }
    const {x,z,fx,fz}=m;
    const s=t+a.phase;
    let pace=m.pace, offset=.13*sin(.71*s)+.061*cos(1.39*s);
    if(child){
      // A little weaving and changes in the gap as the last two try to catch up.
      const i=a.chaseIndex;
      offset=(t<8?.14:.24)*sin(t*1.67+i*2.1)+.07*sin(.95*t+i);
      pace-=1.22*smooth((abs(z)-36.3)/3.4);
      if(i) {
        const leader=children[i-1];
        const gap=hypot(leader.actor.x-a.x,leader.actor.z-a.z);
        pace+=clamp((leader.s-m.s-(i===1?1.65:1.7)+.14*sin(s*1.9))*1.29,-.96,.74);
        if(gap<1.38) pace=min(pace,max(1,leader.v*.73+(gap-1)*1.3));
      }
      let pass=0;
      for(const b of moving) if(b.path===inner && b.fx*fx+b.fz*fz>.5)
        pass=max(pass,dodge(m,b.actor,1.31,4.2,1));
      offset=(offset+min(.62,pass*.65))*(1-.71*smooth((abs(z)-36)/2.7));
    } else {
      m.watching=attention(a,t);
      if(m.path===market && t>m.nextStop && abs(fz)>.89) {
        for(const [u,v] of interests) {
          if(x*u<0 || (v-z)*fz<.4 || (v-z)*fz>.72) continue;
          m.from=t; m.until=t+2.7+1.7*sin(a.phase)**2;
          m.target=atan2(u-x,v-z); m.nextStop=t+24+random()*17;
          break;
        }
      }
      m.shopping=t<m.until ? min(smooth((t-m.from)*1.65),smooth((m.until-t)*1.65)) : 0;
      pace*=1-max(m.shopping,m.watching);
      for(const b of moving) if(b!==m && b.path===m.path){
        const gap=((b.s-m.s)%m.path.length+m.path.length)%m.path.length;
        if(gap<2.25) pace=min(pace,max(0,(gap-1.27)*1.27+b.v*.82));
      }
      let yieldSpace=0;
      if(m.path===inner){
        for(const b of children) if(b.fx*fx+b.fz*fz>.5)
          yieldSpace=min(yieldSpace,-.68*dodge(m,b.actor,1.21,2.6,1,3.9));
      }
      offset=yieldSpace ? offset+yieldSpace : m.drift+(offset-m.drift)*min(1,pace*2);
    }
    if(player) {
      const avoid=dodge(m,player,a.radius+playerRadius+.28,child?3.8:2.3);
      if(avoid) offset=offset*(1-min(1,abs(avoid)*4))+avoid;
    }
    m.v+=clamp(pace-m.v,-dt*2.8,dt*2);
    m.drift+=clamp(offset-m.drift,-dt*1.41,dt*1.41);
    const side=(a.x-x)*fz-(a.z-z)*fx;
    const lateral=clamp((m.drift-side)*(1-exp(-dt*(child?8:5))),-dt*1.7,dt*1.7);
    m.oldX=a.x; m.oldZ=a.z;
    a.x+=fx*m.v*dt+fz*lateral;
    a.z+=fz*m.v*dt-fx*lateral;
  }

  // Contacts only correct residual overlap. The player's position and the
  // customers' places at the counter are fixed during the solve.
  function separate(a,b,share) {
    const r=a.radius+b.radius+(a.role==='child' && b.role==='child'?.25:0);
    let dx=a.x-b.x,dz=a.z-b.z;
    if(abs(dx)>=r || abs(dz)>=r) return false;
    let d=sqrt(dx*dx+dz*dz);
    if(d>=r-.0001) return false;
    if(d===0) { dx=d=.00001; }
    const q=(r-d)/d;
    const x=dx*q,z=dz*q;
    a.x+=x*share; a.z+=z*share;
    if(share<1) { b.x-=x*(1-share); b.z-=z*(1-share); }
    return true;
  }
  const fixed=ground.filter(a=>a.role!=='child' && a.role!=='walker');
  function resolve(player) {
    for(let pass=0;pass<12;pass++) {
      let hit=false;
      for(let i=0;i<moving.length;i++) {
        const a=moving[i].actor, r=a.radius;
        for(let j=i+1;j<moving.length;j++) {
          const b=moving[j].actor;
          if(separate(a,b,a.role===b.role?.5:.42)) hit=true;
        }
        for(const b of fixed) if(separate(a,b,1)) hit=true;
        for(const [l,h,c,d] of bounds) {
          if(a.x<=l-r || a.x>=h+r || a.z<=c-r || a.z>=d+r) continue;
          if(separate(a,{x:clamp(a.x,l,h),z:clamp(a.z,c,d),radius:0},1)) hit=true;
        }
        if(a.z< -49.9) a.x=clamp(a.x,-3.03+r,3.03-r);
        if(player && separate(a,player,1)) hit=true;
      }
      if(!hit) break;
    }
  }

  function animate(m,t,dt) {
    const a=m.actor, dx=a.x-m.oldX, dz=a.z-m.oldZ, dist=hypot(dx,dz);
    const child=m.path===chase;
    a.travel+=dist;
    a.speed+=(min(dist/dt,child?4.4:1.68)-a.speed)*(1-exp(-dt*13));
    const spec=spectators.get(m);
    if(spec){
      const focus=atan2(gatherX-a.x,gatherZ-a.z);
      const cheeringNow=t-cheerAt>=0 && t-cheerAt<3.8 && hypot(cheerX-a.x,cheerZ-a.z)<cheerRadius;
      if(spec.arrived){
        a.action=cheeringNow?'wave':'watch';
        a.amount=cheeringNow?1.0:0.85;
        a.yaw+=clamp(angle(focus-a.yaw)*(1-exp(-dt*6)),-3.2*dt,3.2*dt);
        a.look+=((cheeringNow?.12*sin(t*5+a.phase):0)-a.look)*(1-exp(-dt*6));
      }else{
        a.action='walk'; a.amount=min(1,a.speed/1.2);
        const moveYaw=atan2(dx,dz);
        a.yaw+=clamp(angle(moveYaw-a.yaw)*(1-exp(-dt*8)),-3.6*dt,3.6*dt);
      }
      return;
    }
    // Only advance as far as the actor actually walked. This also allows
    // for a longer or shorter arc when taking a corner wide.
    const error=(m.oldX-m.x)*m.fx+(m.oldZ-m.z)*m.fz;
    m.s+=dx*m.fx+dz*m.fz+clamp(error*5,-.45,.45)*dt;
    m.path.sample(m,m.s);
    let facing=atan2(m.fx,m.fz);
    if(dist>.09*dt) facing+=clamp(angle(atan2(dx,dz)-facing),-.86,.86);
    let look=.19*sin(1.7*t+a.phase)*cos(t*.6);
    if(m.watching || m.shopping){
      a.action=m.watching?'watch':'shop'; a.amount=m.watching || m.shopping;
      const focus=m.watching?atan2(a.focusX-a.x,a.focusZ-a.z):m.target;
      facing+=angle(focus-facing)*smooth(a.amount);
      look=clamp(angle(focus-a.yaw),-.78,.78)*a.amount;
    } else {
      a.action=child?'run':a.speed>.1?'walk':'idle';
      a.amount=min(1,a.speed/m.pace);
      if(child && t<a.speakingUntil) look=a.chaseIndex===0?.8:-.48;
    }
    const rate=child?4.7:3.05;
    a.yaw+=clamp(angle(facing-a.yaw)*(1-exp(-dt*(child?11:8))),-rate*dt,rate*dt);
    a.look+=(look-a.look)*(1-exp(-dt*6));
  }

  function still(a,t,dt) {
    const p=t+a.phase, speaking=t<a.speakingUntil;
    a.gesture=(a.gesture||0)*exp(-dt*8)+(speaking?1:0)*(1-exp(-dt*8));
    let face=a.baseYaw, look=.14*sin(p*.86);
    const cheerSince=t-cheerAt-a.phase*.04;
    const isCheering=cheerSince>=0 && cheerSince<3.6 && hypot(cheerX-a.x,cheerZ-a.z)<cheerRadius;
    const watch=a.role==='balcony' || a.role==='friend' ? attention(a,t) : 0;
    if(isCheering && !speaking) {
      const cw=min(smooth(cheerSince*3),smooth((3.6-cheerSince)*1.8));
      a.action='wave'; a.amount=max(.65,cw);
      const q=angle(atan2(cheerX-a.x,cheerZ-a.z)-face);
      face+=clamp(q,-1.35,1.35)*cw; look=clamp(q*.55,-.72,.72)*cw;
    } else if(watch && !speaking) {
      a.action='watch'; a.amount=watch;
      const q=angle(atan2(a.focusX-a.x,a.focusZ-a.z)-face);
      face+=clamp(q,-1.29,1.29)*watch; look=clamp(q*.52,-.76,.76)*watch;
    } else if(a.role==='friend'){
      const u=(t+3.7*a.pairId+3.6*a.partner)%7.2;
      a.action='chat';
      a.amount=max(a.gesture,.14+.7*smooth(u*2)*smooth((3.1-u)*2));
      look+=.24*Math.sign(a.x)*(a.partner?-1:1);
    } else if(a.role==='vendor' || a.role==='balcony'){
      const u=(t+2.71*a.phase)%(11+a.phase);
      a.action='wave'; a.amount=max(a.gesture,smooth(u*2)*smooth((2.55-u)*2));
      face+=sin(p*.68)*.13; look+=.24*sin(p*1.13);
      if(a.amount<.01) a.action='idle';
    } else {
      a.action=speaking?'chat':'shop';
      a.amount=speaking?1:.48+.46*sin(.87*p);
      look+=.21*cos(.78*p);
    }
    a.yaw+=angle(face-a.yaw)*(1-exp(-dt*4));
    a.look+=(look-a.look)*(1-exp(-dt*5));
  }

  const initial=moving.map(m=>({...m,actor:{...m.actor}})), initialSeed=seed;
  function update(t,camera,walking) {
    // Capture tools can seek backwards. Keep all externally held actor references.
    if(t<time){
      time=0; seed=initialSeed; fire=-20; aim=false;
      moving.forEach((m,i)=>{
        const a=m.actor;
        Object.assign(m,initial[i],{actor:a});
        Object.assign(a,initial[i].actor,{talk:a.talk});
      });
    }
    const pos=camera?.position;
    const player=walking && pos && pos.y<2 ? {x:pos.x,z:pos.z,radius:playerRadius} : null;
    if(aim && fire<=t){
      aim=false;
      if(player && camera.getWorldDirection) {
        camera.getWorldDirection(forward); forward.y=0; forward.normalize();
        fireX=player.x+forward.x*16; fireZ=player.z+forward.z*16;
      } else { fireX=0; fireZ=-62; }
    }
    const elapsed=t-time;
    while(t-time>1e-8){
      const dt=min(t-time,1/30);
      time+=dt;
      for(const m of moving) advance(m,player,time,dt);
      resolve(player);
      for(const m of moving) animate(m,time,dt);
    }
    if(!elapsed && player) resolve(player);
    for(const a of actors) if(a.role!=='walker' && a.role!=='child') still(a,t,elapsed);
  }
  return {actors,update,watch,gatherAt,celebrateAt,canEnter};
}

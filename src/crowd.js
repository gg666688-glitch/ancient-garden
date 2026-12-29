import * as T from 'three';
import {styles,joints as J,fit,tailor} from './tailor.js';
const {sin,cos,PI,abs,exp,min,max,sqrt,atan2,acos}=Math;
const tau=PI*2, vec=(...v)=>new T.Vector3(...v), sat=n=>min(1,max(0,n));
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;

// Robe, short jacket, sash. Deep indigos, jade, cochineal and persimmon.
const silk=[
  [0xb33731,0xea8969,0x702234], [0x9c3d30,0x8e1e28,0xd58a44],
  [0xe69e74,0xf8d6bd,0xa63138], [0x518888,0xe8be8c,0x814038],
  [0x97718a,0xf2b697,0x792742], [0xdba151,0x9d4540,0x6c3832],
  [0xc96451,0xefe1be,0x36716f], [0x486574,0x87a89c,0xca744b],
  [0xb4434b,0x6f3645,0xd5924e], [0x698976,0xe0ab82,0x893237]
];
const linen=[
  [0x33526d,0x405e7b,0x69302e], [0x624442,0x795344,0x35222a],
  [0x2a5858,0x376663,0x512731], [0x883531,0x933f38,0x47232c],
  [0x425068,0x495974,0x352730], [0xae6c3d,0xbb7442,0x5b3030],
  [0xb19276,0xbda181,0x422c29], [0x684758,0x755263,0x412632],
  [0x50516b,0x5e5c70,0x6c2d2c], [0x465353,0x526662,0x3b2728]
];
const elderLinen=[
  [0x3b4454,0x4c5669,0x6e4f3a], [0x5a4c46,0x6c5c52,0x3f2e2b],
  [0x2e4548,0x3d585a,0x7a5738]
];
const merchantLinen=[
  [0x7b3035,0x944038,0xc48b3b], [0x2c4f63,0x3b6578,0xc27b38],
  [0x5d3955,0x734968,0xca9245]
];

// Two-colour eight-petal Tang damask with fine leaves and surrounding scrollwork.
function embroidery(){
 const el=document.createElement('canvas');el.width=el.height=256;
 const ctx=el.getContext('2d');
 ctx.fillStyle='#000';ctx.fillRect(0,0,256,256);
 ctx.translate(128,128);ctx.lineJoin='round';
 const trace=(path,w,col)=>{
   ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(new Path2D(path));
 };
 for(let i=0;i<8;i++){
   ctx.rotate(PI/4);
   trace('M0 -9 Q-23 -24 0 -42 Q23 -24 0 -9 M0 -16 L0 -34',3,'#fff');
   trace('M-18 -46 Q-4 -55 0 -73 Q4 -55 18 -46 Q4 -48 0 -38 Z',4,'#fda');
   trace('M0 -85 C15 -125 55 -92 38 -82 C29 -77 16 -84 26 -91',3,'#ab7');
   trace('M0 -85 C-15 -125 -55 -92 -38 -82 C-29 -77 -16 -84 -26 -91',3,'#ab7');
   trace('M0 -100 Q-6 -105 0 -117 Q6 -105 0 -100 Z',4,'#fef');
 }
 const tex=new T.CanvasTexture(el);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return tex;
}

function costumeMaterial(palette){
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.84});
 const motifs=embroidery();
 mat.customProgramCacheKey=()=>'night-market-costumes-v3';
 mat.onBeforeCompile=shader=>{
   shader.uniforms.motifs={value:motifs};shader.uniforms.palette={value:palette};
   shader.vertexShader=`
     uniform highp sampler2D palette;
     attribute vec4 binding, gait, flesh;
     attribute vec3 cloth,toneA,toneB,toneC;
     varying vec4 vSilk;
     varying vec2 vSurface;
     mat4 boneAt(float id){
       ivec2 p=ivec2(int(id)*4,int(gait.x));
       return mat4(texelFetch(palette,p,0),texelFetch(palette,p+ivec2(1,0),0),
        texelFetch(palette,p+ivec2(2,0),0),texelFetch(palette,p+ivec2(3,0),0));
     }
   `+shader.vertexShader.replace('#include <color_vertex>',`
     #include <color_vertex>
     float dye=cloth.x;
     if(dye==1.) vColor.rgb*=toneA;
     if(dye==2.) vColor.rgb*=toneB;
     if(dye==3.) vColor.rgb*=toneC;
     if(dye==4.) vColor.rgb*=flesh.rgb;
     vSurface=vec2(cloth.z,dye==4.?1.:0.);
     vSilk=vec4(uv,cloth.y,0.);
     if(dye==5.) { vSilk.w=vColor.r; vColor.rgb=vec3(.9,.082,.017); }
     mat4 pose=boneAt(binding.x);
     if(binding.z>0.)pose+=(boneAt(binding.y)-pose)*binding.z;
   `).replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     objectNormal=normalize(mat3(pose)*objectNormal);
   `).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     if(binding.w==1.)transformed.y=mix(position.y,uv.y,flesh.w);
     else if(binding.w>1.&&binding.w<5.){
       float dir=binding.w==2.?uv.x:binding.w==3.?1.:-1.;
       transformed.y+=gait.z*uv.y*(.0052*dir-.0030);
       transformed.z+=gait.z*uv.y*.0016;
     }
     if(binding.x==3.){
       float hem=1.-smoothstep(.15,.69,position.y);
       transformed.z+=clamp(position.x*6.,-1.,1.)*gait.y*.22*hem;
       transformed.x+=hem*(gait.w+gait.y*.018);
       float forward=smoothstep(-.04,.16,position.z);
       // Extra forward & radial hem clearance prevents dark thighs from clipping through robes while walking
       transformed.z+=hem*forward*(.048+.105*abs(gait.y));
       transformed.y+=hem*forward*(1.-smoothstep(.08,.35,position.y))*.058*abs(gait.y);
     }
     transformed=(pose*vec4(transformed,1.)).xyz;
   `);
   shader.fragmentShader='uniform sampler2D motifs;\nvarying vec4 vSilk;\nvarying vec2 vSurface;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     if(vSilk.z>0.){
       float t=texture2D(motifs,vSilk.xy).r;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.49,.17),t*vSilk.z);
     }
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor-vSurface.x,.18,.94);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(3.8,1.24,.15)*vSilk.w*vSilk.w;
      // Warm soft subsurface tint on skin prevents harsh shadow terminator & plastic look
      totalEmissiveRadiance+=vSurface.y*vec3(.13,.068,.044)*diffuseColor.rgb;
    `);
 };
 return mat;
}

function makeShadows(scene,count){
  const n=64, pixels=new Uint8Array(n*n*4).fill(255);
  for(let i=0;i<n*n;i++){
    const x=(i%n)/n-.5,y=Math.floor(i/n)/n-.5;
    const r=x*x+y*y;
    pixels[4*i+3]=min(255,185*exp(-r*22)+69*exp(-r*105));
  }
  const alpha=new T.DataTexture(pixels,n,n);
  alpha.magFilter=alpha.minFilter=T.LinearFilter;
  alpha.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map:alpha,color:0x1c0a11,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1.42,1.06).rotateX(-PI/2),mat,count);
  mesh.frustumCulled=false;
  mesh.name='足底阴影';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.renderOrder=1;
  scene.add(mesh);
  return mesh;
}

// Bind-space joint transforms. The pose atlas holds one row per actor.
// True two-bone leg lengths (.390 + .374m), co-located ankle endpoint,
// anti-footskate stance & heel-strike / toe-off ankle roll.
function animator(pixels){
 const m=Array.from({length:J.count},()=>new T.Matrix4());
 const euler=new T.Euler(),point=vec(),tmp=new T.Matrix4();
 function pivot(id,parent,x,y,z,pitch,yaw,roll,dx=0,dy=0,dz=0){
   const t=m[id];
   t.makeRotationFromEuler(euler.set(pitch,yaw,roll,'YZX')).setPosition(x+dx,y+dy,z+dz);
   t.multiply(tmp.makeTranslation(-x,-y,-z));
   if(parent>=0)t.premultiply(m[parent]);
   return t;
 }
 return (a,time,gait,id)=>{
   const {state,style,phase,size,tempo,slot,measure}=a;
   const {child,lady,fan,lantern,elder}=style;
   const {sx,sy,ey,wy}=measure;
   const {speed=0,travel=0,action='idle',amount=0,look=0,talk=0}=state;
   const attr=name=>action===name?amount:0;
   const wave=attr('wave'),shop=attr('shop'),watch=attr('watch'),chat=attr('chat');
   const u=time*tempo+phase, stride=child?1.08:.54;
   const cycle=travel*PI/(stride*size)+phase;
   const moving=smooth(sat(speed/.50)),run=smooth(sat((speed-1.20)/1.45));
   const step=cos(cycle)*moving,passing=sin(cycle)*moving;
   const breathe=sin(u*2.02),still=1-moving;

   // Detect in-place turning angular velocity to add subtle weight shift & stepping
   const curYaw=Number.isFinite(state.yaw)?state.yaw:0;
   const prevYaw=a._prevYaw??curYaw;
   const yawDelta=atan2(sin(curYaw-prevYaw),cos(curYaw-prevYaw));
   a._prevYaw=curYaw;
   const turning=still*sat(abs(yawDelta)*14);
   a._turnPhase=(a._turnPhase||0)+abs(yawDelta)*2.6;

   const weight=still*.018*sin(u*.78)+passing*.020;
   const bob=still*.003*breathe+moving*(-.022+.028*sin(cycle)**2)+run*(.012-.034*sin(2*cycle));
   const elderLean=elder?.045:0;
   const lean=elderLean+.024*moving+.215*run+.172*shop+.054*chat*sin(2.55*u)+.012*breathe;
   const twist=.068*step+.046*still*sin(.81*u)+.118*wave+.17*shop;

   pivot(J.hips,-1,0,.861,0,0,-.048*step,.026*passing,weight,bob);
   pivot(J.chest,J.hips,0,1.0,0,lean,twist,-.024*passing-.016*still*sin(u),0,.004*breathe);
   pivot(J.head,J.chest,0,1.416,-.008,-.56*lean+.18*shop-.56*watch+.025*sin(2*u)+chat*.062*sin(4*u)+talk*.048,
     look+.036*sin(u)-.36*twist,.040*sin(u*.93)+.052*chat);
   pivot(J.robe,-1,0,.92,0,0,-.038*step,.008*passing,.74*weight,.48*bob);

   for(let k=0;k<2;k++){
     const s=k===0?1:-1,X=s*sx,carry=!k&&(fan||lantern);
     let aRot=.075+step*s*(.245+(.44+.12*sin(phase))*run)+.036*breathe+.16*run;
     let bRot=-.215-.15*max(0,-s*step)-run*(.98+.13*cos(phase))-.052*sin(1.63*u);
     let roll=s*(.16+.024*sin(u*.86+s)+.075*run),yaw=0,wrist=0,bank=0;
     if(carry){
       aRot=-.090+.040*step;bRot=fan?-1.44+.10*breathe:-1.02+.058*breathe;
       yaw=fan?-.15:.04;roll=.285;
     }else{
       const primary=k===0&&!fan&&!lantern||k===1&&(fan||lantern);
       const express=chat*(.40+s*.27*sin(u*2.5)+.18*talk);
       const touch=still*Math.pow(max(0,sin(.641*u+s*1.58)),7)*(1-chat)*(1-shop)*(1-wave)*(1-watch);
       aRot-=.24*express+.04*touch;bRot-=1.38*express+1.42*touch;
       yaw=-s*(.35*express+.68*touch);
       roll+=s*.082*express;
       if(primary){
         aRot=mix(aRot,-1.22+.090*sin(u*4.37),wave);
         bRot=mix(bRot,-1.54+.085*sin(u*4.1),wave);
         roll+=s*wave*(.245+.23*sin(u*5.63));
         yaw+=s*wave*.26;
         bank=s*.21*cos(5.63*u)*wave;
         wrist=-.16*wave;
         aRot=mix(aRot,-.72+.105*sin(2.5*u),shop);
         bRot=mix(bRot,-.67+.18*cos(2.5*u),shop);
         yaw-=s*.25*shop;wrist+=shop*.55;
       }
     }
     pivot(J.shoulder+k,J.chest,X,sy,0,aRot,yaw,roll);
     pivot(J.elbow+k,J.shoulder+k,X,ey,0,bRot,0,0);
     pivot(J.wrist+k,J.elbow+k,X,wy,0,wrist,-s*(.48+wave*.65),bank);
     if(carry){
       point.set(X-.026,wy-.074,.006).applyMatrix4(m[J.wrist+k]);
       const swing=.036*sin(u*2.2);
       pivot(J.prop,-1,0,0,0,fan?-.14+swing:0,fan?-.33:.035,fan?.024:.02,point.x,point.y,point.z);
       pivot(J.hanging,J.prop,.084,.017,.16,.094*step+.040*sin(2.54*u),0,swing);
     }

     // Exact two-bone leg IK with co-located ankle endpoint & natural stance
     const L=stride;
     const f=((cycle/PI+k)%2+2)%2, stance=child?.64:1-.02*moving;
     const inStance=f<stance;
     const swing=sat((f-stance)/(2-stance)), lift=sin(PI*swing);
     const turnStep=turning*max(0,sin(a._turnPhase+k*PI));
     // Slight natural foot turnout & staggered idle stance
     const idleZ=still*(k===0?.022:-.022);
     const idleYaw=s*(lady?.045:.085)*still;
     const advance=(inStance?stance*.5-f:stance*(smooth(swing)-.5))*L*moving+idleZ;
     const liftY=(lift*(.082+.135*run)*moving)+(turnStep*.038);

     const x=s*(child?.082:.09), upper=.390, lower=.374;
     const targetY=.097+liftY;
     let dy=.861+bob-targetY, dz=advance;
     const requested=Math.hypot(dy,dz)||.0001;
     const reach=min(requested,upper+lower-.0006);
     dy*=reach/requested; dz*=reach/requested;
     const cosKnee=max(-1,min(1,(reach*reach-upper*upper-lower*lower)/(2*upper*lower)));
     const bend=acos(cosKnee);
     const base=-atan2(dz,dy)-atan2(lower*sin(bend),upper+lower*cos(bend));

     // Natural heel-strike (slight dorsiflexion at start of stance) and toe-off push
     let anklePitch=0;
     if(moving>.02){
       if(inStance){
         const st=f/stance; // 0 = heel strike, 1 = toe off
         anklePitch=(-.11*(1-smooth(sat(st*4))) + .20*smooth(sat((st-.72)/.28)))*moving;
       } else {
         anklePitch=(.18*sin(PI*swing)+.18*run*lift)*moving;
       }
     }
     pivot(J.thigh+k,-1,x,.861,0,base,idleYaw*.4,0,weight,bob);
     pivot(J.knee+k,J.thigh+k,x,.471,0,bend,0,0);
     // Foot meets exact solved shin endpoint (zero ankle gap)
     pivot(J.ankle+k,-1,x,.097,0,anklePitch,idleYaw,0,weight,.861+bob-dy-.097,dz);
   }
   for(let i=0;i<m.length;i++)m[i].toArray(pixels,16*(slot*J.count+i));
   gait.setXYZW(id,slot,step,talk,.012*sin(u*2.59)-.017*passing);
   return max(0,.96-abs((u%3.73)-1.26)*10);
 };
}

function walk(route,d,actor) {
  const {x,z,length:L,lane:r,dx,dz}=route;
  let h,offset,angle;
  if(d<L) { h=d;offset=r;angle=0; }
  else if(d<L+r*PI) { angle=(d-L)/r;h=L+r*sin(angle);offset=r*cos(angle); }
  else if(d<2*L+r*PI) { h=2*L+r*PI-d;offset=-r;angle=PI; }
  else { angle=(d-2*L-r*PI)/r+PI;h=r*sin(angle);offset=r*cos(angle); }
  const sway=actor.phase+h*.43;
  const room=min(1,max(0,min(h,L-h)*.48))*min(r/.35,1);
  offset+=room*(.19*sin(sway)+.09*sin(sway*1.7));
  angle-=room*.09*cos(sway);
  actor.x=x+h*dx+offset*dz;
  actor.z=z+h*dz-offset*dx;
  actor.yaw=route.yaw-angle;
}

function legacyActors(routes,poses,rng,pick){
 const actors=[];
 function add(x,y,z,yaw,route,distance=0){
   const style=pick(route?[0,1,2,3,4,5,6,7,8,9,11,12,13,14]:[0,2,4,5,8,9,11,12]);
   actors.push({x,y,z,yaw,style,legacy:route,distance,speed:route?.speed??0,phase:rng()*tau});
 }
  for(const r of routes){
    const length=Math.hypot(r.x2-r.x,r.z2-r.z);
    if(!length||!r.count) continue;
    const lane=max(.01,r.lane??.35);
    const loop=2*(length+lane*PI), start=rng()*loop;
    const route={...r,length,lane,loop,dx:(r.x2-r.x)/length,dz:(r.z2-r.z)/length,yaw:Math.atan2(r.x2-r.x,r.z2-r.z),speed:r.speed??(.737+rng()*.232)};
    for(let i=0;i<r.count;i++) {
      add(r.x,r.y??0,r.z,0,route,start+i*loop/r.count+(rng()-.5)*min(2.7,loop/r.count*.41));
    }
  }
  for(const [x,y,z,yaw] of poses)add(x,y,z,yaw);
 return actors;
}

export function makeCrowd(scene,routes=[],poses=[],actors){
 let seed=873412;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=list=>list[Math.floor(rng()*list.length)];
 if(!actors)actors=legacyActors(routes,poses,rng,pick);
 if(!actors.length)return ()=>{};
 const counts=new Map();
 const actorsRig=actors.map((state,slot)=>{
   const type=state.style%styles.length, style=styles[type], {lady,child,elder,merchant,broad}=style;
   const baseSize=child?.68:lady?.945:elder?.975:broad?1.035:1.005;
   const size=state.size??baseSize*(.965+rng()*.07);
   state.size=size;
   const tint=pick(
     child?(lady?[[0xe49b60,0xc04d43,0x8c2d33],[0xae5841,0xeb976a,0x732b31]]:type===7?[[0x276475,0x3b7279,0x814339]]:[[0x9e583e,0xb95845,0x43304a]]):
     elder?elderLinen:
     merchant?merchantLinen:
     lady?silk:linen
   );
   const skinTone=pick(
     child?[0xffcbb0,0xf8bfa0]:
     lady?[0xfad0b6,0xf7c5a8,0xffd4ba]:
     elder?[0xe4b293,0xdca687]:
     merchant?[0xd79a74,0xcd8e69]:
     [0xe4ae8c,0xebb795,0xd89d7a]
   );
   const palette=[...tint,skinTone].map((q,i)=>new T.Color(q).multiplyScalar(i===3?(.94+rng()*.10):(.88+rng()*.20)));
   counts.set(type,(counts.get(type)||0)+1);
   const widthMul=broad?(1.02+rng()*.08):(.94+rng()*.11);
   return {state,type,style,slot,measure:fit(style),phase:state.phase??0,size,width:size*widthMul,tempo:.842+rng()*.331,palette};
 });
 const pixels=new Float32Array(16*J.count*actors.length);
 const atlas=new T.DataTexture(pixels,4*J.count,actors.length,T.RGBAFormat,T.FloatType);
 const pose=animator(pixels),mat=costumeMaterial(atlas),batches=[];
 for(const [type,capacity] of counts)for(const near of [false,true]){
   const geometry=tailor(styles[type],near);
   function instance(name,size){
     const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage);
     geometry.setAttribute(name,attr);
     return attr;
   }
   const color=['toneA','toneB','toneC','flesh'].map(n=>instance(n,n==='flesh'?4:3)),gait=instance('gait',4);
   const mesh=new T.InstancedMesh(geometry,mat,capacity);
   mesh.name='灯市行人 '+type+(near?' 近':' 远');mesh.count=0;mesh.frustumCulled=false;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
   batches[2*type+Number(near)]={mesh,gait,color};
 }
 const shadows=makeShadows(scene,actors.length),pivot=new T.Object3D(),bounds=new T.Sphere(vec(0,0,0),1.35);
 const clip=new T.Frustum(),projection=new T.Matrix4();
 function update(t,camera){
   if(camera){
     camera.updateMatrixWorld();
     clip.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   }
   batches.forEach(b=>b.mesh.count=0);shadows.count=0;
   for(const a of actorsRig){
     if(a.state.replacedByGlb)continue;
     const {type,state,size,width,palette}=a;
     if(state.legacy){
       const {legacy:r,distance}=state;
       state.travel=t*r.speed;walk(r,(distance+state.travel)%r.loop,state);
     }
     const {x,y=0,z,yaw}=state;
     bounds.center.set(x,y+.88*size,z);
     if(camera&&!clip.intersectsSphere(bounds))continue;
     const d2=camera?camera.position.distanceToSquared(bounds.center):0;
     const near=d2<13*13,b=batches[type*2+Number(near)],id=b.mesh.count++;
     pivot.position.set(x,y,z);pivot.rotation.y=yaw;pivot.scale.set(width,size,size);
     pivot.updateMatrix();b.mesh.setMatrixAt(id,pivot.matrix);
     for(let i=0;i<4;i++)b.color[i].setXYZ(id,palette[i].r,palette[i].g,palette[i].b);
     b.color[3].setW(id,pose(a,t,b.gait,id));
     if(d2<58*58){
       pivot.position.y+=.018;pivot.updateMatrix();shadows.setMatrixAt(shadows.count++,pivot.matrix);
     }
   }
   batches.forEach(({mesh,color,gait})=>{
     mesh.visible=mesh.count>0;
     if(!mesh.visible)return;
     for(const c of color)c.needsUpdate=true;
     mesh.instanceMatrix.needsUpdate=gait.needsUpdate=true;
   });
   atlas.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
 }
 update(0);return update;
}

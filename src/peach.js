import * as T from 'three';
import {paint,rng,standard,tau} from './craft.js';

const {sin,cos,PI,max,min}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const polar=(a,r,y)=>V(cos(a)*r,y,sin(a)*r);

// Long split ridges, old scars and lenticels wrap around each limb. The
// same height field is sampled for bump and the tonal grain of the bark.
function makeBark(){
  const r=rng(873);
  const grain=paint(256,512,(g,w,h)=>{
    g.fillStyle='#979797';g.fillRect(0,0,w,h);
    for(let i=0;i<4900;i++) {
      const x=r()*w,y=r()*h,L=3+105*r()**4,k=.5+r()*3;
      const a=r()*tau;
      g.lineWidth=k;
      g.strokeStyle=r()<.55?'#29262a63':'#cbbfab66';
      g.beginPath();g.moveTo(x,y);
      for(let j=1;j<=4;j++){
        const v=L*j*.25;
        g.lineTo(x+v*.047*sin(a+v*.042)+r()*k,y+v);
      }
      g.stroke();
    }
    for(let j=0;j<860;j++) {
      const x=r()*w,y=r()*h,s=r()**3*13+1;
      g.fillStyle='#2e232385';g.fillRect(x,y,s,1.4);
      g.fillStyle='#e7d4b996';g.fillRect(x+1,y+1.5,s*.79,.9);
    }
  });
  return standard({map:grain,bumpMap:grain,bumpScale:.009,roughness:.96,vertexColors:true});
}

// A loose spray of blossoms with translucent petal edges and saffron stamens.
// Alpha-tested, randomly oriented sprays only cover the ends of real twigs.
function peachSpray(){
  const r=rng(222);
  const petals=paint(256,256,g=>{
    const floret=(x,y,s,pale)=>{
      g.save();g.translate(x,y);g.rotate(tau*r());g.scale(s,s*(.66+.34*r()));
      for(let i=0;i<5;i++){
        g.rotate(tau/5);
        const a=.86+r()*.22;
        g.save();g.scale(a,a);
        const tone=g.createLinearGradient(0,0,0,1);
        tone.addColorStop(0,'#b42f51');
        tone.addColorStop(.42,pale?'#ffd6df':'#f694a9');
        tone.addColorStop(.9,pale?'#fff5ed':'#ffd8d8');
        g.fillStyle=tone;
        g.beginPath();g.moveTo(-.028,0);
        g.bezierCurveTo(-.54,.31,-.57,1.15,-.034,.956);
        g.bezierCurveTo(.47,1.21,.58,.39,.028,0);g.closePath();g.fill();
        g.strokeStyle='#e9879577';g.lineWidth=.016;
        g.beginPath();g.moveTo(0,.08);g.quadraticCurveTo(.027,.53,-.03,.76);g.stroke();
        g.restore();
      }
      for(let i=0;i<12;i++) {
        g.rotate(tau/12);const d=.13+.24*r();
        g.lineWidth=.021;g.strokeStyle='#feecb5';
        g.beginPath();g.moveTo(0,0);g.lineTo(.03,d);g.stroke();
        g.fillStyle='#ffd578';g.beginPath();g.arc(.03,d,.037,0,tau);g.fill();
      }
      g.restore();
    };
    floret(63,69,49,true);floret(170,50,38,false);floret(197,147,52,true);
    floret(102,198,47,false);floret(108,121,58,r()>.5);floret(35,144,21,true);
  });
  return standard({map:petals,alphaTest:.35,side:T.DoubleSide,roughness:.91,
    emissive:0x4a1728,emissiveIntensity:.34});
}

// Tapering, slightly eccentric rings follow a parallel-transport frame.
// Building all roots and twigs of one tree together avoids per-limb draws.
function limbMesh(){
  const p=[],uv=[],c=[],idx=[];
  function add(points,width,endWidth,segments,seed){
    const k=p.length/3;
    if(segments>=8)points=new T.CatmullRomCurve3(points).getPoints(2*(points.length-1));
    let side=V(0,0,1),arc=0;
    for(let i=0;i<points.length;i++){
      const center=points[i],u=i/(points.length-1);
      const tangent=points[min(i+1,points.length-1)].clone().sub(points[max(0,i-1)]).normalize();
      if(Math.abs(side.dot(tangent))>.99)side.set(1,0,0);
      side.addScaledVector(tangent,-side.dot(tangent)).normalize();
      const cross=V().crossVectors(tangent,side);
      if(i)arc+=center.distanceTo(points[i-1]);
      const thick=endWidth+(width-endWidth)*(1-u)**(width>.2?1.83:1.22);
      const tone=new T.Color(width>.035?0x8e7570:0x85565b);
      for(let j=0;j<=segments;j++) {
        const a=j*tau/segments;
        const furrow=1+.083*cos(a*4+seed+u*3)+.05*sin(a*7-u*2)+.047*sin(seed+i*2.8);
        const q=center.clone().addScaledVector(side,cos(a)*thick*furrow).addScaledVector(cross,sin(a)*thick*furrow);
        p.push(q.x,q.y,q.z);
        uv.push(j/segments,arc*.66+seed);
        const shade=(.79+.17*sin(a*3+seed)+.098*cos(i*2+a))*(.59+.41*min(1,center.y));
        c.push(tone.r*shade,tone.g*shade,tone.b*shade);
        if(i&&j) {
          const b=k+i*(segments+1)+j;
          idx.push(b-segments-2,b-segments-1,b-1,b-1,b-segments-1,b);
        }
      }
    }
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    return geo;
  }
  return {add,finish};
}

export function peachTrees(M,lamps,shadows){
  const {put,stone,plain}=M;
  const bark=makeBark(),flower=peachSpray(),quad=new T.PlaneGeometry();
  const bed=new T.CylinderGeometry(.5,.5,1,12);
  const rim=new T.BoxGeometry(.29,.078,.127);
  const pos=rim.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)*(1+pos.getZ(i)/.56));
  rim.computeVertexNormals();
  const colors=[0xdf647a,0xf293a9,0xfdb4c2,0xffccd6,0xffd9dd,0xffeeee,0xfffaf4];
  const rot=new T.Quaternion(),euler=new T.Euler();
  function tree(X,Z,size=1) {
    const r=rng(1549+Math.round(X*1829+Z*491)),s=size;
    const skeleton=limbMesh();
    // Lean in slightly towards the street, leaving room below the canopy.
    const front=(X>0?PI:0)+r()*1.42-.71;
    const side=front+(r()<.5?-1:1)*1.21;
    const root=V(0,.18,0),bend=.13+r()*.19;
    const trunk=[
      root,V(0,.28,0),polar(side,.012,.42),polar(side,-.04,.68),
      polar(side,-bend*.67,1.02),polar(side,-bend,1.26),polar(side,-bend*.8,1.55),
      polar(side,-bend*.12,1.87),polar(side,bend*.8,2.11),
      polar(side,bend*1.22,2.36),polar(side,bend*1.36,2.73),
      polar(side,bend*1.19,2.99),polar(side,bend*1.05,3.22)
    ];
    trunk.forEach((q,i)=>q.add(polar(front,.12*sin(.61*i)+.031*i,0)));
    skeleton.add(trunk,.264,.056,14,r());
    for(let i=0;i<7;i++) {
      const a=i*tau/7+r()*.23;
      skeleton.add([trunk[3],polar(a,.102,.43),polar(a+.15,.218,.34),polar(a+.16,.297,.29),polar(a,.41/s,.235/s)],.119,.018,6,r());
    }
    function cluster(q,scale,hue){
      const spread=scale*.39;
      const x=X+s*(q.x+(r()-.5)*spread);
      const y=s*(q.y+(r()-.5)*spread);
      const z=Z+s*(q.z+(r()-.5)*spread);
      const index=max(0,min(colors.length-1,Math.floor(hue+3.6*r())));
      const d=scale*s*(.67+.58*r());
      rot.setFromEuler(euler.set((r()-.5)*PI,tau*r(),tau*r(),'YXZ'));
      put(quad,flower,colors[index],x,y,z,d,d,1,rot);
    }
    function limb(start,angle,pitch,len,width,level) {
      const count=[2,4,6][level],pts=[start],hue=(r()-.25)*3.1;
      let a=angle,up=pitch;
      for(let i=0;i<count;i++){
        a+=(r()-.5)*.79;
        up=min(1.48,up+(r()-.39)*.53);
        const q=pts[i].clone().addScaledVector(polar(a,cos(up),sin(up)),len/count*(.82+r()*.36));
        if(q.y<1.95&&i>0)q.y=pts[i].y+.16;
        pts.push(q);
      }
      skeleton.add(pts,width,[.003,.009,.022][level],[3,5,8][level],r());
      if(level===0){
        const amount=9+Math.floor(r()*5);
        for(let i=0;i<amount;i++){
          const t=r()*1.99,j=Math.floor(t);
          const q=pts[j].clone().lerp(pts[j+1],t-j);
          cluster(q,.251,hue+.72*t);
        }
        const base=pts[1],b=a+(r()>.5?1:-1)*(.79+r()*.71);
        const tip=base.clone().add(polar(b,.15+r()*.28,.09+r()*.37));
        skeleton.add([base,tip],.009,.002,3,r());
        for(let i=0;i<4;i++)cluster(base.clone().lerp(tip,r()),.206,hue+1.43);
        return;
      }
      for(let i=0;i<4;i++) {
        const t=(level===1?.68:1.31)+(count-(level===1?.68:1.31))*(i+.52+r()*.46)/4;
        const j=Math.floor(t),q=pts[j].clone().lerp(pts[j+1],t-j);
        const b=angle+(i===3?(r()-.5)*.6:(i%2?-1:1)*(.47+r()*1.09));
        const rise=level===1?r()*1.28-.39:r()*.93+.06;
        limb(q,b,rise,len*(level===1?.41+r()*.48:.46+r()*.33),level===1?.015:.041,level-1);
        if(level===1)for(let k=0;k<2;k++)cluster(q,.22,hue);
      }
    }
    for(let i=0;i<7;i++) {
      const a=front+i*2.4+(r()-.5)*.81;
      const origin=trunk[6+i];
      const rise=.19+r()*.37+.11*i;
      limb(origin,a,rise,1.35+r()*.8,i<3?.099:.069,2);
    }
    for(let i=0;i<4;i++) {
      const start=trunk[7+i],a=front+1.73*i+.68;
      limb(start,a,r()*.83+.16,.66+r()*.55,.032,1);
    }
    put(skeleton.finish(),bark,0xffffff,X,0,Z,s,s,s);
    // Fitted stone edging with individual voussoirs and an inset soil bed.
    for(const [y,radius,h,col] of [[.039,.641,.092,0x6c625f],[.16,.601,.159,0x82736e],[.245,.574,.031,0x442c28]]){
      put(bed,plain,col,X,y,Z,radius*2,h,radius*2);
    }
    for(let i=0;i<12;i++) {
      const a=(i+.5)*PI/6;
      put(rim,stone,0xe8dbc9,X+.56*sin(a),.263,Z+.56*cos(a),1,1,1,a);
    }
    for(let j=0;j<16;j++){
      const a=r()*tau,d=.31+r()*.149,w=.038+r()*.064;
      put(quad,flower,colors[Math.floor(r()*6)],X+d*sin(a),.264,Z+d*cos(a),w,w,1,
        rot.setFromEuler(euler.set(-PI/2,0,a)));
    }
    shadows.push([X,Z,1.36,1.29]);lamps.push([X-.38,2.18,Z+.83,4.7]);
  }
  return tree;
}


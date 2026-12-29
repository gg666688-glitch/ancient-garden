import * as T from 'three';

// UV atlas: smooth glaze, timber, canvas, porcelain, damasks, lantern paper,
// parasol and stall names. All patterns are authored here, no runtime downloads.
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, pow } = Math;
const random = seed => () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
function marketAtlas() {
  const c = document.createElement('canvas'), a = c.getContext('2d'), S = 384;
  c.width = c.height = S * 4;
  const rnd = random(16);
  a.save();
  const tile = (t, color) => {
    a.restore(); a.save();
    a.setTransform(S/400,0,0,S/400,(t%4)*S,Math.floor(t/4)*S);
    a.beginPath(); a.rect(0,0,400,400); a.clip();
    a.fillStyle = color; a.fillRect(0,0,400,400);
  };
  function line(x,y,u,v,w,c) {
    a.strokeStyle=c; a.lineWidth=w; a.beginPath(); a.moveTo(x,y); a.lineTo(u,v); a.stroke();
  }
  function petal(x,y,scale,col) {
    a.save();a.translate(x,y);a.scale(scale,scale);
    for(let j=0;j<2;j++){
      for(let i=0;i<6;i++){
        a.rotate(PI/3); a.fillStyle=col;
        a.beginPath(); a.ellipse(0,19,10,18,0,0,TAU); a.fill();
        line(0,11,0,22,2,'#fff2be'); 
      }
      a.rotate(PI/6);a.scale(.65,.65);
    }
    a.fillStyle='#f8cd66'; a.beginPath(); a.arc(0,0,15,0,TAU); a.fill(); a.restore();
  }
  tile(0,'#fff');
  tile(1,'#dcbfa1');
  for(let j=0;j<1200;j++){
    const y=rnd()*400, x=260*rnd(), d=80+rnd()*350;
    a.beginPath(); a.moveTo(x-100,y); a.bezierCurveTo(x,y-6,x+d*.7,y+7,x+d,y-(rnd()-.5)*10);
    a.lineWidth=.5+rnd()*2.3;
    a.strokeStyle=rnd()<.5?'#42120720':'#fff6e22b'; a.stroke();
  }
  tile(2,'#e7d0ad');
  for(let i=0;i<400;i++){
    line(0,i,400,i,.8,i%2?'#fff4db66':'#442a241a');
    line(i,0,i,400,.8,'rgba(97,47,10,'+(rnd()*.13)+')');
  }
  for(let k=0;k<3;k++) {
    const t=k*12+18;line(t,0,t,400,3,'#98522e');line(400-t,0,400-t,400,3,'#98522e');
  }
  tile(3,'#fffaeb');
  for(let j of [4,14,29,70,78,291,305,358,377,385,398])line(0,j,400,j,j===305?10:4,'#163968');
  for(let j=0;j<8;j++){
    const x=25+50*j;
    a.strokeStyle='#335a87';a.lineWidth=5;a.beginPath();a.arc(x,31,19,0,PI);a.stroke();
    petal(x,334,.54,'#254773');
  }
  for(let j=0;j<4;j++){
    const x=50+j*100, y=j%2?222:140;
    a.strokeStyle='#335a87';a.lineWidth=6;a.beginPath();a.moveTo(x-45,270);
    a.bezierCurveTo(x+28,270,x,230,x,y);a.stroke();
    for(let m=0;m<5;m++) {
      a.fillStyle=m%2?'#1f3c64':'#4979a7';
      a.beginPath();a.ellipse(x-31+12*m,188+sin(j+m)*41,9,29,j+m,0,TAU);a.fill();
    }
    petal(x,y,1.24,'#1e4773');
  }
  for(let i=4;i<=7;i++){
    tile(i,['#9b1b1b','#165053','#c58132','#4b2a46'][i-4]);
    for(let j=0;j<7;j++) {
      line(0,100*j,100*j,0,1,'#ffdaa34f'); line(400,100*j,400-100*j,0,1,'#ffdaa34f');
    }
    for(let x=50;x<400;x+=100)for(let y=50;y<400;y+=100){
      petal(x,y,.79,'#f7cf8463');
      petal(x+25,y+34,.18,'#f2cc70cb');
    }
    for(let k of [5,12,19,42,358,381,388,395]) line(0,k,400,k,4,'#d9b970');
    for(let x=12.5;x<400;x+=25){
      petal(x,30,.28,'#ffde91');petal(x,370,.28,'#ffde91');
    }
  }
  tile(8,'#fff');
  const g=a.createLinearGradient(0,0,0,400);
  for(const [p,v] of [[0,'#803e1f'],[.25,'#ffbe63'],[.5,'#fff9d9'],[.75,'#ffca71'],[1,'#a4421d']])g.addColorStop(p,v);
  a.fillStyle=g;a.fillRect(0,0,400,400);
  for(let i=0;i<=400;i+=25) line(i,0,i,400,1.9,'#8a330d98');
  for(let i=0;i<400;i+=8) line(0,i,400,i,2,'#af330d45');
  for(let i=0;i<4;i++)petal(50+100*i,200,.9,'#e89b3650');
  tile(9,'#f7e9c8');
  for(let j=0;j<20;j++){
    const x=rnd()*400;
    line(20,400,x,100+120*rnd(),rnd()*6,'#36483e4a');
  }
  a.lineCap='round';
  for(let j=0;j<3;j++) {
    let x=0,y=60+70*j;
    for(let i=0;i<9;i++){
      const u=x+18+rnd()*28,v=y+(rnd()-.35)*95;
      line(x,y,u,v,9-i,'#603024');
      if(i>1){petal(x,y,.19+rnd()*.55,'#ac3745');petal(u,v,.26,'#de7d68');}
      x=u;y=v;
    }
  }
  tile(10,'#8a1620');
  for(let i=0;i<12;i++){
    a.strokeStyle='#ddaa4c';a.lineWidth=i%2?2:4;
    a.beginPath();a.arc(200,200,62+i*10,0,TAU);a.stroke();
    petal(200+112*sin(i*PI/6),200+112*cos(i*PI/6),.7,'#da9d45');
  }
  petal(200,200,1.6,'#e6c272');
  for(let i=0;i<5;i++){
    tile(11+i,['#8d2716','#954730','#164248','#942b23','#793347'][i]);
    for(let k of [9,18,361,378,389])line(0,k,400,k,6,'#edba67');
    for(let k of [12,24,376,388])line(k,0,k,400,5,'#edba67');
    a.save();a.scale(2.5,1);
    a.font='bold 120px "STKaiti", "KaiTi", "FangSong", serif';
    a.textAlign='center';a.textBaseline='middle';a.fillStyle='#fff1b0';
    [...['汤饼','蜜饯','茗茶','花灯','云锦'][i]].forEach((v,k)=>a.fillText(v,80,127+k*139));
    a.restore();
  }
  a.restore();
  const map = new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=4; return map;
}

// Each design compiles into one indexed mesh. Surface data is carried per
// vertex so glaze, brass, cloth and glowing paper can share a single draw.
function marketMaterial() {
  const material = new T.MeshStandardMaterial({map:marketAtlas(),vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile = p => {
    p.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+p.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vFinish = finish;');
    p.fragmentShader='varying vec2 vFinish;\n'+p.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor=vFinish.x;').replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vFinish.y*diffuseColor.rgb;');
  };
  material.customProgramCacheKey=()=> 'changanMarket';
  return material;
}

const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const up=vec(0,1);
const cube=new T.BoxGeometry();
const shapes=new Map();
function shape(key,fn) {
  if (!shapes.has(key)) shapes.set(key,fn()); return shapes.get(key);
}
function grid(w,h,fn){
  const pos=[],uv=[],idx=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const n=pos.length/3;
    pos.push(...fn(i/w,j/h)); uv.push(i/w,j/h);
    if(i*j>0) idx.push(n-w-2,n-w-1,n,n-w-2,n,n-1);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(idx);geom.computeVertexNormals();return geom;
}

function model(kind){
  const pos=[],uv=[],norm=[],col=[],finish=[],idx=[],steam=[],ao=[];
  const shade=(x,y,z,w,d=w)=>ao.push([x,y,z,w,d]);
  const p=vec(), n=vec(), pigment=new T.Color();
  const rot=()=>new T.Quaternion(), mat=(x,y,z,w,h,d,ang)=>new T.Matrix4().compose(
    vec(x,y,z),Array.isArray(ang)?rot().setFromEuler(new T.Euler(...ang)):ang||rot(),vec(w,h,d));
  let frame=new T.Matrix4();
  function within(x,y,z,ang,fn){
    const pending=frame;
    frame=frame.clone().multiply(mat(x,y,z,1,1,1,ang));
    fn();frame=pending;
  }
  const wood=0xa76037,dark=0x713522,rim=0xd99552,gold=0xffca60,lacquer=0xaa2820,cream=0xfff1cc,white=0xffffff;
  const rnd=random(372+kind);
  function add(geo,m,color,tile=0,glow=0,rough=.82) {
    const matrix=frame.clone().multiply(m);
    const normalMatrix=new T.Matrix3().getNormalMatrix(matrix);
    const a=geo.attributes,off=pos.length/3;
    const u=tile%4,v=3-Math.floor(tile/4);
    pigment.set(color);
    for(let k=0;k<a.position.count;k++) {
      p.fromBufferAttribute(a.position,k).applyMatrix4(matrix);
      n.fromBufferAttribute(a.normal,k).applyNormalMatrix(normalMatrix);
      pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);
      uv.push((u+.01+a.uv.getX(k)*.98)/4,(v+.01+a.uv.getY(k)*.98)/4);
      const ao = glow>1 ? 1 : (.78+.22*Math.min(1,p.y*1.7))*(n.y<0?1+.43*n.y:1);
      col.push(pigment.r*ao,pigment.g*ao,pigment.b*ao);
      finish.push(rough,glow);
    }
    for(const i of geo.index.array) idx.push(off+i);
  }
  function box(x,y,z,w,h,d,c=wood,t=1,a=null,g=0){
    add(cube,mat(x,y,z,w,h,d,a),c,t,g);
  }
  function dot(x,y,z,rx,ry,rz,c,t=0,segments=8,g=0,a=null){
    const s=shape('s'+segments,()=>new T.SphereGeometry(1,segments,max(4,segments/2)));
    add(s,mat(x,y,z,rx,ry,rz,a),c,t,g,.46);
  }
  function round(x,y,z,r,h,c=wood,t=1,r0=r,N=12,a=null,g=0){
    const f=r0/r;
    const s=shape('c'+N+':'+f,()=>new T.CylinderGeometry(1,f,1,N));
    add(s,mat(x,y,z,r,h,r,a),c,t,g,c===gold?.34:.67);
  }
  function rod(A,B,r,c=wood,t=1,N=7){
    const dir=vec(...B).sub(vec(...A));
    round((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,r,dir.length(),c,t,r,N,
      rot().setFromUnitVectors(up,dir.normalize()));
  }
  function lathe(x,y,z,r,h,profile,c,t=0,N=16,shine=.32,g=0){
    const geo=shape('l'+N+':'+profile.join(),()=>new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),N));
    add(geo,mat(x,y,z,r,h,r),c,t,g,shine);
  }
  const signs=[-1,1];
  function lamp(x,y,z,h,s=1,c=0xffcf86,style=0) {
    const hh=.19*s,r=s*(style?.15:.135);
    rod([x,y+hh,z],[x,h,z],.006,dark,0,4);
    if(style)dot(x,y,z,r,hh,r,c,8,16,3.2);
    else round(x,y,z,r,2*hh,c,8,r,8,null,4.1);
    for(const d of signs){
      round(x,y+hh*d,z,r*(style?.58:1.08),.037*s,dark,1,r*(style?.53:1.08),8);
      round(x,y+(hh+.026*s)*d,z,r*(style?.59:.92),.012*s,gold,0,r*(style?.59:.92),8);
    }
    dot(x,y-hh-.05*s,z,.022*s,.025*s,.022*s,gold);
    round(x,y-hh-.14*s,z,.018*s,.14*s,lacquer,0,.038*s,7);
  }
  function counter() {
    const linen=[4,6,5,7,4][kind];
    for(const s of signs)for(const d of signs){
      box(1.17*s,.42,.47+d*.31,.105,.84,.105,dark);
      shade(1.17*s,.015,.47+d*.31,.36);
      for(const y of [.08,.7])box(1.17*s,y,.47+d*.31,.118,.06,.118,rim);
    }
    for(const s of signs) {
      box(0,.21,.47+.31*s,2.53,.074,.065);
      box(1.17*s,.21,.47,.09,.072,.68);
      box(0,.704,.47+.31*s,2.45,.15,.06,wood);
    }
    for(let i=0;i<5;i++)box(0,.23,.132+.17*i,2.25,.039,.166,wood);
    box(0,.82,.47,2.6,.095,.9,wood);
    box(0,.816,.924,2.55,.024,.01,rim);
    for(let i=-2;i<=2;i++)box(.44*i,.688,.924,.44,.265,.021,white,linen);
    for(let i=0;i<18;i++)round(-1.044+.123*i,.516,.933,.007,.08,rim,0,.014,4);
    for(let k=0;k<7;k++){
      let x=(k-3)*.31,w=.108+rnd()*.028;
      if(k%3===1) {
        box(x,.413,.47,.281,.30,.55,wood);
        for(const y of [.31,.53])box(x,y,.47,.29,.033,.56,rim);
      }else {
        round(x,.414,.47,w,.31,dark,1,w*.8,10);
        round(x,.564,.47,w*.55,.1,lacquer,0,w,10);
        round(x,.587,.47,w*.55,.023,gold,0,w*.55,10);
      }
    }
  }
  function canopy() {
    const peaked=kind%2===0, postX=1.338;
    for(const s of signs) {
      const depth=peaked?.84:-.68;
      for(const z of peaked?[.845,-.84]:[-.68]) {
        round(postX*s,1.18,z,.048,2.36,dark,1,.048,10);
        rod([postX*s,1.92,z],[.98*s,2.26,z],.029,wood);
        for(let i=0;i<3;i++)round(postX*s,2.15+.035*i,z,.054,.024,rim,2,.054,10);
        round(postX*s,.12,z,.071,.24,wood);
        shade(postX*s,.014,z,.48);
      }
      if(peaked || s>0)box(0,2.248,depth*(peaked?s:1),2.94,.072,.075,dark);
      if(peaked) {
        box(postX*s,2.244,0,.07,.075,2.11);
        for(const d of signs) rod([postX*s,2.29,.84*d],[postX*s,2.61,0],.035,wood);
      } else {
        box(postX*s,2.246,.076,.065,.066,1.94,dark);
        rod([postX*s,1.88,-.68],[postX*s,2.244,.11],.035,wood);
      }
    }
    const trim=kind===4?4:kind===2?5:2;
    if(peaked) {
      const point=(u,v)=> {
        const x=(u-.5)*3,z=(v-.5)*2.13;
        return [x,2.289+.33*pow(1-abs(2*v-1),1.5)+.086*pow(abs(2*u-1),4)+.005*sin(19*TAU*u),z];
      };
      add(grid(30,14,point),new T.Matrix4(),white,trim,.055);
      rod([-1.54,2.66,0],[1.54,2.66,0],.046,dark);
      for(const s of signs) {
        dot(1.56*s,2.663,0,.046,.064,.046,gold);
        for(let j=0;j<14;j++)rod(point((s+1)/2,j/14),point((s+1)/2,(j+1)/14),.019,rim);
        add(grid(120,2,(u,v)=>{
          const [x,h,z]=point(u,(s+1)/2);
          return [x,h-(.14+.018*cos(u*TAU*20))*(1-v),z+s*.01*cos(u*TAU*20)];
        }),new T.Matrix4(),white,trim);
      }
    }
    const signX=kind%2?-1.11:1.056;
    box(signX,1.834,.914,.296,.803,.033,white,11+kind,null,.18);
    for(let h of [2.232,1.434])round(signX,h,.914,.022,.367,rim,1,.022,8,[0,0,PI/2]);
    if(peaked){
      lamp(-1.037,1.927,.84,2.24,kind===4?.69:1.05);
      lamp(.698,1.952,.84,2.24,kind===4?.62:.84,kind===4?0xff4b21:0xffcb68,1);
      lamp(.29,1.982,.84,2.24,.69);
    } else {
      box(0,2.244,.84,2.929,.067,.072,dark);
      for(const s of signs)lamp(s*.723,1.943,.84,2.244,.78,0xffbc55,1);
    }
  }
  function tray(x,y,z,r,c=cream,tx=0,h=.056){
    lathe(x,y,z,r,h,[[0,0],[.63,0],[.69,.22],[.99,.85],[1,1],[.94,.95],[.62,.33],[0,.33]],c,tx,14);
    if(y<.9)shade(x,.871,z,r*2.55);
  }
  function steamers(){
    for(const k of [0,1,2]){
      const x=[-.62,-1.028,.73][k], z=[.47,.605,.50][k], r=[.212,.157,.29][k], levels=[3,1,2][k];
      let y=.875;
      shade(x,.87,z,r*2.7);
      for(let i=0;i<levels;i++){
        round(x,y+.058,z,r,.115,0xf3c071,1,r,20);
        round(x,y+.119,z,r+.004,.012,0xc08146,1,r+.004,20);
        y+=.126;
      }
      round(x,y,z,r*.93,.01,0x9d6732,1,r*.93,20);
      for(let i=0;i<7;i++){
        const u=x+cos(i*PI/3)*(i===6?0:r*.62), v=z+sin(i*PI/3)*(i===6?0:r*.62);
        const size=r*.297;
        lathe(u,y,v,size,size*1.58,[[0,0],[.8,0],[1,.35],[.91,.69],[.52,.88],[.29,1],[0,.91]],cream,0,9,.64,.075);
        dot(u,y+size*1.5,v,size*.2,size*.096,size*.2,0xde985b,0,6);
      }
    }
    lathe(.056,.875,.446,.303,.324,[[.76,0],[.68,.44],[1,.88],[.98,1],[.87,.95],[.71,.63]],0x554537,0,20);
    round(.056,1.186,.446,.294,.014,0xbc642a,0,.294,20,null,.29);
    shade(.056,.872,.446,.78);
    for(let i=0;i<23;i++){
      const a=i*2.41,r=Math.sqrt(i)*.054;
      dot(.056+sin(a)*r,1.189,.446+cos(a)*r,.017+rnd()*.013,.011,.019,i%3?0xfabb59:0x8aa041,0,5);
    }
    round(.056,.956,.446,.26,.047,0xff671e,0,.236,12,null,1);
    rod([.056,1.17,.423],[.324,1.47,.294],.017,wood);
    steam.push([.056,1.173,.446,1],[-.63,1.33,.474,.56]);
    for(let i=0;i<5;i++)tray(-.33,.874+i*.04,.77,.104,cream,3,.089);
    for(let i=0;i<3;i++)tray(1.136,.874+i*.059,.546,.142,cream,3,.10);
  }
  function sweets(){
    const fruit=[0xc53019,0xf78817,0x83a53c];
    for(let j=0;j<3;j++){
      const x=(j-1)*.589,z=.503;
      tray(x,.88,z,.31,0xffc580,1,.136);
      for(let i=0;i<23;i++){
        const ring=i<11?.208:i<18?.138:i<22?.083:0,a=i*TAU/(i<11?11:i<18?7:4);
        const X=x+cos(a)*ring,Z=z+sin(a)*ring,Y=i<11?1.008:i<18?1.083:i<22?1.152:1.226;
        dot(X,Y,Z,.057,.055,.057,fruit[j],0,7,.055);
        if(i>=11)dot(X,Y+.056,Z,.023,.008,.018,0x454624,0,5);
      }
    }
    for(const s of signs) {
      round(s*1.06,.975,.537,.167,.202,wood,1,.137);
      shade(s*1.06,.87,.537,.435);
      for(let y of [.927,1.063])round(s*1.06,y,.537,y===.927?.154:.17,.029,gold,0);
      for(let i=0;i<9;i++){
        const dx=.211*cos(i*2.4),dz=.203*sin(i*2.4),h=.51+rnd()*.21;
        const tip=t=>[1.06*s+t*dx,1.02+t*h,.537+t*dz];
        rod(tip(0),tip(1.02),.005,cream,0,4);
        for(let j=0;j<5;j++)dot(...tip(.446+j*.125),.041,.041,.041,j===3&&i%3===0?0xf1ac43:0xd92716,0,6,.08);
      }
    }
  }
  function vase(x,y,z,r,h,t=3,c=white) {
    shade(x,y>.8?.871:.015,z,r*2.49);
    lathe(x,y,z,r,h,[[0,0],[.67,0],[.65,.09],[.92,.31],[1,.52],[.92,.67],[.51,.79],[.38,.86],[.46,.98],[.49,1],[.37,1],[.31,.83]],c,t,18,.17,.032);
    round(x,y+.84*h,z,r*.362,.008,0x1c0e0b,0);
  }
  function teashop() {
    for(let s of signs){
      vase(1.081*s,.87,.325,.188,.55);
      vase(1.066*s,.87,.668,.134,.337,0,0x48a793);
      vase(1.04*s,0,-.461,.293,.806);
      vase(.646*s,0,-.641,.153,.461,0,0xb56d38);
      for(let i=0;i<3;i++) tray(.694*s,.88+i*.04,.351,.207,white,3);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)tray((.374+i*.205)*s,.88,.595+.17*j,.085,cream,3,.091);
      for(let i=0;i<2;i++)vase(.225*s,.872,.338+i*.186,.085,.204,0,0xac4a24);
    }
    dot(0,1.011,.584,.182,.137,.18,0x92c4ac,0,16);
    shade(0,.872,.584,.51,.411);
    round(0,1.144,.584,.076,.044,0x97cfc3,0,.116);
    dot(0,1.188,.584,.034,.043,.034,0xa7ddc6);
    rod([-.13,1,.581],[-.271,1.17,.582],.036,0x8dbfad,0);
    for(let i=0;i<12;i++){
      const P=k=>[.164*cos(k*PI/12),1.023+.252*sin(k*PI/12),.584];
      rod(P(i),P(i+1),.013,dark,1,5);
    }
    steam.push([-.27,1.166,.58,.37]);
  }
  function lamps() {
    const colors=[0xff3c16,0xfd9648,0xffeeab,0xff613b,0xffb128];
    for(let i=0;i<6;i++)lamp((i-2.5)*.462,1.83+.122*cos(i*1.59),-.645,2.243,1.24,colors[i%5],i%2);
    for(let i=0;i<5;i++){
      const x=(i-2)*.485;
      const z=.461;
      shade(x,.872,z,.397);
      round(x,.957,z,.069,.17,dark,1,.152);
      round(x,1.046,z,.081,.016,gold,0);
      lamp(x,1.244,z,1.467,.937,colors[(i+3)%5],1);
      for(let j=0;j<=10;j++){
        const P=k=>[x+.091*cos(k*PI/10),1.411+.14*sin(k*PI/10),z];
        rod(P(j),P(j+1),.005,rim,0,4);
      }
    }
    for(let j=0;j<7;j++){
      const x=(j-3)*.323,z=.728;
      shade(x,.871,z,.147);
      round(x,.917,z,.02,.158,dark,1,.049,8,[-.5,0,0]);
      dot(x,1.088,z-.029,.136,.14,.01,cream,9,12,0,[-.23,.22,0]);
    }
  }
  function cloth() {
    const alongZ=[PI/2,0,0];
    for(const d of signs){
      shade(d*.689,.871,.482,1.181,.836);
      for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){
        const x=d*(.364+i*.226+j*.113),y=.988+.196*j;
        round(x,y,.462,.113,.734,white,4+(i+j+(d+1))%4,.113,16,alongZ);
        round(x,y,.83,.077,.012,cream,0,.077,14,alongZ);
        round(x,y,.84,.031,.016,dark,1,.031,12,alongZ);
      }
    }
    for(let i=0;i<3;i++)box(0,.932+i*.106,.487,.437,.107,.734,white,7-i);
    for(const d of signs) {
      shade(d*.842,.014,-.646,.698);
      round(d*.842,.29,-.646,.174,.58,wood,1,.15);
      for(const y of [.054,.494])round(d*.842,y,-.646,.18,.043,rim);
      round(d*.842,.581,-.646,.16,.012,dark,0);
      within(d*.884,.52,-.646,[0,0,-d*.27],()=>{
      round(0,.534,0,.016,1.29,wood);
      const P=(u,v)=>[.457*u*cos(v*TAU),1.13-.22*pow(u,1.35),.457*u*sin(v*TAU)];
      add(grid(7,22,P),new T.Matrix4(),white,d>0?4:9,.06);
      for(let i=0;i<22;i++){
        for(let k=0;k<3;k++)rod(P(k/3,i/22),P((k+1)/3,i/22),.005,rim,0,4);
        rod(P(1,i/22),P(1,(i+1)/22),.009,dark,0,4);
      }
      round(0,1.158,0,.04,.074,gold,0,.068);
      });
    }
  }
  function palanquin() {
    box(0,.326,0,1.332,.163,1.475,lacquer,4);
    box(0,.418,0,1.352,.034,1.494,gold,1);
    box(0,.447,0,1.293,.036,1.431,lacquer,4);
    box(0,.564,-.378,.99,.21,.511,dark,4);
    dot(0,.69,-.378,.493,.069,.288,white,4,16);
    box(0,1.135,-.643,1.205,1.328,.055,white,10);
    for(const s of signs){
      round(s*.542,.262,0,.047,3.518,lacquer,1,.047,14,[PI/2,0,0]);
      for(const d of signs) {
        const x=s*.586,z=d*.673;
        shade(x,.014,z,.446);
        round(s*.542,.262,d*1.724,.05,.138,gold,0,.05,12,[PI/2,0,0]);
        for(let j=0;j<3;j++)round(s*.542,.262,d*(1.61-.058*j),.05,.024,rim,1,.05,12,[PI/2,0,0]);
        round(x,.977,z,.047,1.894,lacquer,1,.047);
        for(let y of [.054,.212,.451,.769,1.704,1.842]){
          round(x,y,z,.064,.051,gold,0,.064,10);
          round(x,y+.031,z,.065,.013,dark,0,.065,10);
        }
        // Gathered silk drapes with corrugated hems.
        add(grid(24,15,(i,j)=>{
          const sweep=.094+.295*pow(abs(j-.43),1.46);
          return [s*(.536-i*sweep),.489+j*1.339,(.633+.027*sin(i*TAU*5)+.046*sin(j*PI*2))*d];
        }),new T.Matrix4(),white,4,.071);
        box(x*.84,1.056,d*.644,.145,.063,.044,gold,1);
        lamp(.705*s,1.634,.768*d,1.923,.575,0xff8329,1);
      }
      box(.584*s,.596,0,.069,.202,1.297,white,4);
      for(const y of [.499,.697,.834,1.791]){
        box(.584*s,y,0,.087,.044,1.296,lacquer,1);
        box(.584*s,y+.025,0,.088,.012,1.299,gold,0);
      }
      for(let k=-5;k<=5;k++)box(.584*s,.77,k*.115,.029,.116,.029,gold,1);
      box(0,1.837,.654*s,1.206,.125,.095,white,4);
    }
    for(let i=0;i<4;i++)within(0,0,0,[0,i*PI/2,0],()=>{
      const w=i%2?.849:.775,d=i%2?.775:.849;
      const P=(u,v)=>{
        const x=2*u-1;
        return [x*w*(1-.77*v),1.93+.374*v*v+.098*pow(abs(x),4)*(1-v),d*(1-.77*v)];
      };
      add(grid(22,12,P),new T.Matrix4(),white,10,.075);
      for(let j=0;j<16;j++){
        rod(P(j/16,0),P((j+1)/16,0),.024,gold,0,6);
        rod(P(0,j/16),P(0,(j+1)/16),.025,gold,0,6);
        const [x,y,z]=P((j+.5)/16,0);
        round(x,y-.076,z,.005,.135,j%2?gold:lacquer,0,.016,6);
        dot(x,y-.144,z,.013,.019,.013,gold,0,6);
      }
      const [x,y,z]=P(0,0);
      rod([x,y,z],[x*1.035,y+.083,z*1.035],.019,gold,0);
      dot(x*1.035,y+.081,z*1.035,.031,.045,.031,gold);
    });
    box(0,2.304,0,.384,.041,.412,lacquer);
    lathe(0,2.321,0,.181,.327,[[1,0],[.94,.115],[.51,.19],[.283,.39],[.56,.52],[.32,.726],[.07,1]],gold);
    dot(0,2.527,0,.095,.078,.095,lacquer,4);
  }
  if(kind===5)palanquin();
  else {
    counter();canopy();[steamers,sweets,teashop,lamps,cloth][kind]();
  }
  const geo=new T.BufferGeometry();
  for(const [name,list,size] of [['position',pos,3],['normal',norm,3],['color',col,3],['uv',uv,2],['finish',finish,2]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(list,size));
  }
  geo.setIndex(idx);
  return {geo,steam,ao};
}

function softDisk(smoke=false) {
  const c=document.createElement('canvas'),ctx=c.getContext('2d'),rng=random(57);
  c.width=c.height=128;
  if(smoke) {
    for(let i=0;i<86;i++){
      const x=64+(rng()-.5)*66,y=64+(rng()-.5)*66,r=9+rng()*23;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(255,255,255,.23)');g.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    }
  } else {
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,.93)');g.addColorStop(.52,'rgba(255,255,255,.59)');g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  }
  return new T.CanvasTexture(c);
}

export function makeMarket(scene,stalls,chair) {
  const material=marketMaterial(),models=new Map(), plumes=[];
  const shadowMat=new T.MeshBasicMaterial({transparent:true,color:0x210e08,map:softDisk(),depthWrite:false,opacity:.9});
  const all=chair?[...stalls,{...chair,kind:5}]:stalls;
  if(!all.length)return ()=>{};
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(),shadowMat,all.length*48);
  let countShadow=0;
  const temp=new T.Object3D();
  const rng=random(99);
  all.forEach(({x,z,yaw=0,kind=0},i)=>{
    if(!models.has(kind))models.set(kind,model(kind));
    const {geo,steam,ao}=models.get(kind);
    const mesh=new T.Mesh(geo,material);
    mesh.name=['汤饼','蜜饯','茗茶','花灯','云锦','花轿'][kind];
    mesh.position.set(x,0,z);mesh.rotation.y=yaw;
    mesh.receiveShadow=true;
    scene.add(mesh);
    const sedan=kind===5, offset=sedan?0:.35;
    temp.position.set(x+offset*sin(yaw),.014,z+offset*cos(yaw));
    temp.rotation.set(-PI/2,yaw,0,'YXZ');
    temp.scale.set(sedan?2.39:4.33,sedan?2.517:2.297,1);temp.updateMatrix();
    shadows.setMatrixAt(countShadow++,temp.matrix);
    mesh.updateMatrixWorld();
    for(const [u,v,w,s,d] of ao){
      temp.position.set(u,v,w).applyMatrix4(mesh.matrixWorld);
      temp.scale.set(s,d,1);temp.updateMatrix();shadows.setMatrixAt(countShadow++,temp.matrix);
    }
    for(const [a,b,c,s] of steam){
      plumes.push({origin:mesh.localToWorld(vec(a,b,c)),s,phase:rng()*TAU});
    }
  });
  shadows.count=countShadow;shadows.name='市集接地阴影';scene.add(shadows);
  if(!plumes.length)return ()=>{};
  const puffMat = new T.MeshBasicMaterial({
    map:softDisk(true),color:0xffedcf,transparent:true,depthWrite:false,opacity:.52,blending:T.NormalBlending
  });
  puffMat.onBeforeCompile=p=>{
    p.vertexShader='attribute float density; varying float vDensity;\n'+p.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvDensity=density;');
    p.fragmentShader='varying float vDensity;\n'+p.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a*=vDensity;');
  };
  const count=14, n=plumes.length*count;
  const smoke=new T.InstancedMesh(new T.PlaneGeometry(),puffMat,n);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(n),1);
  smoke.geometry.setAttribute('density',alpha);smoke.frustumCulled=false;
  smoke.name='炊烟';smoke.renderOrder=1;scene.add(smoke);
  return (time,camera)=>{
    let index=0;
    for(const {origin,s,phase} of plumes){
      if(camera.position.distanceToSquared(origin)>58*58) continue;
      for(let j=0;j<count;j++) {
        const age=(time*.292+phase+j/count)%1;
        const theta=time*1.19+j*2.617+phase;
        const size=.15+age*1.18*s;
        temp.position.copy(origin);
        temp.position.x+=s*age*(sin(time*1.27-4*age+phase)*.17+sin(theta)*.18+age*.45);
        temp.position.z+=s*age*.17*cos(theta);
        temp.position.y+=age*2.95*s;
        temp.quaternion.copy(camera.quaternion);
        temp.rotateZ(theta*.51); temp.scale.setScalar(size);temp.updateMatrix();
        smoke.setMatrixAt(index,temp.matrix);
        alpha.setX(index,min(1,age*13)*pow(1-age,1.16)*(.64+s*.64));index++;
      }
    }
    smoke.count=index;alpha.needsUpdate=true;
    smoke.instanceMatrix.needsUpdate=true;
  };
}

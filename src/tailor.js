import * as T from 'three';

// All lengths in metres, +Z forward. Section tables are artist-editable.
// Geometry is compiled once per costume and LOD, shared by its wearers.
const {sin,cos,exp,min,max,abs,PI,sqrt,atan2,hypot}=Math;
const tau=2*PI, sq=x=>x*x, sat=x=>min(1,max(0,x)), vec=(...v)=>new T.Vector3(...v);
const skirt=1,jacket=2,sash=3,skin=4,light=5;
const hairDark=0x1e1621, inkDark=0x2d1d26, jet=0x151118, gold=0xe8b25a, bronze=0x966035;
const ivory=0xfff0d2, jade=0x7ec4b0, red=0xb8303b, pearl=0xfff3d8;
const hairSilver=0x8d888c, inkSilver=0x6f6a6f, turbanTint=0xd8c39b;

// 0..10 keep original semantic indices for full compatibility with life.js;
// 11..14 add distinct age/occupation/regional archetypes for crowd variety.
export const styles=[
 {lady:1,bun:1,fan:1},                                  // 0: 团扇仕女 (高髻)
 {lady:1,bun:2,lantern:1},                              // 1: 提灯仕女 (双环望仙髻)
 {lady:1,bun:0},                                        // 2: 大家闺秀 (优雅发髻)
 {lady:1,bun:3,child:1},                                // 3: 双丫髻女童
 {bun:1},                                               // 4: 青年书生/商客 (束发玉冠)
 {cap:1,beard:1},                                       // 5: 中年儒士/文官 (幞头短髯)
 {cap:1,lantern:1},                                     // 6: 提灯公子 (幞头无须)
 {bun:2,child:1},                                       // 7: 总角男童
 {bun:0,beard:1,broad:1},                               // 8: 豪爽壮汉/商贾 (阔肩浓须)
 {lady:1,bun:2,shawl:1},                                // 9: 披帛贵女
 {child:1,bun:1,band:1},                                // 10: 红带奔跑男童
 {elder:1,cap:1,beard:1,longBeard:1},                   // 11: 银发长者 (花白长髯+幞头)
 {vendorApron:1,band:1,broad:1},                        // 12: 市井摊贩 (头巾+肩巾+利落围裙)
 {lady:1,bun:2,fan:1,youth:1},                          // 13: 花钿娇俏少女 (轻盈团扇)
 {merchant:1,beard:1,broad:1,turban:1}                  // 14: 西域胡商 (毡帽缠头+浓密卷须)
];

export const joints={
 hips:0, chest:1, head:2, robe:3, shoulder:4, elbow:6, wrist:8,
 thigh:10, knee:12, ankle:14, prop:16, hanging:17, count:18
};
const {hips,chest,head,robe,shoulder,elbow,wrist,thigh,knee,ankle,prop,hanging}=joints;

export function fit({lady,child,broad}) {
 return {
   sx:child?.148:lady?.154:broad?.202:.192,
   sy:child?1.305:lady?1.305:1.318,
   ey:child?1.045:lady?1.018:1.018,
   wy:child?.818:lady?.766:.756
 };
}

const colors=new Map();
function tint(id) {
 if(!colors.has(id))colors.set(id,new T.Color(id));
 return colors.get(id);
}
function interp(rows,t) {
 const i=min(rows.length-2,Math.floor(t)),a=rows[max(i-1,0)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
 const u=t-i;
 return b.map((x,j)=>x+u*.5*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(-a[j]+3*x-3*c[j]+d[j]))));
}
function soften(rows,n) {
 if(n===1)return rows;
 return Array.from({length:(rows.length-1)*n+1},(_,i)=>interp(rows,i/n));
}

export function tailor(style,near) {
 const {lady,child,bun,cap,beard,longBeard,lantern,fan,shawl,band,elder,broad,vendorApron,youth,merchant,turban}=style;
 const {sx,sy,ey,wy}=fit(style);
 const hair=elder?hairSilver:hairDark;
 const ink=elder?inkSilver:inkDark;
 const browCol=elder?0x777176:inkDark;
 const p=[],c=[],uv=[],idx=[],cloth=[],weights=[];
 const fine=near?22:8,mid=near?14:6,low=near?8:4;
 let bone=chest,second=chest,blend=0,feature=0;
 const rig=(a,b=a,w=0)=>{bone=a;second=b;blend=w};

 // cloth.z adjusts roughness: negative = more matte (skin), positive = glossier (gold/hair/eye)
 const v=(x,y,z,paint,shade=1,u=0,t=0,emb=0,gloss=null)=>{
   p.push(x,y,z);
   const dye=paint<=light;
   if(dye)c.push(shade,shade,shade);
   else{const a=tint(paint);c.push(a.r*shade,a.g*shade,a.b*shade)}
   uv.push(u,t);
   weights.push(bone,second,blend,feature);
   const g=gloss!==null?gloss:(paint===gold?.52:paint===hair||paint===ink?.22:paint===skin?-.06:0);
   cloth.push(dye?paint:0,emb,g);
 };

 // Periodic cross sections or an open grid oriented along (u,v).
 function grid(n,m,sample,closed=true) {
   const start=p.length/3,den=closed?n:n-1;
   for(let i=0;i<m;i++)for(let j=0;j<n;j++){
     sample(i,j,tau*j/den,j/den);
     if(!i||(!closed&&j===n-1))continue;
     const a=start+(i-1)*n+j,b=start+(i-1)*n+(j+1)%n;
     idx.push(a,b,a+n,a+n,b,b+n);
   }
 }
 function gem(x,y,z,rx,ry,rz,color,n=low,m=near?5:3,bank=0,tilt=0,gloss=null) {
   const ca=cos(bank),sa=sin(bank),ct=cos(tilt),st=sin(tilt);
   grid(n,m+1,(i,j,a)=>{
     const t=PI*(i/m-.5)*.999, X=rx*sin(a)*cos(t),Y=ry*sin(t),Z=rz*cos(a)*cos(t);
     const h=ct*Y-st*Z;
     v(x+X*ca-h*sa,y+X*sa+h*ca,z+st*Y+ct*Z,color,.89+.11*sin(t),0,0,0,gloss);
   });
 }
 // y, width, depth, centre z, centre x, local occlusion
 function loft(rows,color,n=mid,smooth=1,shape=null) {
   const path=soften(rows,near?smooth:1);
   grid(n,path.length,(i,j,a,u)=>{
     const [y,w,d,z=0,x=0,k=1]=path[i];
     if(shape)shape(y,w,d,z,x,k,a,u);
     else v(x+w*sin(a),y,z+d*cos(a),color,k);
   });
 }
 function strip(rows,color,bright=1,gloss=null){
   const at=p.length/3;
   rows.forEach(([x,y,z,dx,dy=0,dz=0],i)=>{
     v(x-dx,y-dy,z-dz,color,.78,0,0,0,gloss);
     v(x+dx,y+dy,z+dz,color,bright,0,0,0,gloss);
     const b=at+2*i;
     if(i)idx.push(b-2,b-1,b,b,b-1,b+1);
   });
 }
 // Swept profile with a parallel transported frame and varying radius.
 function line(rows,r,color,n=near?5:3,smooth=1,gloss=null) {
   const points=soften(rows,near?smooth:1),axis=points.map(q=>vec(...q));
   const b=vec(0,0,1),a=vec(),d=vec(),q=vec();
   grid(n,points.length,(i,j,t)=>{
     if(!j){
       d.subVectors(axis[min(i+1,points.length-1)],axis[max(i-1,0)]).normalize();
       if(abs(b.dot(d))>.995)abs(d.y)>.95?b.set(1,0,0):b.set(0,1,0);
       a.crossVectors(b,d).normalize();b.crossVectors(d,a).normalize();
     }
     const [, , ,radius=r,h=radius]=points[i];
     q.copy(axis[i]).addScaledVector(a,radius*cos(t)).addScaledVector(b,-h*sin(t));
     v(q.x,q.y,q.z,color,.89+.105*sin(t),0,0,0,gloss);
   });
 }
 function blossom(x,y,z,r,paint=red,count=5){
   if(near)for(let i=0;i<count;i++){
     const a=i*tau/count;
     gem(x-r*.59*sin(a),y+r*.59*cos(a),z,.32*r,.50*r,.2*r,paint,6,4,a,-.36);
   }
   gem(x,y,z+.16*r,.28*r,.28*r,.22*r,gold);
 }

 // ==========================================================================
 // 1. SCULPTED CRANIOFACIAL HEAD, STEREO EYES, NOSE, LIPS, EARS & HAIR
 // ==========================================================================
 rig(head);
 const man=!lady&&!child, kid=!!child;
 // Refined head-to-body scale: taller heroic adult proportions, cute non-bobblehead child
 const scale=kid?1.11:man?(broad?.96:.945):(youth?.925:.935);
 const jawW=kid?.073:man?(broad?.076:.072):.065;
 const chinW=kid?.048:man?.045:.039;
 const cheekW=kid?.084:man?.082:.077;

 const face=[
   [1.414,.005,.012,.050,.68],
   [1.421,chinW*.84,.034,.048,.84],
   [1.434,chinW*1.26,.058,.035,.93],
   [1.454,jawW,.080,.019,.97],
   [1.480,cheekW,.092,.011,.99],
   [1.508,cheekW*1.02,.098,.006,1.0],
   [1.535,cheekW*1.01,.100,.004,1.0],
   [1.562,cheekW*.99,.103,.002,.98],
   [1.596,cheekW*.98,.104,.001,.91],
   [1.628,cheekW*.90,.092,0,.70],
   [1.658,.056,.066,-.002,.56],
   [1.671,.003,.006,-.002,.46]
 ];
 const base=soften(face,near?4:1);
 const eyeY=kid?1.510:1.524, eyeX=man?.0335:kid?.0325:.032;
 const noseTipY=eyeY-(kid?.029:man?.035:.032);
 const lipY=kid?1.462:1.460;

 // Sculpted anatomical relief: real eye orbits, brow ridge, cheekbones,
 // nose bridge/tip/alae, philtrum, lips cushion, mentolabial sulcus & chin.
 function depth(x,y,[,rx,rz,oz]){
   const X=abs(x),f=(cx,cy,w,h)=>exp(-sq((X-cx)/w)-sq((y-cy)/h));
   const temple=-.0055*f(.074,eyeY+.018,.018,.024);
   const browRidge=(man?.0055:elder?.005:.0032)*f(.032,eyeY+.021,.026,.009);
   const orbit=-(man||merchant?.0105:kid?.0072:.0088)*f(eyeX,eyeY-.001,.021,.013);
   const malar=(kid?.0085:lady?.0072:.0065)*f(.046,eyeY-.022,.024,.020);
   const noseBridge=(kid?.0075:merchant?.018:man?.0145:.0115)*f(0,eyeY-.013,.0085,.023);
   const noseTip=(kid?.016:merchant?.031:man?.0275:.0225)*f(0,noseTipY,.0105,.0095);
   const noseAlae=(kid?.0075:man?.0105:.0085)*f(.0115,noseTipY-.002,.0075,.0065);
   const noseUnder=-.0055*f(0,noseTipY-.011,.013,.0045);
   const philtrum=-.0022*f(0,lipY+.012,.0042,.006);
   const mouthMound=.0075*f(0,lipY,.024,.013);
   const chinDip=-.0042*f(0,lipY-.014,.017,.0055);
   const chinPad=(man?.0065:kid?.0045:.0052)*f(0,1.434,.017,.011);
   const nasolabial=elder?-.0032*f(.024,lipY+.014,.006,.016):0;
   return oz+rz*sqrt(max(0,1-sq(x/rx)))+temple+browRidge+orbit+malar+noseBridge+noseTip+noseAlae+noseUnder+philtrum+mouthMound+chinDip+chinPad+nasolabial;
 }
 function skinZ(x,y){
   let i=1;while(i<face.length-1&&face[i][0]<y)i++;
   return depth(x,y,interp(face,i-1+sat((y-face[i-1][0])/(face[i][0]-face[i-1][0]))));
 }

 // Higher horizontal density in the central face for crisp nose/orbit/mouth normals
 grid(near?96:16,base.length,(i,j,a)=>{
   const [,rx,rz,oz,h]=base[i],y=base[i][0],b=a-.58*sin(a),x=rx*sin(b);
   const front=cos(b)>0,z=front?depth(x,y,base[i]):oz+rz*cos(b);
   v(x,y,z,skin,h);
   if(front) {
     const X=abs(x);
     // Soft, natural cosmetic & anatomical shading (warm peach cheeks, subtle orbit AO, nose bridge highlight)
     const blush=exp(-sq((X-.047)/.024)-sq((y-(eyeY-.022))/.017))*(kid?.34:lady?.32:man?.10:.14);
     const orbitAO=exp(-sq((X-eyeX)/.022)-sq((y-eyeY)/.012))*(man||merchant?.24:.18);
     const noseShadow=exp(-sq(x/.014)-sq((y-(noseTipY-.009))/.0055))*.26;
     const nostrilSide=exp(-sq((X-.014)/.007)-sq((y-(noseTipY-.003))/.006))*.14;
     const chinAO=exp(-sq(x/.024)-sq((y-(lipY-.014))/.0065))*.09;
     const jawAO=exp(-sq((y-1.418)/.012))*.09;
     const tZone=exp(-sq(x/.011)-sq((y-(eyeY-.012))/.028))*.065+exp(-sq(x/.026)-sq((y-1.568)/.018))*.04;
     const crease=elder?exp(-sq((X-.024)/.0055)-sq((y-(lipY+.014))/.015))*.16:0;
     const ao=orbitAO+noseShadow+nostrilSide+chinAO+jawAO+crease;
     const rIdx=c.length-3;
     c[rIdx]  =sat(c[rIdx]  *(1-.34*ao+tZone)+blush*.08);
     c[rIdx+1]=sat(c[rIdx+1]*(1-.46*ao-blush*.34+tZone*.85));
     c[rIdx+2]=sat(c[rIdx+2]*(1-.50*ao-blush*.44+tZone*.75));
   }
 });

 function stroke(points,paint,dz=.002,gloss=null) {
   strip(points.map(([x,y,w])=>[x,y,skinZ(x,y)+dz,0,w]),paint,1,gloss);
 }

 // Stereo sculpted ears, 3D seated eyeballs + eyelids + eyelashes + brows + nostrils
 for(const s of [-1,1]){
   const earX=(cheekW+.003)*s;
   gem(earX,1.504,-.005,.012,.025,.015,skin,mid,near?6:3,s*.08,-.05);
   if(near){
     gem(earX+.004*s,1.507,.003,.0055,.013,.005,0xb87262,low,4);
     line([[earX+.003*s,1.491,.004,.0032],[earX+.010*s,1.512,.002,.0034],[earX+.004*s,1.527,.002,.003],[earX-.002*s,1.518,.006,.0024]],.003,skin,5,2);
     if(lady&&!child){
       gem(earX+.006*s,1.482,.005,.0045,.0045,.004,gold);
       line([[earX+.006*s,1.480,.005],[earX+.010*s,1.458,.010]],.0013,gold);
       gem(earX+.010*s,1.458,.010,.0045,.0075,.0045,jade);
       gem(earX+.009*s,1.448,.010,.003,.003,.003,pearl);
     }
     // Subtle nostril recesses under the nose alae
     const ny=noseTipY-.0055;
     gem(s*.0068,ny,skinZ(s*.0068,ny)-.0005,.0032,.0017,.002,0x6e3734,6,3,s*.25);
   }

   // Eye dimensions: refined classical Chinese eye proportions (almond for adults, bright round for kids)
   const w=kid?.0165:man?.0155:.0165;
   const h=kid?.0086:man?.0055:.0066;
   const tilt=lady?.0026:kid?.0012:.0016;
   const eyepoint=u=>[s*(eyeX+w*u),eyeY+tilt*u];
   const arcTop=u=>Math.pow(max(0,1-u*u),.68);
   const arcBot=u=>Math.pow(max(0,1-u*u),.82);

   // Upper lash line contour
   const lid=Array.from({length:near?17:5},(_,j)=>{
     const u=j/(near?8:2)-1,[x,y]=eyepoint(u);
     return [x,y+arcTop(u)*h*1.08,.0008+arcTop(u)*(lady?.00145:kid?.0013:.0011)];
   });
   const botLid=Array.from({length:near?15:5},(_,j)=>{
     const u=j/(near?7:2)-1,[x,y]=eyepoint(u);
     return [x,y-arcBot(u)*h*.78,.0004+arcBot(u)*.00045];
   });

   feature=1;
   if(near){
     // Curved 3D sclera seated inside the orbit with subtle top-lid shadow gradient
     grid(21,9,(i,j,a,t)=>{
       const u=2*t-1, [x,Y]=eyepoint(u);
       const vFrac=i/8;
       const yTop=Y+arcTop(u)*h*1.05, yBot=Y-arcBot(u)*h*.78;
       const y=yBot+(yTop-yBot)*vFrac;
       const bulge=.0042*sqrt(max(0,1-u*u*.82))*(.5+.5*sin(PI*vFrac));
       const lidShadow=1-.24*powSmooth(vFrac,.65,1)-.12*abs(u);
       v(x,y,skinZ(x,y)+.0016+bulge,0xf7ece0,lidShadow,0,0,0,.45);
     },false);

     // Inner corner tear duct (caruncle) for natural realism
     const [cx,cy]=eyepoint(-.94);
     gem(cx,cy-.0004,skinZ(cx,cy)+.0028,.0022,.0016,.0012,0xd3887b,6,3);

     // Layered iris with dark limbal ring, warm chestnut gradient, deep pupil & dual catchlights
     const R=min(h*1.06,w*.56);
     const irisX=(eyeX-.04*w)*s, irisY=eyeY+.0003;
     grid(17,10,(i,j,a,t)=>{
       const q=2*t-1, rNorm=i/9;
       const u=q*R/w-.04, [x,Y]=eyepoint(u);
       const yLim=sqrt(max(0,1-q*q));
       const y=Y+h*.08+R*(rNorm*2-1)*yLim*.96;
       const rad=hypot(q, (rNorm*2-1)*yLim);
       const irisCol=rad>.80?0x1a1110:rad>.42?0x4d2a1b:0x6e3d26;
       const shade=rad>.80?.68:(.82+.22*(1-rNorm));
       v(x,y,skinZ(x,y)+.0056+.0014*sqrt(max(0,1-rad*rad)),irisCol,shade,0,0,0,.68);
     },false);
     // Crisp dark pupil
     gem(irisX,irisY,skinZ(irisX,irisY)+.0068,R*.44,R*.48,.0011,jet,12,5,0,0,.78);
     // Dual glossy catchlights (primary upper-left + tiny secondary lower-right)
     gem(irisX-.0024,irisY+.0022,skinZ(irisX-.0024,irisY+.0022)+.0079,.0017,.0017,.0008,0xffffff,8,4,0,0,.85);
     gem(irisX+.0018,irisY-.0016,skinZ(irisX+.0018,irisY-.0016)+.0077,.00075,.00075,.0006,0xfff3de,6,3,0,0,.85);

     // Sculpted upper eyelid fold (double eyelid crease) & soft lower rim
     stroke(lid.map(([x,y,rw])=>[x,y+.0032+.0008*sin(PI*(abs(x)-eyeX+w)/(2*w)),rw*.46]),0x9f6353,.0028);
     stroke(botLid,0x9e5e52,.0034);
     if(lady&&!child) lid.push([s*(eyeX+w*1.12),eyeY+tilt*1.18+.0014,.00025]);
   }
   // Crisp dark lash line sitting on top of the eyeball rim
   stroke(lid,jet,.0062,.35);
   if(!near)gem(s*eyeX,eyeY,skinZ(eyeX,eyeY)+.004,h*1.05,h*1.05,.0015,ink);
   feature=0;

   // Natural tapered eyebrows (sword brows for men, willow-leaf brows for ladies, soft for kids)
   const browW=man?.0042:kid?.0023:.0026;
   const browY=eyeY+(kid?.017:man?.0175:.0185);
   const browPts=man?[
     [.013,browY-.001,browW*.68],[.025,browY+.002,browW],[.041,browY+.005,browW*.92],
     [.054,browY+.0045,browW*.58],[.064,browY+.0005,.0002]
   ]:lady&&!child?[
     [.014,browY-.001,browW*.55],[.026,browY+.003,browW*.95],[.041,browY+.0055,browW*.82],
     [.053,browY+.0035,browW*.48],[.063,browY-.001,.0002]
   ]:[
     [.014,browY,browW*.6],[.026,browY+.0025,browW*.95],[.040,browY+.0035,browW*.8],
     [.052,browY+.0015,browW*.45],[.060,browY-.001,.0002]
   ];
   const curve=soften(browPts,near?3:1);
   stroke(curve.map(([x,y,rw])=>[x*s,y,rw]),browCol,.0022);
 }

 // Sculpted 3D lips with Cupid's bow, fuller lower lip & gentle natural smile corners
 const lipsCol=lady&&!child?(youth?0xc4364a:0xb82b40):child?0xd46a64:elder?0x9d5c54:0xa8584d;
 const lipW=kid?.0155:lady?.0175:.0195;
 for(const lip of [0,1,-1]){
   feature=lip===0?2:lip===1?3:4;
   grid(near?22:7,4,(i,j,a,t)=>{
     const u=t*2-1,x=lipW*u,r=max(0,1-u*u);
     const smile=.0028*u*u;
     const cupid=lip===1?(.0042+.0017*exp(-sq((abs(u)-.28)/.22))-.0011*exp(-sq(u/.14))):.0056;
     const fI=i/3;
     const y=lipY+smile+r*(lip===0?(.00045*(i-1.5)):lip*(.00035+fI*cupid));
     const bulge=lip===0?.0018:(.0026+.0026*r*sin(PI*fI));
     const shade=lip===0?.62:(lip<0?(.96+.16*sin(PI*fI)):(.86+.10*sin(PI*fI)));
     v(x,y,skinZ(x,y)+bulge,lip===0?0x5c222b:lipsCol,shade,lip===0?i-1.5:0,r,0,lip===0?0:.18);
   },false);
 }
 feature=0;

 // Classical Tang floral forehead ornament (花钿) for adult women
 if(lady&&!child&&near){
   const fy=1.558, fz=skinZ(0,fy)+.0018;
   for(const s of [-1,0,1]){
     gem(.0042*s,fy-.0018*abs(s),fz,.0017,.0042,.0009,red,6,4,-s*.48);
   }
   gem(0,fy-.0032,fz+.0004,.0013,.0013,.0008,gold,6,3);
 }

 // Sculpted moustache & beard (short neat beard, long elder beard, or full merchant beard)
 if(beard){
   const bMain=elder?hairSilver:inkDark;
   const bSub=elder?0xb0aaae:0x453035;
   for(const s of [-1,1]){
     line([[s*.001,1.471,.108,.0012],[s*.010,1.472,.108,.0034],[s*.020,1.469,.104,.0038],[s*.032,1.459,.096,.0028],[s*.040,1.452,.090,.0003]],.003,bMain,low,3);
     if(near)for(let i=0;i<4;i++){
       line([[s*.007,1.473+i*.0006,.109],[s*.019,1.470+i*.001,.106],[s*(.030+i*.003),1.458+i*.002,.098-i*.001]],.00075,i===1?bSub:hair,4,2);
     }
   }
   const chinBot=longBeard?1.305:merchant?1.348:1.374;
   loft([
     [chinBot,.0015,.0015,.089],
     [chinBot+.028,longBeard?.015:.014,.006,.090],
     [1.410,merchant?.032:.023,.011,.086],
     [1.430,merchant?.036:.026,.011,.086],
     [1.440,.024,.008,.092],
     [1.446,.008,.004,.098]
   ],hair,mid,2);
   if(near)for(let i=-5;i<=5;i++){
     const spread=abs(i)/5;
     const tipY=chinBot+spread*spread*(longBeard?.052:.024);
     line([[i*.0042,1.438,.098],[i*.0040,(1.438+tipY)*.5,.097],[i*.0026,tipY,.091]],longBeard?.0016:.0011,i%2?bMain:bSub,4,2);
   }
 }

 // Combed crown, soft hairline temples, separate locks & authentic Tang headpieces
 grid(near?40:14,near?14:6,(i,j,a)=>{
   const k=i/(near?13:5),b=k*PI/2,fr=cos(a);
   const start=1.508+.072*fr+.028*fr*fr-.010*abs(sin(3*a))+.012*sin(a);
   const r=cos(b)*(1+.005*sin(19*a+.83*k));
   v(.094*r*sin(a),start+(1.694-start)*sin(b),-.014+.120*r*fr,hair,.76+.20*cos(a*14+k));
 });
 gem(0,1.576,-.048,.095,.120,.096,hair,fine,near?10:5);
 for(const s of [-1,1]){
   // Soft sideburn & temple strands framing the face
   line([[.066*s,1.598,.052,.020],[.078*s,1.570,.034,.014],[.081*s,1.535,.024,.008],[.077*s,1.510,.022,.001]],.013,hair,mid,2);
   if(!cap&&!turban){
     const profile=[
       [.003*s,1.635,.043,.038,.055],[.038*s,1.622,.063,.036,.051],
       [.071*s,1.604,.047,.038,.049],[.085*s,1.582,.013,.024,.046],
       [.088*s,1.565,-.024,.019,.036],[.070*s,1.572,-.075,.021,.019]
     ];
     line(profile,.019,hair,mid,2);
     if(near)for(let j=0;j<7;j++){
       const f=j*.003;
       line([[s*.004,1.617+f,.108-f*.25],[s*.033,1.596+f,.107-f*.1],[s*.071,1.581+f,.084],
        [s*.090,1.550+f,.046],[s*.093,1.544+f,.024]],.00085,j%2?(elder?0xa9a3a8:0x3e2d35):jet,4,2);
     }
   }
   if(lady&&!child)line([[.082*s,1.582,.055,.0038],[.088*s,1.528,.031,.0028],[.080*s,1.489,.030,.0018],[.083*s,1.468,.040,.0001]],.002,hair,low,3);
 }

 if(turban){
   // Central Asian / Hu merchant wrapped turban + peaked felt crown
   loft([[1.582,.106,.122,-.003],[1.612,.118,.134,-.006],[1.648,.116,.132,-.010],[1.678,.098,.112,-.016],[1.724,.058,.066,-.022],[1.745,.003,.003,-.024]],turbanTint,fine,2);
   loft([[1.586,.114,.128,-.004],[1.605,.121,.137,-.005],[1.628,.118,.134,-.007]],sash,fine,2);
   if(near){
     gem(0,1.616,.134,.014,.016,.006,gold,8,4);
     gem(0,1.616,.138,.009,.011,.005,jade,8,4);
   }
 }else if(cap){
   loft([[1.582,.100,.116,-.002],[1.620,.108,.125,-.007],[1.653,.108,.132,-.017],[1.688,.098,.116,-.041],[1.715,.072,.090,-.062],[1.731,.042,.053,-.075],[1.733,.001,.001,-.075]],jet,fine,2);
   loft([[1.582,.103,.120,-.002],[1.589,.106,.122,-.003],[1.616,.111,.127,-.008],[1.620,.109,.126,-.008]],0x373043,fine);
   if(near){
     loft([[1.587,.107,.123,-.003],[1.590,.107,.123,-.003]],bronze,fine);
     gem(0,1.603,.120,.012,.012,.003,gold,8,3);
     gem(0,1.603,.123,.008,.008,.003,jade,8,3);
   }
   for(const s of [-1,1]){
     strip([[s*.030,1.662,-.134,.023],[s*.085,1.574,-.166,.023],[s*.141,1.476,-.170,.018],[s*.154,1.403,-.176,.012]],jet);
   }
 }else if(child&&lady){
   // Double topknot (双丫髻) with wispy bangs
   for(const s of [-1,1]){
     const x=s*.086;
     gem(x,1.663,-.028,.046,.054,.050,hair,mid,near?8:4);
     gem(x,1.648,.009,.030,.011,.021,sash,mid,4,s*.47);
     blossom(x,1.648,.031,.019,ivory);
     strip([[x,1.650,.020,.008],[x*1.48,1.628,.006,.009],[x*1.58,1.582,-.023,.007],[x*1.66,1.552,-.038,.009]],sash);
   }
   // Soft wispy bangs following forehead curvature instead of stiff uniform tubes
   for(let i=-5;i<=5;i++){
     const u=i/5, x0=.052*u, zOff=sqrt(max(0,1-u*u*.72));
     const len=.058+.010*cos(i*1.7)-.012*u*u;
     line([
       [x0*.82,1.622,.072+.022*zOff,.0075],
       [x0*.95,1.592,.084+.022*zOff,.0070],
       [x0*1.04,1.622-len*.72,.085+.021*zOff,.0048],
       [x0*1.08+.003*sin(i),1.622-len,.083+.020*zOff,.0008]
     ],.006,hair,low,2);
   }
 } else {
   const by=bun===2?1.728:1.705,z=bun===1?-.076:-.042,r=lady?.074:.053;
   loft([[by-.063,r*.62,r*.65,z],[by-.026,r*.86,r*.88,z],[by+.013,r,r,z],[by+.054,r*.79,r*.82,z+.009],[by+.069,r*.38,r*.45,z+.014],[by+.070,.001,.001,z+.014]],hair,fine,2);
   loft([[by-.030,r*.94,r*.97,z],[by-.017,r*.99,r*1.01,z]],lady?gold:sash,fine);
   if(lady&&bun!==1){
     for(const s of [-1,1]){
       line([[s*.020,1.655,.020,.026],[s*.058,by+.011,.023,.020],[s*.042,by+.061,.024,.018],[s*.013,by+.060,.040,.016],[0,by+.034,.030,.021]],.0095,hair,mid,3);
       const X=.096*s;
       blossom(X,1.660,.022,.029,s===1?red:ivory);
       if(near){
         blossom(X*.67,1.670,.040,.016,ivory);
         for(let j=0;j<2;j++){
           const x=X*(1.14+.09*j),end=1.558+j*.023;
           line([[X,1.660,.022],[x,end,.025]],.0011,gold,3);
           for(let k=0;k<3;k++)gem(x,end+.008*k,.025,.003,.003,.003,pearl,5,3);
           gem(x,end-.011,.025,.005,.01,.005,jade);
         }
       }
     }
   }
   if(lady&&bun===1){
     line([[-.112,1.659,.011],[-.050,1.659,.057],[.056,1.684,.033],[.110,1.704,-.050]],.0038,gold);
     blossom(-.077,1.652,.045,.041,red,7);
     blossom(-.026,1.672,.063,.023,ivory,6);
     for(let j=0;j<3;j++){
       const x=-.104-j*.006,y=1.519+.016*j;
       line([[-.090,1.647,.046],[x,1.606,.055],[x,y,.056]],.0013,gold);
       gem(x,y,.056,.005,.008,.005,jade);
     }
   }
   if(band){
     loft([[1.574,.110,.132,-.015],[1.606,.111,.134,-.015]],sash,fine);
     loft([[1.590,.112,.135,-.015],[1.595,.112,.135,-.015]],gold,fine);
     for(const s of [-1,1])strip([[.028,1.588,-.144,.013],[s*.072,1.530,-.168,.013],[s*.108,1.446,-.202,.008]],sash);
   }
   line([[-r*1.42,by-.028,z],[r*1.66,by+.021,z]],.0034,gold);
   gem(r*1.66,by+.021,z,.0085,.0065,.0085,jade);
 }

 // Apply age/gender head scale around the skull base; preserve eyelid Y for blink shader.
 const headPivotY=1.430;
 for(let i=0;i<p.length;i+=3){
   p[i]*=scale;
   p[i+1]=headPivotY+(p[i+1]-headPivotY)*scale;
   p[i+2]*=scale;
   if(weights[i/3*4+3]===1)uv[i/3*2+1]=headPivotY+(eyeY-headPivotY)*scale;
 }

 // Seamless chin-to-neck transition + collarbone & inner ivory under-collar (eliminates neck gap!)
 rig(head,chest,.45);
 gem(0,1.448,-.005,.060*scale,.038*scale,.068*scale,skin,fine,near?8:4);
 const neckR=kid?.043:man?(broad?.056:.052):.043;
 loft([
   [1.295,neckR+.026,.064,.003,0,.74],
   [1.352,neckR+.006,.054,-.002,0,.90],
   [1.388,neckR,.049,-.005,0,.93],
   [1.426,neckR+.002,.050,-.007,0,.84],
   [1.464,neckR+.010,.060,-.010,0,.64]
 ],skin,mid,2,(y,w,d,z,x,k,a)=>{
   rig(chest,head,sat((y-1.365)/.075));
   v(x+w*sin(a),y,z+d*cos(a),skin,k);
 });

 // ==========================================================================
 // 2. ROBE / RUQUN SKIRT / CHILD TUNIC WITH LEG-FOLLOWING WEIGHTS
 // ==========================================================================
 const silk=lady&&!kid;
 const hem=silk?.056:kid?.675:cap?.295:beard?.380:.338;
 const W0=silk?(shawl?.340:.312):kid?.226:(broad?.282:.268);
 const D0=silk?.278:kid?.202:(broad?.250:.236);
 const belt=silk?1.124:kid?1.012:.972;
 const waist=silk?.148:man?(broad?.184:.172):.150;
 const depth0=silk?.121:man?(broad?.142:.133):.122;

 const baseRows=[
   [hem,W0,D0,-.018,.68],[hem+.092,W0*.956,D0*.940,-.015,.81],
   [hem+(belt-hem)*.46,W0*.80,D0*.79,-.009,.96],
   [hem+(belt-hem)*.77,waist*1.20,depth0*1.20,-.004,1],
   [belt-.070,waist*.976,depth0*.979,0,.90],[belt+.026,waist*.974,depth0,.003,.58]
 ];
 rig(robe);
 const folds=silk?12:kid?8:10,n=near?folds*6:14;
 function atSkirt(y,a,delta=0){
   let q=1;while(q<baseRows.length-1&&baseRows[q][0]<y)q++;
   const [,w,d,z,k]=interp(baseRows,q-1+sat((y-baseRows[q-1][0])/(baseRows[q][0]-baseRows[q-1][0])));
   const t=(y-hem)/(belt-hem);
   const b=a*folds+.52*cos(4*a+1.8*y)+.81*t;
   const f=(near?.90:.23)*(.64*cos(b)+.26*cos(2*b+.6)+.19*sin(3*a-2*t));
   const g=(silk?.019:.013)*f*(1-.65*t);
   return [(w+g+delta)*sin(a),y+.004*sin(4*a+1)*(1-t),z+(d+g+delta)*cos(a),k*(.89+.21*f)];
 }
 function panel(levels,paint,push=0,amount=0){
   grid(n,levels.length,(i,j,a,u)=>{
     const Y=levels[i],[x,y,z,h]=atSkirt(Y,a,push);
     if(kid&&Y<.93){
       // Smooth split-thigh tracking so running child knees never poke through tunic
       const influence=sat((.94-Y)/.24)*sat((abs(x)+.02)/.13)*.92;
       rig(robe,thigh+(x>=0?0:1),influence);
     }else if(!silk&&Y<.85){
       // Smooth thigh tracking across upper & lower robe so adult strides billow hem cleanly
       const influence=sat((.85-Y)/.36)*sat((abs(x)+.02)/.14)*.52;
       rig(robe,thigh+(x>=0?0:1),influence);
     }else{
       rig(robe,chest,sat((Y-belt+.15)/.1));
     }
     v(x,y,z,paint,h,u*folds,(Y-hem)*6,near?amount:0);
   });
 }
 const levels=soften(baseRows,near?3:1).map(r=>r[0]);
 panel(levels,skirt,0,silk?.34:man?.14:.21);
 panel([hem-.001,hem+.02],sash,.002);
 panel([hem+.02,hem+.025],gold,.003);
 if(near){
   panel([hem+.034,hem+.090],sash,.003,.84);
   panel([hem+.090,hem+.094],gold,.004);
   panel([hem+.101,hem+.104],bronze,.003);
   rig(robe);
   loft([[hem-.014,W0*.89,D0*.89,-.019,0,.49],[hem+.088,W0*.81,D0*.81,-.019,0,.4]],sash,fine);
   if(man){
     const seam=levels.map(y=>atSkirt(y,.52+.11*(belt-y),.007).slice(0,3));
     line(seam,.005,sash);
     line(seam.map(([x,y,z])=>[x+.005,y,z-.002]),.0014,gold);
   }
 }

 // ==========================================================================
 // 3. UPPER BODY, COLLAR, BELT & OCCUPATION DETAILS
 // ==========================================================================
 rig(chest);
 const bust=man?(broad?.220:.210):silk?.164:.160;
 const body=[
   [belt-.02,waist*.97,depth0,0,0,.74],[belt+.052,waist*.93,depth0*.97,.001,0,.89],
   [silk?1.196:1.148,bust*.94,silk?.131:.126,.005,0,.99],
   [1.255,bust,silk?.138:.129,.004,0,1],
   [1.314,bust*.99,.116,-.002,0,.98],[1.356,bust*.80,.092,-.003,0,.95],
   [1.379,.096,.076,0,0,.91],[1.394,.068,.064,0,0,.84]
 ];
 const bN=near?40:12;
 loft(body,jacket,bN,3,(y,w,d,z,x,k,a,u)=>{
   const f=.0038*sin(7*a+4*y)+.0028*sin(9*a-14*y)+.0018*cos(6*a+32*y);
   v((w+f)*sin(a),y,z+(d+f)*cos(a),jacket,k*(.96+17*f),u*7,y*6,near?(silk?.25:.18):0);
 });
 function jacketZ(x,y){
   let i=1;while(i<body.length-1&&body[i][0]<y)i++;
   const [,w,d,z]=interp(body,i-1+sat((y-body[i-1][0])/(body[i][0]-body[i-1][0])));
   return z+d*sqrt(max(.001,1-sq(x/w)));
 }

 // Inner under-collar (中衣护领) cleanly bridging neck & outer robe without bulge
 if(!silk){
   loft([
     [1.358,neckR+.022,.064,.003,0,.86],
     [1.384,neckR+.014,.057,.002,0,.95],
     [1.396,neckR+.007,.051,0,0,.91]
   ],ivory,fine);
 }else{
   loft([
     [1.366,neckR+.018,.056,.001,0,.90],
     [1.388,neckR+.010,.051,-.001,0,.94],
     [1.398,neckR+.005,.048,-.002,0,.90]
   ],skin,fine);
 }

 for(const s of [-1,1]){
   const rows=soften([[s*.042,1.390,.012],[s*.066,1.362,.016],[s*.050,1.318,.018],
    [s*.026,1.270,.019],[s*-.004,1.222,.018],...(s===1?[[-.054,1.170,.018],[-.094,max(belt,1.12),.017],...(silk?[]:[[-.118,1.067,.016],[-.130,belt,.015]])]:[])],near?4:1);
   const cover=s===1?.013:.0085;
   function placket(a,b,paint,raise){
     grid(near?6:2,rows.length,(i,j,ang,u)=>{
       const [X,y,r]=rows[i],x=X+s*(a+u*(b-a))*r;
       v(x,y,jacketZ(x,y)+cover+raise,paint,.91+.08*sin(PI*u));
     },false);
   }
   placket(-1.3,1.2,silk?ivory:sash,0);
   placket(.76,1.1,silk?sash:gold,.002);
   if(near)placket(-1.18,-.91,silk?gold:ivory,.002);
 }
 loft([[1.364,.072,.072,.004],[1.387,.067,.065,.003],[1.395,.059,.057,.002]],silk?ivory:sash,fine);

 // Vendor shoulder towel (搭肩汗巾) & practical apron for street stallholders
 if(vendorApron){
   const towel=soften([[.112,1.345,-.092,.038],[.124,1.364,.012,.040],[.118,1.280,.108,.038],[.106,1.160,.136,.036],[.098,1.060,.138,.034]],near?3:1);
   strip(towel,ivory,.96);
   rig(robe,chest,.25);
   grid(near?12:5,6,(i,j,a,u)=>{
     const t=i/5, y=belt-.02-t*.44, ang=(u-.5)*1.45;
     const w=(waist+.022+t*.034), d=(depth0+.024+t*.026);
     v(w*sin(ang),y,d*cos(ang)+.006,ivory,.90-.08*t);
   },false);
   rig(chest);
 }

 const edge=man?.052:.048;
 loft([[belt-edge,waist+.008,depth0+.009,.004,0,.72],[belt,waist+.008,depth0+.013,.005,0,1],[belt+edge,waist+.004,depth0+.01,.005,0,.93]],sash,near?32:12);
 for(const s of [-1,1]){
   const Y=belt+s*(edge-.009);
   loft([[Y-.003,waist+.011,depth0+.014,.005],[Y+.003,waist+.011,depth0+.014,.005]],gold,near?32:12);
   if(!silk&&near)for(let j=1;j<=4;j++){
     const a=s*j*.51;
     gem(sin(a)*(waist+.009),belt,.005+cos(a)*(depth0+.014),.013,.019,.011,bronze);
     gem(sin(a)*(waist+.017),belt,.005+cos(a)*(depth0+.022),.006,.007,.005,gold);
   }
 }
 const bd=depth0+.021;
 gem(0,belt,bd,.034,.028,.013,gold,mid);
 gem(0,belt,bd+.009,.022,.018,.008,jade,mid);
 if(silk){
   for(const s of [-1,1]){
     line([[s*.004,belt,.155,.009],[s*.056,belt+.024,.145,.013],[s*.080,belt+.011,.142,.015],[s*.046,belt-.003,.157,.014],[s*.020,belt-.003,.158,.01]],.011,sash,low,2);
     rig(robe);
     const path=soften([[s*.018,belt,.167,.016],[s*.055,belt-.106,.169,.022],[s*.030,.836,.196,.021],[s*.075,.627,.225,.019],[s*.084,.49+s*.061,.249,.016]],near?3:1);
     strip(path,sash);
     if(near)line(path.map(([x,y,z,w])=>[x+w*s,y,z]),.0015,gold,3);
   }
 } else if(near){
   rig(robe);
   const X=waist*.65;
   line([[X,belt,.13],[X+.015,belt-.081,.139],[X+.019,belt-.114,.14]],.004,bronze);
   gem(X+.018,belt-.14,.139,.025,.031,.014,gold);
   gem(X+.018,belt-.14,.148,.019,.024,.011,jade);
   loft([[belt-.252,.01,.011,.15,X+.021],[belt-.184,.006,.006,.148,X+.019],[belt-.173,.008,.008,.14,X+.018]],red,low);
 }

 // ==========================================================================
 // 4. FULL ANATOMICAL LEGS (THIGH + KNEE + CALF + SHOE) & HANDS
 // ==========================================================================
 for(const s of [-1,1]){
   const k=s>0?0:1, x=s*(kid?.082:.09);
   feature=0; // No post-skinning shader squash hacks!

   // Full thigh & knee trousers ONLY for kids (short tunic exposes legs);
   // Adult robed figures have closed robes down to hem=0.295..0.380, so omitting hidden upper-thigh
   // geometry makes thigh/knee clipping through long robes 100% impossible!
   if(!silk){
     const trouserCol=kid?(lady?0x61334a:0x34374c):0x26202a;
     const tr=kid?.066:(broad?.076:.071);
     if(kid){
       const thighRows=[
         [.385,tr*.80,tr*.84,0,x,.64],
         [.435,tr*.88,tr*.92,.004,x,.76],
         [.471,tr*.91,tr*.96,.006,x,.82],
         [.520,tr*.96,tr*1.00,.002,x,.80],
         [.640,tr*1.02,tr*1.04,0,x,.74],
         [.780,tr*1.04,tr*1.06,-.003,x,.66],
         [.890,tr*.96,tr*.98,0,x,.54]
       ];
       loft(thighRows,trouserCol,mid,2,(y,w,d,z,X,h,a)=>{
         rig(thigh+k,knee+k,sat((.535-y)/.13));
         v(X+w*sin(a),y,z+d*cos(a),trouserCol,h);
       });
     }

     // Sculpted calf & boot shaft with smooth knee-to-ankle blend (capped neatly inside adult robe hem)
     const cr=kid?.052:.058;
     const bootTop=kid?.452:min(.415,hem+.085);
     const bootRows=[
       [.088,cr*.78,cr*.88,0,x,.68],
       [.145,cr*.86,cr*.94,-.002,x,.86],
       [.225,cr*.94,cr*.96,-.005,x,.90],
       [.315,cr*.98,cr*1.00,-.006,x,.84],
       [bootTop-.03,cr*.92,cr*.94,-.002,x,.70],
       [bootTop,cr*.86,cr*.88,0,x,.56]
     ];
     loft(bootRows,ink,mid,2,(y,w,d,z,X,h,a)=>{
       rig(knee+k,ankle+k,sat((.21-y)/.11));
       v(X+w*sin(a),y,z+d*cos(a),ink,h);
     });
     for(const y of [.165,.305]){
       rig(knee+k,ankle+k,sat((.21-y)/.11));
       loft([[y,cr*1.06,cr*1.10,-.004,x,.85],[y+.015,cr*1.06,cr*1.10,-.004,x,1]],sash,mid);
     }
   }

   // Sculpted Tang shoe / boot with flat sole at y=0, arched instep & upturned toe
   rig(ankle+k);
   const fw=kid?.046:silk?.044:.056, fl=kid?.105:silk?.106:.126, fz=kid?.034:.042;
   loft([
     [.000,fw*.92,fl*.94,fz,x,.50],
     [.011,fw*1.00,fl*1.00,fz+.002,x,.86],
     [.021,fw*1.02,fl*1.01,fz+.003,x,.92]
   ],bronze,mid);
   loft([
     [.021,fw*1.01,fl*1.00,fz+.003,x,.84],
     [.044,fw*.98,fl*.96,fz+.001,x,1.0],
     [.066,fw*.88,fl*.78,fz-.010,x,.94],
     [.094,fw*.82,fl*.56,fz-.034,x,.86],
     [.128,fw*.84,fl*.50,-.003,x,.74]
   ],silk?sash:jet,mid,2);
   if(near){
     // Upturned cloud-toe cap (云头/翘头) & vamp trim
     line([[x-fw*.66,.046,fz+fl*.84,.0055],[x,.064,fz+fl*1.02,.008],[x+fw*.66,.046,fz+fl*.84,.0055]],.005,kid||silk?gold:bronze,low,2);
     gem(x,.058,fz+fl*.96,fw*.36,.016,.020,silk?gold:hair,low,4);
   }

   // Sleeve and refined anatomical hand
   const A=shoulder+k,B=elbow+k,C=wrist+k,X=s*sx,hold=s>0&&(fan||lantern);
   rig(A);
   const volume=kid?.056:silk?(fan?.102:.092):vendorApron?.068:cap?.088:.080;
   const shape=[
    [wy+.032,volume*.90,volume*1.10,-volume*.19,X,.84],
    [wy+.096,volume*.96,volume*1.12,-volume*.22,X,.95],
    [ey-.096,volume*.98,volume*1.12,-volume*.18,X,.86],
    [ey-.041,volume*.90,volume*1.04,-.008,X,.76],
    [ey,volume*.86,volume*1.05,-.003,X,.92],
    [ey+.045,volume*.83,volume*.96,0,X,.85],
    [ey+.14,volume*.80,volume*.94,0,X-.004*s,.99],
    [sy-.036,volume*.74,volume*.90,0,X-.010*s,.95],
    [sy+.010,volume*.62,volume*.76,-.004,X-.020*s,.96],
    [sy+.042,volume*.44,volume*.50,-.002,X-.036*s,.93],
    [sy+.058,volume*.20,volume*.20,-.003,X-.056*s,.82],
    [sy+.060,.002,.002,-.003,X-.072*s,.70]
   ];
   function sleeve(rows,paint,dense=1,pattern=0){
     loft(rows,paint,near?20:8,dense,(y,w,d,z,x,h,a,u)=>{
       rig(A,B,sat((ey+.078-y)/.157));
       const g=near?.045*sin(5*a+10*y)+.024*sin(7*a-15*y):0;
       const drape=sat((sy-y)/.16);
       const r=w*(1+g),D=d*(1+g);
       v(x+r*sin(a),y+.004*sin(a*3+y*17)*drape,z+D*cos(a),paint,h*(.89+1.7*g+.08*cos(a)),u*5,y*7,near?pattern:0);
     });
   }
   sleeve(shape,jacket,2,.19);
   const edge=(dy,push=0,k=1)=>[wy+dy,volume*.92+push,volume*1.12+push,-volume*.20,X,k];
   sleeve([edge(-.029),edge(.034)],sash,1,.57);
   for(const dy of [-.027,.024])sleeve([edge(dy,.001),edge(dy+.005,.001)],gold);
   sleeve([edge(-.028,-.003,.81),edge(.019,-.007,.76),[wy+.024,.003,.004,0,X,.56]],sash);
   loft([[wy-.036,.016,.020,.001,X],[wy-.035,.030,.036,.001,X],[wy-.010,.041,.046,0,X],[wy+.042,.043,.048,0,X]],ivory,mid);

   // Slender wrist & palm + natural relaxed fingers (only curl when holding prop!)
   rig(C);
   const hS=kid?.82:lady?.88:1.0;
   loft([
     [wy-.084*hS,.004*hS,.015*hS,.002,X,.92],
     [wy-.078*hS,.016*hS,.034*hS,.002,X,.94],
     [wy-.056*hS,.019*hS,.038*hS,.003,X,1.0],
     [wy-.020*hS,.017*hS,.029*hS,.002,X,.98],
     [wy+.028*hS,.021*hS,.029*hS,0,X,.84]
   ],skin,mid,2);
   if(near){
     const fLens=[.058,.064,.060,.048];
     for(let j=0;j<4;j++){
       const z=(.025-j*.016)*hS, l=fLens[j]*hS, r=(.0072-j*.00038)*hS;
       const a=wy-(.068-.0035*j)*hS;
       const path=hold?
         [[X,a,z,r],[X-.003*s,a-.017*hS,z,r],[X-.024*s,a-.033*hS,z,r*.90],[X-.043*s,a-.027*hS,z,r*.76],[X-.045*s,a-.021*hS,z,.0018]]:
         [[X,a,z,r],[X-.004*s,a-l*.44,z-.002,r*.96],[X-.014*s,a-l*.80,z-.003,r*.84],[X-.020*s,a-l,z-.004,r*.72],[X-.021*s,a-l-.004,z-.004,.0016]];
       line(path,r,skin,6,2);
     }
     line([
       [X-.008*s,wy-.032*hS,.018*hS,.011*hS],
       [X-.018*s,wy-.048*hS,.034*hS,.010*hS],
       [X-.026*s,wy-.068*hS,.036*hS,.0085*hS],
       [X-.030*s,wy-.077*hS,.028*hS,.007*hS],
       [X-.031*s,wy-.078*hS,.026*hS,.0015]
     ],.0095*hS,skin,low,3);
   } else gem(X-.008*s,wy-.092*hS,.003,.016*hS,.040*hS,.030*hS,skin);
 }

 // ==========================================================================
 // 5. SHAWL, FAN & HANDHELD LANTERN
 // ==========================================================================
 if(shawl){
   for(const s of [-1,1]){
     const wrap=soften([[.016*s,1.344,-.087,.047,0,-.011],[s*.115,1.369,-.069,.045,0,.024],
       [s*.189,1.354,-.076,.044,-.018,.036],[s*.232,1.269,-.097,.039,-.013,.023],
       [s*.248,1.124,-.133,.038,.014,.023],[s*.241,.978,-.174,.038,.006,.015],
       [s*.216,.792,-.22,.046,-.007,.015],[s*.216,.524,-.25,.052,-.009,.004],
       [s*.277,.346,-.216,.05,-.012,-.003]],near?3:1);
     grid(near?8:4,wrap.length,(i,j,a,u)=>{
       const [x,y,z,dx,dy,dz]=wrap[i],h=2*u-1;
       rig(chest,robe,sat((1.21-y)/.36));
       v(x+dx*h,y+dy*h,z+dz*h-.009*sin(u*5),u<.16||u>.84?gold:sash,.86+.19*sin(u*5),u,y*7,.57);
     },false);
   }
 }
 if(fan){
   rig(prop);
   line([[0,-.103,0],[0,.16,0]],.0072,bronze,low);
   gem(0,-.103,0,.01,.013,.01,jade);
   gem(0,.213,0,.132,.137,.009,gold,fine,near?9:4);
   gem(0,.213,0,.126,.131,.011,ivory,fine,near?9:4);
   if(near){
     for(const s of [-1,1]){
       const z=.011*s;
       line([[-.095,.151,z,.004],[-.041,.21,z,.0027],[.013,.231,z,.0026],[.062,.296,z,.001]],.002,bronze,5,2);
       line([[-.035,.21,z],[-.05,.265,z]],.0019,bronze);
       for(const [x,y,r] of [[-.046,.242,.023],[-.068,.187,.015],[.031,.26,.023],[.066,.296,.012],[.021,.222,.018]])blossom(x,y,z,r,red);
     }
   }
   line([[0,-.108,0],[.007,-.194,.003]],.0016,gold);
   loft([[-.255,.009,.01,.003,.009],[-.19,.005,.006,.003,.007]],sash,low);
 }
 if(lantern){
   rig(prop);
   const X=.084,Y=-.216,Z=.16;
   line([[-.044,-.02,-.065],[X,.017,Z]],.007,bronze,low);
   rig(hanging);
   line([[X,.019,Z],[X,Y-.199,Z]],.0035,gold);
   const rows=[[-.132,.057,.41],[-.108,.091,.66],[-.061,.112,1],[0,.121,1.22],[.061,.112,1],[.108,.091,.66],[.132,.057,.41]];
   loft(rows.map(([dy,r,h])=>[Y+dy,r,r,Z,X,h]),light,near?24:8,2);
   if(near)for(let i=0;i<12;i++){
     const a=i*tau/12;
     line(rows.map(([dy,r])=>[X+r*sin(a),Y+dy,Z+r*cos(a)]),.0016,bronze,4,2);
   }
   for(const s of [-1,1]){
     const y=Y+.136*s;
     loft([[y-.013,.063,.063,Z,X],[y+.013,.063,.063,Z,X]],gold,mid);
     gem(X,y,Z,.061,.014,.061,red,mid,4);
   }
   gem(X,Y-.169,Z,.014,.017,.014,jade);
   loft([[Y-.284,.017,.017,Z,X],[Y-.197,.006,.006,Z,X],[Y-.184,.011,.011,Z,X]],red,low);
 }
 const geo=new T.BufferGeometry();
 for(const [key,array,n]of [['position',p,3],['color',c,3],['uv',uv,2],['cloth',cloth,3],['binding',weights,4]]){
   geo.setAttribute(key,new T.Float32BufferAttribute(array,n));
 }
 geo.setIndex(idx);geo.computeVertexNormals();
 return geo;
}

function powSmooth(x,a,b){
 const t=sat((x-a)/(b-a));
 return t*t*(3-2*t);
}

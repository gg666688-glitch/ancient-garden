import * as T from 'three';
import {kit, addGround, rng, brush, standard} from './craft.js';
import {festival} from './festival.js';
import {createRoofs} from './roof.js';
import {createLife} from './life.js';
import {makeCrowd} from './crowd.js';
import {makeFourHeroCrowd} from './fourHeroCrowd.js';
import {makeMarket} from './market.js';

export function city(scene,mats){
  const M=kit(scene,mats),{frame,wood,stone,plain,gold,plaster,beam,panes}=M;
  const lamps=[],shadows=[],poses=[],bounds=[],stalls=[],routes=[],trees=[];
  const roofs=createRoofs(scene),{lantern,streetLamp,tree,finish,glow}=festival(scene,M,lamps,shadows);
  const seed=rng(370),pi=Math.PI;
  const red=0x9f2714,brown=0x6f240f,dark=0x411712,brass=0xffbf62;
  
  const signs=new Map();
  const plaque=(name,v=false)=>{
    const k=name+v;
    if(!signs.has(k))signs.set(k,brush(name,v,v));
    return signs.get(k);
  };
  const block=(x,z,w,d)=>bounds.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  // The local +Z facade is also used on the corners and flanks of a shop.
  function facade(X,Z,yaw,y,H,w,n,detail,style,name,edge){
    const f=frame(X,Z,yaw),{loc,box,rod,plane}=f;
    const aw=w/n,top=y+H,front=edge;
    const color=[red,0x9c2b17,0xb74d23][style];
    box(wood,dark,0,y+.33,0,w,.64,.18);
    box(wood,color,0,top-.27,0,w,.53,.28);
    box(wood,brown,0,y+.69,.06,w,.095,.23);
    box(gold,brass,0,top-.51,.16,w,.036,.035);
    for(let i=0;i<=n;i++){
      const x=i*aw-w/2;
      rod(wood,color,x,y+H*.5,.11,.275,H,.275);
      if(detail){
        for(const [a,b,c,col] of [[.126,.25,.413,0x635048],[.27,.06,.36,brass],[H-.71,.066,.3,brass],[H-.6,.075,.35,brown]]){
          rod(col===brass?gold:plain,col,x,y+a,.11,c,b,c)
        }
        // Cantilevered bracket arms and bearing blocks
        for(let k=0;k<3;k++){
          box(wood,k===1?red:brown,x,top-.6+k*.184,.17+k*.11,.22,.14,.52+k*.29);
          box(wood,k===1?brown:dark,x,top-.512+k*.18,.26+k*.19,.5+.31*k,.105,.174);
          for(const side of [-1,1])box(k===2?gold:wood,k===2?brass:color,x+side*(.17+.15*k),top-.45+k*.18,.26+k*.19,.145,.127,.154)
        }
      }
      if(i===n)continue;
      const m=x+aw*.5,hh=H-1.34;
      for(let j=-1;j<=1;j++){
        const xx=m+j*(aw-.36)/3;
        const shutter=!name&&j!==0&&style===1&&n<5||n>=5&&i===n/2-1&&j!==1;
        if(shutter)box(wood,brown,xx,y+.74+hh/2,.012,(aw-.36)/3,hh,.12);
        else plane(panes[style],seed()>.36?0xffd796:0xb77343,xx,y+.74+hh/2,.103,(aw-.36)/3-.02,hh);
        if(detail)box(wood,dark,xx-(aw-.36)/6,y+.74+hh/2,.122,.045,hh,.063)
      }
      if(detail){
        plane(beam[(style+1)%3],0xffffff,m,top-.263,.149,aw-.29,.392);
        plane(beam[2],0xeebfa3,m,y+.4,.099,aw-.38,.38);
        const [lx,lz]=loc(m,.94);lamps.push([lx,y+1.82,lz,5.5]);glow(lx,y+1.7,lz,2,0xff7d25);
      }
    }
    if(name){
      const signWidth=name.length* .737;
      box(wood,0x532017,0,top-.61,.481,signWidth+.12,.855,.189);
      plane(plaque(name),0xffffff,0,top-.61,.58,signWidth,.78);
      if(front){
        const x=w*.5-.39;
        box(wood,dark,x,top-.54,.97,.088,.093,1.98);
        for(const d of [-1,1])plane(plaque(name.slice(0,2),true),0xffffff,x+d*.029,top-1.59,1.54,.688,1.78,1,d*pi/2);
        box(gold,brass,x,top-2.49,1.54,.093,.067,.74);
      }
    }
  }
  function railing(X,Z,yaw,y,w,n,marble=false){
    const {box,plane}=frame(X,Z,yaw);
    const c=marble?0xf6dfbd:red,v=marble?0xeadcbb:0x832b17;
    for(const h of [.12,.52,.84])box(wood,c,0,y+h,0,w,.085,.115);
    const a=w/n;
    for(let j=0;j<=n;j++){
      const x=j*a-w/2;
      box(wood,v,x,y+.5,0,.14,1,.14);box(plain,marble?0xffefdb:brass,x,y+1.021,0,.174,.075,.174);
      if(!marble&&j<n){
        for(let k=1;k<6;k++)box(wood,v,x+a*k/6,y+.337,0,.047,.42,.049);
        plane(beam[3],0xffffff,x+a/2,y+.684,.012,a-.1,.235);
      }
    }
  }
  function house(X,Z,yaw,w,d,floors,style,name,quality,H=3.72,base=0){
    const {loc,box,rod,plane}=frame(X,Z,yaw);
    const front=d/2;
    box(stone,0x8f756a,0,base+.153,0,w+.76,.31,d+.81);
    box(stone,0xd6b89b,0,base+.31,0,w+.52,.085,d+.62);
    box(stone,0xc49472,0,base+.089,front+.63,w+.9,.18,.56);
    const [fx,fz]=loc(0,front);
    shadows.push([fx,fz,Math.abs(Math.sin(yaw))>.4?2:w*.78,Math.abs(Math.sin(yaw))>.4?w*.78:2,.91]);
    for(let floor=0;floor<floors;floor++){
      const y=base+.34+floor*(H+.62),h=floor===0?H:H-.29;
      const ww=w-floor*.69,dd=d-floor*1.5,top=y+h;
      const isTop=floor===floors-1;
      box(plaster,0xf4cda7,0,y+h*.5+.045,0,ww,h+.09,dd);
      for(const side of [-1,1]){
        const [sx,sz]=loc(0,side*dd*.5);
        facade(sx,sz,yaw+(side<0?pi:0),y,h,ww,Math.round(w/3.15),side>0,style,side>0&&!floor?name:'',side>0);
        const [ax,az]=loc(side*ww*.5,0);
        facade(ax,az,yaw+side*pi/2,y,h,dd,Math.max(2,Math.round(d/3.3)),quality>1,style,'',false);
      }
      if(floor){
        box(wood,brown,0,y-.135,0,ww+1.25,.26,d+.96);
        box(wood,dark,0,y-.048,0,ww+1.5,.095,d+1.05);
        const [cx,cz]=loc(0,front+.404);
        railing(cx,cz,yaw,y,ww+1.17,Math.ceil(ww/1.48));
        for(const side of [-1,1]){
          const [a,b]=loc(side*(ww+.99)*.5,front-.39);
          railing(a,b,yaw+side*pi*.5,y,1.6,1);
          rod(wood,red,side*ww*.49,y+h/2,front+.24,.22,h,.22);
          if(quality>1){
            const [px,pz]=loc(side*(1.3+seed()*1.7),front-.14);
            poses.push([px,y,pz,yaw+side*.65]);
          }
        }
      }
      const eave=top-.045;
      roofs.add(X,eave,Z,ww+(isTop?2.49:2.03),d+2.44,isTop?Math.min(3.1,d*.36):1.35,yaw,quality,isTop?0:2);
      const n=Math.round(w/3.15);
      for(let j=0;j<=n;j++){
        if(j>0&&j<n&&floor===0&&n%2===0&&j===n/2)continue;
        if(floor&&j>0&&j<n&&style===1)continue;
        const [lx,lz]=loc((j/n-.5)*ww,front+.95);
        lantern(lx,top-1.01,lz,style===1?.83:.71,6.8)
      }
    }
  }
  // Back lanes seen between the front rows of shops.
  for(const s of [-1,1]){
    const {box,plane}=frame(18.4*s,-2,-s*pi/2);
    box(plaster,0xa78877,0,1.75,0,101,3.5,.28);
    box(wood,0x5b2f23,0,.39,0,101,.78,.39);
    box(plain,0x383d4c,0,3.48,0,102,.19,.91);
    for(let j=-8;j<=8;j++){
      box(wood,0x58221b,j*6,1.76,.14,.23,3.55,.28);
      plane(panes[1],0x9a623a,j*6+2.6,1.94,.19,1.31,1.53);
    }
  }
  const names=['杏花楼','东篱茶寮','锦绣坊','云间客舍','芳华阁','胡姬酒肆','长乐坊','百味斋','听雨轩','清风楼','桂香居','香雪堂','集贤馆','如意坊','玉壶春','金缕阁'];
  for(const s of [-1,1]){
    let i=0;
    for(const z of [40,28,16,4,-8,-20,-32,-44]){
      const k=i+++(s===1?8:0);
      if(s===1&&z===-8)continue;
      const d=7.3+seed()*.76;
      house(s*(8.29+d/2+seed()*.47),z+s*.59,-s*pi/2,9.54+seed()*.44,d,
        [3,6,10,13,15].includes(k)?1:2,k%3,names[k],z>2?2:1,3.52+seed()*.57);
    }
  }
  function distantHall(x,z,y,w,d,h,tiers,tower=false,quality=0){
    const {box,rod}=frame(x,z);
    box(plain,0x54434a,0,y/2,0,w+.52,y,d+.5);
    for(let j=0;j<tiers;j++){
      box(plain,0x67251a,0,y+h*.52,0,w,h+.35,d);
      for(const s of [-1,1]){
        const cx=Math.max(3,Math.floor(w/2)),cz=Math.max(2,Math.floor(d/2));
        for(let i=0;i<cx;i++){
          const xx=(i+.5-cx/2)*w/cx;
          box(panes[0],seed()>.21?0xffcc8a:0xac623a,xx,y+h*.5,s*(d/2+.04),w/cx*.64,h*.51,.115);
          if(quality){
            rod(wood,0xaf3a19,xx+w/cx*.49,y+h*.48,s*(d/2+.22),.24,h,.24);
            box(gold,brass,xx,y+h*.82,s*(d/2+.15),w/cx*.99,.095,.25)
          }
        }
        for(let i=0;i<cz;i++)box(panes[0],0xe29242,s*(w/2+.04),y+h*.5,(i+.5-cz/2)*d/cz,.115,h*.51,d/cz*.55);
      }
      if(quality)railing(x,z+d/2+.42,0,y,w+.7,Math.ceil(w/1.4));
      box(wood,0x431a10,0,y+.088,0,w+1,.22,d+1);
      roofs.add(x,y+h,z,w+2.57,d+2.57,j===tiers-1?(tower?3.22:2.21):1.52,0,quality,tower?1:(j===tiers-1?0:2));
      w*=tower?.935:.88;d*=tower?.935:.88;y+=h+.78;
    }
  }
  function gate(){
    const X=0,Z=-54,H=8.34,W=14,d=7,r=3.06,base=2.57;
    const {box,plane,rod}=frame(X,Z);
    const shape=new T.Shape();
    shape.moveTo(-W,0);shape.lineTo(-r,0);shape.lineTo(-r,base);
    shape.absarc(0,base,r,pi,0,true);shape.lineTo(r,0);shape.lineTo(W,0);
    shape.lineTo(W-1,H);shape.lineTo(-W+1,H);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:28});
    const map=M.rock.clone();map.repeat.set(.17,.19);
    const arch=new T.Mesh(geo,standard({map,color:0xa59a94}));
    arch.position.set(0,0,Z-d/2);scene.add(arch);
    for(let i=0;i<31;i++){
      const a=(i+.5)*pi/31;
      const x=Math.cos(a)*(r+.265),y=base+Math.sin(a)*(r+.265);
      const v=new T.Mesh(new T.BoxGeometry(.54,.322,.3),stone);
      v.position.set(x,y,Z+d/2+.093);v.rotation.z=a;scene.add(v)
    }
    const port=frame(X,Z+d/2);
    for(const s of [-1,1]){
      port.box(stone,0xa99681,s*(r+.265),base*.5,.071,.54,base,.32);
      box(stone,0x856e5c,s*33,3.24,0,40,6.48,6.8);
      for(let j=0;j<23;j++)box(stone,0xad907a,s*(13+j*1.8),6.78,0,1.18,.64,6.88);
      for(let a=0;a<3;a++)lantern(s*2.51,3.07,Z+2.42-a*2.59,.63,11);
      lantern(s*4.64,5.43,Z+4.2,1.12,18);
      box(wood,red,s*4.64,6.75,4.14,.125,.12,1.4);
    }
    box(stone,0xf3dcb1,0,H-.19,0,27.64,.43,9.12);
    railing(0,Z+4.32,0,H,27.3,20,true);
    house(0,Z,0,18.54,7.45,2,1,'',1,3.69,H);
    port.box(wood,brown,0,6.98,.03,4.7,1.42,.22);
    port.plane(plaque('长安'),0xffffff,0,6.98,.149,4.46,1.28);
    lamps.push([0,6.4,Z+5,11],[0,3,Z,29],[0,2,Z-5,23]);
    house(0,-68,0,16,8,2,2,'上元',1,3.89);
    for(const s of [-1,1]){
      streetLamp(s*3.66,-60,-s*pi/2);
      for(let j=0;j<4;j++)lantern(s*(5+j*2.2),4.8,-60,.66,5);
    }
    for(const s of [-1,1])distantHall(s*26,Z,6.5,9,8,3.52,1);
  }
  gate();
  for(let row=0;row<3;row++){
    for(let j=-6;j<=6;j++){
      if(!row&&Math.abs(j)<2)continue;
      distantHall(j*15+seed()*4,-70-row*16+seed()*5,2+row*3+seed()*6,8+seed()*5,7.3,3,seed()<.55?1:2);
    }
  }
  for(const s of [-1,1]){
    distantHall(s*31,-72,s<0?3.5:2.1,8,8,3.18,s<0?5:3,true,1);
    for(let j=0;j<9;j++)distantHall(s*(27+seed()*5),50-j*12,seed()*6+2,10.2,8,3.08,1+Math.floor(seed()*3));
    for(let j=0;j<5;j++)distantHall(s*(13+j*15),65,seed()*6+2,12,9,3.2,2)
  }
  house(0,52,pi,16,7,2,0,'望月楼',1,4.1);
  house(20,-8,-pi/2,9.3,6,1,0,'桃花坞',1);
  for(const z of [-13.06,-2.15]){
    const {box}=frame(12,z);
    box(plaster,0xf3cdb8,0,1.6,0,10,3.2,.32);
    roofs.add(12,3.17,z,10.54,1.2,.59,0,1,2);
  }
  for(const [z,s] of [[-13.06,1],[-2.15,-1]]){
    const {box,plane}=frame(11.95,z,s<0?pi:0);
    box(wood,0x402219,0,.31,0,9.67,.62,.42);
    for(const x of [-3.96,-.06,3.77]){
      box(wood,red,x,1.58,0,.24,3.19,.53);
      box(plain,0x62626b,x,.42,0,.38,.84,.64);
    }
    for(const x of [-2.06,1.86]){
      box(wood,dark,x,1.74,.187,2.12,1.38,.16);
      plane(panes[1],0x9c6540,x,1.74,.28,1.9,1.21);
      box(wood,brown,x,2.52,.31,2.37,.116,.51);
    }
  }
  function garland(x,z,width,yaw,h,drop,count){
    const {loc,box}=frame(x,z,yaw);
    const path=[];
    for(let j=0;j<=count;j++){
      const a=j/count-.5,[X,Z]=loc(a*width,0),y=h+a*a*4*drop;
      path.push(new T.Vector3(X,y,Z));
      if(j&&j<count)lantern(X,y-.495,Z,j%2?.51:.625,2.36);
    }
    const cord=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),40,.021,5,false),standard({color:0x4d2317}));
    scene.add(cord);
    for(const s of [-1,1]){
      const [X,Z]=loc(s*width/2,0);
      box(wood,brown,s*width/2,(h+drop)/2,0,.105,h+drop+.4,.105);
      block(X,Z,.2,.2);
    }
  }
  garland(0,42.6,14.53,0,4.9,1.4,16);
  garland(0,45.88,14.52,0,5.48,1.21,13);
  for(const x of [8.3,11.22,14.4])garland(x,-7.62,10.82,pi/2,3.97,.91,10);
  // Market layout. The lamp route crosses the street and ends at the gate.
  const stops=[[-3.78,25.1,pi/2],[4.08,-6.88,-pi/2],[-3.64,-36,pi/2]];
  for(const [x,z,a] of [...stops, [3.6,33,-pi/2],[-4,13,pi/2],[3.8,4,-pi/2],[-4,-13,pi/2],[4,-21,-pi/2],[-4,-25,pi/2],[4,-41,-pi/2],[12,-11.8,0]]){
    streetLamp(x,z,a,stops.some(p=>p[0]===x&&p[1]===z));block(x,z,.49,.49);block(x+.705*Math.sin(a),z+.705*Math.cos(a),.54,.54)
  }
  for(const [x,z,kind] of [[-5.52,29,0],[5.49,27,2],[-5.65,20,1],[5.56,15,0],[-5.42,8,4],[5.58,.14,3],[-5.52,-4,0],[5.58,-16,1],[-5.47,-20,2],[5.52,-28,4],[-5.43,-32,3],[5.56,-39,0]]){
    const sign=Math.sign(x),yaw=-sign*pi/2;
    stalls.push({x,z,yaw,kind});block(x,z,2.23,3.21);
    poses.push([x+sign*.39,0,z,yaw],[x-sign*1.61,0,z-.43,-yaw-.19]);
    if(kind%2===0)poses.push([x-sign*1.95,0,z+.61,-yaw+.4]);
    lamps.push([x-sign*.62,1.88,z,5.8],[x-sign*1.44,1.56,z+.85,3.9]);
    shadows.push([x,z,1.8,2.7]);
  }
  for(const [x,z,s] of [[-6.52,33,1.13],[6.74,22,.87],[-6.46,12.7,.91],[-6.46,1,1.05],[7,-11.36,.91],[12.72,-6.33,1.31],[-6.3,-15,.97],[6.55,-23,1.12],[-6.68,-38,.92],[6.48,-46,.9],[6.6,40,.89]]){
    tree(x,z,s);block(x,z,1.12,1.12);trees.push([x,z,s])
  }
  // The sedan is parked at the side of the central lane.
  const chair={x:1.72,z:9,yaw:-.09};block(1.72,9,1.72,3.68);
  lamps.push([1.36,2.3,10.33,5]);shadows.push([1.72,9,1.36,2.58]);
  for(const [x,z,x2,z2,count] of [[-1.77,40,-1.77,-46,21],[-.05,36,-.05,-61,18],[1.84,41,1.84,12,7],[1.82,6,1.82,-46,12],[-2.83,-9,13.89,-9,5]]){
    routes.push({x,z,x2,z2,count})
  }
  const updateMarket=makeMarket(scene,stalls,chair);
  const layout={routes,poses,stalls,bounds,stops};
  const life=createLife(layout);
  const legacyCrowd=makeCrowd(scene,routes,poses,life.actors);
  const updateCrowd=makeFourHeroCrowd(scene,life.actors,legacyCrowd);
  addGround(scene,M,shadows);
  roofs.finish();M.finish();
  const swing=finish();
  return {lamps,bounds,stops,trees,layout,life,getHeroes:updateCrowd.getSlots,counts:{stands:stalls.length,people:life.actors.length,lamps:lamps.length},update(t,camera,walking=false){swing(t);life.update(t,camera,walking);updateCrowd(t,camera,walking);updateMarket(t,camera)}}
}

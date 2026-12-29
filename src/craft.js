import * as T from 'three';
import paving from '../assets/stone.webp';
import carving from '../assets/beam.webp';

export function rng(seed=337){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
export const tau=2*Math.PI;
export const standard=(p={})=>new T.MeshStandardMaterial({roughness:.76,...p});
export const lit=(n,map)=>new T.MeshBasicMaterial({color:new T.Color(1,1,1).multiplyScalar(n),map:map||null});
export function paint(w,h,draw,srgb=true){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export function grain(color,rnd,wood=true){
  return paint(256,512,(g,w,h)=>{
    g.fillStyle=color;g.fillRect(0,0,w,h);
    for(let i=0;i<12000;i++){
      g.fillStyle=rnd()>.5?'#200f0820':'#fff4d414';
      g.fillRect(rnd()*w,rnd()*h,rnd()*2,(wood?rnd()**4*44:2)+.5);
    }
  });
}
export async function materials(){
  const loader=new T.TextureLoader();
  const [rock,atlas]=await Promise.all([paving,carving].map(src=>loader.loadAsync(src)));
  rock.colorSpace=atlas.colorSpace=T.SRGBColorSpace;
  rock.wrapS=rock.wrapT=T.RepeatWrapping;rock.anisotropy=8;
  const rnd=rng(312);
  const beam=[[4,254],[265,526],[542,769],[803,1018]].map(([a,b])=>{
    const map=atlas.clone();map.offset.y=1-b/1024;map.repeat.y=(b-a)/1024;map.anisotropy=8;
    return standard({map,roughness:.54,metalness:.13})
  });
  const wood=standard({map:grain('#eedbcc',rnd),roughness:.57});
  const plain=standard(),gold=standard({metalness:.55,roughness:.32});
  const stone=standard({map:rock});
  const plaster=standard({map:grain('#ecd6be',rnd,false)});
  const panes=[0,1,2].map(k=>{
    const map=paint(384,512,(g,w,h)=>{
      const gradient=g.createRadialGradient(205,265,20,190,260,310);
      gradient.addColorStop(0,'#ffe4a0');gradient.addColorStop(.55,'#ffb451');gradient.addColorStop(1,'#a74318');
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
      for(let i=0;i<19000;i++){g.fillStyle=rnd()>.5?'#fff4db24':'#47140012';g.fillRect(rnd()*w,rnd()*h,2,2)}
      g.fillStyle='#240d09';g.strokeStyle='#27130e';g.lineWidth=9;
      const rect=(x,y,a,b)=>g.strokeRect(x,y,a,b);
      for(let x=0;x<384;x+=96){
        rect(x,0,96,512);
        if(k===0){rect(x+20,45,56,420);rect(x,135,96,240)}
        if(k===1)for(let y=0;y<512;y+=128){rect(x,y,96,128);rect(x+22,y+22,52,84)}
        if(k===2){rect(x+24,0,48,512);rect(x,64,96,370);rect(x+16,24,64,460)}
      }
      rect(5,5,374,502);
    });
    return lit(1.4,map)
  });
  return {rock,wood,plain,gold,stone,plaster,panes,beam};
}
export function kit(scene,mats){
  const items=new Map(),cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,12),card=new T.PlaneGeometry(),r=rng(75);
  const mat4=new T.Matrix4(),ori=new T.Quaternion(),sc=new T.Vector3(),pos=new T.Vector3();
  function put(geo,mat,color,x,y,z,a,b,c,orient=0){
    const cell= Math.floor(z/26);
    const key=geo.id+','+mat.id+','+cell;
    let set=items.get(key);
    if(!set){set={geo,mat,parts:[]};items.set(key,set)}
    if(typeof orient==='number')ori.setFromAxisAngle(T.Object3D.DEFAULT_UP,orient);
    else ori.copy(orient);
    set.parts.push([mat4.compose(pos.set(x,y,z),ori,sc.set(a,b,c)).clone(),new T.Color(color).multiplyScalar(.94+r()*.12)]);
  }
  function frame(X,Z,yaw=0){
    const C=Math.cos(yaw),S=Math.sin(yaw);
    const loc=(x,z)=>[X+x*C+z*S,Z+z*C-x*S];
    const place=geo=>(m,col,x,y,z,w,h,d=1,ang=0)=>{
      const [u,v]=loc(x,z);put(geo,m,col,u,y,v,w,h,d,yaw+ang)
    };
    return {loc,box:place(cube),rod:place(pole),plane:place(card)};
  }
  function finish(){
    items.forEach(({geo,mat,parts})=>{
      const inst=new T.InstancedMesh(geo,mat,parts.length);
      parts.forEach(([matrix,color],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,color)});
      scene.add(inst)
    });items.clear()
  }
  return {frame,put,finish,...mats}
}
export function addGround(scene,M,shadows){
  const map=M.rock.clone();
  map.repeat.set(36,36);
  const height=paint(1024,1024,(g,w,h)=>{
    g.filter='blur(1.2px)';g.drawImage(map.image,0,0,w,h);g.filter='none';
    const data=g.getImageData(0,0,w,h);
    for(let j=0;j<data.data.length;j+=4){
      const a=data.data[j+1];
      data.data[j]=Math.min(238,Math.max(0,(a-66)*3));
      data.data[j+1]=Math.min(255,Math.max(85,454-2.7*a));
    }
    g.putImageData(data,0,0);
  },false);
  height.repeat.copy(map.repeat);height.anisotropy=8;
  const ao=paint(2048,2048,(g,w,h)=>{
    g.fillStyle='white';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(w/180,h/180);
    for(const [x,z,a,b,intensity=.83] of shadows){
      g.save();g.translate(x,z+10);g.scale(a,b);
      const r=g.createRadialGradient(0,0,.03,0,0,1);
      r.addColorStop(0,'rgba(0,0,0,'+intensity+')');r.addColorStop(.5,'rgba(0,0,0,'+intensity*.78+')');r.addColorStop(1,'#0000');
      g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
    }
  },false);
  const mat=standard({map,color:0xe7d3cf,roughness:.65,bumpMap:height,bumpScale:.048,roughnessMap:height,aoMap:ao});
  const ground=new T.Mesh(new T.PlaneGeometry(180,180),mat);ground.rotation.x=-Math.PI/2;
  ground.position.set(0,-.012,-10);scene.add(ground)
}
export function brush(text,vertical=false,cloth=false){
  const w=vertical?256:768,h=vertical?768:216;
  const map=paint(w,h,(g)=>{
    g.fillStyle=cloth?'#90271b':'#26120d';g.fillRect(0,0,w,h);
    g.lineWidth=4;g.strokeStyle='#e0ae5e';g.strokeRect(12,12,w-24,h-24);
    g.lineWidth=2;g.strokeRect(21,21,w-42,h-42);
    g.fillStyle='#ffdf96';g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+(vertical?158:150)+'px STXingkai, KaiTi, STKaiti, serif';
    [...text].forEach((c,i)=>g.fillText(c,vertical?w/2:w/2+((text.length-1)/2-i)*178,vertical?h/2+(i-(text.length-1)/2)*178+6:h*.54))
  });
  return standard({map,emissiveMap:map,emissive:0xffc576,emissiveIntensity:.5})
}

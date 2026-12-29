import * as T from 'three';

// Eight courses of overlapping pan-and-cover tiles. The tangent normal field
// shares its phase and physical pitch with the modeled drip edge below it.
function clayTiles() {
  const size = 512, pic = new Uint8Array(size*size*4), normals = new Uint8Array(pic.length);
  const {sin, cos, PI, sqrt, floor, abs, max, min} = Math;
  const hash = (u,v) => (sin(u*142.4+v*71.2)*18241.31 % 1);
  for (let j=0;j<size;j++) for (let i=0;i<size;i++) {
    const u = (i+.5)/64, x = u%1-.5, a = abs(x);
    const k = floor(u), cap = a < .228;
    const v = (j+.5)/64 + .09*hash(k,3) + (cap ? .085-.22*a : .17+a*.25);
    const seam = v-floor(v);
    const patina = hash(k,(8+floor(v))%8) * .09 + hash(k,31)*.04;
    const grit = hash(i,j)*.04 + sin(.5*i+sin(.05*j))*.017 + cos(PI*2*u+.08*j)*.018;
    const height = cap ? sqrt(.228**2-a*a) : a-.23;
    const occlusion = cap ? (.75+height*1.45) : (.53+min(.4,height*2.15));
    const edge = seam < .053 ? .73+seam*4.7 : seam < .118 ? 1.15 : 1;
    const albedo = (1+grit+patina)*occlusion*edge;
    const dx = (cap ? x/max(.07,height) : Math.sign(x)*(.5-a)*1.9) + grit*.68;
    const dy = (seam < .11 ? -.68 : .044) + grit*.81;
    const s = 127/sqrt(dx*dx+dy*dy+1), index = (i+j*size)*4;
    pic[index]=100*albedo; pic[index+1]=108*albedo; pic[index+2]=127*albedo; pic[index+3]=255;
    normals[index]=128+dx*s; normals[index+1]=128+dy*s; normals[index+2]=128+s; normals[index+3]=255;
  }
  function texture(array,space) {
    const t = new T.DataTexture(array,size,size);
    t.colorSpace=space; t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=4; t.generateMipmaps=true; t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter; t.needsUpdate=true;
    return t;
  }
  return new T.MeshStandardMaterial({
    map:texture(pic,T.SRGBColorSpace), normalMap:texture(normals,T.NoColorSpace),
    roughness:.53, metalness:.08, vertexColors:true, side:T.DoubleSide
  });
}

const wood=0x842e19, beam=0x591e16, dark=0x391619, red=0xb0421c;
const gold=0xf7b552, brass=0xb86a26, umber=0x834224;
const stone=0x414351, edge=0x757588;
const {sin,cos,PI,abs,min,max,hypot,ceil} = Math;
const mix = (a,b,t) => a+(b-a)*t;
const shift = ([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
const steps = (n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const shades = new Map();
function rgb(c) {
  if (!shades.has(c)) shades.set(c,new T.Color(c));
  return shades.get(c);
}

function batch() {
  return {p:[],c:[],uv:[],ix:[]};
}

export function createRoofs(scene) {
  const zones = new Map();
  function add(x,y,z,width,depth,height,yaw=0,quality=1,style=0) {
    const near=quality>=2, mid=quality>=1, gable=style===0 && mid;
    const key=mid ? Math.floor(x/21)+','+Math.floor(z/21) : 'horizon';
    if(!zones.has(key)) zones.set(key,[batch(),batch()]);
    const [roof,trim] = zones.get(key), co=cos(yaw), si=sin(yaw);
    function vert(dst,[a,b,c],col,u,v,ao=1) {
      const clr=rgb(col);
      dst.p.push(x+a*co+c*si, y+b, z+c*co-a*si);
      dst.c.push(clr.r*ao,clr.g*ao,clr.b*ao);
      if (dst===roof) dst.uv.push(u,v);
      return dst.p.length/3-1;
    }
    function quad(a,b,c,d,col) {
      const q=vert(trim,a,col);
      vert(trim,b,col);vert(trim,c,col);vert(trim,d,col);
      trim.ix.push(q,q+1,q+2,q,q+2,q+3);
    }
    // Cross-section mouldings swept along a horizontal curve.
    function mould(path,profile) {
      let prev;
      path.forEach((p,i)=>{
        const a=path[max(0,i-1)], b=path[min(i+1,path.length-1)];
        const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz)||1;
        const row=profile.map(([w,h])=>shift(p,w*dz/l,h,-w*dx/l));
        if(i) for(let j=1;j<row.length;j++) {
          quad(prev[j-1],row[j-1],row[j],prev[j],profile[j][2]);
        }
        prev=row;
      });
    }
    // Polygonal rods with taper; used for rafter tails, gilt caps and finials.
    function rod(a,b,r,s,n,col,end=0) {
      const u = new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const v = new T.Vector3(...(abs(u.y)>.9?[1,0,0]:[0,1,0])).cross(u).normalize();
      const w = new T.Vector3().crossVectors(v,u);
      const ends=[];
      for(let i=0;i<n;i++) {
        const f=(i+.5)*PI*2/n, d=v.clone().multiplyScalar(cos(f)).addScaledVector(w,sin(f));
        ends.push([shift(a,d.x*r,d.y*r,d.z*r),shift(b,d.x*s,d.y*s,d.z*s)]);
      }
      for(let i=0;i<n;i++) {
        const [c,d]=ends[i], [e,f]=ends[(i+1)%n];
        quad(c,d,f,e,col);
      }
      if(end) {
        const start=trim.p.length/3;
        for (const [,p] of ends) vert(trim,p,end);
        for(let i=2;i<n;i++)trim.ix.push(start,start+i-1,start+i);
      }
    }
    const a=width/2, b=depth/2, H=height;
    const neck=gable ? .46 : 1;
    const peak=style===1?0:gable ? max(a*.44,a-b*neck) : max(0,a-b);
    const wing=min(H*.39,min(a,b)*.207,.92);
    const rise=v=>H*(v*.38+v*v*.62);
    const half=v=>mix(a,peak,min(v/neck,1));
    function point(side,sign,t,v) {
      const yy=rise(v)+wing*abs(t)**5*max(0,1-v/neck)**1.86;
      return side ? [half(v)*sign,yy,t*b*(1-v)] : [t*half(v),yy,sign*b*(1-v)];
    }
    const tileHue = [0xeef4ff,0xe2e4e9,0xfff6ec,0xeef8ff][Math.abs(Math.round(x*7.5+z*1.8))%4];
    for(const side of [false,true]) for(const sign of [-1,1]) {
      const span=side?b:a, run=side?a-peak:b;
      const tiles=max(5,Math.round(2*span/.235)), pitch=span*2/tiles;
      const n=near?16:mid?10:6, rows=near?7:mid?5:2;
      const sample=steps(rows,t=>t*neck);
      if(!side && gable) sample.push(...steps(near?4:2,t=>mix(neck,1,t)).slice(1));
      const at=(t,v)=>point(side,sign,t,v);
      const flip=side ? sign>0 : sign<0;
      for(let j=0;j<sample.length;j++) {
        const v=sample[j];
        for(let i=0;i<=n;i++) {
          const p=at(2*i/n-1,v);
          const u=((side?p[2]:p[0])+span)/pitch;
          const slope=hypot(run*(side?v/neck:v),rise(v));
          const k=vert(roof,p,tileHue,u/8,slope/2.14, .86+.14*sin(v*PI));
          if(i && j) {
            const d=k-n-2;
            if(flip)roof.ix.push(d,k,d+1,d,k-1,k);
            else roof.ix.push(d,d+1,k,d,k,k-1);
          }
        }
      }
      const edgeAt=(t,out,h)=>shift(at(t,0),side?out*sign:0,h,side?0:out*sign);
      const fascia=steps(n,t=>at(t*2-1,0));
      const normal=(side?1:-1)*sign;
      const profile=near?
        [[0,.004],[0,-.052,stone],[-.01,-.072,edge],[-.04,-.12,dark],[-.045,-.17,wood],
         [-.061,-.185,brass],[-.095,-.195,dark],[-.125,-.26,wood],[-.14,-.28,red]]:
        mid?[[0,.003],[0,-.092,edge],[-.02,-.18,beam],[-.08,-.26,red]]:
            [[0,0],[0,-.21,wood]];
      mould(fascia,profile.map(([w,h,c])=>[w*normal,h,c]));
      const inner=(t)=>[t*(side?0:a*.51)+(side?sign*a*.51:0),-.105,
                         t*(side?b*.51:0)+(side?0:sign*b*.51)];
      const soffit=t=>[mix(edgeAt(t,0,0)[0],inner(t)[0],.49),-.064,
                       mix(edgeAt(t,0,0)[2],inner(t)[2],.49)];
      for(let i=0;i<n;i++){
        const t=i*2/n-1, q=t+2/n;
        quad(edgeAt(t,0,-.091),edgeAt(q,0,-.091),soffit(q),soffit(t),beam);
        quad(soffit(t),soffit(q),inner(q),inner(t),beam);
      }
      if(!mid)continue;
      for(let i=0;i<tiles;i++) {
        const t=2*(i+.5)/tiles-1, dt=1/tiles;
        if(near) {
          // Model a short section of each rolled cover and its round antefix.
          const v=min(.145,.153*(side?neck/(a-peak):1/b));
          const tip=edgeAt(t,.038,.003), root=at(Math.sign(t)*min(1,abs(t)*span/(side?b*(1-v):half(v))),v);
          rod(root,tip,.031,.063,8,edge,stone);
          const small=edgeAt(t,.046,.002);
          const petal=i%4===1?brass:edge;
          const oct=steps(6,u=>shift(small,side?0:.036*cos(2*PI*u),.036*sin(2*PI*u),side?.036*cos(2*PI*u):0));
          quad(oct[0],oct[1],oct[2],oct[3],petal);
          quad(oct[3],oct[4],oct[5],oct[0],petal);
          const l=edgeAt(t-dt,.015,-.027),r=edgeAt(t+dt,.015,-.027);
          quad(l,edgeAt(t-dt,0,.002),edgeAt(t+dt,0,.002),r,stone);
        }
        if(near || i%2===0) {
          const start=soffit(t);
          start[1]-=.055;
          rod(start,edgeAt(t,-.058,-.212),.062,.073,4,dark,i%3===0?gold:brass);
        }
      }
    }
    quad([-a*.51,-.105,b*.51],[a*.51,-.105,b*.51],[a*.51,-.105,-b*.51],[-a*.51,-.105,-b*.51],dark);
    const hip=mid ?
      [[-.139,-.10],[-.119,.079,stone],[-.086,.145,edge],[-.046,.181,stone],
       [.046,.181,brass],[.086,.145,stone],[.119,.079,edge],[.139,-.10,stone]] :
      [[-.098,0],[0,.106,brass],[.098,0,umber]];
    for(const sx of [-1,1]) for(const sz of [-1,1]) {
      const path=steps(near?10:mid?7:3,t=>point(false,sz,sx,t*neck));
      mould(path,hip);
      const p=path[0],q=shift(p,sx*.068,.27,sz*.068);
      if(mid) {
        rod(shift(p,-sx*.07,-.01,-sz*.07),q,.18,.107,9,brass,gold);
        rod(q,shift(q,-sx*.039,.126,-sz*.039),.11,.026,9,gold,brass);
        if(near) {
          const brow=shift(p,.071*sx,.125,.071*sz);
          const disk=shift(brow,.048*sx,0,.048*sz);
          rod(brow,disk,.114,.086,8,gold,umber);
          rod(disk,shift(disk,.021*sx,0,.021*sz),.051,.034,8,brass,gold);
        }
        for(const i of near?[2,4,7]:[3]) {
          const [xx,yy,zz]=path[i];
          rod([xx,yy+.04,zz],[xx,yy+.246,zz],.099,.062,6,brass,gold);
        }
      } else rod(p,q,.102,.02,4,gold);
    }
    if(gable) for(const sx of [-1,1]) {
      // Exposed triangular gable above the hipped skirt.
      const level=rise(neck), foot=b*(1-neck);
      for(const sz of [-1,1]) {
        const path=steps(near?7:3,t=>point(false,sz,sx,mix(neck,1,t)));
        mould(path,hip);
        for(let i=1;i<path.length;i++) {
          const p=path[i-1], q=path[i];
          quad(p,q,[q[0],level,q[2]],[p[0],level,p[2]],i%2?wood:beam);
        }
        const g=peak*sx;
        rod([g,level,foot*sz],[g,H,0],.12,.14,6,dark);
        if(near) rod([g+sx*.086,level,foot*sz],[g+sx*.085,H,0],.042,.044,6,brass);
      }
      const g=peak*sx;
      rod([g,level,-foot],[g,level,foot],.135,.135,6,dark);
      for(let i=-2;i<=2;i++){
        const at=foot*i/3;
        rod([g,level,at],[g,rise(1-abs(at)/b),at],i?.054:.095,i?.054:.095,4,i?beam:red);
      }
      if(near) rod([g,(level+H)/2,0],[g+.125*sx,(level+H)/2,0],.154,.119,8,brass,gold);
    }
    if(peak>.075) {
      const spine=t=>[peak*t,H+.087*t**4,0];
      const base=steps(near?12:mid?7:4,t=>spine(2*t-1));
      mould(base,mid ? [
        [-.18,-.11],[-.18,.08,umber],[-.13,.132,gold],[-.125,.277,umber],
        [-.155,.31,brass],[-.133,.355,gold],[.133,.355,brass],[.155,.31,gold],
        [.125,.277,brass],[.125,.132,umber],[.18,.08,gold],[.18,-.11,umber]
      ]:[[-.18,0],[-.12,.206,brass],[.12,.206,gold],[.18,0,brass]]);
      if(near) for(const sz of [-1,1]){
        const count=max(1,Math.floor(peak*2/.29));
        for(let i=0;i<count;i++){
          const t=2*(i+.5)/count-1;
          const p=shift(spine(t),0,.203,.134*sz);
          for(const side of [-1,1]) {
            const petal=side*.078;
            quad(shift(p,0,.016,0),shift(p,petal,.059,0),shift(p,petal*1.44,0,0),shift(p,petal,-.059,0),brass);
            quad(shift(p,0,.016,0),shift(p,petal,.059,0),shift(p,petal*.73,0,.01*sz),shift(p,petal,-.059,0),gold);
          }
          quad(shift(p,-.044,0,.012*sz),shift(p,0,.058,.012*sz),shift(p,.044,0,.012*sz),shift(p,0,-.058,.012*sz),gold);
        }
      }
      for(const sx of [-1,1]) {
        const p=spine(sx);
        if(!mid){
          rod(p,shift(p,.125*sx,.47,0),.16,.043,4,gold);
          continue;
        }
        // Curled silhouette of the chiwen with stepped brow and eye.
        const curl=new T.CatmullRomCurve3([
          [-.09,-.123,.03],[.032,.054,.209],[.096,.24,.23],[.171,.419,.161],[.212,.553,.132],
          [.191,.687,.101],[.102,.773,.079],[-.019,.788,.063],[-.09,.72,.044],[-.076,.658,.004]
        ].map(pt=>new T.Vector3(...pt)));
        const sections=near?18:9, facets=near?10:6;
        const rings=curl.getPoints(sections);
        rings.forEach(({x,y,z:r},i)=>{
          const a=rings[max(0,i-1)], b=rings[min(i+1,sections)];
          const phi=Math.atan2(b.y-a.y,b.x-a.x);
          for(let j=0;j<facets;j++){
            const angle=PI*2*j/facets;
            const v=vert(trim,shift(p,sx*(x-sin(phi)*r*cos(angle)),y+cos(phi)*r*cos(angle),r*sin(angle)),
              j===0||j===facets/2?gold:i<sections*.32?brass:0xf4ac49);
            if(i){
              const w=j===0?v+facets-1:v-1;
              trim.ix.push(v,w,v-facets,w,w-facets,v-facets);
            }
          }
        });
        for(const sz of [-1,1]){
          const j=shift(p,.097*sx,.27,.245*sz);
          rod(shift(p,.097*sx,.27,0),j,.157,.134,8,brass,gold);
          if(near){
            const center=shift(j,0,0,.026*sz);
            rod(j,center,.095,.076,9,umber,dark);
            rod(center,shift(center,0,0,.038*sz),.055,.032,9,brass,gold);
            for(const f of [.4,.52,.64]){
              const {x:u,y:v,z:r}=curl.getPoint(f);
              rod(shift(p,u*sx,v,r*.85*sz),shift(p,(u+.105)*sx,v-.084,r*sz),
                .042,.01,6,brass,gold);
            }
          }
        }
      }
    } else if(style===1) {
      let h=H;
      for(const [r,s,len,c] of [[.35,.243,.16,brass],[.2,.29,.21,gold],[.29,.095,.173,brass],[.118,.016,.39,gold]]) {
        rod([0,h,0],[0,h+len,0],r,s,mid?10:5,c,c);h+=len;
      }
    }
  }
  function finish() {
    const materials=[clayTiles(),new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness:.78,metalness:.07
    })];
    for(const [key,pair] of zones) pair.forEach(({p,c,ix,uv},i)=>{
      if(!p.length)return;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
      if(uv.length)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geometry.setIndex(ix); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
      const mesh=new T.Mesh(geometry,materials[i]);
      mesh.name=(i?'檐椽与脊饰 ':'筒瓦 ')+key;
      mesh.castShadow=key!=='horizon'; mesh.receiveShadow=true;
      scene.add(mesh);
    });
    zones.clear();
  }
  return {add,finish};
}

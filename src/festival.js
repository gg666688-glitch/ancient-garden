import {peachTrees} from './peach.js';
import * as T from 'three';
import {paint,lit,brush} from './craft.js';

export function festival(scene,M,lamps,shadows){
  const {frame,wood,gold,plain}=M;
  const {rod}=frame(0,0);
  const glowing=[],swing=[];
  const redPaper=paint(512,256,(g,w,h)=>{
    for(let y=0;y<h;y++){
      const a=Math.pow(Math.sin(Math.PI*y/h),.8);
      g.fillStyle='rgb('+(117+138*a)+','+(4+55*a)+','+(1+21*a)+')';g.fillRect(0,y,w,1);
      g.fillStyle=y%3?'#ffc89417':'#5212023b';g.fillRect(0,y,w,1)
    }
    for(let i=0;i<512;i+=32){g.fillStyle='#360600b2';g.fillRect(i,0,3,h);g.fillStyle='#ffd4625e';g.fillRect(i+3,0,1,h)}
    g.fillStyle='#ffc86e';for(const y of [21,26,228,233])g.fillRect(0,y,w,2);
  });
  const skin=lit(1.48,redPaper);
  skin.onBeforeCompile=s=>{
    s.vertexShader='varying float vRim;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec3 vN = normalize(normalMatrix * mat3(instanceMatrix)*normal);
     vRim=max(.0,dot(vN,normalize(-mvPosition.xyz)));
    `);
    s.fragmentShader='varying float vRim;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float g=pow(vRim,3.);
     diffuseColor.rgb*=vec3(.21+vRim*.88,.35+.8*g,.36+.7*g);
     diffuseColor.rgb+=vec3(.74,.113,.009)*g;
    `);
  };
  const points=[];
  for(let j=0;j<=12;j++){
    const v=j/12;points.push(new T.Vector2(.14+.36*Math.sin(v*Math.PI)**.64,(v-.5)*.93))
  }
  const globe=new T.LatheGeometry(points,24);
  const candle=lit(2.5,paint(128,256,(g,w,h)=>{
    const r=g.createRadialGradient(w*.5,h*.52,10,w*.5,h*.5,h*.56);
    r.addColorStop(0,'#fff4be');r.addColorStop(.48,'#ffbf51');r.addColorStop(1,'#db4811');
    g.fillStyle=r;g.fillRect(0,0,w,h);
    g.strokeStyle='#9b431c';g.lineWidth=2;g.strokeRect(6,9,w-12,h-18);
    g.lineWidth=1;g.strokeRect(10,13,w-20,h-26)
  }));
  function glow(x,y,z,s,color=0xff6d23){glowing.push([x,y,z,s,color])}
  function lantern(x,y,z,s=.72,power=5){
    const j=swing.length;
    swing.push([x,y,z,s,j*2.3]);
    rod(plain,0x462012,x,y+.75*s,z,.023, .7*s,.023);
    if(power)lamps.push([x,y,z,power]);
    glow(x,y,z,s*2.6,0xff4314)
  }
  function streetLamp(x,z,yaw=0,marked=false){
    const {rod,box,loc,plane}=frame(x,z,yaw);
    const w=0x6c2213,v=0xffcc70;
    for(const [y,width,h,c] of [[.09,.47,.18,0x585051],[.28,.36,.25,0x86756a],[.44,.26,.09,0x373335],[1.7,.123,2.76,w],[.65,.17,.06,v],[2.83,.17,.08,v]]){
      box(wood,c,0,y,0,width,h,width);
    }
    box(wood,w,0,2.98,.36,.12,.12,1.18);
    box(gold,v,0,3,.96,.14,.16,.05);
    for(let a=0;a<4;a++)box(wood,w,0,2.61+a*.092,.105+a*.07,.1,.145,.11);
    const u=.705,l=2.22,tw=.48;
    rod(gold,v,0,2.84,u,.035,.3,.035);
    box(candle,0xffffff,0,l,u,tw,.75,tw);
    for(const dx of [-1,1])for(const dz of [-1,1])box(wood,0x522014,dx*.24,l,u+dz*.24,.038,.84,.038);
    for(const d of [-1,1]){
      box(wood,w,0,l+d*.4,u,.6,.08,.6);
      box(gold,v,0,l+d*.457,u,.5,.035,.5);
      box(wood,w,0,l+d*.5,u,.35,.07,.35);
    }
    rod(wood,0xba1c14,0,1.51,u,.06,.36,.06);
    if(marked){
      box(wood,w,0,1.42,0,.49,.68,.18);
      plane(riddleSign,0xffffff,0,1.42,.098,.44,.61)
    }
    const [X,Z]=loc(0,u);
    lamps.push([X,l,Z,14]);glow(X,l,Z,2.4,0xff9733);shadows.push([x,z,.58,.6]);
  }
  const riddleSign=brush('灯谜',true,true);
  const tree=peachTrees(M,lamps,shadows);
  function finish(){
    const n=swing.length;
    const cap=new T.CylinderGeometry(.5,.5,1,10);
    const components=[
      [globe,skin,0,1,1,0xffffff],[cap,gold,.48,.38,.115,0xffb13c],
      [cap,gold,-.48,.38,.115,0xffbb4a],[cap,wood,-.72,.073,.41,0xf9270a],
      [cap,gold,-.595,.114,.07,0xffc554]
    ].map(([geo,mat,dy,w,h,col])=>{
      const m=new T.InstancedMesh(geo,mat,n);scene.add(m);m.frustumCulled=false;
      for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(col));
      return {m,dy,w,h}
    });
    const glows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`varying vec3 c;varying vec2 v;void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        c=instanceColor*exp(-.009*abs(p.z));v=uv-.5;
        p.xy+=position.xy*instanceMatrix[0][0];p.z+=instanceMatrix[0][0]*.24;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec3 c;varying vec2 v;void main(){
        float s=length(v)*2.;gl_FragColor=vec4(c,.34*pow(max(0.,1.-s),2.5));}`
    }),glowing.length);
    glowing.forEach(([x,y,z,s,col],i)=>{glows.setMatrixAt(i,new T.Matrix4().makeScale(s,s,s).setPosition(x,y,z));glows.setColorAt(i,new T.Color(col))});
    glows.frustumCulled=false;scene.add(glows);
    const transform=new T.Matrix4(),axis=new T.Vector3();
    return t=>{
      swing.forEach(([x,y,z,s,a],i)=>{
        const angle=.084*Math.sin(t*1.8+a)+.039*Math.sin(t*2.9+z);
        for(const {m,dy,w,h} of components){
          const len=(dy-.62)*s;
          transform.makeRotationZ(angle).scale(axis.set(w*s,h*s,w*s));
          transform.setPosition(x-Math.sin(angle)*len,y+.62*s+Math.cos(angle)*len,z);
          m.setMatrixAt(i,transform)
        }
      });
      for(const {m} of components)m.instanceMatrix.needsUpdate=true
    }
  }
  return {lantern,streetLamp,glow,finish,tree}
}

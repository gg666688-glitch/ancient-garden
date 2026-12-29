import * as T from 'three';

// Cache the most influential lamps in each 2 m cell, so fragment cost
// stays fixed as more lanterns are added along the street.
export function illuminate(scene, lamps) {
  const nx=32, ny=11, nz=76, n=8;
  const data=new Float32Array(nx*ny*nz*n*4);
  const cells=Array.from({length:nx*ny*nz},()=>[]);
  for(const light of lamps){
    const [x,y,z,w]=light;
    const X=(x+32)*.5,Y=y*.5,Z=(z+84)*.5;
    for(let i=Math.max(0,Math.floor(X)-4);i<Math.min(nx,X+5);i++)
    for(let j=Math.max(0,Math.floor(Y)-4);j<Math.min(ny,Y+5);j++)
    for(let k=Math.max(0,Math.floor(Z)-4);k<Math.min(nz,Z+5);k++){
      const r=4*((X-i-.5)**2+(Y-j-.5)**2+(Z-k-.5)**2);
      if(r<81) cells[i+nx*(j+k*ny)].push([w/(1+r),light]);
    }
  }
  cells.forEach((ls,q)=>{ls.sort((a,b)=>b[0]-a[0]);for(let i=0;i<Math.min(n,ls.length);i++)data.set(ls[i][1],(q*n+i)*4)});
  const tex=new T.DataTexture(data,nx*n,nz*ny,T.RGBAFormat,T.FloatType);
  tex.needsUpdate=true;
  const seen=new Set();
  function bindLanternShader(root){
    root.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m?.isMeshStandardMaterial||seen.has(m))continue;
        seen.add(m);
        const old=m.onBeforeCompile, key=m.customProgramCacheKey();
        m.customProgramCacheKey=()=>key+'-lantern';
        m.onBeforeCompile=(s,r)=>{
          old.call(m,s,r);
          s.uniforms.tLamps={value:tex};
          s.fragmentShader='uniform highp sampler2D tLamps;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          vec3 lampP=cameraPosition - (vViewPosition * mat3(viewMatrix));
          vec3 lampN=normal*mat3(viewMatrix);
          vec3 lampV=normalize(cameraPosition-lampP);
          vec3 lampR=reflect(-lampV,lampN);
          ivec3 cell=ivec3(floor((lampP+vec3(32.,.06,84.))*0.5));
          if(all(greaterThanEqual(cell,ivec3(0))) && all(lessThan(cell,ivec3(32,11,76)))){
            ivec2 ij=ivec2(cell.x*8,cell.y+cell.z*11);
            float glossy=1.-roughnessFactor;
            float fr=.034+pow(max(.0,1.-max(0.,dot(lampV,lampN))),4.)*.27;
            vec3 illumination=vec3(0.);vec3 shine=vec3(0.);
            for(int li=0;li<8;li++){
              vec4 lightInfo=texelFetch(tLamps,ij+ivec2(li,0),0);
              if(lightInfo.w<=0.)break;
              vec3 ray=lightInfo.xyz-lampP;
              float rr=dot(ray,ray);
              vec3 l=ray*inversesqrt(.0001+rr);
              float facing=max(0.,dot(lampN,l));
              float fade=max(0.,1.-rr/49.);
              vec3 radiance=vec3(1.,.354,.095)*lightInfo.w*fade*fade/(rr+.68);
              float spec=pow(max(.0001,dot(lampR,l)),6.+glossy*glossy*155.)*(1.+glossy*glossy*30.);
              illumination+=radiance*(facing+.105);
              shine+=radiance*spec*(fr+metalnessFactor*.26)*smoothstep(-.2,.15,facing);
              if(lampP.y<.001 && lampN.y>.7){
                float wet=pow(clamp(dot(lampR,l),.001,1.),75.);
                shine+=radiance*(.036+wet*6.8*glossy)*vec3(1.,.69,.48)*diffuseColor.r*3.9;
              }
            }
            reflectedLight.directDiffuse+=illumination*diffuseColor.rgb*.34;
            reflectedLight.directSpecular+=shine;
          }
          `);
        };
        m.needsUpdate=true;
      }
    });
  }
  bindLanternShader(scene);
  const hemi=new T.HemisphereLight(0xfff0fc,0xe39a8d,.88);
  const key=new T.DirectionalLight(0xffdfb6,1.46);
  key.position.set(-30,44,21);
  const rim=new T.DirectionalLight(0xa2c5ff,1.24);
  rim.position.set(22,38,-32);
  scene.add(hemi,key,rim);
  scene.fog=new T.FogExp2(0x495778,.0069);

  // Mood presets: classic warm dusk / silver moonlit cinema / grand lantern festival
  const moods=[
    {name:'华灯初上', hemiSky:0xfff0fc, hemiGnd:0xe39a8d, hemiI:.88, keyC:0xffdfb6, keyI:1.46, rimC:0xa2c5ff, rimI:1.24, fogC:0x495778, fogD:.0069},
    {name:'月色如霜', hemiSky:0xd8e8ff, hemiGnd:0x8a7582, hemiI:.76, keyC:0xcfe4ff, keyI:1.32, rimC:0x7fb4ff, rimI:1.58, fogC:0x2b3c5e, fogD:.0076},
    {name:'火树银花', hemiSky:0xffe4c4, hemiGnd:0xd67c5c, hemiI:.98, keyC:0xffc98b, keyI:1.62, rimC:0xffb88c, rimI:1.05, fogC:0x57404f, fogD:.0062}
  ];
  function setMood(idx){
    const m=moods[((idx%moods.length)+moods.length)%moods.length];
    hemi.color.setHex(m.hemiSky);hemi.groundColor.setHex(m.hemiGnd);hemi.intensity=m.hemiI;
    key.color.setHex(m.keyC);key.intensity=m.keyI;
    rim.color.setHex(m.rimC);rim.intensity=m.rimI;
    scene.fog.color.setHex(m.fogC);scene.fog.density=m.fogD;
    return m.name;
  }
  scene.userData.bindLanternShader=bindLanternShader;
  return {bindLanternShader, setMood, moods};
}

export function optics(renderer,scene,camera){
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const hi=renderer.extensions.has('EXT_color_buffer_float');
  const target=(w,h,depthBuffer=false)=>new T.WebGLRenderTarget(w,h,{
    depthBuffer, type:hi?T.HalfFloatType:T.UnsignedByteType,
    ...(depthBuffer?{depthTexture:new T.DepthTexture(w,h), samples:0}:{})
  });
  const frame=target(2,2,true),blur=Array.from({length:5},()=>target(2,2));
  const pass=(uniforms,fs)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 v;\n'+fs});
  const down=pass({img:null,stepUV:new T.Vector2(),cut:0},`
    uniform sampler2D img;uniform vec2 stepUV;uniform float cut;
    void main(){
      vec2 d=stepUV*.8;
      vec3 c=texture2D(img,v).rgb*4.;
      c+=texture2D(img,v+d).rgb+texture2D(img,v-d).rgb+texture2D(img,v+vec2(d.x,-d.y)).rgb+texture2D(img,v+vec2(-d.x,d.y)).rgb;
      c=min(c*.125,vec3(14.));
      float peak=max(c.r,max(c.g,c.b));
      gl_FragColor=vec4(c*smoothstep(cut*.45,cut+.0001,peak),1.);
    }`);
  const finish=pass({img:frame.texture,zmap:frame.depthTexture,b1:blur[1].texture,b2:blur[2].texture,b3:blur[3].texture,b4:blur[4].texture,
    res:new T.Vector2(),focus:0,iris:0,exposure:1,fade:1},`
    uniform sampler2D img,zmap,b1,b2,b3,b4;
    uniform vec2 res;uniform float iris,focus,exposure,fade;
    float depth(vec2 q){
      float z=texture2D(zmap,q).r;
      return 25.2/(280.-z*279.91);
    }
    vec3 view(vec2 q){return texture2D(img,q).rgb;}
    void main(){
      vec2 px=1./res;
      float z=depth(v);
      float circle=iris*clamp(abs(1.-focus/z)-.35,0.,3.5);
      vec3 c=view(v)*2.;
      float ao=0.;float radius=clamp(165./z,2.5,24.);
      float phi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
      vec2 dir=vec2(cos(phi),sin(phi));
      for(int i=0;i<10;i++){
        vec2 offset=dir*(.2+.08*float(i));
        float dz=z-depth(v+offset*radius*px);
        ao+=smoothstep(.012,.14,dz)*(1.-smoothstep(.15,.96,dz));
        c+=view(v+offset*px*(circle+.78));
        dir=mat2(-.7374,-.6755,.6755,-.7374)*dir;
      }
      c*=.0833333*max(.56,1.-ao*.079);
      vec3 halo=texture2D(b1,v).rgb*.052+texture2D(b2,v).rgb*.06+texture2D(b3,v).rgb*.084+texture2D(b4,v).rgb*.11;
      c=(c+halo*.8)*exposure;
      vec2 uv=v*2.-1.;
      c*=1.-.172*dot(uv,uv);
      c=ACESFilmicToneMapping(c);
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.91);
      c+=.008*vec3(.14,.4,1.);
      gl_FragColor=vec4(c*fade,1.);
      #include <colorspace_fragment>
    }`);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  return {
    resize(w,h,aa){
      renderer.setSize(w,h,false);
      const samples=aa?Math.min(4,renderer.capabilities.maxSamples):0;
      if(frame.samples!==samples){frame.dispose();frame.samples=samples}
      frame.setSize(w,h);
      finish.uniforms.res.value.set(w,h);
      blur.forEach((b,i)=>b.setSize(Math.ceil(w/(2**(i+1))),Math.ceil(h/(2**(i+1)))));
    },
    render(focus=0,iris=0,fade=1){
      renderer.setRenderTarget(frame);
      renderer.render(scene,camera);
      quad.material=down;
      let last=frame;
      for(const b of blur){
        down.uniforms.img.value=last.texture;
        down.uniforms.stepUV.value.set(1/last.width,1/last.height);
        down.uniforms.cut.value=last===frame?(hi?1.15:.9):0;
        renderer.setRenderTarget(b); renderer.render(quad,ortho);
        last=b;
      }
      quad.material=finish;
      finish.uniforms.focus.value=focus;finish.uniforms.iris.value=iris;finish.uniforms.fade.value=fade;
      renderer.setRenderTarget(null);renderer.render(quad,ortho);
    }
  };
}

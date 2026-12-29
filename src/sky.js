import * as T from 'three';
import { rng, tau, paint } from './craft.js';

const noise = `
float hash(vec2 co){
  vec3 p=fract(vec3(co.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
float noise2(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),b.x),b.y);
}
float fbm(vec2 p){
 float a=.5,v=0.;
 for(int k=0;k<5;k++){v+=a*noise2(p);p=mat2(1.6,1.25,-1.25,1.6)*p+vec2(11.4,4.9);a*=.5;}
 return v;
}`;

/**
 * 盛唐六大烟花奇景（彻底告别单调同款球形烟花！）
 *  0 金柳垂丝 (Golden Weeping Willow — 长弧垂落鎏金丝瀑)
 *  1 重瓣牡丹 (Double-Ring Peony — 翡翠/绯红内蕊 + 鎏金外瓣双层绽放)
 *  2 锦冠裂星 (Crackling Brocade Crown — 盛大金银锦冠 + 二次噼啪裂星！)
 *  3 游龙旋风 (Spiraling Fire-Dragon — 螺旋火龙卷尾迹)
 *  4 瑶池星环 (Celestial Saturn Ring — 倾斜金环 + 朱红莲芯)
 *  5 霓裳三叠 (Three-Tier Mineral Chrysanthemum — 鎏金/珊瑚粉/月白青三层花海)
 */
export function sky(scene, trees, audio) {
  const rnd = rng(207), time = { value: 0 };
  const skyMesh = new T.Mesh(new T.SphereGeometry(210, 48, 28), new T.ShaderMaterial({
    uniforms: { t: time }, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;uniform float t;` + noise + `
    void main(){
      vec3 n=normalize(ray);float h=max(.0,n.y);
      float m=distance(n,normalize(vec3(.67,.59,-.66)));
      vec3 c=mix(vec3(.162,.173,.25),vec3(.02,.049,.124),smoothstep(-.09,.31,h));
      c=mix(c,vec3(.003,.009,.038),smoothstep(.2,.82,h));
      vec2 q=n.xz/(h+.14);float cloud=fbm(q*1.8+vec2(t*.007,0.));
      c+=vec3(.075,.065,.071)*smoothstep(.44,.81,cloud)*(.8-.65*h);
      float stars=hash(floor(q*174.));
      c+=.32*smoothstep(.996,1.,stars)*smoothstep(.15,.55,h)*(1.-smoothstep(.05,.39,length(fract(q*174.)-.5)));
      c+=vec3(.31,.33,.38)*(.28*exp(-m*9.)+6.*(1.-smoothstep(.039,.04,m)));
      float az=atan(n.z,n.x);
      for(int j=0;j<3;j++){
        float f=float(j);
        float profile=.014+.11*fbm(vec2(az*8.,f*37.4))+.032*noise2(vec2(az*22.,21.*f))+.007*noise2(vec2(az*192.,33.*f))-.014*f;
        c=mix(c,vec3(.079,.103,.16)*(1.-f*.205),1.-smoothstep(profile-.006,profile,h));
      }
      gl_FragColor=vec4(c,1.);
    }`
  }));
  skyMesh.renderOrder = 900; scene.add(skyMesh);

  // Falling peach blossom petals
  const petals = new T.InstancedMesh(new T.SphereGeometry(1, 5, 3), new T.MeshBasicMaterial({ color: 0xff9091, side: T.DoubleSide }), trees.length * 25);
  const positions = Array.from({ length: petals.count }, (_, i) => {
    const [x, z, s] = trees[Math.floor(i / 25)];
    petals.setColorAt(i, new T.Color(rnd() > .52 ? 0xffcccc : 0xffffff));
    return [x + (rnd() - .5) * 5, z + (rnd() - .5) * 5, s, 8 * rnd(), .42 + .47 * rnd(), .016 + .021 * rnd()];
  });
  scene.add(petals); petals.frustumCulled = false;
  const tr = new T.Matrix4(), sz = new T.Vector3();

  // High-capacity crisp additive particle pool (60,000 points for rich multi-stage Tang fireworks!)
  const max = 60000, geo = new T.BufferGeometry();
  const attr = (n, k) => {
    const a = new T.BufferAttribute(new Float32Array(max * k), k);
    a.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, a); return a;
  };
  const pos = attr('position', 3), rgb = attr('spark', 3), width = attr('width', 1);
  const ratio = { value: 1 };
  const mesh = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ratio },
    vertexShader: `attribute vec3 spark;attribute float width;varying vec3 col;uniform float ratio;
    void main(){
     col=spark;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
     gl_PointSize=clamp(width*ratio/max(-p.z,1.),1.2,52.);
    }`,
    fragmentShader: `varying vec3 col;void main(){
     float d=2.*length(gl_PointCoord-.5);
     float a=max(.0,1.-d);
     gl_FragColor=vec4(col*(1.+a*.65),a*a);
    }`
  }));
  scene.add(mesh); mesh.frustumCulled = false; mesh.renderOrder = 12;

  const smokeMap = paint(256, 256, (g) => {
    for (let i = 0; i < 420; i++) {
      const angle = tau * rnd(), r = 92 * rnd() ** .68, x = 128 + Math.cos(angle) * r, y = 128 + Math.sin(angle) * r, s = 10 + 21 * rnd();
      const m = g.createRadialGradient(x, y, 1, x, y, s); m.addColorStop(0, '#e7dae034'); m.addColorStop(1, '#a699a800'); g.fillStyle = m; g.fillRect(x - s, y - s, 2 * s, 2 * s);
    }
  });

  // Refined traditional Chinese mineral pigment palette (鎏金 / 朱砂 / 翡翠玉 / 珊瑚粉 / 月白青 / 紫棠 / 银辉)
  const PAL = {
    gold:   [1.00, 0.76, 0.28],
    amber:  [1.00, 0.46, 0.10],
    crimson:[1.00, 0.16, 0.14],
    coral:  [1.00, 0.50, 0.56],
    jade:   [0.24, 0.96, 0.72],
    azure:  [0.42, 0.78, 1.00],
    plum:   [0.86, 0.42, 0.98],
    silver: [1.00, 0.96, 0.86],
  };

  const bursts = [];

  function launch(at, x, y, z, r = 10, pattern = 0) {
    const pat = ((pattern | 0) % 6 + 6) % 6;
    const seeds = []; // [vx, vy, vz, life, phase, col, drag, grav, spiral, crackle]
    let trailSteps = 22, flashCol = PAL.gold;

    if (pat === 0) {
      // 0: 金柳垂丝 (Golden Weeping Willow — long heavy cascading gold-amber trails!)
      trailSteps = 34; flashCol = PAL.gold;
      const N = 115;
      for (let j = 0; j < N; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / N - 1, m = Math.sqrt(1 - h * h);
        const sp = r * (0.76 + 0.34 * rnd());
        seeds.push([Math.cos(a) * m * sp, h * sp * 0.92 + 1.8, Math.sin(a) * m * sp, 1.55 + rnd() * 0.45, rnd() * 7, j % 3 ? PAL.gold : PAL.amber, 1.25, 3.65, 0, 0]);
      }
    } else if (pat === 1) {
      // 1: 重瓣牡丹 (Double-Ring Peony — inner jade/crimson core + huge outer coral/gold bloom!)
      trailSteps = 20; flashCol = PAL.coral;
      const N1 = 76, N2 = 128;
      const innerCol = rnd() > 0.5 ? PAL.jade : PAL.azure;
      const outerCol = rnd() > 0.5 ? PAL.crimson : PAL.coral;
      for (let j = 0; j < N1; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / N1 - 1, m = Math.sqrt(1 - h * h);
        const sp = r * 0.52 * (0.85 + 0.25 * rnd());
        seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 0.95 + rnd() * 0.3, rnd() * 7, innerCol, 1.85, 1.7, 0, 0]);
      }
      for (let j = 0; j < N2; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / N2 - 1, m = Math.sqrt(1 - h * h);
        const sp = r * 1.12 * (0.86 + 0.22 * rnd());
        seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 1.18 + rnd() * 0.35, rnd() * 7, j % 4 ? outerCol : PAL.gold, 1.65, 2.2, 0, 0]);
      }
    } else if (pat === 2) {
      // 2: 锦冠裂星 (Crackling Brocade Crown — silver-gold crown popping into secondary twinkling crackles!)
      trailSteps = 22; flashCol = PAL.silver;
      const N = 110;
      for (let j = 0; j < N; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / N - 1, m = Math.sqrt(1 - h * h);
        const sp = r * 1.15 * (0.78 + 0.30 * rnd());
        seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 1.15 + rnd() * 0.35, rnd() * 7, j % 3 ? PAL.gold : PAL.silver, 1.48, 2.6, 0, 1]);
      }
    } else if (pat === 3) {
      // 3: 游龙旋风 (Spiraling Fire-Dragon — corkscrewing golden-azure swimming fire-fish!)
      trailSteps = 26; flashCol = PAL.azure;
      const N = 84;
      for (let j = 0; j < N; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / N - 1, m = Math.sqrt(1 - h * h);
        const sp = r * (0.72 + 0.42 * rnd());
        const col = j % 3 === 0 ? PAL.azure : j % 3 === 1 ? PAL.gold : PAL.silver;
        seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 1.25 + rnd() * 0.4, rnd() * 7, col, 1.35, 1.85, (j % 2 ? 1 : -1) * (1.4 + rnd() * 1.1), 0]);
      }
    } else if (pat === 4) {
      // 4: 瑶池星环 (Celestial Saturn Ring — sharp tilted golden ring + glowing crimson lotus core!)
      trailSteps = 18; flashCol = PAL.gold;
      const tiltX = (rnd() - 0.5) * 0.9 + 0.35, tiltZ = (rnd() - 0.5) * 0.8;
      const ct = Math.cos(tiltX), st = Math.sin(tiltX), cz = Math.cos(tiltZ), szz = Math.sin(tiltZ);
      for (let j = 0; j < 72; j++) {
        const ang = (j / 72) * tau;
        const rx = Math.cos(ang) * r * 1.22, ry = 0, rz = Math.sin(ang) * r * 1.22;
        const y1 = ry * ct - rz * st, z1 = ry * st + rz * ct;
        const x2 = rx * cz - y1 * szz, y2 = rx * szz + y1 * cz;
        seeds.push([x2, y2, z1, 1.25 + rnd() * 0.25, rnd() * 7, j % 2 ? PAL.gold : PAL.silver, 1.6, 1.6, 0, 0]);
      }
      for (let j = 0; j < 64; j++) {
        const a = j * 2.39996, h = 2 * (j + .5) / 64 - 1, m = Math.sqrt(1 - h * h);
        const sp = r * 0.60 * (0.85 + 0.22 * rnd());
        seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 1.05 + rnd() * 0.3, rnd() * 7, j % 3 ? PAL.crimson : PAL.plum, 1.75, 1.9, 0, 0]);
      }
    } else {
      // 5: 霓裳三叠 (Three-Tier Mineral Chrysanthemum — gold/coral/jade triple nested bloom!)
      trailSteps = 22; flashCol = PAL.plum;
      const tiers = [[0.45, PAL.jade, 48], [0.82, PAL.plum, 68], [1.18, PAL.gold, 86]];
      for (const [mul, col, N] of tiers) {
        for (let j = 0; j < N; j++) {
          const a = j * 2.39996, h = 2 * (j + .5) / N - 1, m = Math.sqrt(1 - h * h);
          const sp = r * mul * (0.9 + 0.16 * rnd());
          seeds.push([Math.cos(a) * m * sp, h * sp, Math.sin(a) * m * sp, 1.12 + rnd() * 0.32, rnd() * 7, col, 1.55, 2.05, 0, mul > 1 ? 1 : 0]);
        }
      }
    }

    const smoke = new T.Sprite(new T.SpriteMaterial({ map: smokeMap, depthWrite: false, transparent: true, opacity: 0, color: 0xb77c70, fog: false }));
    scene.add(smoke);
    bursts.push({ x, y, z, r, pat, trailSteps, flashCol, seeds, at, smoke, whistled: false, sounded: false, crackled: false });
  }

  // Choreographed sky show cycling through ALL 6 distinct patterns!
  const show = [
    [-25, 34, -74, 11, 0], [26, 30, -69, 9.5, 1], [14, 29, -78, 8.5, 4],
    [-40, 36, -58, 9.2, 2], [35, 39, -74, 11.5, 5], [-15, 35, -63, 10.2, 3],
    [8, 41, -78, 10.0, 0], [28, 32, -62, 9.6, 4], [-24, 33, -70, 11.0, 2],
    [28, 28, 76, 9.5, 1], [-33, 34, 68, 12.0, 5]
  ];
  const start = [1.12, 1.45, 1.85, 3.83, 5.19, 7.03, 8.1, 10.01, 10.45, 11.1, 11.75];
  let next = start[0], clock = 0, last = -8, idx = 0, userSeq = 0;

  function celebrate(t, camera, finale = false) {
    if (!finale && t - last < 0.9) return;
    last = t;
    if (finale) {
      // Sweeping grand festival salvo showcasing ALL 6 pyrotechnic patterns!
      const bloom = [
        [-22, 31, 10, 0], [-11, 34, 9.5, 4], [0, 38, 11.5, 2],
        [11, 34, 9.5, 1], [22, 31, 10, 3], [-16, 36, 11, 5],
        [16, 36, 11, 0], [0, 41, 12.5, 2]
      ];
      bloom.forEach(([x, y, r, pat], i) => launch(t + 0.55 + i * 0.48, x, y, -58 - (i % 3) * 5, r, pat));
      return;
    }
    const facing = new T.Vector3();
    camera.getWorldDirection(facing); facing.y = 0;
    if (facing.lengthSq() < 1e-4) facing.set(0, 0, -1);
    facing.normalize();
    for (let j = 0; j < 3; j++) {
      const dx = (j === 0 ? 0 : (j % 2 ? 1 : -1)) * (6 + 4.5 * rnd());
      const d = 16 + 7 * rnd();
      const pat = (userSeq++) % 6;
      launch(t + 0.72 + j * 0.36, camera.position.x + facing.x * d + dx * facing.z, camera.position.y + 24 + 8 * rnd(), camera.position.z + facing.z * d - dx * facing.x, 7.5 + 3.2 * rnd(), pat);
    }
  }

  /** Click anywhere in the night sky to launch a firework RIGHT at that exact sky coordinate! */
  function launchAtRay(ray, t) {
    if (!ray || ray.direction.y < 0.16) return false;
    const dist = 42 / Math.max(0.28, ray.direction.y);
    const clampedD = Math.min(82, Math.max(24, dist));
    const tx = ray.origin.x + ray.direction.x * clampedD;
    const ty = Math.min(48, Math.max(18, ray.origin.y + ray.direction.y * clampedD));
    const tz = ray.origin.z + ray.direction.z * clampedD;
    const pat = (userSeq++) % 6;
    launch(t + 0.62, tx, ty, tz, 9.2 + rnd() * 2.8, pat);
    return pat;
  }

  let gustUntil = -10, gustOrigin = [0, 26];
  function petalGust(at, x = 0, z = 26) { gustUntil = at + 6.5; gustOrigin = [x, z]; }

  function update(t, camera, height) {
    time.value = t;
    skyMesh.position.copy(camera.position);
    ratio.value = 0.5 * height / Math.tan(camera.fov * Math.PI / 360);
    while (next < t + 1.12) {
      launch(next, ...show[idx]);
      idx++; if (idx === show.length) { idx = 0; clock += 13.8; }
      next = start[idx] + clock;
    }

    const gust = t < gustUntil ? Math.sin(Math.min(1, (gustUntil - t) / 6.5) * Math.PI) : 0;
    positions.forEach(([x, z, s, p, v, k], i) => {
      const h = (p + t * (v + gust * 1.35)) % 7;
      const y = Math.max(.009, 5.65 - h) * s;
      const gx = gust > 0 ? (gustOrigin[0] - x) * .16 * gust : 0, gz = gust > 0 ? (gustOrigin[1] - z) * .16 * gust : 0;
      tr.makeRotationFromEuler(new T.Euler(h * 2 + p, h, 1.1 * h)).scale(sz.set(k * (1 + gust * .35), k * .22, k * .6 * (1 + gust * .35)));
      tr.setPosition(x + gx + Math.sin(h * 1.39 + p) * (.58 + gust * .8) - .21 * h, y, z + gz + (.53 + gust * .6) * Math.cos(h + p));
      petals.setMatrixAt(i, tr);
    });
    petals.instanceMatrix.needsUpdate = true;

    let count = 0;
    function dot(x, y, z, w, b, c) {
      if (count >= max) return;
      pos.setXYZ(count, x, y, z); width.setX(count, w); rgb.setXYZ(count, b * c[0], b * c[1], b * c[2]); count++;
    }

    for (let j = bursts.length - 1; j >= 0; j--) {
      const e = bursts[j], { x, y, z, r, trailSteps, flashCol, seeds, at, smoke } = e, a = t - at;
      if (a > 6.2) { scene.remove(smoke); smoke.material.dispose(); bursts.splice(j, 1); continue; }
      // Rising whistling rocket comet before explosion!
      if (a < 0) {
        if (!e.whistled && a > -0.68) { e.whistled = true; audio?.sfx?.('whistle', 0.85); }
        for (let k = 0; k < 26; k++) {
          const wob = Math.sin((a - k * 0.008) * 28) * 0.16;
          dot(x + wob, y + (a - k * 0.007) * (y - 3), z, 0.42 - k * 0.012, 13 / (1 + k * 0.28), PAL.gold);
        }
        continue;
      }
      if (!e.sounded && a > 0.10) { e.sounded = true; audio?.burst?.(r / 12.5, undefined, x, y, z, t); }
      if (!e.crackled && (e.pat === 2 || e.pat === 5) && a > 1.12) { e.crackled = true; audio?.sfx?.('crackle', 0.95); }

      smoke.position.set(x + a * 1.8, y - 2 - a, z);
      smoke.scale.setScalar((1 - Math.exp(-a * 1.4)) * r * 2.1);
      smoke.material.opacity = 0.24 * (1 - a / 6.2) ** 2;
      smoke.material.rotation = a * 0.145;
      if (a > 3.6) continue;

      // Crisp incandescent center flash
      dot(x, y, z, 1.5 + r * a * 0.8, 16 * Math.exp(-12 * a), flashCol);

      for (const [vx, vy, vz, life, phase, col, drag, grav, spiral, crackle] of seeds) {
        const dur = 2.35 * life;
        const br = Math.max(0, 1 - a / dur);
        if (br <= 0) continue;
        const twinkle = 0.62 + 0.38 * Math.sin(phase + 28 * a);
        const b = 8.4 * twinkle * br ** 0.92;
        const steps = Math.min(trailSteps, 28);

        for (let k = 0; k < steps; k++) {
          const h = a - k * 0.017;
          if (h < 0) break;
          const v = (1.18 / (drag * 0.62)) * (1 - Math.exp(-drag * h));
          const sx = spiral ? Math.cos(phase + h * 11) * spiral * h * 0.55 : 0;
          const szz = spiral ? Math.sin(phase + h * 11) * spiral * h * 0.55 : 0;
          const px = x + vx * v + sx + 0.42 * h;
          const py = y + vy * v - grav * h * h;
          const pz = z + vz * v + szz;
          const fade = (1 - k / steps) ** 1.45;
          dot(px, py, pz, 0.088 + 0.165 * (1 - k / steps) * life, b * fade, col);
        }

        // Secondary Crackling Stars (锦冠裂星 — pops near outer end of life!)
        if (crackle && a > 0.95 * life && a < 1.85 * life) {
          const ca = a - 0.95 * life;
          const cb = Math.max(0, 1 - ca / (0.9 * life));
          const vBase = (1.18 / (drag * 0.62)) * (1 - Math.exp(-drag * (0.95 * life)));
          const bx = x + vx * vBase + 0.42 * (0.95 * life);
          const by = y + vy * vBase - grav * (0.95 * life) ** 2;
          const bz = z + vz * vBase;
          for (let c = 0; c < 3; c++) {
            const ang = phase + c * 2.094;
            const cr = 1.65 * ca;
            const sparkFlash = (Math.sin(phase * 7 + a * 55 + c * 2) > 0 ? 11.5 : 3.2) * cb;
            dot(bx + Math.cos(ang) * cr, by + Math.sin(ang * 1.3) * cr - 1.5 * ca * ca, bz + Math.sin(ang) * cr, 0.22 * cb, sparkFlash, PAL.silver);
          }
        }
      }
    }

    geo.setDrawRange(0, count);
    for (const a of [pos, rgb, width]) {
      a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true;
    }
  }

  return { celebrate, launchAtRay, petalGust, update };
}

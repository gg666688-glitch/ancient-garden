import * as T from 'three';
import { rng, paint } from './craft.js';

/**
 * 方向 1B：满城孔明灯 + 夜空手绘「千灯成阵」系统（高清锐利书法阵列版）
 *  - 48 ambient drifting Kongming lanterns across Chang'an night sky
 *  - 220 crisp golden formation lanterns with tightened glow halos so strokes read razor-clear!
 *  - Supports freehand sky-drawing, built-in Tang calligraphic presets, AND arbitrary custom text!
 */
export function createSkyLanterns(scene) {
  const rnd = rng(901);

  const pts = [
    new T.Vector2(0.11, 0.0),
    new T.Vector2(0.14, 0.06),
    new T.Vector2(0.24, 0.24),
    new T.Vector2(0.27, 0.44),
    new T.Vector2(0.23, 0.58),
    new T.Vector2(0.12, 0.66),
    new T.Vector2(0.0, 0.69),
  ];
  const shellGeo = new T.LatheGeometry(pts, 10);

  const paperTex = paint(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0);
    gr.addColorStop(0.0, '#fff9df');
    gr.addColorStop(0.26, '#ffc860');
    gr.addColorStop(0.68, '#e35c1e');
    gr.addColorStop(1.0, '#8f2511');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(74, 22, 8, 0.26)';
    for (let x = 0; x < w; x += 21) g.fillRect(x, 0, 2, h);
  });

  const ambientMat = new T.MeshBasicMaterial({ map: paperTex, side: T.DoubleSide, fog: false });

  // Soft wide halo for ambient drifting lanterns
  const haloTex = paint(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,226,146,0.88)');
    r.addColorStop(0.38, 'rgba(255,134,48,0.34)');
    r.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const haloMat = new T.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  // Crisp, restrained halo for the 220 formation lanterns (zero over-blooming blur!)
  const crispHaloTex = paint(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    r.addColorStop(0, 'rgba(255,244,198,0.82)');
    r.addColorStop(0.28, 'rgba(255,186,82,0.38)');
    r.addColorStop(0.62, 'rgba(235,102,28,0.10)');
    r.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const crispHaloMat = new T.MeshBasicMaterial({
    map: crispHaloTex,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  // 1. Ambient 48 drifting lanterns
  const COUNT = 48;
  const ambientMesh = new T.InstancedMesh(shellGeo, ambientMat, COUNT);
  ambientMesh.frustumCulled = false;
  scene.add(ambientMesh);
  const ambientHalos = new T.InstancedMesh(new T.PlaneGeometry(1.4, 1.4), haloMat, COUNT);
  ambientHalos.frustumCulled = false;
  scene.add(ambientHalos);

  const ambientData = Array.from({ length: COUNT }, () => ({
    x: (rnd() - 0.5) * 86,
    z: -12 - rnd() * 96,
    baseY: 10 + rnd() * 38,
    speed: 0.34 + rnd() * 0.38,
    scale: 0.72 + rnd() * 0.65,
    phase: rnd() * Math.PI * 2,
    driftX: (rnd() - 0.5) * 0.32,
  }));

  // 2. 220-lantern Sky Formation Swarm (千灯成阵!)
  const FORM_MAX = 220;
  const formMesh = new T.InstancedMesh(shellGeo, ambientMat, FORM_MAX);
  formMesh.frustumCulled = false;
  formMesh.count = 0;
  scene.add(formMesh);
  const formHalos = new T.InstancedMesh(new T.PlaneGeometry(1.18, 1.18), crispHaloMat, FORM_MAX);
  formHalos.frustumCulled = false;
  formHalos.count = 0;
  scene.add(formHalos);

  // Rising golden ascent trail lines (visible while the 220 lanterns soar into position!)
  const trailPos = new Float32Array(FORM_MAX * 2 * 3);
  const trailGeo = new T.BufferGeometry();
  const trailPosAttr = new T.BufferAttribute(trailPos, 3).setUsage(T.DynamicDrawUsage);
  trailGeo.setAttribute('position', trailPosAttr);
  const trailMat = new T.LineBasicMaterial({
    color: 0xffc45c,
    transparent: true,
    opacity: 0.42,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const ascentTrails = new T.LineSegments(trailGeo, trailMat);
  ascentTrails.frustumCulled = false;
  ascentTrails.visible = false;
  scene.add(ascentTrails);

  const formation = {
    active: false,
    bornAt: -1,
    duration: 30,
    nodes: [],
  };

  function launchFormation(normPoints, centerZ = -48, centerY = 26.5, spanW = 42, spanH = 20) {
    if (!normPoints || !normPoints.length) return 0;
    const ptsSampled = [];
    const step = Math.max(1, normPoints.length / FORM_MAX);
    for (let i = 0; i < Math.min(FORM_MAX, normPoints.length); i++) {
      ptsSampled.push(normPoints[Math.min(normPoints.length - 1, Math.floor(i * step))]);
    }
    formation.nodes = ptsSampled.map((pt, i) => ({
      sx: (Math.random() - 0.5) * 18,
      sy: 2.2 + Math.random() * 4.0,
      sz: centerZ + 22 + (Math.random() - 0.5) * 16,
      tx: pt.u * (spanW * 0.5),
      ty: centerY + pt.v * (spanH * 0.5),
      tz: centerZ + (Math.random() - 0.5) * 1.6,
      phase: Math.random() * Math.PI * 2,
      delay: (i / ptsSampled.length) * 1.25,
      px: 0, py: 0, pz: 0,
    }));
    formation.active = true;
    formation.bornAt = -1;
    releasedCount += formation.nodes.length;
    return formation.nodes.length;
  }

  /** Rasterize 1-4 Chinese chars cleanly with balanced grid sampling so strokes never clump! */
  function pointsFromText(rawText) {
    const text = (rawText || '长安').trim().slice(0, 4) || '长安';
    const c = document.createElement('canvas');
    c.width = 280;
    c.height = 136;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    const fsize = text.length === 1 ? 104 : text.length === 2 ? 92 : text.length === 3 ? 72 : 58;
    g.font = `bold ${fsize}px "STKaiti","KaiTi","SimHei",serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    // Choose grid spacing to produce ~150-210 crisp evenly spaced points
    for (const gap of [6, 7, 8, 5]) {
      const ptsOut = [];
      for (let y = 3; y < c.height - 2; y += gap) {
        for (let x = 3; x < c.width - 2; x += gap) {
          if (data[(y * c.width + x) * 4] > 140) {
            ptsOut.push({ u: (x / c.width) * 2 - 1, v: 1 - (y / c.height) * 2 });
          }
        }
      }
      if (ptsOut.length <= FORM_MAX || gap === 8) return ptsOut;
    }
    return [];
  }

  // 3. Single hero wish lanterns
  const wishLanterns = [];
  let releasedCount = 0;
  let densityBoost = 0.9;

  function spawnWish(originX, originY, originZ, wishText = '') {
    const grp = new T.Group();
    const shell = new T.Mesh(shellGeo, ambientMat);
    shell.scale.setScalar(1.08);
    grp.add(shell);
    const halo = new T.Sprite(new T.SpriteMaterial({
      map: crispHaloTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.72,
    }));
    halo.scale.setScalar(2.0);
    halo.position.y = 0.28;
    grp.add(halo);
    let ptLight = null;
    if (wishLanterns.filter((w) => w.ptLight).length < 3) {
      ptLight = new T.PointLight(0xff9b3d, 3.2, 12, 1.5);
      ptLight.position.y = 0.2;
      grp.add(ptLight);
    }
    grp.position.set(originX, originY, originZ);
    scene.add(grp);
    wishLanterns.push({
      grp, ptLight, bornAt: -1,
      vx: (Math.random() - 0.5) * 0.35, vz: -0.55 - Math.random() * 0.45, vy: 0.95 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2, wishText,
    });
    releasedCount++;
    return releasedCount;
  }

  function releaseFromCamera(camera, wishText = '') {
    const dir = new T.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
    dir.normalize();
    return spawnWish(
      camera.position.x + dir.x * 2.4,
      Math.max(1.35, camera.position.y - 0.15),
      camera.position.z + dir.z * 2.4,
      wishText
    );
  }

  function releaseGrandWave(centerX = 0, centerZ = 18) {
    launchFormation(pointsFromText('长安'), -48, 26.5, 42, 20);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spawnWish(centerX + Math.cos(a) * 3.5, 1.8 + (i % 3) * 0.7, centerZ + Math.sin(a) * 3.5 - 4);
    }
  }

  function setDensity(mult) { densityBoost = mult; }

  const mat4 = new T.Matrix4();
  const quat = new T.Quaternion();
  const euler = new T.Euler();
  const pos = new T.Vector3();
  const scl = new T.Vector3();

  function update(t, camera) {
    // 1. Ambient drifting lanterns
    const vis = Math.min(COUNT, Math.round(COUNT * Math.min(1, densityBoost)));
    ambientMesh.count = vis;
    ambientHalos.count = vis;
    for (let i = 0; i < vis; i++) {
      const d = ambientData[i];
      const y = 10 + ((d.baseY - 10 + t * d.speed) % 44);
      const swayX = Math.sin(t * 0.65 + d.phase) * 0.95 + Math.sin(t * 0.15 + i) * d.driftX * 4;
      const swayZ = Math.cos(t * 0.52 + d.phase) * 0.65;
      const tilt = Math.sin(t * 1.1 + d.phase) * 0.08;
      const fade = Math.min(1, (y - 10) / 5) * Math.min(1, (54 - y) / 7);
      const s = d.scale * Math.max(0.01, fade);
      pos.set(d.x + swayX, y, d.z + swayZ);
      euler.set(tilt * 0.6, d.phase + t * 0.15, tilt);
      quat.setFromEuler(euler);
      scl.set(s, s, s);
      mat4.compose(pos, quat, scl);
      ambientMesh.setMatrixAt(i, mat4);
      pos.y += 0.25 * s;
      if (camera) quat.copy(camera.quaternion);
      scl.set(s * 1.4, s * 1.4, 1);
      mat4.compose(pos, quat, scl);
      ambientHalos.setMatrixAt(i, mat4);
    }
    ambientMesh.instanceMatrix.needsUpdate = true;
    ambientHalos.instanceMatrix.needsUpdate = true;

    // 2. 220-lantern Sky Formation Swarm
    if (formation.active && formation.nodes.length) {
      if (formation.bornAt < 0) formation.bornAt = t;
      const elapsed = t - formation.bornAt;
      if (elapsed > formation.duration) {
        formation.active = false;
        formMesh.count = 0;
        formHalos.count = 0;
        ascentTrails.visible = false;
      } else {
        const n = formation.nodes.length;
        formMesh.count = n;
        formHalos.count = n;
        const showTrails = elapsed < 5.2;
        ascentTrails.visible = showTrails;
        trailMat.opacity = showTrails ? Math.max(0, 0.42 * (1 - elapsed / 5.2)) : 0;

        for (let i = 0; i < n; i++) {
          const nd = formation.nodes[i];
          const u = Math.max(0, Math.min(1, (elapsed - nd.delay) / 3.4));
          const e = 1 - Math.pow(1 - u, 3);
          const riseAfter = Math.max(0, elapsed - 22) * 1.5;
          const fadeOut = elapsed > 25 ? Math.max(0.01, 1 - (elapsed - 25) / 5) : Math.min(1, u * 3);
          const x = nd.sx + (nd.tx - nd.sx) * e + Math.sin(t * 1.1 + nd.phase) * 0.14;
          const y = nd.sy + (nd.ty - nd.sy) * e + Math.cos(t * 0.85 + nd.phase) * 0.11 + riseAfter;
          const z = nd.sz + (nd.tz - nd.sz) * e;
          const s = (0.78 + 0.12 * Math.sin(t * 2.8 + nd.phase)) * fadeOut;

          if (showTrails) {
            const li = i * 6;
            const prevU = Math.max(0, u - 0.11);
            const prevE = 1 - Math.pow(1 - prevU, 3);
            trailPos[li] = x;
            trailPos[li + 1] = y;
            trailPos[li + 2] = z;
            trailPos[li + 3] = nd.sx + (nd.tx - nd.sx) * prevE;
            trailPos[li + 4] = nd.sy + (nd.ty - nd.sy) * prevE;
            trailPos[li + 5] = nd.sz + (nd.tz - nd.sz) * prevE;
          }

          pos.set(x, y, z);
          euler.set(0, nd.phase + t * 0.2, Math.sin(t * 1.4 + nd.phase) * 0.05);
          quat.setFromEuler(euler);
          scl.set(s, s, s);
          mat4.compose(pos, quat, scl);
          formMesh.setMatrixAt(i, mat4);

          pos.y += 0.24 * s;
          if (camera) quat.copy(camera.quaternion);
          scl.set(s * 1.18, s * 1.18, 1);
          mat4.compose(pos, quat, scl);
          formHalos.setMatrixAt(i, mat4);
        }
        formMesh.instanceMatrix.needsUpdate = true;
        formHalos.instanceMatrix.needsUpdate = true;
        if (showTrails) {
          trailGeo.setDrawRange(0, n * 2);
          trailPosAttr.needsUpdate = true;
        }
      }
    }

    // 3. Wish lanterns
    for (let i = wishLanterns.length - 1; i >= 0; i--) {
      const w = wishLanterns[i];
      if (w.bornAt < 0) w.bornAt = t;
      const age = t - w.bornAt;
      if (age > 45) { scene.remove(w.grp); wishLanterns.splice(i, 1); continue; }
      const easeIn = Math.min(1, age * 1.4);
      w.grp.position.x += (w.vx + Math.sin(t * 0.9 + w.phase) * 0.22) * 0.016 * easeIn;
      w.grp.position.y += w.vy * 0.016 * (0.4 + 0.6 * easeIn);
      w.grp.position.z += (w.vz + Math.cos(t * 0.7 + w.phase) * 0.18) * 0.016 * easeIn;
      w.grp.rotation.z = Math.sin(t * 1.5 + w.phase) * 0.09;
      const fadeOut = age > 35 ? Math.max(0.01, 1 - (age - 35) / 10) : 1;
      w.grp.scale.setScalar(easeIn * fadeOut);
      if (w.ptLight) w.ptLight.intensity = (2.8 + 0.5 * Math.sin(t * 9 + w.phase)) * fadeOut;
    }
  }

  return {
    releaseFromCamera,
    releaseGrandWave,
    launchFormation,
    pointsFromText,
    setDensity,
    getReleasedCount: () => releasedCount,
    update,
  };
}

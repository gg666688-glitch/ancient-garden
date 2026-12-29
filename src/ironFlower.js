import * as T from 'three';
import { loadTangProp } from './propsLoader.js';

/**
 * 方向 1A：盛唐非遗 · 实景挥棒打铁花（真实鼠标挥击物理！告别无聊空格进度条！）
 *  - Blender-sculpted stone smelting forge at (0, 0, 21.5)
 *  - Incandescent molten-iron orbs physically launch upward from the furnace into 3D space with a glowing apex ring
 *  - Player directly SLASHES / SWIPES their mouse (driving a 3D glowing willow paddle + golden slash ribbon)
 *    right through the mid-air molten orb!
 *  - Your mouse slash DIRECTION and SPEED physically steer the 2,400 streaked golden willow sparks across Chang'an!
 */
export function createIronFlower(scene, audio, hooks = {}) {
  const origin = new T.Vector3(0, 0, 21.5);
  const furnace = new T.Group();
  furnace.position.copy(origin);
  furnace.name = '打铁花熔炉';

  const fallback = new T.Mesh(
    new T.CylinderGeometry(0.55, 0.72, 0.82, 12),
    new T.MeshStandardMaterial({ color: 0x2a2220, roughness: 0.85 })
  );
  fallback.position.y = 0.41;
  furnace.add(fallback);

  loadTangProp('tang_iron_forge.glb', scene)
    .then((glb) => {
      furnace.remove(fallback);
      glb.scale.setScalar(1.05);
      furnace.add(glb);
    })
    .catch((e) => console.warn('[IronForge] fallback:', e.message));

  const flashLight = new T.PointLight(0xff922e, 2.8, 32, 1.2);
  flashLight.position.set(0, 1.85, 0);
  furnace.add(flashLight);
  scene.add(furnace);

  // === First-person 3D Willow Strike Paddle (花棒) held at a natural ready angle to the right, swinging on slash! ===
  const paddleGroup = new T.Group();
  paddleGroup.visible = false;
  const woodMat = new T.MeshStandardMaterial({ color: 0x4f2412, roughness: 0.65 });
  const hotWoodMat = new T.MeshStandardMaterial({
    color: 0x7c3416, roughness: 0.48, emissive: 0xff6e18, emissiveIntensity: 0.35
  });
  const handle = new T.Mesh(new T.CylinderGeometry(0.012, 0.016, 0.62, 8), woodMat);
  handle.position.y = -0.16;
  const blade = new T.Mesh(new T.BoxGeometry(0.068, 0.20, 0.020), hotWoodMat);
  blade.position.y = 0.20;
  paddleGroup.add(handle, blade);
  scene.add(paddleGroup);

  // === Flying Molten-Iron Target Orbs tossed up from the crucible for player to SLASH in mid-air! ===
  const orbGeo = new T.SphereGeometry(0.19, 16, 12);
  const orbMat = new T.MeshBasicMaterial({ color: 0xffe082 });
  const orbHaloGeo = new T.RingGeometry(0.24, 0.275, 28);
  const orbHaloMat = new T.MeshBasicMaterial({
    color: 0xff9a2e, transparent: true, opacity: 0.78, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false
  });
  const orbPerfectMat = new T.MeshBasicMaterial({
    color: 0xfff0a8, transparent: true, opacity: 0.92, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false
  });

  const activeOrbs = []; // { grp, ring, x, y, z, vx, vy, vz, age, hit, apexReached }

  function tossOrb(spreadX = null) {
    const grp = new T.Group();
    const core = new T.Mesh(orbGeo, orbMat);
    const ring = new T.Mesh(orbHaloGeo, orbHaloMat);
    grp.add(core, ring);
    const sx = origin.x + (Math.random() - 0.5) * 0.35;
    const tx = spreadX !== null ? spreadX : (Math.random() - 0.5) * 2.4;
    grp.position.set(sx, 1.05, origin.z + 0.15);
    scene.add(grp);
    activeOrbs.push({
      grp, ring,
      x: sx, y: 1.05, z: origin.z + 0.15,
      vx: (tx - sx) * 0.72,
      vy: 4.55 + Math.random() * 0.75,
      vz: 0.55 + Math.random() * 0.4,
      age: 0,
      hit: false,
    });
  }

  // === 2,400 Velocity-Stretched Molten Willow Streaks (LineSegments + crisp tiny ember tips) ===
  const MAX = 2400;
  const linePos = new Float32Array(MAX * 2 * 3);
  const lineCol = new Float32Array(MAX * 2 * 3);
  const lineGeo = new T.BufferGeometry();
  const linePosAttr = new T.BufferAttribute(linePos, 3).setUsage(T.DynamicDrawUsage);
  const lineColAttr = new T.BufferAttribute(lineCol, 3).setUsage(T.DynamicDrawUsage);
  lineGeo.setAttribute('position', linePosAttr);
  lineGeo.setAttribute('color', lineColAttr);
  const streakLines = new T.LineSegments(lineGeo, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.96, blending: T.AdditiveBlending, depthWrite: false
  }));
  streakLines.frustumCulled = false; streakLines.renderOrder = 14;
  scene.add(streakLines);

  const ptPos = new Float32Array(MAX * 3);
  const ptCol = new Float32Array(MAX * 3);
  const ptSz = new Float32Array(MAX);
  const ptGeo = new T.BufferGeometry();
  const ptPosAttr = new T.BufferAttribute(ptPos, 3).setUsage(T.DynamicDrawUsage);
  const ptColAttr = new T.BufferAttribute(ptCol, 3).setUsage(T.DynamicDrawUsage);
  const ptSzAttr = new T.BufferAttribute(ptSz, 1).setUsage(T.DynamicDrawUsage);
  ptGeo.setAttribute('position', ptPosAttr);
  ptGeo.setAttribute('sparkCol', ptColAttr);
  ptGeo.setAttribute('sparkSize', ptSzAttr);

  const ratioU = { value: 400 };
  const tipPoints = new T.Points(ptGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ratio: ratioU },
    vertexShader: `
      attribute vec3 sparkCol; attribute float sparkSize; varying vec3 vCol; uniform float ratio;
      void main() {
        vCol = sparkCol;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(sparkSize * ratio / max(-mv.z, 1.2), 1.4, 6.4);
      }`,
    fragmentShader: `
      varying vec3 vCol;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = pow(max(0.0, 1.0 - d), 2.4);
        gl_FragColor = vec4(vCol * (1.1 + core * 0.9), core);
      }`,
  }));
  tipPoints.frustumCulled = false; tipPoints.renderOrder = 15;
  scene.add(tipPoints);

  const sparks = [];
  let flashEnergy = 0, shakeEnergy = 0, strikeCount = 0, combo = 0;
  let active = false, tossTimer = 0.35;
  let cursorNdcX = 0, cursorNdcY = 0, slashVelX = 0, slashVelY = 0, swingFlash = 0;

  function eruptBurst(src, p, dirBiasX = 0, dirBiasY = 0, life = null, nowT = 0) {
    const count = Math.min(MAX - 80, Math.round(620 + 680 * p));
    flashEnergy = Math.max(flashEnergy, 26 * p);
    shakeEnergy = Math.max(shakeEnergy, 0.095 * p);
    strikeCount++;

    audio?.sfx?.('ironSlash', p);
    audio?.burst?.(0.95 * p, undefined, src.x, src.y + 4, src.z, nowT);
    life?.watch?.(nowT, src.x, src.z);

    for (let i = 0; i < count; i++) {
      if (sparks.length >= MAX) sparks.shift();
      const theta = Math.random() * Math.PI * 2;
      const tier = Math.random();
      const spread = tier < 0.58
        ? (2.4 + Math.random() * 6.0) * (0.85 + 0.35 * p)
        : (0.4 + Math.random() * 2.8) * (0.8 + 0.35 * p);
      const vy = (tier < 0.58 ? (5.4 + Math.random() * 6.8) : (8.8 + Math.random() * 6.6)) * (0.82 + 0.32 * p) + dirBiasY * 3.8;
      const hot = Math.random();
      sparks.push({
        x: src.x + (Math.random() - 0.5) * 0.25,
        y: src.y + (Math.random() - 0.5) * 0.25,
        z: src.z + (Math.random() - 0.5) * 0.25,
        vx: Math.cos(theta) * spread + dirBiasX * 5.2,
        vy,
        vz: Math.sin(theta) * spread - 1.2,
        life: 1.55 + Math.random() * 1.45,
        age: 0,
        sz: 0.022 + Math.random() * 0.032 * p,
        tail: 0.072 + Math.random() * 0.055,
        hot,
        bounced: false,
      });
    }
    return { count, strikeCount, power: p };
  }

  // Direct scripted strike (for celebrations / grand show / Spacebar fallback)
  function strike(power = 1.0, worldPos = null, life = null, nowT = 0) {
    if (!worldPos && active && activeOrbs.length) {
      // Strike the highest currently airborne molten orb!
      let best = activeOrbs[0];
      for (const o of activeOrbs) if (o.y > best.y) best = o;
      return hitOrb(best, 0, 1.0, life, nowT);
    }
    const src = worldPos || new T.Vector3(origin.x, 3.0, origin.z);
    return eruptBurst(src, Math.max(0.55, Math.min(1.45, power)), 0, 0.4, life, nowT);
  }

  function hitOrb(orb, biasX, biasY, life, nowT) {
    orb.hit = true;
    // Perfect apex timing: orb is near peak height (|vy| < 1.65 & y > 2.3)
    const isPerfect = Math.abs(orb.vy) < 1.85 && orb.y > 2.15;
    combo++;
    const p = isPerfect ? Math.min(1.48, 1.24 + combo * 0.05) : 0.96;
    const res = eruptBurst(new T.Vector3(orb.x, orb.y, orb.z), p, biasX, Math.max(0.1, biasY), life, nowT);
    swingFlash = 1.0;
    const reward = (isPerfect ? 28 : 15) + Math.min(30, (combo - 1) * 6);
    audio?.sfx?.('coin');
    hooks.onHit?.({ isPerfect, combo, reward, strikeCount });
    scene.remove(orb.grp);
    const idx = activeOrbs.indexOf(orb);
    if (idx >= 0) activeOrbs.splice(idx, 1);
    return res;
  }

  const tmpProj = new T.Vector3();

  /** Called on pointermove / pointerdown in Iron Flower mode to physically SLASH mid-air molten orbs! */
  function handleSlash(ndcX, ndcY, dxNdc, dyNdc, camera, life, nowT, isClick = false) {
    cursorNdcX = ndcX; cursorNdcY = ndcY;
    slashVelX = dxNdc * 38; slashVelY = dyNdc * 38;
    const speed = Math.hypot(dxNdc, dyNdc);
    if (!isClick && speed < 0.012) return false;

    // Emit fiery swing sparks from the moving willow paddle
    if (sparks.length < MAX - 6 && (isClick || speed > 0.025)) {
      sparks.push({
        x: paddleGroup.position.x, y: paddleGroup.position.y + 0.15, z: paddleGroup.position.z,
        vx: slashVelX * 0.4 + (Math.random() - 0.5), vy: 1.2 + slashVelY * 0.3, vz: -1.5,
        life: 0.35, age: 0, sz: 0.018, tail: 0.045, hot: 0.95, bounced: true,
      });
    }

    // Check screen-space proximity between mouse slash cursor and every airborne molten orb!
    const hitRadius = isClick ? 0.22 : 0.18;
    for (let i = activeOrbs.length - 1; i >= 0; i--) {
      const o = activeOrbs[i];
      tmpProj.set(o.x, o.y, o.z).project(camera);
      if (tmpProj.z < -1 || tmpProj.z > 1) continue;
      const dist = Math.hypot(tmpProj.x - ndcX, tmpProj.y - ndcY);
      if (dist < hitRadius) {
        const biasX = Math.max(-1.2, Math.min(1.2, dxNdc * 14));
        const biasY = Math.max(-0.3, Math.min(1.2, dyNdc * 14 + 0.45));
        hitOrb(o, biasX, biasY, life, nowT);
        return true;
      }
    }
    if (isClick && activeOrbs.length === 0) {
      // Clicking when no orb is in air immediately tosses a fresh blazing molten iron orb!
      tossOrb();
    }
    return false;
  }

  function setActive(flag) {
    active = !!flag;
    paddleGroup.visible = active;
    if (active) {
      combo = 0;
      tossTimer = 0.25;
      tossOrb(0); // Immediately toss first blazing molten orb so player can slash right away!
    } else {
      for (const o of activeOrbs) scene.remove(o.grp);
      activeOrbs.length = 0;
    }
  }

  function update(dt, t, camera, canvasHeight) {
    ratioU.value = (0.5 * (canvasHeight || 800)) / Math.tan(((camera?.fov || 50) * Math.PI) / 360);

    // Position 3D willow paddle smoothly in front of camera tracking mouse slash!
    if (active && camera) {
      tossTimer -= dt;
      if (tossTimer <= 0 && activeOrbs.length < 2) {
        tossOrb();
        tossTimer = Math.max(1.15, 1.85 - Math.min(0.6, combo * 0.05));
      }
      const fwd = new T.Vector3();
      const right = new T.Vector3();
      const up = new T.Vector3();
      camera.getWorldDirection(fwd);
      right.crossVectors(fwd, camera.up).normalize();
      up.crossVectors(right, fwd).normalize();

      paddleGroup.position.copy(camera.position)
        .addScaledVector(fwd, 1.32)
        .addScaledVector(right, 0.34 + cursorNdcX * 0.58)
        .addScaledVector(up, -0.26 + cursorNdcY * 0.36);
      paddleGroup.lookAt(camera.position.clone().addScaledVector(fwd, 4));
      paddleGroup.rotateZ(0.42 - cursorNdcX * 0.65 - slashVelX * 0.16);
      paddleGroup.rotateX(0.28 - swingFlash * 1.05);
      slashVelX *= 0.82; slashVelY *= 0.82;
      swingFlash = Math.max(0, swingFlash - dt * 5.2);
    }

    // Step airborne molten target orbs
    for (let i = activeOrbs.length - 1; i >= 0; i--) {
      const o = activeOrbs[i];
      o.age += dt;
      // Gentle lower gravity near apex gives a super satisfying martial-arts slash window!
      const grav = Math.abs(o.vy) < 1.4 ? 3.2 : 5.4;
      o.vy -= grav * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      o.grp.position.set(o.x, o.y, o.z);
      if (camera) o.ring.lookAt(camera.position);

      const isPerfect = Math.abs(o.vy) < 1.85 && o.y > 2.15;
      o.ring.material = isPerfect ? orbPerfectMat : orbHaloMat;
      const pulse = isPerfect ? (1.18 + 0.18 * Math.sin(t * 24)) : 0.92;
      o.ring.scale.setScalar(pulse);

      // Trail embers from flying molten orb
      if (Math.random() < 0.65 && sparks.length < MAX - 4) {
        sparks.push({
          x: o.x, y: o.y, z: o.z,
          vx: (Math.random() - 0.5) * 0.9, vy: -0.5 - Math.random(), vz: (Math.random() - 0.5) * 0.9,
          life: 0.45, age: 0, sz: 0.022, tail: 0.05, hot: 1.0, bounced: true,
        });
      }

      if (o.y <= 0.15 || o.age > 3.5) {
        // Missed orb splashes on cobblestones
        scene.remove(o.grp);
        activeOrbs.splice(i, 1);
        if (combo > 0) {
          combo = 0;
          audio?.sfx?.('ironMiss');
          hooks.onMiss?.();
        }
      }
    }

    // Ambient crucible embers
    if (Math.random() < 0.5 && sparks.length < MAX - 10) {
      sparks.push({
        x: origin.x + (Math.random() - 0.5) * 0.42, y: 0.94, z: origin.z + (Math.random() - 0.5) * 0.42,
        vx: (Math.random() - 0.5) * 0.45, vy: 1.6 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 0.45,
        life: 0.85 + Math.random() * 0.65, age: 0, sz: 0.016, tail: 0.05, hot: 0.78, bounced: true,
      });
    }

    flashEnergy = Math.max(0, flashEnergy - dt * 19.0);
    shakeEnergy = Math.max(0, shakeEnergy - dt * 0.36);
    flashLight.intensity = 2.6 + 0.55 * Math.sin(t * 8.2) + flashEnergy;
    flashLight.position.y = 1.6 + Math.min(2.8, flashEnergy * 0.12);

    const g = 9.6;
    let write = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      const drag = 1 - dt * 0.52;
      s.vx *= drag; s.vz *= drag; s.vy -= g * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;

      if (s.y <= 0.025) {
        s.y = 0.025;
        if (!s.bounced && Math.abs(s.vy) > 2.2 && sparks.length < MAX - 2 && Math.random() < 0.25) {
          const ang = Math.random() * Math.PI * 2;
          sparks.push({
            x: s.x, y: 0.04, z: s.z,
            vx: Math.cos(ang) * (1.2 + Math.random() * 2.0), vy: 1.4 + Math.random() * 2.2, vz: Math.sin(ang) * (1.2 + Math.random() * 2.0),
            life: 0.42 + Math.random() * 0.35, age: 0, sz: 0.015, tail: 0.04, hot: 0.9, bounced: true,
          });
        }
        s.vy = Math.abs(s.vy) * (s.bounced ? 0.22 : 0.46);
        s.vx *= 0.66; s.vz *= 0.66; s.bounced = true;
      }

      const u = 1 - s.age / s.life;
      const flicker = 0.78 + 0.22 * Math.sin(t * 48 + i * 2.7);
      const bHead = Math.pow(u, 0.72) * flicker;
      const rH = bHead * 1.15;
      const gH = bHead * (0.28 + 0.68 * u * (0.45 + 0.55 * s.hot));
      const bH = bHead * (0.04 + 0.46 * u * u * s.hot);

      const tLen = s.tail * (0.55 + 0.65 * u);
      const li = write * 6;
      linePos[li] = s.x; linePos[li + 1] = s.y; linePos[li + 2] = s.z;
      linePos[li + 3] = s.x - s.vx * tLen;
      linePos[li + 4] = Math.max(0.02, s.y - s.vy * tLen);
      linePos[li + 5] = s.z - s.vz * tLen;
      lineCol[li] = rH; lineCol[li + 1] = gH; lineCol[li + 2] = bH;
      lineCol[li + 3] = rH * 0.35; lineCol[li + 4] = gH * 0.14; lineCol[li + 5] = 0.01;

      const pi = write * 3;
      ptPos[pi] = s.x; ptPos[pi + 1] = s.y; ptPos[pi + 2] = s.z;
      ptCol[pi] = rH * 1.1; ptCol[pi + 1] = gH * 1.05; ptCol[pi + 2] = bH * 1.1;
      ptSz[write] = s.sz * (0.55 + 0.55 * u);
      write++;
    }

    lineGeo.setDrawRange(0, write * 2); linePosAttr.needsUpdate = true; lineColAttr.needsUpdate = true;
    ptGeo.setDrawRange(0, write); ptPosAttr.needsUpdate = true; ptColAttr.needsUpdate = true; ptSzAttr.needsUpdate = true;
  }

  return {
    origin, furnace, strike, setActive, handleSlash, tossOrb, update,
    getShake: () => shakeEnergy,
    getCombo: () => combo,
    getStrikeCount: () => strikeCount,
    getOrbCount: () => activeOrbs.length,
  };
}

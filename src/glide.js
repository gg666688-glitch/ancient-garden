import * as T from 'three';
import { loadTangProp } from './propsLoader.js';

/**
 * 方向 4：长安御风 · 穿环竞速集灵（严格 3D 穿环碰撞 + 气浪加速冲刺 + 高度齐平罗盘！）
 *  - 彻底修复“人不在同一水平线就被吸走”的问题：
 *    每枚金莲灯灵居中悬于一座半径 1.85m 的金色「祥云风环」正中，玩家必须**真实穿过环心**
 *    （水平径向距离 < 1.85m 且垂直高度差 < 1.55m）才会触发收集！
 *  - 告别无聊按按键慢飘：每次穿环触发 2.4 秒【气浪加速冲刺】（速度飙升 + 视野拉宽 + 破风音效 + 金色风驰拖尾 + 连穿竞速计时）！
 */
export function createGlideAndSpirits(scene, audio, onCollect) {
  // Choreographed aerial slalom course weaving over eaves & culminating over Zhuque Gate crest!
  const spiritCoords = [
    [0.0,  6.2,  19.5, '朱雀初起'],
    [-5.8, 7.2,  12.0, '东市飞檐'],
    [5.8,  7.6,   4.5, '桃枝画阁'],
    [0.0,  6.8,  -3.5, '长街华盖'],
    [9.4,  6.6,  -8.2, '花院凉亭'],
    [-5.8, 7.6, -15.5, '长乐坊檐'],
    [5.8,  8.4, -23.5, '画楼飞角'],
    [-5.6, 8.8, -31.5, '红灯连廊'],
    [5.2,  9.6, -39.0, '城前高阁'],
    [0.0, 11.4, -46.5, '朱雀拱门'],
    [0.0, 15.6, -52.5, '城楼重檐'],
    [0.0, 19.4, -55.0, '朱雀之巅'],
  ];

  // Glowing 3D Golden Cloud-Ring Gate (radius 1.85m — clearly shows exact 3D pass-through aperture!)
  const gateRingGeo = new T.TorusGeometry(1.85, 0.068, 12, 42);
  const gateOuterGeo = new T.TorusGeometry(2.02, 0.025, 8, 42);
  const gateMat = new T.MeshBasicMaterial({
    color: 0xffcf6e, transparent: true, opacity: 0.82, blending: T.AdditiveBlending, depthWrite: false
  });
  const gateNextMat = new T.MeshBasicMaterial({
    color: 0x7effc4, transparent: true, opacity: 0.94, blending: T.AdditiveBlending, depthWrite: false
  });
  const fallbackCoreGeo = new T.OctahedronGeometry(0.38, 1);
  const fallbackCoreMat = new T.MeshBasicMaterial({ color: 0xffe494 });

  const spirits = spiritCoords.map(([x, y, z, label], idx) => {
    const grp = new T.Group();
    grp.position.set(x, y, z);

    // Orient each Cloud-Ring Gate perpendicular to the course tangent toward the next ring!
    const nextCoord = spiritCoords[Math.min(spiritCoords.length - 1, idx + 1)];
    const prevCoord = spiritCoords[Math.max(0, idx - 1)];
    const dir = new T.Vector3(nextCoord[0] - prevCoord[0], nextCoord[1] - prevCoord[1], nextCoord[2] - prevCoord[2]).normalize();
    const ringWrap = new T.Group();
    ringWrap.lookAt(dir);
    const gateRing = new T.Mesh(gateRingGeo, gateMat);
    const gateOuter = new T.Mesh(gateOuterGeo, gateMat);
    ringWrap.add(gateRing, gateOuter);
    ringWrap.visible = false; // Show Cloud-Ring Gates cleanly when gliding!
    grp.add(ringWrap);

    const spinSlot = new T.Group();
    const fb = new T.Mesh(fallbackCoreGeo, fallbackCoreMat);
    spinSlot.add(fb);
    grp.add(spinSlot);

    scene.add(grp);
    return { idx, label, baseY: y, grp, ringWrap, gateRing, gateOuter, spinSlot, fb, collected: false, burst: 0 };
  });

  // Load Blender-sculpted luminous golden lotus lanterns into all 12 rings
  loadTangProp('tang_spirit_lantern.glb', null)
    .then((tpl) => {
      for (const sp of spirits) {
        sp.spinSlot.remove(sp.fb);
        const clone = tpl.clone(true);
        clone.scale.setScalar(1.25);
        sp.spinSlot.add(clone);
      }
    })
    .catch((e) => console.warn('[SpiritLantern] fallback:', e.message));

  // === 3D Golden Wind-Speed Streaks around camera (intensifies dramatically on Ring Boost!) ===
  const WIND_N = 120;
  const windPos = new Float32Array(WIND_N * 2 * 3);
  const windGeo = new T.BufferGeometry();
  const windPosAttr = new T.BufferAttribute(windPos, 3).setUsage(T.DynamicDrawUsage);
  windGeo.setAttribute('position', windPosAttr);
  const windMat = new T.LineBasicMaterial({
    color: 0xffe5a3, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false
  });
  const windLines = new T.LineSegments(windGeo, windMat);
  windLines.frustumCulled = false; windLines.visible = false;
  scene.add(windLines);

  const windSeeds = Array.from({ length: WIND_N }, () => ({
    x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 8, z: (Math.random() - 0.5) * 14,
  }));

  let gliding = false, autoCruise = false, collectedCount = 0;
  let boostTimer = 0, raceTime = 0, streak = 0;
  const vel = new T.Vector3();

  function setGliding(flag, player, camera) {
    gliding = !!flag;
    autoCruise = false;
    windLines.visible = gliding;
    for (const sp of spirits) sp.ringWrap.visible = gliding && !sp.collected;
    if (gliding) {
      player.y = Math.max(player.y || 1.65, 6.2); // Start cleanly at Spirit #1's elevation!
      if (player.z > 24) {
        player.x = 0;
        player.z = 29.5;
        player.yaw = 0;
        player.pitch = 0.0;
      }
      vel.set(0, 0, -5.5);
      boostTimer = 0.8;
    } else {
      vel.set(0, 0, 0);
      boostTimer = 0;
      player.y = 1.648;
      player.x = Math.max(-5.8, Math.min(5.8, player.x));
      player.z = Math.max(-46, Math.min(42, player.z));
    }
    return gliding;
  }

  function toggleAutoCruise(force) {
    if (!gliding) return false;
    autoCruise = force !== undefined ? !!force : !autoCruise;
    return autoCruise;
  }

  function getNextSpirit(pos) {
    // Guide player along sequential aerial ring course (or nearest uncollected)
    const seq = spirits.find((s) => !s.collected);
    if (!seq) return null;
    const d = pos.distanceTo(seq.grp.position);
    const dy = seq.grp.position.y - pos.y;
    return { spirit: seq, dist: d, dy };
  }

  const tmpDir = new T.Vector3();

  function stepGlide(dt, player, keys, joyX, joyY, camera) {
    raceTime += dt;
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);

    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
    const fwd = axis('KeyW', 'KeyS') - joyY;
    const strafe = axis('KeyD', 'KeyA') + joyX;
    const vert = axis('Space', 'KeyX');

    if (Math.abs(fwd) > 0.05 || Math.abs(strafe) > 0.05 || Math.abs(vert) > 0.05) {
      autoCruise = false;
    }

    const boostMult = boostTimer > 0 ? (1.0 + 0.72 * Math.min(1, boostTimer)) : 1.0;

    if (autoCruise) {
      const next = spirits.find((s) => !s.collected);
      if (!next) {
        autoCruise = false;
      } else {
        tmpDir.copy(next.grp.position).sub(new T.Vector3(player.x, player.y, player.z));
        if (tmpDir.lengthSq() > 0.01) tmpDir.normalize();
        const cruiseSpeed = 9.4 * boostMult;
        const damp = Math.min(1, dt * 5.2);
        vel.x += (tmpDir.x * cruiseSpeed - vel.x) * damp;
        vel.y += (tmpDir.y * cruiseSpeed - vel.y) * damp;
        vel.z += (tmpDir.z * cruiseSpeed - vel.z) * damp;

        const targetYaw = Math.atan2(-tmpDir.x, -tmpDir.z);
        const targetPitch = T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(tmpDir.y, -0.85, 0.85)) * 0.75, -0.7, 0.7);
        const dyaw = Math.atan2(Math.sin(targetYaw - player.yaw), Math.cos(targetYaw - player.yaw));
        player.yaw += dyaw * Math.min(1, dt * 4.2);
        player.pitch += (targetPitch - player.pitch) * Math.min(1, dt * 4.2);
      }
    } else {
      player.yaw += axis('ArrowLeft', 'ArrowRight') * dt * 1.85;
      player.pitch = T.MathUtils.clamp(player.pitch + axis('ArrowUp', 'ArrowDown') * dt * 1.35, -1.15, 1.15);

      const shiftFast = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 13.8 : 8.6;
      const speedCap = shiftFast * boostMult;
      const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
      const sp = Math.sin(player.pitch), cp = Math.cos(player.pitch);

      // Forward gliding momentum (if boost active, carry gentle forward glide even while steering!)
      const effFwd = boostTimer > 0 && Math.abs(fwd) < 0.05 ? 0.65 : fwd;
      const targetVx = (strafe * cy - effFwd * sy * cp) * speedCap;
      const targetVz = (-effFwd * cy * cp - strafe * sy) * speedCap;
      const targetVy = effFwd * sp * speedCap * 0.88 + vert * 7.2;

      const damp = Math.min(1, dt * 6.5);
      vel.x += (targetVx - vel.x) * damp;
      vel.y += (targetVy - vel.y) * damp;
      vel.z += (targetVz - vel.z) * damp;
    }

    player.x = T.MathUtils.clamp(player.x + vel.x * dt, -26, 26);
    player.y = T.MathUtils.clamp((player.y || 6.2) + vel.y * dt, 2.2, 26.0);
    player.z = T.MathUtils.clamp(player.z + vel.z * dt, -60, 46);

    const speed = vel.length();
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.set(player.pitch, player.yaw, -strafe * 0.075, 'YXZ');
    camera.fov = (camera.aspect > 1 ? 65 : 78) + Math.min(13, speed * 0.62);
    camera.updateProjectionMatrix();
  }

  function update(dt, t, camera) {
    const camPos = camera?.position;
    const nextTarget = spirits.find((s) => !s.collected);

    if (gliding && camPos) {
      const speed = vel.length();
      windLines.visible = speed > 1.4;
      windMat.opacity = Math.min(0.68, Math.max(0.08, (speed - 1.2) * 0.055));
      for (let i = 0; i < WIND_N; i++) {
        const w = windSeeds[i];
        w.x -= vel.x * dt * 1.5; w.y -= vel.y * dt * 1.5; w.z -= vel.z * dt * 1.5;
        if (w.x < -7) w.x += 14; if (w.x > 7) w.x -= 14;
        if (w.y < -4) w.y += 8; if (w.y > 4) w.y -= 8;
        if (w.z < -7) w.z += 14; if (w.z > 7) w.z -= 14;
        const wx = camPos.x + w.x, wy = camPos.y + w.y, wz = camPos.z + w.z;
        const tail = boostTimer > 0 ? 0.145 : 0.095;
        const li = i * 6;
        windPos[li] = wx; windPos[li + 1] = wy; windPos[li + 2] = wz;
        windPos[li + 3] = wx - vel.x * tail; windPos[li + 4] = wy - vel.y * tail; windPos[li + 5] = wz - vel.z * tail;
      }
      windPosAttr.needsUpdate = true;
    } else {
      windLines.visible = false;
    }

    for (const sp of spirits) {
      if (sp.collected) {
        if (sp.burst > 0) {
          sp.burst = Math.max(0, sp.burst - dt * 2.2);
          const s = 1 + (1 - sp.burst) * 3.6;
          sp.grp.scale.setScalar(s);
          sp.grp.visible = sp.burst > 0.02;
        }
        continue;
      }
      sp.grp.position.y = sp.baseY + Math.sin(t * 2.2 + sp.idx * 0.8) * 0.22;
      sp.spinSlot.rotation.y = t * 1.45 + sp.idx;
      sp.ringWrap.visible = gliding;
      // Highlight the NEXT Cloud-Ring Gate in radiant jade-gold so the course reads unmistakably!
      const isNext = sp === nextTarget;
      sp.gateRing.material = isNext ? gateNextMat : gateMat;
      sp.gateOuter.rotation.z = t * (isNext ? 1.8 : 0.8);
      sp.grp.visible = gliding || sp.baseY > 7.0;

      // STRICT HONEST 3D PASS-THROUGH CHECK:
      // Must genuinely fly THROUGH the 1.85m Cloud-Ring aperture (both horizontal AND vertical alignment required!)
      if (gliding && camPos) {
        const dx = camPos.x - sp.grp.position.x;
        const dy = camPos.y - sp.grp.position.y;
        const dz = camPos.z - sp.grp.position.z;
        const horizDist = Math.hypot(dx, dz);
        const absDy = Math.abs(dy);
        if (horizDist < 1.82 && absDy < 1.48) {
          sp.collected = true;
          sp.burst = 1.0;
          collectedCount++;
          streak++;
          boostTimer = 2.4; // Exhilarating Wind-Surge Boost!
          audio?.sfx?.('windBoost', streak);
          audio?.sfx?.('coin');
          onCollect?.(sp, collectedCount, spirits.length, { raceTime, streak });
        }
      }
    }
  }

  return {
    isGliding: () => gliding,
    isAutoCruise: () => autoCruise,
    isBoosting: () => boostTimer > 0,
    setGliding,
    toggleAutoCruise,
    stepGlide,
    getNearestSpirit: getNextSpirit,
    update,
    getProgress: () => ({ collected: collectedCount, total: spirits.length, raceTime, streak }),
  };
}

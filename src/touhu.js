import * as T from 'three';
import { loadTangProp } from './propsLoader.js';

/**
 * 方向 3：盛唐游艺大庙会（Blender 精雕道具升级版）
 *  A) 3D 物理投壶：Blender 精雕青铜鎏金双耳投壶 + 雕翎竹箭 + 丝滑金点抛物线 + 壶口/贯耳双判定 + 金环命中共振特效！
 *  B) 第一人称手持雕花六角红木宫灯（G键）：Blender 精雕六角宫灯 + 细腻朱红流苏 + 真实青石漫反射光源，优雅偏置不遮挡主视野！
 */
export function createTouhuAndHandLantern(scene, camera, audio, onCoins) {
  // === A. 3D 青铜鎏金双耳投壶 (Placed cleanly in open cobblestone bay at x=-3.45, z=26.6 — zero citizen obstruction!) ===
  const potPos = new T.Vector3(-3.45, 0, 26.6);
  const potGroup = new T.Group();
  potGroup.position.copy(potPos);
  potGroup.name = '盛唐投壶';

  const fallbackPot = new T.Mesh(
    new T.CylinderGeometry(0.14, 0.22, 1.05, 16),
    new T.MeshStandardMaterial({ color: 0x5d4a2c, roughness: 0.45, metalness: 0.7 })
  );
  fallbackPot.position.y = 0.525;
  potGroup.add(fallbackPot);

  loadTangProp('tang_touhu_pot.glb', scene)
    .then((glb) => {
      potGroup.remove(fallbackPot);
      potGroup.add(glb);
    })
    .catch((e) => console.warn('[TouhuPot] fallback:', e.message));

  // Warm showcase accent light right above the gilded pot
  const potLight = new T.PointLight(0xffbe63, 2.8, 7.5, 1.45);
  potLight.position.set(0.25, 1.78, 0.25);
  potGroup.add(potLight);

  // Expanding golden shockwave ring upon scoring!
  const hitRingMat = new T.MeshBasicMaterial({
    color: 0xffe48f,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const hitRing = new T.Mesh(new T.RingGeometry(0.12, 0.21, 32), hitRingMat);
  hitRing.rotation.x = -Math.PI / 2;
  hitRing.position.y = 1.12;
  potGroup.add(hitRing);
  scene.add(potGroup);

  // Refined tapered golden aiming dots (TINY 0.011m glowing gold beads — never chunky white balls!)
  const arcDots = [];
  const arcGroup = new T.Group();
  arcGroup.visible = false;
  const dotGeo = new T.SphereGeometry(0.011, 8, 6);
  const dotMatGold = new T.MeshBasicMaterial({
    color: 0xffd275,
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const dotMatLock = new T.MeshBasicMaterial({
    color: 0x7effc4,
    transparent: true,
    opacity: 0.92,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 22; i++) {
    const d = new T.Mesh(dotGeo, dotMatGold);
    d.scale.setScalar(1.12 - (i / 22) * 0.55);
    arcGroup.add(d);
    arcDots.push(d);
  }

  // Luminous target ring at trajectory's pot-lip crossing point
  const aimSpotMat = new T.MeshBasicMaterial({
    color: 0xffd982,
    transparent: true,
    opacity: 0.72,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const aimSpot = new T.Mesh(new T.RingGeometry(0.04, 0.075, 24), aimSpotMat);
  aimSpot.rotation.x = -Math.PI / 2;
  aimSpot.visible = false;
  arcGroup.add(aimSpot);
  scene.add(arcGroup);

  // Preload sculpted bamboo arrow template from Blender GLB
  let arrowTemplate = null;
  loadTangProp('tang_arrow.glb', scene)
    .then((glb) => {
      arrowTemplate = glb;
      // Add a poised arrow in first-person right hand when in Touhu mode!
      const poised = glb.clone(true);
      poised.scale.setScalar(0.75);
      poisedArrowHolder.add(poised);
    })
    .catch((e) => console.warn('[TangArrow] fallback:', e.message));

  const fallbackShaft = new T.CylinderGeometry(0.008, 0.008, 0.64, 8).rotateX(Math.PI / 2);
  const fallbackShaftMat = new T.MeshStandardMaterial({ color: 0xd9b372, roughness: 0.55 });
  const fallbackFletchMat = new T.MeshBasicMaterial({ color: 0xc92c24 });

  function makeArrowMesh() {
    if (arrowTemplate) return arrowTemplate.clone(true);
    const g = new T.Group();
    g.add(new T.Mesh(fallbackShaft, fallbackShaftMat));
    const f = new T.Mesh(new T.ConeGeometry(0.024, 0.11, 5).rotateX(-Math.PI / 2), fallbackFletchMat);
    f.position.z = -0.28;
    g.add(f);
    return g;
  }

  // First-person poised arrow held ready on the lower-right during Touhu aiming!
  const poisedArrowHolder = new T.Group();
  poisedArrowHolder.position.set(0.24, -0.19, -0.52);
  poisedArrowHolder.rotation.set(0.22, 0.18, 0);
  poisedArrowHolder.visible = false;
  camera.add(poisedArrowHolder);

  const arrows = [];
  let active = false;
  let score = 0;
  let streak = 0;
  let throwsTotal = 0;
  let hitRingAnim = 0;
  let aimLocked = false;

  function computeLaunch(cam, power) {
    const dir = new T.Vector3();
    cam.getWorldDirection(dir);
    const v = dir.clone();
    v.y += 0.44;
    v.normalize();
    const speed = 4.3 + power * 5.1;
    const start = cam.position.clone().addScaledVector(dir, 0.52);
    start.y -= 0.16;
    return { start, vel: v.multiplyScalar(speed) };
  }

  function updateAimArc(cam, power) {
    arcGroup.visible = active;
    poisedArrowHolder.visible = active;
    if (!active) return;

    // Pull poised arrow back subtly as player charges!
    poisedArrowHolder.position.z = -0.52 + power * 0.14;
    poisedArrowHolder.rotation.x = 0.22 + power * 0.12;

    const { start, vel } = computeLaunch(cam, power);
    const grav = 9.6;
    let locked = false;
    aimSpot.visible = false;

    for (let i = 0; i < arcDots.length; i++) {
      const tau = (i + 1) * 0.052;
      const px = start.x + vel.x * tau;
      const py = start.y + vel.y * tau - 0.5 * grav * tau * tau;
      const pz = start.z + vel.z * tau;
      arcDots[i].position.set(px, py, pz);
      arcDots[i].visible = py > 0.08;

      // Predict landing crossing near pot mouth height y = 1.09
      const vyNow = vel.y - grav * tau;
      if (!aimSpot.visible && vyNow < 0 && py <= 1.24 && py >= 0.85) {
        aimSpot.visible = true;
        aimSpot.position.set(px, 1.11, pz);
        const r = Math.hypot(px - potPos.x, pz - potPos.z);
        if (r < 0.22) locked = true;
      }
    }

    aimLocked = locked;
    const mat = locked ? dotMatLock : dotMatGold;
    for (const d of arcDots) d.material = mat;
    aimSpotMat.color.setHex(locked ? 0x7effc4 : 0xffd982);
  }

  function throwArrow(cam, power, onResult) {
    const { start, vel } = computeLaunch(cam, power);
    const mesh = makeArrowMesh();
    mesh.position.copy(start);
    scene.add(mesh);
    throwsTotal++;
    if (audio?.sfx) audio.sfx('touhuThrow', 0.8 + power * 0.4);
    arrows.push({ mesh, vel, age: 0, stuck: false, scored: false, onResult });
    if (arrows.length > 24) {
      const old = arrows.shift();
      scene.remove(old.mesh);
    }
  }

  // === B. 第一人称手持雕花六角红木宫灯 (Refined Proportion, NEVER Blocks Screen!) ===
  const handGroup = new T.Group();
  handGroup.visible = false;

  // Slender curved rosewood carrying pole tucked gracefully in the right foreground (visible & refined!)
  const poleMat = new T.MeshStandardMaterial({ color: 0x451a10, roughness: 0.48 });
  const pole = new T.Mesh(new T.CylinderGeometry(0.0055, 0.007, 0.44, 8), poleMat);
  pole.rotation.x = 0.94;
  pole.rotation.z = 0.14;
  pole.position.set(0.39, -0.22, -0.49);
  handGroup.add(pole);

  const lanternPivot = new T.Group();
  lanternPivot.position.set(0.37, -0.04, -0.68);
  handGroup.add(lanternPivot);

  const lanternModelSlot = new T.Group();
  lanternModelSlot.scale.setScalar(0.92);
  lanternPivot.add(lanternModelSlot);

  const silkMaterials = [];
  const lanternStyles = [
    { name: '暖金宫灯', silk: 0xffb347, em: 0xff9426, light: 0xff9d3d },
    { name: '朱红荷灯', silk: 0xff6247, em: 0xe63622, light: 0xff6c42 },
    { name: '碧玉仙灯', silk: 0x6ef0cb, em: 0x2ec79c, light: 0x62f2c8 },
  ];
  let styleIdx = 0;

  loadTangProp('tang_hand_lantern.glb', null)
    .then((glb) => {
      glb.traverse((o) => {
        if (o.isMesh && o.material && o.material.name && o.material.name.includes('Silk')) {
          silkMaterials.push(o.material);
        }
      });
      lanternModelSlot.add(glb);
    })
    .catch((e) => console.warn('[HandLantern] fallback:', e.message));

  // Real warm PointLight casting soft golden bounce light onto cobblestones & faces
  const handLight = new T.PointLight(0xff9d3d, 3.8, 11.5, 1.45);
  handLight.position.set(0, -0.16, 0);
  lanternPivot.add(handLight);

  camera.add(handGroup);
  if (!camera.parent) scene.add(camera);

  let carryingLantern = false;
  let tuckForMiniGame = false;

  function toggleHandLantern(forceState) {
    carryingLantern = forceState !== undefined ? !!forceState : !carryingLantern;
    handGroup.visible = carryingLantern;
    return carryingLantern;
  }

  function cycleLanternStyle() {
    styleIdx = (styleIdx + 1) % lanternStyles.length;
    const st = lanternStyles[styleIdx];
    handLight.color.setHex(st.light);
    for (const m of silkMaterials) {
      m.color?.setHex(st.silk);
      m.emissive?.setHex(st.em);
    }
    return st.name;
  }

  const tmpNext = new T.Vector3();

  function update(dt, t, walking = 0, miniActive = false) {
    tuckForMiniGame = miniActive;
    if (carryingLantern) {
      // Gracefully tuck lower-right during Touhu/Stall/Iron mini-games so it NEVER photobombs!
      const targetY = tuckForMiniGame ? -0.34 : 0.0;
      handGroup.position.y += (targetY - handGroup.position.y) * Math.min(1, dt * 8);
      lanternPivot.rotation.z = Math.sin(t * 2.4) * (0.05 + walking * 0.11);
      lanternPivot.rotation.x = Math.cos(t * 1.9) * (0.035 + walking * 0.08);
      handLight.intensity = 3.6 + 0.35 * Math.sin(t * 8.4);
    }

    // Animate hit shockwave ring on bronze pot
    if (hitRingAnim > 0) {
      hitRingAnim = Math.max(0, hitRingAnim - dt * 1.9);
      const u = 1 - hitRingAnim;
      hitRing.scale.setScalar(1 + u * 4.2);
      hitRingMat.opacity = hitRingAnim * 0.9;
    } else {
      hitRingMat.opacity = 0;
    }

    // Step flying Touhu arrows with gravity + mouth & twin-ear (贯耳) detection
    const grav = 9.6;
    for (const a of arrows) {
      if (a.stuck) continue;
      a.age += dt;
      a.vel.y -= grav * dt;
      tmpNext.copy(a.mesh.position).addScaledVector(a.vel, dt);
      a.mesh.lookAt(tmpNext);
      a.mesh.position.copy(tmpNext);

      const dx = a.mesh.position.x - potPos.x;
      const dz = a.mesh.position.z - potPos.z;
      const rMain = Math.hypot(dx, dz);
      // Twin side ears located at x = ±0.156, y = 1.035
      const rEarL = Math.hypot(dx + 0.156, dz);
      const rEarR = Math.hypot(dx - 0.156, dz);
      const hitEar = a.vel.y < 0 && a.mesh.position.y <= 1.12 && a.mesh.position.y >= 0.80 && (rEarL < 0.085 || rEarR < 0.085);
      const hitMain = a.vel.y < 0 && a.mesh.position.y <= 1.16 && a.mesh.position.y >= 0.74 && rMain < 0.195;

      if (hitEar || hitMain) {
        a.stuck = true;
        a.scored = true;
        hitRingAnim = 1.0;
        const stickX = hitEar ? potPos.x + (rEarL < rEarR ? -0.156 : 0.156) : potPos.x + dx * 0.42;
        const stickZ = hitEar ? potPos.z : potPos.z + dz * 0.42;
        a.mesh.position.set(stickX, 1.16, stickZ);
        a.mesh.rotation.set(Math.PI * 0.48 + (Math.random() - 0.5) * 0.14, Math.random() * Math.PI * 2, 0);
        score++;
        streak++;
        const reward = hitEar ? 50 : 20 + Math.min(30, (streak - 1) * 8);
        if (audio?.sfx) audio.sfx(hitEar ? 'touhuEar' : 'touhuHit');
        if (audio?.sfx) audio.sfx('coin');
        const label = hitEar
          ? `贯耳绝技！！双倍赏赐 +${reward} 文铜钱！`
          : streak >= 3
          ? `连中三元！投壶入樽 +${reward} 文铜钱`
          : `投壶入樽！连中 ${streak} 箭 +${reward} 文`;
        onCoins?.(reward, label);
        a.onResult?.(true, score, streak, reward, hitEar);
        continue;
      }

      if (a.mesh.position.y <= 0.04 || a.age > 4.5) {
        a.mesh.position.y = Math.max(0.04, a.mesh.position.y);
        a.stuck = true;
        streak = 0;
        a.onResult?.(false, score, streak, 0, false);
      }
    }
  }

  return {
    potPos,
    setActive: (v) => {
      active = !!v;
      arcGroup.visible = active;
      poisedArrowHolder.visible = active;
    },
    isActive: () => active,
    isAimLocked: () => aimLocked,
    updateAimArc,
    throwArrow,
    toggleHandLantern,
    cycleLanternStyle,
    isCarryingLantern: () => carryingLantern,
    getStats: () => ({ score, streak, throwsTotal }),
    update,
  };
}

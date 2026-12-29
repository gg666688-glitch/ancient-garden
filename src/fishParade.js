import * as T from 'three';
import {paint} from './craft.js';

/**
 * 盛唐鱼灯巡游 (Tang Dynasty Glowing Koi Fish Lantern Parade)
 * Articulated multi-segment translucent silk carp lanterns gliding overhead
 * along Zhuque Avenue with sinuous swimming motion, warm inner glow,
 * bamboo holding poles, trailing golden embers, and crowd attention triggers.
 */
function makeFishScaleTex(topHex, midHex, botHex) {
  return paint(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, topHex);
    gr.addColorStop(0.48, midHex);
    gr.addColorStop(1, botHex);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    // Bamboo ribs
    g.strokeStyle = 'rgba(84,18,6,0.42)';
    g.lineWidth = 3;
    for (let x = 24; x < w; x += 32) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    }
    // Overlapping gilded koi scales
    g.strokeStyle = 'rgba(255,222,138,0.45)';
    g.lineWidth = 2;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        g.beginPath();
        g.arc(c * 30 + (r % 2) * 15, r * 28 + 14, 15, 0, Math.PI);
        g.stroke();
      }
    }
  });
}

function makeGlowSpriteTex() {
  return paint(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(255,232,165,0.9)');
    r.addColorStop(0.32, 'rgba(255,152,58,0.42)');
    r.addColorStop(0.68, 'rgba(255,96,24,0.09)');
    r.addColorStop(1, 'rgba(255,70,15,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });
}

function buildFishLantern(scale, scaleTex, glowTex, isLead = true) {
  const root = new T.Group();
  const bodyMat = new T.MeshBasicMaterial({ map: scaleTex, color: isLead ? 0xffdfb8 : 0xffcfa6 });
  const finMat = new T.MeshBasicMaterial({
    color: isLead ? 0xff9a44 : 0xff7b48,
    transparent: true,
    opacity: 0.84,
    side: T.DoubleSide,
  });
  const goldMat = new T.MeshStandardMaterial({ color: 0xf2bf66, roughness: 0.35, metalness: 0.55 });
  const woodMat = new T.MeshStandardMaterial({ color: 0x4b1d12, roughness: 0.72 });
  const eyeMat = new T.MeshBasicMaterial({ color: 0x1e0d0a });
  const tasselMat = new T.MeshBasicMaterial({ color: 0xd92618 });

  // 6 articulated body segments along +Z (head at -Z facing forward, tail at +Z)
  const radii = [0.23, 0.34, 0.36, 0.28, 0.19, 0.11];
  const segLen = 0.39 * scale;
  const segments = [];
  for (let i = 0; i < radii.length; i++) {
    const seg = new T.Group();
    seg.position.z = (i - 2.0) * segLen;
    const r = radii[i] * scale;
    const geo = new T.SphereGeometry(r, 14, 10);
    const mesh = new T.Mesh(geo, bodyMat);
    mesh.scale.set(0.76, 1.04, 1.18);
    seg.add(mesh);

    // Head details on segment 0
    if (i === 0) {
      for (const s of [-1, 1]) {
        const eye = new T.Mesh(new T.SphereGeometry(0.052 * scale, 8, 6), eyeMat);
        eye.position.set(s * r * 0.68, r * 0.24, -r * 0.42);
        seg.add(eye);
        const ring = new T.Mesh(new T.TorusGeometry(0.062 * scale, 0.01 * scale, 6, 12), goldMat);
        ring.position.copy(eye.position);
        ring.rotation.y = s * Math.PI * 0.42;
        seg.add(ring);
        // Flowing dragon-koi whiskers
        const whisker = new T.Mesh(new T.CylinderGeometry(0.008 * scale, 0.003 * scale, 0.42 * scale, 5), goldMat);
        whisker.position.set(s * r * 0.62, -r * 0.18, -r * 0.85);
        whisker.rotation.set(0.95, 0, s * 0.55);
        seg.add(whisker);
      }
      // Crown jewel on lead koi
      if (isLead) {
        const pearl = new T.Mesh(new T.SphereGeometry(0.075 * scale, 10, 8), new T.MeshBasicMaterial({ color: 0xfff0b2 }));
        pearl.position.set(0, r * 1.15, -r * 0.2);
        seg.add(pearl);
      }
    }

    // Pectoral fins on segment 1
    if (i === 1) {
      for (const s of [-1, 1]) {
        const fin = new T.Mesh(new T.ConeGeometry(0.22 * scale, 0.56 * scale, 4), finMat);
        fin.scale.set(0.18, 1.0, 0.85);
        fin.position.set(s * r * 0.82, -r * 0.35, 0.05 * scale);
        fin.rotation.set(0.45, s * 0.3, s * 1.05);
        seg.add(fin);
      }
    }

    // Swept dorsal fin on segments 1..3
    if (i >= 1 && i <= 3) {
      const df = new T.Mesh(new T.ConeGeometry(0.14 * scale, (0.44 - (i - 1) * 0.08) * scale, 4), finMat);
      df.scale.set(0.16, 1.0, 1.25);
      df.position.set(0, r * 1.08, 0.04 * scale);
      df.rotation.x = -0.42;
      seg.add(df);
    }

    // Flowing split caudal tail fan on last segment
    if (i === radii.length - 1) {
      for (const s of [-1, 1]) {
        const lobe = new T.Mesh(new T.ConeGeometry(0.26 * scale, 0.82 * scale, 4), finMat);
        lobe.scale.set(0.14, 1.0, 1.15);
        lobe.position.set(0, s * 0.22 * scale, 0.42 * scale);
        lobe.rotation.x = Math.PI * 0.5 + s * 0.38;
        seg.add(lobe);
      }
    }

    // Hanging crimson tassels & long carrying poles reaching down to the Tang bearer's hands!
    if ((isLead && (i === 1 || i === 4)) || (!isLead && i === 2)) {
      const poleLen = (isLead ? 1.95 : 1.75);
      const pole = new T.Mesh(new T.CylinderGeometry(0.017 * scale, 0.022 * scale, poleLen, 6), woodMat);
      pole.position.y = -r - poleLen * 0.5 + 0.06;
      seg.add(pole);
      const tassel = new T.Mesh(new T.CylinderGeometry(0.012 * scale, 0.036 * scale, 0.28 * scale, 6), tasselMat);
      tassel.position.set(0, -r - 0.16 * scale, 0);
      seg.add(tassel);
    }

    root.add(seg);
    segments.push(seg);
  }

  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTex,
      color: isLead ? 0xffae46 : 0xff9244,
      transparent: true,
      opacity: isLead ? 0.62 : 0.46,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(3.4 * scale, 2.6 * scale, 1);
  halo.position.set(0, 0.1 * scale, -0.1 * scale);
  root.add(halo);

  return { root, segments, halo, scale };
}

function buildLanternBearer(robeHex, sashHex) {
  const g = new T.Group();
  const robeMat = new T.MeshStandardMaterial({ color: robeHex, roughness: 0.78 });
  const sashMat = new T.MeshStandardMaterial({ color: sashHex, roughness: 0.55 });
  const skinMat = new T.MeshStandardMaterial({ color: 0xefc0a0, roughness: 0.72 });
  const darkMat = new T.MeshStandardMaterial({ color: 0x1e181d, roughness: 0.75 });

  // Grounded walking legs with boots
  const legGeo = new T.CylinderGeometry(0.068, 0.056, 0.68, 8);
  const leftLeg = new T.Group(); leftLeg.position.set(-0.095, 0.68, 0);
  const llMesh = new T.Mesh(legGeo, darkMat); llMesh.position.y = -0.34; leftLeg.add(llMesh);
  const rightLeg = new T.Group(); rightLeg.position.set(0.095, 0.68, 0);
  const rlMesh = new T.Mesh(legGeo, darkMat); rlMesh.position.y = -0.34; rightLeg.add(rlMesh);
  g.add(leftLeg, rightLeg);

  // Tang round-collar robe torso & flared lower skirt
  const skirt = new T.Mesh(new T.CylinderGeometry(0.17, 0.24, 0.62, 10), robeMat);
  skirt.position.y = 0.64; g.add(skirt);
  const torso = new T.Mesh(new T.CylinderGeometry(0.18, 0.16, 0.50, 10), robeMat);
  torso.position.y = 1.15; g.add(torso);
  const sash = new T.Mesh(new T.CylinderGeometry(0.175, 0.175, 0.085, 10), sashMat);
  sash.position.y = 0.96; g.add(sash);

  // Head + Tang Futou cap (幞头) with side wings
  const head = new T.Mesh(new T.SphereGeometry(0.115, 10, 8), skinMat);
  head.position.y = 1.52; g.add(head);
  const cap = new T.Mesh(new T.CylinderGeometry(0.105, 0.118, 0.12, 10), darkMat);
  cap.position.y = 1.61; g.add(cap);
  const wings = new T.Mesh(new T.BoxGeometry(0.42, 0.025, 0.045), darkMat);
  wings.position.set(0, 1.59, 0.04); g.add(wings);

  // Two arms raised forward-up grasping the vertical bamboo lantern pole
  const armGeo = new T.CylinderGeometry(0.046, 0.040, 0.52, 7);
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.20, 1.32, 0);
    const aMesh = new T.Mesh(armGeo, robeMat);
    aMesh.position.y = 0.24;
    arm.add(aMesh);
    const hand = new T.Mesh(new T.SphereGeometry(0.042, 7, 6), skinMat);
    hand.position.y = 0.48;
    arm.add(hand);
    // Angle arms up & slightly inward to clasp the pole cleanly
    arm.rotation.set(-0.34, 0, -s * 0.34);
    g.add(arm);
  }
  return { group: g, leftLeg, rightLeg };
}

export function createFishParade(scene) {
  const leadTex = makeFishScaleTex('#d92c14', '#ff8e36', '#ffd27a');
  const escortTex = makeFishScaleTex('#c42318', '#ff6e3a', '#ffb969');
  const glowTex = makeGlowSpriteTex();

  const paradeGroup = new T.Group();
  paradeGroup.name = 'Tang_Fish_Lantern_Parade';
  scene.add(paradeGroup);

  const lead = buildFishLantern(1.05, leadTex, glowTex, true);
  const escortL = buildFishLantern(0.62, escortTex, glowTex, false);
  const escortR = buildFishLantern(0.62, escortTex, glowTex, false);
  // 4 grounded Tang lantern-bearers physically carrying the fish poles!
  const bearers = [
    buildLanternBearer(0x9a2618, 0xe8b658), // lead front bearer
    buildLanternBearer(0x88241c, 0xe8b658), // lead rear bearer
    buildLanternBearer(0x284e62, 0xdba552), // left escort bearer
    buildLanternBearer(0x3a5b4e, 0xdba552), // right escort bearer
  ];
  paradeGroup.add(lead.root, escortL.root, escortR.root, ...bearers.map(b => b.group));

  // Soft golden ember trail drifting behind the parade
  const emberCount = 72;
  const emberPos = new Float32Array(emberCount * 3);
  const emberGeo = new T.BufferGeometry();
  emberGeo.setAttribute('position', new T.BufferAttribute(emberPos, 3));
  const embers = new T.Points(
    emberGeo,
    new T.PointsMaterial({
      map: glowTex,
      color: 0xffcc6b,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  );
  embers.frustumCulled = false;
  scene.add(embers);

  let active = true;
  let boostUntil = -10;
  let routeZ = 22; // glides northward (-Z) from z=38 to z=-44, then loops cleanly
  let dir = -1; // -1 = heading toward Zhuque Gate, +1 = returning south
  let lastWatch = -10;

  function placeFish(fish, x, y, z, yaw, t, phaseOffset, speedMul) {
    fish.root.position.set(x, y, z);
    fish.root.rotation.y = yaw;
    const freq = 3.4 * speedMul;
    fish.segments.forEach((seg, i) => {
      const wave = Math.sin(t * freq - i * 0.64 + phaseOffset);
      seg.position.x = wave * (0.04 + i * 0.048) * fish.scale;
      seg.rotation.y = Math.cos(t * freq - i * 0.64 + phaseOffset) * (0.11 + i * 0.045);
      seg.position.y = Math.sin(t * 2.1 - i * 0.45 + phaseOffset) * 0.055 * fish.scale;
    });
    const flick = 0.9 + 0.1 * Math.sin(t * 8.5 + phaseOffset);
    fish.halo.material.opacity = (fish === lead ? 0.62 : 0.45) * flick;
  }

  function startParade(t, playerZ = 26, boosted = false) {
    active = true;
    paradeGroup.visible = true;
    embers.visible = true;
    dir = -1;
    // Place parade 6.5m ahead of player down Zhuque Avenue so all 4 bearers & 3 koi fish frame cleanly!
    routeZ = Math.min(34, Math.max(-30, playerZ - 6.5));
    if (boosted) boostUntil = t + 14;
  }

  function toggleParade(t, playerZ = 26) {
    if (active) {
      active = false;
      paradeGroup.visible = false;
      embers.visible = false;
      return false;
    }
    startParade(t, playerZ, false);
    return true;
  }

  function update(t, dt, life) {
    if (!active) return;
    const boosted = t < boostUntil;
    const speed = boosted ? 3.2 : 1.85;
    routeZ += dir * speed * dt;
    if (routeZ < -44) {
      dir = 1;
      routeZ = -44;
    } else if (routeZ > 38) {
      dir = -1;
      routeZ = 38;
    }

    // Lane x keeps clear of the central sedan chair (x=1.72, z=9) and hovers gracefully overhead (y~2.95m)
    const laneX = dir < 0 ? -1.45 : 1.65;
    const swayX = Math.sin(t * 0.65) * 0.42;
    const leadX = laneX + swayX;
    const leadY = 2.72 + Math.sin(t * 1.45) * 0.14;
    const yaw = dir < 0 ? 0 : Math.PI;

    placeFish(lead, leadX, leadY, routeZ, yaw, t, 0, boosted ? 1.35 : 1.0);
    const escLX = leadX - 1.35, escLZ = routeZ - dir * 2.4;
    const escRX = leadX + 1.35, escRZ = routeZ - dir * 2.9;
    placeFish(escortL, escLX, leadY - 0.30 + Math.sin(t * 1.8) * 0.10, escLZ, yaw, t, 1.4, boosted ? 1.35 : 1.0);
    placeFish(escortR, escRX, leadY - 0.22 + Math.cos(t * 1.7) * 0.10, escRZ, yaw, t, 2.7, boosted ? 1.35 : 1.0);

    // Animate the 4 grounded Tang lantern-bearers walking beneath each pole!
    const walkFreq = boosted ? 9.2 : 6.2;
    const bearerCoords = [
      [leadX + lead.segments[1].position.x, routeZ + dir * 0.41],
      [leadX + lead.segments[4].position.x, routeZ - dir * 0.82],
      [escLX + escortL.segments[2].position.x, escLZ],
      [escRX + escortR.segments[2].position.x, escRZ],
    ];
    bearers.forEach((b, i) => {
      const [bx, bz] = bearerCoords[i];
      const ph = t * walkFreq + i * 1.3;
      b.group.position.set(bx, Math.abs(Math.sin(ph)) * 0.035, bz);
      b.group.rotation.y = yaw;
      b.leftLeg.rotation.x = Math.sin(ph) * 0.42;
      b.rightLeg.rotation.x = -Math.sin(ph) * 0.42;
    });

    // Update trailing golden embers behind the fish parade
    for (let i = 0; i < emberCount; i++) {
      const u = ((t * (boosted ? 0.85 : 0.55) + i / emberCount) % 1);
      const spread = (i % 7 - 3) * 0.32;
      emberPos[i * 3] = leadX + spread + Math.sin(t * 2.2 + i) * 0.28;
      emberPos[i * 3 + 1] = leadY - 0.25 + u * 1.45 + Math.cos(t * 2.8 + i) * 0.16;
      emberPos[i * 3 + 2] = routeZ - dir * (u * 7.2);
    }
    emberGeo.attributes.position.needsUpdate = true;

    // Prompt nearby pedestrians to turn & admire the glowing fish parade
    if (life && t - lastWatch > 3.2) {
      lastWatch = t;
      life.watch(t, leadX, routeZ);
    }
  }

  return {
    update,
    startParade,
    toggleParade,
    isActive: () => active,
    getLeadPos: () => lead.root.position,
  };
}

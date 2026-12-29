import * as T from 'three';
import { paint } from './craft.js';

/**
 * 方向 5：大唐夜市掌柜 · 实景 3D 柜台手冲煎茶 / 盛元宵 / 点花灯（告别无聊 1/2/3 按钮！）
 *  - 3 interactive glowing 3D counter stations right on the wooden tea stall (raycast-clickable in 3D!):
 *      左: 青铜煮茶壶 (点击倒出沸腾陆羽煎茶)
 *      中: 滚烫元宵锅 (点击盛出桂花元宵碗)
 *      右: 朱红花灯架 (点击点亮上元花灯)
 *  - Click a 3D station -> physically craft & hold the 3D item in your hand -> click the matching 3D customer slot
 *    (each customer displays a live projected floating bubble right above them in 3D!) -> 3D item glides over
 *    + golden copper coins arc into your jar!
 *  - Spend earned coins on 3 dramatic 3D street upgrades (双层丝绸华灯连廊 / 5m 旋转盛唐走马灯楼 / 三连波铁花大典)!
 */
export function createStallGame(scene, audio, hooks) {
  const ITEMS = [
    { key: 1, icon: '🍵', name: '陆羽煎茶', price: 16, sfx: 'teaPour' },
    { key: 2, icon: '🍡', name: '桂花元宵', price: 20, sfx: 'yuanxiaoScoop' },
    { key: 3, icon: '🏮', name: '上元花灯', price: 26, sfx: 'lanternLight' },
  ];
  const GUESTS = ['青衫举子', '霓裳仕女', '西市胡商', '逐灯女童', '书院学士', '赏灯老翁', '乐坊琵琶伎'];

  // === Upgrade 1: 双层金红华灯连廊 (50文) ===
  const canopyGroup = new T.Group();
  canopyGroup.visible = false;
  const festLight = new T.PointLight(0xffaa44, 0, 24, 1.35);
  festLight.position.set(0, 5.0, 28);
  canopyGroup.add(festLight);

  function makeSilkLanternTex(c0, c1, c2) {
    return paint(128, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0.0, c2); gr.addColorStop(0.28, c1); gr.addColorStop(0.55, c0);
      gr.addColorStop(0.82, c1); gr.addColorStop(1.0, c2);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(65,18,8,0.34)';
      for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);
      g.fillStyle = 'rgba(245,198,98,0.45)';
      g.fillRect(0, 12, w, 4); g.fillRect(0, h - 16, w, 4);
    });
  }

  const lGeo = new T.SphereGeometry(0.23, 16, 12); lGeo.scale(1, 1.24, 1);
  const goldLMat = new T.MeshBasicMaterial({ map: makeSilkLanternTex('#fff3c4', '#ffae3d', '#9e4110') });
  const redLMat = new T.MeshBasicMaterial({ map: makeSilkLanternTex('#ffb36b', '#d9381e', '#69120b') });
  const capMat = new T.MeshStandardMaterial({ color: 0x3b150c, roughness: 0.45 });
  const capGeo = new T.CylinderGeometry(0.09, 0.11, 0.045, 10);
  const tasselMat = new T.MeshBasicMaterial({ color: 0xb52016 });
  const cordMat = new T.LineBasicMaterial({ color: 0x8f5b28 });

  for (const rowZ of [27.4, 30.2]) {
    const pts = [];
    for (let i = 0; i < 11; i++) {
      const x = -5.5 + i * 1.1, sag = Math.sin((i / 10) * Math.PI) * 0.72, y = 5.15 - sag;
      pts.push(new T.Vector3(x, y + 0.28, rowZ));
      const m = new T.Mesh(lGeo, (i + Math.round(rowZ)) % 2 ? goldLMat : redLMat);
      m.position.set(x, y, rowZ); canopyGroup.add(m);
      const tc = new T.Mesh(capGeo, capMat); tc.position.set(x, y + 0.27, rowZ);
      const bc = new T.Mesh(capGeo, capMat); bc.position.set(x, y - 0.27, rowZ);
      const ts = new T.Mesh(new T.CylinderGeometry(0.018, 0.032, 0.26, 6), tasselMat); ts.position.set(x, y - 0.41, rowZ);
      canopyGroup.add(tc, bc, ts);
    }
    canopyGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), cordMat));
  }
  scene.add(canopyGroup);

  // === Upgrade 2: 5米高旋转「盛唐走马灯楼」(80文) ===
  const towerGroup = new T.Group();
  towerGroup.position.set(3.65, 0, 23.6);
  towerGroup.visible = false;
  const lacqMat = new T.MeshStandardMaterial({ color: 0x5c140e, roughness: 0.38 });
  const goldMat = new T.MeshStandardMaterial({ color: 0xe0aa48, roughness: 0.30, metalness: 0.82 });
  const glowSilkMat = new T.MeshBasicMaterial({ color: 0xffc864, transparent: true, opacity: 0.92 });
  const drumMat = new T.MeshBasicMaterial({ color: 0x3b120c });
  const tBase = new T.Mesh(new T.CylinderGeometry(0.72, 0.88, 0.65, 8), lacqMat); tBase.position.y = 0.325;
  const tPost = new T.Mesh(new T.CylinderGeometry(0.16, 0.20, 4.4, 8), lacqMat); tPost.position.y = 2.4;
  towerGroup.add(tBase, tPost);
  const zoetropeSpinner = new T.Group(); zoetropeSpinner.position.y = 2.85;
  zoetropeSpinner.add(new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 1.55, 6), glowSilkMat));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rib = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 1.68, 6), lacqMat);
    rib.position.set(Math.cos(a) * 0.77, 0, Math.sin(a) * 0.77);
    zoetropeSpinner.add(rib);
    const sil = new T.Mesh(new T.BoxGeometry(0.32, 0.58, 0.02), drumMat);
    const ma = a + Math.PI / 6;
    sil.position.set(Math.cos(ma) * 0.67, 0, Math.sin(ma) * 0.67);
    sil.rotation.y = -ma + Math.PI / 2;
    zoetropeSpinner.add(sil);
  }
  const tRoof = new T.Mesh(new T.ConeGeometry(1.18, 0.72, 6), lacqMat); tRoof.position.y = 1.12;
  const tFinial = new T.Mesh(new T.OctahedronGeometry(0.22, 0), goldMat); tFinial.position.y = 1.62;
  zoetropeSpinner.add(tRoof, tFinial);
  towerGroup.add(zoetropeSpinner);
  const towerLight = new T.PointLight(0xffaa3d, 0, 18, 1.4); towerLight.position.y = 3.0;
  towerGroup.add(towerLight);
  scene.add(towerGroup);

  // === 3 Interactive 3D Counter Stations (visible & directly clickable in 3D during Stall mode!) ===
  const stationGroup = new T.Group();
  stationGroup.visible = false;
  scene.add(stationGroup);

  const bronzeMat = new T.MeshStandardMaterial({ color: 0x7c582c, roughness: 0.35, metalness: 0.75 });
  const celadonMat = new T.MeshStandardMaterial({ color: 0x7eb8a2, roughness: 0.25 });
  const ringGeo = new T.RingGeometry(0.24, 0.30, 28);

  const stations = [
    { key: 1, name: '点击煮茶', pos: new T.Vector3(-4.85, 1.04, 29.75), anim: 0 },
    { key: 2, name: '点击盛元宵', pos: new T.Vector3(-4.85, 1.04, 29.00), anim: 0 },
    { key: 3, name: '点击点花灯', pos: new T.Vector3(-4.85, 1.04, 28.25), anim: 0 },
  ];

  const clickableMeshes = [];

  // Station 1: Bronze Tang Tea Kettle (沸腾青铜茶壶)
  {
    const st = stations[0];
    const g = new T.Group(); g.position.copy(st.pos);
    const body = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), bronzeMat); body.scale.set(1, 0.85, 1); body.position.y = 0.14;
    const spout = new T.Mesh(new T.CylinderGeometry(0.018, 0.032, 0.18, 8), bronzeMat); spout.position.set(0.15, 0.18, 0); spout.rotation.z = -0.9;
    const lid = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 0.04, 12), goldMat); lid.position.y = 0.27;
    const glowRing = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0x7effc4, transparent: true, opacity: 0.78, side: T.DoubleSide, blending: T.AdditiveBlending }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.01;
    const hitBox = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), new T.MeshBasicMaterial({ visible: false }));
    hitBox.position.y = 0.18; hitBox.userData = { stallStation: 1 };
    g.add(body, spout, lid, glowRing, hitBox);
    stationGroup.add(g);
    clickableMeshes.push(hitBox);
    st.grp = g; st.ring = glowRing;
  }

  // Station 2: Steaming Yuanxiao Cauldron (滚烫桂花元宵锅)
  {
    const st = stations[1];
    const g = new T.Group(); g.position.copy(st.pos);
    const pot = new T.Mesh(new T.CylinderGeometry(0.21, 0.17, 0.16, 16), new T.MeshStandardMaterial({ color: 0x2f2524, roughness: 0.6, metalness: 0.5 }));
    pot.position.y = 0.09;
    const broth = new T.Mesh(new T.CircleGeometry(0.19, 16), new T.MeshBasicMaterial({ color: 0xffeec2 }));
    broth.rotation.x = -Math.PI / 2; broth.position.y = 0.165;
    g.add(pot, broth);
    const ballMat = new T.MeshBasicMaterial({ color: 0xffffff });
    for (const [bx, bz] of [[0, 0], [0.08, 0.05], [-0.07, 0.04], [0.02, -0.08], [-0.05, -0.06]]) {
      const b = new T.Mesh(new T.SphereGeometry(0.036, 10, 8), ballMat);
      b.position.set(bx, 0.17, bz); g.add(b);
    }
    const glowRing = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xffdc7a, transparent: true, opacity: 0.78, side: T.DoubleSide, blending: T.AdditiveBlending }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.01;
    const hitBox = new T.Mesh(new T.SphereGeometry(0.32, 8, 6), new T.MeshBasicMaterial({ visible: false }));
    hitBox.position.y = 0.18; hitBox.userData = { stallStation: 2 };
    g.add(glowRing, hitBox);
    stationGroup.add(g);
    clickableMeshes.push(hitBox);
    st.grp = g; st.ring = glowRing;
  }

  // Station 3: Crimson Silk Lantern Rack (朱红花灯架)
  {
    const st = stations[2];
    const g = new T.Group(); g.position.copy(st.pos);
    const stand = new T.Mesh(new T.CylinderGeometry(0.02, 0.025, 0.48, 8), lacqMat); stand.position.set(-0.08, 0.24, 0);
    const arm = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.22, 8), lacqMat); arm.rotation.z = Math.PI / 2; arm.position.set(0.02, 0.45, 0);
    const lan = new T.Mesh(new T.SphereGeometry(0.11, 14, 10), redLMat); lan.scale.set(1, 1.25, 1); lan.position.set(0.08, 0.28, 0);
    const glowRing = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xff7b47, transparent: true, opacity: 0.78, side: T.DoubleSide, blending: T.AdditiveBlending }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.01;
    const hitBox = new T.Mesh(new T.SphereGeometry(0.34, 8, 6), new T.MeshBasicMaterial({ visible: false }));
    hitBox.position.y = 0.24; hitBox.userData = { stallStation: 3 };
    g.add(stand, arm, lan, glowRing, hitBox);
    stationGroup.add(g);
    clickableMeshes.push(hitBox);
    st.grp = g; st.ring = glowRing;
  }

  // === Physical 3D Counter Serving Dishes & Flying Golden Copper Coins! ===
  const servedProps = [];
  const flyingCoins = [];
  const coinGeo = new T.CylinderGeometry(0.042, 0.042, 0.010, 12);
  const coinMat = new T.MeshBasicMaterial({ color: 0xffd75e });

  function makeDishMesh(itemKey) {
    const g = new T.Group();
    if (itemKey === 1) {
      const saucer = new T.Mesh(new T.CylinderGeometry(0.11, 0.08, 0.02, 12), celadonMat);
      const cup = new T.Mesh(new T.CylinderGeometry(0.075, 0.055, 0.09, 12), celadonMat); cup.position.y = 0.05;
      const tea = new T.Mesh(new T.CylinderGeometry(0.066, 0.066, 0.01, 10), new T.MeshBasicMaterial({ color: 0xd99b38 })); tea.position.y = 0.092;
      g.add(saucer, cup, tea);
    } else if (itemKey === 2) {
      const bowl = new T.Mesh(new T.SphereGeometry(0.12, 14, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
        new T.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.28, side: T.DoubleSide }));
      bowl.position.y = 0.11; g.add(bowl);
      const ballMat = new T.MeshBasicMaterial({ color: 0xfff8e6 });
      for (const [bx, bz] of [[0, 0], [0.05, 0.03], [-0.05, 0.02], [0.01, -0.05]]) {
        const b = new T.Mesh(new T.SphereGeometry(0.032, 10, 8), ballMat); b.position.set(bx, 0.10, bz); g.add(b);
      }
    } else {
      const body = new T.Mesh(new T.SphereGeometry(0.10, 12, 10), redLMat); body.scale.set(1, 1.25, 1); body.position.y = 0.14;
      const cap = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.025, 8), goldMat); cap.position.y = 0.27;
      g.add(body, cap);
    }
    const dishGlow = new T.Mesh(new T.RingGeometry(0.09, 0.15, 20),
      new T.MeshBasicMaterial({ color: 0xffdb7a, transparent: true, opacity: 0.78, side: T.DoubleSide, blending: T.AdditiveBlending }));
    dishGlow.rotation.x = -Math.PI / 2; dishGlow.position.y = 0.01;
    g.add(dishGlow);
    return g;
  }

  function spawnServedProp(itemKey, targetZ) {
    const st = stations[itemKey - 1];
    const g = makeDishMesh(itemKey);
    g.position.set(st.pos.x, st.pos.y + 0.05, st.pos.z);
    scene.add(g);
    servedProps.push({ grp: g, age: 0, maxAge: 1.35, startZ: st.pos.z, targetZ });

    // Burst 7 spinning golden Kaiyuan copper coins arcing back toward the player!
    for (let i = 0; i < 7; i++) {
      const cm = new T.Mesh(coinGeo, coinMat);
      cm.position.set(-4.1, 1.25, targetZ + (Math.random() - 0.5) * 0.3);
      scene.add(cm);
      flyingCoins.push({
        mesh: cm, age: 0, maxAge: 0.72 + i * 0.05,
        vx: 1.6 + Math.random() * 1.1,
        vy: 1.8 + Math.random() * 1.4,
        vz: (29.0 - targetZ) * 0.8 + (Math.random() - 0.5) * 0.6,
      });
    }
  }

  // Currently crafted dish held in hand waiting to be handed to a matching customer!
  let heldItemKey = 0;
  let heldMesh = null;

  function pickStation(itemKey) {
    if (!active) return false;
    const item = ITEMS[itemKey - 1];
    if (!item) return false;
    stations[itemKey - 1].anim = 1.0;
    audio?.sfx?.(item.sfx);

    // If a customer is already waiting for this exact item, craft + show in hand (or instant-hand if same item clicked twice!)
    if (heldItemKey === itemKey) {
      return deliverToMatchingOrder(itemKey);
    }
    heldItemKey = itemKey;
    if (heldMesh) scene.remove(heldMesh);
    heldMesh = makeDishMesh(itemKey);
    heldMesh.position.set(stations[itemKey - 1].pos.x + 0.38, 1.24, stations[itemKey - 1].pos.z);
    scene.add(heldMesh);
    hooks.onToast?.(`已备好【${item.name}】！点击对应客官气泡端给TA（或再点一次直接出餐）`, 2200);
    hooks.onStateChange?.(getState());
    return true;
  }

  function deliverOrderById(orderId) {
    if (!active) return false;
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return false;
    const ord = orders[idx];
    // If player hasn't clicked a station yet, allow clicking order card directly OR require matching held item if holding wrong one
    if (heldItemKey !== 0 && heldItemKey !== ord.item.key) {
      hooks.onToast?.(`手里拿的是【${ITEMS[heldItemKey - 1].name}】，这位客官要的是【${ord.item.name}】！`, 1800);
      audio?.sfx?.('wrong');
      return false;
    }
    if (heldItemKey === 0) audio?.sfx?.(ord.item.sfx);
    return finalizeServe(idx);
  }

  function deliverToMatchingOrder(itemKey) {
    if (!active) return false;
    const idx = orders.findIndex((o) => o.item.key === itemKey);
    if (idx < 0) {
      combo = 0;
      audio?.sfx?.('wrong');
      hooks.onToast?.(`暂无人点【${ITEMS[itemKey - 1].name}】，看看客官头顶订单！`, 1500);
      hooks.onStateChange?.(getState());
      return false;
    }
    return finalizeServe(idx);
  }

  function finalizeServe(idx) {
    const [ord] = orders.splice(idx, 1);
    heldItemKey = 0;
    if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
    served++; combo++;
    const bonus = Math.min(28, (combo - 1) * 5);
    const earned = ord.item.price + bonus;
    spawnServedProp(ord.item.key, ord.slotZ);
    audio?.sfx?.('serve');
    audio?.sfx?.('coin');
    if (combo >= 4) audio?.chime?.(true);
    hooks.onCoins?.(earned, `${ord.guest}喜接【${ord.item.name}】！+${earned}文${combo > 1 ? `（${combo}连击！）` : ''}`);
    if (orders.length < 2) spawnOrder();
    hooks.onStateChange?.(getState());
    return true;
  }

  // Backward-compatible hotkey serve(1/2/3): crafts & immediately serves matching guest!
  function serve(itemKey) {
    if (!active) return false;
    stations[itemKey - 1].anim = 1.0;
    audio?.sfx?.(ITEMS[itemKey - 1]?.sfx || 'serve');
    return deliverToMatchingOrder(itemKey);
  }

  // 3D Raycast click on counter stations!
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  function handleClick3D(ndcX, ndcY, camera) {
    if (!active) return false;
    pointer.set(ndcX, ndcY);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      const k = hits[0].object.userData.stallStation;
      if (k) {
        pickStation(k);
        return true;
      }
    }
    return false;
  }

  let active = false, timeLeft = 60, served = 0, combo = 0, spawnTimer = 0, nextOrderId = 1;
  let orders = [];
  const upgraded = { canopy: false, skyFormation: false, ironGrand: false };
  const slotZs = [29.75, 29.00, 28.25];

  function start() {
    active = true; timeLeft = 60; served = 0; combo = 0; spawnTimer = 0.2;
    heldItemKey = 0;
    if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
    orders = [];
    stationGroup.visible = true;
    spawnOrder(); spawnOrder(); spawnOrder();
    hooks.onStateChange?.(getState());
  }

  function stop() {
    active = false; orders = []; heldItemKey = 0;
    stationGroup.visible = false;
    if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
    hooks.onStateChange?.(getState());
  }

  function spawnOrder() {
    if (orders.length >= 3) return;
    const usedSlots = new Set(orders.map((o) => o.slotIdx));
    const slotIdx = [0, 1, 2].find((i) => !usedSlots.has(i)) ?? 0;
    const item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    const guest = GUESTS[Math.floor(Math.random() * GUESTS.length)];
    const maxPatience = 15 + Math.random() * 5;
    orders.push({ id: nextOrderId++, slotIdx, slotZ: slotZs[slotIdx], guest, item, patience: maxPatience, maxPatience });
  }

  function buyUpgrade(kind) {
    if (kind === 'canopy') {
      if (upgraded.canopy || !hooks.spendCoins?.(50)) return;
      upgraded.canopy = true; canopyGroup.visible = true; festLight.intensity = 6.2;
      audio?.chime?.(true);
      hooks.onToast?.('花费 50 文：朱雀长街升起「双层金红华灯连廊」！', 3400);
    } else if (kind === 'skyFormation') {
      if (upgraded.skyFormation || !hooks.spendCoins?.(80)) return;
      upgraded.skyFormation = true; towerGroup.visible = true; towerLight.intensity = 6.5;
      hooks.onLaunchTextLanterns?.('大唐');
      audio?.sfx?.('lanternWave');
      hooks.onToast?.('花费 80 文：旋转「盛唐走马灯楼」落成，220盏天灯拼出「大唐」！', 4200);
    } else if (kind === 'ironGrand') {
      if (!hooks.spendCoins?.(120)) return;
      upgraded.ironGrand = true;
      hooks.onGrandIronShow?.();
      hooks.onToast?.('花费 120 文：三连波非遗打铁花 + 漫天庆典烟花齐放！', 4200);
    }
    hooks.onStateChange?.(getState());
  }

  function getState() {
    return { active, timeLeft: Math.ceil(timeLeft), served, combo, heldItemKey, orders, items: ITEMS, upgraded };
  }

  function update(dt, t = 0) {
    if (towerGroup.visible) {
      zoetropeSpinner.rotation.y += dt * 0.62;
      towerLight.intensity = 6.0 + 0.8 * Math.sin(t * 5.2);
    }

    // Pulse interactive 3D counter stations & held dish bob
    if (stationGroup.visible) {
      for (const st of stations) {
        if (st.anim > 0) st.anim = Math.max(0, st.anim - dt * 3.2);
        const s = 1 + Math.sin(st.anim * Math.PI) * 0.25;
        st.grp.scale.setScalar(s);
        st.ring.scale.setScalar(0.92 + 0.14 * Math.sin(t * 4.5 + st.key));
      }
      if (heldMesh) {
        heldMesh.position.y = 1.24 + Math.sin(t * 6.0) * 0.04;
        heldMesh.rotation.y += dt * 1.8;
      }
    }

    // Animate served 3D dishes gliding across counter
    for (let i = servedProps.length - 1; i >= 0; i--) {
      const p = servedProps[i]; p.age += dt;
      if (p.age >= p.maxAge) { scene.remove(p.grp); servedProps.splice(i, 1); continue; }
      const u = p.age / p.maxAge;
      p.grp.position.x += dt * 1.05 * (1 - u * 0.4);
      p.grp.position.y = 1.06 + Math.sin(u * Math.PI) * 0.26;
      p.grp.position.z += (p.targetZ - p.grp.position.z) * Math.min(1, dt * 6);
      p.grp.rotation.y += dt * 2.4;
      const sc = u < 0.15 ? u / 0.15 : u > 0.78 ? (1 - u) / 0.22 : 1.0;
      p.grp.scale.setScalar(Math.max(0.01, sc));
    }

    // Animate spinning copper coins arcing into player's jar
    for (let i = flyingCoins.length - 1; i >= 0; i--) {
      const c = flyingCoins[i]; c.age += dt;
      if (c.age >= c.maxAge) { scene.remove(c.mesh); flyingCoins.splice(i, 1); continue; }
      c.vy -= 7.2 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += dt * 12;
      c.mesh.rotation.z += dt * 9;
    }

    if (!active) return;
    timeLeft -= dt;
    if (timeLeft <= 0) {
      active = false; stationGroup.visible = false;
      if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
      hooks.onToast?.(`打烊结账！共接待 ${served} 位长安客官！`, 3800);
      audio?.chime?.(true); orders = [];
      hooks.onStateChange?.(getState());
      return;
    }
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnOrder();
      spawnTimer = Math.max(2.2, 4.2 - served * 0.08);
    }
    let changed = false;
    for (let i = orders.length - 1; i >= 0; i--) {
      orders[i].patience -= dt;
      if (orders[i].patience <= 0) { orders.splice(i, 1); combo = 0; changed = true; }
    }
    if (changed || Math.floor(timeLeft * 4) !== Math.floor((timeLeft + dt) * 4)) {
      hooks.onStateChange?.(getState());
    }
  }

  return {
    start, stop, serve, pickStation, deliverOrderById, handleClick3D, buyUpgrade,
    getStations: () => stations,
    getState, isActive: () => active, update,
  };
}

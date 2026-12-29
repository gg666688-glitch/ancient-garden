import * as T from 'three';
import {loadTangProp} from './propsLoader.js';

export const STALL_CATALOG = {
  0: {
    name: '热汤饼 · 枣糕摊',
    vendorName: '汤饼摊主',
    greeting: '“客官走累了吧？刚出锅的热汤饼与桂花枣糕，来一份暖暖身子！”',
    items: [
      { id: 'soup', name: '热汤饼', icon: '🍜', price: 8, kind: 'eat', uses: 3, verb: '尝一口', handoff: '客官端稳喽，热汤饼趁热吃最香！', eatMsg: '喝下一口鲜美热汤，浑身暖洋洋的！', doneMsg: '一碗热汤饼吃得干干净净，满口余香！' },
      { id: 'cake', name: '桂花枣糕', icon: '🥮', price: 6, kind: 'eat', uses: 3, verb: '咬一口', handoff: '刚出笼的桂花枣糕，您拿着慢慢品！', eatMsg: '松软香甜，满嘴都是桂花蜜枣香！', doneMsg: '桂花枣糕吃完啦，唇齿留香！' },
    ],
  },
  1: {
    name: '糖葫芦 · 蜜饯果子摊',
    vendorName: '果子摊主',
    greeting: '“酸酸甜甜的冰糖葫芦、蜜饯果子，客官挑一串边逛灯市边吃！”',
    items: [
      { id: 'tanghulu', name: '冰糖葫芦', icon: '🍡', price: 5, kind: 'eat', uses: 5, verb: '咬一颗', handoff: '来，这串最红亮！糖壳脆着呢！', eatMsg: '咔嚓咬下一颗糖葫芦，酸甜酥脆！', doneMsg: '整串冰糖葫芦吃光啦，竹签已收好！' },
      { id: 'candied', name: '长安蜜饯盒', icon: '🍬', price: 6, kind: 'eat', uses: 3, verb: '拈一颗', handoff: '这盒精选梅脯蜜杏，客官揣着边逛边尝！', eatMsg: '拈起一颗蜜饯细嚼，甘甜生津！', doneMsg: '一盒长安蜜饯品尝完毕！' },
    ],
  },
  2: {
    name: '东篱茶寮 · 煎茶摊',
    vendorName: '茶寮掌柜',
    greeting: '“新煎的陆羽清茶与桂花蜜茶，端一盏提灯夜游最是雅致！”',
    items: [
      { id: 'tea', name: '陆羽煎茶', icon: '🍵', price: 8, kind: 'sip', uses: 3, verb: '品一口', handoff: '青瓷茶盏还有些烫手，客官慢些品！', eatMsg: '轻啜一口煎茶，清冽回甘！', doneMsg: '一盏清茶饮尽，神清气爽！' },
      { id: 'osmanthus_tea', name: '桂花蜜茶', icon: '🫖', price: 10, kind: 'sip', uses: 3, verb: '品一口', handoff: '满盏秋桂蜂蜜香，给您端好啦！', eatMsg: '琥珀蜜茶入口温润甘甜！', doneMsg: '桂花蜜茶饮毕，满怀暖意！' },
    ],
  },
  3: {
    name: '上元花灯摊',
    vendorName: '花灯娘子',
    greeting: '“卖花灯喽！挑一盏精致宫灯提在手里，照得青石板亮堂堂的！”',
    items: [
      { id: 'palace_lamp', name: '暖金雕花宫灯', icon: '🏮', price: 12, kind: 'lantern', lanternStyle: 0, verb: '换灯色', handoff: '这盏暖金宫灯点起来最映长安夜色！' },
      { id: 'lotus_lamp', name: '朱红荷花彩灯', icon: '🪷', price: 14, kind: 'lantern', lanternStyle: 1, verb: '换灯色', handoff: '朱红荷灯衬得人面桃花，客官拿好！' },
      { id: 'jade_lamp', name: '碧玉仙姿花灯', icon: '✨', price: 16, kind: 'lantern', lanternStyle: 2, verb: '换灯色', handoff: '这盏碧玉仙灯清雅非凡，给您提好啦！' },
    ],
  },
  4: {
    name: '锦绣坊 · 云锦纸伞铺',
    vendorName: '锦绣坊主',
    greeting: '“新画的牡丹油纸伞与云锦团扇，拿到花灯底下赏玩最好看！”',
    items: [
      { id: 'umbrella', name: '牡丹油纸伞', icon: '☂️', price: 15, kind: 'prop', verb: '轻转伞面', handoff: '这把牡丹油纸伞撑起来最显盛唐气韵！', useMsg: '轻转牡丹油纸伞，花影随灯火流转！' },
      { id: 'fan', name: '云锦牡丹团扇', icon: '🪭', price: 12, kind: 'prop', verb: '轻摇团扇', handoff: '鎏金镶边云锦扇，客官拿在手里把玩吧！', useMsg: '轻摇云锦团扇，微风拂面暗香来！' },
    ],
  },
};

export const ITEM_BY_ID = {};
for (const cat of Object.values(STALL_CATALOG)) {
  for (const it of cat.items) ITEM_BY_ID[it.id] = it;
}

const PROP_GLB_MAP = {
  soup: { file: 'tang_soup_bowl.glb', scale: 1.05, rot: [0.22, 0.4, 0] },
  cake: { file: 'tang_jujube_cake.glb', scale: 1.15, rot: [0.34, 0.3, 0], partPrefix: 'Cake_' },
  tanghulu: { file: 'tang_tanghulu.glb', scale: 1.05, rot: [0.16, 0.2, 0.14], partPrefix: 'Berry_' },
  candied: { file: 'tang_jujube_cake.glb', scale: 1.05, rot: [0.34, -0.4, 0], partPrefix: 'Cake_' },
  tea: { file: 'tang_tea_cup.glb', scale: 1.18, rot: [0.26, 0.3, 0] },
  osmanthus_tea: { file: 'tang_tea_cup.glb', scale: 1.18, rot: [0.26, -0.3, 0] },
  umbrella: { file: 'tang_umbrella.glb', scale: 0.95, rot: [-0.18, 0, -0.22] },
  fan: { file: 'tang_fan.glb', scale: 1.05, rot: [0.12, -0.42, 0.14] },
};

export function createStallShop(scene) {
  const bag = []; // array of { id, usesLeft }
  let heldIndex = -1;
  let heldMesh = null;
  let equipToken = 0;
  let actionAnim = 0;
  let riseAnim = 0;
  const fwd = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3();

  function clearMesh() {
    if (heldMesh) { scene.remove(heldMesh); heldMesh = null; }
  }

  function syncMeshCount() {
    if (!heldMesh || heldIndex < 0 || !bag[heldIndex]) return;
    const entry = bag[heldIndex];
    const spec = PROP_GLB_MAP[entry.id];
    if (!spec?.partPrefix) return;
    heldMesh.traverse((o) => {
      if (o.name && o.name.startsWith(spec.partPrefix)) {
        const idx = parseInt(o.name.slice(spec.partPrefix.length), 10);
        if (!Number.isNaN(idx)) o.visible = idx < entry.usesLeft;
      }
    });
  }

  function equip(index) {
    equipToken++;
    clearMesh();
    if (index < 0 || index >= bag.length) { heldIndex = -1; return null; }
    heldIndex = index;
    const entry = bag[heldIndex];
    const def = ITEM_BY_ID[entry.id];
    if (!def || def.kind === 'lantern') return def;
    const spec = PROP_GLB_MAP[entry.id];
    if (!spec) return def;
    const myToken = equipToken;
    const holder = new T.Group();
    scene.add(holder);
    heldMesh = holder;
    riseAnim = 1.0;
    loadTangProp(spec.file, scene).then((glb) => {
      if (myToken !== equipToken || !heldMesh) return;
      glb.scale.setScalar(spec.scale);
      glb.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
      holder.add(glb);
      syncMeshCount();
    }).catch((e) => console.warn('[StallShop GLB]', spec.file, e.message));
    return def;
  }

  function addAndEquip(itemId) {
    const def = ITEM_BY_ID[itemId];
    if (!def) return null;
    if (def.kind === 'prop' || def.kind === 'lantern') {
      const existing = bag.findIndex(b => b.id === itemId);
      if (existing >= 0) return equip(existing);
    }
    bag.push({ id: itemId, usesLeft: def.uses || 0 });
    return equip(bag.length - 1);
  }

  function stow() {
    clearMesh();
    heldIndex = -1;
  }

  function useHeld() {
    if (heldIndex < 0 || !bag[heldIndex]) return null;
    const entry = bag[heldIndex];
    const def = ITEM_BY_ID[entry.id];
    if (!def) return null;
    actionAnim = 1.0;
    if (def.kind === 'eat' || def.kind === 'sip') {
      entry.usesLeft = Math.max(0, entry.usesLeft - 1);
      syncMeshCount();
      if (entry.usesLeft <= 0) {
        bag.splice(heldIndex, 1);
        clearMesh();
        heldIndex = -1;
        return { kind: def.kind, finished: true, msg: def.doneMsg };
      }
      return { kind: def.kind, finished: false, msg: def.eatMsg, left: entry.usesLeft };
    }
    return { kind: def.kind, finished: false, msg: def.useMsg || ('把玩' + def.name) };
  }

  function serialize() {
    return { bag: bag.map(b => ({ ...b })), heldIndex };
  }

  function hydrate(data) {
    bag.length = 0;
    clearMesh();
    heldIndex = -1;
    if (!data || !Array.isArray(data.bag)) return;
    for (const b of data.bag) {
      if (b && ITEM_BY_ID[b.id]) bag.push({ id: b.id, usesLeft: b.usesLeft || 0 });
    }
    if (Number.isInteger(data.heldIndex) && data.heldIndex >= 0 && data.heldIndex < bag.length) {
      equip(data.heldIndex);
    }
  }

  function update(t, dt, camera, visible, walkingAmt) {
    if (!heldMesh) return;
    heldMesh.visible = visible;
    if (!visible) return;
    if (riseAnim > 0) riseAnim = Math.max(0, riseAnim - dt * 2.8);
    if (actionAnim > 0) actionAnim = Math.max(0, actionAnim - dt * 2.4);

    const entry = bag[heldIndex];
    const id = entry?.id;
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, fwd);
    const bob = Math.sin(t * 5.2) * walkingAmt * 0.012 + Math.sin(t * 1.9) * 0.005;
    const eatLift = Math.sin(actionAnim * Math.PI);
    const isUmbrella = id === 'umbrella';
    const rx = isUmbrella ? 0.24 : 0.25 - eatLift * 0.14;
    const ry = (isUmbrella ? 0.14 : -0.17) + bob - riseAnim * 0.24 + (isUmbrella ? 0 : eatLift * 0.11);
    const rz = isUmbrella ? 0.48 : 0.46 - eatLift * 0.08;

    const p = camera.position;
    heldMesh.position.set(
      p.x + right.x * rx + up.x * ry - fwd.x * rz,
      p.y + right.y * rx + up.y * ry - fwd.y * rz,
      p.z + right.z * rx + up.z * ry - fwd.z * rz
    );
    heldMesh.quaternion.copy(camera.quaternion);
    if (id === 'fan') {
      heldMesh.rotateY(-0.35 + Math.sin(t * (2.6 + eatLift * 10)) * (0.14 + eatLift * 0.35));
    } else if (isUmbrella && heldMesh.userData.spinner) {
      heldMesh.userData.spinner.rotation.y += dt * (0.55 + eatLift * 3.8);
    } else if (id === 'tanghulu') {
      heldMesh.rotateZ(0.16 + Math.sin(t * 2.2) * 0.04 - eatLift * 0.45);
    }
  }

  return {
    bag,
    get held() { return heldIndex >= 0 && bag[heldIndex] ? { ...bag[heldIndex], def: ITEM_BY_ID[bag[heldIndex].id], index: heldIndex } : null; },
    addAndEquip,
    equip,
    stow,
    useHeld,
    serialize,
    hydrate,
    update,
  };
}

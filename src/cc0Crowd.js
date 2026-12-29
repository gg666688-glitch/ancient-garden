import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

/**
 * Integrates the 40 single-material CC0 Tang-dynasty NPCs + shared CC0 animations
 * directly onto Chang'an's existing 102 `life.actors` (stalls, streets, courtyard, balconies).
 * Preserves 100% of life.js positions, collision radii, facing, and audio triggers.
 * Gracefully keeps legacy procedural crowd if opened without HTTP asset server or `?legacyCrowd=1`.
 */
export function makeCC0Crowd(scene, actors, legacyUpdate) {
  const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
  const useLegacyOnly = params.has('legacyCrowd') || (typeof location !== 'undefined' && location.protocol === 'file:');

  const crowdGroup = new T.Group();
  crowdGroup.name = 'CC0_Tang_Crowd_102';
  scene.add(crowdGroup);

  let ready = false;
  let agents = [];
  let clipMap = new Map();
  let animProfiles = null;
  const adaptedCache = new Map();
  const frustum = new T.Frustum();
  const projMat = new T.Matrix4();
  const boundSphere = new T.Sphere(new T.Vector3(), 1.25);
  let lastT = 0;

  function pickArchetypePool(chars) {
    const byBucket = {
      child: chars.filter((c) => c.anim_profile === 'child'),
      vendor: chars.filter((c) => c.role_zh === '商贩' || c.role_zh === '工匠'),
      noble: chars.filter((c) => c.role_zh === '仕女' || c.role_zh === '乐师' || c.role_zh === '文士'),
      elder: chars.filter((c) => c.anim_profile === 'elder'),
      citizen: chars.filter((c) => c.anim_profile !== 'child'),
    };
    return (actor, idx) => {
      if (actor.role === 'child' && byBucket.child.length) return byBucket.child[idx % byBucket.child.length];
      if (actor.role === 'vendor' && byBucket.vendor.length) return byBucket.vendor[idx % byBucket.vendor.length];
      if (actor.role === 'balcony' && byBucket.noble.length) return byBucket.noble[idx % byBucket.noble.length];
      if (actor.role === 'customer' && byBucket.citizen.length) return byBucket.citizen[(idx * 7) % byBucket.citizen.length];
      if (actor.role === 'friend' && byBucket.noble.length) return byBucket.noble[(idx * 5) % byBucket.noble.length];
      return byBucket.citizen[(idx * 3) % byBucket.citizen.length] || chars[idx % chars.length];
    };
  }

  function getAdaptedClip(clipName, profileName) {
    const key = `${clipName}__${profileName}`;
    if (adaptedCache.has(key)) return adaptedCache.get(key);
    const raw = clipMap.get(clipName) || clipMap.get('idle') || clipMap.values().next().value;
    const prof = animProfiles?.profiles?.[profileName] || animProfiles?.profiles?.adult_standard;
    const boneScale = prof?.boneScale || {};
    const tracks = [];
    for (const tr of raw.tracks) {
      if (tr.name.endsWith('.position')) continue; // Grounded at Y=0
      const bname = tr.name.split('.')[0];
      // Prevent root pelvis rest-pose pitch mismatch from tilting characters backward/sideways
      const sc = bname === 'pelvis' ? 0.12 : boneScale[bname];
      if (sc !== undefined && sc < 0.99 && tr.name.endsWith('.quaternion')) {
        const vals = new Float32Array(tr.values.length);
        const q = new T.Quaternion();
        const id = new T.Quaternion();
        for (let i = 0; i < tr.values.length; i += 4) {
          q.set(tr.values[i], tr.values[i + 1], tr.values[i + 2], tr.values[i + 3]);
          id.identity().slerp(q, sc);
          vals[i] = id.x; vals[i + 1] = id.y; vals[i + 2] = id.z; vals[i + 3] = id.w;
        }
        tracks.push(new T.QuaternionKeyframeTrack(tr.name, tr.times, vals));
      } else {
        tracks.push(tr);
      }
    }
    const clip = new T.AnimationClip(key, raw.duration, tracks);
    adaptedCache.set(key, clip);
    return clip;
  }

  function hideLegacyCrowd() {
    scene.traverse((o) => {
      if (o.isInstancedMesh && o.name && o.name.startsWith('灯市行人')) {
        o.visible = false;
      }
    });
  }

  async function boot() {
    try {
      const base = 'assets/cc0_npcs/';
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);

      const [manifest, profiles, animGltf] = await Promise.all([
        fetch(base + 'npc_library_singlemat_manifest.json').then((r) => { if (!r.ok) throw new Error('manifest 404'); return r.json(); }),
        fetch(base + 'anim_profiles.json').then((r) => r.json()),
        loader.loadAsync(base + 'changan_shared_anims.glb'),
      ]);

      animProfiles = profiles;
      for (const c of animGltf.animations) clipMap.set(c.name, c);

      const chars = manifest.cc0_characters || [];
      const pickSpec = pickArchetypePool(chars);

      // Determine which specs are needed and preload LOD0/LOD1/LOD2 cleanly
      const protoCache = new Map();
      const loadTasks = [];
      const assignedSpecs = actors.map((a, idx) => pickSpec(a, idx));
      const uniqueIds = new Set(assignedSpecs.map((s) => s.id));

      let idxOrder = 0;
      for (const spec of chars) {
        if (!uniqueIds.has(spec.id)) continue;
        // First 16 unique types get all 3 LODs; rest get LOD1 + LOD2 for compact memory
        const tiers = idxOrder < 16 ? ['lod0', 'lod1', 'lod2'] : ['lod1', 'lod2'];
        idxOrder++;
        for (const tier of tiers) {
          const fn = `${spec.id}_${tier}_opt.glb`;
          loadTasks.push(
            loader.loadAsync(`${base}${tier}/${fn}`).then((gltf) => {
              gltf.scene.traverse((o) => {
                if (o.isMesh) {
                  o.frustumCulled = true;
                  o.castShadow = false;
                  o.receiveShadow = false;
                  if (o.material) {
                    // Warm Chang'an night lantern material response (prevents crushed darks under night lights)
                    o.material.roughness = Math.max(0.62, o.material.roughness ?? 0.78);
                    o.material.emissive = new T.Color(0x281c12);
                    o.material.emissiveIntensity = 0.28;
                  }
                }
              });
              protoCache.set(`${spec.id}_${tier}`, gltf.scene);
            })
          );
        }
      }
      await Promise.all(loadTasks);

      // Spawn all 102 CC0 NPCs mapped 1-to-1 to life.actors
      agents = actors.map((actor, idx) => {
        const spec = assignedSpecs[idx];
        const group = new T.Group();
        group.position.set(actor.x, actor.y || 0, actor.z);
        group.rotation.y = actor.yaw;
        // Normalize visual height to match Chang'an street scale (adults ~1.65m, children ~1.05m)
        const targetH = actor.role === 'child' ? 1.05 : 1.66;
        const rawH = Math.max(0.8, spec.height_m || 1.65);
        const normScale = T.MathUtils.clamp(targetH / rawH, 0.72, 1.18);
        group.scale.setScalar(normScale);

        const lodNodes = {};
        for (const tier of ['lod0', 'lod1', 'lod2']) {
          const proto = protoCache.get(`${spec.id}_${tier}`);
          if (proto) {
            const cl = SkeletonUtils.clone(proto);
            cl.visible = false;
            group.add(cl);
            lodNodes[tier] = cl;
          }
        }
        const activeTier = lodNodes.lod1 ? 'lod1' : (lodNodes.lod2 ? 'lod2' : 'lod0');
        lodNodes[activeTier].visible = true;

        const profName = actor.role === 'child' ? 'child' : (spec.anim_profile || 'adult_standard');
        const prof = animProfiles?.profiles?.[profName] || animProfiles?.profiles?.adult_standard;
        const clipName = (actor.role === 'walker' || actor.role === 'child')
          ? (profName === 'noble_lady' ? 'walk_formal' : 'walk')
          : (actor.role === 'vendor' || actor.role === 'friend' ? 'idle_talk' : (spec.prop === 'lantern' ? 'idle_lantern' : 'idle'));

        const clip = getAdaptedClip(clipName, profName);
        const mixer = new T.AnimationMixer(lodNodes[activeTier]);
        const action = mixer.clipAction(clip);
        action.timeScale = prof.timeScale || 1.0;
        action.play();
        mixer.update((idx * 0.27) % Math.max(0.5, clip.duration));

        crowdGroup.add(group);
        return {
          actor, spec, group, lodNodes, activeTier,
          mixer, action, clipName, profName,
          timeScale: prof.timeScale || 1.0,
          accDt: 0,
        };
      });

      hideLegacyCrowd();
      ready = true;
      window.__CC0_CROWD_READY = { count: agents.length, uniqueTypes: uniqueIds.size };
    } catch (err) {
      console.warn('[CC0Crowd] Fallback to legacy crowd:', err.message);
      window.__CC0_CROWD_FALLBACK = err.message;
    }
  }

  if (!useLegacyOnly) boot();

  function switchLod(ag, tier) {
    if (ag.activeTier === tier || !ag.lodNodes[tier]) return;
    ag.lodNodes[ag.activeTier].visible = false;
    ag.lodNodes[tier].visible = true;
    ag.activeTier = tier;
    const prevTime = ag.action ? ag.action.time : 0;
    if (ag.mixer) ag.mixer.stopAllAction();
    const clip = getAdaptedClip(ag.clipName, ag.profName);
    ag.mixer = new T.AnimationMixer(ag.lodNodes[tier]);
    ag.action = ag.mixer.clipAction(clip);
    ag.action.timeScale = ag.timeScale;
    ag.action.play();
    ag.mixer.setTime(prevTime);
  }

  return function update(t, camera) {
    if (!ready) {
      legacyUpdate(t, camera);
      return;
    }
    const dt = Math.min(Math.max(0, t - lastT), 0.05) || 0.016;
    lastT = t;

    if (camera) {
      camera.updateMatrixWorld();
      projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projMat);
    }
    const camPos = camera ? camera.position : null;

    for (let i = 0; i < agents.length; i++) {
      const ag = agents[i];
      const a = ag.actor;
      ag.group.position.set(a.x, a.y || 0, a.z);
      // MPFB2 models face +Z in glTF export (after Blender -Y -> glTF +Z), matching life.js yaw = atan2(dx, dz)
      ag.group.rotation.y = a.yaw;

      if (camera) {
        boundSphere.center.set(a.x, (a.y || 0) + 0.9, a.z);
        const inView = frustum.intersectsSphere(boundSphere);
        ag.group.visible = inView;
        if (!inView) continue;

        const d2 = camPos.distanceToSquared(boundSphere.center);
        let desired = 'lod2';
        if (d2 < 11 * 11 && ag.lodNodes.lod0) desired = 'lod0';
        else if (d2 < 24 * 24 && ag.lodNodes.lod1) desired = 'lod1';
        else if (!ag.lodNodes.lod2) desired = ag.lodNodes.lod1 ? 'lod1' : 'lod0';
        if (desired !== ag.activeTier) switchLod(ag, desired);

        // Distance-throttled animation update
        const step = d2 < 11 * 11 ? 0.0 : (d2 < 24 * 24 ? 0.033 : 0.066);
        ag.accDt += dt;
        if (ag.accDt >= step) {
          ag.mixer.update(ag.accDt);
          ag.accDt = 0;
        }
      } else {
        ag.mixer.update(dt);
      }
    }
  };
}

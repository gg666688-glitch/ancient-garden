import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import PROPS_B64 from 'changan:props';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

function b64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

/**
 * Load a Blender-sculpted Tang Dynasty 3D prop GLB from the embedded offline bundle
 * and return a fresh cloned Three.js Group.
 */
export async function loadTangProp(filename, scene = null) {
  if (!cache.has(filename)) {
    const b64 = PROPS_B64[filename];
    if (!b64) throw new Error('Missing embedded prop: ' + filename);
    cache.set(
      filename,
      loader.parseAsync(b64ToBuf(b64), '').then((gltf) => gltf.scene)
    );
  }
  const tpl = await cache.get(filename);
  const clone = tpl.clone(true);
  clone.traverse((o) => {
    if (o.isMesh && o.material) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  if (scene?.userData?.bindLanternShader) {
    scene.userData.bindLanternShader(clone);
  }
  return clone;
}

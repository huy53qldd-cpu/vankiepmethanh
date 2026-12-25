import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../../assets/vu-khi/cung_go.glb?url';
import urlDo from '../../assets/vu-khi/xt_cu.glb?url';

// Hình 3D cung gỗ Sơn Lâm (tt_cg) và cung đỏ (xt_cu). Động tác giương cung ở bo_vo.js, bảng biên đạo ở bien_dao.js.
const HEIGHT = 1.28;
const WAIST = { x: 0.5, z: 0.42, half: 0.06, blend: 0.07 }; // báng thon lại cho vừa lòng tay
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

const MODELS = { tt_cg: { url, scene: null }, xt_cu: { url: urlDo, scene: null } };
const load = (id) => async () => {
  const m = MODELS[id];
  m.scene ||= (await new GLTFLoader().loadAsync(m.url)).scene;
};

export const loadBow = (id) => load(id)();
export function makeBow(id) {
  const src = MODELS[id].scene.clone();
  src.updateMatrixWorld(true);
  const pts = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(0.55, 0.5, 0.46);
    m.color.multiply(new THREE.Color().setRGB(1.7, 1.55, 1.45));
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  const box = new THREE.Box3().setFromPoints(pts);
  const tall = box.max.y - box.min.y;
  const middle = (from, to) => {
    const b = new THREE.Box3().setFromPoints(pts.filter((p) => p.y >= box.min.y + tall * from && p.y <= box.min.y + tall * to));
    return b.getCenter(new THREE.Vector3());
  };
  const top = middle(0.95, 0.985);
  const low = middle(0.015, 0.05);
  const grip = middle(0.44, 0.56);
  src.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 - smooth(clamp01((Math.abs(p.getY(i) - grip.y) - WAIST.half) / WAIST.blend));
      p.setX(i, grip.x + (p.getX(i) - grip.x) * (1 + (WAIST.x - 1) * k));
      p.setZ(i, grip.z + (p.getZ(i) - grip.z) * (1 + (WAIST.z - 1) * k));
    }
  });
  const back = top.clone().add(low).multiplyScalar(0.5).sub(grip).setY(0);
  const k = HEIGHT / tall;
  const fit = new THREE.Group();
  fit.rotation.y = Math.atan2(back.x, -back.z);
  fit.scale.setScalar(k);
  src.position.sub(grip);
  fit.add(src);
  const tip = (p) => new THREE.Vector3(0, (p.y - grip.y) * k, -back.length() * k);
  return { fit, tips: [tip(top), tip(low)] };
}

export default [];

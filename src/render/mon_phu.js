import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Model 3D thật của Pháp bảo / Vũ khí phụ (ds_dg Dao găm, xt_at Áo tơi lá, ps_bu Bùa giấy dó):
// Tự động quét mọi file .glb trong src/assets/vu-khi/ và cho phép nạp trước toàn bộ ngay lúc khởi động game.
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/vu-khi/*.glb', { query: '?url', import: 'default', eager: true })).map(([p, url]) => [p.match(/([^/]+)\.glb$/)[1], url]),
);
const SUB_IDS = ['ds_dg', 'ds_kh', 'xt_at', 'ps_bu'];
const jobs = {};
const ready = {};

export function napMonPhu(id) {
  if (!id || !URLS[id]) return Promise.resolve(null);
  return (jobs[id] ||= new GLTFLoader()
    .loadAsync(URLS[id])
    .then(({ scene }) => {
      scene.updateMatrixWorld(true);
      let mesh = null;
      scene.traverse((o) => (mesh ||= o.isMesh ? o : null));
      if (!mesh) return null;
      const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      geometry.computeBoundingBox();
      geometry.computeVertexNormals();
      return (ready[id] = { geometry, map: mesh.material.map, normalMap: mesh.material.normalMap || null });
    })
    .catch((e) => {
      console.error(e);
      delete jobs[id];
      return null;
    }));
}

export function loadAllMonPhu() {
  return Promise.all(SUB_IDS.map((id) => napMonPhu(id)));
}

export const monPhu = (id) => ready[id] || null;

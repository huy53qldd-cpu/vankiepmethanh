import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Model thật của vũ khí phụ cho VFX dùng (GDD 11.5, phiên 23). Có file src/assets/vu-khi/<id>.glb là tự nhận, không cần sửa code.
// Không để trong weapons/: hero.js tự nạp mọi file ở đó làm vũ khí cầm tay.
// Game gọi napMonPhu lúc chọn vũ khí phụ; hiệu ứng gọi monPhu lúc phát.
const URLS = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/vu-khi/*.glb', { query: '?url', import: 'default', eager: true })).map(([p, url]) => [p.match(/([^/]+)\.glb$/)[1], url]),
);
const jobs = {};
const ready = {};

// Nạp trước; món chưa có model thì trả về null
export function napMonPhu(id) {
  if (!URLS[id]) return Promise.resolve(null);
  return (jobs[id] ||= new GLTFLoader()
    .loadAsync(URLS[id])
    .then(({ scene }) => {
      scene.updateMatrixWorld(true);
      let mesh = null;
      scene.traverse((o) => (mesh ||= o.isMesh ? o : null));
      const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      return (ready[id] = { geometry, map: mesh.material.map });
    })
    .catch((e) => {
      console.error(e);
      delete jobs[id]; // mạng lỗi: lần chọn sau nạp lại
      return null;
    }));
}

// { geometry, map } dùng chung, KHÔNG dispose, không sửa. Đáy ở y = 0, dựng đứng, đơn vị mét.
// Chưa có model hoặc chưa nạp xong thì null: hiệu ứng tự vẽ hình thay.
export const monPhu = (id) => ready[id] || null;

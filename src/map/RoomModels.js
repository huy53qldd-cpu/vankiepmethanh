import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import rootUrl from '../assets/do-vat/re_da.webp';

// Model đồ vật đứng yên (trụ biểu, cổng làng), nén bằng tools/nen_do_vat.mjs vào src/assets/do-vat/.
// Cách dùng:
//   await loadRoomModels(['tru_bieu']);
//   scene.add(placeRoomModel('tru_bieu', [{ x: 5, z: 6, dx: 0, dz: 1 }]));
// Mỗi món chỉ tốn một lượt vẽ dù đặt bao nhiêu chỗ. Chỉ để nhìn, không va chạm.

const urls = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/do-vat/*.glb', { query: '?url', import: 'default', eager: true })).map(([p, url]) => [p.match(/([^/]+)\.glb$/)[1], url]),
);
const loaded = {};
let rootMap = null;

// cong_lang chỉ để thay thế khi thiếu cổng thành đá ong (BiomeDecor)
export const roomModelNames = Object.keys(urls).filter((n) => n !== 'cong_lang' || !('2_cong_thanh_da_ong_sap' in urls));
// Món co_loa_* chỉ Map 14 dùng: loadCoLoaModels() tải riêng, map khác không phải chờ
const isCoLoa = (n) => n.startsWith('co_loa_');
export const loadCoLoaModels = () => loadRoomModels(roomModelNames.filter(isCoLoa));
// Chưa có file thì nơi gọi giữ hàng tạm
export const hasRoomModel = (name) => name in urls;

export async function loadRoomModels(names = roomModelNames.filter((n) => !isCoLoa(n))) {
  await Promise.all(
    names.map(async (name) => {
      if (loaded[name]) return;
      if (!hasRoomModel(name)) throw new Error(`Chưa có src/assets/do-vat/${name}.glb`);
      const { scene } = await new GLTFLoader().loadAsync(urls[name]);
      scene.traverse((o) => {
        if (o.isMesh) loaded[name] = o;
      });
    }),
  );
}

// spots: [{ x, z, dx, dz, y, scale }], giống FireDecor: mặt +Z của model quay về hướng dx, dz.
// color: nhân vào ảnh màu; emissive: phần tự sáng theo ảnh màu, thay cho ánh lửa tính sẵn trên gạch.
export function placeRoomModel(name, spots, { color = '#ffffff', emissive = '#000000', shadow = true } = {}) {
  const { geometry, material } = loaded[name];
  const { map, normalMap } = material;
  const mat = new THREE.MeshLambertMaterial({ map, normalMap, color, emissive, emissiveMap: map });
  mat.normalScale.copy(material.normalScale);
  const m = new THREE.InstancedMesh(geometry, mat, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(({ x, z, dx = 0, dz = 1, y = 0, scale = 1 }, i) => {
    o.position.set(x, y, z);
    o.rotation.y = Math.atan2(dx, dz);
    o.scale.setScalar(scale);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.computeBoundingSphere();
  m.name = name;
  m.castShadow = shadow;
  return m;
}

export async function loadRoots() {
  if (rootMap) return;
  rootMap = await new THREE.TextureLoader().loadAsync(rootUrl);
  rootMap.colorSpace = THREE.SRGBColorSpace;
  rootMap.anisotropy = 4;
}

// Rễ đa (gọi loadRoots() trước): một tấm hình gập ba, vắt qua đầu tường, bò xuống mặt tường rồi tỏa ra sàn. Tất cả chung một lượt vẽ.
// spots: [{ x, z, dx, dz, scale }]: x, z là chân tường (điểm nằm trên mặt tường), dx, dz là hướng từ tường ra lối đi.
// height: tường cao; width: bề rộng cả tán rễ dưới sàn, phần trên tường rộng khoảng một nửa; out: rễ bò ra sàn; over: vắt lên đầu tường (m).
export function makeRoots(spots, { height, width = 3.4, out = 1.5, over = 0.4, color = '#ffffff', emissive = '#000000' }) {
  const map = rootMap;
  // [y, z, chỗ cắt trong hình tính từ trên xuống]: 0,57 là chỗ rễ bắt đầu tỏa ra. Góc chân tường vát nhẹ
  const rows = [[height + 0.03, -over, 0], [height + 0.03, 0.05, 0.12], [0.16, 0.05, 0.53], [0.03, 0.2, 0.58], [0.03, out, 1]];
  const geo = new THREE.PlaneGeometry(1, 1, 1, rows.length - 1);
  const { position, uv, normal } = geo.attributes;
  rows.forEach(([y, z, v], r) => {
    for (const i of [0, 1]) {
      position.setXYZ(r * 2 + i, (i - 0.5) * width, y, z);
      uv.setXY(r * 2 + i, i, 1 - v);
      normal.setXYZ(r * 2 + i, 0, 0.8, 0.6); // sáng đều cả tấm, không lộ nếp gập
    }
  });
  const mat = new THREE.MeshLambertMaterial({ map, color, emissive, emissiveMap: map, alphaTest: 0.4, alphaToCoverage: true, depthWrite: false });
  const m = new THREE.InstancedMesh(geo, mat, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(({ x, y = 0, z, dx = 0, dz = 1, scale = 1, scaleY = 1 }, i) => {
    o.position.set(x, y, z);
    o.rotation.y = Math.atan2(dx, dz);
    o.scale.set(scale, scaleY, 1); // chiều cao co giãn vừa khít độ cao bờ tường / gờ đất tại chỗ
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.computeBoundingSphere();
  m.name = 're_da';
  m.renderOrder = 1; // vẽ sau sàn, không ghi độ sâu: vòng cảnh báo và dấu bẫy luôn hiện đè lên rễ
  m.receiveShadow = true;
  return m;
}

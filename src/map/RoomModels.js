import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Model đồ vật đứng yên (trụ biểu, cổng làng, rễ đa), nén bằng tools/nen_do_vat.mjs vào src/assets/do-vat/.
// Cách dùng:
//   await loadRoomModels(['tru_bieu']);
//   scene.add(placeRoomModel('tru_bieu', [{ x: 5, z: 6, dx: 0, dz: 1 }]));
// Mỗi món chỉ tốn một lượt vẽ dù đặt bao nhiêu chỗ. Chỉ để nhìn, không va chạm.

const urls = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/do-vat/*.glb', { query: '?url', import: 'default', eager: true })).map(([p, url]) => [p.match(/([^/]+)\.glb$/)[1], url]),
);
const loaded = {};

export const roomModelNames = Object.keys(urls);
// Chưa có file thì nơi gọi giữ hàng tạm
export const hasRoomModel = (name) => name in urls;

export async function loadRoomModels(names = roomModelNames) {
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

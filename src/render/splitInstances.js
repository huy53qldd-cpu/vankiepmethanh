import * as THREE from 'three';

// Chia một InstancedMesh ĐỨNG YÊN trải khắp map thành nhiều khối nhỏ theo ô vuông trên mặt đất.
// InstancedMesh để nguyên thì chỉ cần một món lọt vào màn hình là GPU phải xử lý mọi món của cả map
// (map 1: 188 trụ biểu = 470.000 tam giác mỗi khung hình). Chia ô thì ô ngoài màn hình được bỏ qua.
// Hình khối và vật liệu dùng chung, vị trí từng món giữ nguyên. Không dùng cho món đổi vị trí mỗi khung hình.

const CELL = 24; // mét

export function splitInstances(mesh, cell = CELL) {
  const cells = new Map();
  const m = new THREE.Matrix4();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    const key = `${Math.floor(m.elements[12] / cell)},${Math.floor(m.elements[14] / cell)}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(i);
  }
  const group = new THREE.Group();
  group.name = mesh.name;
  const color = new THREE.Color();
  for (const ids of cells.values()) {
    const part = new THREE.InstancedMesh(mesh.geometry, mesh.material, ids.length);
    ids.forEach((id, k) => {
      mesh.getMatrixAt(id, m);
      part.setMatrixAt(k, m);
      if (mesh.instanceColor) {
        mesh.getColorAt(id, color);
        part.setColorAt(k, color);
      }
    });
    part.name = mesh.name;
    part.castShadow = mesh.castShadow;
    part.receiveShadow = mesh.receiveShadow;
    part.renderOrder = mesh.renderOrder;
    part.computeBoundingSphere();
    group.add(part);
  }
  mesh.dispose(); // chỉ trả bộ đệm vị trí của khối gốc, không đụng hình khối và vật liệu dùng chung
  return group;
}

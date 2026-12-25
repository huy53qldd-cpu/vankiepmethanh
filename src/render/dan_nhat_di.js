import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../assets/thien-than-binh/ttb_nhat_di.glb?url';

// Đàn tranh Nhật Di lúc cầm trong tay (HUY duyệt model 2026-12-25), cùng một file với Đài Thần Binh.
// Gốc tọa độ ở giữa lưng đàn: +Y dọc thân lên đầu mặt trời, +Z là mặt đàn, +X là mép tay trái nắm.
export const DAN = {
  co: 0.82, // 1,30 m trong file, còn 1,07 m trên tay, bằng cây đàn tranh thật
  nam: [0.092, -0.07, 0.03], // chỗ lòng bàn tay trái
  mat: 0.098, // dây đàn cao hơn lưng đàn bao nhiêu
};
const XANH = new THREE.Color(0.3, 0.82, 1);
let khoi = null;

export async function napDan() {
  if (khoi) return;
  const { scene } = await new GLTFLoader().loadAsync(url);
  scene.updateMatrixWorld(true);
  const k = {};
  scene.traverse((o) => {
    if (!o.isMesh) return;
    k[o.name] = { geo: o.geometry.clone().applyMatrix4(o.matrixWorld).rotateX(Math.PI / 2).scale(DAN.co, DAN.co, DAN.co), map: o.material.map, normalMap: o.material.normalMap };
    o.material.metalnessMap?.dispose();
  });
  khoi = k;
}

export function dungDan() {
  const { map, normalMap } = khoi.ttb_nhat_di;
  const mat = new THREE.MeshLambertMaterial({ map, normalMap, emissiveMap: map, emissive: new THREE.Color(0.4, 0.4, 0.4), color: new THREE.Color(1.25, 1.22, 1.18) });
  const vang = new THREE.MeshLambertMaterial({ color: 0xd9a24e, emissive: 0x5a3c12 });
  const anhSang = new THREE.MeshBasicMaterial({ color: XANH.clone(), side: THREE.DoubleSide }); // dây đàn và ánh lọt qua hàng Chim Lạc đục thủng
  const mesh = new THREE.Group();
  for (const [ten, m] of [['ttb_nhat_di', mat], ['nhan', vang], ['sang', anhSang], ['day', anhSang]]) {
    const o = new THREE.Mesh(khoi[ten].geo, m);
    o.name = ten;
    o.castShadow = ten === 'ttb_nhat_di';
    mesh.add(o);
  }
  // k: 0 nghỉ, 1 đang gảy
  return { mesh, mat, sang: (k) => anhSang.color.copy(XANH).multiplyScalar(0.85 + k * 0.9) };
}

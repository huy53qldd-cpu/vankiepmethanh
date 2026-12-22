import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import url from '../assets/do-vat/thay_dia_ly.glb?url';

// Thầy địa lý ở làng (việc 3.1): model Tencent HY 3D, gắn xương và động tác đứng bằng tools/gan_thay_dia_ly.py.
// Đứng thở theo động tác Idle của nhân vật chính.

const STAND = 0.85; // 0: giữ nguyên thế tấn của Idle, 1: chân đứng thẳng như dáng gốc
let gltf = null;
export async function loadGeomancer() {
  gltf ||= await new GLTFLoader().loadAsync(url);
  waiting.splice(0).forEach((fill) => fill());
}
const waiting = []; // làng dựng trước khi model tải xong: tải xong thì đặt ông vào chỗ

// Trả về { root, animate(t) } giống người làng tạo bằng code (villageModels.makeNpc)
export function makeGeomancer() {
  const holder = new THREE.Group();
  const npc = { root: holder, animate: () => {} };
  const fill = () => {
    const made = buildGeomancer();
    holder.add(made.root);
    npc.animate = made.animate;
  };
  if (gltf) fill();
  else waiting.push(fill);
  return npc;
}

function buildGeomancer() {
  const root = gltf.scene;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = false; // đứng một chỗ, khung bao gốc không theo động tác
  });
  // Dáng gốc của xương (đứng thẳng, hai chân khép vừa): chân và hông giữ gần dáng này,
  // vì Idle của nhân vật chính là thế đứng tấn, không hợp một ông già
  const rest = [];
  root.traverse((o) => {
    if (o.isBone && /Hips$|UpLeg$|Leg$|Foot$|ToeBase$/.test(o.name)) rest.push([o, o.quaternion.clone(), o.position.clone()]);
  });
  const mixer = new THREE.AnimationMixer(root);
  const idle = gltf.animations.find((c) => c.name === 'Idle');
  if (idle) mixer.clipAction(idle).play();
  let last = 0;
  const animate = (t) => {
    mixer.update(Math.min(Math.max(t - last, 0), 0.1));
    last = t;
    for (const [b, q, p] of rest) {
      b.quaternion.slerp(q, STAND);
      if (/Hips$/.test(b.name)) b.position.lerp(p, STAND);
    }
  };
  animate(0);
  return { root, animate };
}

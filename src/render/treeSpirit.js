import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import url from '../assets/do-vat/tinh_linh_cay.glb?url';

// Tinh linh cây theo hình đích bức 2: model Tencent HY 3D, xương và động tác làm bằng tools/gan_xuong_cay.py.

const SELF_LIGHT = '0.42'; // phần tự sáng của vỏ cây, tăng lên thì nổi hơn
const EYE_LIGHT = '2.4'; // mắt than hồng
const WALK_SPEED = 1.18; // m/s khớp với bước chân của động tác đi
const SLAM = 0.58; // khúc động tác ứng với lúc vòng cảnh báo đầy

let gltf = null;
export async function loadTreeSpirit() {
  gltf ||= await new GLTFLoader().loadAsync(url);
}
export const treeSpiritReady = () => !!gltf;

export function makeRootSpirit(scale = 1) {
  const root = new THREE.Group();
  const body = clone(gltf.scene);
  root.add(body);
  root.scale.setScalar(scale);
  const skin = body.getObjectByName('tinh_linh_cay');
  const { map, normalMap } = skin.material;
  const bark = new THREE.MeshLambertMaterial({ map, normalMap });
  bark.color.setRGB(1.45, 1.05, 0.76);
  // Vỏ cây tự sáng theo ảnh màu để không bị đèn của map nhuộm; chỗ đỏ cam trong ảnh (mắt) sáng rực
  bark.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${SELF_LIGHT} + sampledDiffuseColor.rgb * smoothstep(0.3, 0.6, sampledDiffuseColor.r - sampledDiffuseColor.g) * ${EYE_LIGHT};`,
    );
  };
  skin.material = bark;
  skin.castShadow = true;
  // Khung bao cố định, đủ rộng cho mọi động tác; khỏi tính lại từng khung hình
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0), 2);

  const mixer = new THREE.AnimationMixer(body);
  const act = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of Object.values(act)) a.play().setEffectiveWeight(0);
  act.dung.time = Math.random() * 3;
  act.goi_re.timeScale = 0;
  const w = { dung: 1, di: 0, goi_re: 0 };
  let done = 1; // tiến độ động tác gọi rễ
  // windup: 0..1 khi vòng cảnh báo đang hiện, strike: vừa đánh xong
  function animate(dt, { speed, windup, strike }) {
    if (windup > 0) done = SLAM * windup;
    else if (strike && done < 1) done = Math.min(1, done + dt * 0.75);
    else done = 1;
    const on = done < 1 ? 'goi_re' : speed > 0.2 ? 'di' : 'dung';
    const k = 1 - Math.exp(-dt * 10);
    for (const n in w) act[n].setEffectiveWeight((w[n] += ((n === on ? 1 : 0) - w[n]) * k));
    act.di.timeScale = speed / (WALK_SPEED * scale);
    act.goi_re.time = done * 0.99 * act.goi_re.getClip().duration;
    mixer.update(dt);
  }
  animate(1, { speed: 0, windup: 0, strike: false });
  return { root, animate, flashMats: [bark], height: 2.5 * scale };
}

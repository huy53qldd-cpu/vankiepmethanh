import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import url from '../assets/do-vat/ho_xam.glb?url';

// Hổ xám theo hình đích bức 2: model Tencent HY 3D, gắn xương bằng tools/gan_xuong_ho.py.

const SELF_LIGHT = '1.1'; // phần tự sáng, tăng lên thì hổ trắng và nổi hơn
let gltf = null;
export async function loadTiger() {
  gltf ||= await new GLTFLoader().loadAsync(url);
}
export const tigerReady = () => !!gltf;

// tint: màu nhuộm lông của tinh anh, bỏ trống là lông xám gốc
export function makeGreyTiger(scale = 1, tint) {
  const root = new THREE.Group();
  const body = clone(gltf.scene);
  root.add(body);
  root.scale.setScalar(scale);
  const skin = body.getObjectByName('ho_xam');
  const { map, normalMap } = skin.material;
  // Lông tự sáng theo ảnh màu nên vẫn trắng xám dù đèn của map ngả xanh hay cam
  const fur = new THREE.MeshLambertMaterial({ map, normalMap });
  fur.color.setRGB(1.75, 1.5, 1.4);
  if (tint) fur.color.lerp(new THREE.Color(tint).multiplyScalar(6), 0.82);
  fur.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * ${SELF_LIGHT};`);
  };
  skin.material = fur;
  skin.castShadow = true;
  // Khung bao cố định, đủ rộng cho mọi động tác; khỏi tính lại từng khung hình
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, -0.3), 2.2);

  const mixer = new THREE.AnimationMixer(body);
  const act = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  for (const a of Object.values(act)) a.play().setEffectiveWeight(0);
  act.dung.time = Math.random() * 3;
  act.vo.timeScale = act.cao.timeScale = 0;
  const w = { dung: 1, di: 0, chay: 0, vo: 0, cao: 0 };
  let hit = 'vo'; // đòn đang đánh: vo hoặc cao
  let done = 1; // tiến độ động tác đánh
  // windup: 0..1 khi đang lấy đà, lunge: 0..1 lúc lao tới, strike: đang lao / vừa đánh xong; move: động tác của đòn (monsters.json: anim)
  function animate(dt, { speed, windup, lunge = 0, strike, move = 'vo' }) {
    let on = speed > 2.2 ? 'chay' : speed > 0.3 ? 'di' : 'dung';
    if (windup > 0) {
      hit = move;
      done = (hit === 'cao' ? 0.5 : 0.2) * windup;
      // Khi lấy đà vồ, hổ thu thấp trọng tâm, lùi nén người như lò xo và rung gân cơ trước khi bật nhảy
      const coil = hit === 'vo' ? Math.sin(Math.min(1, windup * 1.25) * Math.PI * 0.5) : 0;
      const tremor = windup > 0.4 ? Math.sin(windup * 96) * 0.011 * (windup - 0.4) : 0;
      body.position.set(tremor, -0.075 * coil, -0.16 * coil);
    } else {
      body.position.multiplyScalar(Math.exp(-dt * 20));
      if (lunge > 0 && hit === 'vo') {
        // Khớp toàn bộ cú nhảy trên không với 0.15s lao tới, đáp đất ở 0.88 trước khi chuyển sang cào hoặc nghỉ
        done = 0.2 + 0.68 * lunge;
      } else if (strike && done < 1) done = Math.min(1, done + dt * (hit === 'cao' ? 1.2 : 1.7));
      else done = 1;
    }
    if (done < 1) on = hit;
    const k = 1 - Math.exp(-dt * 14);
    for (const n in w) act[n].setEffectiveWeight((w[n] += ((n === on ? 1 : 0) - w[n]) * k));
    act.di.timeScale = speed / (1.1 * scale);
    act.chay.timeScale = speed / (4.2 * scale);
    act[hit].time = done * 0.99 * act[hit].getClip().duration;
    mixer.update(dt);
  }
  animate(1, { speed: 0, windup: 0, strike: false });
  return { root, animate, flashMats: [fur], height: 1.1 * scale };
}

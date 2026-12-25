import { taoKhopTay } from './khop_tay.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import urlNam from '../assets/do-mac/nhan_vat_do_mac.glb?url';
import urlNu from '../assets/do-mac/nhan_vat_nu_do_mac.glb?url';
import urlDoanKiem from '../assets/vu-khi/tt_dk.glb?url';
import urlDaiKiem from '../assets/vu-khi/dai_kiem_dong.glb?url';
import urlMocapBin from '../assets/do-mac/mocap_vu_khi.bin?url';
import mocapMeta from '../assets/do-mac/mocap_vu_khi.json';
import { bodyIk } from './bodyIk.js';

// Nhân vật chính (Nam & Nữ, GDD 4.1): thân gốc và đồ mặc rời từ Tencent HY 3D, xương và 9 động tác từ Meshy (public/assets/CREDITS.md).
// Ghép bằng tools/gan_do_mac.py (nam) và tools/gan_nhan_vat_nu.py (nữ, kèm hạ sống mũi cho cả nam và nữ).

// Mỗi nhịp chém là một khúc động tác. ready: giây đầu khúc lấy đà; from → to: khúc lưỡi kiếm quét; end: thu thế.
// strike: giây thật của khúc quét; pin: giây mà hông ở đúng chỗ đứng; step: giữ bao nhiêu phần bước chân gốc.
// turn: cả người xoay. Khi chém, lưỡi kiếm nối thẳng từ ngực qua nắm tay. rise: giữ bao nhiêu độ dốc lên xuống (nhỏ = quét ngang).
export const MOVES = {
  cheo_trai: { clip: 'Triple_Combo_Attack', ready: 0.42, from: 0.56, to: 0.84, end: 0.98, strike: 0.14, pin: 0.7, step: 1, rise: 1 },
  cheo_phai: { clip: 'Triple_Combo_Attack', ready: 1.28, from: 1.38, to: 1.67, end: 1.78, strike: 0.15, pin: 1.5, step: 1, rise: 1 },
  ngang: { clip: 'Skill_03', ready: 0.64, from: 0.76, to: 1.25, end: 1.42, strike: 0.25, pin: 1.1, step: 0.55, rise: 0.12, turn: true },
};
// Bộ nhịp riêng cho Đại kiếm đồng (ds_kd): lấy đà nén lực trầm hùng, vung chém phạt cung rộng nặng ký
export const MOVES_GREAT = {
  cheo_trai: { clip: 'Triple_Combo_Attack', ready: 0.38, from: 0.54, to: 0.86, end: 1.0, strike: 0.18, pin: 0.7, step: 1.12, rise: 0.82 },
  cheo_phai: { clip: 'Triple_Combo_Attack', ready: 1.24, from: 1.36, to: 1.69, end: 1.82, strike: 0.19, pin: 1.5, step: 1.12, rise: 0.88 },
  ngang: { clip: 'Skill_03', ready: 0.58, from: 0.74, to: 1.28, end: 1.46, strike: 0.29, pin: 1.1, step: 0.68, rise: 0.08, turn: true },
};
// Vũ khí khác đoản kiếm: mỗi file trong weapons/ là một món, export default { id, load(), make(hero) }.
const ARMS = Object.values(import.meta.glob('./weapons/*.js', { eager: true })).flatMap((m) => [m.default].flat());
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const SCALE_BY_GENDER = { nam: 1.12, nu: 1.06 }; // to hơn người thật một chút để dễ thấy trên điện thoại; nữ thanh mảnh hơn nam ~5.5%
const RUN_SPEED = 4.75; // m/s: tăng nhịp sải chân khẩn cấp, dồn dập chuẩn chiến binh xung trận
const LEAN = 0.35; // độ đổ dồn trọng tâm về trước khi chạy khẩn cấp của Nam (radian ~20°)
const LEAN_NU = 0.28; // Nữ lao người khẩn cấp, khỏe khoắn dứt khoát mà vẫn thanh thoát
// Hướng mũi kiếm khi không chém (x+ bên trái, y+ lên, z+ phía trước): luôn giữ thần thái chiến binh thủ thế
const HOLD_CALM = new THREE.Vector3(0.14, 0.26, 0.955).normalize();
const HOLD_GUARD = new THREE.Vector3(0.22, 0.44, 0.87).normalize();
const HOLD_RUN = new THREE.Vector3(-0.34, -0.32, -0.884).normalize();
// Đại kiếm đồng (ds_kd) dài 1.38m: nâng góc mũi kiếm uy vũ hơn để chạy khẩn cấp / lướt không bao giờ quệt đất
const HOLD_CALM_GREAT = new THREE.Vector3(0.24, 0.46, 0.855).normalize();
const HOLD_GUARD_GREAT = new THREE.Vector3(0.32, 0.58, 0.748).normalize();
const HOLD_RUN_GREAT = new THREE.Vector3(-0.42, -0.14, -0.896).normalize();
// Nữ luôn giữ tư thái sẵn sàng chiến đấu kể cả khi đứng Idle
const HOLD_CALM_NU = new THREE.Vector3(0.12, 0.28, 0.952).normalize();
const HOLD_GUARD_NU = new THREE.Vector3(0.18, 0.48, 0.858).normalize();
const HOLD_RUN_NU = new THREE.Vector3(-0.3, -0.28, -0.912).normalize();
// Tay phải gồng kiếm sát sườn khi chạy khẩn cấp (cổ tay tự nhiên ≤ 28°, sẵn sàng vung đòn tức thì)
const RUN_ARM = new THREE.Vector3(-0.3, -0.85, -0.43).normalize();
const RUN_FOREARM = new THREE.Vector3(-0.24, -0.78, -0.58).normalize();
const RUN_ARM_NU = new THREE.Vector3(-0.28, -0.84, -0.46).normalize();
const RUN_FOREARM_NU = new THREE.Vector3(-0.24, -0.77, -0.59).normalize();
const GRIP_SHIFT = -0.015; // m, xê chuôi về phía ngón út
const WRIST = 0.76; // cổ tay bẻ tối đa (~43.5°, tuân thủ nghiêm Quy tắc vàng ≤ 45°)
const SLANT = 0.62; // chuôi kiếm nằm chéo trong lòng bàn tay tối đa
// Vùng thân mà lưỡi kiếm không được chạm ở MỌI góc độ: đùi, cẳng chân, thân mình, đầu/vai và cánh tay trái
const SOLIDS = [
  ['RightUpLeg', 'RightLeg', 0.16],
  ['RightLeg', 'RightFoot', 0.13],
  ['LeftUpLeg', 'LeftLeg', 0.16],
  ['LeftLeg', 'LeftFoot', 0.13],
  ['Hips', 'Spine2', 0.22],
  ['Spine2', 'Head', 0.18],
  ['LeftArm', 'LeftHand', 0.11],
];
// Động tác Idle có đoạn đưa tay phải ra sau lưng (giây 2 đến 3,3), đang cầm kiếm thì kiếm xuyên người.
// Chỉ đung đưa qua lại trong khúc tay buông bên hông: giữa khúc, nửa khúc, giây mỗi vòng
const CALM = { mid: 4.55, half: 1.05, period: 6.5 };
const BLADE = [0.12, 0.97]; // m, gốc và mũi lưỡi đoản kiếm tính từ nắm tay
const BLADE_GREAT = [0.14, 1.15]; // m, gốc và mũi lưỡi đại kiếm đồng tính từ nắm tay
const READY = 0.07; // giây lấy đà khi đòn không vận sức
const HOLD = 0.1;
const BACK = 0.28;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
// Góc quanh người: 0 trước mặt, 90° bên phải, 180° sau lưng.
const around = (v) => {
  const a = Math.atan2(-v.x, v.z);
  return a < -2.4 ? a + Math.PI * 2 : a;
};
function swingTo(v, to, k) {
  const az = around(v) + (around(to) - around(v)) * k;
  const e0 = Math.asin(Math.max(-1, Math.min(1, v.y)));
  const el = e0 + (Math.asin(Math.max(-1, Math.min(1, to.y))) - e0) * k;
  return v.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}

const gltfs = { nam: null, nu: null };
let customGltf = null;
let shortSwordProto = null;
let greatSwordProto = null;
let mocapClips = null;

function decodeMocapPack(ab) {
  const i16 = new Int16Array(ab);
  const out = { nam: [], nu: [] };
  const hipScale = mocapMeta.hipScale || 4000;
  const boneNames = mocapMeta.bones || [];
  const nB = boneNames.length;
  for (const g of ['nam', 'nu']) {
    const entries = mocapMeta.genders?.[g] || {};
    for (const [clipId, info] of Object.entries(entries)) {
      const nF = info.frames;
      const dur = info.duration;
      const times = new Float32Array(nF);
      for (let f = 0; f < nF; f++) times[f] = nF > 1 ? (f / (nF - 1)) * dur : 0;
      let ptr = info.offset;
      const hipVals = new Float32Array(nF * 3);
      for (let k = 0; k < nF * 3; k++) hipVals[k] = i16[ptr++] / hipScale;
      const tracks = [new THREE.VectorKeyframeTrack('mixamorigHips.position', times, hipVals)];
      for (let b = 0; b < nB; b++) {
        const qVals = new Float32Array(nF * 4);
        for (let f = 0; f < nF; f++) {
          const x = i16[ptr++] / 32767;
          const y = i16[ptr++] / 32767;
          const z = i16[ptr++] / 32767;
          const w = i16[ptr++] / 32767;
          const len = Math.hypot(x, y, z, w) || 1;
          const baseIdx = f * 4;
          qVals[baseIdx] = x / len;
          qVals[baseIdx + 1] = y / len;
          qVals[baseIdx + 2] = z / len;
          qVals[baseIdx + 3] = w / len;
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(`${boneNames[b]}.quaternion`, times, qVals));
      }
      out[g].push(new THREE.AnimationClip(clipId, dur, tracks));
    }
  }
  return out;
}

// Chuẩn hóa mô hình Đoản kiếm Đông Sơn (tt_dk) & Đại kiếm đồng (ds_kd): tâm nắm tay ở gốc (0,0,0), lưỡi dọc +Z, cạnh sắc ±Y, mặt phẳng ±X
function prepareSwordProto(scene, targetLen = 1.38, gripRatio = 0.175) {
  let srcMesh = null;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.isMesh && !srcMesh) srcMesh = o;
  });
  if (!srcMesh) return null;
  const geo = srcMesh.geometry.clone().applyMatrix4(srcMesh.matrixWorld);
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const H = max.y - min.y;
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;
  const gripY = min.y + H * gripRatio;
  const s = targetLen / H;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const yRaw = pos.getY(i);
    const h = (yRaw - min.y) / H;
    // Thon nhẹ phần chuôi cầm (8%..24%) để ngón tay nắm khít quanh chuôi đồng/gỗ lim
    const waist = h > 0.08 && h < 0.24 ? 1 - 0.30 * Math.sin(((h - 0.08) / 0.16) * Math.PI) : 1;
    const x = (pos.getX(i) - cx) * s * waist;
    const y = (yRaw - gripY) * s;
    const z = (pos.getZ(i) - cz) * s * waist;
    // Chuyển hệ trục: X gốc (bề rộng lưỡi) -> +Y, Y gốc (dọc thân kiếm) -> +Z, Z gốc (bề dày) -> +X (det = +1)
    pos.setXYZ(i, z, x, y);
  }
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const baseMat = srcMesh.material;
  const mat = new THREE.MeshStandardMaterial({
    map: baseMat.map || null,
    normalMap: baseMat.normalMap || null,
    emissiveMap: baseMat.map || null,
    color: new THREE.Color(1.46, 1.40, 1.30),
    emissive: new THREE.Color(0.38, 0.34, 0.28),
    roughness: 0.52,
    metalness: 0.28,
  });
  return { geo, mat };
}

// src: để trang duyệt xem model khác; bỏ trống là tải đủ cả Nam và Nữ của game
export async function loadHero(src) {
  const loader = new GLTFLoader();
  // Tải cùng lúc với thân người, không đợi lần lượt từng món
  const arms = Promise.all([
    shortSwordProto || loader.loadAsync(urlDoanKiem).then((g) => (shortSwordProto = prepareSwordProto(g.scene, 1.12, 0.155))),
    greatSwordProto || loader.loadAsync(urlDaiKiem).then((g) => (greatSwordProto = prepareSwordProto(g.scene, 1.38, 0.175))),
    mocapClips ||
      fetch(urlMocapBin)
        .then((res) => res.arrayBuffer())
        .then((buf) => (mocapClips = decodeMocapPack(buf))),
    ...ARMS.filter((a) => !a.rieng).map((a) => a.load?.()),
  ]);
  arms.catch(() => {}); // lỗi vẫn báo ra ở await bên dưới
  if (src) {
    customGltf = await loader.loadAsync(src);
  } else {
    const [nam, nu] = await Promise.all([
      gltfs.nam || loader.loadAsync(urlNam),
      gltfs.nu || loader.loadAsync(urlNu),
    ]);
    gltfs.nam = nam;
    gltfs.nu = nu;
  }
  await arms;
}

export const loadArm = (id) => ARMS.find((a) => a.id === id).load();

class Pose {
  constructor(n) {
    this.q = Array.from({ length: n }, () => new THREE.Quaternion());
    this.p = new THREE.Vector3();
  }

  copy(o) {
    this.q.forEach((q, i) => q.copy(o.q[i]));
    this.p.copy(o.p);
  }

  mix(o, k) {
    this.q.forEach((q, i) => q.slerp(o.q[i], k));
    this.p.lerp(o.p, k);
  }
}

// Đoản kiếm Đông Sơn (tt_dk.glb) và Đại kiếm đồng (dai_kiem_dong.glb): tâm nắm tay ở gốc, lưỡi dọc +Z, cạnh sắc ±Y
function makeSword() {
  const root = new THREE.Group();
  const shortGroup = new THREE.Group();
  let steel = new THREE.MeshStandardMaterial({ color: 0xe6edf7, metalness: 0.25, roughness: 0.3, flatShading: true });
  let shortBronzeMat = null;
  if (shortSwordProto) {
    shortBronzeMat = shortSwordProto.mat.clone();
    steel = shortBronzeMat;
    const shortMesh = new THREE.Mesh(shortSwordProto.geo, shortBronzeMat);
    shortMesh.castShadow = true;
    shortGroup.add(shortMesh);
  } else {
    const gold = new THREE.MeshStandardMaterial({ color: 0xe0a83c, roughness: 0.45 });
    const red = new THREE.MeshStandardMaterial({ color: 0xa8231c, roughness: 0.8 });
    const add = (geo, mat, z) => {
      const m = new THREE.Mesh(geo.rotateX(Math.PI / 2), mat);
      m.position.z = z;
      m.castShadow = true;
      shortGroup.add(m);
      return m;
    };
    const flat = (geo) => geo.scale(0.3, 1, 1);
    add(flat(new THREE.CylinderGeometry(0.036, 0.048, 0.72, 4)), steel, 0.46);
    add(flat(new THREE.ConeGeometry(0.036, 0.16, 4)), steel, 0.9);
    add(new THREE.BoxGeometry(0.045, 0.035, 0.2), gold, 0.09);
    add(new THREE.CylinderGeometry(0.019, 0.019, 0.2, 8), red, -0.02);
    add(new THREE.SphereGeometry(0.032, 8, 6), gold, -0.13);
  }
  root.add(shortGroup);

  let greatMesh = null;
  let bronzeMat = null;
  if (greatSwordProto) {
    bronzeMat = greatSwordProto.mat.clone();
    greatMesh = new THREE.Mesh(greatSwordProto.geo, bronzeMat);
    greatMesh.castShadow = true;
    greatMesh.visible = false;
    root.add(greatMesh);
  }
  return { root, shortGroup, greatMesh, steel, shortBronzeMat, bronzeMat };
}

function buildRig(root, gltf, scale, isFemale = false, chi = null) {
  while (root.children.length) root.remove(root.children[0]);
  root.scale.setScalar(scale);
  const { root: sword, shortGroup, greatMesh, steel, shortBronzeMat, bronzeMat } = makeSword();
  const body = cloneSkeleton(gltf.scene);
  root.add(body);
  const bones = [];
  let skin;
  const pieces = [];
  body.traverse((o) => {
    if (o.isBone) bones.push(o);
    if (o.isSkinnedMesh) {
      skin = o;
      // Nhân bản geometry & material để drawRange (ẩn búi tóc) và morphTarget (ngực căng khi bắn cung) độc lập từng bản
      skin.geometry = skin.geometry.clone();
      skin.material = skin.material.clone();
    } else if (o.isMesh) {
      o.material = o.material.clone();
      pieces.push(o);
    }
    if (o.isMesh) o.castShadow = true;
  });
  skin.frustumCulled = false;
  const mats = [...new Set([skin, ...pieces].map((o) => o.material))];
  const rimColorU = { value: new THREE.Color('#ffd97a') };
  const rimStrengthU = { value: 0.0 };
  for (const m of mats) {
    m.color.setRGB(1.7, 1.55, 1.45);
    m.emissiveMap = m.map;
    m.emissive.setRGB(0.55, 0.5, 0.46);
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uHeroRimColor = rimColorU;
      shader.uniforms.uHeroRimStrength = rimStrengthU;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 uHeroRimColor;\nuniform float uHeroRimStrength;',
        )
        .replace(
          '#include <dithering_fragment>',
          `if (uHeroRimStrength > 0.001) {
            float rimNdotV = clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0);
            float rimF = pow(1.0 - rimNdotV, 2.75);
            gl_FragColor.rgb += uHeroRimColor * (rimF * uHeroRimStrength);
          }
          #include <dithering_fragment>`,
        );
    };
    m.customProgramCacheKey = () => 'vkmt_hero_rim_v1';
  }

  // Bóng viền Silhouette X-Ray (GreaterDepth) dùng chung xương GPU với skin: chỉ hiện viền nguyên tố thanh mảnh
  // tại đúng vùng bị thân quái lớn / tán cây / cột đá che khuất (Lỗi #17 PLAN.md, 0 tính toán xương phụ).
  const xrayMat = new THREE.ShaderMaterial({
    uniforms: {
      uRimCol: rimColorU,
      uAlpha: { value: 0.34 },
    },
    vertexShader: [
      '#include <common>',
      '#include <skinning_pars_vertex>',
      'varying vec3 vNView;',
      'varying vec3 vVDir;',
      'void main() {',
      '  #include <beginnormal_vertex>',
      '  #include <skinbase_vertex>',
      '  #include <skinnormal_vertex>',
      '  #include <defaultnormal_vertex>',
      '  #include <begin_vertex>',
      '  #include <skinning_vertex>',
      '  vec4 mvPos = modelViewMatrix * vec4(transformed, 1.0);',
      '  vNView = normalize(transformedNormal);',
      '  vVDir = normalize(-mvPos.xyz);',
      '  gl_Position = projectionMatrix * mvPos;',
      // Kéo độ sâu về phía camera 0,9 m: chỉ vật khác che mới hiện viền, tay chân tự che thân thì không (không bị trông trong suốt)
      '  vec4 gan = projectionMatrix * vec4(mvPos.xyz - normalize(mvPos.xyz) * 0.9, 1.0);',
      '  gl_Position.z = gan.z / gan.w * gl_Position.w;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uRimCol;',
      'uniform float uAlpha;',
      'varying vec3 vNView;',
      'varying vec3 vVDir;',
      'void main() {',
      '  float ndv = clamp(abs(dot(normalize(vNView), normalize(vVDir))), 0.0, 1.0);',
      '  float rim = pow(1.0 - ndv, 1.85);',
      '  float a = clamp((0.16 + rim * 0.84) * uAlpha, 0.0, 0.65);',
      '  if (a < 0.02) discard;',
      '  gl_FragColor = vec4(uRimCol * (0.85 + rim * 0.6), a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    depthTest: true,
    depthFunc: THREE.GreaterDepth,
  });
  const xrayMesh = new THREE.SkinnedMesh(skin.geometry, xrayMat);
  xrayMesh.bind(skin.skeleton, skin.bindMatrix);
  xrayMesh.castShadow = false;
  xrayMesh.receiveShadow = false;
  xrayMesh.frustumCulled = false;
  xrayMesh.renderOrder = 44;
  xrayMesh.visible = false;
  skin.parent.add(xrayMesh);

  function setRimLight(colorHex = '#ffd97a', strength = 0.44) {
    if (colorHex) rimColorU.value.set(colorHex);
    rimStrengthU.value = Math.max(0, strength);
    xrayMesh.visible = rimStrengthU.value > 0.01;
  }
  const wornState = {};
  function wear(slot, on) {
    wornState[slot] = !!on;
    for (const o of pieces) if (o.name.startsWith(slot)) o.visible = on;
    if (slot === 'mu') skin.geometry.setDrawRange(0, on ? skin.userData.khongBuiToc : Infinity);
  }
  function applyGearLook(_equipped, giaiRank = 0, archetype = 'chien_giap') {
    // Tân Thủ (rank 0): sắc vải nâu/chàm mộc mạc; càng lên Hoàng -> Huyền -> Địa -> Thiên sắc giáp/đạo bào càng sáng & ánh kim
    const isDaoBao = archetype === 'dao_bao';
    const r = Math.min(4, Math.max(0, giaiRank | 0));
    const tintByRank = isDaoBao
      ? [
          [1.62, 1.54, 1.48], // Tân Thủ: vải thô nâu sòng
          [1.56, 1.58, 1.66], // Hoàng: vải gai đạo sĩ
          [1.42, 1.68, 1.88], // Huyền: huyền y lam ngọc
          [1.68, 1.54, 1.92], // Địa: thiên tằm tím kim
          [1.92, 1.86, 2.02], // Thiên: tiên vũ lưu ly
        ][r]
      : [
          [1.7, 1.55, 1.45],  // Tân Thủ: áo vải thô nẹp tre
          [1.82, 1.62, 1.38], // Hoàng: đồng thau Đông Sơn
          [1.58, 1.68, 1.82], // Huyền: hàn thiết ngân văn
          [1.84, 1.64, 1.86], // Địa: cổ đồng linh lân
          [2.04, 1.88, 1.56], // Thiên: long lân hoàng kim
        ][r];
    const emMul = 0.31 + r * 0.045;
    for (const m of mats) {
      m.color.setRGB(tintByRank[0], tintByRank[1], tintByRank[2]);
      m.emissive.setRGB(tintByRank[0] * emMul, tintByRank[1] * emMul, tintByRank[2] * emMul);
      if ('metalness' in m) m.metalness = isDaoBao ? 0.06 + r * 0.05 : 0.1 + r * 0.1;
      if ('roughness' in m) m.roughness = Math.max(0.28, 0.78 - r * 0.11);
    }
  }
  const slots = ['mu', 'giap_tay'].filter((s) => pieces.some((o) => o.name.startsWith(s)));
  for (const s of slots) wear(s, false);
  const bone = (n) => bones.find((b) => b.name === `mixamorig${n}` || b.name === `mixamorig:${n}` || b.name === n);
  const hips = bone('Hips');
  const hipY = hips.position.clone();
  root.updateMatrixWorld(true);
  // Khởi tạo 4 xương chống xoắn ống tay áo (Bone_020/018 bắp tay gần vai, Bone_030/028 cẳng tay gần cổ tay)
  const twistBind = {
    lArm: [bone('LeftArm'), bone('Bone_020'), bone('LeftArm')?.quaternion.clone()],
    rArm: [bone('RightArm'), bone('Bone_018'), bone('RightArm')?.quaternion.clone()],
    lFore: [bone('LeftHand'), bone('Bone_030'), bone('LeftHand')?.quaternion.clone()],
    rFore: [bone('RightHand'), bone('Bone_028'), bone('RightHand')?.quaternion.clone()],
  };
  const khopTay = taoKhopTay({ root, bone });
  const twRelQ = new THREE.Quaternion();
  function applyLimbTwistBones() {
    for (const [key, [refB, twB, refBindQ]] of Object.entries(twistBind)) {
      if (!refB || !twB || !refBindQ) continue;
      twRelQ.copy(refBindQ).invert().multiply(refB.quaternion);
      if (twRelQ.w < 0) {
        twRelQ.x = -twRelQ.x;
        twRelQ.y = -twRelQ.y;
        twRelQ.z = -twRelQ.z;
        twRelQ.w = -twRelQ.w;
      }
      const len = Math.hypot(twRelQ.y, twRelQ.w);
      const angY = len > 1e-6 ? 2 * Math.atan2(twRelQ.y / len, twRelQ.w / len) : 0;
      // Bắp tay gần vai xoay ngược -55% để vai áo đứng êm; cẳng tay gần cổ tay xoay thuận +55% theo bàn tay
      const k = key.endsWith('Arm') ? -0.55 : 0.55;
      twB.quaternion.setFromAxisAngle(Y, angY * k);
    }
  }
  const footTmp = new THREE.Vector3();
  const soleProbes = ['LeftFoot', 'LeftToeBase', 'RightFoot', 'RightToeBase']
    .map((n) => {
      const fb = bone(n);
      if (!fb) return null;
      const bindY = root.worldToLocal(fb.getWorldPosition(new THREE.Vector3())).y;
      return [fb, Math.max(0.012, bindY * 0.88)];
    })
    .filter(Boolean);

  const clips = {};
  const extraMocap = mocapClips ? mocapClips[isFemale ? 'nu' : 'nam'] || [] : [];
  for (const c of [...gltf.animations, ...extraMocap]) {
    const tracks = [];
    for (const t of c.tracks) {
      const [name, prop] = t.name.split('.');
      const i = bones.findIndex((b) => b.name === name || b.name.replace('mixamorig:', 'mixamorig') === name);
      if (i >= 0) tracks.push({ i, move: prop === 'position', at: t.createInterpolant() });
    }
    clips[c.name] = { tracks, duration: c.duration };
  }
  const make = () => {
    const p = new Pose(bones.length);
    bones.forEach((b, i) => p.q[i].copy(b.quaternion));
    p.p.copy(hipY);
    return p;
  };
  function sample(name, t, out) {
    for (const k of clips[name].tracks) {
      const v = k.at.evaluate(t);
      if (k.move) out.p.fromArray(v);
      else out.q[k.i].fromArray(v).normalize();
    }
    return out;
  }
  const loop = (name, t) => t % clips[name].duration;

  const bind = make();
  const [bSpine, bSpine1, bSpine2, bNeck, bHead, bLSh, bRSh] = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder'].map(bone);
  const lArmChain = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(bone);
  const lLegChain = ['LeftUpLeg', 'LeftLeg', 'LeftFoot'].map(bone);
  const rLegChain = ['RightUpLeg', 'RightLeg', 'RightFoot'].map(bone);
  const ik = isFemale ? bodyIk(root) : null;
  const openLeftFingers = isFemale
    ? bones.flatMap((b) => (/LeftHand(Index|Middle|Thumb)/.test(b.name) ? [[b, b.quaternion.clone()]] : []))
    : [];
  const openRightFingers = isFemale
    ? bones.flatMap((b) => (/RightHand(Index|Middle|Thumb)/.test(b.name) ? [[b, b.quaternion.clone()]] : []))
    : [];
  const fistPose = sample('Alert', 0, make());
  const fingers = bones.flatMap((b, i) => (/RightHand(Index|Middle|Thumb)/.test(b.name) ? [i] : []));
  const leftFingers = bones.flatMap((b, i) => (/LeftHand(Index|Middle|Thumb)/.test(b.name) ? [i] : []));
  for (const i of fingers) bones[i].quaternion.copy(fistPose.q[i]);
  root.updateMatrixWorld(true);
  const fist = bone('RightHand');
  const chest = bone('Spine2');
  const at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const knuckles = ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3'].map((n) => at(`RightHand${n}`));
  const tip = knuckles[0].clone().sub(knuckles[3]).normalize();
  const along = knuckles[3].clone().sub(at('RightHand'));
  along.addScaledVector(tip, -along.dot(tip)).normalize();
  const middle = knuckles.reduce((s, k) => s.add(k), new THREE.Vector3()).divideScalar(6);
  sword.position.copy(root.worldToLocal(middle.addScaledVector(tip, GRIP_SHIFT)));
  sword.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(along, tip), along, tip));
  root.add(sword);
  root.updateMatrixWorld(true);
  fist.attach(sword);
  const held = sword.quaternion.clone();

  const [v1, v2, v3] = [0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const runArm = [];
  const [rArmDir, rForeDir] = isFemale ? [RUN_ARM_NU, RUN_FOREARM_NU] : [RUN_ARM, RUN_FOREARM];
  for (const [from, to, dir] of [['RightArm', 'RightForeArm', rArmDir], ['RightForeArm', 'RightHand', rForeDir]]) {
    const b = bone(from);
    q.setFromUnitVectors(at(to).sub(at(from)).normalize(), dir).multiply(b.getWorldQuaternion(q1));
    b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q));
    b.updateMatrixWorld(true);
    runArm.push([bones.indexOf(b), b.quaternion.clone()]);
  }
  for (const n of ['RightShoulder', 'RightHand']) runArm.push([bones.indexOf(bone(n)), bone(n).quaternion.clone()]);
  bones.forEach((b, i) => b.quaternion.copy(bind.q[i]));

  const rForeArm = bone('RightForeArm');
  const rMid1 = bone('RightHandMiddle1');
  const lForeArm = bone('LeftForeArm');
  const lHandBone = bone('LeftHand');
  const lMid1 = bone('LeftHandMiddle1');
  const [wA, wB, wC, wF, wH] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const wFix = new THREE.Quaternion();

  function clampWristWorld(foreB, handB, midB, maxRad = 0.73) {
    if (!foreB || !handB || !midB) return;
    foreB.updateMatrixWorld(true);
    handB.updateMatrixWorld(true);
    midB.updateMatrixWorld(true);
    wF.copy(handB.getWorldPosition(wB)).sub(foreB.getWorldPosition(wA)).normalize();
    wH.copy(midB.getWorldPosition(wC)).sub(wB).normalize();
    const ang = wH.angleTo(wF);
    if (ang <= maxRad) return;
    wFix.setFromUnitVectors(wH, wF);
    q1.identity().slerp(wFix, 1 - maxRad / ang);
    handB.getWorldQuaternion(q).premultiply(q1);
    handB.quaternion.copy(handB.parent.getWorldQuaternion(q2).invert().multiply(q));
    handB.updateMatrixWorld(true);
  }

  function aimSword(dir) {
    sword.quaternion.copy(held);
    // Trước hết nắn cổ tay phải về dưới ngưỡng 36° so với cẳng tay để triệt tiêu góc gập quá đà có sẵn trong clip mocap
    clampWristWorld(rForeArm, fist, rMid1, 0.62);
    root.updateMatrixWorld(true);
    v1.set(0, 0, 1).applyQuaternion(sword.getWorldQuaternion(q));
    v2.copy(dir).applyQuaternion(root.getWorldQuaternion(q1));
    const angle = v1.angleTo(v2);
    if (angle < 0.01) return;
    v3.crossVectors(v1, v2).normalize();
    const turn = (o, by) => {
      o.getWorldQuaternion(q).premultiply(q1.setFromAxisAngle(v3, by));
      o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(q));
      o.updateMatrixWorld(true);
    };
    // Chia góc hướng kiếm: cẳng tay gánh 42%, cổ tay 28%, độ nghiêng chuôi trong lòng bàn tay gánh phần dư (tâm nắm tay vẫn 0.87–1.1cm trên cán!)
    const foreBend = Math.min(angle * 0.42, 0.48);
    turn(rForeArm, foreBend);
    const rem1 = Math.max(0, angle - foreBend);
    const bend = Math.min(rem1 * 0.48, 0.36);
    turn(fist, bend);
    clampWristWorld(rForeArm, fist, rMid1, 0.73);
    // Đọc lại hướng kiếm thực sau khi khóa cổ tay ≤ 41.8°, bù phần còn lại bằng độ nghiêng chuôi trong lòng bàn tay
    v1.set(0, 0, 1).applyQuaternion(sword.getWorldQuaternion(q));
    const remAngle = v1.angleTo(v2);
    if (remAngle > 0.005) {
      v3.crossVectors(v1, v2).normalize();
      turn(sword, Math.min(remAngle, 0.92));
    }
  }
  const solids = SOLIDS.map(([a, b, r]) => ({
    a: bone(a),
    b: bone(b),
    r: isFemale && a === 'Hips' ? 0.235 : r,
    p: new THREE.Vector3(),
    q: new THREE.Vector3(),
  }));
  const seg = new THREE.Line3();
  const [g0, g1, c1, c2, push] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const wrist = new THREE.Quaternion();
  const foreSaved = new THREE.Quaternion();
  function aimClear(dir) {
    const span = isGreatSword ? BLADE_GREAT : BLADE;
    wrist.copy(fist.quaternion);
    foreSaved.copy(rForeArm.quaternion);
    aimSword(dir);
    for (const s of solids) {
      root.worldToLocal(s.a.getWorldPosition(s.p));
      root.worldToLocal(s.b.getWorldPosition(s.q));
    }
    for (let n = 0; n < 10; n++) {
      root.worldToLocal(sword.localToWorld(g0.set(0, 0, span[0])));
      root.worldToLocal(sword.localToWorld(g1.set(0, 0, span[1])));
      seg.set(g0, g1);
      let deep = 0;
      let reach = 1;
      let isFloorPush = false;
      for (const s of solids) {
        const sr = s.r + (isGreatSword ? 0.028 : 0);
        for (let i = 0; i <= 8; i++) {
          seg.at(i / 8, c1);
          const t = clamp01(v1.subVectors(c1, s.p).dot(v2.subVectors(s.q, s.p)) / v2.lengthSq());
          c2.copy(s.p).addScaledVector(v2, t);
          const d = sr - c1.distanceTo(c2);
          if (d <= deep) continue;
          deep = d;
          reach = span[0] + (i / 8) * (span[1] - span[0]);
          push.subVectors(c1, c2).normalize();
          isFloorPush = false;
        }
      }
      // Chặn tuyệt đối mũi kiếm xuyên mặt sàn (y >= 0.11m local -> >= 11.6cm world trên cả Nam & Nữ)
      if (g1.y < 0.11) {
        const floorDeep = 0.11 - g1.y;
        if (floorDeep > deep) {
          deep = floorDeep;
          reach = span[1];
          push.set(0, 1, 0);
          isFloorPush = true;
        }
      }
      if (deep < 0.004) return;
      if (!isFloorPush) push.x -= 0.9;
      push.addScaledVector(dir, -push.dot(dir)).normalize();
      dir.addScaledVector(push, (deep + 0.014) / Math.max(0.3, reach)).normalize();
      rForeArm.quaternion.copy(foreSaved);
      fist.quaternion.copy(wrist);
      aimSword(dir);
    }
  }
  const holdCalm = isFemale ? HOLD_CALM_NU : HOLD_CALM;
  const holdGuard = isFemale ? HOLD_GUARD_NU : HOLD_GUARD;
  const holdRun = isFemale ? HOLD_RUN_NU : HOLD_RUN;
  const runTarget = new THREE.Vector3();
  const point = holdCalm.clone();
  const want = new THREE.Vector3();
  function pointSword(dt, m, w) {
    // Lúc chạy tới, mũi kiếm đung đưa dứt khoát theo nhịp sải chân; lúc lùi chiến thuật thì gườm mũi kiếm về phía trước (holdGuard)
    const curCalm = isGreatSword ? HOLD_CALM_GREAT : holdCalm;
    const curGuard = isGreatSword ? HOLD_GUARD_GREAT : holdGuard;
    const curRun = isGreatSword ? HOLD_RUN_GREAT : holdRun;
    const forwardRunK = smooth(clamp01(st.run * (1 - st.back)));
    const stride = forwardRunK > 0.02 ? Math.sin((st.phase / clips.Running.duration) * Math.PI * 2) * forwardRunK * (1 - w) : 0;
    runTarget.copy(curRun);
    runTarget.y += stride * (isGreatSword ? 0.065 : 0.095);
    runTarget.x += stride * 0.05;
    runTarget.normalize();
    const calmBlend = st.calm * (1 - st.back);
    swingTo(swingTo(want.copy(curGuard), curCalm, calmBlend), runTarget, forwardRunK);
    swingTo(point, want, 1 - Math.exp(-dt * (isGreatSword ? 13 : 16)));
    v1.copy(point);
    if (m && w > 0) {
      root.updateMatrixWorld(true);
      root.worldToLocal(sword.getWorldPosition(v2)).sub(root.worldToLocal(chest.getWorldPosition(v3)));
      v2.y *= m.rise;
      v1.lerp(v2.normalize(), w).normalize();
      if (w > 0.9) point.copy(v1);
    }
    aimClear(want.copy(v1));
  }

  const legs = bones.flatMap((b, i) => {
    let o = b;
    while (o.isBone && !/(Left|Right)UpLeg$/.test(o.name)) o = o.parent;
    return o.isBone ? [i] : [];
  });
  const iHips = bones.indexOf(hips);
  const iSpine = bones.indexOf(bone('Spine'));
  const iSpine1 = bones.indexOf(bone('Spine1'));
  const iNeck = bones.indexOf(bone('Neck'));
  const iHead = bones.indexOf(bone('Head'));
  function keepRunning(k, spin) {
    if (k < 0.01) return;
    for (const i of legs) cut.q[i].slerp(base.q[i], k);
    cut.p.lerp(base.p, k);
    if (spin) return;
    q.copy(cut.q[iHips]);
    cut.q[iHips].slerp(base.q[iHips], k * 0.5);
    cut.q[iSpine].premultiply(q).premultiply(q.copy(cut.q[iHips]).invert());
  }

  const base = make();
  const alt = make();
  const cut = make();
  const ahead = make();
  const snap = make();
  const cur = make();
  const pin = make();
  const subPose = make();
  const st = { move: null, next: null, t: 0, windup: 0, until: 0, w: 0, phase: 0, idle: 0, run: 0, back: 0, dash: 0, calm: 1, dead: 0 };
  const subSt = { clip: null, from: 0, to: 0.6, dur: 0, t: 0, upperOnly: false, step: 0.14 };

  const mocap = {
    clips,
    hipY,
    fistPose,
    rightFingers: fingers,
    leftFingers,
    makePose: make,
    sample(name, t, out) {
      const c = clips[name];
      if (!c) return out;
      return sample(name, Math.max(0, Math.min(c.duration - 1e-4, t)), out);
    },
    loop(name, t) {
      const c = clips[name];
      return c && c.duration > 0 ? ((t % c.duration) + c.duration) % c.duration : 0;
    },
    samplePinned(name, t, pinT, stepScale, out) {
      const c = clips[name];
      if (!c) return out;
      const dur = c.duration;
      sample(name, Math.max(0, Math.min(dur - 1e-4, pinT)), pin);
      sample(name, Math.max(0, Math.min(dur - 1e-4, t)), out);
      out.p.x = hipY.x + (out.p.x - pin.p.x) * stepScale;
      out.p.z = hipY.z + (out.p.z - pin.p.z) * stepScale;
      return out;
    },
    keepLegs(poseOut, basePose, runK, fullSpin = false) {
      if (runK < 0.01) return;
      for (const i of legs) poseOut.q[i].slerp(basePose.q[i], runK);
      poseOut.p.lerp(basePose.p, runK);
      if (fullSpin) return;
      q.copy(poseOut.q[iHips]);
      poseOut.q[iHips].slerp(basePose.q[iHips], runK * 0.5);
      poseOut.q[iSpine].premultiply(q).premultiply(q.copy(poseOut.q[iHips]).invert());
    },
    clampWrist: clampWristWorld,
  };

  // Mỗi vũ khí khi dựng có bóp thử ngón tay để đo nắm tay. Trả xương về dáng cũ sau mỗi món, nếu không ngón bị bóp chồng lên nhau và món sau (ngọc) lưu bàn tay méo làm dáng mở
  const arms = Object.fromEntries(
    ARMS.filter((a) => (chi ? chi.includes(a.id) : !a.rieng)).map((a) => {
      const saved = bones.map((b) => [b.position.clone(), b.quaternion.clone()]);
      const made = a.make({ root, bones, bone, isFemale, mocap });
      bones.forEach((b, i) => {
        b.position.copy(saved[i][0]);
        b.quaternion.copy(saved[i][1]);
      });
      root.updateMatrixWorld(true);
      return [a.id, made];
    }),
  );
  const [fHip, fGoalL, fPole, fV1] = [0, 0, 0, 0].map(() => new THREE.Vector3());

  // Tinh chỉnh dáng Nữ cộng thêm (additive) trên nền mocap sống động: KHÔNG khóa cứng cột sống hay tay khi chạy, giữ nguyên nhịp thở và tư thái chiến đấu
  function applyFemaleGrace(m) {
    root.updateMatrixWorld(true);
    const rK = smooth(clamp01(st.run));
    const wCut = arm ? 0 : st.w;
    const wCast =
      arm && shot.move
        ? 1 - smooth(clamp01((shot.t - Math.max((shot.release || 0) + 0.2, shot.until || 0)) / BACK))
        : 0;
    const wIdleOverride = arm?.idleMocapWeight?.() || 0;
    const wAction = Math.max(wCut, wCast, wIdleOverride);
    const wUp = 1 - wAction;
    const wFree = (1 - rK) * wUp;
    const wRun = rK * wUp;

    // 1. ĐỨNG IDLE & ĐỨNG THỦ: Giữ nguyên nhịp thở & thế thủ sống động của clip Alert, cộng thêm góc thẳng ngực - mở vai - ngẩng đầu và chân tấn thon gọn
    if (wFree > 0.01) {
      ik.here(hips, fHip);
      fHip.y += 0.022 * wFree;
      hips.position.copy(hips.parent.worldToLocal(root.localToWorld(fHip)));
      hips.updateMatrixWorld(true);

      // Xoay nhẹ thân sang thế thủ nghiêng ~16 độ có thần thái nhà võ, mặt vẫn nhìn thẳng mục tiêu
      const stanceYaw = -0.26 * wFree;
      ik.turn(hips, q.setFromAxisAngle(Y, stanceYaw));
      ik.turn(hips, q.setFromAxisAngle(X, 0.05 * wFree));
      ik.turn(lLegChain[0], q.setFromAxisAngle(X, -0.05 * wFree));
      ik.turn(rLegChain[0], q.setFromAxisAngle(X, -0.05 * wFree));

      // Cộng thêm góc mở lồng ngực & kéo hai bả vai ra sau (vẫn giữ nguyên chuyển động thở của xương sống mocap)
      ik.turn(bSpine, q.setFromAxisAngle(X, -0.055 * wFree));
      ik.turn(bSpine1, q.setFromAxisAngle(X, -0.08 * wFree));
      ik.turn(bSpine2, q.setFromAxisAngle(X, -0.075 * wFree));
      ik.turn(bNeck, q.setFromAxisAngle(Y, -stanceYaw * 0.45));
      ik.turn(bHead, q.setFromAxisAngle(Y, -stanceYaw * 0.55));
      ik.turn(bHead, q.setFromAxisAngle(X, 0.04 * wFree));

      ik.turn(bLSh, q.setFromAxisAngle(Y, -0.15 * wFree));
      ik.turn(bRSh, q.setFromAxisAngle(Y, 0.15 * wFree));
      ik.turn(bLSh, q.setFromAxisAngle(Z, -0.06 * wFree));
      ik.turn(bRSh, q.setFromAxisAngle(Z, 0.06 * wFree));

      // Thu gọn bề ngang hai đùi thế tấn cho thanh mảnh mà vẫn giữ độ chùng gối linh hoạt sẵn sàng lao vào chiến đấu
      const standAdduct = 0.068 * wFree;
      ik.turn(lLegChain[0], q.setFromAxisAngle(Z, -standAdduct));
      ik.turn(rLegChain[0], q.setFromAxisAngle(Z, standAdduct));
      ik.turn(lLegChain[2], q.setFromAxisAngle(Z, standAdduct * 0.82));
      ik.turn(rLegChain[2], q.setFromAxisAngle(Z, -standAdduct * 0.82));

      // Tay phụ ở thế hộ thủ linh hoạt (không buông thõng đơ, không khuỳnh thô)
      if (!arm) {
        ik.turn(lArmChain[0], q.setFromAxisAngle(Z, -0.1 * wFree));
        ik.turn(lArmChain[1], q.setFromAxisAngle(X, -0.14 * wFree));
        for (const [fb, openQ] of openLeftFingers) fb.quaternion.slerp(openQ, 0.72 * wFree);
      } else if (weaponId === 'tt_cg') {
        ik.turn( bone('RightArm'), q.setFromAxisAngle(Z, 0.1 * wFree));
        for (const [fb, openQ] of openRightFingers) fb.quaternion.slerp(openQ, 0.68 * wFree);
      }
    }

    // 2. CHẠY TỰ NHIÊN LINH HOẠT: Giữ 100% cử động xoay ngực, đánh tay, nhún bước sống động của clip Running; chỉ mở ngực/vai và thu gọn khuỷu/chân vừa vặn
    if (wRun > 0.01) {
      ik.turn(bSpine1, q.setFromAxisAngle(X, -0.055 * wRun));
      ik.turn(bSpine2, q.setFromAxisAngle(X, -0.055 * wRun));
      ik.turn(bHead, q.setFromAxisAngle(X, -0.03 * wRun));

      ik.turn(bLSh, q.setFromAxisAngle(Y, -0.09 * wRun));
      ik.turn(bRSh, q.setFromAxisAngle(Y, 0.09 * wRun));
      ik.turn(bLSh, q.setFromAxisAngle(Z, -0.055 * wRun));
      ik.turn(bRSh, q.setFromAxisAngle(Z, 0.055 * wRun));

      // Chỉ thu nhẹ độ khuỳnh đùi (0.048 rad) để chạy thẳng gọn gàng, tuyệt đối không bắt chéo chân kiểu catwalk
      const runAdduct = 0.048 * wRun;
      ik.turn(lLegChain[0], q.setFromAxisAngle(Z, -runAdduct));
      ik.turn(rLegChain[0], q.setFromAxisAngle(Z, runAdduct));
      ik.turn(lLegChain[2], q.setFromAxisAngle(Z, runAdduct * 0.8));
      ik.turn(rLegChain[2], q.setFromAxisAngle(Z, -runAdduct * 0.8));

      // Tay tự do vẫn đánh nhịp chạy khỏe khoắn theo mocap, chỉ khép nhẹ khuỷu vào gần thân 12% cho gọn dáng nữ
      if (!arm) {
        ik.turn(lArmChain[0], q.setFromAxisAngle(Z, -0.08 * wRun));
        for (const [fb, openQ] of openLeftFingers) fb.quaternion.slerp(openQ, 0.42 * wRun);
      } else if (weaponId === 'tt_cg') {
        ik.turn(bone('RightArm'), q.setFromAxisAngle(Z, 0.08 * wRun));
        for (const [fb, openQ] of openRightFingers) fb.quaternion.slerp(openQ, 0.42 * wRun);
      }
    }

    // 3. CHÉM KIẾM 3 NHỊP (giữ nguyên động tác kiếm vũ có lực ông đã duyệt)
    if (!arm && wCut > 0.01) {
      const shDrop = 0.065 * wCut;
      ik.turn(bLSh, q.setFromAxisAngle(Z, -shDrop));
      ik.turn(bRSh, q.setFromAxisAngle(Z, shDrop));
      const pTilt = 0.07 * wCut;
      ik.turn(hips, q.setFromAxisAngle(X, pTilt));
      ik.turn(lLegChain[0], q.setFromAxisAngle(X, -pTilt));
      ik.turn(rLegChain[0], q.setFromAxisAngle(X, -pTilt));
      ik.turn(bSpine, q.setFromAxisAngle(X, -0.055 * wCut));
      ik.turn(bSpine1, q.setFromAxisAngle(X, -0.05 * wCut));
      if (m) {
        const prog = smooth(clamp01((st.t - st.windup * 0.35) / Math.max(0.08, m.strike)));
        const dirSign = m === MOVES.cheo_trai ? 1 : m === MOVES.cheo_phai ? -1 : 0;
        if (dirSign !== 0) {
          const whipYaw = dirSign * (0.1 - 0.24 * prog) * wCut;
          const sideCurve = -dirSign * 0.075 * prog * wCut;
          ik.turn(bSpine, q.setFromAxisAngle(Y, whipYaw * 0.55));
          ik.turn(bSpine1, q.setFromAxisAngle(Y, whipYaw * 0.45));
          ik.turn(bSpine, q.setFromAxisAngle(Z, sideCurve * 0.6));
          ik.turn(bSpine1, q.setFromAxisAngle(Z, sideCurve * 0.4));
          ik.turn(bHead, q.setFromAxisAngle(Y, -whipYaw * 0.45));
        } else {
          ik.turn(bSpine1, q.setFromAxisAngle(X, -0.055 * wCut));
          ik.turn(bSpine1, q.setFromAxisAngle(Z, 0.055 * Math.sin(prog * Math.PI) * wCut));
        }
        const cutAdduct = 0.085 * wCut * (1 - rK);
        ik.turn(lLegChain[0], q.setFromAxisAngle(Z, -cutAdduct));
        ik.turn(rLegChain[0], q.setFromAxisAngle(Z, cutAdduct));
        ik.turn(lLegChain[2], q.setFromAxisAngle(Z, cutAdduct * 0.75));
        ik.turn(rLegChain[2], q.setFromAxisAngle(Z, -cutAdduct * 0.75));

        const progArm = smooth(clamp01((st.t - st.windup * 0.25) / Math.max(0.08, m.strike)));
        if (m === MOVES.cheo_trai) {
          fGoalL.set(0.11, 1.24, 0.23).lerp(fV1.set(0.43, 1.38, -0.17), progArm);
          fPole.set(0.35, -0.45, -0.82).normalize();
        } else if (m === MOVES.cheo_phai) {
          fGoalL.set(0.26, 1.13, 0.16).lerp(fV1.set(0.38, 1.44, -0.1), progArm);
          fPole.set(0.4, -0.35, -0.84).normalize();
        } else {
          const wing = Math.sin(clamp01(st.t / Math.max(0.2, st.windup + m.strike + HOLD)) * Math.PI);
          fGoalL.set(0.18 + 0.28 * wing, 1.24 + 0.15 * wing, 0.18 - 0.28 * wing);
          fPole.set(0.32, -0.42, -0.85).normalize();
        }
        ik.reach(lArmChain, fGoalL, fPole, 0.88 * wCut);
        ik.turn(lArmChain[2], q.setFromAxisAngle(X, -0.16 * wCut));
      }
      for (const [fb, openQ] of openLeftFingers) fb.quaternion.slerp(openQ, 0.85 * wCut);
    }
  }
  for (const a of Object.values(arms)) a.show(false);
  let arm = null;
  let weaponId = 'tt_dk';
  let lookId = null;
  let isGreatSword = false;
  const shot = { move: null, t: 0, release: 0, until: 0 };

  function cutPose(m, t, out) {
    sample(m.clip, m.pin, pin);
    sample(m.clip, t, out);
    out.p.x = hipY.x + (out.p.x - pin.p.x) * m.step;
    out.p.z = hipY.z + (out.p.z - pin.p.z) * m.step;
    return out;
  }

  return {
    skin,
    sword,
    steel,
    bones,
    st,
    flashMats: mats,
    wornState,
    wear,
    applyGearLook,
    setRimLight,
    slots,
    weapons: [...new Set(['tt_dk', ...Object.keys(arms)])],
    get weaponId() {
      return weaponId;
    },
    get lookId() {
      return lookId;
    },
    // id: kiểu đánh (vũ khí mượn nhịp); look: hình thật của món đang cầm (cùng kiểu đánh, khác hình)
    setWeapon(id, look = null) {
      weaponId = id || 'tt_dk';
      lookId = look;
      arm?.show(false);
      arm = arms[look] || arms[weaponId] || null;
      arm?.show(true);
      khopTay.quen();
      isGreatSword = !arm && !!greatMesh && (look === 'ds_kd' || weaponId === 'ds_kd');
      sword.visible = !arm;
      shortGroup.visible = !isGreatSword;
      if (greatMesh) greatMesh.visible = isGreatSword;
      st.move = shot.move = null;
    },
    khopTay,
    get glow() {
      return arm?.glow || null;
    },
    muzzle(out) {
      root.updateMatrixWorld(true);
      if (arm) return arm.muzzle(out);
      return sword.getWorldPosition(out);
    },
    // Đoạn gốc lưỡi → mũi lưỡi trong tọa độ thế giới để uốn dải Vệt kiếm khí 3D Ngũ Hành
    // ben: 0 tay phải, 1 tay trái (chỉ song đao có hai lưỡi)
    bladeSegment(outBase, outTip, ben = 0) {
      root.updateMatrixWorld(true);
      if (arm) {
        if (arm.bladeSegment) return arm.bladeSegment(outBase, outTip, ben);
        return false;
      }
      const span = isGreatSword ? BLADE_GREAT : BLADE;
      sword.localToWorld(outBase.set(0, 0, span[0] + 0.08));
      sword.localToWorld(outTip.set(0, 0, span[1] + 0.06));
      return true;
    },
    // Góc chếch lên (radian) của mũi vũ khí đâm ở nhịp name; vũ khí không đâm thì null
    thrust(name) {
      return arm?.thrust ? arm.thrust(name) : null;
    },
    // Nhịp đánh có bước chân thật: quãng vừa bước, tính theo hướng nhân vật
    layBuoc(out) {
      return arm?.layBuoc ? arm.layBuoc(out) : false;
    },
    play(name, windup, until, next, release) {
      if (arm) return Object.assign(shot, { move: name, t: 0, windup: windup || 0, next: next || null, release, until });
      const moveSet = isGreatSword ? MOVES_GREAT : MOVES;
      Object.assign(st, { move: moveSet[name] || MOVES[name], next: moveSet[next] || MOVES[next] || null, t: 0, windup: Math.max(READY, windup), until });
      snap.copy(cur);
    },
    // Trang duyệt: đặt đúng dáng ở giây t của một clip gốc (không cầm vũ khí). khoa: giữ hông tại chỗ cho dễ soi
    xemClip(name, t, khoa = false) {
      if (!clips[name]) return Object.fromEntries(Object.entries(clips).map(([k, c]) => [k, c.duration]));
      sample(name, t, cur);
      bones.forEach((b, i) => b.quaternion.copy(cur.q[i]));
      hips.position.copy(cur.p);
      if (khoa) hips.position.setX(hipY.x).setZ(hipY.z);
      return null;
    },
    playSub(clipName, { from = 0, to = 0.6, dur = 0.44, upperOnly = false, step = 0.14 } = {}) {
      if (!clips[clipName]) return;
      Object.assign(subSt, { clip: clipName, from, to, dur, t: 0, upperOnly, step });
    },
    stop() {
      Object.assign(st, { move: null, w: 0, dead: 0 });
      shot.move = null;
      subSt.clip = null;
    },
    update(dt, { speed = 0, run = 0, backpedal = false, dashing = 0, calm = false, dead = false, glow = '#d9a441', groundN = null } = {}) {
      st.idle += dt;
      st.run += (run - st.run) * (1 - Math.exp(-dt * 15));
      st.back += ((backpedal ? 1 : 0) - st.back) * (1 - Math.exp(-dt * 16));
      st.dash += ((dashing ? 1 : 0) - st.dash) * (1 - Math.exp(-dt * 22));
      st.phase += (dt * speed * (backpedal ? 1.15 : 1.0)) / RUN_SPEED;
      st.calm += ((calm ? 1 : 0) - st.calm) * (1 - Math.exp(-dt * 5));
      sample('Alert', loop('Alert', st.idle), base);
      if (st.calm > 0.01) {
        sample('Idle', loop('Idle', CALM.mid + CALM.half * Math.sin((st.idle / CALM.period) * Math.PI * 2)), alt);
        // Cả Nam và Nữ đều giữ ~75% nền thế thủ chiến binh Alert khi đứng yên (chỉ pha nhẹ nhịp thở sâu từ Idle)
        base.mix(alt, st.calm * (isFemale ? 0.26 : 0.22));
      }
      if (!isFemale) {
        // Nam đứng thủ vững chãi, hạ nhẹ trọng tâm chiến binh và hơi xoay vai thế võ
        const standW = (1 - smooth(clamp01(st.run))) * (1 - st.w);
        base.p.y -= 0.025 * standW;
        base.q[iHips].multiply(q.setFromAxisAngle(Y, -0.18 * standW));
        base.q[iNeck].multiply(q.setFromAxisAngle(Y, 0.08 * standW));
        base.q[iHead].multiply(q.setFromAxisAngle(Y, 0.1 * standW));
      }
      base.p.x = hipY.x;
      base.p.z = hipY.z;
      if (st.run > 0.01) {
        const dur = clips.Running.duration;
        const isBack = st.back > 0.35;
        const clipT = isBack ? dur - (loop('Running', st.phase * 1.25) || 0.001) : loop('Running', st.phase);
        sample('Running', Math.max(0, Math.min(dur - 0.001, clipT)), alt);
        alt.p.x = hipY.x;
        alt.p.z = hipY.z;
        const fwdFactor = 1 - st.back;
        if (isBack) {
          // Lùi chiến thuật (combat backstep): pha 36% tấn chân thấp của Alert để triệt tiêu độ đá gót cao kiểu chạy tới,
          // đồng thời khử hoàn toàn góc đổ lưng về trước có sẵn trong clip Running để thân trên trụ vững hướng vũ khí ra trước!
          for (const li of legs) alt.q[li].slerp(base.q[li], 0.36 * st.back);
          alt.p.y = base.p.y - 0.055 * st.back + Math.abs(Math.sin((st.phase * 1.25 / dur) * Math.PI * 2)) * 0.028;
          if (!arm) {
            for (const [i] of runArm) alt.q[i].slerp(base.q[i], 0.9);
          }
          // Khử độ chúi sẵn của clip Running (-0.28 rad) giúp lưng thẳng gồng thế phòng thủ khi rút lùi
          const unlean = -0.28 * st.back;
          alt.q[iHips].multiply(q.setFromAxisAngle(X, unlean * 0.45));
          alt.q[iSpine].multiply(q.setFromAxisAngle(X, unlean * 0.55));
          if (iSpine1 >= 0) alt.q[iSpine1].multiply(q.setFromAxisAngle(X, unlean * 0.35));
          if (iNeck >= 0) alt.q[iNeck].multiply(q.setFromAxisAngle(X, -unlean * 0.45));
          alt.q[iHead].multiply(q.setFromAxisAngle(X, -unlean * 0.55));
        } else {
          if (!arm) {
            for (const [i, aq] of runArm) alt.q[i].copy(aq);
          }
          const rawLean = isFemale ? LEAN_NU : LEAN;
          const lean = rawLean + 0.24 * st.dash;
          alt.p.y -= (0.048 + 0.075 * st.dash);
          alt.q[iHips].multiply(q.setFromAxisAngle(X, lean * 0.36));
          alt.q[iSpine].multiply(q.setFromAxisAngle(X, lean * (isFemale ? 0.42 : 0.52)));
          if (iSpine1 >= 0) alt.q[iSpine1].multiply(q.setFromAxisAngle(X, lean * 0.28));
          if (iNeck >= 0) alt.q[iNeck].multiply(q.setFromAxisAngle(X, -lean * 0.38));
          alt.q[iHead].multiply(q.setFromAxisAngle(X, -lean * (isFemale ? 0.52 : 0.58)));
        }
        base.mix(alt, smooth(clamp01(st.run)));
      }
      cur.copy(base);
      if (dead) {
        st.move = null;
        st.dead += dt * 2.2;
        cur.mix(sample('Dead', Math.min(st.dead, clips.Dead.duration), alt), smooth(clamp01(st.dead / 0.2)));
      }
      const m = st.move;
      st.w = 0;
      if (m) {
        const t = (st.t += dt);
        const hit = st.windup + m.strike;
        const rest = Math.max(hit + HOLD, st.until);
        let c;
        if (t < st.windup) c = m.ready + (m.from - m.ready) * (t / st.windup);
        else if (t < hit) c = m.from + (m.to - m.from) * (1 - (1 - (t - st.windup) / m.strike) ** (isFemale ? 2.25 : 1.7));
        else c = m.to + (m.end - m.to) * smooth(clamp01((t - hit) / (rest - hit)));
        cutPose(m, c, cut);
        if (st.next && t > hit + HOLD) cut.mix(cutPose(st.next, st.next.ready, ahead), 0.7 * smooth(clamp01((t - hit - HOLD) / (rest - hit - HOLD))));
        keepRunning(smooth(clamp01(st.run)), m.turn);
        if (t < st.windup) {
          const k = smooth(t / st.windup);
          cur.copy(snap);
          cur.mix(cut, k);
          st.w = k;
        } else {
          st.w = 1 - smooth(clamp01((t - rest) / BACK));
          cur.mix(cut, st.w);
          if (t > rest + BACK) st.move = null;
        }
      }
      if (!arm) {
        for (const i of fingers) cur.q[i].copy(fistPose.q[i]);
        if (!isFemale) for (const i of leftFingers) cur.q[i].slerp(fistPose.q[i], 0.72);
      } else if (!dead && arm.applyBodyMocap) {
        shot.t += dt;
        if (shot.t > shot.until + BACK) shot.move = null;
        arm.applyBodyMocap(cur, base, {
          ...shot,
          run: smooth(clamp01(st.run)),
          backpedal: st.back > 0.5,
          dashing: st.dash,
          calm: st.calm,
          idleT: st.idle,
          dt,
        });
      }
      if (subSt.clip && !dead) {
        subSt.t += dt;
        if (subSt.t >= subSt.dur) {
          subSt.clip = null;
        } else {
          const u = clamp01(subSt.t / Math.max(0.1, subSt.dur * 0.82));
          const clipT = subSt.from + (subSt.to - subSt.from) * smooth(u);
          mocap.samplePinned(subSt.clip, clipT, subSt.from, subSt.step, subPose);
          const legKeep = Math.max(smooth(clamp01(st.run)), subSt.upperOnly ? 0.82 : 0);
          mocap.keepLegs(subPose, base, legKeep, false);
          const wIn = smooth(clamp01(subSt.t / 0.065));
          const wOut = 1 - smooth(clamp01((subSt.t - subSt.dur * 0.7) / Math.max(0.08, subSt.dur * 0.3)));
          cur.mix(subPose, wIn * wOut * 0.92);
          if (!arm) {
            for (const i of fingers) cur.q[i].copy(fistPose.q[i]);
          }
        }
      }
      bones.forEach((b, i) => b.quaternion.copy(cur.q[i]));
      hips.position.copy(cur.p);
      if (isFemale && !dead) applyFemaleGrace(m);
      if (!dead && soleProbes.length) {
        root.updateMatrixWorld(true);
        let minSoleSink = 0;
        for (const [fb, soleY] of soleProbes) {
          const dy = root.worldToLocal(fb.getWorldPosition(footTmp)).y - soleY;
          if (dy < minSoleSink) minSoleSink = dy;
        }
        if (minSoleSink < -0.001 && hips.parent) {
          root.worldToLocal(hips.getWorldPosition(footTmp));
          footTmp.y -= minSoleSink;
          hips.position.copy(hips.parent.worldToLocal(root.localToWorld(footTmp)));
        }
      }
      if (arm) {
        if (!arm.applyBodyMocap) {
          shot.t += dt;
          if (dead || shot.t > shot.until + BACK) shot.move = null;
        } else if (dead) {
          shot.move = null;
        }
        arm.update(dt, { ...shot, run: smooth(clamp01(st.run)), backpedal: st.back > 0.5, dashing: st.dash, calm: st.calm, idleT: st.idle, phase: st.phase, dead, glow, groundN });
        if (dead) khopTay.quen();
        else {
          khopTay.sua(dt);
          applyLimbTwistBones();
        }
        return;
      }
      if (dead) sword.quaternion.copy(held);
      else {
        pointSword(dt, m, st.w);
        // Giữ cổ tay trái tự nhiên ≤ 42° ở mọi động tác vung tay / chạy / chém
        clampWristWorld(lForeArm, lHandBone, lMid1, 0.73);
        applyLimbTwistBones();
      }
      if (shortBronzeMat) {
        shortBronzeMat.emissive.set(glow).multiplyScalar(0.22 + st.w * 0.72);
        shortBronzeMat.emissive.r += 0.24;
        shortBronzeMat.emissive.g += 0.21;
        shortBronzeMat.emissive.b += 0.17;
      } else {
        steel.emissive.set(glow).multiplyScalar(0.12 + st.w * 0.95);
      }
      if (bronzeMat) {
        bronzeMat.emissive.set(glow).multiplyScalar(0.22 + st.w * 0.72);
        bronzeMat.emissive.r += 0.24;
        bronzeMat.emissive.g += 0.21;
        bronzeMat.emissive.b += 0.17;
      }
    },
  };
}

// gltf: thân riêng (đã gắn cùng bộ xương); chi: chỉ dựng những món vũ khí này. Dùng cho nhân vật trưng bày ở màn chọn tướng.
export function makeHero(initialGender = 'nam', { gltf = null, chi = null } = {}) {
  const root = new THREE.Group();
  let gender = initialGender === 'nu' ? 'nu' : 'nam';
  const pickGltf = (g) => gltf || customGltf || gltfs[g] || gltfs.nam;
  let rig = buildRig(root, pickGltf(gender), SCALE_BY_GENDER[gender], gender === 'nu', chi);

  return {
    root,
    get gender() {
      return gender;
    },
    setGender(next) {
      const g = next === 'nu' ? 'nu' : 'nam';
      if (g === gender && rig) return;
      const prevWeapon = rig.weaponId;
      const prevLook = rig.lookId;
      const prevWorn = { ...rig.wornState };
      const prevRimCol = rig.rimColorHex;
      const prevRimStr = rig.rimStrengthVal;
      gender = g;
      rig = buildRig(root, pickGltf(gender), SCALE_BY_GENDER[gender], gender === 'nu', chi);
      rig.setWeapon(prevWeapon, prevLook);
      for (const s of rig.slots) rig.wear(s, !!prevWorn[s]);
      if (prevRimStr > 0) {
        rig.rimColorHex = prevRimCol;
        rig.rimStrengthVal = prevRimStr;
        rig.setRimLight?.(prevRimCol, prevRimStr);
      }
    },
    get skin() {
      return rig.skin;
    },
    get sword() {
      return rig.sword;
    },
    get steel() {
      return rig.steel;
    },
    get bones() {
      return rig.bones;
    },
    get st() {
      return rig.st;
    },
    get flashMats() {
      return rig.flashMats;
    },
    get slots() {
      return rig.slots;
    },
    get weaponId() {
      return rig.weaponId;
    },
    get lookId() {
      return rig.lookId;
    },
    get weapons() {
      return rig.weapons;
    },
    get khopTay() {
      return rig.khopTay;
    },
    get glow() {
      return rig.glow;
    },
    wear: (slot, on) => rig.wear(slot, on),
    applyGearLook: (eq, rank, arch) => rig.applyGearLook?.(eq, rank, arch),
    setRimLight: (col, str = 0.44) => {
      rig.rimColorHex = col;
      rig.rimStrengthVal = str;
      rig.setRimLight?.(col, str);
    },
    setWeapon: (id, look) => rig.setWeapon(id, look),
    muzzle: (out) => rig.muzzle(out),
    bladeSegment: (b, t, ben) => rig.bladeSegment(b, t, ben),
    thrust: (name) => rig.thrust(name),
    play: (...args) => rig.play(...args),
    layBuoc: (out) => rig.layBuoc?.(out) || false,
    playSub: (...args) => rig.playSub?.(...args),
    xemClip: (name, t, khoa) => rig.xemClip(name, t, khoa),
    stop: () => rig.stop(),
    update: (dt, opts) => rig.update(dt, opts),
  };
}

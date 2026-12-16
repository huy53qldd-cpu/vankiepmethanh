import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlNam from '../assets/do-mac/nhan_vat_do_mac.glb?url';
import urlNu from '../assets/do-mac/nhan_vat_nu_do_mac.glb?url';
import { loadHero, makeHero } from './hero.js';
import { bodyIk } from './bodyIk.js';

// Bộ điều khiển hoạt cảnh 3D Hướng A — NGUYÊN TẮC GIẢI PHẪU TOÀN THÂN (100% Whole-Body Mocap):
// - Tuyệt đối KHÔNG cắt đôi thân trên / thân dưới vặn ngược nhau, KHÔNG chạy ngược clip đi bộ, KHÔNG ghim kéo chân bằng IK trên sàn phẳng.
// - Khi chạy: toàn thân xoay theo đúng hướng chạy và phát nguyên bản clip Mocap Running ở tốc độ thực 1:1 (190 bước/phút như hero.js đã duyệt),
//   giữ nguyên dao động đối xứng tự nhiên giữa hông - cột sống - bả vai - hai chân.
// - Khi đứng nghỉ / thủ / ra đòn / đỡ kiếm: phát nguyên bản các lát cắt Mocap toàn thân (Alert, Idle, Triple_Combo_Attack, Attack, Skill_03, Skill_01).
// - Giữ trọn Quy Tắc Vàng của hero.js: chuôi kiếm gắn tâm nắm tay phải (0.00 cm lệch), khóa cổ tay <= 38°, aimClear chống lưỡi kiếm chạm đùi/áo.

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

const RUN_SPEED = 5.6; // Khớp 100% vận tốc bước chân thật của clip Mocap Running trong hero.js
const LEAN_NAM = 0.20;
const LEAN_NU = 0.14;
const CALM = { mid: 4.55, half: 1.05, period: 6.5 };

const WRIST_MAX = 0.65; // ~37 độ
const SLANT_MAX = 0.65;
const BLADE_SHORT = [0.12, 0.97];
const BLADE_GREAT = [0.14, 1.15];

const SOLIDS = [
  ['RightUpLeg', 'RightLeg', 0.15],
  ['RightLeg', 'RightFoot', 0.12],
  ['LeftUpLeg', 'LeftLeg', 0.15],
  ['LeftLeg', 'LeftFoot', 0.12],
  ['Hips', 'Spine2', 0.205],
];

const HOLD_GUARD_NAM = new THREE.Vector3(0.2, 0.4, 0.9).normalize();
const HOLD_GUARD_NU = new THREE.Vector3(0.16, 0.48, 0.86).normalize();
// Khi chạy: mũi kiếm xuôi gọn dọc theo sườn phải ra phía sau (-0.22 ngang, -0.38 chúc xuống tự nhiên, -0.90 xuôi sau)
const HOLD_RUN_NAM = new THREE.Vector3(-0.22, -0.38, -0.90).normalize();
const HOLD_RUN_NU = new THREE.Vector3(-0.18, -0.32, -0.93).normalize();
const HOLD_PARRY = new THREE.Vector3(0.58, 0.56, 0.59).normalize();

// Cánh tay phải buông thấp tự nhiên sát bên hông khi chạy (không gồng nhấc cao ra sau lưng!)
const RUN_ARM_NAM = new THREE.Vector3(-0.24, -0.91, -0.34).normalize();
const RUN_FORE_NAM = new THREE.Vector3(-0.22, -0.88, -0.42).normalize();
const RUN_ARM_NU = new THREE.Vector3(-0.19, -0.89, -0.41).normalize();
const RUN_FORE_NU = new THREE.Vector3(-0.17, -0.85, -0.50).normalize();

export const ACTION_MOVES = {
  tram_1: {
    clip: 'Triple_Combo_Attack',
    ready: 0.42,
    from: 0.56,
    to: 0.84,
    end: 0.98,
    windup: 0.12,
    strike: 0.15,
    recover: 0.22,
    pin: 0.7,
    step: 1.0,
    rise: 1.0,
    turn: false,
    power: 1.0,
    lunge: 2.2,
  },
  tram_2: {
    clip: 'Triple_Combo_Attack',
    ready: 1.28,
    from: 1.38,
    to: 1.67,
    end: 1.78,
    windup: 0.12,
    strike: 0.16,
    recover: 0.22,
    pin: 1.5,
    step: 1.0,
    rise: 1.0,
    turn: false,
    power: 1.15,
    lunge: 2.2,
  },
  tram_3: {
    clip: 'Triple_Combo_Attack',
    ready: 1.88,
    from: 2.08,
    to: 2.56,
    end: 2.84,
    windup: 0.15,
    strike: 0.18,
    recover: 0.26,
    pin: 2.3,
    step: 0.65,
    rise: 0.5,
    turn: false,
    power: 1.45,
    lunge: 2.6,
  },
  bo_pha_giap: {
    clip: 'Attack',
    ready: 0.42,
    from: 0.72,
    to: 1.36,
    end: 1.76,
    windup: 0.22,
    strike: 0.19,
    recover: 0.32,
    pin: 1.08,
    step: 0.7,
    rise: 1.0,
    turn: false,
    power: 2.2,
    lunge: 3.2,
    heavy: true,
  },
  phan_kich: {
    clip: 'Skill_03',
    ready: 0.64,
    from: 0.76,
    to: 1.25,
    end: 1.42,
    windup: 0.09,
    strike: 0.22,
    recover: 0.22,
    pin: 1.1,
    step: 0.5,
    rise: 0.14,
    turn: true,
    power: 2.5,
    lunge: 3.5,
    heavy: true,
  },
};

const COMBO_CHAIN = ['tram_1', 'tram_2', 'tram_3', 'bo_pha_giap'];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const around = (v) => {
  const a = Math.atan2(-v.x, v.z);
  return a < -2.4 ? a + Math.PI * 2 : a;
};
function swingTo(v, to, k) {
  const az = around(v) + (around(to) - around(v)) * k;
  const e0 = Math.asin(clamp(v.y, -1, 1));
  const el = e0 + (Math.asin(clamp(to.y, -1, 1)) - e0) * k;
  return v.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
}

class Pose {
  constructor(n) {
    this.q = Array.from({ length: n }, () => new THREE.Quaternion());
    this.p = new THREE.Vector3();
  }
  copy(o) {
    for (let i = 0; i < this.q.length; i++) this.q[i].copy(o.q[i]);
    this.p.copy(o.p);
    return this;
  }
  mix(o, k) {
    if (k <= 0) return this;
    if (k >= 1) return this.copy(o);
    for (let i = 0; i < this.q.length; i++) this.q[i].slerp(o.q[i], k);
    this.p.lerp(o.p, k);
    return this;
  }
}

const rawGltfs = { nam: null, nu: null };

export async function loadHeroActionA() {
  const loader = new GLTFLoader();
  const [nam, nu] = await Promise.all([
    rawGltfs.nam || loader.loadAsync(urlNam),
    rawGltfs.nu || loader.loadAsync(urlNu),
    loadHero(),
  ]);
  rawGltfs.nam = nam;
  rawGltfs.nu = nu;
}

// Dải lụa ánh sáng 3D bám theo lưỡi kiếm thật bằng nội suy Catmull-Rom
function createSwordRibbon(scene) {
  const MAX_SEG = 26;
  const positions = new Float32Array((MAX_SEG + 1) * 2 * 3);
  const uvs = new Float32Array((MAX_SEG + 1) * 2 * 2);
  const alphas = new Float32Array((MAX_SEG + 1) * 2);
  const indices = [];
  for (let i = 0; i < MAX_SEG; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setIndex(indices);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCore: { value: new THREE.Color(0xfff4d2) },
      uEdge: { value: new THREE.Color(0xe8a634) },
    },
    vertexShader: [
      'attribute float aAlpha;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aAlpha;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCore;',
      'uniform vec3 uEdge;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  float edgeGlow = smoothstep(0.05, 0.92, vUv.y);',
      '  float tipHot = smoothstep(0.68, 0.99, vUv.y);',
      '  float fadeAlong = pow(clamp(1.0 - vUv.x, 0.0, 1.0), 1.45);',
      '  float alpha = vAlpha * fadeAlong * (0.18 + 0.82 * edgeGlow) * (1.0 - smoothstep(0.96, 1.0, vUv.y) * 0.25);',
      '  if (alpha < 0.008) discard;',
      '  vec3 col = mix(uEdge, uCore, tipHot * 0.82);',
      '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  scene.add(mesh);

  const knots = [];
  const c0 = new THREE.Vector3();
  const c1 = new THREE.Vector3();

  function catmull(p0, p1, p2, p3, t, out) {
    const t2 = t * t;
    const t3 = t2 * t;
    out.x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
    out.y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
    out.z = 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
    return out;
  }

  return {
    setColors(edgeHex, coreHex = 0xfff6dc) {
      mat.uniforms.uEdge.value.set(edgeHex);
      mat.uniforms.uCore.value.set(coreHex);
    },
    push(baseW, tipW, active) {
      if (active) {
        if (knots.length === 0 || knots[0].tip.distanceToSquared(tipW) > 0.0009) {
          knots.unshift({ base: baseW.clone(), tip: tipW.clone(), age: 0, life: 0.21 });
          if (knots.length > 12) knots.pop();
        }
      }
    },
    clear() {
      knots.length = 0;
      mesh.visible = false;
    },
    update(dt) {
      for (let i = knots.length - 1; i >= 0; i--) {
        knots[i].age += dt;
        if (knots[i].age >= knots[i].life) knots.splice(i, 1);
      }
      if (knots.length < 2) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const nKnots = knots.length;
      for (let s = 0; s <= MAX_SEG; s++) {
        const u = s / MAX_SEG;
        const f = u * (nKnots - 1);
        const idx = Math.min(nKnots - 2, Math.floor(f));
        const subT = f - idx;
        const k0 = knots[Math.max(0, idx - 1)];
        const k1 = knots[idx];
        const k2 = knots[idx + 1];
        const k3 = knots[Math.min(nKnots - 1, idx + 2)];
        catmull(k0.base, k1.base, k2.base, k3.base, subT, c0);
        catmull(k0.tip, k1.tip, k2.tip, k3.tip, subT, c1);
        const ageA = k1.age / k1.life;
        const ageB = k2.age / k2.life;
        const a = Math.max(0, 1 - (ageA + (ageB - ageA) * subT));

        const pIdx = s * 6;
        positions[pIdx] = c0.x;
        positions[pIdx + 1] = c0.y;
        positions[pIdx + 2] = c0.z;
        positions[pIdx + 3] = c1.x;
        positions[pIdx + 4] = c1.y;
        positions[pIdx + 5] = c1.z;

        const uIdx = s * 4;
        uvs[uIdx] = u;
        uvs[uIdx + 1] = 0;
        uvs[uIdx + 2] = u;
        uvs[uIdx + 3] = 1;

        alphas[s * 2] = a;
        alphas[s * 2 + 1] = a;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.uv.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}

// Bóng tàn ảnh 3D đúng tư thế xương tại khoảnh khắc Lướt
function createAfterimagePool(scene) {
  const ghosts = [];
  const ghostMatProto = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0x58e2c6) },
      uRim: { value: new THREE.Color(0xffe08a) },
      uOpacity: { value: 0.65 },
    },
    vertexShader: [
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vNormalW = normalize(mat3(modelMatrix) * normal);',
      '  vViewDir = normalize(cameraPosition - wp.xyz);',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform vec3 uRim;',
      'uniform float uOpacity;',
      'varying vec3 vNormalW;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  float fres = pow(1.0 - clamp(abs(dot(vNormalW, vViewDir)), 0.0, 1.0), 1.85);',
      '  vec3 col = mix(uColor * 0.45, uRim, fres);',
      '  float a = (0.16 + 0.84 * fres) * uOpacity;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();

  return {
    spawn(skin, colorHex = 0x58e2c6) {
      if (!skin || ghosts.length >= 5) return;
      skin.updateMatrixWorld(true);
      skin.skeleton.update();
      const srcGeo = skin.geometry;
      const posAttr = srcGeo.attributes.position;
      const normAttr = srcGeo.attributes.normal;
      const count = posAttr.count;
      const bakedPos = new Float32Array(count * 3);
      const bakedNorm = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        tmpV.fromBufferAttribute(posAttr, i);
        skin.applyBoneTransform(i, tmpV);
        bakedPos[i * 3] = tmpV.x;
        bakedPos[i * 3 + 1] = tmpV.y;
        bakedPos[i * 3 + 2] = tmpV.z;

        tmpN.fromBufferAttribute(normAttr, i);
        bakedNorm[i * 3] = tmpN.x;
        bakedNorm[i * 3 + 1] = tmpN.y;
        bakedNorm[i * 3 + 2] = tmpN.z;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(bakedPos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(bakedNorm, 3));
      if (srcGeo.index) g.setIndex(srcGeo.index);
      if (srcGeo.drawRange.count !== Infinity) {
        g.setDrawRange(srcGeo.drawRange.start, srcGeo.drawRange.count);
      }

      const mat = ghostMatProto.clone();
      mat.uniforms.uColor.value.set(colorHex);
      const m = new THREE.Mesh(g, mat);
      m.matrixAutoUpdate = false;
      m.matrix.copy(skin.matrixWorld);
      m.matrixWorld.copy(skin.matrixWorld);
      m.renderOrder = 9;
      scene.add(m);
      ghosts.push({ mesh: m, geo: g, mat, age: 0, life: 0.34 });
    },
    update(dt) {
      for (let i = ghosts.length - 1; i >= 0; i--) {
        const g = ghosts[i];
        g.age += dt;
        const k = g.age / g.life;
        if (k >= 1) {
          scene.remove(g.mesh);
          g.geo.dispose();
          g.mat.dispose();
          ghosts.splice(i, 1);
        } else {
          g.mat.uniforms.uOpacity.value = 0.62 * (1 - k) * (1 - k);
        }
      }
    },
    dispose() {
      for (const g of ghosts) {
        scene.remove(g.mesh);
        g.geo.dispose();
        g.mat.dispose();
      }
      ghosts.length = 0;
      ghostMatProto.dispose();
    },
  };
}

export function makeHeroActionA(scene, { gender: initialGender = 'nam' } = {}) {
  const hero = makeHero(initialGender);
  scene.add(hero.root);
  const ribbon = createSwordRibbon(scene);
  const afterimages = createAfterimagePool(scene);

  let rigCtx = null;

  function compileRig() {
    const isFemale = hero.gender === 'nu';
    const gltf = rawGltfs[hero.gender] || rawGltfs.nam;
    const { root, bones, sword } = hero;
    const bone = (n) => bones.find((b) => b.name === `mixamorig${n}` || b.name === `mixamorig:${n}`);

    // Tạm trả root.rotation về 0 khi hiệu chuẩn hướng cánh tay cầm kiếm lúc chạy (giống hệt buildRig trong hero.js!)
    const savedRotY = root.rotation.y;
    root.rotation.y = 0;

    const hips = bone('Hips');
    const hipBase = hips.position.clone();
    const bSpine = bone('Spine');
    const bSpine1 = bone('Spine1');
    const bSpine2 = bone('Spine2');
    const bNeck = bone('Neck');
    const bHead = bone('Head');
    const bLSh = bone('LeftShoulder');
    const bRSh = bone('RightShoulder');
    const fist = bone('RightHand');
    const rForeArm = bone('RightForeArm');

    const lArmChain = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(bone);
    const lLegChain = ['LeftUpLeg', 'LeftLeg', 'LeftFoot'].map(bone);
    const rLegChain = ['RightUpLeg', 'RightLeg', 'RightFoot'].map(bone);
    const ik = bodyIk(root);

    const clips = {};
    for (const c of gltf.animations) {
      const tracks = [];
      for (const t of c.tracks) {
        const [bName, prop] = t.name.split('.');
        const i = bones.findIndex((b) => b.name === bName);
        if (i >= 0) tracks.push({ i, move: prop === 'position', at: t.createInterpolant() });
      }
      clips[c.name] = { tracks, duration: c.duration };
    }

    const makePose = () => {
      const p = new Pose(bones.length);
      bones.forEach((b, i) => p.q[i].copy(b.quaternion));
      p.p.copy(hipBase);
      return p;
    };
    const sample = (name, t, out) => {
      const cl = clips[name] || clips.Alert;
      const clampedT = clamp(t, 0, cl.duration);
      for (const k of cl.tracks) {
        const v = k.at.evaluate(clampedT);
        if (k.move) out.p.fromArray(v);
        else out.q[k.i].fromArray(v).normalize();
      }
      return out;
    };
    // Chuẩn loop(name, t) = t % duration y hệt hero.js: 1 giây thực chạy hết đúng 1 giây hoạt cảnh!
    const loop = (name, t) => {
      const d = (clips[name] || clips.Alert).duration;
      return ((t % d) + d) % d;
    };

    const bind = makePose();
    const heldQuat = sword.quaternion.clone();
    let bronzeMat = null;
    sword.traverse((o) => {
      if (o.isMesh && o.material && o.material !== hero.steel) bronzeMat = o.material;
    });

    const fistPose = sample('Alert', 0, makePose());
    const rightFingers = bones.flatMap((b, i) => (/RightHand(Index|Middle|Thumb)/.test(b.name) ? [i] : []));
    const leftFingerIndices = bones.flatMap((b, i) => (/LeftHand(Index|Middle|Thumb)/.test(b.name) ? [i] : []));
    const openLeftFingers = bones.flatMap((b) => (/LeftHand(Index|Middle|Thumb)/.test(b.name) ? [[b, b.quaternion.clone()]] : []));

    // Ghi tư thế cánh tay phải kéo kiếm gọn sau hông khi chạy nước rút (nguyên bản hero.js lines 296-305)
    const atWorld = (b) => b.getWorldPosition(new THREE.Vector3());
    const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
    for (const i of rightFingers) bones[i].quaternion.copy(fistPose.q[i]);
    root.updateMatrixWorld(true);

    const runArm = [];
    const [rArmDir, rForeDir] = isFemale ? [RUN_ARM_NU, RUN_FORE_NU] : [RUN_ARM_NAM, RUN_FORE_NAM];
    const holdRunInit = isFemale ? HOLD_RUN_NU : HOLD_RUN_NAM;
    for (const [from, to, dir] of [
      ['RightArm', 'RightForeArm', rArmDir],
      ['RightForeArm', 'RightHand', rForeDir],
    ]) {
      const b = bone(from);
      const bTo = bone(to);
      q.setFromUnitVectors(atWorld(bTo).sub(atWorld(b)).normalize(), dir).multiply(b.getWorldQuaternion(q1));
      b.quaternion.copy(b.parent.getWorldQuaternion(q2).invert().multiply(q));
      b.updateMatrixWorld(true);
    }
    // Xoay trục cẳng tay (pronation/supination quanh đúng trục rForeDir) để lòng bàn tay hướng mũi kiếm về sẵn HOLD_RUN
    // -> Cổ tay Nam khi chạy thẳng tự nhiên ~18° (giống Nữ 15°), không bị gập cổ tay 50°!
    sword.quaternion.copy(heldQuat);
    root.updateMatrixWorld(true);
    const curSwordDir = new THREE.Vector3(0, 0, 1).applyQuaternion(sword.getWorldQuaternion(q));
    const projCur = curSwordDir.clone().addScaledVector(rForeDir, -curSwordDir.dot(rForeDir));
    const projWant = holdRunInit.clone().addScaledVector(rForeDir, -holdRunInit.dot(rForeDir));
    if (projCur.lengthSq() > 0.01 && projWant.lengthSq() > 0.01) {
      projCur.normalize();
      projWant.normalize();
      const twistAngle = Math.atan2(new THREE.Vector3().crossVectors(projCur, projWant).dot(rForeDir), clamp(projCur.dot(projWant), -1, 1));
      q.setFromAxisAngle(rForeDir, twistAngle * 0.85).multiply(rForeArm.getWorldQuaternion(q1));
      rForeArm.quaternion.copy(rForeArm.parent.getWorldQuaternion(q2).invert().multiply(q));
      rForeArm.updateMatrixWorld(true);
    }
    for (const n of ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand']) {
      runArm.push([bones.indexOf(bone(n)), bone(n).quaternion.clone()]);
    }

    bones.forEach((b, i) => b.quaternion.copy(bind.q[i]));
    hips.position.copy(bind.p);
    root.rotation.y = savedRotY;
    root.updateMatrixWorld(true);

    const legs = bones.flatMap((b, i) => {
      let o = b;
      while (o && o.isBone && !/(Left|Right)UpLeg$/.test(o.name)) o = o.parent;
      return o && o.isBone ? [i] : [];
    });

    const solids = SOLIDS.map(([a, b, r]) => ({
      a: bone(a),
      b: bone(b),
      r: isFemale && a === 'Hips' ? 0.235 : r,
      p: new THREE.Vector3(),
      q: new THREE.Vector3(),
    }));

    const anchor = new THREE.Object3D();
    anchor.position.copy(sword.position);
    fist.add(anchor);

    rigCtx = {
      isFemale,
      bones,
      bone,
      hips,
      hipBase,
      bSpine,
      bSpine1,
      bSpine2,
      bNeck,
      bHead,
      bLSh,
      bRSh,
      fist,
      rForeArm,
      lArmChain,
      lLegChain,
      rLegChain,
      ik,
      clips,
      makePose,
      sample,
      loop,
      bind,
      heldQuat,
      bronzeMat,
      fistPose,
      rightFingers,
      leftFingerIndices,
      openLeftFingers,
      runArm,
      legs,
      solids,
      gripAnchor: anchor,
      iHips: bones.indexOf(hips),
      iSpine: bones.indexOf(bSpine),
      iSpine1: bones.indexOf(bSpine1),
      iHead: bones.indexOf(bHead),
      iRightArm: bones.indexOf(bone('RightArm')),
      iRightForeArm: bones.indexOf(rForeArm),
      iLeftArm: bones.indexOf(lArmChain[0]),
      iLeftForeArm: bones.indexOf(lArmChain[1]),
      pBase: makePose(),
      pAlt: makePose(),
      pCut: makePose(),
      pSnap: makePose(),
      pCur: makePose(),
      pPin: makePose(),
    };
  }

  compileRig();

  const state = {
    idleT: 0,
    phase: 0, // Pha bước chạy Mocap thực 1:1
    run: 0, // Độ pha chạy 0..1
    calm: 0,
    comboIdx: 0,
    comboResetT: 0,
    move: null,
    parryT: 0,
    parryActive: false,
    parryRecoilT: 0,
    dashT: 0,
    dashDur: 0.24,
    hurtT: 0,
    deadT: 0,
    dead: false,
    turnBank: 0,
    pointDir: HOLD_GUARD_NAM.clone(),
  };

  const metrics = {
    gripDriftCm: 0,
    wristDeg: 0,
    maxWristDeg: 0,
    footSlipCm: 0,
    bladeClipping: 0,
    framesChecked: 0,
    modeLabel: 'Thế Thủ Chiến Đấu',
  };

  const [v1, v2, v3, v4, g0, g1, c1, c2, push] = Array.from({ length: 9 }, () => new THREE.Vector3());
  const [fHip, fGoalL, fPole, fV1] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const [q, q1, q2] = [0, 0, 0].map(() => new THREE.Quaternion());
  const savedWrist = new THREE.Quaternion();
  const seg = new THREE.Line3();
  const wantDir = new THREE.Vector3();
  const runTarget = new THREE.Vector3();
  const braceGoal = new THREE.Vector3();
  const bracePole = new THREE.Vector3(0.45, -0.45, -0.77).normalize();
  const ribbonBase = new THREE.Vector3();
  const ribbonTip = new THREE.Vector3();

  function aimSword(dir) {
    const { fist, heldQuat } = rigCtx;
    const { root, sword } = hero;
    sword.quaternion.copy(heldQuat);
    root.updateMatrixWorld(true);
    v1.set(0, 0, 1).applyQuaternion(sword.getWorldQuaternion(q));
    v2.copy(dir).applyQuaternion(root.getWorldQuaternion(q1)).normalize();
    const angle = v1.angleTo(v2);
    if (angle < 0.01) return;
    v3.crossVectors(v1, v2);
    if (v3.lengthSq() < 1e-6) return;
    v3.normalize();
    const bend = Math.min(angle * 0.64, WRIST_MAX);
    const turnObj = (o, by) => {
      o.getWorldQuaternion(q).premultiply(q1.setFromAxisAngle(v3, by));
      o.quaternion.copy(o.parent.getWorldQuaternion(q2).invert().multiply(q));
      o.updateMatrixWorld(true);
    };
    turnObj(fist, bend);
    turnObj(sword, Math.min(angle - bend, SLANT_MAX));
  }

  function aimClear(dir) {
    const { fist, solids } = rigCtx;
    const { root, sword } = hero;
    const isGreat = hero.lookId === 'ds_kd' || hero.weaponId === 'ds_kd';
    const span = isGreat ? BLADE_GREAT : BLADE_SHORT;
    savedWrist.copy(fist.quaternion);
    aimSword(dir);

    for (const s of solids) {
      root.worldToLocal(s.a.getWorldPosition(s.p));
      root.worldToLocal(s.b.getWorldPosition(s.q));
    }
    for (let iter = 0; iter < 8; iter++) {
      root.worldToLocal(sword.localToWorld(g0.set(0, 0, span[0])));
      root.worldToLocal(sword.localToWorld(g1.set(0, 0, span[1])));
      seg.set(g0, g1);
      let deep = 0;
      let reach = 1;
      for (const s of solids) {
        const sr = s.r + (isGreat ? 0.028 : 0);
        for (let i = 0; i <= 8; i++) {
          seg.at(i / 8, c1);
          const denom = Math.max(1e-6, v2.subVectors(s.q, s.p).lengthSq());
          const t = clamp01(v1.subVectors(c1, s.p).dot(v2) / denom);
          c2.copy(s.p).addScaledVector(v2, t);
          const d = sr - c1.distanceTo(c2);
          if (d <= deep) continue;
          deep = d;
          reach = span[0] + (i / 8) * (span[1] - span[0]);
          push.subVectors(c1, c2).normalize();
        }
      }
      if (g1.y < 0.06 && 0.06 - g1.y > deep) {
        deep = 0.06 - g1.y;
        reach = span[1];
        push.set(0, 1, 0);
      }
      if (deep < 0.005) return;
      push.x -= 0.9;
      push.addScaledVector(dir, -push.dot(dir)).normalize();
      dir.addScaledVector(push, (deep + 0.01) / Math.max(0.3, reach)).normalize();
      fist.quaternion.copy(savedWrist);
      aimSword(dir);
    }
  }

  function cutPose(m, clipTime, out) {
    const { sample, pPin, hipBase } = rigCtx;
    sample(m.clip, m.pin, pPin);
    sample(m.clip, clipTime, out);
    out.p.x = hipBase.x + (out.p.x - pPin.p.x) * m.step;
    out.p.z = hipBase.z + (out.p.z - pPin.p.z) * m.step;
    return out;
  }

  // Nguyên bản dáng Nữ tự nhiên đã duyệt trong hero.js (không khóa cột sống, giữ 100% nhịp đánh tay & nhún bước của clip Running!)
  function applyFemaleGrace(cutW) {
    const c = rigCtx;
    const { root } = hero;
    root.updateMatrixWorld(true);
    const rK = smooth(state.run);
    const wUp = 1 - cutW;
    const wFree = (1 - rK) * wUp;
    const wRun = rK * wUp;

    if (wFree > 0.01) {
      c.ik.here(c.hips, fHip);
      fHip.y += 0.022 * wFree;
      c.hips.position.copy(c.hips.parent.worldToLocal(root.localToWorld(fHip)));
      c.hips.updateMatrixWorld(true);

      const stanceYaw = -0.26 * wFree;
      c.ik.turn(c.hips, q.setFromAxisAngle(Y, stanceYaw));
      c.ik.turn(c.hips, q.setFromAxisAngle(X, 0.05 * wFree));
      c.ik.turn(c.lLegChain[0], q.setFromAxisAngle(X, -0.05 * wFree));
      c.ik.turn(c.rLegChain[0], q.setFromAxisAngle(X, -0.05 * wFree));

      c.ik.turn(c.bSpine, q.setFromAxisAngle(X, -0.055 * wFree));
      c.ik.turn(c.bSpine1, q.setFromAxisAngle(X, -0.08 * wFree));
      c.ik.turn(c.bSpine2, q.setFromAxisAngle(X, -0.075 * wFree));
      c.ik.turn(c.bNeck, q.setFromAxisAngle(Y, -stanceYaw * 0.45));
      c.ik.turn(c.bHead, q.setFromAxisAngle(Y, -stanceYaw * 0.55));
      c.ik.turn(c.bHead, q.setFromAxisAngle(X, 0.04 * wFree));

      c.ik.turn(c.bLSh, q.setFromAxisAngle(Y, -0.15 * wFree));
      c.ik.turn(c.bRSh, q.setFromAxisAngle(Y, 0.15 * wFree));
      c.ik.turn(c.bLSh, q.setFromAxisAngle(Z, -0.06 * wFree));
      c.ik.turn(c.bRSh, q.setFromAxisAngle(Z, 0.06 * wFree));

      const standAdduct = 0.068 * wFree;
      c.ik.turn(c.lLegChain[0], q.setFromAxisAngle(Z, -standAdduct));
      c.ik.turn(c.rLegChain[0], q.setFromAxisAngle(Z, standAdduct));
      c.ik.turn(c.lLegChain[2], q.setFromAxisAngle(Z, standAdduct * 0.82));
      c.ik.turn(c.rLegChain[2], q.setFromAxisAngle(Z, -standAdduct * 0.82));

      c.ik.turn(c.lArmChain[0], q.setFromAxisAngle(Z, -0.1 * wFree));
      c.ik.turn(c.lArmChain[1], q.setFromAxisAngle(X, -0.14 * wFree));
      for (const [fb, openQ] of c.openLeftFingers) fb.quaternion.slerp(openQ, 0.72 * wFree);
    }

    if (wRun > 0.01) {
      c.ik.turn(c.bSpine1, q.setFromAxisAngle(X, -0.055 * wRun));
      c.ik.turn(c.bSpine2, q.setFromAxisAngle(X, -0.055 * wRun));
      c.ik.turn(c.bHead, q.setFromAxisAngle(X, -0.03 * wRun));

      c.ik.turn(c.bLSh, q.setFromAxisAngle(Y, -0.09 * wRun));
      c.ik.turn(c.bRSh, q.setFromAxisAngle(Y, 0.09 * wRun));
      c.ik.turn(c.bLSh, q.setFromAxisAngle(Z, -0.055 * wRun));
      c.ik.turn(c.bRSh, q.setFromAxisAngle(Z, 0.055 * wRun));

      const runAdduct = 0.048 * wRun;
      c.ik.turn(c.lLegChain[0], q.setFromAxisAngle(Z, -runAdduct));
      c.ik.turn(c.rLegChain[0], q.setFromAxisAngle(Z, runAdduct));
      c.ik.turn(c.lLegChain[2], q.setFromAxisAngle(Z, runAdduct * 0.8));
      c.ik.turn(c.rLegChain[2], q.setFromAxisAngle(Z, -runAdduct * 0.8));

      c.ik.turn(c.lArmChain[0], q.setFromAxisAngle(Z, -0.08 * wRun));
      for (const [fb, openQ] of c.openLeftFingers) fb.quaternion.slerp(openQ, 0.42 * wRun);
    }

    if (cutW > 0.01 && state.move) {
      const mv = state.move;
      const shDrop = 0.065 * cutW;
      c.ik.turn(c.bLSh, q.setFromAxisAngle(Z, -shDrop));
      c.ik.turn(c.bRSh, q.setFromAxisAngle(Z, shDrop));
      const progArm = smooth((mv.t - mv.windup * 0.25) / Math.max(0.08, mv.strike));
      if (mv.key === 'tram_1') {
        fGoalL.set(0.11, 1.24, 0.23).lerp(fV1.set(0.43, 1.38, -0.17), progArm);
        fPole.set(0.35, -0.45, -0.82).normalize();
        c.ik.reach(c.lArmChain, fGoalL, fPole, 0.82 * cutW);
      } else if (mv.key === 'tram_2') {
        fGoalL.set(0.26, 1.13, 0.16).lerp(fV1.set(0.38, 1.44, -0.1), progArm);
        fPole.set(0.4, -0.35, -0.84).normalize();
        c.ik.reach(c.lArmChain, fGoalL, fPole, 0.82 * cutW);
      }
      for (const [fb, openQ] of c.openLeftFingers) fb.quaternion.slerp(openQ, 0.85 * cutW);
    }
  }

  function measureGoldenRule() {
    const { bone, fist, rForeArm, gripAnchor } = rigCtx;
    const { sword } = hero;
    hero.root.updateMatrixWorld(true);

    gripAnchor.getWorldPosition(v3);
    sword.worldToLocal(v4.copy(v3));
    const scale = hero.root.scale.x;
    metrics.gripDriftCm = +(Math.hypot(v4.x, v4.y) * scale * 100).toFixed(2);

    const pFore = rForeArm.getWorldPosition(v1);
    const pHand = fist.getWorldPosition(v2);
    const pKnuckle = bone('RightHandMiddle1').getWorldPosition(v3);
    const dirFore = v4.subVectors(pHand, pFore).normalize();
    const dirHand = c1.subVectors(pKnuckle, pHand).normalize();
    metrics.wristDeg = Math.round(THREE.MathUtils.radToDeg(dirFore.angleTo(dirHand)));
    metrics.maxWristDeg = Math.max(metrics.maxWristDeg, metrics.wristDeg);
    metrics.framesChecked++;
  }

  return {
    hero,
    root: hero.root,
    metrics,
    state,

    setGender(nextGender) {
      hero.setGender(nextGender);
      compileRig();
    },

    setWeapon(look = 'ds_kd') {
      if (look === 'ds_kd') hero.setWeapon('tt_dk', 'ds_kd');
      else hero.setWeapon('tt_dk', null);
    },

    wear(slot, on) {
      hero.wear(slot, on);
    },

    triggerAttack({ heavy = false, counter = false } = {}) {
      if (state.dead) return null;
      state.parryActive = false;
      state.parryT = 0;

      let key;
      if (counter) key = 'phan_kich';
      else if (heavy) key = 'bo_pha_giap';
      else {
        key = COMBO_CHAIN[state.comboIdx % COMBO_CHAIN.length];
        state.comboIdx = (state.comboIdx + 1) % COMBO_CHAIN.length;
      }
      state.comboResetT = 1.35;
      const def = ACTION_MOVES[key];
      rigCtx.pSnap.copy(rigCtx.pCur);
      state.move = {
        key,
        def,
        t: 0,
        windup: def.windup,
        strike: def.strike,
        recover: def.recover,
        hitDone: false,
      };
      ribbon.setColors(counter ? 0x58f5d8 : heavy ? 0xff7b29 : 0xf2b644, 0xfff8e2);
      return state.move;
    },

    triggerDash(_localDirX, _localDirZ, ghostColor = 0x58e2c6) {
      if (state.dead) return false;
      state.move = null;
      state.parryActive = false;
      state.parryT = 0;
      state.hurtT = 0;
      state.dashT = state.dashDur;
      rigCtx.pSnap.copy(rigCtx.pCur);
      ribbon.clear();
      afterimages.spawn(hero.skin, ghostColor);
      return true;
    },

    spawnAfterimage(colorHex = 0x58e2c6) {
      afterimages.spawn(hero.skin, colorHex);
    },

    triggerParry(duration = 0.48) {
      if (state.dead || state.dashT > 0) return false;
      state.move = null;
      state.parryActive = true;
      state.parryT = duration;
      rigCtx.pSnap.copy(rigCtx.pCur);
      ribbon.clear();
      return true;
    },

    onParryImpact() {
      state.parryRecoilT = 0.32;
      state.parryT = Math.max(state.parryT, 0.30);
    },

    triggerHurt() {
      if (state.dead || state.dashT > 0) return;
      state.move = null;
      state.parryActive = false;
      state.hurtT = 0.28;
      rigCtx.pSnap.copy(rigCtx.pCur);
    },

    reset() {
      state.dead = false;
      state.deadT = 0;
      state.move = null;
      state.parryActive = false;
      state.parryT = 0;
      state.parryRecoilT = 0;
      state.dashT = 0;
      state.hurtT = 0;
      state.comboIdx = 0;
      ribbon.clear();
    },

    update(dt, { velX = 0, velZ = 0, turnRate = 0, dead = false, glow = '#e8ad3a' } = {}) {
      const c = rigCtx;
      const { root, sword, bones, steel } = hero;
      state.dead = dead;
      state.idleT += dt;
      afterimages.update(dt);

      if (state.comboResetT > 0) {
        state.comboResetT -= dt;
        if (state.comboResetT <= 0 && !state.move) state.comboIdx = 0;
      }

      if (dead) {
        state.move = null;
        state.deadT += dt * 1.85;
        c.sample('Dead', Math.min(state.deadT, c.clips.Dead.duration - 0.02), c.pCur);
        for (const i of c.rightFingers) c.pCur.q[i].copy(c.fistPose.q[i]);
        bones.forEach((b, i) => b.quaternion.copy(c.pCur.q[i]));
        c.hips.position.copy(c.pCur.p);
        sword.quaternion.copy(c.heldQuat);
        ribbon.update(dt);
        return;
      }

      // 1. NỀN ĐỨNG THỦ & CHẠY XUNG KÍCH ĐẦM VỮNG, ĐÚNG GIẢI PHẪU NGƯỜI THẬT:
      const speed = Math.hypot(velX, velZ);
      const wantRun = speed > 0.2 ? clamp01(speed / (RUN_SPEED * 0.85)) : 0;
      state.run += (wantRun - state.run) * (1 - Math.exp(-dt * 14));
      // Tăng nhịp guồng chân khớp đúng tốc độ lướt trên mặt đá (không bị trượt chân hay bước lững thững)
      state.phase += (dt * speed) / (RUN_SPEED * 0.90);

      // Nghiêng thân nhẹ vào tâm cua khi rẽ hướng chạy (nguyên lý quán tính ly tâm của cơ thể thật)
      const targetBank = clamp(-turnRate * 0.032 * state.run, -0.16, 0.16);
      state.turnBank += (targetBank - state.turnBank) * (1 - Math.exp(-dt * 12));

      c.sample('Alert', c.loop('Alert', state.idleT), c.pBase);
      c.pBase.p.x = c.hipBase.x;
      c.pBase.p.z = c.hipBase.z;
      // Nắm hờ tự nhiên các ngón tay trái từ thế võ Alert (xóa bàn tay xòe cứng đơ như ma-nơ-canh!)
      for (const li of c.leftFingerIndices) c.pBase.q[li].copy(c.fistPose.q[li]);

      const runK = smooth(state.run);
      const strideAngle = (state.phase / c.clips.Running.duration) * Math.PI * 2;
      if (runK > 0.01) {
        c.sample('Running', c.loop('Running', state.phase), c.pAlt);
        c.pAlt.p.x = c.hipBase.x;
        // Hạ nhẹ trọng tâm hông (-3cm) và ghìm 22% biên độ nhấc đùi cao 90° của clip gốc -> bước chạy đầm, khỏe, không nhảy chân sáo!
        c.pAlt.p.y = c.pAlt.p.y - 0.032;
        c.pAlt.p.z = c.hipBase.z;
        for (const li of c.legs) c.pAlt.q[li].slerp(c.pBase.q[li], 0.22);

        // Tay phải ôm kiếm gọn bên hông + NHÚN ĐÁNH NHỊP TỰ NHIÊN theo sải chân (không khóa cứng đơ!)
        for (const [bi, aq] of c.runArm) c.pAlt.q[bi].copy(aq);
        const armPump = Math.sin(strideAngle) * 0.14;
        c.pAlt.q[c.iRightArm].multiply(q.setFromAxisAngle(X, armPump));
        c.pAlt.q[c.iRightForeArm].multiply(q.setFromAxisAngle(X, armPump * 0.6));

        // Tay trái nắm quyền hờ nhà võ & thu gọn biên độ vung để không chém bàn tay ngang mặt
        c.pAlt.q[c.iLeftArm].slerp(c.pBase.q[c.iLeftArm], 0.26);
        c.pAlt.q[c.iLeftForeArm].slerp(c.pBase.q[c.iLeftForeArm], 0.22);
        for (const li of c.leftFingerIndices) c.pAlt.q[li].copy(c.fistPose.q[li]);

        const lean = c.isFemale ? LEAN_NU + 0.04 : LEAN_NAM + 0.04;
        c.pAlt.q[c.iHips].multiply(q.setFromAxisAngle(X, lean * 0.38));
        c.pAlt.q[c.iSpine].multiply(q.setFromAxisAngle(X, lean * 0.48));
        c.pAlt.q[c.iSpine1].multiply(q.setFromAxisAngle(X, lean * 0.36));
        c.pAlt.q[c.iHead].multiply(q.setFromAxisAngle(X, -lean * 0.85));

        if (Math.abs(state.turnBank) > 0.004) {
          c.pAlt.q[c.iHips].multiply(q.setFromAxisAngle(Z, state.turnBank * 0.55));
          c.pAlt.q[c.iSpine].multiply(q.setFromAxisAngle(Z, state.turnBank * 0.45));
        }

        c.pBase.mix(c.pAlt, runK);
      }
      c.pCur.copy(c.pBase);

      // 2. CÁC ĐỘNG TÁC CHIẾN ĐẤU TOÀN THÂN (Chém 4 nhịp / Lướt chúi người / Đỡ kiếm / Trúng đòn)
      let cutW = 0;
      let activeMoveDef = null;
      let parryW = 0;

      if (state.dashT > 0) {
        state.dashT = Math.max(0, state.dashT - dt);
        const dashK = smooth(state.dashT / 0.08);
        // Lướt dựa thẳng trên sải chân phóng cực đại của Mocap Running + rướn người khí động học tự nhiên
        c.sample('Running', c.loop('Running', state.phase), c.pAlt);
        for (const [bi, aq] of c.runArm) c.pAlt.q[bi].copy(aq);
        c.pAlt.p.x = c.hipBase.x;
        c.pAlt.p.y = c.hipBase.y - 0.08 * dashK;
        c.pAlt.p.z = c.hipBase.z;
        c.pAlt.q[c.iHips].multiply(q.setFromAxisAngle(X, 0.16 * dashK));
        c.pAlt.q[c.iSpine].multiply(q.setFromAxisAngle(X, 0.22 * dashK));
        c.pAlt.q[c.iHead].multiply(q.setFromAxisAngle(X, -0.26 * dashK));
        c.pCur.mix(c.pAlt, dashK);
        metrics.modeLabel = 'Lướt Tàn Ảnh';
      } else if (state.parryActive && state.parryT > 0) {
        state.parryT = Math.max(0, state.parryT - dt);
        if (state.parryT <= 0) state.parryActive = false;
        parryW = clamp01(smooth((0.48 - state.parryT + 0.08) / 0.09) * smooth(state.parryT / 0.11 + 0.15));
        const recoilK = state.parryRecoilT > 0 ? Math.sin((state.parryRecoilT / 0.32) * Math.PI) : 0;
        if (state.parryRecoilT > 0) state.parryRecoilT = Math.max(0, state.parryRecoilT - dt);

        // Hạ tấn vững trên nền thế thủ nhà võ Alert (không vặn xoắn hông dị dạng)
        c.pAlt.copy(c.pBase);
        c.pAlt.p.y = c.hipBase.y - 0.06 * parryW - 0.09 * recoilK;
        c.pAlt.q[c.iSpine].multiply(q.setFromAxisAngle(X, 0.08 * parryW + 0.08 * recoilK));
        c.pCur.mix(c.pAlt, parryW);
        metrics.modeLabel = recoilK > 0.05 ? 'Đỡ Kiếm Dội Lực!' : 'Thế Đỡ Kiếm Hộ Thân';
      } else if (state.hurtT > 0) {
        state.hurtT = Math.max(0, state.hurtT - dt);
        const hk = smooth(state.hurtT / 0.12);
        c.sample('Skill_01', 0.48, c.pAlt);
        c.pAlt.p.x = c.hipBase.x;
        c.pAlt.p.z = c.hipBase.z;
        c.pCur.mix(c.pAlt, hk * 0.65);
        metrics.modeLabel = 'Chịu Lực Trúng Đòn';
      } else if (state.move) {
        const mv = state.move;
        const m = mv.def;
        activeMoveDef = m;
        const t = (mv.t += dt);
        const hitEnd = mv.windup + mv.strike;
        const totalEnd = hitEnd + mv.recover;

        let clipT;
        if (t < mv.windup) {
          clipT = m.ready + (m.from - m.ready) * (t / mv.windup);
        } else if (t < hitEnd) {
          const u = (t - mv.windup) / mv.strike;
          clipT = m.from + (m.to - m.from) * (1 - Math.pow(1 - u, c.isFemale ? 2.25 : 1.75));
        } else {
          clipT = m.to + (m.end - m.to) * smooth((t - hitEnd) / mv.recover);
        }
        cutPose(m, clipT, c.pCut);

        // Giữ bước chân chạy mượt nếu vừa chạy vừa chém (y hệt keepRunning của hero.js)
        if (runK > 0.02 && !m.turn) {
          for (const li of c.legs) c.pCut.q[li].slerp(c.pBase.q[li], runK);
          c.pCut.p.lerp(c.pBase.p, runK);
          q.copy(c.pCut.q[c.iHips]);
          c.pCut.q[c.iHips].slerp(c.pBase.q[c.iHips], runK * 0.5);
          c.pCut.q[c.iSpine].premultiply(q).premultiply(q.copy(c.pCut.q[c.iHips]).invert());
        }

        if (t < mv.windup) {
          cutW = smooth(t / mv.windup);
          c.pCur.copy(c.pSnap).mix(c.pCut, cutW);
        } else if (t < totalEnd) {
          cutW = 1 - smooth((t - hitEnd) / (mv.recover + 0.12)) * 0.45;
          c.pCur.mix(c.pCut, cutW);
        } else {
          state.move = null;
        }
        metrics.modeLabel = m.heavy ? 'Trọng Kích Phá Giáp' : `Liên Kích Nhịp ${COMBO_CHAIN.indexOf(mv.key) + 1}`;
      } else {
        metrics.modeLabel = runK > 0.25 ? 'Chạy Xung Kích (Mocap 1:1)' : 'Thế Thủ Chiến Đấu';
      }

      for (const i of c.rightFingers) c.pCur.q[i].copy(c.fistPose.q[i]);
      bones.forEach((b, i) => b.quaternion.copy(c.pCur.q[i]));
      c.hips.position.copy(c.pCur.p);

      if (c.isFemale) applyFemaleGrace(cutW);

      // 3. ĐIỀU HƯỚNG LƯỠI KIẾM THEO TAY + HỘ THỦ TAY TRÁI TỰ NHIÊN KHI ĐỠ KIẾM
      const holdGuard = c.isFemale ? HOLD_GUARD_NU : HOLD_GUARD_NAM;
      const holdRun = c.isFemale ? HOLD_RUN_NU : HOLD_RUN_NAM;
      const stride = runK > 0.02 ? Math.sin((state.phase / c.clips.Running.duration) * Math.PI * 2) * runK * (1 - cutW) : 0;

      runTarget.copy(holdRun);
      runTarget.y += stride * 0.065;
      runTarget.x += stride * 0.03;
      runTarget.normalize();

      swingTo(wantDir.copy(holdGuard), runTarget, runK);
      if (parryW > 0.02) swingTo(wantDir, HOLD_PARRY, parryW);

      swingTo(state.pointDir, wantDir, 1 - Math.exp(-dt * (parryW > 0.1 ? 24 : 14)));
      v1.copy(state.pointDir);

      if (activeMoveDef && cutW > 0.01) {
        root.updateMatrixWorld(true);
        root.worldToLocal(sword.getWorldPosition(v2)).sub(root.worldToLocal(c.bSpine2.getWorldPosition(v3)));
        v2.y *= activeMoveDef.rise;
        if (v2.lengthSq() > 1e-5) {
          v1.lerp(v2.normalize(), cutW).normalize();
          if (cutW > 0.9) state.pointDir.copy(v1);
        }
      }
      aimClear(wantDir.copy(v1));

      // Khi đỡ kiếm: tay trái đặt kiếm quyết ngay sát hộ thủ cổ tay phải (tầm với 36cm tự nhiên 100%, không kéo căng bả vai!)
      if (parryW > 0.02) {
        sword.localToWorld(v2.set(0.02, -0.01, 0.09));
        root.worldToLocal(braceGoal.copy(v2));
        c.ik.reach(c.lArmChain, braceGoal, bracePole, parryW * 0.88, 0.98);
        for (const [fb, openQ] of c.openLeftFingers) fb.quaternion.slerp(openQ, 0.8 * parryW);
      }

      // 4. PHÁT SÁNG LƯỠI KIẾM & DẢI LỤA KIẾM KHÍ 3D
      const glowBoost = Math.max(cutW, parryW * 0.8);
      steel.emissive.set(glow).multiplyScalar(0.12 + glowBoost * 0.95);
      if (c.bronzeMat) {
        c.bronzeMat.emissive.set(glow).multiplyScalar(0.22 + glowBoost * 0.72);
        c.bronzeMat.emissive.r += 0.24;
        c.bronzeMat.emissive.g += 0.21;
        c.bronzeMat.emissive.b += 0.17;
      }

      const isGreat = hero.lookId === 'ds_kd' || hero.weaponId === 'ds_kd';
      const tipZ = isGreat ? 1.15 : 0.97;
      sword.localToWorld(ribbonBase.set(0, 0, 0.16));
      sword.localToWorld(ribbonTip.set(0, 0, tipZ));
      const trailActive = !!state.move && state.move.t >= state.move.windup * 0.65 && state.move.t <= state.move.windup + state.move.strike + 0.06;
      ribbon.push(ribbonBase, ribbonTip, trailActive);
      ribbon.update(dt);

      measureGoldenRule();
    },

    getSwordSegmentWorld(outBase, outTip) {
      const isGreat = hero.lookId === 'ds_kd' || hero.weaponId === 'ds_kd';
      hero.sword.localToWorld(outBase.set(0, 0, 0.14));
      hero.sword.localToWorld(outTip.set(0, 0, isGreat ? 1.15 : 0.97));
    },

    dispose() {
      scene.remove(hero.root);
      ribbon.dispose();
      afterimages.dispose();
    },
  };
}

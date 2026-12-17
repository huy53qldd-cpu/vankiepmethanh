import fs from 'node:fs';
import path from 'node:path';

// Offline Mixamo FBX (T-Pose) -> Hero GLB (A-Pose Nam & Nu) Retargeter & Binary Baker
// Usage: node tools/bake_mixamo_mocap.mjs <fbx_dir>

const GAME_DIR = path.resolve(import.meta.dirname, '..');
const FBX_DIR = process.argv[2] || 'C:/Users/nm010198/.gemini/antigravity/brain/5462f2be-1555-47e4-8e24-62d1c5e6b453/scratch/mixamo_fbx';

globalThis.window = globalThis;
globalThis.self = globalThis;
if (!globalThis.URL.createObjectURL) globalThis.URL.createObjectURL = () => 'blob:node';
if (!globalThis.URL.revokeObjectURL) globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  createElementNS: (_ns, tag) => {
    if (tag === 'img') return { style: {}, addEventListener(ev, fn) { if (ev === 'load') setImmediate(() => fn()); }, removeEventListener() {} };
    return { style: {}, getContext: () => null };
  },
  createElement: (tag) => globalThis.document.createElementNS('', tag),
};

const THREE = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/build/three.module.js`);
const { FBXLoader } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/examples/jsm/loaders/FBXLoader.js`);
const { GLTFLoader } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/examples/jsm/loaders/GLTFLoader.js`);

const toAB = (buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const loadGlb = (p) => new Promise((res, rej) => new GLTFLoader().parse(toAB(fs.readFileSync(p)), '', res, rej));

// 22 core body bones in exact parent-before-child topological order!
const BODY_BONES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  'LeftShoulder',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightShoulder',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'LeftToeBase',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
  'RightToeBase',
];

const CHILD_OF = {
  LeftShoulder: 'LeftArm',
  LeftArm: 'LeftForeArm',
  LeftForeArm: 'LeftHand',
  RightShoulder: 'RightArm',
  RightArm: 'RightForeArm',
  RightForeArm: 'RightHand',
  LeftUpLeg: 'LeftLeg',
  LeftLeg: 'LeftFoot',
  LeftFoot: 'LeftToeBase',
  RightUpLeg: 'RightLeg',
  RightLeg: 'RightFoot',
  RightFoot: 'RightToeBase',
};

const TORSO_SET = new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']);
const HAND_SET = new Set(['LeftHand', 'RightHand']);

// Clips to bake: [clipId, fbxFile, tStart, tEnd]
const CLIP_SPECS = [
  ['mx_axe_idle', 'Great_Sword_Idle.fbx', 0.0, 2.0],
  ['mx_axe_slash1', 'Great_Sword_Slash.fbx', 0.0, 1.8],
  ['mx_axe_spin2', 'Great_Sword_High_Spin_Attack.fbx', 0.0, 1.86],
  ['mx_axe_jump3', 'Great_Sword_Jump_Attack.fbx', 0.0, 2.16],

  ['mx_spear_stab1', 'Bayonet_Stab.fbx', 0.16, 2.16],
  ['mx_spear_sweep2', 'Standing_Melee_Attack_360_High.fbx', 0.25, 2.15],
  ['mx_spear_slam3', 'Standing_Melee_Attack_Downward.fbx', 0.05, 1.85],

  ['mx_mage_1h1', 'Standing_1H_Magic_Attack_01.fbx', 0.2, 1.95],
  ['mx_mage_1h2', 'Standing_1H_Magic_Attack_02.fbx', 0.1, 1.75],
  ['mx_mage_2h_beam', 'Standing_2H_Magic_Attack_01.fbx', 0.2, 2.05],
  ['mx_mage_2h_area', 'Standing_2H_Magic_Area_Attack_01.fbx', 0.35, 2.15],

  ['mx_bow_idle', 'Standing_Aim_Idle_01.fbx', 0.0, 1.9],
  ['mx_bow_draw', 'Standing_Draw_Arrow.fbx', 0.0, 1.033],
  ['mx_bow_recoil', 'Standing_Aim_Recoil.fbx', 0.0, 0.7],

  ['mx_xbow_idle', 'Rifle_Aiming_Idle.fbx', 0.0, 1.8],
  ['mx_xbow_fire', 'Firing_Rifle.fbx', 0.0, 0.267],

  ['mx_throw', 'Throw_Object.fbx', 1.8, 3.05],
  ['mx_battlecry', 'Standing_Taunt_Battlecry.fbx', 0.0, 1.85],
  ['mx_shield_block', 'Sword_And_Shield_Block.fbx', 0.0, 0.667],
];

const FPS = 24;

function getBoneMap(root) {
  const map = new Map();
  root.traverse((o) => {
    if (!o.isBone) return;
    const clean = o.name.replace(/^mixamorig:?/, '');
    if (!map.has(clean)) map.set(clean, o);
  });
  return map;
}

function captureRest(root, boneMap) {
  root.updateMatrixWorld(true);
  const rest = new Map();
  for (const [k, b] of boneMap.entries()) {
    rest.set(k, {
      p: b.getWorldPosition(new THREE.Vector3()),
      q: b.getWorldQuaternion(new THREE.Quaternion()),
      localQ: b.quaternion.clone(),
      localP: b.position.clone(),
    });
  }
  return rest;
}

// Compute exact anatomical local hand basis: +Y = wrist->middle1, +X = thumbward (middle1->index1 ortho), +Z = palm normal
function handLocalBasisQ(boneMap, side) {
  const h = boneMap.get(`${side}Hand`);
  const m1 = boneMap.get(`${side}HandMiddle1`);
  const i1 = boneMap.get(`${side}HandIndex1`);
  const invQ = h.getWorldQuaternion(new THREE.Quaternion()).invert();
  const pH = h.getWorldPosition(new THREE.Vector3());
  const y = m1.getWorldPosition(new THREE.Vector3()).sub(pH).applyQuaternion(invQ).normalize();
  const rawX = i1.getWorldPosition(new THREE.Vector3()).sub(m1.getWorldPosition(new THREE.Vector3())).applyQuaternion(invQ);
  const x = rawX.addScaledVector(y, -rawX.dot(y)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  const mat = new THREE.Matrix4().makeBasis(x, y, z);
  return new THREE.Quaternion().setFromRotationMatrix(mat);
}

const fbxLoader = new FBXLoader();
// Use clean 65-bone NoSkin rig as canonical Mixamo T-Pose reference
const srcRig = fbxLoader.parse(toAB(fs.readFileSync(path.join(FBX_DIR, 'Great_Sword_Idle.fbx'))), '');
const srcBones = getBoneMap(srcRig);
const sRest = captureRest(srcRig, srcBones);
const sHandBasis = {
  LeftHand: handLocalBasisQ(srcBones, 'Left'),
  RightHand: handLocalBasisQ(srcBones, 'Right'),
};

// Measure lowest foot/toe height in Mixamo T-pose
const sFloorY = Math.min(
  sRest.get('LeftToeBase').p.y,
  sRest.get('RightToeBase').p.y,
  sRest.get('LeftFoot').p.y,
  sRest.get('RightFoot').p.y,
);
const sLegLen =
  sRest.get('RightUpLeg').p.distanceTo(sRest.get('RightLeg').p) +
  sRest.get('RightLeg').p.distanceTo(sRest.get('RightFoot').p);

// Load all raw FBX AnimationClips once
const rawClips = new Map();
for (const [id, file] of CLIP_SPECS) {
  const obj = fbxLoader.parse(toAB(fs.readFileSync(path.join(FBX_DIR, file))), '');
  rawClips.set(id, obj.animations[0]);
}

function resetRigToRest(boneMap, restMap) {
  for (const [k, b] of boneMap.entries()) {
    const r = restMap.get(k);
    b.position.copy(r.localP);
    b.quaternion.copy(r.localQ);
  }
}

function bakeForHero(gltf, genderLabel) {
  const tgtRoot = gltf.scene;
  const tgtBones = getBoneMap(tgtRoot);
  resetRigToRest(tgtBones, captureRest(tgtRoot, tgtBones));
  const tRest = captureRest(tgtRoot, tgtBones);
  const tHandBasisInv = {
    LeftHand: handLocalBasisQ(tgtBones, 'Left').invert(),
    RightHand: handLocalBasisQ(tgtBones, 'Right').invert(),
  };

  // Measure target hero's leg length & ground reference from built-in Alert clip (frame 0)
  const alertClip = gltf.animations.find((a) => a.name === 'Alert');
  const alertMix = new THREE.AnimationMixer(tgtRoot);
  alertMix.clipAction(alertClip).play();
  alertMix.update(0);
  tgtRoot.updateMatrixWorld(true);
  const alertToeY = Math.min(
    tgtBones.get('LeftToeBase').getWorldPosition(new THREE.Vector3()).y,
    tgtBones.get('RightToeBase').getWorldPosition(new THREE.Vector3()).y,
  );
  alertMix.stopAllAction();
  resetRigToRest(tgtBones, tRest);
  tgtRoot.updateMatrixWorld(true);

  const tLegLen =
    tRest.get('RightUpLeg').p.distanceTo(tRest.get('RightLeg').p) +
    tRest.get('RightLeg').p.distanceTo(tRest.get('RightFoot').p);
  const scaleRatio = tLegLen / sLegLen;
  const sHipRest = sRest.get('Hips').p;
  const tHipRest = tRest.get('Hips').p;
  console.log(`[${genderLabel}] scaleRatio=${scaleRatio.toFixed(5)} tHipRest.y=${tHipRest.y.toFixed(3)} alertToeY=${alertToeY.toFixed(4)}`);

  const qSrcW = new THREE.Quaternion();
  const qTmp = new THREE.Quaternion();
  const qTmp2 = new THREE.Quaternion();
  const qParentInv = new THREE.Quaternion();
  const vAfter = new THREE.Vector3();
  const vSrcDir = new THREE.Vector3();
  const vP1 = new THREE.Vector3();
  const vP2 = new THREE.Vector3();

  const bakedClips = {};

  for (const [clipId, _file, t0, t1] of CLIP_SPECS) {
    const raw = rawClips.get(clipId);
    const endT = Math.min(t1, raw.duration);
    const dur = Math.max(1 / FPS, endT - t0);
    const numFrames = Math.max(2, Math.round(dur * FPS) + 1);

    resetRigToRest(srcBones, sRest);
    const mixer = new THREE.AnimationMixer(srcRig);
    const action = mixer.clipAction(raw);
    action.play();

    // First pass: retarget all frames and track planted-foot ground alignment
    const frameQuats = []; // [frame][boneIdx] -> [x,y,z,w]
    const frameHips = [];  // [frame] -> Vector3 (local to Hips.parent)
    const minToeWorlds = [];
    const srcMinToes = [];

    for (let f = 0; f < numFrames; f++) {
      const sampleT = Math.min(raw.duration, t0 + (f / (numFrames - 1)) * dur);
      action.time = sampleT;
      mixer.update(0);
      srcRig.updateMatrixWorld(true);

      resetRigToRest(tgtBones, tRest);
      tgtRoot.updateMatrixWorld(true);

      // 1. Hips world position scaled by leg length ratio
      const sHipNow = srcBones.get('Hips').getWorldPosition(vP1);
      const tHipWorld = new THREE.Vector3(
        tHipRest.x + (sHipNow.x - sHipRest.x) * scaleRatio,
        tHipRest.y + (sHipNow.y - sHipRest.y) * scaleRatio,
        tHipRest.z + (sHipNow.z - sHipRest.z) * scaleRatio,
      );
      const hipsBone = tgtBones.get('Hips');
      hipsBone.position.copy(hipsBone.parent.worldToLocal(tHipWorld.clone()));
      hipsBone.updateMatrixWorld(true);

      // 2. Retarget all 22 body bones in parent -> child order
      const quatsThisFrame = [];
      for (const bName of BODY_BONES) {
        const sb = srcBones.get(bName);
        const tb = tgtBones.get(bName);
        const sr = sRest.get(bName);
        const tr = tRest.get(bName);

        sb.getWorldQuaternion(qSrcW);
        let qTargetW;

        if (TORSO_SET.has(bName)) {
          // Upright rest in both skeletons -> exact world delta transfer
          qTargetW = qSrcW.clone().multiply(qTmp.copy(sr.q).invert()).multiply(tr.q);
        } else if (HAND_SET.has(bName)) {
          // Exact 2-vector anatomical palm & finger frame alignment (0 deg wrist twist error)
          qTargetW = qSrcW.clone().multiply(sHandBasis[bName]).multiply(tHandBasisInv[bName]);
        } else {
          // Limb bone: delta transfer + exact child-joint direction compensation (T-pose -> A-Pose)
          qTargetW = qSrcW.clone().multiply(qTmp.copy(sr.q).invert()).multiply(tr.q);
          const childName = CHILD_OF[bName];
          if (childName && srcBones.has(childName) && tgtBones.has(childName)) {
            const trc = tRest.get(childName);
            vAfter.copy(trc.p).sub(tr.p).applyQuaternion(qTmp.copy(tr.q).invert()).applyQuaternion(qTargetW).normalize();
            vSrcDir.copy(srcBones.get(childName).getWorldPosition(vP1)).sub(sb.getWorldPosition(vP2)).normalize();
            qTargetW.premultiply(qTmp2.setFromUnitVectors(vAfter, vSrcDir));
          }
        }

        tb.parent.getWorldQuaternion(qParentInv).invert();
        tb.quaternion.copy(qParentInv.multiply(qTargetW)).normalize();
        tb.updateMatrixWorld(true);
        quatsThisFrame.push([tb.quaternion.x, tb.quaternion.y, tb.quaternion.z, tb.quaternion.w]);
      }

      const tMinToe = Math.min(
        tgtBones.get('LeftToeBase').getWorldPosition(vP1).y,
        tgtBones.get('RightToeBase').getWorldPosition(vP2).y,
      );
      const sMinToe =
        (Math.min(
          srcBones.get('LeftToeBase').getWorldPosition(vP1).y,
          srcBones.get('RightToeBase').getWorldPosition(vP2).y,
        ) - sFloorY) * scaleRatio;

      minToeWorlds.push(tMinToe);
      srcMinToes.push(Math.max(0, sMinToe));
      frameQuats.push(quatsThisFrame);
      frameHips.push(tHipWorld);
    }

    // Calibrate constant clip vertical offset so planted stances sit flush at alertToeY, while real jumps stay airborne!
    // Find frames where source character has at least one foot planted (srcMinToe < 0.035m)
    const plantedErrs = [];
    for (let f = 0; f < numFrames; f++) {
      if (srcMinToes[f] < 0.035) {
        plantedErrs.push((alertToeY + srcMinToes[f]) - minToeWorlds[f]);
      }
    }
    plantedErrs.sort((a, b) => a - b);
    const yShift = plantedErrs.length ? plantedErrs[Math.floor(plantedErrs.length * 0.35)] : 0;

    const hipsBone = tgtBones.get('Hips');
    resetRigToRest(tgtBones, tRest);
    tgtRoot.updateMatrixWorld(true);
    const localHipsArr = [];
    for (let f = 0; f < numFrames; f++) {
      const hw = frameHips[f];
      hw.y += yShift;
      // Prevent accidental foot sink > 1cm below floor on extreme crouches
      const predictedToe = minToeWorlds[f] + yShift;
      if (predictedToe < alertToeY - 0.008) {
        hw.y += (alertToeY - 0.008) - predictedToe;
      }
      const loc = hipsBone.parent.worldToLocal(hw.clone());
      localHipsArr.push([loc.x, loc.y, loc.z]);
    }

    // Ensure quaternion hemisphere continuity across frames for clean linear/slerp interpolation
    for (let bIdx = 0; bIdx < BODY_BONES.length; bIdx++) {
      for (let f = 1; f < numFrames; f++) {
        const prev = frameQuats[f - 1][bIdx];
        const cur = frameQuats[f][bIdx];
        const dot = prev[0] * cur[0] + prev[1] * cur[1] + prev[2] * cur[2] + prev[3] * cur[3];
        if (dot < 0) {
          cur[0] = -cur[0];
          cur[1] = -cur[1];
          cur[2] = -cur[2];
          cur[3] = -cur[3];
        }
      }
    }

    bakedClips[clipId] = {
      duration: Number(((numFrames - 1) / FPS).toFixed(4)),
      numFrames,
      hips: localHipsArr,
      quats: frameQuats,
    };
    mixer.stopAllAction();
  }

  return bakedClips;
}

const namGltf = await loadGlb(path.join(GAME_DIR, 'src/assets/do-mac/nhan_vat_do_mac.glb'));
const nuGltf = await loadGlb(path.join(GAME_DIR, 'src/assets/do-mac/nhan_vat_nu_do_mac.glb'));

const bakedNam = bakeForHero(namGltf, 'NAM');
const bakedNu = bakeForHero(nuGltf, 'NU');

// Pack into compact binary Int16Array:
// For each gender -> for each clip ->
//   hips: numFrames * 3 Int16 (meters * 4000 -> +-8.19m range, 0.25mm precision)
//   quats: BODY_BONES.length * numFrames * 4 Int16 (q * 32767)
const chunks = [];
let totalInt16 = 0;
const meta = {
  fps: FPS,
  hipScale: 4000,
  bones: BODY_BONES.map((n) => `mixamorig${n}`),
  genders: { nam: {}, nu: {} },
};

for (const [gKey, data] of [['nam', bakedNam], ['nu', bakedNu]]) {
  for (const [clipId, c] of Object.entries(data)) {
    const nF = c.numFrames;
    const nB = BODY_BONES.length;
    const count = nF * 3 + nB * nF * 4;
    const arr = new Int16Array(count);
    let ptr = 0;
    for (let f = 0; f < nF; f++) {
      arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(c.hips[f][0] * 4000)));
      arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(c.hips[f][1] * 4000)));
      arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(c.hips[f][2] * 4000)));
    }
    for (let b = 0; b < nB; b++) {
      for (let f = 0; f < nF; f++) {
        const q = c.quats[f][b];
        arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(q[0] * 32767)));
        arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(q[1] * 32767)));
        arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(q[2] * 32767)));
        arr[ptr++] = Math.max(-32767, Math.min(32767, Math.round(q[3] * 32767)));
      }
    }
    meta.genders[gKey][clipId] = {
      duration: c.duration,
      frames: nF,
      offset: totalInt16, // index in Int16Array
    };
    chunks.push(Buffer.from(arr.buffer));
    totalInt16 += count;
  }
}

const outBin = path.join(GAME_DIR, 'src/assets/do-mac/mocap_vu_khi.bin');
const outJson = path.join(GAME_DIR, 'src/assets/do-mac/mocap_vu_khi.json');
const finalBuf = Buffer.concat(chunks);
fs.writeFileSync(outBin, finalBuf);
fs.writeFileSync(outJson, JSON.stringify(meta, null, 2));

console.log(`SUCCESS! Wrote ${outBin} (${(finalBuf.byteLength / 1024).toFixed(1)} KB) & ${outJson} with ${CLIP_SPECS.length} studio clips x 2 genders!`);

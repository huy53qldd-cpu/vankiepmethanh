// src/vfx/effects/ds_kh_skill.js
// Khien dong (Dau si) - BAM, DUY TRI (100 / 5000 / 200 ms; budget 10 / 24 / 48):
// - 3 tam khien dong tron Dong Son co khoi 3D (num dong noi giua, sao 12 canh noi, 8 dinh tan, vanh ri dong xanh),
//   xoay cham quanh than ngang nguc (~1.0 m), cach than ~1.0 m. Tu dung monPhu('ds_kh') ngay khi co model GLB.
// - Tam khien di qua phia camera tu giam opacity con ~0.28 de luon thay ro nhan vat.
// - Khi bi danh (onPhase('burst') goi lai): tam khien gan huong don nhat loe sang va bung gon song mau hanh, khong phat lai tu dau.
// - Het gio (fade): 3 khien vo thanh cac manh dong 3D roi xuong dat.

import * as THREE from 'three';
import { monPhu } from '../../render/mon_phu.js';
import { createToeHat } from './_khoi/toe_hat.js';
import {
  createWeapon3DMaterial,
  SHIELD_RIPPLE_FRAG
} from '../shaders/vu_khi_phu_shaders.js';

const SHARD_COUNTS = { low: 9, mid: 18, high: 36 };
const HIT_SPARK_COUNTS = { low: 0, mid: 6, high: 12 };

let sharedShieldGeo = null;
let sharedShard3DGeo = null;
let sharedRippleGeo = null;
let sharedRippleMat = null;
let sharedFootRingGeo = null;
let sharedFootRingMat = null;

// Tu dung khien dong Dong Son 3D (< 480 mat):
// Tam o (0,0,0), mat loi huong +Z, duong kinh 0.88 m (ban kinh 0.44 m), day khoi ~0.14 m
function getDongSonShieldGeometry() {
  if (sharedShieldGeo) return sharedShieldGeo;

  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  function addTri(ax, ay, az, bx, by, bz, cx, cy, cz, cA, cB, cC) {
    vA.set(ax, ay, az);
    vB.set(bx, by, bz);
    vC.set(cx, cy, cz);
    cb.subVectors(vC, vB);
    ab.subVectors(vA, vB);
    cb.cross(ab);
    if (cb.lengthSq() > 1e-10) cb.normalize();
    else cb.set(0, 0, 1);

    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    normals.push(cb.x, cb.y, cb.z, cb.x, cb.y, cb.z, cb.x, cb.y, cb.z);
    uvs.push(ax / 0.88 + 0.5, ay / 0.88 + 0.5, bx / 0.88 + 0.5, by / 0.88 + 0.5, cx / 0.88 + 0.5, cy / 0.88 + 0.5);
    colors.push(cA[0], cA[1], cA[2], cB[0], cB[1], cB[2], cC[0], cC[1], cC[2]);
  }

  const cBossGold = [0.76, 0.60, 0.34];
  const cBronzeMid = [0.56, 0.44, 0.25];
  const cBronzeDark = [0.36, 0.28, 0.16];
  const cPatina = [0.25, 0.48, 0.39];
  const cRimGold = [0.66, 0.52, 0.29];

  // 1. Vom khien tron xoay quanh truc Z: 9 vong profile x 24lat = 8 * 24 * 2 = 384 mat
  // (ket hop num giua, mat loi, go noi vanh ngoai va mat lom phia sau)
  const profile = [
    { r: 0.000, z: 0.142, col: cBossGold },
    { r: 0.068, z: 0.124, col: cBossGold },
    { r: 0.098, z: 0.088, col: cBronzeDark },
    { r: 0.205, z: 0.076, col: cBronzeMid },
    { r: 0.345, z: 0.048, col: cBronzeMid },
    { r: 0.408, z: 0.026, col: cPatina },
    { r: 0.428, z: 0.040, col: cRimGold },
    { r: 0.442, z: 0.012, col: cRimGold },
    { r: 0.420, z: -0.020, col: cBronzeDark },
    { r: 0.060, z: 0.035, col: cBronzeDark }
  ];
  const segs = 24;
  for (let p = 0; p < profile.length - 1; p++) {
    const p0 = profile[p];
    const p1 = profile[p + 1];
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2;
      const a1 = ((s + 1) / segs) * Math.PI * 2;
      const x00 = Math.cos(a0) * p0.r, y00 = Math.sin(a0) * p0.r;
      const x10 = Math.cos(a1) * p0.r, y10 = Math.sin(a1) * p0.r;
      const x01 = Math.cos(a0) * p1.r, y01 = Math.sin(a0) * p1.r;
      const x11 = Math.cos(a1) * p1.r, y11 = Math.sin(a1) * p1.r;
      if (p0.r < 0.0001) {
        addTri(0, 0, p0.z, x01, y01, p1.z, x11, y11, p1.z, p0.col, p1.col, p1.col);
      } else {
        addTri(x00, y00, p0.z, x01, y01, p1.z, x11, y11, p1.z, p0.col, p1.col, p1.col);
        addTri(x00, y00, p0.z, x11, y11, p1.z, x10, y10, p0.z, p0.col, p1.col, p0.col);
      }
    }
  }

  // 2. Ngoi sao mat troi Dong Son 12 canh noi 3D (12 canh x 2 mat = 24 mat)
  const starRays = 12;
  for (let i = 0; i < starRays; i++) {
    const aMid = (i / starRays) * Math.PI * 2;
    const aL = aMid - 0.145;
    const aR = aMid + 0.145;
    const rBase = 0.095;
    const rTip = 0.192;
    const zBase = 0.088;
    const zSpine = 0.108;
    const zTip = 0.082;

    const lx = Math.cos(aL) * rBase, ly = Math.sin(aL) * rBase;
    const rx = Math.cos(aR) * rBase, ry = Math.sin(aR) * rBase;
    const mx = Math.cos(aMid) * (rBase * 1.05), my = Math.sin(aMid) * (rBase * 1.05);
    const tx = Math.cos(aMid) * rTip, ty = Math.sin(aMid) * rTip;

    addTri(mx, my, zSpine, lx, ly, zBase, tx, ty, zTip, cBossGold, cBronzeDark, cBossGold);
    addTri(mx, my, zSpine, tx, ty, zTip, rx, ry, zBase, cBossGold, cBossGold, cBronzeDark);
  }

  // 3. 8 dinh tan dong noi quanh vanh ngoai (8 x 5 mat chop = 40 mat)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(ang) * 0.382;
    const cy = Math.sin(ang) * 0.382;
    const cz = 0.036;
    const rr = 0.020;
    const rzTop = cz + 0.022;
    for (let k = 0; k < 5; k++) {
      const b0 = (k / 5) * Math.PI * 2;
      const b1 = ((k + 1) / 5) * Math.PI * 2;
      addTri(
        cx, cy, rzTop,
        cx + Math.cos(b0) * rr, cy + Math.sin(b0) * rr, cz,
        cx + Math.cos(b1) * rr, cy + Math.sin(b1) * rr, cz,
        cBossGold, cBronzeDark, cBronzeDark
      );
    }
  }

  // 4. Quai cam tay bang dong o mat sau khien (6 mat)
  const hw = 0.032, hh = 0.13, hz0 = 0.02, hz1 = -0.045;
  addTri(-hw, -hh, hz0, -hw, -hh, hz1, hw, -hh, hz1, cBronzeDark, cBronzeMid, cBronzeMid);
  addTri(-hw, -hh, hz1, -hw, hh, hz1, hw, hh, hz1, cBronzeMid, cBronzeMid, cBronzeMid);
  addTri(-hw, -hh, hz1, hw, hh, hz1, hw, -hh, hz1, cBronzeMid, cBronzeMid, cBronzeMid);
  addTri(-hw, hh, hz1, -hw, hh, hz0, hw, hh, hz1, cBronzeMid, cBronzeDark, cBronzeMid);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  sharedShieldGeo = geo;
  return sharedShieldGeo;
}

// Manh dong 3D day co 2 mat (manh vo khien to ro ~0.25m) de vo roi xuong khi het gio (8 tam giac / manh)
function getBronzeShard3DGeometry() {
  if (sharedShard3DGeo) return sharedShard3DGeo;
  const geo = new THREE.ConeGeometry(0.24, 0.065, 4);
  geo.rotateX(Math.PI / 2);
  // Them aColor mau dong co + ri dong xanh
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const t = (i % 3) * 0.35;
    cols[i * 3] = 0.42 + t * 0.32;
    cols[i * 3 + 1] = 0.50 + t * 0.10;
    cols[i * 3 + 2] = 0.30 - t * 0.05;
  }
  geo.setAttribute('aColor', new THREE.BufferAttribute(cols, 3));
  sharedShard3DGeo = geo;
  return sharedShard3DGeo;
}

function getRippleGeometry() {
  if (sharedRippleGeo) return sharedRippleGeo;
  sharedRippleGeo = new THREE.PlaneGeometry(1.5, 1.5);
  return sharedRippleGeo;
}

function getRippleBaseMaterial() {
  if (sharedRippleMat) return sharedRippleMat;
  sharedRippleMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: SHIELD_RIPPLE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedRippleMat;
}

function getFootRingGeometry() {
  if (sharedFootRingGeo) return sharedFootRingGeo;
  const geo = new THREE.PlaneGeometry(2.2, 2.2);
  geo.rotateX(-Math.PI / 2);
  sharedFootRingGeo = geo;
  return sharedFootRingGeo;
}

function getFootRingBaseMaterial() {
  if (sharedFootRingMat) return sharedFootRingMat;
  sharedFootRingMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uPrimary;',
      'uniform vec3 uSecondary;',
      'uniform float uRot;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  if (r > 1.0 || r < 0.72) discard;',
      '  float ang = atan(p.y, p.x) - uRot;',
      '  float line = smoothstep(0.89, 0.925, r) * (1.0 - smoothstep(0.945, 0.98, r));',
      '  float node3 = pow(0.5 + 0.5 * cos(ang * 3.0), 4.0) * smoothstep(0.82, 0.90, r) * (1.0 - smoothstep(0.95, 1.0, r));',
      '  float alpha = (line * 0.55 + node3 * 0.65) * uOpacity;',
      '  if (alpha < 0.008) discard;',
      '  vec3 col = mix(uSecondary, uPrimary, node3);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uRot: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedFootRingMat;
}

// Dinh tam va ty le neu sau nay monPhu('ds_kh') co GLB that (day y = 0)
let cachedModelInfo = null;
function resolveShieldModel() {
  const m = monPhu('ds_kh');
  if (!m) return null;
  if (!cachedModelInfo || cachedModelInfo.raw !== m.geometry) {
    m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox;
    const h = Math.max(0.05, bb.max.y - bb.min.y);
    const scale = 0.88 / h;
    const centerY = (bb.min.y + bb.max.y) * 0.5;
    cachedModelInfo = { raw: m.geometry, map: m.map, scale, offsetY: -centerY * scale };
  }
  return cachedModelInfo;
}

export default {
  id: 'ds_kh_skill',
  budget: { low: 10, mid: 24, high: 48 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const palette = ctx.palette;
    const orbitRadius = Math.max(0.95, Math.min(1.12, (ctx.radius || 1.2) * 0.85)); // ~1.02 m quanh than
    const timing = ctx.timing || { charge: 100, burst: 5000, fade: 200 };

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    const modelInfo = resolveShieldModel();
    const shieldGeo = modelInfo ? modelInfo.raw : getDongSonShieldGeometry();

    // 3 tam khien dong 3D (moi tam co material rieng de dieu chinh do trong suot khi di qua phia camera)
    const shields = [];
    for (let i = 0; i < 3; i++) {
      const mat = createWeapon3DMaterial({
        map: modelInfo ? modelInfo.map : null,
        useVertColor: !modelInfo,
        shieldPattern: !modelInfo,
        palette,
        rimPower: 2.3,
        rimStrength: 0.72,
        metallic: 0.72
      });
      const pivot = new THREE.Group();
      const mesh = new THREE.Mesh(shieldGeo, mat);
      if (modelInfo) {
        mesh.scale.setScalar(modelInfo.scale);
        mesh.position.y = modelInfo.offsetY;
      }
      mesh.renderOrder = 12;
      pivot.add(mesh);
      root.add(pivot);
      shields.push({
        pivot,
        mesh,
        mat,
        baseAngle: (i / 3) * Math.PI * 2,
        curAngle: (i / 3) * Math.PI * 2,
        hitRecoil: 0
      });
    }

    // Vong chan manh duoi dat noi quy dao 3 khien (rat manh, khong che san)
    const footMat = getFootRingBaseMaterial().clone();
    footMat.uniforms.uPrimary.value.copy(palette.primary);
    footMat.uniforms.uSecondary.value.copy(palette.secondary);
    const footMesh = new THREE.Mesh(getFootRingGeometry(), footMat);
    footMesh.position.y = 0.03;
    footMesh.scale.set(orbitRadius, 1, orbitRadius);
    footMesh.renderOrder = 4;
    root.add(footMesh);

    // Gon song mau hanh bung tren mat tam khien gan nhat khi do don (onPhase 'burst' goi lai)
    const rippleMat = getRippleBaseMaterial().clone();
    rippleMat.uniforms.uPrimary.value.copy(palette.primary);
    rippleMat.uniforms.uSecondary.value.copy(palette.secondary);
    rippleMat.uniforms.uGlow.value.copy(palette.glow);
    const rippleMesh = new THREE.Mesh(getRippleGeometry(), rippleMat);
    rippleMesh.visible = false;
    rippleMesh.renderOrder = 18;
    root.add(rippleMesh);

    // Manh dong 3D vo roi xuong dat khi het gio (fade)
    const shardCount = SHARD_COUNTS[quality] || SHARD_COUNTS.mid;
    const shardMat = createWeapon3DMaterial({
      useVertColor: true,
      palette,
      rimPower: 2.0,
      rimStrength: 0.85,
      metallic: 0.7
    });
    const shardMesh = new THREE.InstancedMesh(getBronzeShard3DGeometry(), shardMat, shardCount);
    shardMesh.visible = false;
    shardMesh.frustumCulled = false;
    shardMesh.renderOrder = 15;
    root.add(shardMesh);

    const shardState = [];
    for (let i = 0; i < shardCount; i++) {
      shardState.push({
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        scale: 0.75 + (i % 4) * 0.22
      });
    }

    const dummy = new THREE.Object3D();
    const tmpSparkPos = new THREE.Vector3();
    const tmpSparkDir = new THREE.Vector3();

    let hitSparks = null;
    let activeShieldHit = -1;
    let hitPulse = 0;
    let burstEntered = false;
    let shatterSpawned = false;
    let totalSec = 0;
    let phaseMs = 0;
    let done = false;
    let disposed = false;

    const chestY = 0.98;
    const rotSpeed = 0.92; // xoay cham dinh dac quanh than

    function triggerShieldBlock() {
      // Chon tam khien dang o phia truoc huong mat nhan vat (ctx.direction) nhat
      const dir = ctx.direction;
      const fx = dir ? dir.x : 0;
      const fz = dir ? dir.z : 1;
      let bestIdx = 0;
      let bestDot = -2;
      for (let i = 0; i < 3; i++) {
        const ang = shields[i].curAngle;
        const d = Math.sin(ang) * fx + Math.cos(ang) * fz;
        if (d > bestDot) {
          bestDot = d;
          bestIdx = i;
        }
      }
      activeShieldHit = bestIdx;
      hitPulse = 1.0;
      shields[bestIdx].hitRecoil = 1.0;
      rippleMesh.visible = true;

      const spCount = HIT_SPARK_COUNTS[quality] || 0;
      if (spCount > 0) {
        if (hitSparks) hitSparks.dispose();
        const ang = shields[bestIdx].curAngle;
        tmpSparkPos.set(
          ctx.origin.x + Math.sin(ang) * (orbitRadius + 0.06),
          ctx.origin.y + chestY,
          ctx.origin.z + Math.cos(ang) * (orbitRadius + 0.06)
        );
        tmpSparkDir.set(Math.sin(ang), 0.25, Math.cos(ang)).normalize();
        hitSparks = createToeHat(scene, {
          origin: tmpSparkPos,
          direction: tmpSparkDir,
          count: spCount,
          spreadAngle: 75,
          verticalSpread: 55,
          speedMin: 2.5,
          speedMax: 5.8,
          gravity: 8.5,
          drag: 2.2,
          sizeMin: 0.045,
          sizeMax: 0.09,
          stretch: 2.4,
          lifeMin: 0.12,
          lifeMax: 0.24,
          coreColor: palette.glow,
          color: palette.primary,
          spawnRadius: 0.14
        });
      }
    }

    function spawnShatterShards() {
      if (shatterSpawned) return;
      shatterSpawned = true;
      for (let i = 0; i < 3; i++) shields[i].pivot.visible = false;
      rippleMesh.visible = false;
      shardMesh.visible = true;
      shardMat.uniforms.uFlash.value = 0.55;

      const perShield = Math.max(1, Math.floor(shardCount / 3));
      for (let i = 0; i < shardCount; i++) {
        const sIdx = Math.min(2, Math.floor(i / perShield));
        const localIdx = i % perShield;
        const sh = shields[sIdx];
        const ang = sh.curAngle;
        const sx = Math.sin(ang) * orbitRadius;
        const sz = Math.cos(ang) * orbitRadius;
        // Phan bo manh vo tren mat tron cua tam khien do
        const diskA = (localIdx / perShield) * Math.PI * 2 + sIdx * 0.7;
        const diskR = 0.14 + ((localIdx * 37) % 10) * 0.028;
        const tangX = Math.cos(ang);
        const tangZ = -Math.sin(ang);

        const st = shardState[i];
        st.x = sx + tangX * Math.cos(diskA) * diskR;
        st.y = chestY + Math.sin(diskA) * diskR;
        st.z = sz + tangZ * Math.cos(diskA) * diskR;

        // Vang nhe ra ngoai va roi nhanh xuong dat trong 200 ms fade
        const outSpd = 1.1 + ((i * 19) % 7) * 0.22;
        st.vx = Math.sin(ang) * outSpd + tangX * Math.cos(diskA) * 1.4;
        st.vy = -1.6 - ((i * 13) % 5) * 0.55 + Math.sin(diskA) * 0.8;
        st.vz = Math.cos(ang) * outSpd + tangZ * Math.cos(diskA) * 1.4;

        st.rx = diskA;
        st.ry = ang;
        st.rz = i * 0.5;
        st.vrx = 7.5 * (i % 2 === 0 ? 1 : -1);
        st.vry = 5.0 * (i % 3 === 0 ? 1 : -1);
        st.vrz = 8.2;

        // Ghi ngay ma tran ban dau de khung hinh dau tien cua fade khong bi gom ve (0,0,0)
        dummy.position.set(st.x, st.y, st.z);
        dummy.rotation.set(st.rx, st.ry, st.rz);
        dummy.scale.setScalar(st.scale);
        dummy.updateMatrix();
        shardMesh.setMatrixAt(i, dummy.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    }

    function updateShieldOrbits(phase, chargeNorm) {
      for (let i = 0; i < 3; i++) {
        const sh = shields[i];
        const ang = sh.baseAngle + totalSec * rotSpeed;
        sh.curAngle = ang;

        sh.hitRecoil = Math.max(0, sh.hitRecoil - 0.06);
        let r = orbitRadius - sh.hitRecoil * 0.14;
        let y = chestY + Math.sin(totalSec * 2.4 + i * 2.09) * 0.035;
        let scale = 1.0;

        if (phase === 'charge') {
          const ease = 1.0 - Math.pow(1.0 - chargeNorm, 2.2);
          r = orbitRadius * (0.48 + 0.52 * ease);
          y = chestY - (1.0 - ease) * 0.22;
          scale = 0.55 + 0.45 * ease;
        }

        const px = Math.sin(ang) * r;
        const pz = Math.cos(ang) * r;
        sh.pivot.position.set(px, y, pz);
        // Quay mat loi (+Z) cua khien huong ra ngoai va ngua nhe -13 do de camera tren cao thay ro ngoi sao Dong Son
        sh.pivot.rotation.order = 'YXZ';
        sh.pivot.rotation.y = ang;
        sh.pivot.rotation.x = -0.23;
        sh.pivot.scale.setScalar(scale);

        // Tam khien o phia camera (+X, +Z) phai trong hon (~0.28) de khong che nhan vat
        const camAlign = (px * 0.70710678 + pz * 0.70710678) / Math.max(0.01, r);
        const frontMask = THREE.MathUtils.smoothstep(camAlign, 0.08, 0.72);
        const baseAlpha = phase === 'charge' ? chargeNorm : 1.0;
        const targetOpacity = THREE.MathUtils.lerp(0.96, 0.28, frontMask) * baseAlpha;

        sh.mat.uniforms.uOpacity.value = Math.min(1.0, targetOpacity + sh.hitRecoil * 0.35);
        sh.mat.uniforms.uFlash.value = sh.hitRecoil * 0.95;
        sh.mat.depthWrite = frontMask < 0.25 && baseAlpha > 0.85;
        sh.mesh.renderOrder = frontMask > 0.25 ? 16 : 12;
      }

      if (rippleMesh.visible && activeShieldHit >= 0) {
        const sh = shields[activeShieldHit];
        const ang = sh.curAngle;
        const prog = 1.0 - hitPulse;
        rippleMesh.position.set(
          sh.pivot.position.x + Math.sin(ang) * 0.11,
          sh.pivot.position.y,
          sh.pivot.position.z + Math.cos(ang) * 0.11
        );
        rippleMesh.rotation.order = 'YXZ';
        rippleMesh.rotation.y = ang;
        rippleMesh.rotation.x = -0.23;
        const rs = 0.62 + prog * 0.62;
        rippleMesh.scale.set(rs, rs, 1);
        rippleMat.uniforms.uProgress.value = prog;
        rippleMat.uniforms.uOpacity.value = hitPulse * 0.92;
      }
    }

    return {
      onPhase(phase) {
        phaseMs = 0;
        if (phase === 'burst') {
          done = false;
          if (burstEntered) {
            triggerShieldBlock();
            return { shake: 0.08 };
          }
          burstEntered = true;
          // Loe nhe gon song khoi dong luc 3 khien vua lap xong the phong thu
          activeShieldHit = 0;
          hitPulse = 0.75;
          rippleMesh.visible = true;
        } else if (phase === 'fade') {
          spawnShatterShards();
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        // BAM: doc lai ctx.origin song moi khung hinh
        root.position.copy(ctx.origin);

        totalSec += dt;
        phaseMs += dt * 1000;
        if (hitPulse > 0) {
          hitPulse = Math.max(0, hitPulse - dt * 2.8);
          if (hitPulse <= 0.001) rippleMesh.visible = false;
        }

        footMat.uniforms.uRot.value = totalSec * rotSpeed;

        if (phase === 'charge') {
          const ct = Math.min(1.0, phaseMs / Math.max(1, timing.charge));
          footMat.uniforms.uOpacity.value = ct * 0.42;
          updateShieldOrbits('charge', ct);
        } else if (phase === 'burst') {
          footMat.uniforms.uOpacity.value = 0.42;
          updateShieldOrbits('burst', 1.0);
        } else if (phase === 'fade') {
          spawnShatterShards();
          const ft = Math.min(1.0, phaseMs / Math.max(1, timing.fade));
          footMat.uniforms.uOpacity.value = (1.0 - ft) * 0.42;
          shardMat.uniforms.uFlash.value = Math.max(0, 0.55 * (1.0 - ft * 2.0));
          shardMat.uniforms.uOpacity.value = 1.0 - ft * ft * 0.75;

          const gravity = 24.0;
          for (let i = 0; i < shardCount; i++) {
            const st = shardState[i];
            st.vy -= gravity * dt;
            st.x += st.vx * dt;
            st.y += st.vy * dt;
            st.z += st.vz * dt;
            if (st.y < 0.04) {
              st.y = 0.04;
              st.vy *= -0.25;
              st.vx *= 0.65;
              st.vz *= 0.65;
            }
            st.rx += st.vrx * dt;
            st.ry += st.vry * dt;
            st.rz += st.vrz * dt;

            dummy.position.set(st.x, st.y, st.z);
            dummy.rotation.set(st.rx, st.ry, st.rz);
            const s = st.scale * (1.0 - ft * 0.25);
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            shardMesh.setMatrixAt(i, dummy.matrix);
          }
          shardMesh.instanceMatrix.needsUpdate = true;

          if (ft >= 1.0) {
            done = true;
          }
        }

        if (hitSparks) hitSparks.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        shardMesh.dispose();
        shardMat.dispose();
        footMat.dispose();
        rippleMat.dispose();
        for (let i = 0; i < 3; i++) {
          shields[i].mat.dispose();
        }
        if (hitSparks) {
          hitSparks.dispose();
          hitSparks = null;
        }
      }
    };
  }
};

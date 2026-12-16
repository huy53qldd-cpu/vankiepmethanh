// src/vfx/effects/ds_dg_skill.js
// Dao gam (Dau si): lao toi quai gan nhat, dam 2 nhat cheo chu X trung dung moc sat thuong 0.12s va 0.30s.
// - Bong mo chien binh + vet gio lao tu targetPoint toi origin.
// - Con dao gam Dong Son 3D that (monPhu('ds_dg'), phong to ~2.9x, co hinh du phong < 220 mat) di dau moi nhat dam,
//   xoay mat luoi dong xanh ri va can quan day ve phia camera de nhan ra ngay trong 0.3 giay.
// - Hai vet dam chu X to hon than quai (~2.8m) va luon ve phia truoc than quai nho uDepthPull trong view-space.
// - Tia lua dong toe theo dung huong 2 nhat dam (tong hat 20 / 50 / 100 khop budget).

import * as THREE from 'three';
import { monPhu } from '../../render/mon_phu.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  FIXED_CAM_DIR,
  createWeapon3DMaterial,
  THRUST_SPEAR_VERT,
  THRUST_SPEAR_FRAG,
  DASH_GHOST_FRAG
} from '../shaders/vu_khi_phu_shaders.js';

const SPARKS_PER_HIT = { low: 10, mid: 25, high: 50 };
const CAM_RIGHT = new THREE.Vector3(0.70710678, 0, -0.70710678);

let sharedFallbackDaggerGeo = null;
let sharedThrustWakeGeo = null;
let sharedThrustWakeMat = null;
let sharedDashWindGeo = null;
let sharedDashWindMat = null;
let sharedGhostGeo = null;
let sharedGhostMat = null;
let sharedCrossFlashGeo = null;
let sharedCrossFlashMat = null;

// Geometry du phong (< 220 mat) dung khi monPhu('ds_dg') chua nap xong:
// day can y = 0, mui dao y = 0.40 m, mat phang luoi huong +/-Z, rong luoi theo X
function getFallbackDaggerGeometry() {
  if (sharedFallbackDaggerGeo) return sharedFallbackDaggerGeo;

  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, colA, colB, colC) {
    vA.set(ax, ay, az);
    vB.set(bx, by, bz);
    vC.set(cx, cy, cz);
    cb.subVectors(vC, vB);
    ab.subVectors(vA, vB);
    cb.cross(ab).normalize();
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    normals.push(cb.x, cb.y, cb.z, cb.x, cb.y, cb.z, cb.x, cb.y, cb.z);
    uvs.push(0, 0, 1, 0, 0.5, 1);
    colors.push(
      colA[0], colA[1], colA[2],
      colB[0], colB[1], colB[2],
      colC[0], colC[1], colC[2]
    );
  }

  function pushRingTube(rings, segs) {
    for (let r = 0; r < rings.length - 1; r++) {
      const r0 = rings[r];
      const r1 = rings[r + 1];
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = [c0 * r0.rx, r0.y, s0 * r0.rz];
        const p10 = [c1 * r0.rx, r0.y, s1 * r0.rz];
        const p01 = [c0 * r1.rx, r1.y, s0 * r1.rz];
        const p11 = [c1 * r1.rx, r1.y, s1 * r1.rz];
        pushTri(p00[0], p00[1], p00[2], p01[0], p01[1], p01[2], p11[0], p11[1], p11[2], r0.col, r1.col, r1.col);
        pushTri(p00[0], p00[1], p00[2], p11[0], p11[1], p11[2], p10[0], p10[1], p10[2], r0.col, r1.col, r0.col);
      }
    }
  }

  const cBronze = [0.58, 0.46, 0.25];
  const cBronzeDark = [0.38, 0.30, 0.16];
  const cRattan = [0.64, 0.47, 0.24];
  const cBlueCloth = [0.22, 0.28, 0.38];
  const cPatina = [0.28, 0.54, 0.44];
  const cRidge = [0.72, 0.58, 0.34];

  // Chuoi dong + can quan day may + dai vai xanh + chan tay dong (10 canh x 8 tang = 160 tam giac)
  pushRingTube([
    { y: 0.000, rx: 0.004, rz: 0.004, col: cBronzeDark },
    { y: 0.012, rx: 0.036, rz: 0.024, col: cBronze },
    { y: 0.026, rx: 0.022, rz: 0.016, col: cRattan },
    { y: 0.058, rx: 0.023, rz: 0.017, col: cRattan },
    { y: 0.062, rx: 0.025, rz: 0.018, col: cBlueCloth },
    { y: 0.102, rx: 0.025, rz: 0.018, col: cBlueCloth },
    { y: 0.106, rx: 0.024, rz: 0.017, col: cRattan },
    { y: 0.138, rx: 0.026, rz: 0.018, col: cRattan },
    { y: 0.148, rx: 0.058, rz: 0.022, col: cBronze },
    { y: 0.164, rx: 0.052, rz: 0.019, col: cBronzeDark }
  ], 10);

  // Luoi dao hinh thoi co song giua sang va mep ri dong xanh (4 canh x 4 tang = 32 tam giac)
  const bladeLevels = [
    { y: 0.164, w: 0.044, t: 0.017 },
    { y: 0.245, w: 0.048, t: 0.015 },
    { y: 0.325, w: 0.035, t: 0.011 },
    { y: 0.375, w: 0.016, t: 0.006 },
    { y: 0.400, w: 0.001, t: 0.001 }
  ];
  for (let i = 0; i < bladeLevels.length - 1; i++) {
    const b0 = bladeLevels[i];
    const b1 = bladeLevels[i + 1];
    const pts0 = [
      { x: 0, z: b0.t, col: cRidge },
      { x: b0.w, z: 0, col: cPatina },
      { x: 0, z: -b0.t, col: cRidge },
      { x: -b0.w, z: 0, col: cPatina }
    ];
    const pts1 = [
      { x: 0, z: b1.t, col: cRidge },
      { x: b1.w, z: 0, col: cPatina },
      { x: 0, z: -b1.t, col: cRidge },
      { x: -b1.w, z: 0, col: cPatina }
    ];
    for (let s = 0; s < 4; s++) {
      const sn = (s + 1) % 4;
      pushTri(
        pts0[s].x, b0.y, pts0[s].z,
        pts1[s].x, b1.y, pts1[s].z,
        pts1[sn].x, b1.y, pts1[sn].z,
        pts0[s].col, pts1[s].col, pts1[sn].col
      );
      pushTri(
        pts0[s].x, b0.y, pts0[s].z,
        pts1[sn].x, b1.y, pts1[sn].z,
        pts0[sn].x, b0.y, pts0[sn].z,
        pts0[s].col, pts1[sn].col, pts0[sn].col
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  sharedFallbackDaggerGeo = geo;
  return sharedFallbackDaggerGeo;
}

function getThrustWakeGeometry() {
  if (sharedThrustWakeGeo) return sharedThrustWakeGeo;
  // Dai vet dam dai 1.0 don vi (se scale theo chieu dai nhat dam ~2.85m), tam o y = 0.5
  const geo = new THREE.PlaneGeometry(0.62, 1.0, 1, 8);
  sharedThrustWakeGeo = geo;
  return sharedThrustWakeGeo;
}

function getThrustWakeBaseMaterial() {
  if (sharedThrustWakeMat) return sharedThrustWakeMat;
  sharedThrustWakeMat = new THREE.ShaderMaterial({
    vertexShader: THRUST_SPEAR_VERT,
    fragmentShader: THRUST_SPEAR_FRAG,
    uniforms: {
      uDepthPull: { value: 0.84 },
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
  return sharedThrustWakeMat;
}

function getDashWindGeometry() {
  if (sharedDashWindGeo) return sharedDashWindGeo;
  // Vet gio lao tren san & ngang hong: truc Y cua Plane huong doc theo duong lao
  const geo = new THREE.PlaneGeometry(0.95, 1.0, 1, 6);
  geo.rotateX(-Math.PI / 2);
  sharedDashWindGeo = geo;
  return sharedDashWindGeo;
}

function getDashWindBaseMaterial() {
  if (sharedDashWindMat) return sharedDashWindMat;
  sharedDashWindMat = new THREE.ShaderMaterial({
    vertexShader: THRUST_SPEAR_VERT,
    fragmentShader: [
      'uniform vec3 uPrimary;',
      'uniform vec3 uSecondary;',
      'uniform float uProgress;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  float y = vUv.y;',
      '  float x = (vUv.x - 0.5) * 2.0;',
      '  float lane1 = 1.0 - smoothstep(0.02, 0.14, abs(abs(x) - 0.52));',
      '  float lane2 = 1.0 - smoothstep(0.0, 0.22, abs(x));',
      '  float sweep = smoothstep(max(0.0, uProgress - 0.65), min(1.0, uProgress + 0.15), y);',
      '  float ends = smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.84, 1.0, y));',
      '  float alpha = clamp((lane1 * 0.72 + lane2 * 0.55) * sweep * ends, 0.0, 1.0) * uOpacity;',
      '  if (alpha < 0.01) discard;',
      '  vec3 col = mix(uSecondary, uPrimary, lane2 * 0.65 + y * 0.35);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uDepthPull: { value: 0.96 },
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedDashWindMat;
}

function getGhostGeometry() {
  if (sharedGhostGeo) return sharedGhostGeo;
  const geo = new THREE.PlaneGeometry(1.15, 1.55);
  geo.translate(0, 0.78, 0);
  sharedGhostGeo = geo;
  return sharedGhostGeo;
}

function getGhostBaseMaterial() {
  if (sharedGhostMat) return sharedGhostMat;
  sharedGhostMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: DASH_GHOST_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedGhostMat;
}

function getCrossFlashGeometry() {
  if (sharedCrossFlashGeo) return sharedCrossFlashGeo;
  sharedCrossFlashGeo = new THREE.PlaneGeometry(2.3, 2.3);
  return sharedCrossFlashGeo;
}

function getCrossFlashBaseMaterial() {
  if (sharedCrossFlashMat) return sharedCrossFlashMat;
  sharedCrossFlashMat = new THREE.ShaderMaterial({
    vertexShader: THRUST_SPEAR_VERT,
    fragmentShader: [
      'uniform vec3 uPrimary;',
      'uniform vec3 uGlow;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float d = length(p);',
      '  float arm1 = (1.0 - smoothstep(0.0, 0.075, abs(p.x * 0.62 + p.y * 0.78))) * (1.0 - smoothstep(0.35, 0.98, d));',
      '  float arm2 = (1.0 - smoothstep(0.0, 0.075, abs(p.x * 0.62 - p.y * 0.78))) * (1.0 - smoothstep(0.35, 0.98, d));',
      '  float core = 1.0 - smoothstep(0.0, 0.16, d);',
      '  float mask = clamp(max(arm1, arm2) * 0.85 + core * 0.65, 0.0, 1.0);',
      '  float alpha = mask * uOpacity;',
      '  if (alpha < 0.01) discard;',
      '  vec3 col = mix(uPrimary, uGlow, core * 0.75);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uDepthPull: { value: 0.82 },
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedCrossFlashMat;
}

// Dinh huong con dao 3D sao cho truc +Y (mui dao) chi dung theo thrustDir,
// va truc +Z (mat phang ban luoi dao) luon quay ve phia camera de thay ro hoa van & ri dong xanh
const _mBasis = new THREE.Matrix4();
const _xAxis = new THREE.Vector3();
const _yAxis = new THREE.Vector3();
const _zAxis = new THREE.Vector3();

function orientDaggerToCamera(obj, thrustDir) {
  _yAxis.copy(thrustDir).normalize();
  _zAxis.copy(FIXED_CAM_DIR);
  // Truc Z truc giao voi truc Y
  _zAxis.addScaledVector(_yAxis, -_zAxis.dot(_yAxis));
  if (_zAxis.lengthSq() < 0.0001) {
    _zAxis.set(0, 1, 0);
  } else {
    _zAxis.normalize();
  }
  _xAxis.crossVectors(_yAxis, _zAxis).normalize();
  _zAxis.crossVectors(_xAxis, _yAxis).normalize();
  _mBasis.makeBasis(_xAxis, _yAxis, _zAxis);
  obj.quaternion.setFromRotationMatrix(_mBasis);
}

export default {
  id: 'ds_dg_skill',
  budget: { low: 20, mid: 50, high: 100 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const palette = ctx.palette;
    const origin = ctx.origin.clone();
    const fwd = ctx.direction.clone().setY(0);
    if (fwd.lengthSq() < 0.0001) fwd.set(0, 0, 1);
    else fwd.normalize();

    const startPt = ctx.targetPoint ? ctx.targetPoint.clone() : origin.clone().addScaledVector(fwd, -2.5);
    const dashVec = new THREE.Vector3(origin.x - startPt.x, 0, origin.z - startPt.z);
    let dashLen = dashVec.length();
    if (dashLen < 0.6) {
      dashLen = 2.0;
      startPt.copy(origin).addScaledVector(fwd, -dashLen);
    }
    const dashYaw = Math.atan2(fwd.x, fwd.z);

    const timing = ctx.timing || { charge: 40, burst: 300, fade: 250 };
    const chargeSec = Math.max(0.01, timing.charge * 0.001);
    const fadeSec = Math.max(0.01, timing.fade * 0.001);

    // 1. Lop bong mo + vet gio keo tu targetPoint toi origin
    const windStopLen = Math.max(0.8, dashLen - 0.55);
    const windMat = getDashWindBaseMaterial().clone();
    windMat.uniforms.uPrimary.value.copy(palette.primary);
    windMat.uniforms.uSecondary.value.copy(palette.secondary);
    const windMesh = new THREE.Mesh(getDashWindGeometry(), windMat);
    windMesh.position.set(
      startPt.x + fwd.x * (windStopLen * 0.5),
      origin.y + 0.52,
      startPt.z + fwd.z * (windStopLen * 0.5)
    );
    windMesh.rotation.y = dashYaw;
    windMesh.scale.set(1.15, 1, windStopLen);
    windMesh.renderOrder = 10;
    scene.add(windMesh);

    const ghostCount = 2;
    const ghostMat = getGhostBaseMaterial().clone();
    ghostMat.uniforms.uPrimary.value.copy(palette.primary);
    ghostMat.uniforms.uSecondary.value.copy(palette.secondary);
    const ghostMesh = new THREE.InstancedMesh(getGhostGeometry(), ghostMat, ghostCount);
    ghostMesh.renderOrder = 11;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ghostCount; i++) {
      const frac = i === 0 ? 0.24 : 0.56;
      dummy.position.set(
        startPt.x + fwd.x * (windStopLen * frac),
        origin.y + 0.04,
        startPt.z + fwd.z * (windStopLen * frac)
      );
      faceFixedCamera(dummy, (fwd.dot(CAM_RIGHT) >= 0 ? -0.18 : 0.18));
      const gs = 0.86 + i * 0.12;
      dummy.scale.set(gs, gs, gs);
      dummy.updateMatrix();
      ghostMesh.setMatrixAt(i, dummy.matrix);
    }
    ghostMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostMesh);

    // 2. Hai con dao gam 3D phong to 2.9x (dai ~1.16m) di dau 2 nhat dam cheo chu X
    const model = monPhu('ds_dg');
    const daggerGeo = model ? model.geometry : getFallbackDaggerGeometry();
    const daggerScale = 2.9; // 0.40m * 2.9 = 1.16m

    const daggerMat1 = createWeapon3DMaterial({
      map: model ? model.map : null,
      useVertColor: !model,
      palette,
      depthPull: 0.83,
      rimPower: 2.1,
      rimStrength: 0.78,
      metallic: 0.65
    });
    const daggerMat2 = daggerMat1.clone();
    daggerMat2.uniforms = {
      ...THREE.UniformsUtils.clone(daggerMat1.uniforms),
      uMap: { value: model ? model.map : null }
    };

    const dagger1 = new THREE.Mesh(daggerGeo, daggerMat1);
    const dagger2 = new THREE.Mesh(daggerGeo, daggerMat2);
    dagger1.scale.setScalar(daggerScale);
    dagger2.scale.setScalar(daggerScale);
    dagger1.renderOrder = 24;
    dagger2.renderOrder = 25;
    dagger2.visible = false;
    scene.add(dagger1);
    scene.add(dagger2);

    // Tam chu X truoc nguc quai, rong 2.85 m to hon than quai
    const chest = new THREE.Vector3(origin.x, origin.y + 1.02, origin.z);
    const strokeLen = Math.max(2.75, (ctx.radius || 1.2) * 2.35);

    // Hai phuong dam tao chu X doi xung ro net tren man hinh camera cho moi huong lao fwd
    const dir1 = new THREE.Vector3()
      .addScaledVector(fwd, 0.36)
      .addScaledVector(CAM_RIGHT, -1.06)
      .add(new THREE.Vector3(0, -0.76, 0))
      .normalize();

    const dir2 = new THREE.Vector3()
      .addScaledVector(fwd, 0.36)
      .addScaledVector(CAM_RIGHT, 1.06)
      .add(new THREE.Vector3(0, -0.76, 0))
      .normalize();

    orientDaggerToCamera(dagger1, dir1);
    orientDaggerToCamera(dagger2, dir2);

    // 3. Hai dai vet dam chu X (luon ve phia truoc than quai nho uDepthPull = 0.84)
    const wakeMat1 = getThrustWakeBaseMaterial().clone();
    wakeMat1.uniforms.uPrimary.value.copy(palette.primary);
    wakeMat1.uniforms.uSecondary.value.copy(palette.secondary);
    wakeMat1.uniforms.uGlow.value.copy(palette.glow);
    const wakeMesh1 = new THREE.Mesh(getThrustWakeGeometry(), wakeMat1);
    wakeMesh1.position.copy(chest);
    orientDaggerToCamera(wakeMesh1, dir1);
    wakeMesh1.scale.set(1.08, strokeLen, 1);
    wakeMesh1.renderOrder = 22;
    wakeMesh1.visible = false;
    scene.add(wakeMesh1);

    const wakeMat2 = getThrustWakeBaseMaterial().clone();
    wakeMat2.uniforms.uPrimary.value.copy(palette.primary);
    wakeMat2.uniforms.uSecondary.value.copy(palette.secondary);
    wakeMat2.uniforms.uGlow.value.copy(palette.glow);
    const wakeMesh2 = new THREE.Mesh(getThrustWakeGeometry(), wakeMat2);
    wakeMesh2.position.copy(chest);
    orientDaggerToCamera(wakeMesh2, dir2);
    wakeMesh2.scale.set(1.08, strokeLen, 1);
    wakeMesh2.renderOrder = 23;
    wakeMesh2.visible = false;
    scene.add(wakeMesh2);

    // 4. Dau an giao diem chu X loe sang o 2 moc trung don (0.12s va 0.30s)
    const flashMat = getCrossFlashBaseMaterial().clone();
    flashMat.uniforms.uPrimary.value.copy(palette.primary);
    flashMat.uniforms.uGlow.value.copy(palette.glow);
    const flashMesh = new THREE.Mesh(getCrossFlashGeometry(), flashMat);
    flashMesh.position.copy(chest);
    faceFixedCamera(flashMesh, 0);
    flashMesh.renderOrder = 21;
    flashMesh.visible = false;
    scene.add(flashMesh);

    let sparks1 = null;
    let sparks2 = null;
    let hit1Triggered = false;
    let hit2Triggered = false;
    let totalSec = 0;
    let phaseSec = 0;
    let done = false;
    let disposed = false;

    const daggerLen = 0.40 * daggerScale; // ~1.16m: day can -> mui dao
    const start1 = chest.clone().addScaledVector(dir1, -strokeLen * 0.52);
    const end1 = chest.clone().addScaledVector(dir1, strokeLen * 0.50);
    const start2 = chest.clone().addScaledVector(dir2, -strokeLen * 0.52);
    const end2 = chest.clone().addScaledVector(dir2, strokeLen * 0.50);
    const tmpPos = new THREE.Vector3();

    // Dat vi tri dao theo vi tri mui dao tren duong dam (0..1)
    function placeDaggerByTip(mesh, start, end, dir, progress) {
      tmpPos.lerpVectors(start, end, progress);
      // Vi geometry dao co day can o y=0 va mui o y=0.40, lui goc mesh ve sau daggerLen de mui dao o dung tmpPos
      mesh.position.copy(tmpPos).addScaledVector(dir, -daggerLen);
    }

    placeDaggerByTip(dagger1, start1, end1, dir1, 0.12);

    // Moc sat thuong theo SubSkill.js: 0.12s va 0.30s tinh tu luc phat (ty le theo charge + burst)
    const totalActiveSec = Math.max(0.08, (timing.charge + timing.burst) * 0.001);
    const timeScale = totalActiveSec / 0.34;
    const hit1Sec = 0.12 * timeScale;
    const hit2Sec = 0.30 * timeScale;

    return {
      onPhase(phase) {
        phaseSec = 0;
        if (phase === 'charge') {
          // Hien ngay bong mo lao va con dao gam so 1 ngay tu khung dau tien (t = 0)
          windMat.uniforms.uProgress.value = 0.35;
          windMat.uniforms.uOpacity.value = 0.65;
          ghostMat.uniforms.uOpacity.value = 0.72;
          daggerMat1.uniforms.uOpacity.value = 0.85;
        } else if (phase === 'burst') {
          wakeMesh1.visible = true;
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        totalSec += dt;
        phaseSec += dt;

        // A. Bong mo & vet gio lao (0 -> 0.24s)
        const dashLife = 0.25 * timeScale;
        if (totalSec <= dashLife) {
          const dp = totalSec / dashLife;
          windMat.uniforms.uProgress.value = Math.min(1.0, dp * 1.45);
          windMat.uniforms.uOpacity.value = Math.sin(Math.min(1, dp) * Math.PI) * 0.82;
          ghostMat.uniforms.uOpacity.value = (1.0 - dp * dp) * 0.72;
        } else {
          windMesh.visible = false;
          ghostMesh.visible = false;
        }

        // B. Nhat dam 1: tu 0s -> dinh trung don hit1Sec (0.12s) -> giu du chan
        if (totalSec < chargeSec) {
          const cp = totalSec / chargeSec;
          placeDaggerByTip(dagger1, start1, end1, dir1, 0.14 - cp * 0.08);
          daggerMat1.uniforms.uOpacity.value = 0.55 + cp * 0.45;
          daggerMat1.uniforms.uFlash.value = cp * 0.35;
        } else {
          const t1 = (totalSec - chargeSec) / Math.max(0.03, (hit1Sec - chargeSec) * 1.35);
          const p1 = Math.min(1.0, Math.max(0, t1));
          const ease1 = 1.0 - Math.pow(1.0 - p1, 2.8);
          // Mui dao lao vut qua tam nguc quai dung luc hit1Sec, sau do truot cham o cuoi duong dam
          const drift1 = totalSec > hit1Sec ? Math.min(0.08, (totalSec - hit1Sec) * 0.22) : 0;
          placeDaggerByTip(dagger1, start1, end1, dir1, Math.min(1.04, 0.06 + ease1 * 0.90 + drift1));

          wakeMesh1.visible = true;
          const wakeAge1 = (totalSec - chargeSec) / Math.max(0.05, 0.26 * timeScale);
          wakeMat1.uniforms.uProgress.value = Math.min(1.3, wakeAge1);
          wakeMat1.uniforms.uOpacity.value = phase === 'fade'
            ? Math.max(0, (1.0 - phaseSec / fadeSec) * 0.55)
            : Math.max(0.38, 1.0 - Math.max(0, wakeAge1 - 0.65) * 0.85);
        }

        if (!hit1Triggered && totalSec >= hit1Sec) {
          hit1Triggered = true;
          daggerMat1.uniforms.uFlash.value = 0.85;
          flashMesh.visible = true;
          flashMat.uniforms.uOpacity.value = 0.72;
          sparks1 = createToeHat(scene, {
            origin: chest,
            direction: dir1,
            count: SPARKS_PER_HIT[quality] || SPARKS_PER_HIT.mid,
            spreadAngle: 36,
            verticalSpread: 26,
            speedMin: 4.5,
            speedMax: 9.8,
            gravity: 7.0,
            drag: 2.5,
            sizeMin: 0.05,
            sizeMax: 0.11,
            stretch: 3.1,
            lifeMin: 0.12,
            lifeMax: 0.26,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.18
          });
        }

        // C. Nhat dam 2: nap dao o 0.15s -> lao vut qua tam nguc quai dung hit2Sec (0.30s)
        const windup2Start = 0.15 * timeScale;
        const thrust2Start = 0.20 * timeScale;
        if (totalSec >= windup2Start) {
          dagger2.visible = true;
          if (totalSec < thrust2Start) {
            const wp = (totalSec - windup2Start) / Math.max(0.01, thrust2Start - windup2Start);
            placeDaggerByTip(dagger2, start2, end2, dir2, 0.14 - wp * 0.08);
            daggerMat2.uniforms.uOpacity.value = wp;
            daggerMat2.uniforms.uFlash.value = wp * 0.35;
          } else {
            const t2 = (totalSec - thrust2Start) / Math.max(0.03, (hit2Sec - thrust2Start) * 1.32);
            const p2 = Math.min(1.0, Math.max(0, t2));
            const ease2 = 1.0 - Math.pow(1.0 - p2, 2.8);
            const drift2 = totalSec > hit2Sec ? Math.min(0.08, (totalSec - hit2Sec) * 0.22) : 0;
            placeDaggerByTip(dagger2, start2, end2, dir2, Math.min(1.04, 0.06 + ease2 * 0.90 + drift2));
            daggerMat2.uniforms.uOpacity.value = 1.0;

            wakeMesh2.visible = true;
            const wakeAge2 = (totalSec - thrust2Start) / Math.max(0.05, 0.26 * timeScale);
            wakeMat2.uniforms.uProgress.value = Math.min(1.3, wakeAge2);
            wakeMat2.uniforms.uOpacity.value = phase === 'fade'
              ? Math.max(0, (1.0 - phaseSec / fadeSec) * 0.85)
              : Math.min(1.0, p2 * 3.5);
          }
        }

        if (!hit2Triggered && totalSec >= hit2Sec) {
          hit2Triggered = true;
          daggerMat2.uniforms.uFlash.value = 0.9;
          flashMesh.visible = true;
          flashMat.uniforms.uOpacity.value = 0.92;
          sparks2 = createToeHat(scene, {
            origin: chest,
            direction: dir2,
            count: SPARKS_PER_HIT[quality] || SPARKS_PER_HIT.mid,
            spreadAngle: 38,
            verticalSpread: 28,
            speedMin: 4.8,
            speedMax: 10.4,
            gravity: 7.0,
            drag: 2.4,
            sizeMin: 0.055,
            sizeMax: 0.115,
            stretch: 3.2,
            lifeMin: 0.13,
            lifeMax: 0.28,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.20
          });
        }

        // Giam dan do loe tren than dao & dau chu X
        daggerMat1.uniforms.uFlash.value = Math.max(0, daggerMat1.uniforms.uFlash.value - dt * 5.5);
        daggerMat2.uniforms.uFlash.value = Math.max(0, daggerMat2.uniforms.uFlash.value - dt * 5.5);
        if (flashMesh.visible) {
          flashMat.uniforms.uOpacity.value = Math.max(0, flashMat.uniforms.uOpacity.value - dt * 4.2);
          const fs = 0.92 + (1.0 - flashMat.uniforms.uOpacity.value) * 0.28;
          flashMesh.scale.set(fs, fs, 1);
        }

        // D. Nhip fade: hai con dao va vet chu X tan muot
        if (phase === 'fade') {
          const fp = Math.min(1.0, phaseSec / fadeSec);
          const fade1 = Math.max(0, 1.0 - fp * 1.35);
          const fade2 = Math.max(0, 1.0 - fp);
          daggerMat1.uniforms.uOpacity.value = fade1;
          daggerMat2.uniforms.uOpacity.value = fade2;
          dagger1.scale.setScalar(daggerScale * (1.0 - fp * 0.18));
          dagger2.scale.setScalar(daggerScale * (1.0 - fp * 0.12));
          if (fp >= 1.0 && (!sparks1 || sparks1.isFinished()) && (!sparks2 || sparks2.isFinished())) {
            done = true;
          }
        } else if (totalSec > hit1Sec + 0.14 * timeScale) {
          // Con dao 1 mo nhe khi con dao 2 dang cat ngang de con dao 2 noi bat nhat
          daggerMat1.uniforms.uOpacity.value = 0.72;
        }

        if (sparks1) sparks1.update(dt);
        if (sparks2) sparks2.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(windMesh);
        scene.remove(ghostMesh);
        scene.remove(dagger1);
        scene.remove(dagger2);
        scene.remove(wakeMesh1);
        scene.remove(wakeMesh2);
        scene.remove(flashMesh);
        ghostMesh.dispose();
        windMat.dispose();
        ghostMat.dispose();
        daggerMat1.dispose();
        daggerMat2.dispose();
        wakeMat1.dispose();
        wakeMat2.dispose();
        flashMat.dispose();
        if (sparks1) {
          sparks1.dispose();
          sparks1 = null;
        }
        if (sparks2) {
          sparks2.dispose();
          sparks2 = null;
        }
      }
    };
  }
};

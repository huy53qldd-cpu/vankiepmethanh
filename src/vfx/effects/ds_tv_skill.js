// src/vfx/effects/ds_tv_skill.js
// Tu va (Dau si) - (300 / 900 / 400 ms; budget 20 / 60 / 140):
// - Chiec tu va sung cong Dong Son 3D dai ~0.82 m (sung cong nga nau, dau thoi dong, 2 dai dong, vien mieng dong ri xanh,
//   2 khoen tron + quai day thung tet xanh cham) hien ro truoc mat nhan vat, mieng loe huong theo direction.
//   Tu dong dung monPhu('ds_tv') ngay khi co GLB that.
// - Hoi linh khi tu vao mieng loe (~1.5 m tren dat, phia truoc mat) trong nhip charge.
// - Cac vong song am DUNG DUNG phat ra tu mieng tu va bay doc theo direction tao non am thanh 3D.
// - Song tren mat dat MANH (khong chay trang, khong phu kin man hinh) chay tu mep 9 m VE tam, keo bui dat cuon vao chan.

import * as THREE from 'three';
import { monPhu } from '../../render/mon_phu.js';
import {
  createWeapon3DMaterial,
  SONIC_RING_FRAG
} from '../shaders/vu_khi_phu_shaders.js';

const DUST_COUNTS = { low: 16, mid: 48, high: 112 };
const BREATH_COUNTS = { low: 4, mid: 12, high: 28 };

let sharedHornGeo = null;
let sharedSonicGeo = null;
let sharedSonicMat = null;
let sharedGroundWaveGeo = null;
let sharedGroundWaveMat = null;
let sharedBreathFunnelGeo = null;
let sharedBreathFunnelMat = null;
let sharedDustPuffGeo = null;
let sharedDustPuffMat = null;

// Tu dung Tu va sung trau Dong Son 3D (< 560 mat):
// Truc doc theo +Z: dau thoi o (0, 0, 0) -> bung sung vong xuong -> mieng loe o (0, 0.04, 0.82), quai day vong phia tren +Y
function getTuVaHornGeometry() {
  if (sharedHornGeo) return sharedHornGeo;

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
    else cb.set(0, 1, 0);

    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    normals.push(cb.x, cb.y, cb.z, cb.x, cb.y, cb.z, cb.x, cb.y, cb.z);
    uvs.push(0, 0, 1, 0, 0.5, 1);
    colors.push(cA[0], cA[1], cA[2], cB[0], cB[1], cB[2], cC[0], cC[1], cC[2]);
  }

  const cBronze = [0.62, 0.49, 0.27];
  const cBronzeDark = [0.38, 0.30, 0.16];
  const cPatina = [0.26, 0.50, 0.41];
  const cHornDark = [0.24, 0.19, 0.14];
  const cHornMid = [0.52, 0.43, 0.30];
  const cHornIvory = [0.74, 0.64, 0.46];
  const cInside = [0.10, 0.08, 0.06];
  const cRope = [0.66, 0.51, 0.30];
  const cBlueWrap = [0.20, 0.27, 0.40];

  // Duong cong tam sung: t tu 0 (dau thoi) -> 1 (mieng loe), dai ~0.86 m, do vong chu U sau ro net nhu tu va.png
  function spineCenter(t) {
    const z = t * 0.86;
    // Dau thoi cao (+0.18), bung sung vong sau xuong (-0.23), mieng loe cong vuon len (+0.18)
    const y = 0.18 - Math.sin(t * Math.PI) * 0.41;
    return new THREE.Vector3(0, y, z);
  }

  // Cac tiet dien thon gon dung ty le sung trau tu va.png (18 tiet dien x 14 canh = 476 mat)
  const sections = [
    { t: 0.00, r: 0.030, col: cBronze },       // go dau thoi dong
    { t: 0.05, r: 0.023, col: cBronzeDark },
    { t: 0.11, r: 0.028, col: cBronze },
    { t: 0.12, r: 0.026, col: cHornDark },     // chop sung den
    { t: 0.23, r: 0.044, col: cHornDark },
    { t: 0.24, r: 0.055, col: cBronze },       // dai dong 1
    { t: 0.31, r: 0.061, col: cPatina },
    { t: 0.32, r: 0.054, col: cHornMid },      // bung sung nga vang nau
    { t: 0.46, r: 0.074, col: cHornIvory },
    { t: 0.60, r: 0.092, col: cHornIvory },
    { t: 0.65, r: 0.098, col: cHornMid },
    { t: 0.66, r: 0.112, col: cBronze },       // dai dong 2 cham xoan
    { t: 0.76, r: 0.122, col: cPatina },
    { t: 0.77, r: 0.114, col: cHornMid },      // co mieng sung
    { t: 0.89, r: 0.136, col: cHornMid },
    { t: 0.90, r: 0.150, col: cPatina },       // vien dong ri xanh boc mieng loe
    { t: 1.00, r: 0.166, col: cBronze },       // mep mieng loe
    { t: 0.99, r: 0.144, col: cBronzeDark },   // gap vao thanh trong
    { t: 0.82, r: 0.072, col: cInside }        // day sau toi ben trong mieng loe
  ];

  const radialSegs = 14;
  const rings3D = [];
  const tangent = new THREE.Vector3();
  const upRef = new THREE.Vector3(1, 0, 0);
  const normalY = new THREE.Vector3();

  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const tSample = Math.min(1, Math.max(0, sec.t));
    const c = spineCenter(tSample);
    const cPrev = spineCenter(Math.max(0, tSample - 0.03));
    const cNext = spineCenter(Math.min(1, tSample + 0.03));
    tangent.subVectors(cNext, cPrev).normalize();
    // upRef = (1,0,0), normalY nam trong mat phang cong Y-Z vuong goc voi tangent
    normalY.crossVectors(tangent, upRef).normalize();

    const pts = [];
    for (let s = 0; s < radialSegs; s++) {
      const ang = (s / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Hoi det nhe theo chieu ngang (0.92) de dung dang sung trau that
      const px = ca * sec.r * 0.92;
      const py = c.y + normalY.y * sa * sec.r;
      const pz = c.z + normalY.z * sa * sec.r;
      pts.push([px, py, pz]);
    }
    rings3D.push({ pts, col: sec.col });
  }

  for (let r = 0; r < rings3D.length - 1; r++) {
    const r0 = rings3D[r];
    const r1 = rings3D[r + 1];
    for (let s = 0; s < radialSegs; s++) {
      const sn = (s + 1) % radialSegs;
      const p00 = r0.pts[s];
      const p10 = r0.pts[sn];
      const p01 = r1.pts[s];
      const p11 = r1.pts[sn];
      addTri(p00[0], p00[1], p00[2], p10[0], p10[1], p10[2], p11[0], p11[1], p11[2], r0.col, r0.col, r1.col);
      addTri(p00[0], p00[1], p00[2], p11[0], p11[1], p11[2], p01[0], p01[1], p01[2], r0.col, r1.col, r1.col);
    }
  }

  // 2 khoen dong tren lung 2 dai dong + quai day thung tet vong cao ro khoang ho phia tren (8 doan x 5 canh = 70 mat < 560 tong)
  const pAnchor1 = spineCenter(0.27);
  pAnchor1.y += 0.065;
  const pAnchor2 = spineCenter(0.71);
  pAnchor2.y += 0.128;

  const ropeSteps = 8;
  const ropeSides = 5;
  const ropeRings = [];
  for (let i = 0; i <= ropeSteps; i++) {
    const u = i / ropeSteps;
    const rz = THREE.MathUtils.lerp(pAnchor1.z, pAnchor2.z, u);
    const ry = THREE.MathUtils.lerp(pAnchor1.y, pAnchor2.y, u) + Math.sin(u * Math.PI) * 0.26;
    const isWrap = i === 1 || i === ropeSteps - 1;
    const isRing = i === 0 || i === ropeSteps;
    const rr = isRing ? 0.030 : (isWrap ? 0.026 : 0.023);
    const col = isRing ? cBronze : (isWrap ? cBlueWrap : cRope);
    const pts = [];
    for (let s = 0; s < ropeSides; s++) {
      const a = (s / ropeSides) * Math.PI * 2;
      pts.push([Math.cos(a) * rr, ry + Math.sin(a) * rr, rz]);
    }
    ropeRings.push({ pts, col });
  }
  for (let i = 0; i < ropeRings.length - 1; i++) {
    const r0 = ropeRings[i];
    const r1 = ropeRings[i + 1];
    for (let s = 0; s < ropeSides; s++) {
      const sn = (s + 1) % ropeSides;
      addTri(
        r0.pts[s][0], r0.pts[s][1], r0.pts[s][2],
        r0.pts[sn][0], r0.pts[sn][1], r0.pts[sn][2],
        r1.pts[sn][0], r1.pts[sn][1], r1.pts[sn][2],
        r0.col, r0.col, r1.col
      );
      addTri(
        r0.pts[s][0], r0.pts[s][1], r0.pts[s][2],
        r1.pts[sn][0], r1.pts[sn][1], r1.pts[sn][2],
        r1.pts[s][0], r1.pts[s][1], r1.pts[s][2],
        r0.col, r1.col, r1.col
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
  sharedHornGeo = geo;
  return sharedHornGeo;
}

function getSonicRingGeometry() {
  if (sharedSonicGeo) return sharedSonicGeo;
  // Vong song am DUNG DUNG (nam tren mat phang X-Y, phap tuyen +Z trung voi direction)
  sharedSonicGeo = new THREE.PlaneGeometry(2.0, 2.0);
  return sharedSonicGeo;
}

function getSonicRingBaseMaterial() {
  if (sharedSonicMat) return sharedSonicMat;
  sharedSonicMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: SONIC_RING_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uRot: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedSonicMat;
}

function getGroundWaveGeometry() {
  if (sharedGroundWaveGeo) return sharedGroundWaveGeo;
  const geo = new THREE.PlaneGeometry(2.0, 2.0);
  geo.rotateX(-Math.PI / 2);
  sharedGroundWaveGeo = geo;
  return sharedGroundWaveGeo;
}

function getGroundWaveBaseMaterial() {
  if (sharedGroundWaveMat) return sharedGroundWaveMat;
  sharedGroundWaveMat = new THREE.ShaderMaterial({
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
      'uniform float uOpacity;',
      'uniform float uRot;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  if (r > 1.0 || r < 0.88) discard;',
      '  float ang = atan(p.y, p.x) + uRot;',
      '  // Vong song tren dat RAT MANH (chi day ~3% ban kinh), khong chay trang, khong o vuong',
      '  float thinLine = smoothstep(0.945, 0.968, r) * (1.0 - smoothstep(0.978, 0.998, r));',
      '  float softWake = smoothstep(0.88, 0.955, r) * (1.0 - smoothstep(0.965, 0.985, r)) * 0.25;',
      '  float waveMod = 0.72 + 0.28 * sin(ang * 8.0 - r * 10.0);',
      '  float alpha = (thinLine + softWake) * waveMod * uOpacity;',
      '  if (alpha < 0.006) discard;',
      '  vec3 col = mix(uSecondary, uPrimary, thinLine * 0.85);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uRot: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedGroundWaveMat;
}

// Pheu hoi linh khi tu o mieng loe tu va (~1.5 m tren dat)
function getBreathFunnelGeometry() {
  if (sharedBreathFunnelGeo) return sharedBreathFunnelGeo;
  const geo = new THREE.CylinderGeometry(0.42, 0.14, 0.55, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.28);
  sharedBreathFunnelGeo = geo;
  return sharedBreathFunnelGeo;
}

function getBreathFunnelBaseMaterial() {
  if (sharedBreathFunnelMat) return sharedBreathFunnelMat;
  sharedBreathFunnelMat = new THREE.ShaderMaterial({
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
      'uniform vec3 uGlow;',
      'uniform float uTime;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  float swirl = 0.5 + 0.5 * sin(vUv.x * 25.1327 + vUv.y * 8.0 + uTime * 12.0);',
      '  float ends = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));',
      '  float alpha = (0.28 + 0.72 * swirl) * ends * uOpacity;',
      '  if (alpha < 0.01) discard;',
      '  vec3 col = mix(uSecondary, uPrimary, swirl);',
      '  col = mix(col, uGlow, (1.0 - vUv.y) * 0.4);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedBreathFunnelMat;
}

// Hat bui dat & tia hoi keo ve tam (NormalBlending pha mau dat am + vien mau hanh de thay ro chat bui, khong chay trang)
function getDustPuffGeometry() {
  if (sharedDustPuffGeo) return sharedDustPuffGeo;
  const geo = new THREE.PlaneGeometry(0.24, 0.72);
  geo.rotateX(-Math.PI / 2);
  sharedDustPuffGeo = geo;
  return sharedDustPuffGeo;
}

function getDustPuffBaseMaterial() {
  if (sharedDustPuffMat) return sharedDustPuffMat;
  sharedDustPuffMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uDustColor;',
      'uniform vec3 uPrimary;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  // Dau hat bui tron phia truoc (vUv.y nho), duoi bui keo mo phia sau',
      '  float across = 1.0 - smoothstep(0.0, 0.95, abs(p.x));',
      '  float along = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));',
      '  float alpha = across * across * along * uOpacity;',
      '  if (alpha < 0.01) discard;',
      '  vec3 col = mix(uDustColor, uPrimary, (1.0 - vUv.y) * 0.55);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    uniforms: {
      uDustColor: { value: new THREE.Color(0x9a8466) },
      uPrimary: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });
  return sharedDustPuffMat;
}

export default {
  id: 'ds_tv_skill',
  budget: { low: 20, mid: 60, high: 140 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const palette = ctx.palette;
    const maxRadius = ctx.radius || 9.0;
    const timing = ctx.timing || { charge: 300, burst: 900, fade: 400 };

    const dir = ctx.direction ? ctx.direction.clone().setY(0) : new THREE.Vector3(0, 0, 1);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0, 1);
    else dir.normalize();
    const yaw = Math.atan2(dir.x, dir.z);

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // Nhom xoay theo huong mat nhan vat (direction)
    const facingGroup = new THREE.Group();
    facingGroup.rotation.y = yaw;
    root.add(facingGroup);

    // 1. Chiec Tu va sung cong Dong Son 3D truoc mat nhan vat (~1.46 m tren dat, mieng loe o ~1.52 m, ~0.85 m truoc mat)
    const model = monPhu('ds_tv');
    const hornMat = createWeapon3DMaterial({
      map: model ? model.map : null,
      useVertColor: !model,
      palette,
      rimPower: 2.2,
      rimStrength: 0.72,
      metallic: 0.48
    });

    const hornPivot = new THREE.Group();
    // Chon goc xoay ngang +/-0.78 rad (~45 do) sao cho truc tu va VUONG GOC voi tia nhin camera (+X, +Z),
    // tuyet doi khong bao gio chia thang mieng loe vao ong kinh camera!
    const aPlus = yaw + 0.78;
    const aMinus = yaw - 0.78;
    const dotPlus = Math.abs(Math.sin(aPlus) + Math.cos(aPlus));
    const dotMinus = Math.abs(Math.sin(aMinus) + Math.cos(aMinus));
    const hornYawLocal = dotMinus <= dotPlus ? -0.78 : 0.78;
    const sideSign = hornYawLocal < 0 ? 1 : -1;

    hornPivot.position.set(-0.08 * sideSign, 1.46, 0.14);
    hornPivot.rotation.order = 'YXZ';
    hornPivot.rotation.y = hornYawLocal;
    const hornMesh = new THREE.Mesh(model ? model.geometry : getTuVaHornGeometry(), hornMat);
    if (model) {
      hornMesh.rotation.x = Math.PI / 2;
      hornMesh.scale.setScalar(1.45);
    } else {
      // Nghieng mat phang cong Y-Z ngua +28 do ve phia camera tren cao 55 do de thay ro 100% duong cong chu U va quai day
      hornMesh.rotation.z = 0.48 * sideSign;
      hornMesh.scale.setScalar(1.36);
    }
    hornMesh.renderOrder = 16;
    hornPivot.add(hornMesh);
    facingGroup.add(hornPivot);

    // Toa do mieng loe trong he facingGroup (~1.55 m tren dat, phia truoc mat)
    const bellLocal = new THREE.Vector3(
      -0.08 * sideSign + Math.sin(hornYawLocal) * 1.12,
      1.56,
      0.14 + Math.cos(hornYawLocal) * 1.12
    );

    // 2. Hoi linh khi tu nhe quanh mieng loe (tat han ong tru de khong tao dom sang tron che mieng tu va)
    const breathMat = getBreathFunnelBaseMaterial().clone();
    breathMat.uniforms.uPrimary.value.copy(palette.primary);
    breathMat.uniforms.uSecondary.value.copy(palette.secondary);
    breathMat.uniforms.uGlow.value.copy(palette.glow);
    const breathMesh = new THREE.Mesh(getBreathFunnelGeometry(), breathMat);
    breathMesh.position.copy(bellLocal);
    breathMesh.visible = false;
    facingGroup.add(breathMesh);

    // Hat hoi tu vao mieng loe (charge) va phun theo song am (burst)
    const breathCount = BREATH_COUNTS[quality] || BREATH_COUNTS.mid;
    const breathMoteMat = getDustPuffBaseMaterial().clone();
    breathMoteMat.uniforms.uDustColor.value.copy(palette.secondary);
    breathMoteMat.uniforms.uPrimary.value.copy(palette.glow);
    breathMoteMat.blending = THREE.AdditiveBlending;
    const breathMoteMesh = new THREE.InstancedMesh(getDustPuffGeometry(), breathMoteMat, breathCount);
    breathMoteMesh.frustumCulled = false;
    breathMoteMesh.renderOrder = 18;
    facingGroup.add(breathMoteMesh);

    const breathData = [];
    for (let i = 0; i < breathCount; i++) {
      breathData.push({
        ang: (i / breathCount) * Math.PI * 2,
        phase: i / breathCount,
        rad: 0.25 + (i % 3) * 0.14
      });
    }

    // 3. 4 vong song am DUNG DUNG phat ra tu mieng loe theo direction
    const sonicRings = [];
    const sonicMats = [];
    for (let i = 0; i < 4; i++) {
      const sMat = getSonicRingBaseMaterial().clone();
      sMat.uniforms.uPrimary.value.copy(palette.primary);
      sMat.uniforms.uSecondary.value.copy(palette.secondary);
      sMat.uniforms.uGlow.value.copy(palette.glow);
      const sMesh = new THREE.Mesh(getSonicRingGeometry(), sMat);
      sMesh.position.copy(bellLocal);
      sMesh.visible = false;
      sMesh.renderOrder = 19;
      facingGroup.add(sMesh);
      sonicRings.push(sMesh);
      sonicMats.push(sMat);
    }

    // 4. 3 vong song tren mat dat MANH chay tu mep 9 m VE tam (khong co vong phong ra ngoai gay chay trang)
    const groundWaves = [];
    const groundMats = [];
    for (let i = 0; i < 3; i++) {
      const gMat = getGroundWaveBaseMaterial().clone();
      gMat.uniforms.uPrimary.value.copy(palette.primary);
      gMat.uniforms.uSecondary.value.copy(palette.secondary);
      const gMesh = new THREE.Mesh(getGroundWaveGeometry(), gMat);
      gMesh.position.y = 0.04 + i * 0.005;
      gMesh.visible = false;
      gMesh.renderOrder = 5;
      root.add(gMesh);
      groundWaves.push(gMesh);
      groundMats.push(gMat);
    }

    // 5. Bui dat cuon sat san tu mep 9 m hut ve tam nhan vat
    const dustCount = DUST_COUNTS[quality] || DUST_COUNTS.mid;
    const dustMat = getDustPuffBaseMaterial().clone();
    dustMat.uniforms.uDustColor.value.set(0x8e795c).lerp(palette.secondary, 0.28);
    dustMat.uniforms.uPrimary.value.copy(palette.primary);
    const dustMesh = new THREE.InstancedMesh(getDustPuffGeometry(), dustMat, dustCount);
    dustMesh.frustumCulled = false;
    dustMesh.visible = false;
    dustMesh.renderOrder = 7;
    root.add(dustMesh);

    const dustData = [];
    for (let i = 0; i < dustCount; i++) {
      dustData.push({
        angle: (i / dustCount) * Math.PI * 2 + ((i * 17) % 9 - 4) * 0.06,
        phase: (i * 0.37) % 1.0,
        speed: 0.95 + (i % 5) * 0.16,
        yBase: 0.06 + (i % 4) * 0.11,
        width: 0.8 + (i % 3) * 0.35
      });
    }

    const dummy = new THREE.Object3D();
    let totalSec = 0;
    let phaseMs = 0;
    let burstSec = 0;
    let done = false;
    let disposed = false;

    function updateBreathMotes(mode, progress, opacity) {
      breathMoteMat.uniforms.uOpacity.value = opacity;
      for (let i = 0; i < breathCount; i++) {
        const b = breathData[i];
        let p = (b.phase + totalSec * (mode === 'charge' ? 2.8 : 2.2)) % 1.0;
        if (mode === 'charge') {
          // Hut tu ngoai (~0.65m truoc mieng loe) chui gon vao mieng loe
          const dist = (1.0 - p) * 0.72;
          const r = (1.0 - p) * b.rad;
          const a = b.ang + totalSec * 5.0;
          dummy.position.set(
            bellLocal.x + Math.cos(a) * r,
            bellLocal.y + Math.sin(a) * r,
            bellLocal.z + dist
          );
          dummy.rotation.set(Math.PI / 2, 0, a);
          const s = 0.45 * Math.sin(p * Math.PI);
          dummy.scale.set(s, 1, s * 0.8);
        } else {
          // Phun doc theo non song am
          const dist = p * 3.8;
          const r = (0.12 + p * 0.85) * (b.rad / 0.35);
          const a = b.ang + p * 1.5;
          dummy.position.set(
            bellLocal.x + Math.cos(a) * r,
            bellLocal.y + Math.sin(a) * r,
            bellLocal.z + dist
          );
          dummy.rotation.set(0, 0, 0);
          const s = 0.55 * (1.0 - p * 0.7) * Math.sin(p * Math.PI);
          dummy.scale.set(s, 1, s * 1.4);
        }
        dummy.updateMatrix();
        breathMoteMesh.setMatrixAt(i, dummy.matrix);
      }
      breathMoteMesh.instanceMatrix.needsUpdate = true;
    }

    function updateInwardDust(dt, opacity) {
      dustMat.uniforms.uOpacity.value = opacity;
      for (let i = 0; i < dustCount; i++) {
        const d = dustData[i];
        d.phase += dt * d.speed;
        if (d.phase > 1.0) d.phase -= 1.0;

        const t = d.phase;
        // Chay tu mep 9m hut gia toc ve sat chan (0.55m)
        const pull = Math.pow(t, 1.45);
        const curR = maxRadius * (0.98 - pull * 0.92);
        const curAng = d.angle + pull * 0.42;

        dummy.position.set(
          Math.sin(curAng) * curR,
          d.yBase * (1.0 - pull * 0.35) + Math.sin(t * Math.PI) * 0.12,
          Math.cos(curAng) * curR
        );
        // Huong dau hat bui quay thang VAO TAM nhan vat
        dummy.rotation.set(0, curAng + Math.PI + 0.18, 0);
        const env = Math.sin(t * Math.PI);
        dummy.scale.set(d.width * (0.55 + 0.45 * env), 1, (0.75 + pull * 1.35) * (0.4 + 0.6 * env));
        dummy.updateMatrix();
        dustMesh.setMatrixAt(i, dummy.matrix);
      }
      dustMesh.instanceMatrix.needsUpdate = true;
    }

    return {
      onPhase(phase) {
        phaseMs = 0;
        if (phase === 'burst') {
          burstSec = 0;
          dustMesh.visible = true;
          for (let i = 0; i < sonicRings.length; i++) sonicRings[i].visible = true;
          for (let i = 0; i < groundWaves.length; i++) groundWaves[i].visible = true;
          return { shake: 0.14 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        root.position.copy(ctx.origin);
        totalSec += dt;
        phaseMs += dt * 1000;
        breathMat.uniforms.uTime.value = totalSec;

        if (phase === 'charge') {
          const ct = Math.min(1.0, phaseMs / Math.max(1, timing.charge));
          const ease = 1.0 - Math.pow(1.0 - ct, 2.2);
          // Tu va nang len the thoi truoc mat nhan vat
          hornPivot.position.y = 1.18 + ease * 0.20;
          hornPivot.rotation.x = (1.0 - ease) * 0.24 - 0.04;
          hornMat.uniforms.uOpacity.value = Math.min(1.0, ct * 1.6);
          hornMat.uniforms.uFlash.value = ct * 0.16;

          // Hoi tu xoay nhe vao mieng loe (~1.5m tren dat, phia truoc mat) ma khong chay trang
          breathMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI * 0.85) * 0.44;
          const bs = 1.15 - ct * 0.35;
          breathMesh.scale.set(bs, bs, 1.05 - ct * 0.25);
          updateBreathMotes('charge', ct, ct * 0.55);
        } else if (phase === 'burst') {
          const bDurSec = Math.max(0.1, timing.burst * 0.001);
          burstSec += dt;
          const bp = Math.min(1.0, burstSec / bDurSec);

          // Tu va rung nhe theo hoi ken tram hung
          const vib = Math.sin(totalSec * 38.0) * 0.011 * (1.0 - bp * 0.4);
          hornPivot.position.y = 1.38 + vib;
          hornPivot.rotation.x = -0.04 + vib * 0.8;
          hornMat.uniforms.uOpacity.value = 1.0;
          hornMat.uniforms.uFlash.value = Math.max(0, 0.20 - bp * 0.20);

          // Luong hoi mong ngay truoc mieng loe (khong che than tu va)
          breathMat.uniforms.uOpacity.value = 0.26 * (1.0 - bp * 0.45);
          breathMesh.scale.set(0.85, 0.85, 1.25);
          updateBreathMotes('burst', bp, 0.48);

          // 4 vong song am DUNG DUNG phong doc theo direction, xuat phat truoc mieng loe 0.28m de khong chong sang len than tu va
          for (let i = 0; i < 4; i++) {
            const delay = i * 0.18;
            const life = 0.54;
            const st = (bp - delay) / life;
            if (st <= 0 || st >= 1.0) {
              sonicMats[i].uniforms.uOpacity.value = 0;
            } else {
              const easeOut = 1.0 - Math.pow(1.0 - st, 2.0);
              const zPos = bellLocal.z + 0.28 + easeOut * 4.8;
              const xPos = THREE.MathUtils.lerp(bellLocal.x, 0, easeOut * 0.65);
              const ringR = 0.28 + easeOut * 1.18;
              sonicRings[i].position.set(xPos, bellLocal.y - 0.04 + easeOut * 0.04, zPos);
              sonicRings[i].scale.set(ringR, ringR, 1);
              sonicMats[i].uniforms.uRot.value = totalSec * (1.6 + i * 0.4) * (i % 2 === 0 ? 1 : -1);
              sonicMats[i].uniforms.uOpacity.value = Math.sin(st * Math.PI) * 0.50;
            }
          }

          // 3 vong song MANH tren mat dat chay tu mep 9m VE tam (khong chay trang)
          for (let i = 0; i < 3; i++) {
            const wDelay = i * 0.24;
            const wLife = 0.62;
            const wt = (bp - wDelay) / wLife;
            if (wt <= 0 || wt >= 1.0) {
              groundMats[i].uniforms.uOpacity.value = 0;
            } else {
              const pullIn = Math.pow(wt, 1.45);
              const curR = maxRadius * (1.0 - pullIn * 0.90);
              groundWaves[i].scale.set(curR, 1, curR);
              groundMats[i].uniforms.uRot.value = -totalSec * (0.9 + i * 0.3);
              groundMats[i].uniforms.uOpacity.value = Math.sin(wt * Math.PI) * 0.48;
            }
          }

          updateInwardDust(dt, 0.78);
        } else if (phase === 'fade') {
          const ft = Math.min(1.0, phaseMs / Math.max(1, timing.fade));
          const op = 1.0 - ft;

          // Tu va ha nhe va tan dan
          hornPivot.position.y = 1.38 - ft * 0.16;
          hornPivot.rotation.x = -0.04 + ft * 0.20;
          hornMat.uniforms.uOpacity.value = op;
          breathMat.uniforms.uOpacity.value = 0.22 * op * op;
          updateBreathMotes('burst', 1.0, op * 0.35);

          for (let i = 0; i < 4; i++) {
            sonicMats[i].uniforms.uOpacity.value *= (1.0 - dt * 5.5);
            sonicRings[i].position.z += dt * 3.2;
          }
          for (let i = 0; i < 3; i++) {
            groundMats[i].uniforms.uOpacity.value *= op;
            groundWaves[i].scale.multiplyScalar(Math.max(0.85, 1.0 - dt * 2.2));
          }
          updateInwardDust(dt, op * 0.65);

          if (ft >= 1.0) {
            done = true;
          }
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        breathMoteMesh.dispose();
        dustMesh.dispose();
        hornMat.dispose();
        breathMat.dispose();
        breathMoteMat.dispose();
        dustMat.dispose();
        for (let i = 0; i < sonicMats.length; i++) sonicMats[i].dispose();
        for (let i = 0; i < groundMats.length; i++) groundMats[i].dispose();
      }
    };
  }
};

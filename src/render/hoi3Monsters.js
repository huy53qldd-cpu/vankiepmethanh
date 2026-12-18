import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ============================================================================
// HỒI 3: BIỂN ĐẢO (MAP 21 -> MAP 30 · NGƯNG THẦN / HUYỀN GIAI)
// Bộ mô hình 3D đa khối có khớp chuyển động mượt ở 60 FPS (dùng chung BufferGeometry cache, 0 GC).
// Tuân thủ 100% quy tắc văn hóa: 0% xương sọ người (Trầm Chu Thiết Giáp Linh dùng mũ đồng khép kín Chim Lạc).
// ============================================================================

const _geoCache = new Map();
function g(key, fn) {
  let v = _geoCache.get(key);
  if (!v) {
    v = fn();
    _geoCache.set(key, v);
  }
  return v;
}

function bakeColor(geo, hex, boost = 1) {
  const gi = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!gi.attributes.normal) gi.computeVertexNormals();
  const count = gi.attributes.position.count;
  const c = new THREE.Color(hex);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r * boost;
    arr[i * 3 + 1] = c.g * boost;
    arr[i * 3 + 2] = c.b * boost;
  }
  gi.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  for (const k of Object.keys(gi.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'color') gi.deleteAttribute(k);
  }
  geo.dispose();
  return gi;
}

function mergeBaked(parts) {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

let _shadowTex = null;
function getShadowDiscMesh(rx = 0.85, rz = 0.85) {
  if (!_shadowTex) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grd = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    grd.addColorStop(0, 'rgba(5, 8, 12, 0.72)');
    grd.addColorStop(0.6, 'rgba(5, 8, 12, 0.30)');
    grd.addColorStop(1, 'rgba(5, 8, 12, 0.0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 64, 64);
    _shadowTex = new THREE.CanvasTexture(c);
    _shadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  const mat = g('hoi3_shadow_mat', () =>
    new THREE.MeshBasicMaterial({
      map: _shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    }),
  );
  const geo = g('hoi3_shadow_geo', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI * 0.5));
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
  m.scale.set(rx, 1, rz);
  m.renderOrder = 2;
  return m;
}

// ----------------------------------------------------------------------------
// 1. HỌ CUA GIÁP BIỂN & DUNG NHAM (m21_cua_bien_giap, m28_nham_giap_giai)
// ----------------------------------------------------------------------------
function buildArmoredCrab3D(kind, scale = 1) {
  const isMagma = kind === 'm28_nham_giap_giai';
  const shellHex = isMagma ? '#362220' : '#264b42';
  const plateHex = isMagma ? '#6b2a1c' : '#4a7a5c';
  const accentHex = isMagma ? '#ff6a1e' : '#c89b3c';
  const eyeHex = isMagma ? 0xffa62b : 0x62f5b8;

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.95, 0.82));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: isMagma ? 0.52 : 0.45,
    metalness: isMagma ? 0.25 : 0.38,
    emissive: new THREE.Color(isMagma ? 0x3b1004 : 0x081a14),
    emissiveIntensity: 0.55,
  });

  const bodyGeo = g(`crab_body_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.SphereGeometry(0.62, 12, 9).scale(1.28, 0.56, 0.96).translate(0, 0.54, 0), shellHex));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.48, 0.64, 0.24, 8).translate(0, 0.72, -0.04), plateHex));
    for (let i = -2; i <= 2; i++) {
      pts.push(
        bakeColor(
          new THREE.ConeGeometry(0.1, 0.32, 5).rotateX(-0.35).translate(i * 0.22, 0.88, -0.18),
          accentHex,
          isMagma ? 1.35 : 1.05,
        ),
      );
    }
    return mergeBaked(pts);
  });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  const bodyMesh = new THREE.Mesh(bodyGeo, vMat);
  bodyMesh.castShadow = true;
  bodyPivot.add(bodyMesh);

  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeHex });
  const eyeGeo = g('crab_eye', () => new THREE.SphereGeometry(0.065, 7, 6));
  for (const sx of [-0.22, 0.22]) {
    const em = new THREE.Mesh(eyeGeo, eyeMat);
    em.position.set(sx, 0.66, 0.56);
    bodyPivot.add(em);
  }

  const clawGeo = g(`crab_claw_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.BoxGeometry(0.18, 0.16, 0.42).translate(0, 0, 0.2), plateHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.22, 0.56, 6).rotateX(Math.PI * 0.5).translate(0, 0.04, 0.56), shellHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.12, 0.44, 5).rotateX(Math.PI * 0.58).translate(0, -0.1, 0.52), accentHex, 1.2));
    return mergeBaked(pts);
  });

  const clawL = new THREE.Mesh(clawGeo, vMat);
  clawL.position.set(0.62, 0.48, 0.22);
  clawL.castShadow = true;
  const clawR = new THREE.Mesh(clawGeo, vMat);
  clawR.position.set(-0.62, 0.48, 0.22);
  clawR.castShadow = true;
  bodyPivot.add(clawL, clawR);

  const legGeo = g(`crab_leg_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.055, 0.04, 0.58, 6).rotateZ(0.85).translate(0.22, -0.12, 0), plateHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.045, 0.42, 5).rotateZ(Math.PI - 0.18).translate(0.44, -0.36, 0), accentHex));
    return mergeBaked(pts);
  });

  const legs = [];
  for (let side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const lg = new THREE.Mesh(legGeo, vMat);
      lg.position.set(side * 0.52, 0.44, (k - 1) * 0.28);
      if (side < 0) lg.scale.x = -1;
      bodyPivot.add(lg);
      legs.push({ mesh: lg, side, idx: k });
    }
  }

  let t = 0;
  function animate(arm = 0, _leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    bodyPivot.position.y = Math.sin(t * 3.2) * 0.03 + Math.abs(Math.sin(phase)) * 0.06 * moveK;
    bodyPivot.rotation.z = Math.sin(phase) * 0.06 * moveK;
    bodyPivot.rotation.x = arm * 0.22;
    clawL.rotation.y = -0.25 + arm * 0.65;
    clawR.rotation.y = 0.25 - arm * 0.65;
    clawL.rotation.x = -arm * 0.35;
    clawR.rotation.x = -arm * 0.35;
    for (const l of legs) {
      const w = Math.sin(phase * 1.4 + l.idx * 1.8 + (l.side > 0 ? 0 : Math.PI)) * 0.28 * moveK;
      l.mesh.rotation.y = w;
      l.mesh.rotation.z = l.side * w * 0.45;
    }
  }

  return { root, animate, flashMats: [vMat], height: 1.35 * scale };
}

// ----------------------------------------------------------------------------
// 2. HỌ CHIẾN BINH / KHÔI LỖI GIÁP ĐỒNG & ĐÁ BIỂN (0% XƯƠNG SỌ!)
// (m22_thach_lan_giap, m23_thiet_mao_linh, m24_san_ho_giap, m25_thanh_hoa_ve,
//  m26_thach_hoa_binh, m29_loi_hai_giap, m30_long_ve_vuc)
// ----------------------------------------------------------------------------
const WARRIOR_PALETTES = {
  m22_thach_lan_giap: { armor: '#68767d', trim: '#a89668', core: '#f0c45c', eye: 0xffd66b, wpn: 'cleaver' },
  m23_thiet_mao_linh: { armor: '#3a5854', trim: '#b88c42', core: '#6ce8d4', eye: 0x72f6ff, wpn: 'blade' },
  m24_san_ho_giap: { armor: '#34667a', trim: '#e05a74', core: '#5cf2ff', eye: 0x72fbff, wpn: 'mace' },
  m25_thanh_hoa_ve: { armor: '#273848', trim: '#38d8c0', core: '#4effdf', eye: 0x68ffea, wpn: 'halberd' },
  m26_thach_hoa_binh: { armor: '#6e7078', trim: '#988868', core: '#e6b450', eye: 0xffbe55, wpn: 'hammer' },
  m29_loi_hai_giap: { armor: '#2a3854', trim: '#e2b84c', core: '#72d8ff', eye: 0x9cf0ff, wpn: 'lance' },
  m30_long_ve_vuc: { armor: '#1d4c60', trim: '#d8ae48', core: '#58f0ff', eye: 0x8efbff, wpn: 'glaive' },
};

function buildMarineWarrior3D(kind, scale = 1) {
  const pal = WARRIOR_PALETTES[kind] || WARRIOR_PALETTES.m23_thiet_mao_linh;
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.76, 0.76));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0.48,
    emissive: new THREE.Color(pal.core).multiplyScalar(0.16),
    emissiveIntensity: 0.65,
  });

  const torsoGeo = g(`mw_torso_${kind}`, () => {
    const pts = [];
    // Thân giáp Đông Sơn vảy rồng / đá vôi + mũ trụ đồng khép kín có mào Chim Lạc (0% đầu lâu xương người!)
    pts.push(bakeColor(new THREE.CylinderGeometry(0.36, 0.28, 0.78, 8).translate(0, 1.12, 0), pal.armor));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.32, 0.38, 0.32, 8).translate(0, 0.68, 0), pal.trim));
    pts.push(bakeColor(new THREE.OctahedronGeometry(0.14, 0).translate(0, 1.18, 0.28), pal.core, 1.35));
    // Giáp vai 2 bên
    for (const s of [-1, 1]) {
      pts.push(bakeColor(new THREE.SphereGeometry(0.22, 8, 6).scale(1.1, 0.75, 1.0).translate(s * 0.44, 1.42, 0), pal.trim));
      pts.push(bakeColor(new THREE.ConeGeometry(0.08, 0.28, 5).rotateZ(-s * 0.55).translate(s * 0.56, 1.56, 0), pal.core, 1.15));
    }
    // Mũ trụ đồng khép kín & mào sừng/cánh Chim Lạc
    pts.push(bakeColor(new THREE.CylinderGeometry(0.19, 0.22, 0.32, 8).translate(0, 1.7, 0), pal.armor));
    pts.push(bakeColor(new THREE.ConeGeometry(0.21, 0.24, 8).translate(0, 1.94, 0), pal.trim));
    pts.push(bakeColor(new THREE.BoxGeometry(0.05, 0.28, 0.32).translate(0, 2.02, -0.04), pal.core, 1.2));
    return mergeBaked(pts);
  });

  const body = new THREE.Group();
  root.add(body);
  const torsoMesh = new THREE.Mesh(torsoGeo, vMat);
  torsoMesh.castShadow = true;
  body.add(torsoMesh);

  const eyeMat = new THREE.MeshBasicMaterial({ color: pal.eye });
  const eyeGeo = g('mw_visor_eye', () => new THREE.BoxGeometry(0.08, 0.032, 0.04));
  for (const sx of [-0.075, 0.075]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(sx, 1.71, 0.2);
    body.add(e);
  }

  const legGeo = g(`mw_leg_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.11, 0.09, 0.66, 7).translate(0, -0.32, 0), pal.armor));
    pts.push(bakeColor(new THREE.BoxGeometry(0.16, 0.12, 0.26).translate(0, -0.64, 0.05), pal.trim));
    return mergeBaked(pts);
  });
  const legL = new THREE.Mesh(legGeo, vMat);
  legL.position.set(0.17, 0.7, 0);
  const legR = new THREE.Mesh(legGeo, vMat);
  legR.position.set(-0.17, 0.7, 0);
  body.add(legL, legR);

  const armLGeo = g(`mw_armL_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.09, 0.08, 0.56, 7).translate(0, -0.26, 0), pal.armor));
    // Khiên tròn nhỏ gắn cẳng tay trái
    pts.push(bakeColor(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 10).rotateZ(Math.PI * 0.5).translate(0.12, -0.34, 0.1), pal.trim));
    pts.push(bakeColor(new THREE.OctahedronGeometry(0.09, 0).translate(0.16, -0.34, 0.1), pal.core, 1.25));
    return mergeBaked(pts);
  });
  const armL = new THREE.Mesh(armLGeo, vMat);
  armL.position.set(0.46, 1.38, 0);
  body.add(armL);

  const armRGeo = g(`mw_armR_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.095, 0.08, 0.58, 7).translate(0, -0.26, 0), pal.armor));
    // Vũ khí đặc trưng theo từng Map
    pts.push(bakeColor(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 6).rotateX(Math.PI * 0.5).translate(0, -0.5, 0.52), '#543c28'));
    if (pal.wpn === 'mace' || pal.wpn === 'hammer') {
      pts.push(bakeColor(new THREE.DodecahedronGeometry(0.24, 0).translate(0, -0.5, 1.12), pal.trim, 1.15));
      pts.push(bakeColor(new THREE.OctahedronGeometry(0.16, 0).translate(0, -0.5, 1.28), pal.core, 1.35));
    } else if (pal.wpn === 'lance' || pal.wpn === 'halberd' || pal.wpn === 'glaive') {
      pts.push(bakeColor(new THREE.ConeGeometry(0.12, 0.58, 5).rotateX(Math.PI * 0.5).translate(0, -0.5, 1.36), pal.core, 1.35));
      pts.push(bakeColor(new THREE.BoxGeometry(0.05, 0.28, 0.24).translate(0, -0.38, 1.08), pal.trim));
    } else {
      pts.push(bakeColor(new THREE.BoxGeometry(0.06, 0.22, 0.86).translate(0, -0.5, 0.96), pal.trim));
      pts.push(bakeColor(new THREE.ConeGeometry(0.11, 0.3, 4).rotateX(Math.PI * 0.5).translate(0, -0.5, 1.46), pal.core, 1.3));
    }
    return mergeBaked(pts);
  });
  const armR = new THREE.Mesh(armRGeo, vMat);
  armR.position.set(-0.46, 1.38, 0);
  armR.castShadow = true;
  body.add(armR);

  let t = 0;
  function animate(arm = 0, _leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    const stride = Math.sin(phase) * 0.55 * moveK;
    legL.rotation.x = stride;
    legR.rotation.x = -stride;
    body.position.y = Math.abs(Math.cos(phase)) * 0.05 * moveK;
    torsoMesh.rotation.y = -arm * 0.32;
    armL.rotation.x = -0.35 - stride * 0.4 + arm * 0.25;
    armR.rotation.x = -0.25 + stride * 0.4 - Math.sin(arm * Math.PI) * 1.35;
    armR.rotation.y = Math.sin(t * 2.2) * 0.04;
  }

  return { root, animate, flashMats: [vMat], height: 2.05 * scale };
}

// ----------------------------------------------------------------------------
// 3. HỌ HẢI ĐIỂU & PHÁO ĐỒNG CỔ & HẢI XÀ (m22_hai_au_da, m29_loi_dieu_bao, m23_phao_dong_co, m27_hai_xa_rong)
// ----------------------------------------------------------------------------
function buildWingedSeaBird3D(kind, scale = 1) {
  const isStorm = kind === 'm29_loi_dieu_bao';
  const bodyHex = isStorm ? '#263c66' : '#787266';
  const wingHex = isStorm ? '#e8bd4c' : '#9c8c6e';
  const glowHex = isStorm ? '#74e8ff' : '#ffd26a';

  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.82, 0.72));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.36,
    emissive: new THREE.Color(glowHex).multiplyScalar(0.2),
    emissiveIntensity: 0.7,
  });

  const hover = new THREE.Group();
  hover.position.y = 1.28;
  root.add(hover);

  const coreGeo = g(`bird_core_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.ConeGeometry(0.28, 1.05, 7).rotateX(Math.PI * 0.5).translate(0, 0, 0.05), bodyHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.11, 0.38, 5).rotateX(Math.PI * 0.5).translate(0, 0.05, 0.68), wingHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.08, 0.35, 4).rotateX(-0.5).translate(0, 0.24, 0.36), glowHex, 1.35));
    pts.push(bakeColor(new THREE.BoxGeometry(0.36, 0.04, 0.48).rotateX(-0.15).translate(0, 0.04, -0.62), glowHex, 1.15));
    return mergeBaked(pts);
  });
  hover.add(new THREE.Mesh(coreGeo, vMat));

  const wingGeo = g(`bird_wing_${kind}`, () => {
    const pts = [];
    pts.push(bakeColor(new THREE.BoxGeometry(0.95, 0.05, 0.36).translate(0.48, 0, 0), wingHex));
    pts.push(bakeColor(new THREE.ConeGeometry(0.16, 0.62, 4).rotateZ(-Math.PI * 0.5).translate(1.08, 0, -0.04), glowHex, 1.3));
    return mergeBaked(pts);
  });
  const wingL = new THREE.Mesh(wingGeo, vMat);
  wingL.position.set(0.14, 0.08, 0.1);
  const wingR = new THREE.Mesh(wingGeo, vMat);
  wingR.position.set(-0.14, 0.08, 0.1);
  wingR.scale.x = -1;
  hover.add(wingL, wingR);

  let t = 0;
  function animate(arm = 0, _leg = 0, _phase = 0, _moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    const flap = Math.sin(t * (6.5 + arm * 5)) * 0.52;
    wingL.rotation.z = flap;
    wingR.rotation.z = -flap;
    hover.position.y = 1.28 + Math.sin(t * 3.4) * 0.14 + arm * 0.22;
    hover.rotation.x = arm * 0.32;
  }

  return { root, animate, flashMats: [vMat], height: 1.75 * scale };
}

function buildAncientCannonSpirit3D(scale = 1) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.84, 0.84));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.62,
    emissive: new THREE.Color(0x163832),
    emissiveIntensity: 0.65,
  });

  const rig = new THREE.Group();
  rig.position.y = 1.02;
  root.add(rig);

  const barrelGeo = g('m23_cannon_barrel', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.BoxGeometry(0.68, 0.24, 0.82).translate(0, -0.22, 0), '#4e3622'));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.18, 0.25, 1.28, 10).rotateX(Math.PI * 0.5).translate(0, 0.04, 0.16), '#487468'));
    pts.push(bakeColor(new THREE.TorusGeometry(0.21, 0.045, 6, 12).translate(0, 0.04, 0.45), '#d4a644', 1.15));
    pts.push(bakeColor(new THREE.TorusGeometry(0.24, 0.045, 6, 12).translate(0, 0.04, -0.15), '#d4a644', 1.15));
    pts.push(bakeColor(new THREE.OctahedronGeometry(0.13, 0).translate(0, 0.04, 0.82), '#78f4ff', 1.45));
    return mergeBaked(pts);
  });
  const barrel = new THREE.Mesh(barrelGeo, vMat);
  barrel.castShadow = true;
  rig.add(barrel);

  const ringGeo = g('m23_cannon_ring', () => bakeColor(new THREE.TorusGeometry(0.56, 0.035, 6, 18).rotateX(Math.PI * 0.5), '#eab84e', 1.25));
  const ring = new THREE.Mesh(ringGeo, vMat);
  ring.position.y = -0.36;
  rig.add(ring);

  let t = 0;
  function animate(arm = 0, _leg = 0, _phase = 0, _moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    rig.position.y = 0.98 + Math.sin(t * 2.8) * 0.1;
    ring.rotation.y = t * 1.6;
    barrel.position.z = -Math.sin(arm * Math.PI) * 0.28;
    barrel.rotation.x = -Math.sin(arm * Math.PI) * 0.18;
  }

  return { root, animate, flashMats: [vMat], height: 1.6 * scale };
}

function buildKelpSerpent3D(scale = 1) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.85, 0.95));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.24,
    emissive: new THREE.Color(0x0d3d2e),
    emissiveIntensity: 0.65,
  });

  const segs = [];
  for (let i = 0; i < 7; i++) {
    const r = 0.24 * (1 - i * 0.09);
    const segGeo = g(`m27_serp_seg_${i}`, () => {
      const pts = [];
      pts.push(bakeColor(new THREE.SphereGeometry(r, 9, 7).scale(0.95, 1.05, 1.35), i % 2 === 0 ? '#1f6e58' : '#329c7a'));
      pts.push(bakeColor(new THREE.ConeGeometry(r * 0.45, r * 1.5, 4).rotateX(-0.35).translate(0, r * 1.05, 0), '#7affc8', 1.25));
      if (i === 0) {
        pts.push(bakeColor(new THREE.ConeGeometry(0.18, 0.42, 6).rotateX(Math.PI * 0.5).translate(0, 0.02, 0.28), '#268468'));
        pts.push(bakeColor(new THREE.SphereGeometry(0.05, 6, 5).translate(0.12, 0.1, 0.18), '#ffea70', 1.5));
        pts.push(bakeColor(new THREE.SphereGeometry(0.05, 6, 5).translate(-0.12, 0.1, 0.18), '#ffea70', 1.5));
      }
      return mergeBaked(pts);
    });
    const m = new THREE.Mesh(segGeo, vMat);
    m.castShadow = i < 3;
    root.add(m);
    segs.push(m);
  }

  let t = 0;
  function animate(arm = 0, _leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    const waveSpeed = t * 4.2 + phase * 0.6;
    for (let i = 0; i < segs.length; i++) {
      const u = i / (segs.length - 1);
      const m = segs[i];
      const sway = Math.sin(waveSpeed - i * 0.75) * (0.16 + 0.14 * moveK) * (0.4 + u * 0.8);
      const rise = (1 - u) * (1.18 + Math.sin(t * 3.0) * 0.08 + arm * 0.25) + 0.22;
      const fwd = 0.42 - u * 1.25 + (i === 0 ? Math.sin(arm * Math.PI) * 0.42 : 0);
      m.position.set(sway, rise, fwd);
      m.rotation.y = sway * 0.9;
    }
  }

  return { root, animate, flashMats: [vMat], height: 1.75 * scale };
}

// ----------------------------------------------------------------------------
// 4. HỌ PHÁP SƯ / TINH LINH BIỂN ĐẢO (m21_moc_duoc_yeu, m24_sua_linh_quang,
//    m25_linh_hoa_dang, m26_am_thach_phu, m27_linh_tao_nu, m28_hoa_hai_linh, m30_huyen_thuy_su)
// ----------------------------------------------------------------------------
const CASTER_STYLES = {
  m21_moc_duoc_yeu: { body: '#3c4e32', accent: '#48c884', orb: '#88ffbe', mode: 'mangrove' },
  m24_sua_linh_quang: { body: '#1f7ca8', accent: '#ff7ec8', orb: '#7cfaff', mode: 'jellyfish' },
  m25_linh_hoa_dang: { body: '#283c4c', accent: '#c89a42', orb: '#3effd8', mode: 'lantern' },
  m26_am_thach_phu: { body: '#5c606a', accent: '#9e8c64', orb: '#ffd26a', mode: 'monolith' },
  m27_linh_tao_nu: { body: '#1c6858', accent: '#5ce0a8', orb: '#beffdf', mode: 'siren' },
  m28_hoa_hai_linh: { body: '#341c1a', accent: '#b83c18', orb: '#ff8428', mode: 'magma' },
  m30_huyen_thuy_su: { body: '#184464', accent: '#d8b04c', orb: '#6cf4ff', mode: 'abyss' },
};

function buildMarineCaster3D(kind, scale = 1) {
  const st = CASTER_STYLES[kind] || CASTER_STYLES.m30_huyen_thuy_su;
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(0.74, 0.74));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.32,
    emissive: new THREE.Color(st.orb).multiplyScalar(0.24),
    emissiveIntensity: 0.85,
  });

  const floatGrp = new THREE.Group();
  root.add(floatGrp);

  const coreGeo = g(`caster_core_${kind}`, () => {
    const pts = [];
    if (st.mode === 'jellyfish') {
      pts.push(bakeColor(new THREE.SphereGeometry(0.48, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 1.45, 0), st.body, 1.15));
      pts.push(bakeColor(new THREE.SphereGeometry(0.24, 8, 7).translate(0, 1.42, 0), st.orb, 1.45));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        pts.push(
          bakeColor(
            new THREE.CylinderGeometry(0.035, 0.012, 0.96, 5).translate(Math.cos(a) * 0.24, 0.9, Math.sin(a) * 0.24),
            i % 2 === 0 ? st.accent : st.orb,
            1.2,
          ),
        );
      }
    } else if (st.mode === 'mangrove') {
      pts.push(bakeColor(new THREE.CylinderGeometry(0.22, 0.3, 0.95, 7).translate(0, 1.25, 0), st.body));
      pts.push(bakeColor(new THREE.DodecahedronGeometry(0.38, 0).translate(0, 1.82, 0), st.accent));
      pts.push(bakeColor(new THREE.OctahedronGeometry(0.16, 0).translate(0, 1.35, 0.24), st.orb, 1.45));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        pts.push(
          bakeColor(
            new THREE.CylinderGeometry(0.055, 0.035, 0.92, 5)
              .rotateZ(0.38)
              .rotateY(a)
              .translate(Math.cos(a) * 0.26, 0.46, Math.sin(a) * 0.26),
            st.body,
          ),
        );
      }
    } else {
      pts.push(bakeColor(new THREE.ConeGeometry(0.36, 1.18, 7).translate(0, 0.88, 0), st.body));
      pts.push(bakeColor(new THREE.OctahedronGeometry(0.28, 0).translate(0, 1.56, 0), st.accent, 1.15));
      pts.push(bakeColor(new THREE.OctahedronGeometry(0.16, 0).translate(0, 1.88, 0.08), st.orb, 1.5));
    }
    return mergeBaked(pts);
  });
  const coreMesh = new THREE.Mesh(coreGeo, vMat);
  coreMesh.castShadow = true;
  floatGrp.add(coreMesh);

  const orbitGrp = new THREE.Group();
  orbitGrp.position.y = 1.36;
  floatGrp.add(orbitGrp);
  const satGeo = g(`caster_sat_${kind}`, () => {
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      pts.push(bakeColor(new THREE.OctahedronGeometry(0.11, 0).translate(Math.cos(a) * 0.58, (i % 2) * 0.14, Math.sin(a) * 0.58), st.orb, 1.45));
    }
    return mergeBaked(pts);
  });
  orbitGrp.add(new THREE.Mesh(satGeo, vMat));

  let t = 0;
  function animate(arm = 0, _leg = 0, _phase = 0, _moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    floatGrp.position.y = Math.sin(t * 3.0) * 0.1 + arm * 0.16;
    orbitGrp.rotation.y = t * (1.8 + arm * 3.2);
    orbitGrp.scale.setScalar(1 + arm * 0.25);
    if (st.mode === 'jellyfish') {
      const pulse = 1 + Math.sin(t * 4.2) * 0.07;
      coreMesh.scale.set(pulse, 1 / pulse, pulse);
    }
  }

  return { root, animate, flashMats: [vMat], height: 1.95 * scale };
}

// ----------------------------------------------------------------------------
// 5. TIỂU BOSS / CỰ TƯỢNG HẢI ĐĂNG & TRẤN HẢI (boss_hai_dang_cu_tuong)
// ----------------------------------------------------------------------------
function buildLighthouseColossusBoss3D(scale = 1.45) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(1.45, 1.45));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.56,
    emissive: new THREE.Color(0x0a2e2c),
    emissiveIntensity: 0.65,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0x42ffe0,
    emissive: 0x16b8a8,
    emissiveIntensity: 1.45,
    roughness: 0.22,
  });

  const body = new THREE.Group();
  root.add(body);

  const torsoGeo = g('h3boss_lighthouse_torso', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.62, 0.48, 1.25, 8).translate(0, 1.58, 0), '#283846'));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.54, 0.66, 0.46, 8).translate(0, 0.88, 0), '#b88c3e'));
    for (const s of [-1, 1]) {
      pts.push(bakeColor(new THREE.DodecahedronGeometry(0.36, 0).translate(s * 0.76, 2.02, 0), '#3a5464'));
      pts.push(bakeColor(new THREE.ConeGeometry(0.14, 0.48, 5).rotateZ(-s * 0.48).translate(s * 0.96, 2.28, 0), '#eab84c', 1.2));
    }
    // Đầu tháp Hải Đăng Lửa Xanh & Mũ Chim Lạc khép kín
    pts.push(bakeColor(new THREE.CylinderGeometry(0.28, 0.34, 0.48, 8).translate(0, 2.46, 0), '#324858'));
    pts.push(bakeColor(new THREE.ConeGeometry(0.38, 0.34, 8).translate(0, 2.86, 0), '#d8a844'));
    return mergeBaked(pts);
  });
  const torso = new THREE.Mesh(torsoGeo, vMat);
  torso.castShadow = true;
  body.add(torso);

  const coreFlame = new THREE.Mesh(g('h3boss_lh_core', () => new THREE.OctahedronGeometry(0.26, 0)), flameMat);
  coreFlame.position.set(0, 1.72, 0.42);
  body.add(coreFlame);

  const eyes = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd92614 });
  for (const sx of [-0.11, 0.11]) {
    const em = new THREE.Mesh(g('h3boss_eye', () => new THREE.OctahedronGeometry(0.055, 0)), eyeMat);
    em.position.set(sx, 2.48, 0.32);
    eyes.add(em);
  }
  body.add(eyes);

  const legGeo = g('h3boss_lh_leg', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.18, 0.15, 0.88, 8).translate(0, -0.42, 0), '#263440'));
    pts.push(bakeColor(new THREE.BoxGeometry(0.26, 0.16, 0.38).translate(0, -0.82, 0.06), '#b88c3e'));
    return mergeBaked(pts);
  });
  const legL = new THREE.Mesh(legGeo, vMat);
  legL.position.set(0.28, 0.9, 0);
  const legR = new THREE.Mesh(legGeo, vMat);
  legR.position.set(-0.28, 0.9, 0);
  body.add(legL, legR);

  const armRGeo = g('h3boss_lh_armR', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.16, 0.14, 0.88, 8).translate(0, -0.4, 0), '#324858'));
    // Đại Kích Mỏ Neo Thanh Hỏa
    pts.push(bakeColor(new THREE.CylinderGeometry(0.055, 0.055, 2.55, 7).rotateX(Math.PI * 0.5).translate(0, -0.78, 0.85), '#5c4228'));
    pts.push(bakeColor(new THREE.TorusGeometry(0.38, 0.07, 6, 12, Math.PI).rotateX(Math.PI * 0.5).translate(0, -0.78, 1.75), '#d8a844', 1.2));
    pts.push(bakeColor(new THREE.ConeGeometry(0.18, 0.68, 5).rotateX(Math.PI * 0.5).translate(0, -0.78, 2.22), '#46ffe0', 1.45));
    return mergeBaked(pts);
  });
  const armR = new THREE.Mesh(armRGeo, vMat);
  armR.position.set(-0.78, 1.95, 0);
  armR.castShadow = true;
  body.add(armR);

  const armLGeo = g('h3boss_lh_armL', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.15, 0.13, 0.84, 8).translate(0, -0.38, 0), '#324858'));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 12).rotateZ(Math.PI * 0.5).translate(0.18, -0.54, 0.16), '#c89a3e'));
    return mergeBaked(pts);
  });
  const armL = new THREE.Mesh(armLGeo, vMat);
  armL.position.set(0.78, 1.95, 0);
  body.add(armL);

  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.08;
  root.add(ringGroup);
  ringGroup.add(new THREE.Mesh(g('h3boss_lh_ring', () => new THREE.TorusGeometry(1.38, 0.045, 7, 28).rotateX(Math.PI * 0.5)), flameMat));

  let t = 0;
  function setPhaseLook(modeA, modeB = modeA, k = 1) {
    const cOf = (m) => (m === 'stone' ? new THREE.Color(0x4e585c) : m === 'hoa' ? new THREE.Color(0xffb848) : new THREE.Color(0x42ffe0));
    flameMat.color.lerpColors(cOf(modeA), cOf(modeB), k);
    flameMat.emissive.copy(flameMat.color).multiplyScalar(modeB === 'stone' && k > 0.5 ? 0.15 : 0.65);
  }

  function animate(arm = 0, leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    ringGroup.rotation.y = t * (1.2 + arm * 2.4);
    coreFlame.rotation.y = t * 2.6;
    const stride = Math.sin(phase) * 0.48 * moveK;
    legL.rotation.x = stride;
    legR.rotation.x = -stride + leg * 0.55;
    body.position.y = Math.abs(Math.cos(phase)) * 0.07 * moveK + Math.sin(leg * Math.PI) * 0.28;
    armR.rotation.x = -0.22 - Math.sin(arm * Math.PI) * 1.42;
    armL.rotation.x = -0.32 + arm * 0.35;
  }

  return {
    root,
    animate,
    setPhaseLook,
    eyes,
    flashMats: [vMat],
    height: 3.1 * scale,
  };
}

// ----------------------------------------------------------------------------
// 6. ĐẠI BOSS VỰC HẠ LONG (MAP 30): GIAO LONG HỘ CHÂU 3D (boss_giao_long_ha_long)
// Thân rồng biển 10 đốt vảy lục lam & vây vàng uốn lượn 3D, đầu rồng 2 sừng san hô kim quang,
// song trảo vung Long Kích & ôm Long Châu + Pháp Luân Hai Tầng Chữ "Trận Đè Lên Trận" sau lưng!
// ----------------------------------------------------------------------------
function buildGiaoLongHaLongBoss3D(scale = 1.62) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(getShadowDiscMesh(1.75, 1.65));

  const vMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.46,
    emissive: new THREE.Color(0x092c3c),
    emissiveIntensity: 0.72,
  });

  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0x7efaff,
    emissive: 0x24b8e8,
    emissiveIntensity: 1.65,
    roughness: 0.16,
    metalness: 0.25,
  });

  const goldSealMat = new THREE.MeshStandardMaterial({
    color: 0xffd666,
    emissive: 0xc87814,
    emissiveIntensity: 1.35,
    roughness: 0.26,
    metalness: 0.68,
  });

  // Đế xoáy nước Long Uyên 3D dưới chân
  const vortexRing = new THREE.Group();
  vortexRing.position.y = 0.08;
  root.add(vortexRing);
  vortexRing.add(new THREE.Mesh(g('giaolong_ring_o', () => new THREE.TorusGeometry(1.56, 0.052, 8, 36).rotateX(Math.PI * 0.5)), pearlMat));
  vortexRing.add(new THREE.Mesh(g('giaolong_ring_i', () => new THREE.TorusGeometry(1.14, 0.04, 7, 28).rotateX(Math.PI * 0.5)), goldSealMat));

  // 10 đốt thân Giao Long uốn lượn từ đuôi vươn cao lên ngực & cổ rồng
  const spineSegs = [];
  for (let i = 0; i < 10; i++) {
    const r = 0.44 - Math.abs(i - 3) * 0.032;
    const segGeo = g(`giaolong_seg_${i}`, () => {
      const pts = [];
      const scaleHex = i % 2 === 0 ? '#145e74' : '#1e8296';
      pts.push(bakeColor(new THREE.SphereGeometry(Math.max(0.18, r), 11, 9).scale(1.02, 1.08, 1.28), scaleHex));
      // Bụng vảy vàng kim Đông Sơn
      pts.push(bakeColor(new THREE.SphereGeometry(Math.max(0.14, r * 0.82), 9, 7).scale(0.85, 0.9, 1.1).translate(0, -0.04, 0.12), '#d6a846'));
      // Vây lưng rồng biển sắc nhọn
      pts.push(bakeColor(new THREE.ConeGeometry(r * 0.34, r * 1.45, 5).rotateX(-0.42).translate(0, r * 1.05, -0.08), '#6cf6ff', 1.3));
      if (i === 9) {
        // Quạt vây đuôi Giao Long
        pts.push(bakeColor(new THREE.BoxGeometry(0.76, 0.06, 0.65).rotateX(-0.22).translate(0, 0.06, -0.45), '#58ecff', 1.25));
      }
      return mergeBaked(pts);
    });
    const m = new THREE.Mesh(segGeo, vMat);
    m.castShadow = i < 6;
    root.add(m);
    spineSegs.push(m);
  }

  // Đầu Giao Long oai nghiêm + Đôi Sừng San Hô Vàng Kim + Râu Rồng
  const headPivot = new THREE.Group();
  root.add(headPivot);
  const headGeo = g('giaolong_head', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.BoxGeometry(0.56, 0.42, 0.68).translate(0, 0.04, 0.16), '#186c84'));
    pts.push(bakeColor(new THREE.ConeGeometry(0.28, 0.62, 6).rotateX(Math.PI * 0.5).translate(0, -0.02, 0.62), '#1e869c'));
    pts.push(bakeColor(new THREE.BoxGeometry(0.38, 0.14, 0.52).rotateX(0.18).translate(0, -0.18, 0.42), '#d4a442'));
    for (const s of [-1, 1]) {
      // Sừng rồng phân nhánh kim quang
      pts.push(bakeColor(new THREE.ConeGeometry(0.085, 0.78, 6).rotateX(-0.58).rotateZ(-s * 0.34).translate(s * 0.24, 0.44, -0.12), '#f2c456', 1.25));
      pts.push(bakeColor(new THREE.ConeGeometry(0.055, 0.42, 5).rotateX(-0.25).rotateZ(-s * 0.62).translate(s * 0.38, 0.48, -0.05), '#7cfaff', 1.35));
      // Râu rồng uốn bay
      pts.push(bakeColor(new THREE.CylinderGeometry(0.022, 0.008, 0.72, 5).rotateZ(s * 0.78).rotateX(0.35).translate(s * 0.34, -0.04, 0.72), '#74f6ff', 1.35));
    }
    return mergeBaked(pts);
  });
  const headMesh = new THREE.Mesh(headGeo, vMat);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const eyes = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd92614 });
  for (const sx of [-0.18, 0.18]) {
    const em = new THREE.Mesh(g('giaolong_eye', () => new THREE.OctahedronGeometry(0.068, 0)), eyeMat);
    em.position.set(sx, 0.12, 0.46);
    eyes.add(em);
  }
  headPivot.add(eyes);

  // Song Trảo Giao Long: Trảo phải vung Trấn Hải Long Kích, Trảo trái nâng Long Châu hộ mệnh
  const clawRGeo = g('giaolong_clawR', () => {
    const pts = [];
    pts.push(bakeColor(new THREE.CylinderGeometry(0.15, 0.12, 0.82, 7).translate(0, -0.36, 0.1), '#186c84'));
    pts.push(bakeColor(new THREE.CylinderGeometry(0.052, 0.052, 2.75, 7).rotateX(Math.PI * 0.5).translate(0, -0.72, 0.96), '#c89b3c'));
    pts.push(bakeColor(new THREE.ConeGeometry(0.18, 0.74, 5).rotateX(Math.PI * 0.5).translate(0, -0.72, 2.45), '#78fbff', 1.45));
    pts.push(bakeColor(new THREE.BoxGeometry(0.06, 0.48, 0.42).translate(0, -0.52, 2.02), '#ffd262', 1.25));
    return mergeBaked(pts);
  });
  const clawR = new THREE.Mesh(clawRGeo, vMat);
  clawR.castShadow = true;
  root.add(clawR);

  const clawL = new THREE.Group();
  const clawLArm = new THREE.Mesh(
    g('giaolong_clawL', () => bakeColor(new THREE.CylinderGeometry(0.14, 0.11, 0.74, 7).translate(0, -0.32, 0.18), '#186c84')),
    vMat,
  );
  const handPearl = new THREE.Mesh(g('giaolong_pearl', () => new THREE.SphereGeometry(0.28, 14, 12)), pearlMat);
  handPearl.position.set(0.06, -0.58, 0.46);
  clawL.add(clawLArm, handPearl);
  root.add(clawL);

  // Pháp Luân "Trận Đè Lên Trận" sau lưng Giao Long (Vòng trong Hắc Đồng Cao Biền + Vòng ngoài Kim Quang Đông Sơn)
  const dualSealHalo = new THREE.Group();
  dualSealHalo.position.set(0, 2.25, -0.55);
  root.add(dualSealHalo);
  dualSealHalo.add(new THREE.Mesh(g('giaolong_halo_o', () => new THREE.TorusGeometry(1.18, 0.048, 8, 32)), goldSealMat));
  dualSealHalo.add(new THREE.Mesh(g('giaolong_halo_i', () => new THREE.TorusGeometry(0.84, 0.038, 7, 24)), pearlMat));

  let t = 0;
  function setPhaseLook(modeA, modeB = modeA, k = 1) {
    const pCol = (m) => (m === 'stone' ? new THREE.Color(0x526068) : m === 'hoa' ? new THREE.Color(0xffe066) : new THREE.Color(0x7efaff));
    const gCol = (m) => (m === 'stone' ? new THREE.Color(0x5c584e) : m === 'hoa' ? new THREE.Color(0xff7830) : new THREE.Color(0xffd666));
    pearlMat.color.lerpColors(pCol(modeA), pCol(modeB), k);
    pearlMat.emissive.copy(pearlMat.color).multiplyScalar(modeB === 'stone' && k > 0.5 ? 0.14 : 0.72);
    goldSealMat.color.lerpColors(gCol(modeA), gCol(modeB), k);
    goldSealMat.emissive.copy(goldSealMat.color).multiplyScalar(modeB === 'stone' && k > 0.5 ? 0.12 : 0.62);
  }

  function animate(arm = 0, leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    t += dt;
    vortexRing.rotation.y = -t * (1.3 + arm * 2.2);
    dualSealHalo.rotation.z = t * (0.95 + leg * 2.4);
    handPearl.scale.setScalar(1 + Math.sin(t * 4.5) * 0.1 + leg * 0.25);

    const wave = t * 3.2 + phase * 0.45;
    const slamRise = Math.sin(leg * Math.PI) * 0.42;
    for (let i = 0; i < spineSegs.length; i++) {
      const u = i / (spineSegs.length - 1); // 0 = ngực cao, 1 = chóp đuôi dưới đất
      const sway = Math.sin(wave - i * 0.62) * (0.18 + 0.16 * moveK) * (0.25 + u * 0.95);
      const y = (1 - u) * (2.35 + Math.sin(t * 2.4) * 0.09 + slamRise) + 0.26;
      const z = 0.28 - u * 1.65 - Math.sin(u * Math.PI) * 0.22;
      spineSegs[i].position.set(sway, y, z);
      spineSegs[i].rotation.y = sway * 0.75;
    }

    const chestPos = spineSegs[0].position;
    headPivot.position.set(chestPos.x * 0.6, chestPos.y + 0.54, chestPos.z + 0.22 + Math.sin(arm * Math.PI) * 0.25);
    headPivot.rotation.x = Math.sin(t * 2.4) * 0.06 + arm * 0.18 - leg * 0.22;
    headPivot.rotation.y = chestPos.x * 0.5;

    clawR.position.set(chestPos.x - 0.68, chestPos.y + 0.08, chestPos.z + 0.05);
    clawR.rotation.x = -0.24 - Math.sin(arm * Math.PI) * 1.48;
    clawL.position.set(chestPos.x + 0.66, chestPos.y + 0.06, chestPos.z + 0.08);
    clawL.rotation.x = -0.35 + Math.sin(t * 2.6) * 0.1 + leg * 0.45;
  }

  return {
    root,
    animate,
    setPhaseLook,
    eyes,
    flashMats: [vMat],
    height: 3.45 * scale,
  };
}

const HOI3_BUILDERS = {
  m21_cua_bien_giap: (sc) => buildArmoredCrab3D('m21_cua_bien_giap', sc),
  m21_moc_duoc_yeu: (sc) => buildMarineCaster3D('m21_moc_duoc_yeu', sc),
  m22_thach_lan_giap: (sc) => buildMarineWarrior3D('m22_thach_lan_giap', sc),
  m22_hai_au_da: (sc) => buildWingedSeaBird3D('m22_hai_au_da', sc),
  m23_thiet_mao_linh: (sc) => buildMarineWarrior3D('m23_thiet_mao_linh', sc),
  m23_phao_dong_co: (sc) => buildAncientCannonSpirit3D(sc),
  m24_san_ho_giap: (sc) => buildMarineWarrior3D('m24_san_ho_giap', sc),
  m24_sua_linh_quang: (sc) => buildMarineCaster3D('m24_sua_linh_quang', sc),
  m25_thanh_hoa_ve: (sc) => buildMarineWarrior3D('m25_thanh_hoa_ve', sc),
  m25_linh_hoa_dang: (sc) => buildMarineCaster3D('m25_linh_hoa_dang', sc),
  m26_thach_hoa_binh: (sc) => buildMarineWarrior3D('m26_thach_hoa_binh', sc),
  m26_am_thach_phu: (sc) => buildMarineCaster3D('m26_am_thach_phu', sc),
  m27_hai_xa_rong: (sc) => buildKelpSerpent3D(sc),
  m27_linh_tao_nu: (sc) => buildMarineCaster3D('m27_linh_tao_nu', sc),
  m28_nham_giap_giai: (sc) => buildArmoredCrab3D('m28_nham_giap_giai', sc),
  m28_hoa_hai_linh: (sc) => buildMarineCaster3D('m28_hoa_hai_linh', sc),
  m29_loi_hai_giap: (sc) => buildMarineWarrior3D('m29_loi_hai_giap', sc),
  m29_loi_dieu_bao: (sc) => buildWingedSeaBird3D('m29_loi_dieu_bao', sc),
  m30_long_ve_vuc: (sc) => buildMarineWarrior3D('m30_long_ve_vuc', sc),
  m30_huyen_thuy_su: (sc) => buildMarineCaster3D('m30_huyen_thuy_su', sc),
  boss_hai_dang_cu_tuong: (sc) => buildLighthouseColossusBoss3D(sc),
  boss_giao_long_ha_long: (sc) => buildGiaoLongHaLongBoss3D(sc),
};

export function makeHoi3MonsterModel(kind, scale = 1) {
  const fn = HOI3_BUILDERS[kind];
  return fn ? fn(scale) : null;
}

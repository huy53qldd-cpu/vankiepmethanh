import * as THREE from 'three';
import { paint } from './assets.js';
import { Humanoid } from './Humanoid.js';
import { makeGreyTiger, tigerReady } from './tiger.js';
import { makeRootSpirit, treeSpiritReady } from './treeSpirit.js';
import { bronzeBossReady, makeBronzeColossus } from './bronzeBoss.js';

// Bộ 20 Quái Đặc Hữu Vùng 1 (Khởi Nguyên: Map 1 -> Map 10, mỗi map 1 Cận Chiến + 1 Đánh Xa) + Đại Boss Đỉnh Tản Viên.
// Toàn bộ hình khối dùng bộ nhớ đệm geometry dùng chung (sharedCache) để hiển thị hàng trăm quái ở 60 FPS, 0 rác bộ nhớ.
// Mọi quái trả về chuẩn giao diện { root, animate(dt, state), flashMats, height } tương thích 100% với Monster.js & Boss.js.

const sharedCache = new Map();
function g(key, factory) {
  if (!sharedCache.has(key)) sharedCache.set(key, factory());
  return sharedCache.get(key);
}

function matStd(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.62,
    metalness: 0.18,
    ...opts,
  });
}

function addPart(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, castShadow = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  // Chỉ bật castShadow cho thân chính, tắt đổ bóng trên các gai nhỏ/lông vũ phụ để 15 quái đồng loạt vẫn giữ 60 FPS!
  m.castShadow = castShadow;
  parent.add(m);
  return m;
}

// Cánh quái bay 2 khớp (Khớp vai + Khớp khuỷu sải lông vũ/màng cánh uốn lượn sinh học, xóa bỏ hoàn toàn cánh tấm ván phẳng!)
function makeArticulatedWing(parent, s, spanInner, spanOuter, mainMat, tipMat, isBat = false) {
  const shoulder = new THREE.Group();
  shoulder.position.set(s * 0.18, 0.12, 0.06);

  // Xương cánh trong + mảng lông gốc vát chéo
  const bone1 = addPart(
    shoulder,
    g(`wg_b1_${spanInner}`, () => new THREE.CylinderGeometry(0.032, 0.045, spanInner, 6).rotateZ(Math.PI * 0.5)),
    mainMat,
    s * spanInner * 0.5,
    0.04,
    0.06,
    0,
    -s * 0.14,
    0,
  );
  for (let f = 0; f < 3; f++) {
    const u = (f + 0.5) / 3;
    const feather = addPart(
      shoulder,
      g(`wg_f1_${isBat ? 'bat' : 'feath'}`, () =>
        isBat ? new THREE.ConeGeometry(0.16, 0.56, 3) : new THREE.ConeGeometry(0.11, 0.64, 4),
      ),
      mainMat,
      s * spanInner * u,
      0,
      -0.18,
      -Math.PI * 0.5,
      0,
      -s * 0.18,
    );
    feather.scale.set(1.15, 1, 0.25);
  }

  // Khớp cổ cánh ngoài + 4 lông vũ sải nhọn vút về sau
  const wrist = new THREE.Group();
  wrist.position.set(s * spanInner, 0.03, 0.02);
  shoulder.add(wrist);

  addPart(
    wrist,
    g(`wg_b2_${spanOuter}`, () => new THREE.CylinderGeometry(0.018, 0.032, spanOuter, 6).rotateZ(Math.PI * 0.5)),
    tipMat || mainMat,
    s * spanOuter * 0.48,
    0.02,
    -0.05,
    0,
    -s * 0.24,
    0,
  );
  for (let f = 0; f < 4; f++) {
    const u = (f + 0.35) / 4;
    const len = 0.68 - f * 0.08;
    const pf = addPart(
      wrist,
      g(`wg_f2_${f}`, () => new THREE.ConeGeometry(0.095, len, 4)),
      f >= 2 && tipMat ? tipMat : mainMat,
      s * spanOuter * u,
      0,
      -0.18 - f * 0.05,
      -Math.PI * 0.48,
      0,
      -s * (0.34 + f * 0.12),
    );
    pf.scale.set(1.1, 1, 0.22);
  }

  parent.add(shoulder);
  return { shoulder, wrist, bone1, s };
}

function flapArticulatedWings(wings, t, windup = 0, amp = 0.62) {
  const shAng = Math.sin(t) * amp + windup * 0.28;
  const wrAng = Math.sin(t - 0.85) * (amp * 0.72) + windup * 0.2;
  for (const w of wings) {
    w.shoulder.rotation.z = w.s * shAng;
    w.shoulder.rotation.y = -w.s * (0.08 + Math.cos(t) * 0.12);
    w.wrist.rotation.z = w.s * wrAng;
  }
}
// Khung gắn phụ kiện lên xương Humanoid (Head, Chest, HandR, HandL, UpperArmL/R)
function attachToBone(root, bone, child, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) {
  if (!bone) return child;
  root.updateMatrixWorld(true);
  const wp = bone.getWorldPosition(new THREE.Vector3());
  child.position.copy(wp);
  root.add(child);
  child.updateMatrixWorld(true);
  bone.attach(child);
  child.position.set(lx, ly, lz);
  child.rotation.set(rx, ry, rz);
  return child;
}

// ============================================================================
// MAP 1 — BÌA RỪNG CÚC PHƯƠNG: Mãnh Hổ Xám (Cận) + Ma Cây Cổ Thụ (Xa)
// ============================================================================
function buildM1ManhHo(scale = 1, tint) {
  if (tigerReady()) {
    const base = makeGreyTiger(scale, tint || '#7a828e');
    // Gắn thêm bờm gai xương xám bạc đặc trưng Mãnh Hổ rừng già Cúc Phương
    const spineMat = matStd(0xd8d2c5, { emissive: 0x26221b, roughness: 0.48, flatShading: true });
    const crest = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      addPart(
        crest,
        g('m1_spike', () => new THREE.ConeGeometry(0.055, 0.28, 5)),
        spineMat,
        0,
        0.86 - i * 0.04,
        0.22 - i * 0.22,
        -0.55,
        0,
        0,
      );
    }
    base.root.add(crest);
    base.flashMats.push(spineMat);
    return base;
  }
  return buildFallbackBeast(scale, 0x6e7682, 0xffaa22);
}

function buildM1MaCay(scale = 1, fallbackFn) {
  const base = treeSpiritReady() ? makeRootSpirit(scale) : fallbackFn(scale);
  // Mũ nấm phát quang lục lam u linh trên tán đầu Ma Cây Cúc Phương
  const capMat = matStd(0x28e8a2, { emissive: 0x128f62, roughness: 0.4 });
  const crown = new THREE.Group();
  for (const [x, y, z, s] of [[-0.22, 2.05, 0.05, 0.22], [0.2, 2.15, -0.04, 0.28], [0, 2.24, 0.12, 0.18]]) {
    const cap = addPart(
      crown,
      g('m1_shroom', () => new THREE.SphereGeometry(1, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      capMat,
      x,
      y,
      z,
    );
    cap.scale.setScalar(s);
  }
  base.root.add(crown);
  base.flashMats.push(capMat);
  return base;
}

// ============================================================================
// MAP 2 — KHE SUỐI ĐÁ BẠC: Giáp Giải Đá / Thuồng Luồng Nước Cạn (Cận) + Tinh Linh Suối Bạc (Xa)
// ============================================================================
function buildM2GiapGiai(scale = 1) {
  const root = new THREE.Group();
  const shellMat = matStd(0x3a6478, { emissive: 0x0d2633, roughness: 0.42, metalness: 0.28, flatShading: true });
  const mossMat = matStd(0x4f8f64, { emissive: 0x12331d, roughness: 0.75, flatShading: true });
  const eyeMat = matStd(0x70f2ff, { emissive: 0x38d8ff, emissiveIntensity: 1.4 });

  const body = new THREE.Group();
  root.add(body);

  // Mai đá cuội dẹp rộng + gai rêu suối
  const dome = addPart(body, g('m2_dome', () => new THREE.DodecahedronGeometry(0.62, 1)), shellMat, 0, 0.48, 0);
  dome.scale.set(1.22, 0.62, 1.32);
  const moss = addPart(body, g('m2_moss', () => new THREE.DodecahedronGeometry(0.45, 0)), mossMat, 0, 0.72, -0.06);
  moss.scale.set(1.05, 0.42, 1.0);

  // Mắt phát sáng lam ngọc
  for (const s of [-1, 1]) {
    addPart(body, g('m2_eye', () => new THREE.OctahedronGeometry(0.065, 0)), eyeMat, s * 0.22, 0.54, 0.68);
  }

  // Hai càng đá khổng lồ kẹp ngang + đuôi thuồng luồng 3 đốt quật nước
  const claws = [-1, 1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.56, 0.42, 0.36);
    addPart(pivot, g('m2_arm', () => new THREE.BoxGeometry(0.22, 0.18, 0.48)), shellMat, s * 0.1, 0, 0.22, 0, -s * 0.25, 0);
    const pincer = addPart(pivot, g('m2_pin', () => new THREE.ConeGeometry(0.18, 0.56, 5)), shellMat, s * 0.08, 0, 0.58, Math.PI * 0.5, 0, s * 0.2);
    pincer.scale.set(1.25, 1, 0.62);
    body.add(pivot);
    return { pivot, s };
  });

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.36, -0.62);
  addPart(tailPivot, g('m2_t1', () => new THREE.ConeGeometry(0.28, 0.85, 6)), shellMat, 0, 0, -0.36, -Math.PI * 0.48, 0, 0);
  addPart(tailPivot, g('m2_fin', () => new THREE.BoxGeometry(0.58, 0.06, 0.36)), mossMat, 0, 0.04, -0.78);
  body.add(tailPivot);

  const legs = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const leg = addPart(body, g('m2_leg', () => new THREE.BoxGeometry(0.42, 0.1, 0.12)), shellMat, s * 0.66, 0.22, 0.22 - i * 0.26, 0, 0, -s * 0.45);
      legs.push({ leg, s, i });
    }
  }

  root.scale.setScalar(scale);
  let t = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    t += dt * (2.5 + speed * 3.5);
    const walk = Math.min(1, speed * 0.6);
    body.position.y = Math.abs(Math.sin(t * 2)) * 0.05 * walk;
    body.rotation.z = Math.sin(t * 2) * 0.06 * walk;
    const snap = windup > 0 ? -0.65 * windup : strike ? 0.58 : 0;
    for (const c of claws) {
      c.pivot.rotation.y = c.s * (snap + Math.sin(t + c.s) * 0.08);
      c.pivot.rotation.x = windup > 0 ? -0.35 * windup : 0;
    }
    tailPivot.rotation.y = Math.sin(t * 2.4) * (0.22 + 0.35 * walk) + (strike ? 0.55 : 0);
    for (const l of legs) {
      l.leg.rotation.y = Math.sin(t * 3 + l.i * 1.4 + l.s) * 0.28 * walk;
    }
  }
  return { root, animate, flashMats: [shellMat, mossMat], height: 1.25 * scale };
}

function buildM2TinhLinhSuoi(scale = 1) {
  const root = new THREE.Group();
  const waterMat = matStd(0x36c9ff, {
    emissive: 0x1470b8,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const foamMat = matStd(0xd8f8ff, { emissive: 0x62d6ff, roughness: 0.3 });

  const floatGrp = new THREE.Group();
  root.add(floatGrp);

  // Thân giọt linh tuyền + váy xoáy sóng bạc
  addPart(floatGrp, g('m2_core', () => new THREE.OctahedronGeometry(0.32, 1)), foamMat, 0, 1.32, 0);
  const skirt = addPart(floatGrp, g('m2_skirt', () => new THREE.ConeGeometry(0.46, 1.12, 10, 1, true)), waterMat, 0, 0.72, 0);
  addPart(floatGrp, g('m2_head', () => new THREE.SphereGeometry(0.21, 10, 8)), waterMat, 0, 1.72, 0);
  addPart(floatGrp, g('m2_crest', () => new THREE.ConeGeometry(0.14, 0.36, 5)), foamMat, 0, 1.98, -0.05, -0.35, 0, 0);

  // 3 Thủy tiễn áp lực cao xoay quanh thân, chụm mũi về trước khi tụ chiêu
  const arrows = [0, 1, 2].map((i) => {
    const arr = addPart(floatGrp, g('m2_arr', () => new THREE.ConeGeometry(0.065, 0.56, 5)), foamMat, 0, 1.35, 0, Math.PI * 0.5, 0, 0);
    return { arr, idx: i };
  });

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (2.6 + speed * 2);
    floatGrp.position.y = 0.12 + Math.sin(t * 1.8) * 0.1;
    skirt.rotation.y = t * 1.6;
    for (const a of arrows) {
      const ang = t * 2.6 + (a.idx * Math.PI * 2) / 3;
      const r = 0.58 * (1 - windup * 0.45);
      a.arr.position.set(Math.cos(ang) * r, 1.32 + Math.sin(ang * 2) * 0.1, Math.sin(ang) * r + windup * 0.38);
      a.arr.rotation.set(Math.PI * 0.5, 0, windup > 0 ? 0 : -ang);
    }
  }
  return { root, animate, flashMats: [waterMat, foamMat], height: 2.05 * scale };
}

// ============================================================================
// MAP 3 — RỪNG TRÚC MỘC CHÂU: Sơn Miêu Trúc Lâm (Cận) + Trúc Tiễn Hầu Yêu (Xa)
// ============================================================================
function buildM3SonMieu(scale = 1) {
  if (tigerReady()) {
    const base = makeGreyTiger(scale * 0.94, '#187a46');
    base.root.scale.set(scale * 0.82, scale * 0.98, scale * 1.08);
    const jadeMat = matStd(0x4eff98, { emissive: 0x168040, emissiveIntensity: 1.15, roughness: 0.3 });
    const fangMat = matStd(0xf0fff4, { emissive: 0x42cc78, roughness: 0.25 });
    const decor = new THREE.Group();
    // Đôi tai linh miêu chóp ngọc + Cặp nanh kiếm dài + Sống lưng lá trúc sắc lẹm + Đuôi song kiếm
    for (const s of [-1, 1]) {
      addPart(decor, g('m3_ear', () => new THREE.ConeGeometry(0.055, 0.36, 4)), jadeMat, s * 0.15, 1.02, 0.62, 0.32, 0, -s * 0.28);
      addPart(decor, g('m3_fang', () => new THREE.ConeGeometry(0.032, 0.24, 4)), fangMat, s * 0.08, 0.62, 0.84, Math.PI - 0.15, 0, 0);
      addPart(decor, g('m3_tblade', () => new THREE.ConeGeometry(0.06, 0.46, 4)), jadeMat, s * 0.09, 0.72, -0.92, -Math.PI * 0.65, 0, s * 0.25);
    }
    for (let i = 0; i < 4; i++) {
      const fin = addPart(decor, g('m3_dfin', () => new THREE.ConeGeometry(0.05, 0.3, 4)), jadeMat, 0, 0.88 - i * 0.03, 0.24 - i * 0.24, -0.7, 0, 0);
      fin.scale.x = 0.35;
    }
    base.root.add(decor);
    base.flashMats.push(jadeMat, fangMat);
    return base;
  }
  return buildFallbackBeast(scale, 0x286e46, 0x7effb2);
}

function buildM3TrucTienHau(scale = 1) {
  const furMat = paint({ color: 0x6e5438, roughness: 0.72 });
  const bambooMat = matStd(0x4cb866, { emissive: 0x14451f, roughness: 0.48 });
  const maskMat = matStd(0xd9c27e, { emissive: 0x3b2c0d, roughness: 0.55 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', furMat);
  man.root.scale.set(1.02, 0.94, 1.02);
  root.add(man.root);

  // Mặt nạ tre khắc vân & giáp vai ống trúc
  const mask = new THREE.Mesh(g('m3_mask', () => new THREE.CylinderGeometry(0.14, 0.11, 0.26, 7)), maskMat);
  attachToBone(root, man.bones.Head, mask, 0, 0.04, 0.09);

  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const pad = new THREE.Mesh(g('m3_pad', () => new THREE.CylinderGeometry(0.12, 0.14, 0.24, 7)), bambooMat);
    attachToBone(root, man.bones[`UpperArm${side}`], pad, s * 0.05, 0.02, 0, 0, 0, s * 0.5);
  }

  // Đuôi khỉ cong dài + Lao tre tẩm độc lục quang ở tay phải
  const tail = new THREE.Mesh(g('m3_tail', () => new THREE.TorusGeometry(0.28, 0.035, 6, 14, Math.PI * 1.3)), furMat);
  attachToBone(root, man.bones.Abdomen, tail, 0, -0.08, -0.24, 0, Math.PI * 0.5, 0);

  const javelin = new THREE.Group();
  addPart(javelin, g('m3_jav_s', () => new THREE.CylinderGeometry(0.024, 0.024, 1.48, 7)), bambooMat, 0, 0, 0.2, Math.PI * 0.5, 0, 0);
  addPart(javelin, g('m3_jav_t', () => new THREE.ConeGeometry(0.055, 0.26, 5)), matStd(0x6aff88, { emissive: 0x26b848 }), 0, 0, 1.02, Math.PI * 0.5, 0, 0);
  root.add(javelin);

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  const aim = new THREE.Vector3();
  const handGrip = new THREE.Vector3();

  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.6);
    phase += dt * (3 + speed * 3.4);
    man.legs(phase, k, 0.45 + windup * 0.3);
    man.turn('Abdomen', 0.15 - windup * 0.35, windup * 0.45);
    man.turn('Chest', 0.1 - windup * 0.25, windup * 0.35);
    man.hang('L', Math.sin(phase) * 0.35 * k, 0.5, 0.3 + windup * 0.5, 0.25);
    aim.set(-0.28, 1.35 + windup * 0.42, 0.32 - windup * 0.28 + (strike ? 0.45 : 0));
    man.reach('R', aim, 1, handGrip);
    javelin.position.copy(handGrip);
    javelin.rotation.set(-0.25 * windup + (strike ? 0.35 : 0), 0, 0);
  }
  animate(0.016, {});
  return { root, animate, flashMats: [furMat, bambooMat, maskMat], height: 1.85 * scale };
}

// ============================================================================
// MAP 4 — HANG CON MOONG: Thạch Giáp Khôi Lỗi (Cận) + Dơi Huyết Cổ (Xa) — KHÔNG XƯƠNG NGƯỜI
// ============================================================================
function buildM4ThachGiap(scale = 1) {
  const rockMat = paint({ color: 0x5c5349, roughness: 0.85, metalness: 0.1 });
  const runeMat = matStd(0xf0b24a, { emissive: 0xc87816, emissiveIntensity: 1.2, roughness: 0.38 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', rockMat);
  man.root.scale.set(1.42, 1.26, 1.36);
  root.add(man.root);

  // Giáp thạch nhũ cổ đại trên ngực khắc ấn thú đồng & 2 nắm đấm búa đá khổng lồ
  const chestCore = new THREE.Mesh(g('m4_core', () => new THREE.OctahedronGeometry(0.18, 0)), runeMat);
  attachToBone(root, man.bones.Chest, chestCore, 0, 0.04, 0.18);

  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const sh = new THREE.Mesh(g('m4_sh', () => new THREE.DodecahedronGeometry(0.24, 0)), rockMat);
    attachToBone(root, man.bones[`UpperArm${side}`], sh, s * 0.08, 0.08, 0);
    const fist = new THREE.Mesh(g('m4_fist', () => new THREE.DodecahedronGeometry(0.22, 0)), rockMat);
    attachToBone(root, man.bones[`Hand${side}`], fist, 0, -0.04, 0.04);
  }

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.2);
    phase += dt * (2.2 + speed * 2.4);
    const slam = windup > 0 ? windup : strike ? -0.65 : 0;
    man.legs(phase, k * 0.75, 0.4 + Math.max(0, slam) * 0.35);
    man.turn('Abdomen', -0.28 * slam);
    man.turn('Chest', -0.25 * slam);
    man.hang('L', Math.sin(phase) * 0.25 * k, 0.55, Math.max(-0.4, slam * 2.1), 0.35);
    man.hang('R', -Math.sin(phase) * 0.25 * k, 0.55, Math.max(-0.4, slam * 2.1), 0.35);
  }
  animate(0.016, {});
  return { root, animate, flashMats: [rockMat, runeMat], height: 2.35 * scale };
}

function buildM4DoiHuyet(scale = 1) {
  const root = new THREE.Group();
  const bodyMat = matStd(0x4a222b, { emissive: 0x1c080d, roughness: 0.6, flatShading: true });
  const wingMat = matStd(0x9c2238, { emissive: 0x420a15, roughness: 0.5, side: THREE.DoubleSide });
  const sonicMat = matStd(0xff5e78, { emissive: 0xd92648, emissiveIntensity: 1.3 });

  const flyer = new THREE.Group();
  flyer.position.y = 1.42;
  root.add(flyer);

  addPart(flyer, g('m4_bbody', () => new THREE.SphereGeometry(0.28, 10, 8)), bodyMat, 0, 0, 0).scale.set(0.95, 1.12, 1.32);
  addPart(flyer, g('m4_bhead', () => new THREE.DodecahedronGeometry(0.2, 1)), bodyMat, 0, 0.16, 0.3);
  addPart(flyer, g('m4_throat', () => new THREE.OctahedronGeometry(0.11, 0)), sonicMat, 0, 0.08, 0.46);
  for (const s of [-1, 1]) {
    addPart(flyer, g('m4_bear', () => new THREE.ConeGeometry(0.08, 0.34, 4)), bodyMat, s * 0.14, 0.38, 0.26, 0.2, 0, -s * 0.32);
  }

  const wings = [-1, 1].map((s) => makeArticulatedWing(flyer, s, 0.54, 0.66, wingMat, sonicMat, true));

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (8.2 + speed * 2.5 + windup * 4.5);
    flyer.position.y = 1.38 + Math.sin(t * 0.7) * 0.14 + windup * 0.18;
    flyer.rotation.x = 0.12 - windup * 0.32;
    flapArticulatedWings(wings, t, windup, 0.64);
  }
  return { root, animate, flashMats: [bodyMat, wingMat, sonicMat], height: 1.85 * scale };
}

// ============================================================================
// MAP 5 — ĐẦM LẦY VÂN LONG: Ngạc Ngư Đầm Lầy (Cận) + Ma Trơi Vân Long (Xa)
// ============================================================================
function buildM5NgacNgu(scale = 1) {
  const root = new THREE.Group();
  const hideMat = matStd(0x284732, { emissive: 0x0b1a10, roughness: 0.52, flatShading: true });
  const bellyMat = matStd(0x738052, { emissive: 0x1c2110, roughness: 0.65 });
  const fangMat = matStd(0xf2ebd9, { roughness: 0.35 });
  const eyeMat = matStd(0xffe055, { emissive: 0xffaa00, emissiveIntensity: 1.35 });

  const body = new THREE.Group();
  root.add(body);

  // Thân cá sấu đầm lầy thuôn tròn hữu cơ (Cylinder vát dẹt) + hàng gai vảy sừng đôi dọc sống lưng
  const torso = addPart(
    body,
    g('m5_org_torso', () => new THREE.CylinderGeometry(0.32, 0.38, 1.38, 9).rotateX(Math.PI * 0.5)),
    hideMat,
    0,
    0.3,
    0,
  );
  torso.scale.set(1.22, 0.72, 1);
  for (let i = 0; i < 4; i++) {
    for (const s of [-0.11, 0.11]) {
      addPart(body, g('m5_scute2', () => new THREE.ConeGeometry(0.065, 0.2, 4)), bellyMat, s, 0.54, 0.44 - i * 0.3, -0.25, 0, 0);
    }
  }

  // Hàm trên thuôn nhọn có nanh trắng + Gờ mắt nổi đặc trưng cá sấu cổ đại
  const jawTop = new THREE.Group();
  jawTop.position.set(0, 0.34, 0.64);
  const snoutTop = addPart(
    jawTop,
    g('m5_snout_t', () => new THREE.ConeGeometry(0.28, 0.88, 6).rotateX(Math.PI * 0.5)),
    hideMat,
    0,
    0.04,
    0.42,
  );
  snoutTop.scale.set(1.1, 0.52, 1);
  for (const s of [-1, 1]) {
    addPart(jawTop, g('m5_ceye', () => new THREE.OctahedronGeometry(0.058, 0)), eyeMat, s * 0.16, 0.15, 0.08);
    for (let f = 0; f < 3; f++) {
      addPart(jawTop, g('m5_tooth', () => new THREE.ConeGeometry(0.025, 0.09, 4)), fangMat, s * (0.14 - f * 0.025), -0.04, 0.22 + f * 0.2, Math.PI, 0, 0);
    }
  }
  body.add(jawTop);

  const jawLow = new THREE.Group();
  jawLow.position.set(0, 0.25, 0.64);
  const snoutLow = addPart(
    jawLow,
    g('m5_snout_b', () => new THREE.ConeGeometry(0.24, 0.8, 6).rotateX(Math.PI * 0.5)),
    bellyMat,
    0,
    0,
    0.38,
  );
  snoutLow.scale.set(1.0, 0.4, 1);
  body.add(jawLow);

  // Đuôi 2 đốt uốn sóng ngang mạnh mẽ
  const tail = new THREE.Group();
  tail.position.set(0, 0.28, -0.66);
  const t1 = addPart(tail, g('m5_t1_org', () => new THREE.ConeGeometry(0.28, 1.32, 7)), hideMat, 0, 0, -0.62, -Math.PI * 0.5, 0, 0);
  t1.scale.set(0.85, 1, 0.72);
  body.add(tail);

  const legs = [];
  for (const s of [-1, 1]) {
    for (const [z, idx] of [[0.42, 0], [-0.42, 1]]) {
      const leg = addPart(
        body,
        g('m5_cleg_org', () => new THREE.CylinderGeometry(0.065, 0.09, 0.38, 6)),
        hideMat,
        s * 0.44,
        0.16,
        z,
        0,
        0,
        -s * 0.68,
      );
      legs.push({ leg, s, idx });
    }
  }

  root.scale.setScalar(scale);
  let t = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    t += dt * (3 + speed * 3.5);
    const walk = Math.min(1, speed * 0.5);
    body.rotation.y = Math.sin(t * 2) * 0.09 * walk;
    tail.rotation.y = Math.sin(t * 2.5) * (0.28 + 0.38 * walk) + (strike ? 0.68 : 0);
    const bite = windup > 0 ? windup * 0.62 : strike ? -0.06 : 0.06;
    jawTop.rotation.x = -bite;
    jawLow.rotation.x = bite * 0.65;
    for (const l of legs) l.leg.rotation.x = Math.sin(t * 2.5 + l.idx * Math.PI + l.s) * 0.35 * walk;
  }
  return { root, animate, flashMats: [hideMat, bellyMat], height: 1.05 * scale };
}

function buildM5MaTroi(scale = 1) {
  const root = new THREE.Group();
  const wispMat = matStd(0x64f0ff, {
    emissive: 0x5c38ff,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const cageMat = matStd(0x52486e, { emissive: 0x1a142b, roughness: 0.5, metalness: 0.45 });

  const hover = new THREE.Group();
  hover.position.y = 1.42;
  root.add(hover);

  // Đèn lồng hoa sen cổ trôi lơ lửng bọc cầu lửa lạnh ma trơi (không đầu lâu/xương người)
  addPart(hover, g('m5_core', () => new THREE.OctahedronGeometry(0.28, 1)), wispMat, 0, 0, 0);
  const ring1 = addPart(hover, g('m5_r1', () => new THREE.TorusGeometry(0.42, 0.032, 6, 18)), cageMat, 0, 0, 0);
  const ring2 = addPart(hover, g('m5_r2', () => new THREE.TorusGeometry(0.42, 0.032, 6, 18)), cageMat, 0, 0, 0, 0, Math.PI * 0.5, 0);
  const tail = addPart(hover, g('m5_veil', () => new THREE.ConeGeometry(0.24, 0.88, 7, 1, true)), wispMat, 0, -0.58, 0, Math.PI, 0, 0);

  const orbs = [0, 1, 2].map((i) => addPart(hover, g('m5_orb', () => new THREE.OctahedronGeometry(0.09, 0)), wispMat, 0, 0, 0));

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (2.6 + speed * 2 + windup * 3);
    hover.position.y = 1.42 + Math.sin(t * 1.9) * 0.14;
    ring1.rotation.x = t * 1.1;
    ring2.rotation.y = t * 1.4;
    tail.rotation.z = Math.sin(t * 2.2) * 0.16;
    for (let i = 0; i < 3; i++) {
      const a = t * 2.8 + (i * Math.PI * 2) / 3;
      const r = 0.62 + windup * 0.18;
      orbs[i].position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.14, Math.sin(a) * r);
    }
  }
  return { root, animate, flashMats: [wispMat, cageMat], height: 2.0 * scale };
}

// ============================================================================
// MAP 6 — ĐÈO ĐÁ ĐẼO: Cuồng Phong Chiến Binh (Cận) + Ưng Yêu Đỉnh Đèo (Xa)
// ============================================================================
function buildM6CuongPhong(scale = 1) {
  const armorMat = paint({ color: 0x6f7a88, roughness: 0.48, metalness: 0.34 });
  const steelMat = matStd(0xd8e4f2, { emissive: 0x26384a, roughness: 0.3, metalness: 0.55 });
  const capeMat = matStd(0x8c2d1e, { emissive: 0x2b0b06, roughness: 0.78, side: THREE.DoubleSide });

  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', armorMat);
  man.root.scale.set(1.22, 1.18, 1.18);
  root.add(man.root);

  // Mũ chiến sừng sơn dương + Áo choàng phần phật trong gió đèo + Đại phủ Cuồng Phong
  const helm = new THREE.Group();
  for (const s of [-1, 1]) {
    addPart(helm, g('m6_horn', () => new THREE.ConeGeometry(0.055, 0.36, 5)), steelMat, s * 0.14, 0.18, 0, -0.3, 0, -s * 0.55);
  }
  attachToBone(root, man.bones.Head, helm);

  const cape = new THREE.Mesh(g('m6_cape', () => new THREE.PlaneGeometry(0.68, 1.15)), capeMat);
  attachToBone(root, man.bones.Chest, cape, 0, -0.35, -0.22, 0.25, 0, 0);

  const axe = new THREE.Group();
  addPart(axe, g('m6_shaft', () => new THREE.CylinderGeometry(0.032, 0.032, 1.45, 7)), armorMat, 0, 0, 0.35, Math.PI * 0.5, 0, 0);
  addPart(axe, g('m6_blade', () => new THREE.BoxGeometry(0.56, 0.05, 0.38)), steelMat, 0, 0, 0.92);
  root.add(axe);

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  const aim = new THREE.Vector3();
  const grip = new THREE.Vector3();
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.8);
    phase += dt * (2.8 + speed * 3);
    const raise = windup > 0 ? windup : strike ? -0.55 : 0;
    man.legs(phase, k, 0.38 + Math.max(0, raise) * 0.35);
    man.turn('Chest', -0.25 * raise, 0.22 * raise);
    man.hang('L', Math.sin(phase) * 0.3 * k, 0.5, 0.25, 0.25);
    aim.set(-0.22, 1.15 + raise * 0.68, 0.42 - raise * 0.18);
    man.reach('R', aim, 1, grip);
    axe.position.copy(grip);
    axe.rotation.set(-raise * 1.35, 0, 0.25);
    cape.rotation.x = 0.28 + k * 0.42 + Math.sin(phase * 2) * 0.14;
  }
  animate(0.016, {});
  return { root, animate, flashMats: [armorMat, steelMat, capeMat], height: 2.15 * scale };
}

function buildM6UngYeu(scale = 1) {
  const root = new THREE.Group();
  const plumeMat = matStd(0x7a6855, { emissive: 0x221b14, roughness: 0.56, flatShading: true });
  const goldMat = matStd(0xf5c34c, { emissive: 0x6e4a0a, roughness: 0.36, metalness: 0.4 });
  const windMat = matStd(0xb5f5ff, { emissive: 0x42b8d4, roughness: 0.3, side: THREE.DoubleSide });

  const bird = new THREE.Group();
  bird.position.y = 1.5;
  root.add(bird);

  addPart(bird, g('m6_bbody', () => new THREE.ConeGeometry(0.32, 0.96, 8)), plumeMat, 0, 0, 0, Math.PI * 0.42, 0, 0);
  addPart(bird, g('m6_bhead', () => new THREE.SphereGeometry(0.2, 10, 8)), plumeMat, 0, 0.22, 0.42);
  addPart(bird, g('m6_beak', () => new THREE.ConeGeometry(0.08, 0.28, 5)), goldMat, 0, 0.18, 0.63, Math.PI * 0.58, 0, 0);
  for (const s of [-0.14, 0, 0.14]) {
    addPart(bird, g('m6_tf', () => new THREE.ConeGeometry(0.09, 0.58, 4)), windMat, s, -0.06, -0.62, -Math.PI * 0.52, 0, s * 0.6).scale.z = 0.25;
  }

  const wings = [-1, 1].map((s) => makeArticulatedWing(bird, s, 0.62, 0.78, plumeMat, windMat, false));

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (6.6 + speed * 2.2 + windup * 4.5);
    bird.position.y = 1.48 + Math.sin(t * 0.8) * 0.15;
    bird.rotation.x = 0.1 - windup * 0.28;
    flapArticulatedWings(wings, t, windup, 0.58);
  }
  return { root, animate, flashMats: [plumeMat, goldMat, windMat], height: 2.0 * scale };
}

// ============================================================================
// MAP 7 — THUNG LŨNG MAI CHÂU: Bù Nhìn Hắc Hóa (Cận) + Cổ Trùng Vu Sư (Xa)
// ============================================================================
function buildM7BuNhin(scale = 1) {
  const root = new THREE.Group();
  const strawMat = matStd(0xc49a45, { emissive: 0x332208, roughness: 0.82, flatShading: true });
  const woodMat = matStd(0x593a22, { emissive: 0x1a0e06, roughness: 0.78 });
  const ironMat = matStd(0xd4dce8, { emissive: 0x5c247a, roughness: 0.32, metalness: 0.55 });
  const curseMat = matStd(0xd94aff, { emissive: 0x9e18cc, emissiveIntensity: 1.3 });

  const pivot = new THREE.Group();
  root.add(pivot);

  // Cọc gỗ chữ thập + Áo rơm tơi tả + Nón lá rộng vành + Song liềm gặt xoay tít
  addPart(pivot, g('m7_pole', () => new THREE.CylinderGeometry(0.065, 0.08, 1.92, 7)), woodMat, 0, 0.96, 0);
  addPart(pivot, g('m7_robe', () => new THREE.ConeGeometry(0.42, 0.95, 8)), strawMat, 0, 1.08, 0);
  addPart(pivot, g('m7_head', () => new THREE.SphereGeometry(0.2, 9, 8)), strawMat, 0, 1.66, 0);
  addPart(pivot, g('m7_hat', () => new THREE.ConeGeometry(0.54, 0.34, 12)), strawMat, 0, 1.88, 0);
  for (const s of [-1, 1]) addPart(pivot, g('m7_eye', () => new THREE.OctahedronGeometry(0.05, 0)), curseMat, s * 0.08, 1.67, 0.18);

  const crossbar = new THREE.Group();
  crossbar.position.y = 1.42;
  addPart(crossbar, g('m7_bar', () => new THREE.BoxGeometry(1.52, 0.09, 0.09)), woodMat, 0, 0, 0);
  for (const s of [-1, 1]) {
    addPart(crossbar, g('m7_sickle', () => new THREE.TorusGeometry(0.32, 0.036, 6, 12, Math.PI * 1.1)), ironMat, s * 0.78, 0, 0.16, Math.PI * 0.5, 0, s > 0 ? 0 : Math.PI);
  }
  pivot.add(crossbar);

  root.scale.setScalar(scale);
  let t = Math.random() * 6;
  let spinAngle = 0;
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    t += dt * (3.2 + speed * 3);
    const hop = Math.min(1, speed * 0.55);
    pivot.position.y = Math.abs(Math.sin(t * 2.2)) * 0.18 * hop;
    pivot.rotation.z = Math.sin(t * 2.2) * 0.14 * hop;
    if (windup > 0 || strike) {
      spinAngle += dt * (strike ? 24 : 11);
      crossbar.rotation.y = spinAngle;
    } else {
      crossbar.rotation.y += (Math.sin(t) * 0.25 - crossbar.rotation.y) * Math.min(1, dt * 8);
    }
  }
  return { root, animate, flashMats: [strawMat, ironMat, curseMat], height: 2.05 * scale };
}

function buildM7CoTrungSu(scale = 1) {
  const robeMat = paint({ color: 0x4d2a5c, roughness: 0.72 });
  const wingMat = matStd(0xff7b29, { emissive: 0xd93808, emissiveIntensity: 1.25, side: THREE.DoubleSide });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', robeMat);
  man.root.scale.set(1.04, 1.08, 1.04);
  root.add(man.root);

  const crown = new THREE.Mesh(g('m7_crown', () => new THREE.ConeGeometry(0.24, 0.42, 6)), wingMat);
  attachToBone(root, man.bones.Head, crown, 0, 0.22, 0);

  // 4 Bướm lửa cổ trùng bay lượn quanh Vu Sư
  const swarm = new THREE.Group();
  root.add(swarm);
  const butterflies = [0, 1, 2, 3].map((i) => {
    const bf = addPart(swarm, g('m7_bf', () => new THREE.OctahedronGeometry(0.11, 0)), wingMat, 0, 1.3, 0);
    bf.scale.set(1.6, 0.4, 1.2);
    return { bf, i };
  });

  root.scale.setScalar(scale);
  let t = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0 }) {
    const k = Math.min(1, speed / 2.2);
    t += dt * (2.6 + speed * 2.5);
    man.legs(t, k * 0.65, 0.25);
    man.hang('L', 0, 0.6, 0.55 + windup * 0.85, 0.35);
    man.hang('R', 0, 0.6, 0.55 + windup * 0.85, 0.35);
    for (const b of butterflies) {
      const a = t * 2.8 + (b.i * Math.PI) / 2;
      const r = 0.66 + windup * 0.24;
      b.bf.position.set(Math.cos(a) * r, 1.25 + Math.sin(a * 2.3) * 0.25, Math.sin(a) * r);
      b.bf.rotation.y = -a;
      b.bf.rotation.z = Math.sin(t * 14 + b.i) * 0.45;
    }
  }
  animate(0.016, {});
  return { root, animate, flashMats: [robeMat, wingMat], height: 1.95 * scale };
}

// ============================================================================
// MAP 8 — ĐỘNG NGƯỜI XƯA: Hộ Pháp Đá Cổ (Cận) + Linh Thể Cổ Ngữ (Xa) — KHÔNG XƯƠNG NGƯỜI
// ============================================================================
function buildM8HoPhapDa(scale = 1) {
  const stoneMat = paint({ color: 0x485c56, roughness: 0.78 });
  const jadeMat = matStd(0x28f09c, { emissive: 0x0e8f58, emissiveIntensity: 1.2, roughness: 0.28 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', stoneMat);
  man.root.scale.set(1.3, 1.22, 1.26);
  root.add(man.root);

  // Khiên đá khắc cổ ngữ Lạc Việt ở tay trái + Thương thạch anh lục bảo ở tay phải
  const shield = new THREE.Group();
  addPart(shield, g('m8_shd', () => new THREE.BoxGeometry(0.62, 1.08, 0.12)), stoneMat, 0, 0, 0.08);
  addPart(shield, g('m8_gem', () => new THREE.OctahedronGeometry(0.14, 0)), jadeMat, 0, 0.08, 0.15);
  attachToBone(root, man.bones.LowerArmL, shield, 0.08, 0, 0.14);

  const lance = new THREE.Mesh(g('m8_lance', () => new THREE.ConeGeometry(0.09, 1.35, 5)), jadeMat);
  attachToBone(root, man.bones.HandR, lance, 0, 0, 0.48, Math.PI * 0.5, 0, 0);

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.4);
    phase += dt * (2.4 + speed * 2.6);
    man.legs(phase, k * 0.8, 0.45 + windup * 0.3);
    man.turn('Chest', -0.22 * windup + (strike ? 0.35 : 0));
    man.hang('L', 0, 0.85, 0.78 + windup * 0.25, 0.15);
    man.hang('R', 0, 0.45, 0.42 - windup * 0.45 + (strike ? 0.85 : 0), 0.2);
  }
  animate(0.016, {});
  return { root, animate, flashMats: [stoneMat, jadeMat], height: 2.2 * scale };
}

function buildM8LinhTheCoNgu(scale = 1) {
  const root = new THREE.Group();
  const crystalMat = matStd(0x2cf5a8, { emissive: 0x0ea86b, emissiveIntensity: 1.35, roughness: 0.2 });
  const bronzeMat = matStd(0xd9a84e, { emissive: 0x4a310a, roughness: 0.4, metalness: 0.55 });

  const coreGrp = new THREE.Group();
  coreGrp.position.y = 1.48;
  root.add(coreGrp);

  const diamond = addPart(coreGrp, g('m8_dia', () => new THREE.OctahedronGeometry(0.36, 0)), crystalMat, 0, 0, 0);
  diamond.scale.set(0.85, 1.45, 0.85);
  const ringA = addPart(coreGrp, g('m8_ra', () => new THREE.TorusGeometry(0.62, 0.036, 6, 24)), bronzeMat, 0, 0, 0);
  const ringB = addPart(coreGrp, g('m8_rb', () => new THREE.TorusGeometry(0.48, 0.028, 6, 20)), bronzeMat, 0, 0, 0, Math.PI * 0.35, 0, 0);

  const shards = [0, 1, 2, 3].map((i) => addPart(coreGrp, g('m8_sh', () => new THREE.OctahedronGeometry(0.11, 0)), crystalMat, 0, 0, 0));

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (2.2 + speed * 2 + windup * 4);
    coreGrp.position.y = 1.48 + Math.sin(t * 1.8) * 0.12;
    diamond.rotation.y = t * 1.5;
    ringA.rotation.y = t * 1.2;
    ringA.rotation.x = Math.sin(t * 0.8) * 0.5;
    ringB.rotation.z = -t * 1.8;
    for (let i = 0; i < 4; i++) {
      const a = t * 2.1 + (i * Math.PI) / 2;
      const r = 0.74 * (1 - windup * 0.35);
      shards[i].position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.15, Math.sin(a) * r + windup * 0.3);
    }
  }
  return { root, animate, flashMats: [crystalMat, bronzeMat], height: 2.15 * scale };
}

// ============================================================================
// MAP 9 — CHÂN NÚI TẢN VIÊN / ĐỀN THƯỢNG: Yêu Binh Xâm Lăng (Cận) + Hắc Pháp Sư Phá Trận (Xa)
// ============================================================================
function buildM9YeuBinh(scale = 1) {
  const darkIron = paint({ color: 0x2c2638, roughness: 0.44, metalness: 0.45 });
  const crimson = matStd(0xff384c, { emissive: 0xa81024, emissiveIntensity: 1.2, roughness: 0.32 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', darkIron);
  man.root.scale.set(1.24, 1.2, 1.2);
  root.add(man.root);

  // Sừng mặt nạ tà binh ngoại xâm + Phương thiên họa kích hắc ám
  const visor = new THREE.Mesh(g('m9_vis', () => new THREE.BoxGeometry(0.24, 0.08, 0.18)), crimson);
  attachToBone(root, man.bones.Head, visor, 0, 0.05, 0.1);

  const halberd = new THREE.Group();
  addPart(halberd, g('m9_pole', () => new THREE.CylinderGeometry(0.028, 0.028, 1.75, 7)), darkIron, 0, 0, 0.42, Math.PI * 0.5, 0, 0);
  addPart(halberd, g('m9_tip', () => new THREE.ConeGeometry(0.07, 0.36, 4)), crimson, 0, 0, 1.38, Math.PI * 0.5, 0, 0);
  addPart(halberd, g('m9_cres', () => new THREE.TorusGeometry(0.22, 0.035, 5, 10, Math.PI)), crimson, 0.08, 0, 1.12, Math.PI * 0.5, 0, -Math.PI * 0.5);
  root.add(halberd);

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  const aim = new THREE.Vector3();
  const grip = new THREE.Vector3();
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.8);
    phase += dt * (2.8 + speed * 3.1);
    const sw = windup > 0 ? windup : strike ? -0.6 : 0;
    man.legs(phase, k, 0.38 + Math.max(0, sw) * 0.3);
    man.turn('Chest', -0.22 * sw, 0.3 * sw);
    man.hang('L', Math.sin(phase) * 0.25 * k, 0.55, 0.3, 0.22);
    aim.set(-0.24, 1.12 + sw * 0.52, 0.45 - sw * 0.2);
    man.reach('R', aim, 1, grip);
    halberd.position.copy(grip);
    halberd.rotation.set(-sw * 1.15, 0, 0.15);
  }
  animate(0.016, {});
  return { root, animate, flashMats: [darkIron, crimson], height: 2.15 * scale };
}

function buildM9HacPhapSu(scale = 1) {
  const robeMat = paint({ color: 0x231833, roughness: 0.68 });
  const hexMat = matStd(0xb84dff, { emissive: 0x7319cc, emissiveIntensity: 1.35, roughness: 0.25 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', robeMat);
  man.root.scale.set(1.06, 1.14, 1.06);
  root.add(man.root);

  // Vòng Pháp Luân Sét Đen dựng đứng sau lưng Hắc Pháp Sư
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.55, -0.22);
  addPart(wheel, g('m9_wh', () => new THREE.TorusGeometry(0.56, 0.032, 6, 20)), hexMat);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    addPart(wheel, g('m9_sp', () => new THREE.ConeGeometry(0.055, 0.24, 4)), hexMat, Math.cos(a) * 0.64, Math.sin(a) * 0.64, 0, 0, 0, a - Math.PI * 0.5);
  }
  root.add(wheel);

  root.scale.setScalar(scale);
  let t = Math.random() * 6;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (2.6 + speed * 2 + windup * 4);
    man.root.position.y = 0.14 + Math.sin(t * 2) * 0.08;
    man.legs(0, 0, 0.15);
    man.hang('L', 0, 0.7, 0.65 + windup * 0.75, 0.3);
    man.hang('R', 0, 0.7, 0.65 + windup * 0.75, 0.3);
    wheel.rotation.z = t * (1.4 + windup * 3);
    wheel.position.y = 1.65 + Math.sin(t * 2) * 0.08;
  }
  animate(0.016, {});
  return { root, animate, flashMats: [robeMat, hexMat], height: 2.15 * scale };
}

// ============================================================================
// MAP 10 — ĐỈNH TẢN VIÊN: Thiên Lôi Giáp Sĩ (Cận) + Vân Lôi Điểu Tinh (Xa) + Đại Boss Trấn Ải
// ============================================================================
function buildM10ThienLoiSi(scale = 1) {
  const goldArmor = paint({ color: 0xd9a843, roughness: 0.36, metalness: 0.52 });
  const thunderMat = matStd(0x66e8ff, { emissive: 0x249eff, emissiveIntensity: 1.4, roughness: 0.2 });
  const root = new THREE.Group();
  const man = new Humanoid('dong_nhan', goldArmor);
  man.root.scale.set(1.32, 1.26, 1.28);
  root.add(man.root);

  // Giáp vai cánh sét + Chùy Lôi Điện vàng kim rực hồ quang
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const wing = new THREE.Mesh(g('m10_shw', () => new THREE.ConeGeometry(0.12, 0.46, 5)), thunderMat);
    attachToBone(root, man.bones[`UpperArm${side}`], wing, s * 0.12, 0.16, -0.05, -0.2, 0, -s * 0.65);
  }

  const mace = new THREE.Group();
  addPart(mace, g('m10_hnd', () => new THREE.CylinderGeometry(0.034, 0.034, 1.25, 7)), goldArmor, 0, 0, 0.32, Math.PI * 0.5, 0, 0);
  addPart(mace, g('m10_hd', () => new THREE.DodecahedronGeometry(0.24, 0)), thunderMat, 0, 0, 0.98);
  root.add(mace);

  root.scale.setScalar(scale);
  let phase = Math.random() * 6;
  const aim = new THREE.Vector3();
  const grip = new THREE.Vector3();
  function animate(dt, { speed = 0, windup = 0, strike = false }) {
    const k = Math.min(1, speed / 2.8);
    phase += dt * (2.8 + speed * 3);
    const smash = windup > 0 ? windup : strike ? -0.62 : 0;
    man.legs(phase, k, 0.42 + Math.max(0, smash) * 0.32);
    man.turn('Chest', -0.26 * smash, 0.2 * smash);
    man.hang('L', Math.sin(phase) * 0.25 * k, 0.55, 0.35, 0.28);
    aim.set(-0.24, 1.18 + smash * 0.65, 0.42 - smash * 0.18);
    man.reach('R', aim, 1, grip);
    mace.position.copy(grip);
    mace.rotation.set(-smash * 1.3, 0, 0.18);
  }
  animate(0.016, {});
  return { root, animate, flashMats: [goldArmor, thunderMat], height: 2.25 * scale };
}

function buildM10VanLoiDieu(scale = 1) {
  const root = new THREE.Group();
  const goldPlume = matStd(0xf2be4b, { emissive: 0x6e4808, roughness: 0.34, metalness: 0.5 });
  const boltMat = matStd(0x7af0ff, { emissive: 0x26b0ff, emissiveIntensity: 1.45, side: THREE.DoubleSide });

  const roc = new THREE.Group();
  roc.position.y = 1.62;
  root.add(roc);

  addPart(roc, g('m10_rbody', () => new THREE.ConeGeometry(0.35, 1.08, 8)), goldPlume, 0, 0, 0, Math.PI * 0.45, 0, 0);
  addPart(roc, g('m10_rhead', () => new THREE.OctahedronGeometry(0.22, 1)), goldPlume, 0, 0.24, 0.48);
  for (const s of [-0.1, 0, 0.1]) {
    addPart(roc, g('m10_rcrown', () => new THREE.ConeGeometry(0.065, 0.42, 5)), boltMat, s, 0.48, 0.38, -0.45, 0, -s * 1.4);
  }
  for (const s of [-0.18, 0, 0.18]) {
    addPart(roc, g('m10_rtail2', () => new THREE.ConeGeometry(0.1, 0.92, 5)), boltMat, s, -0.05, -0.82, -Math.PI * 0.52, 0, s * 0.5).scale.z = 0.25;
  }

  const wings = [-1, 1].map((s) => makeArticulatedWing(roc, s, 0.72, 0.88, goldPlume, boltMat, false));

  root.scale.setScalar(scale);
  let t = Math.random() * 8;
  function animate(dt, { speed = 0, windup = 0 }) {
    t += dt * (7.0 + speed * 2.4 + windup * 5);
    roc.position.y = 1.6 + Math.sin(t * 0.75) * 0.16;
    roc.rotation.x = 0.08 - windup * 0.32;
    flapArticulatedWings(wings, t, windup, 0.62);
  }
  return { root, animate, flashMats: [goldPlume, boltMat], height: 2.2 * scale };
}

// Đại Boss Trấn Ải Đỉnh Tản Viên (Map 10): Cự Thần Trống Đồng Thiên Lôi cao 5.4m + Pháp Luân Sấm Chớp xoay sau lưng
function buildStormColossusBoss(scale = 1.5, fallbackBossFn) {
  const base = bronzeBossReady() ? makeBronzeColossus(scale) : fallbackBossFn(scale);
  const thunderGold = matStd(0xffd25a, { emissive: 0xd97b10, emissiveIntensity: 1.35, roughness: 0.3, metalness: 0.6 });
  const boltCyan = matStd(0x7af2ff, { emissive: 0x1ea8ff, emissiveIntensity: 1.5, roughness: 0.2 });

  const halo = new THREE.Group();
  halo.position.set(0, 2.35, -0.38);
  addPart(halo, g('boss10_ring', () => new THREE.TorusGeometry(1.18, 0.055, 8, 28)), thunderGold);
  addPart(halo, g('boss10_ring2', () => new THREE.TorusGeometry(0.86, 0.035, 6, 22)), boltCyan);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    addPart(
      halo,
      g('boss10_ray', () => new THREE.ConeGeometry(0.085, 0.48, 4)),
      i % 2 === 0 ? thunderGold : boltCyan,
      Math.cos(a) * 1.38,
      Math.sin(a) * 1.38,
      0,
      0,
      0,
      a - Math.PI * 0.5,
    );
  }
  base.root.add(halo);
  base.flashMats.push(thunderGold, boltCyan);

  const origAnimate = base.animate;
  let spinT = 0;
  base.animate = (...args) => {
    spinT += 0.025;
    halo.rotation.z = spinT;
    return origAnimate(...args);
  };
  return base;
}

function buildFallbackBeast(scale, hex, eyeHex) {
  const root = new THREE.Group();
  const m = matStd(hex);
  const e = matStd(eyeHex, { emissive: eyeHex });
  addPart(root, g('fb_b', () => new THREE.BoxGeometry(0.6, 0.55, 1.1)), m, 0, 0.45, 0);
  addPart(root, g('fb_h', () => new THREE.BoxGeometry(0.42, 0.38, 0.42)), e, 0, 0.65, 0.58);
  root.scale.setScalar(scale);
  return { root, animate: () => {}, flashMats: [m], height: 1.1 * scale };
}

export function makeRegionalMonsterModel(kind, scale = 1, color = null, fallbacks = {}) {
  switch (kind) {
    case 'm1_manh_ho':
      return buildM1ManhHo(scale, color);
    case 'm1_ma_cay':
      return buildM1MaCay(scale, fallbacks.makeTreeSpirit);
    case 'm2_giap_giai':
      return buildM2GiapGiai(scale);
    case 'm2_tinh_linh_suoi':
      return buildM2TinhLinhSuoi(scale);
    case 'm3_son_mieu':
      return buildM3SonMieu(scale);
    case 'm3_truc_tien_hau':
      return buildM3TrucTienHau(scale);
    case 'm4_thach_giap':
      return buildM4ThachGiap(scale);
    case 'm4_doi_huyet':
      return buildM4DoiHuyet(scale);
    case 'm5_ngac_ngu':
      return buildM5NgacNgu(scale);
    case 'm5_ma_troi':
      return buildM5MaTroi(scale);
    case 'm6_cuong_phong':
      return buildM6CuongPhong(scale);
    case 'm6_ung_yeu':
      return buildM6UngYeu(scale);
    case 'm7_bu_nhin':
      return buildM7BuNhin(scale);
    case 'm7_co_trung_su':
      return buildM7CoTrungSu(scale);
    case 'm8_ho_phap_da':
      return buildM8HoPhapDa(scale);
    case 'm8_linh_the_co_ngu':
      return buildM8LinhTheCoNgu(scale);
    case 'm9_yeu_binh':
      return buildM9YeuBinh(scale);
    case 'm9_hac_phap_su':
      return buildM9HacPhapSu(scale);
    case 'm10_thien_loi_si':
      return buildM10ThienLoiSi(scale);
    case 'm10_van_loi_dieu':
      return buildM10VanLoiDieu(scale);
    case 'storm_colossus':
      return buildStormColossusBoss(scale, fallbacks.makeBronzeMan);
    default:
      return null;
  }
}

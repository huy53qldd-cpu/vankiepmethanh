import * as THREE from 'three';

// HIỆU ỨNG TẠM (GDD 11.5) cho mọi vfxId của giai đoạn 1: khối hình đơn giản đúng màu hành,
// đúng thời gian 3 nhịp. Hiệu ứng thật do AI VFX làm trong src/vfx/effects/ sẽ tự thay thế.
// Mỗi hàm dựng trả về { update(dt, phase, t), onPhase(phase), isDone(), dispose() }.

const UP = new THREE.Vector3(0, 1, 0);
const geoCache = {};
function geo(key, make) {
  return geoCache[key] || (geoCache[key] = make());
}

function addMat(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}
function flatMat(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// Tiến độ trong nhịp hiện tại (0..1)
function prog(ctx, phase, t) {
  const { charge, burst, fade } = ctx.timing;
  if (phase === 'charge') return charge > 0 ? Math.min(1, t / charge) : 1;
  if (phase === 'burst') return burst > 0 ? Math.min(1, (t - charge) / burst) : 1;
  return fade > 0 ? Math.min(1, (t - charge - burst) / fade) : 1;
}

function yawOf(dir) {
  return Math.atan2(dir.x, dir.z);
}

function base(ctx, root) {
  ctx.scene.add(root);
  return {
    root,
    dispose() {
      root.traverse((o) => {
        if (o.material) o.material.dispose();
      });
      root.removeFromParent();
    },
    isDone: () => false,
    onPhase() {},
  };
}

// ---- Các khối tạm ----

// Vệt chém hình cung (vet_chem)
function slash(ctx, { color = 'primary', height = 1.0, thickness = 0.35, shake = 0 } = {}) {
  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  root.position.y = height;
  root.rotation.y = yawOf(ctx.direction);
  const ang = THREE.MathUtils.degToRad(ctx.angle || 90);
  const r = ctx.range || ctx.radius || 2;
  const g = new THREE.RingGeometry(Math.max(0.1, r - thickness), r, 24, 1, 0, ang);
  const mat = addMat(ctx.palette[color] || ctx.palette.primary, 0);
  const mesh = new THREE.Mesh(g, mat);
  mesh.rotation.x = Math.PI / 2; // trục +Y của hình = hướng chém (+Z thế giới)
  // cung đối xứng quanh hướng chém, quét theo chiều swing
  mesh.rotation.z = Math.PI / 2 - ang / 2;
  if (ctx.swing < 0) mesh.scale.x = -1;
  const pivot = new THREE.Group();
  pivot.rotation.z = ctx.swing < 0 ? -0.25 : 0.25;
  pivot.add(mesh);
  root.add(pivot);
  const b = base(ctx, root);
  const oldDispose = b.dispose;
  b.dispose = () => {
    g.dispose();
    oldDispose();
  };
  b.onPhase = (p) => (p === 'burst' && shake ? { shake } : null);
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    if (phase === 'charge') mat.opacity = 0.25 * p;
    else if (phase === 'burst') {
      mat.opacity = 0.95;
      mesh.scale.y = 0.8 + 0.2 * p;
    } else mat.opacity = 0.95 * (1 - p);
  };
  return b;
}

// Tóe tia / hạt (toe_hat)
function sparks(ctx, { count = 8, speed = 6, color = 'glow', size = 0.12, up = 2, life = 1 } = {}) {
  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  const g = geo('spark', () => new THREE.BoxGeometry(1, 1, 1));
  const mat = addMat(ctx.palette[color] || ctx.palette.glow, 1);
  const parts = [];
  const yaw = yawOf(ctx.direction);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(g, mat);
    m.scale.setScalar(size);
    const a = yaw + (Math.random() - 0.5) * 1.6;
    const v = speed * (0.5 + Math.random() * 0.5);
    m.userData.v = new THREE.Vector3(Math.sin(a) * v, up * (0.5 + Math.random()), Math.cos(a) * v);
    m.position.y = 1;
    root.add(m);
    parts.push(m);
  }
  const b = base(ctx, root);
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    if (phase === 'charge') return;
    for (const m of parts) {
      m.userData.v.y -= 12 * dt * life;
      m.position.addScaledVector(m.userData.v, dt);
      if (m.position.y < 0.05) m.position.y = 0.05;
    }
    mat.opacity = phase === 'fade' ? 1 - p : 1;
  };
  return b;
}

// Vùng cảnh báo tím (vong_canh_bao): tròn / đường / nón, lấp đầy dần trong nhịp tụ lực
function warning(ctx, shape) {
  const root = new THREE.Group();
  const color = ctx.warningColor;
  let fillGeo;
  let edgeGeo;
  if (shape === 'circle') {
    root.position.copy(ctx.targetPoint);
    edgeGeo = new THREE.RingGeometry(ctx.radius * 0.94, ctx.radius, 40);
    fillGeo = geo('wc_fill', () => new THREE.CircleGeometry(1, 40));
  } else if (shape === 'line') {
    root.position.copy(ctx.origin);
    root.rotation.y = yawOf(ctx.direction);
    const w = ctx.radius * 2;
    const L = ctx.range;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, L);
    s.lineTo(-w / 2, L);
    s.lineTo(-w / 2, 0);
    const hole = new THREE.Path();
    const e = 0.08;
    hole.moveTo(-w / 2 + e, e);
    hole.lineTo(-w / 2 + e, L - e);
    hole.lineTo(w / 2 - e, L - e);
    hole.lineTo(w / 2 - e, e);
    hole.lineTo(-w / 2 + e, e);
    s.holes.push(hole);
    edgeGeo = new THREE.ShapeGeometry(s);
    fillGeo = new THREE.PlaneGeometry(w, 1);
    fillGeo.translate(0, 0.5, 0);
  } else {
    root.position.copy(ctx.origin);
    root.rotation.y = yawOf(ctx.direction);
    const ang = THREE.MathUtils.degToRad(ctx.angle);
    edgeGeo = new THREE.RingGeometry(ctx.range * 0.95, ctx.range, 32, 1, Math.PI / 2 - ang / 2, ang);
    fillGeo = new THREE.CircleGeometry(1, 32, Math.PI / 2 - ang / 2, ang);
  }
  root.position.y = 0.04;
  const edgeMat = flatMat(color, 0.9);
  const fillMat = flatMat(color, 0.35);
  const edge = new THREE.Mesh(edgeGeo, edgeMat);
  const fill = new THREE.Mesh(fillGeo, fillMat);
  // Đặt nằm trên mặt đất: hình dựng trong mặt phẳng XY, trục +Y của hình = hướng +Z thế giới
  for (const m of [edge, fill]) {
    m.rotation.x = Math.PI / 2;
    m.renderOrder = 40;
  }
  // Viền hình tròn / nón quay theo trục khác nên xoay lại cho đúng hướng
  const baseFill = new THREE.Group();
  baseFill.add(fill);
  root.add(edge, baseFill);
  // tất cả vẽ trên mặt đất, trên mọi hiệu ứng đất của người chơi
  const b = base(ctx, root);
  const oldDispose = b.dispose;
  b.dispose = () => {
    edgeGeo.dispose();
    if (shape === 'line') fillGeo.dispose();
    oldDispose();
  };
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    if (phase === 'charge') {
      if (shape === 'circle') fill.scale.set(ctx.radius * p, ctx.radius * p, 1);
      else if (shape === 'line') fill.scale.set(1, Math.max(0.001, ctx.range * p), 1);
      else fill.scale.set(ctx.range * p, ctx.range * p, 1);
      fillMat.opacity = 0.25 + 0.2 * p;
    } else if (phase === 'burst') {
      fillMat.opacity = 0.7;
      edgeMat.opacity = 1;
    } else {
      fillMat.opacity = 0.7 * (1 - p);
      edgeMat.opacity = 1 - p;
    }
  };
  return b;
}

// Vòng nổ tròn (vong_no) / sóng chấn (song_chan)
function ringBurst(ctx, { color = 'primary', at = 'target', maxR, height = 0.06, shake = 0 } = {}) {
  const root = new THREE.Group();
  root.position.copy(at === 'target' ? ctx.targetPoint : ctx.origin);
  root.position.y = height;
  const R = maxR || ctx.radius;
  const g = geo('ring', () => new THREE.RingGeometry(0.85, 1, 40));
  const mat = addMat(ctx.palette[color] || ctx.palette.primary, 0);
  const ring = new THREE.Mesh(g, mat);
  ring.rotation.x = -Math.PI / 2;
  const disc = new THREE.Mesh(
    geo('disc', () => new THREE.CircleGeometry(1, 32)),
    addMat(ctx.palette.glow, 0),
  );
  disc.rotation.x = -Math.PI / 2;
  root.add(ring, disc);
  const b = base(ctx, root);
  b.onPhase = (p) => (p === 'burst' && shake ? { shake } : null);
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    if (phase === 'charge') {
      disc.material.opacity = 0.3 * p;
      disc.scale.setScalar(R * 0.3 * p + 0.01);
    } else if (phase === 'burst') {
      const s = R * (0.2 + 0.8 * p);
      ring.scale.set(s, s, 1);
      mat.opacity = 0.9;
      disc.scale.setScalar(R * 0.4);
      disc.material.opacity = 0.5 * (1 - p);
    } else {
      mat.opacity = 0.9 * (1 - p);
      disc.material.opacity = 0;
    }
  };
  return b;
}

// Hào quang quanh thân (hao_quang) – bám theo ctx.origin
function aura(ctx, { color = 'primary', hex, height = 1.6, pulse = 4 } = {}) {
  const root = new THREE.Group();
  const c = hex ? new THREE.Color(hex) : ctx.palette[color] || ctx.palette.primary;
  const mat = addMat(c, 0);
  const cyl = new THREE.Mesh(
    geo('aura_cyl', () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, true)),
    mat,
  );
  cyl.position.y = height / 2;
  cyl.scale.set(ctx.radius * 1.1, height, ctx.radius * 1.1);
  const ringMat = addMat(c, 0);
  const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(0.85, 1, 40)), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.scale.setScalar(ctx.radius * 1.2);
  root.add(cyl, ring);
  const b = base(ctx, root);
  let time = 0;
  b.update = (dt, phase, t) => {
    time += dt;
    root.position.set(ctx.origin.x, ctx.origin.y, ctx.origin.z);
    const p = prog(ctx, phase, t);
    let k = 1;
    if (phase === 'charge') k = p;
    else if (phase === 'fade') k = 1 - p;
    const wob = 0.75 + 0.25 * Math.sin(time * pulse);
    mat.opacity = 0.22 * k * wob;
    ringMat.opacity = 0.6 * k * wob;
  };
  return b;
}

// Cột trồi lên (bẫy cột, cổng, ấn triện)
function pillar(ctx, { color = 'primary', height = 4, groundRing = true, radiusMul = 1 } = {}) {
  const root = new THREE.Group();
  root.position.copy(ctx.origin);
  const r = ctx.radius * radiusMul;
  const mat = addMat(ctx.palette[color] || ctx.palette.primary, 0);
  const cyl = new THREE.Mesh(geo('pillar', () => new THREE.CylinderGeometry(1, 1, 1, 16, 1, true)), mat);
  cyl.scale.set(r, 0.01, r);
  root.add(cyl);
  const ringMat = addMat(ctx.palette.glow, 0);
  const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(0.85, 1, 40)), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.scale.setScalar(r * 1.3);
  if (groundRing) root.add(ring);
  const b = base(ctx, root);
  let time = 0;
  b.update = (dt, phase, t) => {
    time += dt;
    const p = prog(ctx, phase, t);
    if (phase === 'charge') {
      ringMat.opacity = 0.8 * p;
      mat.opacity = 0;
    } else if (phase === 'burst') {
      const h = height * Math.min(1, p * 4 + 0.001);
      cyl.scale.y = h;
      cyl.position.y = h / 2;
      mat.opacity = 0.28 + 0.08 * Math.sin(time * 10);
      ringMat.opacity = 0.9;
    } else {
      mat.opacity = 0.3 * (1 - p);
      ringMat.opacity = 0.9 * (1 - p);
    }
  };
  return b;
}

// Rễ / gai trồi lên trong vùng tròn
function spikes(ctx, { hex = '#6b4a2a', count = 5, height = 1.4 } = {}) {
  const root = new THREE.Group();
  root.position.copy(ctx.targetPoint);
  const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9, transparent: true });
  const g = geo('spike', () => new THREE.ConeGeometry(0.22, 1, 6));
  const list = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random();
    const d = ctx.radius * (0.2 + Math.random() * 0.6);
    const m = new THREE.Mesh(g, mat);
    m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    m.rotation.z = (Math.random() - 0.5) * 0.5;
    m.userData.h = height * (0.6 + Math.random() * 0.5);
    m.scale.set(1, 0.01, 1);
    root.add(m);
    list.push(m);
  }
  const b = base(ctx, root);
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    const k = phase === 'charge' ? 0 : phase === 'burst' ? Math.min(1, p * 3) : 1 - p;
    for (const m of list) {
      const h = Math.max(0.01, m.userData.h * k);
      m.scale.y = h;
      m.position.y = h / 2;
    }
  };
  return b;
}

// Quái chết: thân tan thành hạt sáng bay lên
function dissolve(ctx) {
  const s = sparks(ctx, { count: 10, speed: 1.5, up: 4, color: 'glow', size: 0.14, life: 0.15 });
  return s;
}

// Dự phòng: quả cầu sáng nhấp nháy
function orb(ctx, { color = 'primary', size = 0.6, at = 'origin' } = {}) {
  const root = new THREE.Group();
  root.position.copy(at === 'target' ? ctx.targetPoint : ctx.origin);
  root.position.y += 1;
  const mat = addMat(ctx.palette[color] || ctx.palette.primary, 0);
  const m = new THREE.Mesh(geo('orb', () => new THREE.SphereGeometry(1, 16, 12)), mat);
  root.add(m);
  const b = base(ctx, root);
  b.update = (dt, phase, t) => {
    const p = prog(ctx, phase, t);
    const k = phase === 'charge' ? p : phase === 'burst' ? 1 : 1 - p;
    m.scale.setScalar(size * (0.5 + 0.5 * k) * (phase === 'burst' ? 1 + 0.4 * p : 1));
    mat.opacity = 0.7 * k;
  };
  return b;
}

// ---- Bảng vfxId → hiệu ứng tạm ----
const TABLE = {
  tt_dk_attack: (c) => slash(c, { thickness: 0.5 }),
  tt_dk_attack3: (c) => slash(c, { thickness: 0.8 }),
  tia_trung_don: (c) => sparks(c, { count: 6, speed: 7 }),
  hieu_ung_kim: (c) => aura(c, { color: 'primary', height: 1.8, pulse: 9 }),
  hieu_ung_moc: (c) => aura(c, { color: 'primary', height: 1.8, pulse: 4 }),
  hieu_ung_thuy: (c) => aura(c, { color: 'primary', height: 0.8, pulse: 2 }),
  hieu_ung_hoa: (c) => aura(c, { color: 'primary', height: 1.8, pulse: 9 }),
  hieu_ung_tho: (c) => aura(c, { color: 'secondary', height: 0.6, pulse: 0 }),
  hoa_an_no: (c) => ringBurst(c, { at: 'origin', color: 'primary', shake: 0.15 }),
  binh_hp: (c) => aura(c, { hex: '#ff5a6a', height: 2.0, pulse: 6 }),
  canh_bao_tron: (c) => warning(c, 'circle'),
  canh_bao_duong: (c) => warning(c, 'line'),
  canh_bao_non: (c) => warning(c, 'cone'),
  ho_xam_vo: (c) => slash(c, { color: 'glow', height: 0.8, thickness: 0.25 }),
  tinh_linh_cay_goi_re: (c) => spikes(c, { hex: '#5d4a2a', count: 6 }),
  ho_tinh_gam: (c) => ringBurst(c, { at: 'origin', maxR: 5, color: 'glow', shake: 0.2 }),
  quai_xuat_hien: (c) => ringBurst(c, { at: 'origin', color: 'dark' }),
  quai_chet: (c) => dissolve(c),
  tinh_anh_cuong_bao: (c) => aura(c, { hex: '#ff2a1a' }),
  tinh_anh_phan_don: (c) => aura(c, { hex: '#e0e0e0', pulse: 2 }),
  tinh_anh_hut_mau: (c) => aura(c, { hex: '#c0102a', pulse: 3 }),
  tinh_anh_tach_doi: (c) => aura(c, { hex: '#9be8ff', pulse: 12 }),
  tinh_anh_khien_ngu_hanh: (c) => aura(c, { color: 'primary', pulse: 2 }),
  dong_nhan_thuc_tinh: (c) => ringBurst(c, { at: 'origin', maxR: 5, shake: 0.4 }),
  dong_nhan_chem: (c) => slash(c, { thickness: 0.8, shake: 0.3 }),
  dong_nhan_dam_dat: (c) => ringBurst(c, { at: 'origin', shake: 0.5 }),
  dong_nhan_doi_hanh: (c) => ringBurst(c, { at: 'origin', maxR: 6, shake: 0.4 }),
  dong_nhan_mua_dong: (c) => ringBurst(c, { at: 'target', shake: 0.15 }),
  boss_cuong_no: (c) => aura(c, { hex: '#ff2a1a', height: 3.5, pulse: 6 }),
  boss_chet: (c) => ringBurst(c, { at: 'origin', maxR: 6, color: 'glow', shake: 0.6 }),
  bay_cot_kim: (c) => pillar(c, { height: 4.5 }),
  // Cột bẫy 4 hành còn lại (việc 3.3): tạm, chờ AI VFX làm bản thật (docs/hinh-dich/DonHang_MapTheoHanh.md)
  // Đánh thường vũ khí nghề (việc 3.10): tạm, chờ AI VFX
  ds_kd_attack: (c) => slash(c, { thickness: 0.5 }),
  ds_rx_attack: (c) => slash(c, { thickness: 0.9, shake: 0.2 }),
  ds_gi_attack: (c) => slash(c, { thickness: 0.3 }),
  ps_cc_attack: (c) => pillar(c, { color: 'glow', height: 1, radiusMul: 0.2 }),
  ps_gt_t_attack: (c) => ringBurst(c, { at: 'target' }),
  // Skill vũ khí phụ (việc 3.11): tạm, chờ AI VFX
  ds_dg_skill: (c) => slash(c, { thickness: 0.5, shake: 0.15 }),
  ds_kh_skill: (c) => aura(c, { color: 'secondary', pulse: 3 }),
  ds_tv_skill: (c) => ringBurst(c, { at: 'origin', shake: 0.2 }),
  xt_pt_skill: (c) => ringBurst(c, { at: 'origin', color: 'secondary' }),
  xt_lc_skill: (c) => ringBurst(c, { at: 'origin', shake: 0.2 }),
  xt_at_skill: (c) => aura(c, { hex: '#8fd08a', pulse: 2 }),
  ps_qb_skill: (c) => ringBurst(c, { at: 'origin', color: 'glow' }),
  ps_bu_skill: (c) => ringBurst(c, { at: 'origin', color: 'secondary' }),
  ps_mt_skill: (c) => ringBurst(c, { at: 'origin', maxR: c.radius }),
  // Tia sét thiên kiếp (việc 3.8): tạm, chờ AI VFX
  loi_kiep_giang: (c) => pillar(c, { color: 'glow', height: 14, radiusMul: 0.35, groundRing: true }),
  // Bầu trời bão và trống đồng thiên kiếp (việc 3.8): tạm để hiện nút trong vfx-lab, bản thật do AI VFX
  loi_kiep_troi: (c) => aura(c, { hex: '#d9a441', pulse: 2 }),
  bay_cot_moc: (c) => pillar(c, { height: 4 }),
  bay_cot_thuy: (c) => pillar(c, { height: 4.5 }),
  bay_cot_hoa: (c) => pillar(c, { height: 5 }),
  bay_cot_tho: (c) => pillar(c, { height: 3.5, radiusMul: 1.1 }),
  ket_gioi_phong_boss: (c) => pillar(c, { height: 3, radiusMul: 1 }),
  cong_qua_map: (c) => pillar(c, { color: 'glow', height: 5 }),
  an_trien_roi: (c) => pillar(c, { color: 'secondary', height: 6, radiusMul: 0.25, groundRing: true }),
  kho_bao_mo: (c) => ringBurst(c, { at: 'origin', color: 'secondary' }),
};

export function placeholderIds() {
  return Object.keys(TABLE);
}

export function createPlaceholder(vfxId, ctx) {
  const make = TABLE[vfxId] || ((c) => orb(c));
  return make(ctx);
}

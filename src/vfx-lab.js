import * as THREE from 'three';
import renderCfg from './data/render.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { loadModels } from './render/assets.js';
import { loadHero, makeHero } from './render/hero.js';
import { makeBronzeMan } from './render/models.js';
import { loadTiger, makeGreyTiger } from './render/tiger.js';
import { Quality } from './render/Quality.js';
import { VfxManager } from './vfx/VfxManager.js';
import { napMonPhu } from './render/mon_phu.js';
import subWeapons from './data/skills/sub_weapons.json';

// Trang thử VFX (GDD 11.5): chọn hiệu ứng, bấm để phát, đổi hành, đổi mức đồ họa, xem FPS và số hạt.
// Chỗ AI VFX thử hiệu ứng mà không cần chơi game — dùng chung Bloom.js và nền phế tích tối như map thật.

const container = document.getElementById('view');
const { renderer, scene, sun, onResize, resize } = createRenderer(
  container,
  {
    ...renderCfg,
    renderer: { ...renderCfg.renderer, fogNear: 200, fogFar: 400 },
  },
  false,
);
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
renderer.domElement.style.display = 'block';
const rig = new CameraRig({ ...renderCfg.camera, distance: 14 }, renderCfg.feel.shakeMaxOffset);
onResize((w, h) => rig.setAspect(w, h));

// Sân thử: tông nền đá phế tích tối sát map 1 để căn Bloom và độ tương phản chuẩn với trong game
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x42382c, roughness: 0.95 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(40, 40, 0x5c4d3c, 0x332b22);
grid.position.y = 0.005;
scene.add(grid);

await Promise.all([loadModels(), loadHero(), loadTiger()]);
const hero = makeHero();
hero.update(0);
scene.add(hero.root);
const target = makeGreyTiger(1.35);
target.root.position.set(0, 0, 4);
target.root.rotation.y = Math.PI;
scene.add(target.root);
// Đồng Nhân (cao 3 m) để thử hiệu ứng boss
const boss = makeBronzeMan().root;
boss.position.set(0, 0, 4);
boss.rotation.y = Math.PI;
boss.visible = false;
scene.add(boss);
const focus = new THREE.Object3D();
focus.position.set(0, 0, 2);
rig.follow(focus);

const HERO = new THREE.Vector3(0, 0, 0);
const TARGET = new THREE.Vector3(0, 0, 4);
const FWD = new THREE.Vector3(0, 0, 1);
const BACK = new THREE.Vector3(0, 0, -1); // hướng mặt của con hổ mẫu (nhìn về nhân vật)

// Tham số thử cho từng vfxId (khớp docs/DonHangVFX_GD1.md)
const PRESET = {
  tt_dk_attack: { origin: HERO, angle: 180, range: 2.2, radius: 2.2 },
  tt_dk_attack3: { origin: HERO, angle: 300, range: 2.4, radius: 2.4, swing: -1 },
  // fly: đạn bay m/s tới chỗ hổ rồi tắt; nhịp 3 trong game có radius 0.1875
  tt_cg_attack: { origin: HERO.clone().setY(1.2), radius: 0.15, range: 11, live: true, fly: 28 },
  tt_cg_attack3: { origin: HERO.clone().setY(1.2), radius: 0.131, range: 11, live: true, fly: 28 },
  tt_nt_attack: { origin: HERO.clone().setY(1.2), radius: 0.15, range: 10, live: true, fly: 25 },
  tt_nt_attack3: { origin: HERO.clone().setY(1.2), radius: 0.1875, range: 10, live: true, fly: 25 },
  dan_khi: { origin: HERO.clone().setY(1.2), radius: 0.13, range: 1, live: true, fly: 3 },
  sang_tay: { origin: HERO.clone().setY(1.2), radius: 0.14, range: 1, live: true },
  tia_trung_don: { origin: TARGET },
  hieu_ung_kim: { origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  hieu_ung_moc: { element: 'moc', origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  hieu_ung_thuy: { element: 'thuy', origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  hieu_ung_hoa: { element: 'hoa', origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  hieu_ung_tho: { element: 'tho', origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  hoa_an_no: { element: 'hoa', origin: TARGET, radius: 2.5, range: 1.1 },
  canh_bao_tron: { targetPoint: TARGET, radius: 2.2 },
  canh_bao_duong: { origin: HERO, radius: 0.9, range: 5 },
  canh_bao_non: { origin: HERO, angle: 90, range: 5, radius: 5 },
  canh_bao_than: { origin: TARGET, direction: FWD, faceYaw: 0.35, radius: 0.7, range: 1.485, live: true },
  canh_bao_dat_troi: { targetPoint: new THREE.Vector3(0, 0, 2), radius: 1.5 },
  ho_xam_vo: { origin: TARGET, direction: BACK, angle: 90, range: 1.2, radius: 1 },
  tinh_linh_cay_goi_re: { targetPoint: TARGET, radius: 1.5 },
  ho_tinh_gam: { origin: HERO, angle: 90, range: 5, radius: 5 },
  quai_xuat_hien: { origin: TARGET, radius: 1 },
  quai_chet: { origin: TARGET, radius: 0.6, range: 1.1 },
  dong_nhan_thuc_tinh: { origin: TARGET, direction: BACK, radius: 1, range: 3, model: 'boss' },
  dong_nhan_chem: { origin: TARGET, direction: BACK, angle: 120, range: 4, radius: 4, model: 'boss' },
  dong_nhan_dam_dat: { origin: TARGET, direction: BACK, radius: 4, range: 3, model: 'boss' },
  dong_nhan_doi_hanh: { origin: TARGET, direction: BACK, radius: 1, range: 3, element: 'hoa', model: 'boss' },
  dong_nhan_mua_dong: { targetPoint: new THREE.Vector3(0, 0, 1.8), radius: 1.5, element: 'hoa', model: 'boss' },
  boss_cuong_no: { origin: TARGET, direction: BACK, radius: 1, range: 3, live: true, model: 'boss' },
  boss_chet: { origin: TARGET, direction: BACK, radius: 1, range: 3, model: 'boss' },
  tan_vien_phap_luan: { origin: TARGET, direction: BACK, radius: 1.55, range: 4.8, live: true, model: 'boss' },
  tan_vien_mach_rong: { origin: TARGET, direction: BACK, radius: 5.2, range: 4.8, model: 'boss' },
  tan_vien_loi_tru: { targetPoint: new THREE.Vector3(0, 0, 1.8), radius: 1.75, element: 'kim', model: 'boss' },
  bay_cot_kim: { origin: HERO, radius: 1, model: 'none' },
  bay_cot_moc: { element: 'moc', origin: HERO, radius: 1, model: 'none' },
  bay_cot_thuy: { element: 'thuy', origin: HERO, radius: 1, model: 'none' },
  bay_cot_hoa: { element: 'hoa', origin: HERO, radius: 1, model: 'none' },
  bay_cot_tho: { element: 'tho', origin: HERO, radius: 1, model: 'none' },
  loi_kiep_giang: { element: 'kim', origin: TARGET, radius: 1.65 },
  loi_kiep_troi: { element: 'kim', origin: new THREE.Vector3(0, 0, 2), radius: 9, loop: true },
  ket_gioi_phong_boss: { origin: TARGET, direction: BACK, radius: 2, range: 2.6, model: 'none' },
  cong_qua_map: { origin: TARGET, radius: 1.5, model: 'none' },
  an_trien_roi: { origin: TARGET, targetPoint: HERO, radius: 1, live: true, model: 'none' },
  cot_sang_do_quy: { origin: TARGET, kind: '#b56bff', giaiRank: 3, model: 'none' },
  'cot_sang_do_quy#thien': { origin: TARGET, kind: 'thien', prismatic: true, giaiRank: 4, model: 'none' },
  kho_bao_mo: { origin: TARGET, direction: BACK, radius: 1, model: 'none' },
  hao_quang_ngoc: { origin: HERO.clone().setY(1.2), radius: 0.045 },
  len_tang: { origin: HERO, radius: 1.45, live: true },
  uong_mat_ong: { origin: HERO, live: true },
  hoi_linh_luc: { element: 'thuy', origin: HERO, live: true },
  nhat_tien: { origin: TARGET },
  tho_ren_dap_de: { origin: TARGET },
  // Vũ khí Đấu sĩ (phiên 19 + nhịp 3)
  ds_kd_attack: { origin: HERO, angle: 180, range: 2.2, radius: 2.2 },
  ds_kd_attack3: { origin: HERO, angle: 300, range: 2.4, radius: 2.4, swing: -1 },
  ds_rx_attack: { origin: HERO, angle: 300, range: 2.6, radius: 2.6, swing: -1 },
  ds_rx_attack3: { origin: HERO, angle: 360, range: 3.2, radius: 3.2, swing: -1 },
  // Vũ khí Xạ tiễn (phiên 20)
  xt_cu_attack: { origin: HERO.clone().setY(1.2), radius: 0.15, range: 12, live: true, fly: 32 },
  xt_cu_attack3: { origin: HERO.clone().setY(1.2), radius: 0.18, range: 12, live: true, fly: 32 },
  xt_no_attack: { origin: HERO.clone().setY(1.1), radius: 0.14, range: 8, live: true, fly: 26 },
  xt_no_attack3: { origin: HERO.clone().setY(1.1), radius: 0.17, range: 8, live: true, fly: 26 },
  xt_pc_attack: { origin: HERO.clone().setY(1.2), radius: 0.12, range: 10, live: true, fly: 35 },
  xt_pc_attack3: { origin: HERO.clone().setY(1.2), radius: 0.15, range: 10, live: true, fly: 35 },
  // Skill vũ khí phụ (phiên 23): tham số đúng như SubSkill.js truyền trong game
  xt_pt_skill: { origin: TARGET, targetPoint: new THREE.Vector3(0, 1.2, 0.5), radius: 6, live: true, timing: { charge: 80, burst: 3000, fade: 300 } },
  xt_lc_skill: { origin: HERO, targetPoint: TARGET, radius: 3.0 },
  xt_at_skill: { origin: HERO, radius: 1, live: true },
  // Vũ khí Pháp sư (phiên 21a + 21b)
  ps_cc_attack: { origin: HERO, direction: FWD, range: 10, radius: 0.4, size: 1, live: true },
  ps_cc_attack3: { origin: HERO, direction: FWD, range: 10, radius: 0.5, size: 1.25, live: true },
  ps_ql_attack: { origin: HERO.clone().setY(1.0), radius: 0.4, range: 7, live: true, fly: 14 },
  ps_qb_skill: { origin: HERO, direction: FWD, radius: 7 },
  ps_bu_skill: { origin: HERO, targetPoint: new THREE.Vector3(0, 0, 5), radius: 1, kind: 'roi_di' },
  'ps_bu_skill#hien_ra': { origin: new THREE.Vector3(0, 0, 5), targetPoint: HERO, radius: 2, kind: 'hien_ra' },
  ps_mt_skill: { origin: HERO, radius: 1.5, live: true, kind: 'bay', timing: { charge: 100, burst: 15000, fade: 200 } },
  'ps_mt_skill#no': { origin: TARGET, radius: 3.0, kind: 'no' },
  // Giáo (phiên 19b): origin là mũi giáo, đòn 1 chếch lên 11°, đòn 3 ngang
  // 19c: tầm 2,5 m (đòn 3 là 3,1 m) tính từ chân; targetPoint là điểm cuối đường đâm, cách mũi giáo 0,6 m (đòn 3: 1,1 m)
  ds_gi_attack: { origin: new THREE.Vector3(0, 1.5, 1.9), targetPoint: new THREE.Vector3(0, 1.62, 2.49), direction: new THREE.Vector3(0, 0.19, 0.98).normalize(), range: 2.5, radius: 2.5 },
  // Gậy thần: thiên thạch rơi chéo 45° từ trời xuống hổ (meteor: lab tự dời origin như game), tip: đầu gậy giơ chéo
  ps_gt_attack: { meteor: true, targetPoint: TARGET, radius: 0.15, range: 11, size: 1, tip: new THREE.Vector3(-0.25, 2.3, 0.9) },
  ps_gt_attack3: { meteor: true, targetPoint: TARGET, radius: 0.1875, range: 11, size: 1.25, tip: new THREE.Vector3(0.6, 2.05, 0.15) },
  ps_gt_t_attack: { origin: TARGET, targetPoint: TARGET, radius: 0.15, range: 11, size: 1, tip: new THREE.Vector3(-0.25, 2.3, 0.9) },
  ps_gt_t_attack3: { origin: TARGET, targetPoint: TARGET, radius: 0.1875, range: 11, size: 1.25, tip: new THREE.Vector3(0.6, 2.05, 0.15) },
  ds_gi_attack3: { origin: new THREE.Vector3(0, 1.2, 2), targetPoint: new THREE.Vector3(0, 1.2, 3.1), direction: FWD, range: 3.1, radius: 3.1 },
  ds_dg_skill: { origin: TARGET, targetPoint: HERO, direction: FWD, radius: 1.2, range: 1.2 },
  ds_kh_skill: { origin: HERO, radius: 1.2, range: 1.2, live: true },
  ds_tv_skill: { origin: HERO, radius: 9, range: 9 },
  // Lửa đèn trụ biểu: 5 ngọn cùng lúc như phòng mẫu, origin là tâm đáy ô đèn
  lua_den: {
    element: 'hoa',
    origin: new THREE.Vector3(0, 1.9, 4),
    more: [[-4, 4], [-4, 0], [4, 0], [4, 4]].map(([x, z]) => new THREE.Vector3(x, 1.9, z)),
    radius: 0.18,
    range: 0.36,
    model: 'none',
  },
};
for (const id of [
  'tinh_anh_cuong_bao',
  'tinh_anh_phan_don',
  'tinh_anh_hut_mau',
  'tinh_anh_tach_doi',
  'tinh_anh_khien_ngu_hanh',
])
  // Cỡ tinh anh Hổ thành tinh: gấp 1,5 hổ xám
  PRESET[id] = { origin: TARGET, targetPoint: HERO, direction: BACK, radius: 0.9, range: 1.65, live: true, scale: 1.5 };

const elSel = document.getElementById('element');
const qSel = document.getElementById('quality');
const list = document.getElementById('list');
const stats = document.getElementById('stats');
let vfx = new VfxManager(scene, { quality: qSel.value });
const quality = new Quality({ renderer, sun, resize, vfx });
quality.set(qSel.value);
let current = null;
let handle = null;
let extras = []; // các bản phát kèm (preset có more)
let loopOn = false;
let swing = 1;
let shot = null; // đạn đang bay (preset có fly)
let fall = null; // thiên thạch đang rơi (preset có meteor)
const METEOR_H = 5; // khớp combo.json meteor.height
const FALL_DIR = new THREE.Vector3(FWD.x, -1, FWD.z).normalize();
const SKY = TARGET.clone().addScaledVector(FALL_DIR, -METEOR_H / -FALL_DIR.y);

qSel.addEventListener('change', () => {
  vfx.clear();
  vfx = new VfxManager(scene, { quality: qSel.value });
  quality.vfx = vfx;
  quality.set(qSel.value);
  handle = null;
  extras = [];
});

function play(id) {
  if (handle || extras.length) {
    for (const h of [handle, ...extras]) if (h) vfx.release(h);
    handle = null;
    extras = [];
  }
  current = id;
  for (const b of list.children) b.classList.toggle('on', b.dataset.id === id);
  const p = PRESET[id] || { origin: TARGET, radius: 1.2 };
  swing = -swing;
  target.root.scale.setScalar((p.scale || 1) * 1.35);
  target.root.rotation.y = p.faceYaw ?? Math.PI;
  target.root.visible = !p.model;
  boss.visible = p.model === 'boss';
  shot = null;
  fall = p.meteor ? { pos: SKY.clone() } : null;
  // 'id#biến_thể': cùng một hiệu ứng, khác kind
  const start = (origin) => vfx.play(id.split('#')[0], {
    host: p.model === 'boss' ? boss : target.root,
    element: p.element || elSel.value,
    origin: fall ? fall.pos : p.fly ? (shot = { pos: origin.clone(), fly: p.fly }).pos : origin.clone(),
    targetPoint: (p.targetPoint || origin).clone(),
    direction: p.meteor ? FALL_DIR : p.direction || FWD,
    ...(p.tip && { tip: p.tip.clone() }),
    ...(p.size && { size: p.size }),
    ...(p.kind && { kind: p.kind }),
    ...(p.giaiRank !== undefined && { giaiRank: p.giaiRank }),
    ...(p.prismatic !== undefined && { prismatic: p.prismatic }),
    ...(p.timing && { timing: p.timing }),
    live: p.live,
    radius: p.radius,
    angle: p.angle,
    range: p.range,
    swing: p.swing ?? swing,
  });
  handle = start(p.origin || TARGET);
  extras = (p.more || []).map(start);
}

for (const id of [...VfxManager.listIds(), ...Object.keys(PRESET).filter((k) => k.includes('#'))]) {
  const b = document.createElement('button');
  b.dataset.id = id;
  b.innerHTML = `${id}<span class="tag">${VfxManager.hasReal(id.split('#')[0]) ? 'THẬT' : 'tạm'}</span>`;
  b.addEventListener('click', () => play(id));
  list.appendChild(b);
}

document.getElementById('replay').addEventListener('click', () => current && play(current));
const loopBtn = document.getElementById('loop');
loopBtn.addEventListener('click', () => {
  loopOn = !loopOn;
  loopBtn.textContent = `Lặp: ${loopOn ? 'Bật' : 'Tắt'}`;
});
document.getElementById('release').addEventListener('click', () => [handle, ...extras].forEach((h) => vfx.release(h)));

// Nạp trước model vũ khí phụ như game làm khi chọn vũ khí
for (const w of subWeapons.data || subWeapons) napMonPhu(w.id);

resize();
rig.snap();

let last = performance.now();
let frames = 0;
let acc = 0;
let fps = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  const simDt = vfx.consumeHitStop(dt);
  if (shot && handle?.phase === 'burst' && simDt > 0) {
    shot.pos.addScaledVector(FWD, shot.fly * simDt);
    if (shot.pos.distanceTo(HERO) >= TARGET.distanceTo(HERO) - 0.6) {
      vfx.release(handle);
      shot = null;
    }
  }
  if (fall && handle?.phase === 'burst' && simDt > 0) {
    const k = Math.min(1, (handle.t - handle.timing.charge) / handle.timing.burst);
    fall.pos.copy(SKY).lerp(TARGET, k);
  }
  vfx.update(simDt, dt);
  const chargingTiger = current === 'canh_bao_than' && handle?.phase === 'charge';
  target.animate(simDt, {
    speed: 0,
    windup: chargingTiger ? Math.min(1, (handle.t || 0) / Math.max(1, handle.timing?.charge || 800)) : 0,
    strike: false,
    move: 'vo',
  });
  if (loopOn && current && !vfx.isAlive(handle)) play(current);
  rig.shake = vfx.shakeAmount;
  rig.update(dt);
  quality.bloom.render(scene, rig.camera);
  frames++;
  acc += dt;
  if (acc >= 0.5) {
    fps = Math.round(frames / acc);
    frames = 0;
    acc = 0;
  }
  stats.textContent = `${fps} FPS\nHiệu ứng: ${vfx.stats.active}\nNgân sách hạt: ${vfx.stats.particles}\nHiệu ứng thật: ${vfx.stats.real}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.getElementById('retrigger').addEventListener('click', () => vfx.retrigger(handle));

window.__lab = { vfx: () => vfx, play, handle: () => handle, renderer, scene, rig, target, boss, hero };

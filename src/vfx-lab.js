import * as THREE from 'three';
import renderCfg from './data/render.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { loadModels } from './render/assets.js';
import { loadHero, makeHero } from './render/hero.js';
import { makeBronzeMan } from './render/models.js';
import { loadTiger, makeGreyTiger } from './render/tiger.js';
import { VfxManager } from './vfx/VfxManager.js';

// Trang thử VFX (GDD 11.5): chọn hiệu ứng, bấm để phát, đổi hành, đổi mức đồ họa, xem FPS và số hạt.
// Chỗ AI VFX thử hiệu ứng mà không cần chơi game.

const container = document.getElementById('view');
const { renderer, scene, onResize, resize } = createRenderer(container, {
  ...renderCfg,
  renderer: { ...renderCfg.renderer, fogNear: 200, fogFar: 400 },
});
const rig = new CameraRig({ ...renderCfg.camera, distance: 14 }, renderCfg.feel.shakeMaxOffset);
onResize((w, h) => rig.setAspect(w, h));

// Sân thử: nền cùng màu gạch map thật, có lưới 1m
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x7a5730, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(40, 40, 0x8f6c42, 0x6c4c2a);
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
  binh_hp: { origin: HERO, radius: 0.5, range: 1.7 },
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
  dong_nhan_mua_dong: { targetPoint: HERO, radius: 1.5, element: 'hoa', model: 'boss' },
  boss_cuong_no: { origin: TARGET, direction: BACK, radius: 1, range: 3, live: true, model: 'boss' },
  boss_chet: { origin: TARGET, direction: BACK, radius: 1, range: 3, model: 'boss' },
  bay_cot_kim: { origin: HERO, radius: 1, model: 'none' },
  ket_gioi_phong_boss: { origin: TARGET, direction: BACK, radius: 2, range: 2.6, model: 'none' },
  cong_qua_map: { origin: TARGET, radius: 1.5, model: 'none' },
  an_trien_roi: { origin: TARGET, targetPoint: HERO, radius: 1, live: true, model: 'none' },
  kho_bao_mo: { origin: TARGET, direction: BACK, radius: 1, model: 'none' },
  hao_quang_ngoc: { origin: HERO.clone().setY(1.2), radius: 0.045 },
  // Vũ khí Đấu sĩ (phiên 19)
  ds_kd_attack: { origin: HERO, angle: 60, range: 2.5, radius: 2.5 },
  ds_rx_attack: { origin: HERO, angle: 120, range: 3.5, radius: 3.5 },
  // Giáo (phiên 19b): origin là mũi giáo, đòn 1 chếch lên 11°, đòn 3 ngang
  // 19c: tầm 2,5 m (đòn 3 là 3,1 m) tính từ chân; targetPoint là điểm cuối đường đâm, cách mũi giáo 0,6 m (đòn 3: 1,1 m)
  ds_gi_attack: { origin: new THREE.Vector3(0, 1.5, 1.9), targetPoint: new THREE.Vector3(0, 1.62, 2.49), direction: new THREE.Vector3(0, 0.19, 0.98).normalize(), range: 2.5, radius: 2.5 },
  // Gậy thần: thiên thạch rơi chéo 45° từ trời xuống hổ (meteor: lab tự dời origin như game), tip: đầu gậy giơ chéo
  ps_gt_attack: { meteor: true, targetPoint: TARGET, radius: 0.15, range: 11, size: 1, tip: new THREE.Vector3(-0.25, 2.3, 0.9) },
  ps_gt_attack3: { meteor: true, targetPoint: TARGET, radius: 0.1875, range: 11, size: 1.25, tip: new THREE.Vector3(0.6, 2.05, 0.15) },
  ps_gt_t_attack: { origin: TARGET, targetPoint: TARGET, radius: 0.15, range: 11, size: 1, tip: new THREE.Vector3(-0.25, 2.3, 0.9) },
  ps_gt_t_attack3: { origin: TARGET, targetPoint: TARGET, radius: 0.1875, range: 11, size: 1.25, tip: new THREE.Vector3(0.6, 2.05, 0.15) },
  ds_gi_attack3: { origin: new THREE.Vector3(0, 1.2, 2), targetPoint: new THREE.Vector3(0, 1.2, 3.1), direction: FWD, range: 3.1, radius: 3.1 },
  ds_dg_skill: { origin: TARGET, direction: FWD, radius: 1.2, range: 1.2 },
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
  handle = null;
  extras = [];
});

function play(id) {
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
  const start = (origin) => vfx.play(id, {
    host: p.model === 'boss' ? boss : target.root,
    element: p.element || elSel.value,
    origin: fall ? fall.pos : p.fly ? (shot = { pos: origin.clone(), fly: p.fly }).pos : origin.clone(),
    targetPoint: (p.targetPoint || origin).clone(),
    direction: p.meteor ? FALL_DIR : p.direction || FWD,
    ...(p.tip && { tip: p.tip.clone() }),
    ...(p.size && { size: p.size }),
    live: p.live,
    radius: p.radius,
    angle: p.angle,
    range: p.range,
    swing: p.swing ?? swing,
  });
  handle = start(p.origin || TARGET);
  extras = (p.more || []).map(start);
}

for (const id of VfxManager.listIds()) {
  const b = document.createElement('button');
  b.dataset.id = id;
  b.innerHTML = `${id}<span class="tag">${VfxManager.hasReal(id) ? 'THẬT' : 'tạm'}</span>`;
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

resize();
rig.snap();

let last = performance.now();
let frames = 0;
let acc = 0;
let fps = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  vfx.consumeHitStop(dt);
  if (shot && handle?.phase === 'burst') {
    shot.pos.addScaledVector(FWD, shot.fly * dt);
    if (shot.pos.distanceTo(HERO) >= TARGET.distanceTo(HERO) - 0.6) {
      vfx.release(handle);
      shot = null;
    }
  }
  if (fall && handle?.phase === 'burst') {
    const k = Math.min(1, (handle.t - handle.timing.charge) / handle.timing.burst);
    fall.pos.copy(SKY).lerp(TARGET, k);
  }
  vfx.update(dt);
  const chargingTiger = current === 'canh_bao_than' && handle?.phase === 'charge';
  target.animate(dt, {
    speed: 0,
    windup: chargingTiger ? Math.min(1, (handle.t || 0) / Math.max(1, handle.timing?.charge || 800)) : 0,
    strike: false,
    move: 'vo',
  });
  if (loopOn && current && !vfx.isAlive(handle)) play(current);
  rig.shake = vfx.shakeAmount;
  rig.update(dt);
  renderer.render(scene, rig.camera);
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

import * as THREE from 'three';
import renderCfg from './data/render.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { makeHero, makeTiger } from './render/models.js';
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

// Sân thử: nền tối có lưới 1m
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x3a2f22, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(40, 40, 0x6b5a40, 0x4a3d2c);
grid.position.y = 0.005;
scene.add(grid);

const hero = makeHero();
scene.add(hero.root);
const target = makeTiger(1);
target.root.position.set(0, 0, 4);
target.root.rotation.y = Math.PI;
scene.add(target.root);
const focus = new THREE.Object3D();
focus.position.set(0, 0, 2);
rig.follow(focus);

const HERO = new THREE.Vector3(0, 0, 0);
const TARGET = new THREE.Vector3(0, 0, 4);
const FWD = new THREE.Vector3(0, 0, 1);

// Tham số thử cho từng vfxId (khớp docs/DonHangVFX_GD1.md)
const PRESET = {
  tt_dk_attack: { origin: HERO, angle: 60, range: 2.5, radius: 2.5 },
  tia_trung_don: { origin: TARGET },
  hieu_ung_kim: { origin: TARGET, radius: 0.6, range: 1.1, follow: true },
  binh_hp: { origin: HERO, radius: 0.6 },
  canh_bao_tron: { targetPoint: TARGET, radius: 1.5 },
  canh_bao_duong: { origin: HERO, radius: 0.6, range: 4 },
  canh_bao_non: { origin: HERO, angle: 90, range: 5, radius: 5 },
  ho_xam_vo: { origin: TARGET, angle: 90, range: 1.2, radius: 1 },
  tinh_linh_cay_goi_re: { targetPoint: TARGET, radius: 1.5 },
  ho_tinh_gam: { origin: HERO, angle: 90, range: 5, radius: 5 },
  quai_xuat_hien: { origin: TARGET, radius: 1 },
  quai_chet: { origin: TARGET, radius: 0.6, range: 1.1 },
  dong_nhan_thuc_tinh: { origin: TARGET, radius: 2 },
  dong_nhan_chem: { origin: HERO, angle: 120, range: 4, radius: 4 },
  dong_nhan_dam_dat: { origin: HERO, radius: 4 },
  dong_nhan_doi_hanh: { origin: TARGET, radius: 2, element: 'hoa' },
  dong_nhan_mua_dong: { targetPoint: TARGET, radius: 1.5, element: 'hoa' },
  boss_cuong_no: { origin: TARGET, radius: 1.2 },
  boss_chet: { origin: TARGET, radius: 2 },
  bay_cot_kim: { origin: TARGET, radius: 1 },
  ket_gioi_phong_boss: { origin: TARGET, radius: 2 },
  cong_qua_map: { origin: TARGET, radius: 1.5 },
  an_trien_roi: { origin: TARGET, radius: 1 },
  kho_bao_mo: { origin: TARGET, radius: 1.2 },
};
for (const id of [
  'tinh_anh_cuong_bao',
  'tinh_anh_phan_don',
  'tinh_anh_hut_mau',
  'tinh_anh_tach_doi',
  'tinh_anh_khien_ngu_hanh',
])
  PRESET[id] = { origin: TARGET, radius: 0.8 };

const elSel = document.getElementById('element');
const qSel = document.getElementById('quality');
const list = document.getElementById('list');
const stats = document.getElementById('stats');
let vfx = new VfxManager(scene, { quality: qSel.value });
let current = null;
let handle = null;
let loopOn = false;
let swing = 1;

qSel.addEventListener('change', () => {
  vfx.clear();
  vfx = new VfxManager(scene, { quality: qSel.value });
  handle = null;
});

function play(id) {
  current = id;
  for (const b of list.children) b.classList.toggle('on', b.dataset.id === id);
  const p = PRESET[id] || { origin: TARGET, radius: 1.2 };
  swing = -swing;
  handle = vfx.play(id, {
    element: p.element || elSel.value,
    origin: (p.origin || TARGET).clone(),
    targetPoint: (p.targetPoint || p.origin || TARGET).clone(),
    direction: FWD,
    radius: p.radius,
    angle: p.angle,
    range: p.range,
    swing,
  });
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
document.getElementById('release').addEventListener('click', () => vfx.release(handle));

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
  vfx.update(dt);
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

window.__lab = { vfx: () => vfx, play };

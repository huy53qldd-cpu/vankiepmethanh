import * as THREE from 'three';
import { loadHero, makeHero } from './render/hero.js';
import comboData from './data/combo.json';
import mainWeaponsData from './data/skills/main_weapons.json';

const WEAPON_SPEED_MAP = Object.fromEntries((mainWeaponsData.data || []).map((w) => [w.id, w.attackSpeed]));

// Trang duyệt nhân vật và động tác chém, không thuộc game. Kéo chuột để xoay.
const W = innerWidth;
const H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2);
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.setScissorTest(true);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#b9c3cf');
scene.add(new THREE.HemisphereLight('#ffffff', '#b8a890', 1.7));
const sun = new THREE.DirectionalLight('#fff1d8', 2.2);
sun.position.set(3, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a9a596' }));
ground.receiveShadow = true;
scene.add(sun, ground);
// ?cu: xem nhân vật cũ; ?nu: bắt đầu ở nhân vật nữ
await loadHero(location.search === '?cu' ? new URL('./assets/nhan_vat.glb', import.meta.url).href : undefined);
const hero = makeHero(location.search.includes('nu') ? 'nu' : 'nam');
scene.add(hero.root);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const CHAIN_SWORD = ['cheo_trai', 'cheo_phai', 'ngang'];
const CHAIN_RANGED = ['nhip_1', 'nhip_2', 'nhip_3'];
const BEAT = 0.5; // tốc đánh 2 nhịp mỗi giây như trong game
const WIND = [0, 0, 0.075];
const LEN = WIND.map((w) => BEAT + w);
const TOTAL = LEN.reduce((a, b) => a + b);
let curWepIdx = 0;
const WEAPONS = [
  { id: 'tt_dk', label: 'Đoản kiếm' },
  { id: 'tt_dk', look: 'ds_kd', label: 'Kiếm đồng' },
  { id: 'tt_dk', look: 'ds_gi', label: 'Thương' },
  { id: 'tt_dk', look: 'ds_rx', label: 'Rìu xéo' },
  { id: 'tt_nt', look: 'ps_gt', label: 'Gậy thần' },
  { id: 'tt_nt', label: 'Mảnh ngọc' },
  { id: 'tt_nt', look: 'ps_cc', label: 'Chuỗi cườm' },
  { id: 'ps_ql', look: 'ps_ql', label: 'Quạt lông' },
  { id: 'tt_cg', label: 'Cung gỗ' },
  { id: 'tt_cg', look: 'xt_cu', label: 'Cung đỏ' },
  { id: 'xt_no', look: 'xt_no', label: 'Nỏ Liên Châu' },
  { id: 'xt_pc', look: 'xt_pc', label: 'Phi châm' },
];

function view(c, x, y, w, h) {
  const { yaw = 0.5, pitch = 0.15, dist = 5.4, at = 1, lookX = 0, lookZ = 0, focus } = c;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  cam.position
    .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    .multiplyScalar(dist)
    .add(new THREE.Vector3(lookX, at, lookZ));
  cam.lookAt(lookX, at, lookZ);
  // focus: tên xương cần soi gần
  if (focus) {
    hero.root.updateMatrixWorld(true);
    const b = hero.bones.find((o) => o.name.endsWith(focus)).getWorldPosition(new THREE.Vector3());
    cam.position.add(b).sub(new THREE.Vector3(lookX, at, lookZ));
    cam.lookAt(b);
  }
  renderer.setViewport(x, y, w, h);
  renderer.setScissor(x, y, w, h);
  renderer.render(scene, cam);
}

// Đánh liên tục theo đúng chuỗi nhịp & tốc độ thật trong combo.json + main_weapons.json; run: 0 đứng, 1 chạy
function getWeaponComboTiming(wepEntry) {
  const realId = wepEntry.look || wepEntry.id;
  const steps = comboData.weapons[realId] || comboData.weapons[wepEntry.id] || [];
  const base = 1 / (WEAPON_SPEED_MAP[realId] || WEAPON_SPEED_MAP[wepEntry.id] || 2.0);
  const beats = steps.map((stp) => {
    const finT = stp.time || (typeof stp.finisher === 'object' ? stp.finisher.time : stp.finisher ? 1.15 : 1) || 1;
    const windup = base * (finT - 1);
    const until = base + windup;
    const release = windup + (stp.contact || 0.14);
    return { pose: stp.pose, windup, until, release };
  });
  const tot = beats.reduce((s, b) => s + b.until, 0);
  return { beats, tot };
}

let clock = 0;
let beat = -1;
let attack = true;
let run = 0;
function advance(dt) {
  clock += dt;
  if (attack) {
    const { beats, tot } = getWeaponComboTiming(WEAPONS[curWepIdx]);
    let t = clock % (tot + 0.9);
    let b = 0;
    while (b < beats.length && t >= beats[b].until) t -= beats[b++].until;
    if (b !== beat && b < beats.length) {
      const cur = beats[b];
      const nxt = beats[b + 1];
      hero.play(cur.pose, cur.windup, cur.until, nxt?.pose, cur.release);
    }
    beat = b;
  }
  hero.update(dt, { run, speed: run * 5, calm: !attack && !run && calmMode });
}
function restart() {
  clock = 0;
  beat = -1;
  hero.st.move = null;
}
// Ảnh nhiều khung của cả chuỗi: times là giây tính từ lúc bấm đánh
function sheet(times, cols, opt = {}) {
  live = false;
  restart();
  const rows = Math.ceil(times.length / cols);
  const w = W / cols;
  const h = H / rows;
  let now = 0;
  times.forEach((t, i) => {
    while (now < t - 1e-6) {
      const dt = Math.min(1 / 120, t - now);
      advance(dt);
      now += dt;
    }
    view(opt, (i % cols) * w, H - h * (Math.floor(i / cols) + 1), w, h);
  });
}
function turn(yaws, opt = {}) {
  live = false;
  hero.st.move = null;
  hero.update(0);
  yaws.forEach((yaw, i) => view({ ...opt, yaw }, (i * W) / yaws.length, 0, W / yaws.length, H));
}

let live = true;
let speed = 1;
let eye = { yaw: 0.6, pitch: 0.25, dist: 7 };
let last = performance.now();
renderer.setAnimationLoop(() => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!live) return;
  advance(dt * speed);
  view(eye, 0, 0, W, H);
});

const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;left:12px;bottom:12px;display:flex;gap:8px;flex-wrap:wrap';
const button = (label, f) => {
  const b = document.createElement('button');
  b.textContent = label;
  b.style.cssText = 'font:16px sans-serif;padding:10px 16px;border:0;border-radius:8px;background:#16203c;color:#fff';
  b.onclick = f;
  bar.append(b);
};
let calmMode = false;
button('Đánh', () => ((attack = true), (run = 0), (calmMode = false), restart()));
button('Đứng nghỉ', () => ((attack = false), (run = 0), (calmMode = true), hero.stop()));
button('Đứng thủ', () => ((attack = false), (run = 0), (calmMode = false), hero.stop()));
button('Chạy', () => ((attack = false), (run = 1), (calmMode = false), hero.stop()));
button('Tốc độ thật', () => (speed = 1));
button('Chậm 4 lần', () => (speed = 0.25));
button('Góc gần', () => (eye = { yaw: eye.yaw, pitch: 0.25, dist: 6.2 }));
button('Sau lưng gần', () => (eye = { yaw: Math.PI + 0.18, pitch: 0.34, dist: 5.6 }));
button('Góc trong game (15.1m)', () => (eye = { yaw: Math.PI, pitch: (29 * Math.PI) / 180, dist: 15.1 }));
button('Đổi Nam/Nữ', () => (hero.setGender(hero.gender === 'nu' ? 'nam' : 'nu'), restart()));
button('Vũ khí: Đoản kiếm', function () {
  curWepIdx = (curWepIdx + 1) % WEAPONS.length;
  this.textContent = 'Vũ khí: ' + WEAPONS[curWepIdx].label;
  hero.setWeapon(WEAPONS[curWepIdx].id, WEAPONS[curWepIdx].look);
  restart();
});
let worn = false;
button('Mặc mũ/giáp', () => {
  worn = !worn;
  for (const s of hero.slots) hero.wear(s, worn);
});
document.body.append(bar);
renderer.domElement.onpointermove = (e) => e.buttons && (eye.yaw -= e.movementX * 0.01);
window.__nv = {
  mode: (a, r, c = false) => ((attack = a), (run = r), (calmMode = c), !a && hero.stop()),
  setWep(idxOrId) {
    const idx = typeof idxOrId === 'number' ? idxOrId : WEAPONS.findIndex((w) => (w.look || w.id) === idxOrId);
    if (idx >= 0) {
      curWepIdx = idx;
      hero.setWeapon(WEAPONS[idx].id, WEAPONS[idx].look);
      restart();
    }
  },
  WEAPONS,
  W,
  H,
  bar,
  sheet,
  turn,
  view,
  advance,
  restart,
  hero,
  renderer,
  stop: () => (live = false),
  TOTAL,
};

// Chế độ chụp bảng kiểm thử nhiều góc qua URL (?nu&bang=dung | chem | chay)
const params = new URLSearchParams(location.search);
const bang = params.get('bang');
if (bang) {
  live = false;
  bar.style.display = 'none';
  if (bang === 'do-kiem') {
    const { measure } = await import('../tools/do_kiem.js');
    const kq = measure(hero, true);
    const box = document.createElement('pre');
    box.id = 'kq-do-kiem';
    box.style.cssText = 'position:fixed;inset:20px;background:#fff;color:#111;padding:16px;font:15px monospace;overflow:auto;z-index:99';
    box.textContent = JSON.stringify(kq, null, 2);
    document.body.append(box);
  } else if (bang === 'mocap-8') {
    // Bảng 8 ô cận cảnh kiểm tra trực quan 8 vũ khí đại tu Mocap Mixamo (Hàng trên: Nam Rìu xéo, Thương, Gậy thần nhịp 3, Nỏ Liên Châu; Hàng dưới: Nữ Quạt lông, Phi châm, Nam Cung đỏ nhịp 3 đứng bắn, Nữ Chuỗi cườm nhịp 3 song chưởng)
    const h2 = H / 2;
    const panels = [
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 0.24, yaw: 0.52, pitch: 0.16, dist: 4.9, at: 0.98, row: 1, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 0.24, yaw: 0.68, pitch: 0.15, dist: 5.3, at: 0.96, row: 1, col: 1 },
      { g: 'nam', id: 'tt_nt', look: 'ps_gt', t: 1.62, yaw: 0.45, pitch: 0.16, dist: 5.1, at: 0.98, row: 1, col: 2 },
      { g: 'nam', id: 'xt_no', look: 'xt_no', t: 0.22, yaw: 0.58, pitch: 0.14, dist: 4.5, at: 1.02, row: 1, col: 3 },
      { g: 'nu', id: 'ps_ql', look: 'ps_ql', t: 0.22, yaw: 0.42, pitch: 0.14, dist: 4.5, at: 1.0, row: 0, col: 0 },
      { g: 'nu', id: 'xt_pc', look: 'xt_pc', t: 0.2, yaw: 0.48, pitch: 0.14, dist: 4.4, at: 1.0, row: 0, col: 1 },
      { g: 'nam', id: 'tt_cg', look: 'xt_cu', t: 1.58, yaw: 0.52, pitch: 0.14, dist: 4.9, at: 0.98, row: 0, col: 2 },
      { g: 'nu', id: 'tt_nt', look: 'ps_cc', t: 1.6, yaw: 0.38, pitch: 0.14, dist: 4.6, at: 0.98, row: 0, col: 3 },
    ];
    for (const p of panels) {
      hero.setGender(p.g);
      curWepIdx = WEAPONS.findIndex((w) => (w.look || w.id) === (p.look || p.id));
      hero.setWeapon(p.id, p.look);
      attack = true;
      run = 0;
      calmMode = false;
      restart();
      const steps = Math.round(p.t * 60);
      for (let k = 0; k < steps; k++) advance(1 / 60);
      view({ yaw: p.yaw, pitch: p.pitch, dist: p.dist, at: p.at }, (p.col * W) / 4, p.row * h2, W / 4, h2);
    }
  } else if (bang === 'mocap-combo') {
    // 6 ô kiểm tra đủ 3 nhịp Rìu xéo mới (hàng trên: Hoành Phủ 155° P->T, Phạt Cốt 155° T->P, Khai Sơn Liệt Địa bổ dọc 90° cắm đất)
    // & đủ 3 nhịp Trường thương mới (hàng dưới: Trực Đột 3.8m, Tà Khiêu chữ V 75°, Long Đằng Xuyên Vân xoáy thương 5.2m)
    const h2 = H / 2;
    const panels = [
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 0.30, yaw: 0.45, dist: 5.5, row: 1, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 1.05, yaw: -0.45, dist: 5.5, row: 1, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 1.73, yaw: 0.62, pitch: 0.14, dist: 8.4, at: 1.82, row: 1, col: 2 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 0.16, yaw: 0.72, dist: 7.55, lookZ: 0.95, row: 0, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 0.69, yaw: 0.45, dist: 7.35, lookZ: 0.72, row: 0, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 1.12, yaw: 0.68, pitch: 0.14, dist: 8.6, at: 1.78, lookZ: 0.42, row: 0, col: 2 },
    ];
    for (const p of panels) {
      hero.setGender(p.g);
      curWepIdx = WEAPONS.findIndex((w) => (w.look || w.id) === p.look);
      hero.setWeapon(p.id, p.look);
      attack = true;
      run = 0;
      calmMode = false;
      restart();
      const steps = Math.round(p.t * 60);
      for (let k = 0; k < steps; k++) advance(1 / 60);
      view({ yaw: p.yaw, pitch: p.pitch || 0.16, dist: p.dist || 5.2, at: p.at || 0.98, lookZ: p.lookZ || 0 }, (p.col * W) / 3, p.row * h2, W / 3, h2);
    }
  } else if (bang === 'goc-game') {
    // 8 ô nhìn từ góc camera chéo trên cao trong game (pitch 52°): Hàng trên = Đứng thẳng ngực ưỡn vai (Kiếm, Ngọc, Cung, Đứng thủ); Hàng dưới = Chạy phiêu dật (Kiếm 2 góc, Ngọc, Cung)
    const h2 = H / 2;
    const gamePitch = (52 * Math.PI) / 180;
    const topCases = [
      { wep: 'tt_dk', calm: true, yaw: 0.55 },
      { wep: 'tt_nt', calm: true, yaw: 0.45 },
      { wep: 'tt_cg', calm: true, yaw: 0.55 },
      { wep: 'tt_dk', calm: false, yaw: 0.55 },
    ];
    topCases.forEach((c, i) => {
      hero.setWeapon(c.wep);
      hero.stop();
      hero.st.calm = c.calm ? 1 : 0;
      hero.st.run = 0;
      for (let k = 0; k < 45; k++) hero.update(1 / 60, { run: 0, speed: 0, calm: c.calm });
      view({ yaw: c.yaw, pitch: gamePitch, dist: 5.6, at: 0.95 }, (i * W) / 4, h2, W / 4, h2);
    });
    const botCases = [
      { wep: 'tt_dk', yaw: 0.55, steps: 40 },
      { wep: 'tt_dk', yaw: 2.55, steps: 14 },
      { wep: 'tt_nt', yaw: 0.55, steps: 40 },
      { wep: 'tt_cg', yaw: 0.55, steps: 40 },
    ];
    botCases.forEach((c, i) => {
      hero.setWeapon(c.wep);
      hero.stop();
      hero.st.run = 1;
      hero.st.calm = 0;
      for (let k = 0; k < c.steps; k++) hero.update(1 / 60, { run: 1, speed: 5.4, calm: false });
      view({ yaw: c.yaw, pitch: gamePitch, dist: 5.8, at: 0.95 }, (i * W) / 4, 0, W / 4, h2);
    });
  } else if (bang === 'dung-chay') {
    const h2 = H / 2;
    attack = false;
    run = 0;
    calmMode = true;
    hero.stop();
    for (let i = 0; i < 45; i++) hero.update(1 / 60, { run: 0, speed: 0, calm: true });
    [0, 0.72, 1.54, 2.55].forEach((yaw, i) => view({ yaw, pitch: 0.08, dist: 4.55, at: 0.96 }, (i * W) / 4, h2, W / 4, h2));
    run = 1;
    calmMode = false;
    hero.stop();
    for (let i = 0; i < 40; i++) hero.update(1 / 60, { run: 1, speed: 5.2, calm: false });
    [0.45, 0.45, 2.55, 2.55].forEach((yaw, i) => {
      for (let k = 0; k < 11; k++) hero.update(1 / 60, { run: 1, speed: 5.2, calm: false });
      view({ yaw, pitch: 0.14, dist: 4.75, at: 0.96 }, (i * W) / 4, 0, W / 4, h2);
    });
  } else if (bang === 'dung') {
    attack = false;
    run = 0;
    calmMode = true;
    hero.stop();
    for (let i = 0; i < 45; i++) hero.update(1 / 60, { run: 0, speed: 0, calm: true });
    [0, 0.72, 1.54, 2.55].forEach((yaw, i) => view({ yaw, pitch: 0.08, dist: 4.65, at: 0.96 }, (i * W) / 4, 0, W / 4, H));
  } else if (bang === 'chem') {
    attack = true;
    run = 0;
    calmMode = false;
    sheet([0.1, 0.21, 0.61, 0.73, 1.25, 1.4], 3, { yaw: 0.58, pitch: 0.18, dist: 5.25, at: 0.96 });
  } else if (bang === 'chay') {
    attack = false;
    run = 1;
    calmMode = false;
    hero.stop();
    for (let i = 0; i < 40; i++) hero.update(1 / 60, { run: 1, speed: 5.2, calm: false });
    [0.45, 0.45, 2.55, 2.55].forEach((yaw, i) => {
      for (let k = 0; k < 11; k++) hero.update(1 / 60, { run: 1, speed: 5.2, calm: false });
      view({ yaw, pitch: 0.14, dist: 4.85, at: 0.96 }, (i * W) / 4, 0, W / 4, H);
    });
  }
}

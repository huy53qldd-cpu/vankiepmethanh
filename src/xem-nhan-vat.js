import * as THREE from 'three';
import { loadHero, makeHero } from './render/hero.js';
import { loadAllMonPhu } from './render/mon_phu.js';
import { SubWeaponVisual } from './render/SubWeaponVisual.js';
import comboData from './data/combo.json';
import mainWeaponsData from './data/skills/main_weapons.json';
import VFX_TIMING from './data/vfx_timing.json';
import { VfxManager } from './vfx/VfxManager.js';
import { ElementalWakePool } from './vfx/ElementalWakePool.js';

const WEAPON_MAP = Object.fromEntries((mainWeaponsData.data || []).map((w) => [w.id, w]));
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
scene.background = new THREE.Color('#2b3648');
scene.add(new THREE.HemisphereLight('#eef6ff', '#8b8378', 1.85));
const sun = new THREE.DirectionalLight('#fff4e0', 2.35);
sun.position.set(3, 6, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3b4656', roughness: 0.88 }));
ground.receiveShadow = true;
scene.add(sun, ground);
const vfx = new VfxManager(scene, { quality: 'high' });
const wake = new ElementalWakePool(scene, { quality: 'high' });
const ELEMENTS = [
  { id: 'thuy', label: 'Thủy (Xanh Blue)' },
  { id: 'kim', label: 'Kim (Vàng Kim)' },
  { id: 'hoa', label: 'Hỏa (Đỏ Cam)' },
  { id: 'moc', label: 'Mộc (Xanh Ngọc)' },
  { id: 'tho', label: 'Thổ (Hổ Phách)' },
];
let curElemIdx = Math.max(0, ELEMENTS.findIndex((e) => e.id === new URLSearchParams(location.search).get('he')));
let showVfxEnabled = new URLSearchParams(location.search).get('vfx') !== '0';
// ?cu: xem nhân vật cũ; ?nu: bắt đầu ở nhân vật nữ; ?ttb=nam: bộ Thiên Thần Binh đã gắn xương, giáo thay bằng Đồ Thần Kích
const ttb = new URLSearchParams(location.search).get('ttb');
const ttbNam = ttb ? await import('./ttb-nam.js') : null;
ttbNam?.dungDoThanKich();
await Promise.all([
  loadHero(ttb ? ttbNam.URL_NAM : location.search === '?cu' ? new URL('./assets/nhan_vat.glb', import.meta.url).href : undefined),
  loadAllMonPhu(),
]);
const hero = makeHero(location.search.includes('nu') ? 'nu' : 'nam');
scene.add(hero.root);
if (ttb) {
  // Giáp kim loại thật: bỏ lớp tăng sáng của nhân vật cũ, cho phản chiếu môi trường
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  ttbNam.daKimLoai(hero);
}
const SUB_LIST = [
  { id: null, label: 'Không đeo' },
  { id: 'ds_kh', label: 'Khiên Đồng (ds_kh)' },
  { id: 'ds_dg', label: 'Dao Găm (ds_dg)' },
  { id: 'ds_tv', label: 'Tù Và (ds_tv)' },
  { id: 'xt_pt', label: 'Phi Tiễn (xt_pt)' },
  { id: 'xt_lc', label: 'Lôi Châu (xt_lc)' },
  { id: 'ps_qb', label: 'Quả Bầu (ps_qb)' },
  { id: 'ps_mt', label: 'Hình Nhân (ps_mt)' },
  { id: 'tt_nb', label: 'Ngọc Bội (tt_nb)' },
  { id: 'xt_at', label: 'Áo Tơi (xt_at)' },
  { id: 'ps_bu', label: 'Bùa Chú (ps_bu)' },
];
const initSubParam = new URLSearchParams(location.search).get('phu');
let curSubIdx = Math.max(0, SUB_LIST.findIndex((s) => s.id === initSubParam));
const previewPlayer = {
  obj: hero.root,
  model: hero,
  get gender() { return hero.gender; },
  get element() { return ELEMENTS[curElemIdx]?.id || 'kim'; },
  dead: false,
  guard: null,
  hidden: 0,
  fade: 0.45,
};
const subVis = new SubWeaponVisual(previewPlayer, () => SUB_LIST[curSubIdx]?.id || null);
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
  { id: 'ds_sd', look: 'ds_sd', label: 'Song đao' },
  { id: 'xt_pl', look: 'xt_pl', label: 'Phi luân' },
  { id: 'ps_nd', look: 'ps_nd', label: 'Đàn' },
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
    const contact = Math.min(stp.contact || 0.14, base * 0.48);
    const release = windup + contact;
    return { pose: stp.pose, windup, until, release, step: stp, realId };
  });
  const tot = beats.reduce((s, b) => s + b.until, 0);
  return { beats, tot, realId };
}

const dummyPlayer = { pos: new THREE.Vector3(0, 0, 0), model: hero };
const fwdVec = new THREE.Vector3(0, 0, 1);
const muzzleVec = new THREE.Vector3();
const tipEndVec = new THREE.Vector3();
let pendingPreviewVfx = null;
let liveTipState = null;
let dangGay = null; // đàn: mặt đàn, hiệu ứng bám theo
const previewShots = [];

function clearPreviewVfx() {
  pendingPreviewVfx = null;
  liveTipState = null;
  previewShots.length = 0;
  saoRoi.length = 0;
  while (vfx.active.length) vfx.stop(vfx.active[0]);
  wake.clear?.();
}

function triggerBeatVfx(cur) {
  if (!showVfxEnabled) return;
  const realId = cur.realId;
  const wepSkill = WEAPON_MAP[realId] || WEAPON_MAP[WEAPONS[curWepIdx].id];
  if (!wepSkill) return;
  const stp = cur.step || {};
  let vfxId = stp.vfxId || wepSkill.vfxId;
  if (!vfxId) return;
  // Gậy thần: sao rơi chéo từ trời (hành Thổ thì gai đất), đánh vào chỗ cách 4.5 mét
  if (wepSkill.shape?.type === 'meteor') {
    const tho = ELEMENTS[curElemIdx].id === 'tho';
    if (tho) vfxId = vfxId.replace('ps_gt', 'ps_gt_t');
    const end = new THREE.Vector3(0, 0, 4.5);
    const huong = new THREE.Vector3(0, -1, 1).normalize();
    const sky = end.clone().addScaledVector(huong, -5 / -huong.y);
    dangGay = hero.muzzle(new THREE.Vector3());
    const inst = vfx.play(vfxId, {
      element: ELEMENTS[curElemIdx].id,
      weaponId: realId,
      origin: tho ? end : sky,
      direction: tho ? new THREE.Vector3(0, 0, 1) : huong,
      targetPoint: end,
      tip: dangGay,
      live: true,
      essential: true,
      timing: { ...VFX_TIMING[vfxId], charge: cur.release * 1000, burst: 300 },
    });
    if (!tho) saoRoi.push({ t: -cur.release, sky, tu: sky.clone(), end, inst });
    return;
  }
  const [from, to] = stp.arc || [0, 0];
  const sweep = Math.min(stp.sweep || 0, cur.until * 0.45);
  const angle = stp.arc ? Math.abs(to - from) : (wepSkill.shape?.angle || 90);
  const range = stp.range || wepSkill.range || 2.8;
  const vfxRadius = stp.bladeRadius || range;
  const element = ELEMENTS[curElemIdx].id;

  if (typeof wepSkill.projectileSpeed === 'number') {
    const launchProjectiles = () => {
      hero.root.updateMatrixWorld(true);
      const startOrigin = hero.muzzle ? hero.muzzle(new THREE.Vector3()) : new THREE.Vector3(0, 1.1, 0.4);
      const projSpeed = wepSkill.projectileSpeed * (stp.speedMul || 1);
      const isBoomerang = wepSkill.shape?.type === 'boomerang' || !!wepSkill.nay;
      const n = wepSkill.hitsPerAttack || 1;
      const stagger = typeof stp.stagger === 'number' ? stp.stagger : 0.65;
      const spreadDeg = stp.spreadDeg || 0;
      const upAxis = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < n; i++) {
        const shotDir = fwdVec.clone();
        const shotPos = startOrigin.clone();
        if (i > 0) {
          if (wepSkill.shape?.type === 'cone_volley') {
            shotDir.applyAxisAngle(
              upAxis,
              (THREE.MathUtils.degToRad(wepSkill.shape.angle || 26) * ((i % 2 ? 1 : -1) * Math.ceil(i / 2))) / Math.max(1, n - 1),
            );
          } else {
            if (spreadDeg > 0) {
              const sign = i % 2 ? 1 : -1;
              shotDir.applyAxisAngle(upAxis, THREE.MathUtils.degToRad(spreadDeg * sign * Math.ceil(i / 2)));
            }
            shotPos.addScaledVector(fwdVec, -stagger * i);
          }
        }
        const inst = vfx.play(vfxId, {
          element,
          weaponId: realId,
          origin: shotPos,
          direction: shotDir,
          radius: ((wepSkill.shape?.width ?? 0.4) / 2) * (stp.finisher ? 1.18 : 1),
          live: true,
          loop: true,
          essential: true,
          timing: { charge: 0, burst: 450, fade: 260 },
        });
        previewShots.push({
          pos: shotPos,
          dir: shotDir,
          speed: projSpeed,
          left: range,
          boomerang: isBoomerang,
          returning: false,
          vfx: inst,
        });
      }
    };
    pendingPreviewVfx = { wait: Math.max(0.01, cur.release), fn: launchProjectiles };
    return;
  }
  const dir = fwdVec.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad((from + to) / 2));
  const timing = { ...(VFX_TIMING[vfxId] || { charge: 60, burst: 160, fade: 280 }) };
  if (sweep) {
    timing.charge = 0;
    timing.burst = sweep * 1000;
  } else if (vfxId === 'ds_rx_attack3' || vfxId === 'ds_gi_attack3' || vfxId === 'ds_gi_attack') {
    timing.charge = cur.release * 1000;
  }
  if (stp.som) timing.charge = cur.release * 1000;
  const defer = !!(stp.contact && !stp.som && vfxId !== 'ds_rx_attack3' && vfxId !== 'ds_gi_attack3' && vfxId !== 'ds_gi_attack');
  const spawnNow = () => {
    hero.root.updateMatrixWorld(true);
    const lean = hero.thrust?.(cur.pose);
    let origin = dummyPlayer.pos;
    let aim = dir;
    let targetPoint = stp.vung ? new THREE.Vector3(0, 0, 4.5) : undefined;
    if (stp.som) dangGay = hero.muzzle(new THREE.Vector3());
    if (typeof lean === 'number' && hero.muzzle) {
      hero.muzzle(muzzleVec);
      origin = muzzleVec;
      aim = dir.clone().multiplyScalar(Math.cos(lean)).setY(Math.sin(lean));
      const left = Math.max(0.6, range - Math.hypot(muzzleVec.x, muzzleVec.z));
      tipEndVec.copy(muzzleVec).addScaledVector(aim, left);
      targetPoint = tipEndVec;
    }
    const inst = vfx.play(vfxId, {
      element,
      weaponId: realId,
      aeroStyle: realId === 'ds_gi',
      origin,
      direction: aim,
      ...(targetPoint && { targetPoint }),
      ...(stp.som && { tip: dangGay }),
      ...(hero.bladeSegment && {
        sampleBlade: (outIn, outOut, ben) => hero.bladeSegment(outIn, outOut, ben),
        getOrigin: (outP) => outP.set(0, 0, 0),
        getGroundY: () => 0,
      }),
      angle,
      range: vfxRadius,
      reach: range,
      radius: vfxRadius,
      live: !!targetPoint,
      essential: true,
      swing: stp.swing || Math.sign(to - from) || 1,
      timing,
    });
    if (targetPoint && inst && !stp.vung) {
      liveTipState = { inst, aim: aim.clone(), range };
    }
    wake.beginSwing({
      player: dummyPlayer,
      dir: fwdVec,
      element,
      range: vfxRadius,
      angleDeg: angle,
      swing: stp.swing || Math.sign(to - from) || 1,
      duration: Math.max(0.18, sweep || cur.release || 0.22),
      isFinisher: !!stp.finisher,
      isRanged: false,
      isPierce: !stp.arc,
    });
  };
  if (defer) {
    pendingPreviewVfx = { wait: cur.release, fn: spawnNow };
  } else {
    pendingPreviewVfx = null;
    spawnNow();
  }
}

let clock = 0;
let beat = -1;
const saoRoi = [];
let attack = true;
let run = 0;
let khoangNghi = 0.9; // giây nghỉ giữa hai chuỗi
function advance(dt) {
  clock += dt;
  if (attack) {
    const { beats, tot } = getWeaponComboTiming(WEAPONS[curWepIdx]);
    let t = clock % (tot + khoangNghi);
    let b = 0;
    while (b < beats.length && t >= beats[b].until) t -= beats[b++].until;
    if (b !== beat && b < beats.length) {
      const cur = beats[b];
      const nxt = beats[b + 1];
      hero.play(cur.pose, cur.windup, cur.until, nxt?.pose, cur.release);
      triggerBeatVfx(cur);
    }
    beat = b;
  }
  if (pendingPreviewVfx) {
    pendingPreviewVfx.wait -= dt;
    if (pendingPreviewVfx.wait <= 0) {
      const fn = pendingPreviewVfx.fn;
      pendingPreviewVfx = null;
      fn();
    }
  }
  hero.update(dt, { run, speed: run * 5, calm: !attack && !run && calmMode });
  subVis.update(dt);
  for (let i = previewShots.length - 1; i >= 0; i--) {
    const s = previewShots[i];
    if (s.returning) {
      const target = new THREE.Vector3(0, 1.05, 0.25);
      const toHero = target.sub(s.pos);
      const dist = toHero.length();
      if (dist <= Math.max(0.35, s.speed * dt * 1.15)) {
        if (s.vfx) vfx.release(s.vfx);
        previewShots.splice(i, 1);
        continue;
      }
      s.dir.copy(toHero.divideScalar(dist));
      s.pos.addScaledVector(s.dir, s.speed * dt * 1.15);
    } else {
      const step = Math.min(s.left, s.speed * dt);
      s.pos.addScaledVector(s.dir, step);
      s.left -= step;
      if (s.left <= 0) {
        if (s.boomerang) {
          s.returning = true;
        } else {
          if (s.vfx) vfx.release(s.vfx);
          previewShots.splice(i, 1);
        }
      }
    }
  }
  if (dangGay && hero.muzzle) hero.muzzle(dangGay);
  for (let i = saoRoi.length - 1; i >= 0; i--) {
    const s = saoRoi[i];
    s.t += dt;
    s.sky.lerpVectors(s.tu, s.end, Math.min(1, Math.max(0, s.t / 0.3)));
    if (s.t < 0.3) continue;
    saoRoi.splice(i, 1);
    vfx.release(s.inst);
  }
  if (liveTipState) {
    if (!vfx.isAlive(liveTipState.inst)) liveTipState = null;
    else if (hero.muzzle) {
      hero.muzzle(muzzleVec);
      const left = Math.max(0.6, liveTipState.range - Math.hypot(muzzleVec.x, muzzleVec.z));
      tipEndVec.copy(muzzleVec).addScaledVector(liveTipState.aim, left);
    }
  }
  vfx.update(dt);
  wake.update(dt);
}
function restart() {
  clock = 0;
  beat = -1;
  hero.st.move = null;
  clearPreviewVfx();
}
// Đường mũi vũ khí vừa đi qua, để soi vòng vung có tròn không
const diem = [];
const vetGeo = new THREE.BufferGeometry();
const vetLine = new THREE.Line(vetGeo, new THREE.LineBasicMaterial({ vertexColors: true }));
vetLine.frustumCulled = false;
vetLine.visible = false;
scene.add(vetLine);
function ghiVet(t) {
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  if (!hero.bladeSegment?.(a, b)) hero.muzzle(b);
  if (t < diem.at(-1)?.t) diem.length = 0;
  diem.push({ t, b });
}
function veVet(dai, t) {
  const ds = dai ? diem.filter((d) => d.t > t - dai) : [];
  vetLine.visible = ds.length > 1;
  if (ds.length < 2) return;
  vetGeo.setAttribute('position', new THREE.Float32BufferAttribute(ds.flatMap((d) => [d.b.x, d.b.y, d.b.z]), 3));
  vetGeo.setAttribute('color', new THREE.Float32BufferAttribute(ds.flatMap((d) => { const k = 1 - (t - d.t) / dai; return [k, 0.4 + 0.6 * k, 1 - 0.5 * k]; }), 3));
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
      const dt = Math.min(1 / 60, t - now);
      advance(dt);
      now += dt;
      ghiVet(now);
    }
    veVet(opt.vet, now);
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
button('Hệ: ' + ELEMENTS[curElemIdx].label, function () {
  curElemIdx = (curElemIdx + 1) % ELEMENTS.length;
  this.textContent = 'Hệ: ' + ELEMENTS[curElemIdx].label;
  restart();
});
button('VFX: ' + (showVfxEnabled ? 'BẬT' : 'TẮT'), function () {
  showVfxEnabled = !showVfxEnabled;
  this.textContent = 'VFX: ' + (showVfxEnabled ? 'BẬT' : 'TẮT');
  if (!showVfxEnabled) clearPreviewVfx();
});
button('Pháp bảo: ' + SUB_LIST[curSubIdx].label, function () {
  curSubIdx = (curSubIdx + 1) % SUB_LIST.length;
  this.textContent = 'Pháp bảo: ' + SUB_LIST[curSubIdx].label;
  if (SUB_LIST[curSubIdx].id) subVis.triggerCast(SUB_LIST[curSubIdx].id);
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
  subVis,
  setSub: (id) => (curSubIdx = Math.max(0, SUB_LIST.findIndex((x) => x.id === id))),
  previewPlayer,
  renderer,
  stop: () => (live = false),
  TOTAL,
};

// ?bang=nhip&vk=ds_sd&kieu=danh|dung|nghi|chay&t=0.1,0.2&cot=4&yaw=0.5&xa=5&he=kim[&nu][&vet=0.3][&khoang=0]: xem nhiều khung liên tiếp của một món
function soiNhip(params) {
  const so = (k, md) => parseFloat(params.get(k) ?? md);
  live = false;
  bar.style.display = 'none';
  if (params.has('nu') !== (hero.gender === 'nu')) hero.setGender(params.has('nu') ? 'nu' : 'nam');
  if (params.has('he')) curElemIdx = ELEMENTS.findIndex((e) => e.id === params.get('he'));
  showVfxEnabled = params.get('vfx') !== '0';
  khoangNghi = so('khoang', 0.9);
  curWepIdx = WEAPONS.findIndex((w) => (w.look || w.id) === params.get('vk'));
  hero.setWeapon(WEAPONS[curWepIdx].id, WEAPONS[curWepIdx].look);
  const kieu = params.get('kieu') || 'danh';
  attack = kieu === 'danh';
  run = kieu === 'chay' ? 1 : 0;
  calmMode = kieu === 'nghi';
  Object.assign(hero.st, { run, calm: calmMode ? 1 : 0, phase: 0, idle: 0 });
  // t=a..b/n: n khung đều nhau từ a tới b
  const m = /^([\d.]+)\.\.([\d.]+)\/(\d+)$/.exec(params.get('t'));
  const ts = m ? Array.from({ length: +m[3] }, (_, i) => +m[1] + ((m[2] - m[1]) * i) / (m[3] - 1)) : params.get('t').split(',').map(Number);
  sheet(ts, so('cot', 4), { yaw: so('yaw', 0.5), pitch: so('pitch', 0.15), dist: so('xa', 5), at: so('cao', 1), lookZ: so('z', 0), vet: so('vet', 0) });
}
window.__nv.soiNhip = (cau) => soiNhip(new URLSearchParams(cau));
// Soi một clip động tác gốc ngay trên trang đang mở, không phải tải lại
function soiClip(params) {
  // ?bang=clip&ten=Attack&tu=0&den=2.8&o=16&cot=8: soi một clip động tác gốc
  const so = (k, md) => parseFloat(params.get(k) ?? md);
  const n = so('o', 16);
  const cot = so('cot', 8);
  const hang = Math.ceil(n / cot);
  live = false;
  bar.style.display = 'none';
  hero.setWeapon('tt_nt', params.get('vk') || 'ps_cc');
  for (let i = 0; i < n; i++) {
    hero.xemClip(params.get('ten'), so('tu', 0) + ((so('den', 2) - so('tu', 0)) * i) / Math.max(1, n - 1), params.has('khoa'));
    view({ yaw: so('yaw', 0.75), pitch: so('pitch', 0.25), dist: so('xa', 6), at: 1 }, ((i % cot) * W) / cot, H - ((Math.floor(i / cot) + 1) * H) / hang, W / cot, H / hang);
  }
}
window.__nv.soiClip = (cau) => soiClip(new URLSearchParams(cau));
// Đo một chuỗi đánh liền 2 lượt: giây đứng đơ dài nhất, tốc độ tay nhảy bất thường, cổ tay gập, chân trượt trên đất
window.__nv.doNhip = (vk, nu = false) => {
  soiNhip(new URLSearchParams(`vk=${vk}&t=0.01&vfx=0&khoang=0${nu ? '&nu' : ''}`));
  const goc = hero.root;
  const x = (n) => { let r = null; goc.traverseVisible((o) => { if (!r && o.isBone && o.name.endsWith(n)) r = o; }); return r; };
  const xuong = ['RightHand', 'LeftHand', 'Hips', 'LeftToeBase', 'RightToeBase'].map(x);
  const [taP, taT] = [['RightForeArm', 'RightHand', 'RightHandMiddle1'], ['LeftForeArm', 'LeftHand', 'LeftHandMiddle1']].map((d) => d.map(x));
  const v = () => new THREE.Vector3();
  const vt = (o) => o.getWorldPosition(v());
  const gap = ([a, b, c]) => vt(b).sub(vt(a)).angleTo(vt(c).sub(vt(b))) * 57.3;
  restart();
  const tong = getWeaponComboTiming(WEAPONS[curWepIdx]).tot * 2;
  const dt = 1 / 60;
  let cu = null;
  let cuV = null;
  const nhay = [];
  const kq = { do: 0, doLuc: 0, giat: 0, coP: 0, coPLuc: 0, coT: 0, coTLuc: 0, truot: 0 };
  let dung = 0;
  let datNhat = [9, 9];
  for (let t = dt; t < tong; t += dt) {
    advance(dt);
    scene.updateMatrixWorld(true);
    const nay = xuong.map(vt);
    datNhat = datNhat.map((y, i) => Math.min(y, nay[3 + i].y));
    if (cu) {
      const V = nay.map((p_, i) => p_.clone().sub(cu[i]).divideScalar(dt));
      const m = Math.max(V[0].length(), V[1].length(), V[2].length() * 2);
      dung = m < 0.45 ? dung + dt : 0;
      if (dung > kq.do) { kq.do = dung; kq.doLuc = t; }
      if (cuV) for (const i of [0, 1, 2]) { const g = V[i].distanceTo(cuV[i]); if (g > 20) nhay.push(`${'PTH'[i]}${t.toFixed(2)}:${g.toFixed(0)}`); kq.giat = Math.max(kq.giat, g); }
      for (const i of [3, 4]) if (nay[i].y < datNhat[i - 3] + 0.012 && cu[i].y < datNhat[i - 3] + 0.012) kq.truot += Math.hypot(nay[i].x - cu[i].x, nay[i].z - cu[i].z);
      cuV = V;
    }
    const [p1, p2] = [gap(taP), gap(taT)];
    if (p1 > kq.coP) { kq.coP = p1; kq.coPLuc = t; }
    if (p2 > kq.coT) { kq.coT = p2; kq.coTLuc = t; }
    cu = nay;
  }
  return vk + (nu ? ' nữ ' : ' nam ') + tong.toFixed(2) + 's | ' + Object.entries(kq).map(([k, g]) => `${k} ${(+g).toFixed(2)}`).join('  ') + '\n     nhảy: ' + nhay.join(' ');
};
if (import.meta.env.DEV) {
  // Sửa bảng biên đạo xong là xem được ngay, không phải tải lại trang
  window.__nv.napBang = async () => {
    const [cu, moi] = await Promise.all([import('./render/bien_dao.js'), import(/* @vite-ignore */ `/src/render/bien_dao.js?v=${Date.now()}`)]);
    for (const k of Object.keys(moi.VO)) cu.VO[k] = moi.VO[k];
  };
}

// Chế độ chụp bảng kiểm thử nhiều góc qua URL (?nu&bang=dung | chem | chay)
const params = new URLSearchParams(location.search);
const bang = params.get('bang');
if (bang) {
  live = false;
  bar.style.display = 'none';
  if (bang === 'nhip') {
    soiNhip(params);
    window.__nvXong = true;
  } else if (bang === 'clip') {
    soiClip(params);
    window.__nvXong = true;
  } else if (bang === 'do-kiem') {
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
  } else if (bang === 'riu-giao-8') {
    // 8 ô (4x2) kiểm định trực quan toàn diện Rìu Xéo (Clip 1) & Giáo + Lụa Khí Xanh Blue (Clip 2):
    // Hàng trên (Rìu Xéo): [1H Gác Vai Idle, Hit 1 Vút Chéo 210° + Vệt Rìu, Hit 2 Quật Ngược 210°, Hit 3 Bổ Dọc Sụp Gối Cắm Đất (hipY=0.58m)]
    // Hàng dưới (Giáo): [1H Tấn Chữ A Cầm Giữa Cán, 1H Chạy Cắp Sườn Sau, Hit 1/2 Lụa Khí Xanh Blue 260°, Hit 3 Lộn Toàn Tử 360° & Đâm Đại Thương 5.2m]
    const h2 = H / 2;
    const panels = [
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', mode: 'guard', t: 0.8, yaw: 0.48, pitch: 0.16, dist: 4.95, at: 0.98, row: 1, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', mode: 'atk', t: 0.30, yaw: 0.42, pitch: 0.22, dist: 6.75, at: 0.95, lookZ: 0.18, row: 1, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', mode: 'atk', t: 1.01, yaw: -0.38, pitch: 0.22, dist: 6.5, at: 0.95, row: 1, col: 2 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', mode: 'atk', t: 1.91, yaw: 0.62, pitch: 0.18, dist: 6.8, at: 0.85, lookZ: 0.72, row: 1, col: 3 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', mode: 'run_or_guard', sub: 'guard', t: 0.8, yaw: 0.46, pitch: 0.15, dist: 6.2, at: 0.95, lookZ: 0.28, row: 0, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', mode: 'run', t: 0.68, yaw: 0.82, pitch: 0.16, dist: 5.7, at: 0.95, row: 0, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', mode: 'atk', t: 0.74, yaw: 0.24, pitch: 0.34, dist: 7.7, at: 0.94, lookZ: 0.38, row: 0, col: 2 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', mode: 'atk', t: 1.37, yaw: 0.60, pitch: 0.19, dist: 10.2, at: 1.0, lookZ: 1.65, row: 0, col: 3 },
    ];
    for (const p of panels) {
      hero.setGender(p.g);
      curWepIdx = WEAPONS.findIndex((w) => (w.look || w.id) === p.look);
      hero.setWeapon(p.id, p.look);
      if (p.mode === 'guard' || p.sub === 'guard') {
        attack = false;
        run = 0;
        calmMode = false;
        hero.stop();
        clearPreviewVfx();
      } else if (p.mode === 'run') {
        attack = false;
        run = 1;
        calmMode = false;
        hero.stop();
        clearPreviewVfx();
      } else {
        attack = true;
        run = 0;
        calmMode = false;
        restart();
      }
      const steps = Math.round(p.t * 60);
      for (let k = 0; k < steps; k++) advance(1 / 60);
      view({ yaw: p.yaw, pitch: p.pitch, dist: p.dist, at: p.at, lookZ: p.lookZ || 0 }, (p.col * W) / 4, p.row * h2, W / 4, h2);
    }
  } else if (bang === 'giao-chay') {
    // 4 góc soi kỹ tư thế Chạy vác Giáo 1 tay sau lưng chúc chéo lên trên: [Sau lưng trực diện, Góc camera game 29° sau lưng, Nghiêng sườn phải soi tay nắm sau lưng, Nghiêng trước 3/4]
    hero.setGender('nam');
    curWepIdx = WEAPONS.findIndex((w) => w.look === 'ds_gi');
    hero.setWeapon('tt_dk', 'ds_gi');
    attack = false;
    run = 1;
    calmMode = false;
    hero.stop();
    clearPreviewVfx();
    for (let k = 0; k < 48; k++) advance(1 / 60);
    const views = [
      { yaw: Math.PI + 0.12, pitch: 0.14, dist: 8.4, at: 1.24 },
      { yaw: Math.PI, pitch: (29 * Math.PI) / 180, dist: 8.6, at: 1.22 },
      { yaw: -1.35, pitch: 0.14, dist: 8.4, at: 1.24 },
      { yaw: 0.55, pitch: 0.14, dist: 8.4, at: 1.24 },
    ];
    views.forEach((v, idx) => view(v, (idx * W) / 4, 0, W / 4, H));
  } else if (bang === 'giao-chi-tiet') {
    // Bảng 2x2 rộng thoáng soi kỹ riêng Giáo theo Clip 2: [Hit 1 Đâm Đường Lực + Vỏ Mũi Thương Xanh Blue, Hit 2 Quét Lụa Khí 260°, Hit 3 Lộn Toàn Tử 360° Không Trung, Hit 3 Thu Thương Vắt Sau Lưng 1H]
    const h2 = H / 2;
    const panels = [
      { t: 0.15, yaw: 0.62, pitch: 0.18, dist: 6.6, at: 0.96, lookZ: 1.25, row: 1, col: 0 },
      { t: 0.74, yaw: 0.22, pitch: 0.34, dist: 6.4, at: 0.92, lookZ: 0.45, row: 1, col: 1 },
      { t: 1.15, yaw: 0.56, pitch: 0.16, dist: 6.2, at: 1.34, lookZ: 0.25, row: 0, col: 0 },
      { t: 1.66, yaw: 0.58, pitch: 0.16, dist: 5.8, at: 0.96, lookZ: -0.35, row: 0, col: 1 },
    ];
    hero.setGender('nam');
    curWepIdx = WEAPONS.findIndex((w) => w.look === 'ds_gi');
    hero.setWeapon('tt_dk', 'ds_gi');
    panels.forEach((p) => {
      attack = true;
      run = 0;
      calmMode = false;
      restart();
      const steps = Math.round(p.t * 60);
      for (let k = 0; k < steps; k++) advance(1 / 60);
      view(p, (p.col * W) / 2, p.row * h2, W / 2, h2);
    });
  } else if (bang === 'mocap-combo') {
    // 6 ô kiểm tra đủ 3 nhịp Rìu xéo mới (Clip 1) & đủ 3 nhịp Giáo mới + VFX Xanh Blue (Clip 2)
    const h2 = H / 2;
    const panels = [
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 0.30, yaw: 0.44, pitch: 0.22, dist: 6.0, row: 1, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 1.01, yaw: -0.42, pitch: 0.22, dist: 6.0, row: 1, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_rx', t: 1.91, yaw: 0.62, pitch: 0.18, dist: 6.8, at: 0.86, lookZ: 0.72, row: 1, col: 2 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 0.15, yaw: 0.72, pitch: 0.16, dist: 6.9, lookZ: 0.88, row: 0, col: 0 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 0.70, yaw: 0.36, pitch: 0.28, dist: 6.8, lookZ: 0.35, row: 0, col: 1 },
      { g: 'nam', id: 'tt_dk', look: 'ds_gi', t: 1.37, yaw: 0.68, pitch: 0.18, dist: 7.4, at: 1.02, lookZ: 0.92, row: 0, col: 2 },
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
  } else if (bang === '5glb') {
    // 6 ô nghiệm thu cận cảnh 5 model .glb mới (tt_dk, xt_no + dây nỏ 3D, xt_pc, ps_ql + 1/4 lông, ds_kh trên cẳng tay trái & đỡ khiên)
    live = false;
    const h2 = H / 2;
    const panels = [
      { col: 0, row: 1, wep: 'tt_dk', sub: null, atk: true, t: 0.115, yaw: 0.36, pitch: 0.22, dist: 4.35, at: 0.96 },
      { col: 1, row: 1, wep: 'xt_no', sub: 'xt_at', atk: false, t: 0.35, yaw: 0.54, pitch: 0.24, dist: 3.65, at: 1.04 },
      { col: 2, row: 1, wep: 'xt_pc', sub: null, atk: false, t: 0.35, yaw: 0.62, pitch: 0.16, dist: 3.92, at: 0.95 },
      { col: 0, row: 0, wep: 'ps_ql', sub: 'ps_bu', atk: true, t: 0.36, yaw: 0.44, pitch: 0.26, dist: 5.1, at: 0.98, lookZ: 1.25 },
      { col: 1, row: 0, wep: 'ds_kd', sub: 'ds_kh', atk: false, t: 0.35, yaw: -0.92, pitch: 0.16, dist: 3.7, at: 1.0 },
      { col: 2, row: 0, wep: 'ds_kd', sub: 'ds_kh', castShield: true, atk: false, t: 0.24, yaw: -0.45, pitch: 0.18, dist: 3.75, at: 1.02 },
    ];
    for (const p of panels) {
      curWepIdx = Math.max(0, WEAPONS.findIndex((w) => (w.look || w.id) === p.wep));
      curSubIdx = Math.max(0, SUB_LIST.findIndex((s) => s.id === p.sub));
      previewPlayer.guard = p.castShield ? { t: 2 } : null;
      hero.setWeapon(WEAPONS[curWepIdx].id, WEAPONS[curWepIdx].look);
      attack = p.atk;
      run = 0;
      calmMode = false;
      restart();
      if (p.castShield) subVis.triggerCast('ds_kh');
      const steps = Math.round(p.t * 60);
      for (let k = 0; k < steps; k++) advance(1 / 60);
      view({ yaw: p.yaw, pitch: p.pitch, dist: p.dist, at: p.at, lookZ: p.lookZ || 0 }, (p.col * W) / 3, p.row * h2, W / 3, h2);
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

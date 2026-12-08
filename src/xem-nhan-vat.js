import * as THREE from 'three';
import { loadHero, makeHero } from './render/hero.js';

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
// ?do-mac: xem bản thử thân gốc và đồ mặc rời
await loadHero(location.search === '?do-mac' ? new URL('./assets/do-mac/nhan_vat_do_mac.glb', import.meta.url).href : undefined);
const hero = makeHero();
scene.add(hero.root);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
const CHAIN = ['cheo_trai', 'cheo_phai', 'ngang'];
const BEAT = 0.5; // tốc đánh 2 nhịp mỗi giây như trong game
const WIND = [0, 0, 0.075];
const LEN = WIND.map((w) => BEAT + w);
const TOTAL = LEN.reduce((a, b) => a + b);

function view(c, x, y, w, h) {
  const { yaw = 0.5, pitch = 0.15, dist = 5.4, at = 1, focus } = c;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist);
  cam.position.y += at;
  cam.lookAt(0, at, 0);
  // focus: tên xương cần soi gần
  if (focus) {
    hero.root.updateMatrixWorld(true);
    const b = hero.bones.find((o) => o.name.endsWith(focus)).getWorldPosition(new THREE.Vector3());
    cam.position.add(b).sub(new THREE.Vector3(0, at, 0));
    cam.lookAt(b);
  }
  renderer.setViewport(x, y, w, h);
  renderer.setScissor(x, y, w, h);
  renderer.render(scene, cam);
}

// Đánh liên tục; run: 0 đứng, 1 chạy
let clock = 0;
let beat = -1;
let attack = true;
let run = 0;
function advance(dt) {
  clock += dt;
  if (attack) {
    let t = clock % (TOTAL + 1);
    let b = 0;
    while (b < 3 && t >= LEN[b]) t -= LEN[b++];
    if (b !== beat && b < 3) hero.play(CHAIN[b], WIND[b], LEN[b], CHAIN[b + 1]);
    beat = b;
  }
  hero.update(dt, { run, speed: run * 5 });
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
button('Chém', () => ((attack = true), (run = 0)));
button('Đứng thủ', () => ((attack = false), (run = 0)));
button('Chạy', () => ((attack = false), (run = 1)));
button('Tốc độ thật', () => (speed = 1));
button('Chậm 4 lần', () => (speed = 0.25));
button('Góc gần', () => (eye = { yaw: eye.yaw, pitch: 0.25, dist: 7 }));
button('Góc trong game', () => (eye = { yaw: Math.PI / 4, pitch: (55 * Math.PI) / 180, dist: 18 }));
document.body.append(bar);
renderer.domElement.onpointermove = (e) => e.buttons && (eye.yaw -= e.movementX * 0.01);
window.__nv = { mode: (a, r) => ((attack = a), (run = r)), W, H, bar, sheet, turn, view, advance, restart, hero, renderer, stop: () => (live = false), TOTAL };

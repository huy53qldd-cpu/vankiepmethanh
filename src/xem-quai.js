// Trang xem quái khi phát triển, không đi kèm bản phát hành.
// xem-quai.html?con=m25_thanh_hoa_ve        8 con cùng lúc: đứng, đi, chạy (4 nhịp), rình, vồ (đứng hình để soi)
// xem-quai.html?con=...&dong=1              các con chuyển động liên tục
// &huong=độ: góc nhìn quanh con quái, 0 là nhìn thẳng mặt, 90 là nhìn ngang
import * as THREE from 'three';
import { loadRegionalMonsterSprites, makeRegionalMonsterModel } from './render/regionalMonsters.js';

const q = new URLSearchParams(location.search);
const con = q.get('con') || 'm25_thanh_hoa_ve';
const huong = THREE.MathUtils.degToRad(Number(q.get('huong') ?? 90));
const dong = q.has('dong');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#39424c');
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x40382c, 1.4));
const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
sun.position.set(-4, 9, 6);
scene.add(sun);
const DANG = [
  ['đứng', 0], ['đi', 1.3], ['chạy 1', 3.9, 0], ['chạy 2', 3.9, 0.25],
  ['chạy 3', 3.9, 0.5], ['chạy 4', 3.9, 0.75], ['rình', 0, 0, { windup: 1 }], ['vồ', 0, 0, { lunge: 0.5 }],
];
const RONG = Number(q.get('rong') || 3.6);
const CAO = RONG * 0.8;
const camera = new THREE.OrthographicCamera(-RONG * 2, RONG * 2, CAO, -CAO, 0.1, 60);
camera.position.set(0, q.has('tren') ? 26 : 9, q.has('tren') ? 0.1 : 26); // &tren=1: nhìn thẳng từ trên xuống
camera.lookAt(0, 0, 0);
await loadRegionalMonsterSprites([con]);
const goc = Math.random;
Math.random = () => 0;
const list = DANG.map(([, speed, nhip = 0, them], i) => {
  const m = makeRegionalMonsterModel(con, 1);
  m.root.position.set(((i % 4) - 1.5) * RONG, (i < 4 ? 0.35 : -CAO + 0.35) * 1.06, 0);
  m.root.rotation.y = huong;
  scene.add(m.root);
  const st = { speed, ...them };
  if (con.startsWith('boss_')) {
    // Boss dùng giao diện khác: animate(tay, chân, nhịp, đi, {dt, state})
    m.setPhaseLook(i === 0 ? 'stone' : 'kim', i === 5 ? 'hoa' : i === 0 ? 'stone' : 'kim', 1);
    const cu = m.animate;
    m.animate = (dt, o) => cu(o.windup || o.lunge || 0, 0, 0, Math.min(1, o.speed / 3.6), { dt, state: o.windup ? 'windup' : 'chase' });
  }
  const nhanh = 3 + 8.6; // tốc độ nhịp kiểu bốn chân khi chạy hết sức
  if (nhip) m.animate((nhip * Math.PI * 2) / nhanh, st);
  m.animate(0.0001, st);
  return { m, st };
});
Math.random = goc;
function size() {
  renderer.setSize(innerWidth, (innerWidth * CAO) / (RONG * 2));
}
size();
addEventListener('resize', size);
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (dong) for (const { m, st } of list) m.animate(dt, st);
  renderer.render(scene, camera);
});
window.__quai = { list, renderer, scene, camera };

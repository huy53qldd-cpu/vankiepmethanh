import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { NenDai } from './ui/NenDai.js';
import { loadHero, makeHero } from './render/hero.js';
import { URL_NAM, dungDoThanKich, daKimLoai } from './ttb-nam.js';
import urlMatTrong from './assets/thien-than-binh/mat_trong.webp?url';
import urlMatTrongSang from './assets/thien-than-binh/mat_trong_sang.webp?url';

// Trang duyệt model Thiên Thần Binh, không thuộc game. /thu-thien-than-binh.html : cảnh ghép; ?mon=ttb_nam : soi 4 phía.
// Kéo chuột để xoay. ?vu=ttb_tich_diet đổi món trên đài.
const urls = import.meta.glob('./assets/thien-than-binh/*.glb', { query: '?url', import: 'default', eager: true });
const names = Object.keys(urls).map((k) => k.match(/(\w+)\.glb$/)[1]);
const q = new URLSearchParams(location.search);
const mon = q.get('mon');
const vu = q.get('vu') || 'ttb_tich_diet';
const bar = document.getElementById('bar');
bar.append(Object.assign(document.createElement('a'), { href: '?', textContent: 'Cảnh ghép' }));
for (const n of names) bar.append(Object.assign(document.createElement('a'), { href: `?mon=${n}`, textContent: n }));

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const loader = new GLTFLoader();
async function load(name) {
  const root = (await loader.loadAsync(urls[`./assets/thien-than-binh/${name}.glb`])).scene;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    for (const t of [o.material.map, o.material.normalMap, o.material.metalnessMap]) if (t) t.anisotropy = 8;
  });
  if (name === 'ttb_dai') root.add(await matTrong());
  return root;
}
// Mặt trống: hình Gemini HUY đã duyệt, phủ lên mặt đài vì Tencent dựng Chim Lạc bị nhòe. Chim và mặt trời tự sáng.
async function matTrong() {
  const [map, sang] = await Promise.all([urlMatTrong, urlMatTrongSang].map((u) => new THREE.TextureLoader().loadAsync(u)));
  for (const t of [map, sang]) t.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: sang, emissive: '#ffb640', emissiveIntensity: 0.4, metalness: 0.35, roughness: 0.55 });
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.447, 72).rotateX(-Math.PI / 2), mat);
  m.position.y = 1.053;
  m.receiveShadow = true;
  return m;
}
const scene = new THREE.Scene();
scene.environment = env;
const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
let yaw = 0;
let pitch = 0.06;

if (mon) {
  scene.background = new THREE.Color('#5b6068');
  scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight('#fff', 1.6);
  sun.position.set(2, 4, 5);
  scene.add(sun);
  const m = await load(mon);
  scene.add(m);
  const box = new THREE.Box3().setFromObject(m);
  const mid = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const cat = q.get('cao')?.split(',').map(Number); // ?cao=1.5,2 : chỉ soi đoạn từ 1.5 m tới 2 m
  const H = cat ? cat[1] - cat[0] : s.y;
  if (cat) mid.y = (cat[0] + cat[1]) / 2;
  renderer.setScissorTest(true);
  renderer.setAnimationLoop(() => {
    renderer.setSize(innerWidth, innerHeight, false);
    const w = innerWidth / 4;
    for (let i = 0; i < 4; i++) {
      cam.aspect = w / innerHeight;
      const half = Math.tan(THREE.MathUtils.degToRad(19));
      const d = Math.max(H / 2, (cat ? H / 2 : Math.max(s.x, s.z) / 2) / cam.aspect) / half * 1.12 + (cat ? 0.2 : Math.max(s.x, s.z) / 2);
      cam.position.setFromSphericalCoords(d, Math.PI / 2 - pitch, yaw + (i * Math.PI) / 2).add(mid);
      cam.lookAt(mid);
      cam.updateProjectionMatrix();
      sun.position.copy(cam.position).add(new THREE.Vector3(0, 3, 0));
      renderer.setViewport(i * w, 0, w, innerHeight);
      renderer.setScissor(i * w, 0, w, innerHeight);
      renderer.render(scene, cam);
    }
  });
} else if (q.has('mua')) {
  // ?mua=nam|nu : xem động tác khung xương của màn chọn tướng. __mua.bang([giây...]) chụp cả loạt mốc thành một ảnh
  const { taiTuong, TuongNam, TuongNu } = await import('./ui/TuongXuong.js');
  const { loadHero } = await import('./render/hero.js');
  await loadHero();
  scene.background = new THREE.Color('#20252e');
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#3a2a1c', 1.2));
  const den = new THREE.DirectionalLight('#ffe9c8', 2.4);
  den.position.set(2, 4, 4);
  scene.add(den, new THREE.GridHelper(4, 8, '#667', '#445'));
  const tai = await taiTuong();
  const h = q.get('mua') === 'nu' ? new TuongNu(tai, env) : new TuongNam(tai, env);
  h.u.uXam.value = 0;
  scene.add(h.nhom);
  const mid = new THREE.Vector3(0, 1.2, 0);
  const ngam = (tl, y = yaw, d = 5.6) => {
    cam.aspect = tl;
    cam.position.setFromSphericalCoords(d, Math.PI / 2 - pitch, y).add(mid);
    cam.lookAt(mid);
    cam.updateProjectionMatrix();
  };
  const clock = new THREE.Clock();
  let t = 0;
  let dung = false;
  renderer.setAnimationLoop(() => {
    if (dung) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    t += dt;
    if (t > h.het + 3) t = 0;
    h.t = t; h.dat(t, dt); h.hieuUng(t, 1, cam.position);
    renderer.setSize(innerWidth, innerHeight, false);
    ngam(innerWidth / innerHeight);
    renderer.render(scene, cam);
  });
  window.__mua = {
    h, mid,
    async bang(ds, { cot = 5, w = 380, cao = 460, y = 0, d = 5.6, xam = 0, ten = 'bang' } = {}) {
      dung = true;
      h.u.uXam.value = xam;
      const c = Object.assign(document.createElement('canvas'), { width: cot * w, height: Math.ceil(ds.length / cot) * cao });
      const g = c.getContext('2d');
      renderer.setPixelRatio(1);
      renderer.setSize(w, cao, false);
      let luc = 0;
      ds.forEach((s, i) => {
        if (s < luc) luc = 0;
        for (; luc < s - 0.02; luc += 1 / 40) h.dat(luc, 1 / 40);
        h.t = s; h.dat(s, 0.01); luc = s; h.hieuUng(s, 1 - xam, cam.position);
        ngam(w / cao, y, d);
        renderer.render(scene, cam);
        g.drawImage(renderer.domElement, (i % cot) * w, Math.floor(i / cot) * cao);
        g.fillStyle = '#fff';
        g.font = '18px sans-serif';
        g.fillText(`${s}s  hở ${((h.hoTrai || 0) * 100).toFixed(1)}cm`, (i % cot) * w + 8, Math.floor(i / cot) * cao + 22);
      });
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
      await fetch(`http://127.0.0.1:5199/${ten}`, { method: 'POST', body: b, headers: { 'Content-Type': 'text/plain' } });
      dung = false;
      return b.size;
    },
  };
} else {
  // Ánh sáng thử: gương phản chiếu dịu, đèn chính ấm từ trên, viền lạnh sau lưng. Hào quang thật do đơn VFX làm sau.
  scene.environmentIntensity = 0.55;
  const nen = new NenDai();
  scene.add(nen.build(true));
  const san = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.55 }));
  san.position.y = 0.01;
  san.receiveShadow = true;
  const key = new THREE.SpotLight('#ffe2b0', 85, 14, 0.62, 0.6, 1.8);
  key.position.set(0.4, 5, 4.6);
  key.target.position.set(0, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.02;
  const rimA = new THREE.PointLight('#ff7a2c', 14, 8, 1.6);
  rimA.position.set(-2.2, 2.4, -1.6);
  const rimB = new THREE.PointLight('#5fa8ff', 12, 8, 1.6);
  rimB.position.set(2.4, 2.6, -1.6);
  const [dai, kich, nu] = await Promise.all([load('ttb_dai'), load(vu), load('ttb_nu'), (dungDoThanKich(), loadHero(URL_NAM))]);
  const hero = makeHero('nam');
  daKimLoai(hero);
  hero.setWeapon('tt_dk', 'ds_gi');
  const nam = hero.root;
  nam.scale.setScalar(1.02);
  window.__nam = hero;
  dai.position.set(0, 0, 0.6);
  dai.rotation.y = 0;
  kich.position.set(0, 1.16, 0.6);
  const k = (vu === 'ttb_tich_diet' ? 1.25 : 1.5) / new THREE.Box3().setFromObject(kich).getSize(new THREE.Vector3()).y;
  kich.scale.setScalar(k);
  nam.position.set(-1.72, 0, 0.35);
  nam.rotation.y = 0.62;
  nu.position.set(1.35, 0, 0.35);
  nu.rotation.y = -0.32;
  scene.add(san, key, key.target, rimA, rimB, dai, kich, nam, nu);
  const at = new THREE.Vector3(0, 1.22, 0.4);
  const clock = new THREE.Clock();
  let t = 0;
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    t += dt;
    nen.update(dt, true);
    hero.update(dt, { calm: true });
    kich.rotation.y = t * 0.5;
    kich.position.y = 1.16 + Math.sin(t * 1.4) * 0.03;
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.position.setFromSphericalCoords(Math.max(4.9, 4.9 * (1.5 / cam.aspect)), Math.PI / 2 - pitch, yaw).add(at);
    cam.lookAt(at);
    cam.updateProjectionMatrix();
    renderer.render(scene, cam);
  });
}
renderer.domElement.style.cssText = 'width:100vw;height:100vh';
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!e.buttons) return;
  yaw -= e.movementX * 0.008;
  pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.008, -0.05, 1.45);
});
window.__thu = { xoay: (y, p) => { yaw = y; pitch = p; } };

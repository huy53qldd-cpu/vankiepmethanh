import * as THREE from 'three';
import renderCfg from './data/render.json';
import inputCfg from './data/input.json';
import playerCfg from './data/player.json';
import cfg from './data/phong_mau.json';
import mainWeapons from './data/skills/main_weapons.json';
import { createRenderer } from './render/Renderer.js';
import { applyLights } from './render/Look.js';
import { CameraRig } from './render/CameraRig.js';
import { Quality } from './render/Quality.js';
import { loadHero, makeHero } from './render/hero.js';
import { MapView } from './map/MapView.js';
import { WALL } from './map/MazeGen.js';
import { buildBricks } from './map/BrickWalls.js';
import { glowPools } from './map/MazeDecor.js';
import { Player } from './core/Player.js';
import { BasicAttack } from './skills/BasicAttack.js';
import { VfxManager } from './vfx/VfxManager.js';
import { blockBrowserZoom } from './input/blockBrowserZoom.js';
import { Joystick } from './input/Joystick.js';
import { Keyboard } from './input/Keyboard.js';
import { FpsCounter } from './ui/FpsCounter.js';
import floorUrl from './assets/phong-mau/san.jpg?url';
import wallUrl from './assets/phong-mau/tuong.jpg?url';
import drumUrl from './assets/phong-mau/trong_dong.jpg?url';
import heroUrl from './assets/do-mac/nhan_vat_do_mac.glb?url';
import './ui/uiImages.js';

// Phòng mẫu (việc 2.5e): thử không khí theo hình đích bức 2 trước khi làm cả map.
// Trụ đèn và ngọn lửa đang là HÀNG TẠM, chờ model trụ biểu và lửa do Gemini làm.

blockBrowserZoom();
const texture = async (url, repeat) => {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
const [floorMap, wallMap, drumMap] = await Promise.all([texture(floorUrl, true), texture(wallUrl, true), texture(drumUrl), loadHero(heroUrl)]);

const { renderer, scene, sun, lights, onResize, resize } = createRenderer(document.getElementById('game'), renderCfg, false);
scene.background = new THREE.Color(cfg.background);
scene.fog = new THREE.Fog(cfg.background, ...cfg.fog);
applyLights(lights, cfg.colors);
const rig = new CameraRig({ ...renderCfg.camera, ...cfg.camera }, renderCfg.feel.shakeMaxOffset);
onResize((w, h) => rig.setAspect(w, h));

// Phần va chạm của MapView, không dựng hình mê cung cũ
const H = cfg.map.length;
const W = cfg.map[0].length;
const map = Object.assign(Object.create(MapView.prototype), {
  W,
  H,
  ts: cfg.tile,
  closedTiles: new Set(),
  maze: { tiles: [...cfg.map.join('')].map((c) => (c === '#' ? WALL : WALL + 1)) },
});
const L = cfg.light;
const OUT = 0.7; // lửa nằm chếch ra phía phòng để hắt đều lên tường
const lamps = cfg.posts.map(([x, z]) => ({ x: x + (x < 4 ? OUT : 0), y: 2.1, z: z + (x < 4 ? 0 : OUT) }));
scene.add(buildBricks({ map, height: cfg.wallHeight, maps: { floor: floorMap, wall: wallMap }, lamps, lamp: L, view: rig.offset.clone().normalize(), ...cfg.bricks }));

// Phù điêu mặt trống đồng trên tường
const bronze = new THREE.MeshLambertMaterial({ color: '#a87830', emissive: '#4a2c0c' });
const face = new THREE.MeshLambertMaterial({ map: drumMap, color: '#ffd890', emissive: '#e09a40', emissiveMap: drumMap, emissiveIntensity: 0.75 });
for (const [x, z, deg] of cfg.drums) {
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 40).rotateY(Math.PI / 2), [bronze, face, bronze]);
  d.rotation.set(Math.PI / 2, 0, 0);
  const g = new THREE.Group();
  g.position.set(x, 1.5, z);
  g.rotation.y = (deg * Math.PI) / 180;
  g.add(d);
  scene.add(g);
}

// Trụ đèn tạm: thân gạch, ô đèn phát sáng
const post = new THREE.MeshLambertMaterial({ map: wallMap, color: '#d8ccc0', emissive: '#8a5a38', emissiveMap: wallMap });
const glow = new THREE.MeshBasicMaterial({ color: '#ffb048' });
for (const [x, z] of cfg.posts) {
  const box = (w, h, y, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
    m.position.set(x, y, z);
    m.castShadow = mat === post;
    scene.add(m);
  };
  box(0.7, 0.3, 0.15, post);
  box(0.46, 1.6, 1.1, post);
  box(0.36, 0.36, 2.08, glow);
  box(0.62, 0.14, 2.33, post);
}
// Một đèn thật duy nhất: đi theo nhân vật, ngả về phía ngọn lửa gần nhất, cho người và quái ăn ánh lửa
const near = new THREE.PointLight(L.color, 0, 9, 1.4);
near.position.y = 2.6;
const pools = glowPools(lamps.map((l) => [l.x, l.z, 4.5, '#4a260c']));
scene.add(near, pools);

const hero = makeHero();
for (const m of hero.flashMats) {
  m.color.setRGB(...cfg.hero.color);
  m.emissive.setRGB(...cfg.hero.emissive);
}
// Thử mặc, tháo từng món (kiểu MU): mặc món nào hiện món đó
for (const b of document.querySelectorAll('#thu-do [data-do]')) {
  hero.wear(b.dataset.do, false);
  b.addEventListener('pointerdown', () => hero.wear(b.dataset.do, b.classList.toggle('on')));
}
const player = new Player(hero, playerCfg);
scene.add(player.obj);
const vfx = new VfxManager(scene, { quality: 'mid' });
const skills = mainWeapons.data || mainWeapons;
const attack = new BasicAttack(skills.find((s) => s.id === playerCfg.weapon), { player, map, vfx, monsters: [], feel: renderCfg.feel });
const sz = cfg.map.findIndex((r) => r.includes('S'));
player.reset((cfg.map[sz].indexOf('S') + 0.5) * cfg.tile, (sz + 0.5) * cfg.tile);
rig.follow(player.obj);

const joystick = new Joystick(document.getElementById('controls'), inputCfg.joystick);
const keyboard = new Keyboard();
const input = {
  get x() {
    return joystick.active ? joystick.x : keyboard.x;
  },
  get y() {
    return joystick.active ? joystick.y : keyboard.y;
  },
};
let held = false;
const btn = document.getElementById('btn-attack');
btn.addEventListener('pointerdown', () => (held = true));
for (const ev of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(ev, () => (held = false));

const quality = new Quality({ renderer, sun, resize, vfx });
quality.set('auto');
const qBtn = document.getElementById('do-hoa');
qBtn.addEventListener('click', () => quality.next());
const fps = new FpsCounter(document.getElementById('fps'));
const sunOffset = sun.position.clone();
resize();
rig.snap();
document.getElementById('loading').remove();

let last = performance.now();
let time = 0;
const want = new THREE.Vector3();
function frame(now) {
  const real = (now - last) / 1000;
  const dt = Math.min(real, 0.1);
  last = now;
  time += dt;
  player.update(dt, input, rig.camera, map);
  attack.update(dt, held || keyboard.has('Space', 'KeyJ'));
  vfx.consumeHitStop(dt);
  vfx.update(dt);
  const flick = 1 + L.flicker * (Math.sin(time * 9) * 0.6 + Math.sin(time * 23) * 0.4);
  const p = player.pos;
  const l = lamps.reduce((m, o) => (Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? o : m));
  const far = Math.max(0.01, Math.hypot(l.x - p.x, l.z - p.z));
  const k = Math.min(1.6, far) / far;
  want.set(p.x + (l.x - p.x) * k, 2.6, p.z + (l.z - p.z) * k);
  near.position.lerp(want, 1 - Math.exp(-dt * 6));
  near.intensity = L.hero * flick;
  pools.material.opacity = flick * 0.85;
  rig.shake = vfx.shakeAmount;
  rig.update(dt);
  sun.position.copy(player.pos).add(sunOffset);
  sun.target.position.copy(player.pos);
  quality.bloom.render(scene, rig.camera);
  fps.update(real);
  quality.measure(real);
  if (qBtn.textContent !== quality.label) qBtn.textContent = quality.label;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__phong = { scene, renderer, player, rig, quality, near, cfg, attack, vfx, set held(v) { held = v; } };

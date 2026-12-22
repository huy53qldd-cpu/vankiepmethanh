import * as THREE from 'three';
import renderCfg from './data/render.json';
import inputCfg from './data/input.json';
import playerCfg from './data/player.json';
import cfg from './data/phong_mau.json';
import { gach_lua as theme } from './data/themes.json';
import mainWeapons from './data/skills/main_weapons.json';
import { createRenderer } from './render/Renderer.js';
import { applyLights } from './render/Look.js';
import { CameraRig } from './render/CameraRig.js';
import { Quality } from './render/Quality.js';
import { loadHero, makeHero } from './render/hero.js';
import { MapView } from './map/MapView.js';
import { WALL } from './map/MazeGen.js';
import { FireDecor, loadBricks } from './map/FireDecor.js';
import { Player } from './core/Player.js';
import { BasicAttack } from './skills/BasicAttack.js';
import { VfxManager } from './vfx/VfxManager.js';
import { blockBrowserZoom } from './input/blockBrowserZoom.js';
import { Joystick } from './input/Joystick.js';
import { Keyboard } from './input/Keyboard.js';
import { FpsCounter } from './ui/FpsCounter.js';
import { loadUiImages } from './ui/uiImages.js';
loadUiImages();

// Phòng mẫu (việc 2.5e): thử không khí theo hình đích bức 2 trước khi làm cả map.
// Gạch, đèn, phù điêu dùng chung với mê cung (map/FireDecor.js).

blockBrowserZoom();
await Promise.all([loadBricks(theme), loadHero()]);

const { renderer, scene, sun, lights, onResize, resize } = createRenderer(document.getElementById('game'), renderCfg, false);
scene.background = new THREE.Color(theme.background);
scene.fog = new THREE.Fog(theme.background, ...cfg.fog);
applyLights(lights, theme.colors);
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
// Trụ đèn đứng cách tường nên lửa chỉ chếch ra 0,7 m; phòng nhỏ nên lửa hắt gần hơn mê cung
const posts = cfg.posts.map(([x, z]) => ({ x, z, dx: x < 4 ? 1 : 0, dz: x < 4 ? 0 : 1 }));
const drums = cfg.drums.map(([x, z, deg]) => ({ x, z, dx: deg ? 1 : 0, dz: deg ? 0 : 1 }));
const decor = new FireDecor({ map, height: cfg.wallHeight, theme: { ...theme, light: { ...theme.light, out: 0.7, distance: 10 } }, posts, drums });
scene.add(decor.group);

const hero = makeHero();
// Thử mặc, tháo từng món (kiểu MU): mặc món nào hiện món đó
for (const b of document.querySelectorAll('#thu-do [data-do]')) {
  b.addEventListener('pointerdown', () => hero.wear(b.dataset.do, b.classList.toggle('on')));
}
const player = new Player(hero, playerCfg);
scene.add(player.obj);
const vfx = new VfxManager(scene, { quality: 'mid' });
const room = { player, vfx, fog: { isExploredAt: () => true } };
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
function frame(now) {
  const real = (now - last) / 1000;
  const dt = Math.min(real, 0.1);
  last = now;
  player.update(dt, input, rig.camera, map);
  attack.update(dt, held || keyboard.has('Space', 'KeyJ'));
  vfx.consumeHitStop(dt);
  vfx.update(dt);
  decor.update(dt, room);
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
window.__phong = { scene, renderer, player, rig, quality, decor, cfg, attack, vfx, set held(v) { held = v; } };

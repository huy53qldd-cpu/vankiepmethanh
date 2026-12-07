import renderCfg from './data/render.json';
import inputCfg from './data/input.json';
import { createRenderer } from './render/Renderer.js';
import { CameraRig } from './render/CameraRig.js';
import { setupOrientationGuard } from './ui/OrientationGuard.js';
import { FpsCounter } from './ui/FpsCounter.js';
import { blockBrowserZoom } from './input/blockBrowserZoom.js';
import { Joystick } from './input/Joystick.js';
import { Keyboard } from './input/Keyboard.js';
import { Hud } from './ui/Hud.js';
import { Minimap, Compass } from './ui/Minimap.js';
import { Game } from './core/Game.js';

blockBrowserZoom();
const container = document.getElementById('game');
const { renderer, scene, sun, onResize, resize } = createRenderer(container, renderCfg);

const rig = new CameraRig(renderCfg.camera, renderCfg.feel.shakeMaxOffset);
let viewW = window.innerWidth;
let viewH = window.innerHeight;
onResize((w, h) => {
  viewW = w;
  viewH = h;
  rig.setAspect(w, h);
});

const hud = new Hud(renderCfg.feel);
const game = new Game({ scene, ui: hud, feel: renderCfg.feel, mapId: 'map_01' });
rig.follow(game.player.obj);

const joystick = new Joystick(document.getElementById('controls'), inputCfg.joystick);
const keyboard = new Keyboard();
const moveInput = {
  get x() {
    return joystick.active ? joystick.x : keyboard.x;
  },
  get y() {
    return joystick.active ? joystick.y : keyboard.y;
  },
};

const minimapCanvas = document.getElementById('minimap');
const minimap = new Minimap(minimapCanvas, game.map, game.fog, {
  yawDeg: renderCfg.camera.yaw,
  viewRadius: renderCfg.minimap.viewRadius,
});
const compass = new Compass(document.getElementById('compass'), renderCfg.camera.yaw);
onResize(() => minimap.resize());

// Chết: chạm màn "Ngã xuống" để chơi lại map
document.getElementById('death').addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  game.startRun();
  rig.snap();
});

const fps = new FpsCounter(document.getElementById('fps'));
const orientation = setupOrientationGuard(document.getElementById('rotate-overlay'), {
  onChange: () => resize(),
});

const sunOffset = sun.position.clone();
resize();
rig.snap();

const markers = [];
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (!orientation.isPortrait()) {
    game.update(dt, moveInput, rig.camera);
    rig.shake = game.vfx.shakeAmount;
    rig.update(dt);
    const p = game.player.pos;
    sun.position.copy(p).add(sunOffset);
    sun.target.position.copy(p);

    hud.setHp(game.player.hp, game.player.maxHp);
    hud.setClock(game.mapDef.bossEnrage.after - game.time);
    hud.update(dt, rig.camera, viewW, viewH, game.monsters, game.fog);

    markers.length = 0;
    for (const m of game.monsters) {
      if (m.dead || !game.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > game.fog.radius + 2) continue;
      markers.push({ x: m.pos.x, z: m.pos.z, color: '#e0442a', r: 3 });
    }
    minimap.draw({ x: p.x, z: p.z, facing: game.player.facing }, markers, now);
    const [bx, bz] = game.bossRoomCenter;
    compass.update(p.x, p.z, bx, bz);

    renderer.render(scene, rig.camera);
    fps.update(dt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Cho phép kiểm tra từ bảng điều khiển trình duyệt khi cần
window.__vkmt = { renderer, scene, camera: rig.camera, game, joystick, hud };

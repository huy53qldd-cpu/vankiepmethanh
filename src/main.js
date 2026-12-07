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
import { Menu } from './ui/Menu.js';
import { BagPanel } from './ui/BagPanel.js';
import { ElementPicker } from './ui/ElementPicker.js';
import { DrumPuzzle } from './ui/DrumPuzzle.js';
import { Quality } from './render/Quality.js';
import { Sound } from './audio/Sound.js';
import { Save } from './save/Save.js';
import qualityCfg from './data/quality.json';
import elements from './data/elements.json';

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
const save = new Save();
const settings = { music: true, sfx: true, fps: true, quality: 'auto', ...save.data.settings };
const keep = (s) => save.setSettings(Object.assign(settings, s));

const MAP_ID = 'map_01'; // bản thử chỉ có 1 map
const game = new Game({
  scene,
  ui: hud,
  feel: renderCfg.feel,
  mapId: MAP_ID,
  saved: save.data.mapId === MAP_ID ? save.data.map : null,
  char: save.data.char,
  onSaveChar: (c) => save.setChar(c),
  onSave: (id, progress) => save.setMap(id, progress),
  onFinish: (seconds) => showFinish(seconds),
});

// Âm thanh: iPhone chỉ mở tiếng sau khi người chơi chạm
const sound = new Sound(settings);
sound.listener = game.player.pos;
game.vfx.onSound = (id, phase, at) => sound.play(id, phase, at);
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(ev, () => sound.unlock(), true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.suspend();
    game.save();
    if (!panelOpen()) menu.open();
  } else sound.unlock();
});
window.addEventListener('pagehide', () => game.save());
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

const fpsEl = document.getElementById('fps');
const fps = new FpsCounter(fpsEl);
fpsEl.hidden = !settings.fps;
const orientation = setupOrientationGuard(document.getElementById('rotate-overlay'), {
  onChange: () => resize(),
});

const quality = new Quality({ renderer, sun, resize, vfx: game.vfx });
quality.set(settings.quality);

const puzzle = new DrumPuzzle(document.getElementById('puzzle'), sound);
hud.onAct = () => {
  if (!panelOpen() && game.secrets.canUse) puzzle.open(game.secrets);
};

// Bảng thông báo có 1 nút (qua map, kết quả đo FPS)
const panel = document.getElementById('finish');
let panelNext = null;
function showPanel(title, sub, button, next) {
  panel.querySelector('.panel-title').textContent = title;
  panel.querySelector('.panel-sub').textContent = sub;
  panel.querySelector('button').textContent = button;
  panelNext = next;
  panel.hidden = false;
}
panel.addEventListener('pointerdown', (e) => e.stopPropagation());
panel.querySelector('button').addEventListener('pointerdown', () => {
  sound.play('nut');
  panel.hidden = true;
  panelNext?.();
});
function showFinish(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  showPanel('Qua map!', `${game.mapDef.name} · lượt này ${m} phút ${s} giây. Map sau chưa có trong bản thử.`, 'Chơi lại từ đầu', () => {
    game.resetProgress();
    rig.snap();
  });
}

// Đo FPS với 15 quái (GDD 13)
let bench = null;
function startBench() {
  game.startBenchmark(qualityCfg.benchmark.monsters);
  rig.snap();
  hud.toast(`Đang đo FPS với ${qualityCfg.benchmark.monsters} quái, chờ ${qualityCfg.benchmark.warmup + qualityCfg.benchmark.seconds} giây`);
  bench = { t: 0, frames: 0, time: 0, secT: 0, secN: 0, min: Infinity };
}
function updateBench(dt) {
  const c = qualityCfg.benchmark;
  bench.t += dt;
  if (bench.t < c.warmup) return;
  bench.frames++;
  bench.time += dt;
  bench.secT += dt;
  bench.secN++;
  if (bench.secT >= 1) {
    bench.min = Math.min(bench.min, bench.secN / bench.secT);
    bench.secT = bench.secN = 0;
  }
  if (bench.time < c.seconds) return;
  const avg = Math.round(bench.frames / bench.time);
  const min = Math.round(bench.min);
  bench = null;
  game.stopBenchmark();
  rig.snap();
  quality.restartMeasure();
  showPanel(`${avg} FPS`, `Mức ${quality.label}, ${c.monsters} quái. Giây chậm nhất: ${min} FPS.`, 'Đóng', null);
}

let wipeAsked = false;
const onOff = (v) => (v ? 'BẬT' : 'TẮT');
const menu = new Menu(
  document.getElementById('menu'),
  document.getElementById('btn-menu'),
  [
    { label: () => 'Chơi tiếp', act: () => true },
    {
      label: () => `Đồ họa: ${quality.label}`,
      act: () => keep({ quality: quality.next() }),
    },
    {
      label: () => `Nhạc: ${onOff(settings.music)}`,
      act: () => {
        keep({ music: !settings.music });
        sound.setMusic(settings.music);
      },
    },
    {
      label: () => `Tiếng hiệu ứng: ${onOff(settings.sfx)}`,
      act: () => {
        keep({ sfx: !settings.sfx });
        sound.setSfx(settings.sfx);
      },
    },
    {
      label: () => `Hiện FPS: ${onOff(settings.fps)}`,
      act: () => {
        keep({ fps: !settings.fps });
        fpsEl.hidden = !settings.fps;
      },
    },
    {
      // Chỉ có ở bản thử; bản thật đổi hành bằng nhiệm vụ (GDD 4.7)
      label: () => `Đổi hành để thử: ${elements.palettes[game.player.element].name}`,
      act: () => {
        picker.open(game.player.element);
        return true;
      },
    },
    {
      label: () => 'Đo FPS (15 quái)',
      act: () => {
        startBench();
        return true;
      },
    },
    {
      label: (opening) => {
        if (opening) wipeAsked = false;
        return wipeAsked ? 'Xóa hết tiến độ? Chạm lần nữa' : 'Chơi lại map từ đầu';
      },
      act: () => {
        if (!wipeAsked) {
          wipeAsked = true;
          return false;
        }
        game.resetProgress();
        rig.snap();
        return true;
      },
    },
  ],
  () => sound.play('nut'),
);
const picker = new ElementPicker(
  document.getElementById('elements'),
  () => sound.play('nut'),
  (el) => {
    game.setElement(el);
    hud.toast(`Nhân vật hành ${elements.palettes[el].name}`);
  },
);
const bag = new BagPanel(
  document.getElementById('bag'),
  document.getElementById('btn-bag'),
  game.player,
  () => sound.play('nut'),
  () => !panelOpen(),
);
function panelOpen() {
  return picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden || !!bench;
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyB') {
    if (bag.isOpen) bag.close();
    else if (!panelOpen()) bag.open();
  }
  if (e.code !== 'Escape') return;
  if (bag.isOpen) bag.close();
  else if (puzzle.isOpen) puzzle.close();
  else if (menu.isOpen) menu.close();
  else if (!panelOpen()) menu.open();
});

if (!save.data.char?.element) picker.open();

const sunOffset = sun.position.clone();
resize();
rig.snap();

const markers = [];
let last = performance.now();
function frame(now) {
  const realDt = (now - last) / 1000;
  const dt = Math.min(realDt, 0.1);
  last = now;
  const paused = picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden;

  if (!orientation.isPortrait()) {
    if (!paused) game.update(dt, moveInput, rig.camera);
    puzzle.update(dt);
    const boss = game.bossRoom.boss;
    sound.setMode(boss && boss.awake ? 'boss' : 'map');
    rig.shake = paused ? 0 : game.vfx.shakeAmount;
    rig.update(dt);
    const p = game.player.pos;
    sun.position.copy(p).add(sunOffset);
    sun.target.position.copy(p);

    hud.setHp(game.player.hp, game.player.maxHp);
    hud.setSeals(game.quest.seals, game.quest.need);
    bag.update();
    hud.setBoss(boss);
    hud.setAct(game.secrets.canUse);
    hud.setClock(game.mapDef.bossEnrage.after - game.time);
    hud.update(dt, rig.camera, viewW, viewH, game.monsters, game.fog);

    markers.length = 0;
    for (const m of game.monsters) {
      if (m.dead || (m.boss && !m.awake) || !game.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > game.fog.radius + 2) continue;
      markers.push({ x: m.pos.x, z: m.pos.z, color: m.boss ? '#ff3b1f' : m.elite ? '#ff9a2e' : '#e0442a', r: m.boss ? 7 : m.elite ? 5 : 3 });
    }
    const sec = game.secrets;
    if (!sec.solved && game.fog.isExploredAt(sec.drumPos.x, sec.drumPos.z)) markers.push({ x: sec.drumPos.x, z: sec.drumPos.z, color: '#55aaff', r: 5 });
    if (!sec.opened && sec.jarKnown) markers.push({ x: sec.jarPos.x, z: sec.jarPos.z, color: '#fff3a0', r: 6 });
    if (game.bossRoom.portalOpen) markers.push({ x: game.bossRoom.center.x, z: game.bossRoom.center.z, color: '#ffffff', r: 6 });
    for (const d of game.quest.drops) markers.push({ x: d.pos.x, z: d.pos.z, color: d.kind === 'seal' ? '#ffd24a' : d.color, r: d.kind === 'seal' ? 5 : 3 });
    if (!game.quest.gateOpen) {
      const [gx, gz] = game.quest.gate.center;
      if (game.fog.isExploredAt(gx, gz)) markers.push({ x: gx, z: gz, color: '#d9a441', r: 5 });
    }
    minimap.draw({ x: p.x, z: p.z, facing: game.player.facing }, markers, now);
    const [bx, bz] = game.bossTarget;
    compass.update(p.x, p.z, bx, bz);

    renderer.render(scene, rig.camera);
    quality.bloom.render();
    fps.update(realDt);
    if (bench && !paused) updateBench(realDt);
    else if (!paused) quality.measure(realDt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Cho phép kiểm tra từ bảng điều khiển trình duyệt khi cần
window.__vkmt = { renderer, scene, camera: rig.camera, game, joystick, hud, quality, sound, save, menu, puzzle, bag, picker };

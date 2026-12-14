import { WeaponGlow } from './vfx/WeaponGlow.js';
import * as THREE from 'three';
import renderCfg from './data/render.json';
import inputCfg from './data/input.json';
import { createRenderer } from './render/Renderer.js';
import { applyLights, look } from './render/Look.js';
import { loadModels } from './render/assets.js';
import { loadTiger } from './render/tiger.js';
import { loadTreeSpirit } from './render/treeSpirit.js';
import { loadHero } from './render/hero.js';
import { loadGeomancer } from './render/geomancer.js';
import { loadBricks } from './map/FireDecor.js';
import { loadRoomModels } from './map/RoomModels.js';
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
import { NpcPanel } from './ui/NpcPanel.js';
import { Village } from './map/Village.js';
import { DrumPuzzle } from './ui/DrumPuzzle.js';
import { Quality } from './render/Quality.js';
import { Sound } from './audio/Sound.js';
import { Save } from './save/Save.js';
import qualityCfg from './data/quality.json';
import elements from './data/elements.json';
import eco from './data/economy.json';
import maps from './data/maps.json';
import themes from './data/themes.json';
import pills from './data/items/pills.json';
import kiepCfg from './data/tribulation.json';
import classes from './data/classes.json';
import { SUBS } from './skills/SubSkill.js';
import { Tribulation, canBreak, pillFor } from './core/Tribulation.js';
import './ui/uiImages.js';

blockBrowserZoom();
const save = new Save();
// Các map theo thứ tự tầng. Map mở khi là map đầu hoặc map ngay trước đã qua (việc 3.1)
const MAPS = [...maps.data].sort((a, b) => a.index - b.index);
const mapById = (id) => MAPS.find((m) => m.id === id);
const unlocked = (def) => !!def && (MAPS.indexOf(def) === 0 || save.data.cleared.includes(MAPS[MAPS.indexOf(def) - 1].id));
// Map sẽ vào khi bước qua cổng làng: map đang chơi dở, nếu không có thì map đầu
const currentMapId = () => (unlocked(mapById(save.data.mapId)) ? save.data.mapId : MAPS[0].id);
const startId = currentMapId();
const loading = document.getElementById('loading');
try {
  await Promise.all([loadModels(), loadTiger(), loadTreeSpirit(), loadRoomModels(['cong_lang']), loadHero(), loadGeomancer(), loadBricks(themes[mapById(startId).theme])]);
} catch (e) {
  loading.textContent = 'Không tải được hình ảnh game. Kiểm tra mạng rồi chạm để thử lại.';
  loading.addEventListener('click', () => location.reload());
  throw e;
}
const container = document.getElementById('game');
const { renderer, scene, sun, lights, onResize, resize } = createRenderer(container, renderCfg, false);

const rig = new CameraRig(renderCfg.camera, renderCfg.feel.shakeMaxOffset);
let viewW = window.innerWidth;
let viewH = window.innerHeight;
onResize((w, h) => {
  viewW = w;
  viewH = h;
  rig.setAspect(w, h);
});

const hud = new Hud(renderCfg.feel);
const settings = { music: true, sfx: true, fps: true, quality: 'auto', ...save.data.settings };
const keep = (s) => save.setSettings(Object.assign(settings, s));

const game = new Game({
  scene,
  ui: hud,
  feel: renderCfg.feel,
  mapId: startId,
  saved: save.mapProgress(startId),
  char: save.data.char,
  onSaveChar: (c) => save.setChar(c),
  onSave: (id, progress) => save.setMap(id, progress),
  onFinish: (seconds) => showFinish(seconds),
});

hud.setRealm(game.realm);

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
// Màu trời và sương theo theme của map đang chơi
function applyTheme() {
  scene.background = new THREE.Color(game.theme.background);
  scene.fog = new THREE.Fog(game.theme.background, ...game.theme.fog);
}
applyTheme();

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
hud.onPill = () => game.usePill();
hud.onSkill = () => game.useSub();
hud.onMpot = () => game.useMpot();
hud.onAct = () => {
  if (panelOpen()) return;
  if (!village.active) {
    if (game.secrets.canUse) puzzle.open(game.secrets);
    return;
  }
  const spot = village.near(game.player.pos);
  if (!spot) return;
  sound.play('nut');
  // Cổng làng: vào tầng đang đi dở (hoặc tầng mới mở). Thầy địa lý: chọn tầng bất kỳ đã mở (GDD 8, việc 3.1)
  if (spot.id === 'gate') enterMap(currentMapId());
  else if (spot.id === 'ong_lang') {
    langNote.textContent = spot.hello;
    pillMenu.open();
  } else if (spot.id === 'thay_dia_ly') {
    if (MAPS.filter(unlocked).length > 1) mapMenu.open();
    else hud.toast('Mới mở tầng 1, qua tầng 1 rồi ta đưa con đi tầng khác');
  }
  else npcPanel.open(spot);
};

// Làng (GDD 8) là cảnh riêng; đèn và nhân vật chuyển qua lại giữa hai cảnh
const village = new Village();
const movable = [game.player.obj, sun.target, ...Object.values(lights)];
function moveTo(home) {
  village.active = home;
  (home ? village.scene : scene).add(...movable);
  applyLights(lights, home ? look.lang : game.theme.colors);
  document.body.classList.toggle('lang', home);
  save.setPlace(home ? 'lang' : 'map');
  quality.restartMeasure();
}
function goHome() {
  if (trib.active) {
    trib.stop();
    document.body.classList.remove('kiep');
    applyTheme();
  }
  game.subSkill.reset(); // về làng thì hết tàng hình, hết bẫy
  game.vfx.clear();
  hud.clearBars();
  game.save();
  moveTo(true);
  game.player.reset(...village.spawn);
  rig.snap();
  hud.toast(village.name);
}
// Vào mê cung: đi lại từ đầu, giữ tiến độ như khi chết (GDD 2.3).
// Map khác map đang dựng (hoặc map vừa qua) thì bỏ map cũ, dựng map mới (việc 3.1).
let switching = false;
async function enterMap(id) {
  const def = mapById(id);
  if (switching || !unlocked(def)) return;
  if (id !== game.mapDef.id || game.finished) {
    switching = true;
    try {
      if (def.theme !== game.mapDef.theme) await loadBricks(themes[def.theme]);
      game.loadMap(id, save.mapProgress(id)); // tự bắt đầu lượt chơi
    } catch (e) {
      hud.toast('Không mở được map này, thử lại sau');
      console.error(e);
      return;
    } finally {
      switching = false;
    }
    minimap.setMap(game.map, game.fog);
    applyTheme();
  } else game.startRun();
  moveTo(false);
  rig.snap();
  hud.toast(`Tầng ${game.mapDef.index}: ${game.mapDef.name}`);
}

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
  // Ghi đã qua, mở map sau; vào lại map này để cày thì đi từ đầu (GDD 2.3)
  save.clearMap(game.mapDef.id);
  const next = MAPS[MAPS.indexOf(game.mapDef) + 1];
  if (next) save.setCurrent(next.id);
  const opened = next ? `Đã mở tầng ${next.index}: ${next.name}.` : 'Map sau chưa có trong bản thử.';
  showPanel('Qua map!', `${game.mapDef.name} · lượt này ${m} phút ${s} giây. ${opened}`, 'Về làng', () => goHome());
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
      label: () => 'Hồi thành (về làng)',
      show: () => !village.active,
      act: () => {
        if (game.player.dead) return true;
        if (game.player.calmT < eco.townCalm) hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi hồi thành`);
        else goHome();
        return true;
      },
    },
    {
      // Tán tu đổi qua lại 3 vũ khí ngoài giao tranh (GDD 4.2)
      label: () => `Vũ khí: ${game.weaponName}`,
      show: () => game.weapons.length > 1,
      act: () => {
        if (game.player.calmT < eco.townCalm) hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi đổi vũ khí`);
        else game.setWeapon(game.weapons[(game.weapons.indexOf(game.weapon) + 1) % game.weapons.length]);
      },
    },
    {
      // Vũ khí phụ của nghề (việc 3.11)
      label: () => `Vũ khí phụ: ${SUBS[game.sub]?.name || ''}`,
      show: () => game.subs.length > 1,
      act: () => {
        if (game.player.calmT < eco.townCalm) hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi đổi vũ khí`);
        else game.setSub(game.subs[(game.subs.indexOf(game.sub) + 1) % game.subs.length]);
      },
    },
    {
      label: () => `Giới tính: ${game.player.gender === 'nu' ? 'Nữ' : 'Nam'}`,
      act: () => {
        if (game.player.calmT < eco.townCalm) hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi đổi`);
        else game.setGender(game.player.gender === 'nu' ? 'nam' : 'nu');
      },
    },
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
        picker.open(game.player.element, game.player.gender);
        return true;
      },
    },
    {
      // Chỉ có ở bản thử: đổi nghề nhanh để xem vũ khí nghề (giáo, cung, gậy...)
      label: () => `Đổi nghề để thử: ${game.player.job?.name || 'Chưa có'}`,
      act: () => {
        if (game.player.calmT < eco.townCalm) return hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi đổi`);
        const ids = [null, ...classes.data.map((c) => c.id)];
        game.setJob(ids[(ids.indexOf(game.player.job?.id || null) + 1) % ids.length]);
      },
    },
    {
      label: () => 'Đo FPS (15 quái)',
      show: () => !village.active,
      act: () => {
        startBench();
        return true;
      },
    },
    {
      show: () => !village.active,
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
  (el, gender) => {
    game.setGender(gender);
    game.setElement(el);
    hud.toast(`Nhân vật ${gender === 'nu' ? 'Nữ' : 'Nam'} · hành ${elements.palettes[el].name}`);
  },
);
const bag = new BagPanel(
  document.getElementById('bag'),
  document.getElementById('btn-bag'),
  game.player,
  () => sound.play('nut'),
  () => !panelOpen(),
);
const npcPanel = new NpcPanel(
  document.getElementById('npc'),
  game.player,
  (id) => {
    sound.play(id);
    if ((id === 'ren' || id === 'ren_hong') && weaponGlow.vfx) {
      const spot = village.near(game.player.pos);
      const pos = spot ? new THREE.Vector3(spot.x, 0, spot.z) : game.player.pos;
      weaponGlow.vfx.play('tho_ren_dap_de', { origin: pos, kind: id === 'ren_hong' ? 'fail' : 'ok', unscaled: true });
    }
  },
  () => game.mapDef.index,
);
// Chọn map ở cổng làng: chỉ hiện map đã mở (việc 3.1)
// Ông lang (việc 3.7): mua Mật ong rừng, luyện Đột phá đan. Số ở src/data/items/pills.json
const langNote = document.querySelector('#ong-lang .panel-note');
const inv = () => game.player.inventory;
const HONEY = pills.mat_ong_rung;
const DAN = pills.dot_pha_dan_dan_linh;
const MPOT = pills.nuoc_gieng_ngoc;
const recipeText = (r) => Object.entries(r).map(([k, n]) => (k === 'coins' ? `${n} tiền` : `${n} ${pills[k].name} (có ${inv().count(k)})`)).join(' + ');
const pillMenu = new Menu(
  document.getElementById('ong-lang'),
  null,
  [
    {
      label: () => `Mua ${HONEY.name}: ${HONEY.price} tiền · có ${inv().count('mat_ong_rung')}/${HONEY.carry}`,
      act: () => {
        const ok = inv().buyPill(HONEY, 'mat_ong_rung');
        langNote.textContent = ok ? `Uống trong mê thành: tốc đánh +${Math.round(HONEY.buff.attackSpeed * 100)}% trong ${HONEY.buff.seconds} giây.` : inv().count('mat_ong_rung') >= HONEY.carry ? `Mang tối đa ${HONEY.carry} lọ thôi.` : 'Chưa đủ tiền đồng.';
        if (ok) sound.play('nhat_tien');
        return false;
      },
    },
    {
      label: () => `Luyện ${DAN.name}: ${recipeText(DAN.recipe)} · có ${inv().count('dot_pha_dan_dan_linh')}`,
      act: () => {
        const ok = inv().brew(DAN.recipe, 'dot_pha_dan_dan_linh');
        langNote.textContent = ok ? 'Đan đã thành. Tu tới Dẫn Linh tầng 10 rồi vượt thiên kiếp.' : 'Chưa đủ nguyên liệu. Nấm lim xanh rơi từ tinh anh và boss vùng Khởi Nguyên.';
        if (ok) {
          sound.play('ren');
          const spot = village.near(game.player.pos);
          weaponGlow.vfx?.play('len_tang', { origin: spot ? new THREE.Vector3(spot.x, 0, spot.z) : game.player.pos, element: 'hoa', radius: 1.1, unscaled: true });
        }
        return false;
      },
    },
    {
      label: () => `Mua ${MPOT.name} (bình MP): ${MPOT.price} tiền · có ${inv().count('nuoc_gieng_ngoc')}/${MPOT.carry}`,
      show: () => game.player.maxMp > 0,
      act: () => {
        const ok = inv().buyPill(MPOT, 'nuoc_gieng_ngoc');
        langNote.textContent = ok ? `Hồi ngay ${Math.round(MPOT.restore * 100)}% MP, thêm ${Math.round(MPOT.over.perSecond * MPOT.over.seconds * 100)}% trong ${MPOT.over.seconds} giây, hồi chiêu ${MPOT.cooldown} giây.` : inv().count('nuoc_gieng_ngoc') >= MPOT.carry ? `Mang tối đa ${MPOT.carry} bình thôi.` : 'Chưa đủ tiền đồng.';
        if (ok) sound.play('nhat_tien');
        return false;
      },
    },
    { label: () => 'Để sau', act: () => true },
  ],
  () => sound.play('nut'),
);

// Thiên kiếp (việc 3.8): ở làng, tầng 10, có Đột phá đan thì chạm thanh tu vi để vào
const trib = new Tribulation(game, (ok) => {
  goHome();
  hud.toast(ok ? `Đột phá thành công: ${game.realm.name}!` : 'Thiên kiếp thất bại. Hồi sức rồi thử lại');
  game.player.hp = game.player.maxHp;
});
function startTrib() {
  village.active = false;
  scene.add(...movable);
  document.body.classList.remove('lang');
  document.body.classList.add('kiep');
  scene.background = new THREE.Color(kiepCfg.look.background);
  scene.fog = new THREE.Fog(kiepCfg.look.background, ...kiepCfg.look.fog);
  applyLights(lights, kiepCfg.look.colors);
  trib.start();
  rig.snap();
}
const kiepNote = document.querySelector('#kiep .panel-note');
const kiepMenu = new Menu(
  document.getElementById('kiep'),
  null,
  [
    {
      label: () => 'Vượt thiên kiếp',
      act: () => {
        startTrib();
        return true;
      },
    },
    { label: () => 'Để sau', act: () => true },
  ],
  () => sound.play('nut'),
);
hud.onRealm = () => {
  if (!canBreak(game.realm, game.player.inventory)) {
    if (game.realm.need === null) hud.toast('Cần Đột phá đan (luyện ở Ông lang) để vượt thiên kiếp');
    return;
  }
  if (!village.active) return hud.toast('Về làng rồi mới vượt thiên kiếp');
  kiepNote.textContent = `Lên đỉnh núi đón 3 đợt lôi kiếp. Sống sót thì lên ${game.realm.realm + 1 < 5 ? 'cảnh giới mới' : ''}, mất 1 ${pills[pillFor(game.realm)].name}. Thua thì giữ đan, về làng.`;
  kiepMenu.open();
};

// Chọn nghề (việc 3.9): bắt buộc khi đã lên Tụ Khí mà chưa có nghề, hiện ở làng
const jobMenu = new Menu(
  document.getElementById('nghe'),
  null,
  classes.data.map((c) => ({
    label: () => `${c.name}: ${c.desc} Vũ khí: ${c.main.join(', ')}`,
    act: () => {
      game.setJob(c.id);
      hud.toast(`Đã chọn nghề ${c.name}. Vũ khí nghề sẽ mở ở bản sau (việc 3.10)`);
      return true;
    },
  })),
  () => sound.play('nut'),
);
const needJob = () => game.realm.realm >= 1 && !game.player.job;

const mapMenu = new Menu(
  document.getElementById('maps'),
  null,
  [
    ...MAPS.map((def) => ({
      label: () => `Tầng ${def.index}: ${def.name}${save.data.cleared.includes(def.id) ? ' · đã qua' : ''}`,
      show: () => unlocked(def),
      act: () => {
        enterMap(def.id);
        return true;
      },
    })),
    { label: () => 'Để sau', act: () => true },
  ],
  () => sound.play('nut'),
);
function panelOpen() {
  return jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden || !!bench;
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyB') {
    if (bag.isOpen) bag.close();
    else if (!panelOpen()) bag.open();
  }
  if (e.code !== 'Escape') return;
  if (mapMenu.isOpen) mapMenu.close();
  else if (kiepMenu.isOpen) kiepMenu.close();
  else if (pillMenu.isOpen) pillMenu.close();
  else if (npcPanel.isOpen) npcPanel.close();
  else if (bag.isOpen) bag.close();
  else if (puzzle.isOpen) puzzle.close();
  else if (menu.isOpen) menu.close();
  else if (!panelOpen()) menu.open();
});


const sunOffset = sun.position.clone();
resize();
rig.snap();
// Đang dở mê cung thì vào lại mê cung, còn lại bắt đầu ở làng
if (save.data.place !== 'map') goHome();
else applyLights(lights, game.theme.colors);
if (!save.data.char?.element) picker.open(undefined, game.player.gender);
loading.remove();

const markers = [];
// Minimap và la bàn của mê cung
function drawMaps(p, now) {
  markers.length = 0;
  for (const m of game.monsters) {
    if (m.dead || (m.boss && !m.awake) || !game.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
    if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > game.fog.radius + 2) continue;
    markers.push({ x: m.pos.x, z: m.pos.z, color: m.boss ? '#ff3b1f' : m.elite ? '#ff9a2e' : '#e0442a', r: m.boss ? 7 : m.elite ? 5 : m.leader ? 4 : 3 });
  }
  const sec = game.secrets;
  if (!sec.solved && game.fog.isExploredAt(sec.drumPos.x, sec.drumPos.z)) markers.push({ x: sec.drumPos.x, z: sec.drumPos.z, color: '#55aaff', r: 5 });
  if (!sec.opened && sec.jarKnown) markers.push({ x: sec.jarPos.x, z: sec.jarPos.z, color: '#fff3a0', r: 6 });
  if (game.bossRoom.portalOpen) markers.push({ x: game.bossRoom.center.x, z: game.bossRoom.center.z, color: '#ffffff', r: 6 });
  for (const d of game.quest.drops) if (d.kind !== 'coin') markers.push({ x: d.pos.x, z: d.pos.z, color: d.kind === 'seal' ? '#ffd24a' : d.color, r: d.kind === 'seal' ? 5 : 3 });
  if (!game.quest.gateOpen) {
    const [gx, gz] = game.quest.gate.center;
    if (game.fog.isExploredAt(gx, gz)) markers.push({ x: gx, z: gz, color: '#d9a441', r: 5 });
  }
  minimap.draw({ x: p.x, z: p.z, facing: game.player.facing }, markers, now);
  const [bx, bz] = game.bossTarget;
  compass.update(p.x, p.z, bx, bz);
}

let last = performance.now();
const weaponGlow = new WeaponGlow(game.player);
function frame(now) {
  const realDt = (now - last) / 1000;
  const dt = Math.min(realDt, 0.1);
  last = now;
  const paused = jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden;

  if (!orientation.isPortrait()) {
    const home = village.active;
    if (!paused) {
      if (trib.active) {
        game.player.update(dt, moveInput, rig.camera, trib);
        trib.update(dt);
        game.vfx.update(dt, realDt);
      } else if (home) {
        game.player.update(dt, moveInput, rig.camera, village);
        game.player.updateMp(dt);
        if (needJob() && !panelOpen()) jobMenu.open();
        village.update(dt);
      } else game.update(dt, moveInput, rig.camera);
    }
    if (!paused) weaponGlow.update(dt);
    else if (village.active && weaponGlow.vfx) weaponGlow.vfx.update(0, dt);
    puzzle.update(dt);
    const boss = home || trib.active ? null : game.bossRoom.boss;
    sound.setMode(boss && boss.awake ? 'boss' : 'map');
    rig.shake = paused || home ? 0 : game.vfx.shakeAmount;
    hud.setRealm(game.realm, canBreak(game.realm, game.player.inventory));
    rig.zoomTo = boss && boss.awake ? renderCfg.camera.bossZoom : 1;
    rig.update(dt);
    const p = game.player.pos;
    sun.position.copy(p).add(sunOffset);
    sun.target.position.copy(p);

    hud.setHp(game.player.hp, game.player.maxHp);
    hud.setMp(game.player.mp, game.player.maxMp);
    hud.setSeals(game.quest.seals, game.quest.need);
    hud.setCoins(game.player.inventory.coins);
    bag.update();
    hud.setBoss(boss);
    hud.setAct(trib.active ? '' : home ? village.near(p)?.action : game.secrets.canUse ? 'Xoay trống' : '');
    hud.setClock(trib.active ? null : game.mapDef.bossEnrage.after - game.time, trib.active ? trib.label : null);
    hud.update(dt, rig.camera, viewW, viewH, home || trib.active ? [] : game.monsters, game.fog);
    if (!home && !trib.active) drawMaps(p, now);

    quality.bloom.render(home ? village.scene : scene, rig.camera);
    fps.update(realDt);
    if (bench && !paused) updateBench(realDt);
    else if (!paused) quality.measure(realDt);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Cho phép kiểm tra từ bảng điều khiển trình duyệt khi cần
window.__vkmt = { renderer, scene, camera: rig.camera, game, joystick, hud, quality, sound, save, menu, puzzle, bag, picker, village, npcPanel, mapMenu, pillMenu, kiepMenu, jobMenu, trib, goHome, enterMap };

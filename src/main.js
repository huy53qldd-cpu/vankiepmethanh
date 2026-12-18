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
import { loadBronzeBoss } from './render/bronzeBoss.js';
import { loadRegionalMonsterSprites } from './render/regionalMonsters.js';
import { loadBiomeLandmarkSprites, getLandmarkIdsForBiome } from './map/BiomeDecor.js';
import { loadBricks } from './map/FireDecor.js';
import { loadRoomModels } from './map/RoomModels.js';
import { CameraRig } from './render/CameraRig.js';
import { HeroFootRing } from './render/HeroFootRing.js';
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
import { makeItem } from './items/items.js';
import qualityCfg from './data/quality.json';
import elements from './data/elements.json';
import eco from './data/economy.json';
import maps from './data/maps.json';
import monstersData from './data/monsters.json';
import bossesData from './data/bosses.json';
import themes from './data/themes.json';
import pills from './data/items/pills.json';
import kiepCfg from './data/tribulation.json';
import classes from './data/classes.json';
import story from './data/story.json';
import { SUBS } from './skills/SubSkill.js';
import { loadAllMonPhu } from './render/mon_phu.js';
import { runGoldenRuleAudit } from './render/weaponAudit.js';
import { WeaponCarousel3D, loadCarouselWeapons } from './ui/WeaponCarousel3D.js';
import { Tribulation, canBreak, pillFor } from './core/Tribulation.js';
import './ui/uiImages.js';

blockBrowserZoom();
const save = new Save();
const bootParams = new URLSearchParams(location.search);
const isDevMenu = import.meta.env.DEV || bootParams.has('dev');
if (
  bootParams.has('test_5giai') ||
  bootParams.has('test_boss10') ||
  bootParams.has('test_boss20') ||
  bootParams.has('xem_coc') ||
  bootParams.has('xem_huyet') ||
  bootParams.has('xem_trong') ||
  bootParams.has('xem_doc') ||
  bootParams.has('audit_weapons') ||
  (bootParams.has('map') && import.meta.env.DEV)
) {
  save.locked = true;
}
// Các map theo thứ tự tầng. Map mở khi là map đầu hoặc map ngay trước đã qua (việc 3.1)
const MAPS = [...maps.data].sort((a, b) => a.index - b.index);
const MONSTERS_BY_ID = Object.fromEntries((monstersData.data || []).map((m) => [m.id, m]));
const BOSSES_BY_ID = Object.fromEntries((bossesData.data || []).map((b) => [b.id, b]));
const mapById = (id) => MAPS.find((m) => m.id === id);
const unlocked = (def) => !!def && (MAPS.indexOf(def) === 0 || save.data.cleared.includes(MAPS[MAPS.indexOf(def) - 1].id));

async function preloadSpritesForMap(def) {
  if (!def) return;
  const monModels = new Set();
  for (const id of def.monsters?.pool || []) {
    const mdl = MONSTERS_BY_ID[id]?.model;
    if (mdl) monModels.add(mdl);
  }
  for (const id of def.elites?.pool || []) {
    const mdl = MONSTERS_BY_ID[id]?.model;
    if (mdl) monModels.add(mdl);
  }
  const bossMdl = BOSSES_BY_ID[def.boss]?.model;
  if (bossMdl) monModels.add(bossMdl);
  const lmIds = getLandmarkIdsForBiome(def.biome);
  await Promise.all([loadRegionalMonsterSprites([...monModels]), loadBiomeLandmarkSprites(lmIds)]);
}

const reqMapParam = bootParams.get('map');
// Map sẽ vào khi bước qua cổng làng: map đang chơi dở, nếu không có thì map đầu (hoặc ?map=map_XX khi test)
const currentMapId = () => (unlocked(mapById(save.data.mapId)) ? save.data.mapId : MAPS[0].id);
const startId = bootParams.has('test_boss20')
  ? 'map_20'
  : bootParams.has('test_boss10')
    ? 'map_10'
    : mapById(reqMapParam)
      ? reqMapParam
      : currentMapId();
const willOpenStartupCarousel = !(
  bootParams.has('audit_weapons') ||
  bootParams.has('xem_coc') ||
  bootParams.has('xem_huyet') ||
  bootParams.has('xem_trong') ||
  bootParams.has('xem_doc') ||
  bootParams.has('test_5giai') ||
  bootParams.has('test_boss10') ||
  bootParams.has('test_boss20') ||
  bootParams.has('lang') ||
  bootParams.has('skip_carousel')
);
if (willOpenStartupCarousel) document.body.classList.add('carousel-3d-open');
const loading = document.getElementById('loading');
try {
  const startDef = mapById(startId);
  await Promise.all([
    loadModels(),
    loadTiger(),
    loadTreeSpirit(),
    loadRoomModels(['cong_lang']),
    loadHero(),
    loadAllMonPhu(),
    loadCarouselWeapons(),
    loadGeomancer(),
    loadBronzeBoss(),
    preloadSpritesForMap(startDef),
    loadBricks(themes[startDef.theme]),
  ]);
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
const defaultCamDist = renderCfg.camera.distance ?? 15.1;
const settings = { music: true, sfx: true, fps: true, quality: 'auto', camDist: defaultCamDist, ...save.data.settings };
rig.setDistance(settings.camDist);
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
  onStakeBroken: (def) => {
    const sm = story.maps[def.id];
    if (sm?.afterStake) hud.whisper('Tàn hồn Sư phụ (Ngọc bội)', sm.afterStake, 'jade', 6.4);
  },
  onTreasureLore: (def) => {
    save.addLore(def.id);
    const sm = story.maps[def.id];
    hud.toast('Mở hũ cổ — Nhận trang bị hiếm & Thẻ tre ký ức!');
    if (sm?.bambooText) hud.whisper(`Thẻ tre ký ức · ${sm.bambooTitle}`, sm.bambooText, 'bamboo', 7.2);
  },
});

hud.setRealm(game.realm);
game.onCameraPunch = (deg, dur) => rig.punchFov(deg, dur);
const footRing = new HeroFootRing(scene);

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
// Màu trời, sương và ánh sáng động: tự chuyển sang Tử Khí Huyết Thực âm u nghẹt thở khi tiến gần Huyệt Trấn Yểm của Boss!
const _bgBase = new THREE.Color();
const _bgDread = new THREE.Color();
const _cTmp1 = new THREE.Color();
const _cTmp2 = new THREE.Color();
let curDreadK = 0;

function applyTheme() {
  curDreadK = 0;
  scene.background = new THREE.Color(game.theme.background);
  scene.fog = new THREE.Fog(game.theme.background, ...game.theme.fog);
}

function updateDreadAtmosphere(dt) {
  const dr = game.theme.dread;
  if (!dr || village.active || trib.active || !game.bossRoom) return;
  let want = 0;
  if (!game.bossRoom.down) {
    const bp = game.bossRoom.guardPos || game.bossRoom.center;
    const dist = Math.hypot(game.player.pos.x - bp.x, game.player.pos.z - bp.z);
    if (dist < dr.radius) {
      const u = 1 - dist / dr.radius;
      want = Math.min(1, u * u * (3 - 2 * u) * 1.25);
    }
  }
  if (Math.abs(want - curDreadK) < 0.002) return;
  curDreadK += (want - curDreadK) * Math.min(1, dt * 2.2);
  const baseC = game.theme.colors;
  _bgBase.set(game.theme.background);
  _bgDread.set(dr.background);
  scene.background.lerpColors(_bgBase, _bgDread, curDreadK);
  if (scene.fog) scene.fog.color.copy(scene.background);

  lights.ambient.color.lerpColors(_cTmp1.set(baseC.sky), _cTmp2.set(dr.sky), curDreadK);
  lights.ambient.groundColor.lerpColors(_cTmp1.set(baseC.earth), _cTmp2.set(dr.earth), curDreadK);
  lights.ambient.intensity = baseC.ambient + (dr.ambient - baseC.ambient) * curDreadK;

  lights.sun.color.lerpColors(_cTmp1.set(baseC.sunColor), _cTmp2.set(dr.sunColor), curDreadK);
  lights.sun.intensity = baseC.sun + (dr.sun - baseC.sun) * curDreadK;

  lights.rim.color.lerpColors(_cTmp1.set(baseC.rimColor), _cTmp2.set(dr.rimColor), curDreadK);
  lights.rim.intensity = baseC.rim + (dr.rim - baseC.rim) * curDreadK;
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
const skillMoveFwd = new THREE.Vector3();
const skillMoveRight = new THREE.Vector3();
const skillMoveDir = new THREE.Vector3();
function getSkillMoveDir() {
  const ix = moveInput.x;
  const iy = moveInput.y;
  if (Math.hypot(ix, iy) < 0.08) return null;
  rig.camera.getWorldDirection(skillMoveFwd);
  skillMoveFwd.y = 0;
  skillMoveFwd.normalize();
  skillMoveRight.crossVectors(skillMoveFwd, THREE.Object3D.DEFAULT_UP).normalize();
  return skillMoveDir.copy(skillMoveRight).multiplyScalar(ix).addScaledVector(skillMoveFwd, iy).normalize();
}
hud.onPill = () => game.usePill();
hud.onSkill = () => game.useSub(getSkillMoveDir());
hud.onMpot = () => game.useMpot();
hud.onDash = () => {
  if (panelOpen()) return;
  game.player.triggerDash(moveInput, rig.camera, village.active ? null : game);
};
hud.onAct = () => {
  if (panelOpen()) return;
  if (!village.active) {
    if (game.secrets.canUse) puzzle.open(game.secrets);
    return;
  }
  const spot = village.near(game.player.pos);
  if (!spot) return;
  // Tương tác Xoa đầu Quýt / Cụp đáng yêu ngay giữa sân đình
  if (spot.isDog) {
    sound.play('nhat_do');
    const msg = village.petDog(spot.id, game.player.name);
    if (msg) hud.toast(msg);
    return;
  }
  sound.play('nut');
  // Cổng làng: vào tầng đang đi dở (hoặc tầng mới mở). Thầy địa lý: chọn tầng bất kỳ đã mở. Cô lái đò Lam: mở Sổ Long Mạch
  if (spot.id === 'gate') enterMap(currentMapId());
  else if (spot.id === 'ong_lang') {
    langNote.textContent = spot.hello;
    pillMenu.open();
  } else if (spot.id === 'thay_dia_ly') {
    mapSelectAll = false;
    const mapsNote = document.getElementById('maps-note');
    if (mapsNote) mapsNote.textContent = spot.hello;
    mapMenu.open();
  } else if (spot.id === 'lam') {
    if (spot.hello) hud.toast(spot.hello);
    soLongMach.open();
  } else npcPanel.open(spot);
};

// Làng (GDD 8) là cảnh riêng; đèn và nhân vật chuyển qua lại giữa hai cảnh
const village = new Village();
const movable = [game.player.obj, game.afterimages.group, game.critFlashes.mesh, game.elementalWake.group, footRing.mesh, sun.target, ...Object.values(lights)];
function moveTo(home) {
  village.active = home;
  rig.setVillageMode?.(home);
  (home ? village.scene : scene).add(...movable);
  applyLights(lights, home ? look.lang : game.theme.colors);
  document.body.classList.toggle('lang', home);
  save.setPlace(home ? 'lang' : 'map');
  quality.restartMeasure();
}
function formatNpcPersonalGreeting(spotId, baseLine) {
  const heroName = (game.player.name || '').trim();
  if (!heroName || !baseLine) return baseLine;
  const prefixes = {
    thu_tu: `${heroName} cháu ta đấy ư! `,
    tho_ren: `${heroName} vào xem mẻ thép mới nào! `,
    ong_lang: `${heroName} lại hiên thuốc lão bắt mạch cho! `,
    ba_hang: `Này ${heroName}, phiên chợ hôm nay nhiều món quý lắm! `,
    thay_dia_ly: `${heroName} thiếu hiệp, long mạch đang chờ người khai mở! `,
    lam: `${heroName} thiếu hiệp muốn xuống bến đò xuôi dòng ư? `,
  };
  return (prefixes[spotId] || `${heroName} thiếu hiệp! `) + baseLine;
}

function syncVillageStory() {
  const after10 = save.data.cleared.includes('map_10') || bootParams.has('well_restored');
  village.setWellRestored(after10);
  const npcLines = story.village?.npcs || {};
  for (const s of village.spots) {
    const entry = npcLines[s.id];
    if (entry) {
      const base = after10 ? entry.after10 : entry.before10;
      s.hello = formatNpcPersonalGreeting(s.id, base);
    }
  }
  if (after10 && !save.data.story?.wellRestored) {
    save.setStoryFlag('wellRestored', true);
    hud.whisper(story.village.afterMap10.speaker, story.village.afterMap10.text, 'jade', 6.5);
  } else if (!after10 && !save.data.story?.metVillage && save.data.char?.element) {
    save.setStoryFlag('metVillage', true);
    hud.whisper(story.village.firstArrival.speaker, story.village.firstArrival.text, 'jade', 6.8);
  }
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
  if (typeof village.spawnYaw === 'number') {
    game.player.targetYaw = village.spawnYaw;
    game.player.obj.rotation.y = village.spawnYaw;
  }
  rig.snap();
  hud.toast(village.name);
  syncVillageStory();
}
// Vào mê cung: đi lại từ đầu, giữ tiến độ như khi chết (GDD 2.3).
// Map khác map đang dựng (hoặc map vừa qua) thì bỏ map cũ, dựng map mới (việc 3.1).
let switching = false;
let mapSelectAll = false;
async function enterMap(id, bypassUnlock = false) {
  const def = mapById(id);
  if (switching || !def || (!bypassUnlock && !unlocked(def))) return;
  if (id !== game.mapDef.id || game.finished) {
    switching = true;
    try {
      await preloadSpritesForMap(def);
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
  const sm = story.maps[game.mapDef.id];
  if (sm?.enter) hud.whisper('Tàn hồn Sư phụ (Ngọc bội)', sm.enter, 'jade', 6.0);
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
  const sm = story.maps[game.mapDef.id];
  const stakeDone = sm?.stakeName ? `Đã nhổ ${sm.stakeName}. ` : '';
  const opened =
    game.mapDef.id === 'map_10' && next
      ? `Rồng Tản Viên hé mở một mắt, giếng Làng Thát Đoài đầy nước mát trở lại! Đã mở Hồi 2 (Sông Nước) — Tầng ${next.index}: ${next.name}.`
      : next
        ? `Long mạch dẫn sang tầng ${next.index}: ${next.name}.`
        : 'Đã phá vỡ Huyệt Cuống Tim Cửa Biển Ngư Tinh — Khép lại Hồi 2 Sông Nước, mở đường tiến vào Kinh Kỳ Hồi 3!';
  showPanel('Long mạch khai thông!', `${stakeDone}Lượt này ${m} phút ${s} giây. ${opened}`, 'Về làng', () => goHome());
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
      label: () => 'Đài Thần Binh 3D (Chọn Vũ Khí & Xuất Chiến)',
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể mở Đài Thần Binh!');
          return false;
        }
        carousel.open({ startStep: 'weapon' });
        return true;
      },
    },
    {
      label: () => `Mật Thất Tổ Sư (Đạo Hiệu: ${game.player.name || 'Chưa đặt'} · Bản Mệnh)`,
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể vào Mật Thất!');
          return false;
        }
        carousel.open({ startStep: 'name' });
        return true;
      },
    },
    {
      label: () => `Chọn Huyệt Mê Thành (Đang ở Tầng ${game.mapDef.index}/${MAPS.length})`,
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể chuyển tầng!');
          return false;
        }
        mapSelectAll = true;
        const mapsNote = document.getElementById('maps-note');
        if (mapsNote) mapsNote.textContent = 'Chọn Huyệt Mê Thành trong Hồi 1 (Khởi Nguyên · Tầng 1–10) hoặc Hồi 2 (Sông Nước · Tầng 11–20):';
        mapMenu.open();
        return true;
      },
    },
    {
      label: () => `Sổ Long Mạch (${save.data.cleared.length}/${MAPS.length} cọc · ${save.data.lore.length}/${MAPS.length} thẻ tre)`,
      act: () => {
        soLongMach.open();
        return true;
      },
    },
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
      // Đổi qua lại vũ khí trong Menu Tạm dừng (chỉ khóa khi đang đối đầu Boss đã thức tỉnh)
      label: () => `Vũ khí: ${game.weaponName}`,
      show: () => game.weapons.length > 1,
      act: () => {
        if (game.bossRoom?.boss?.awake) hud.toast('Đang huyết chiến với Boss, không thể đổi vũ khí!');
        else game.setWeapon(game.weapons[(game.weapons.indexOf(game.weapon) + 1) % game.weapons.length]);
      },
    },
    {
      // Vũ khí phụ của nghề (việc 3.11)
      label: () => `Vũ khí phụ: ${SUBS[game.sub]?.name || ''}`,
      show: () => game.subs.length > 1,
      act: () => {
        if (game.bossRoom?.boss?.awake) hud.toast('Đang huyết chiến với Boss, không thể đổi pháp bảo!');
        else game.setSub(game.subs[(game.subs.indexOf(game.sub) + 1) % game.subs.length]);
      },
    },
    {
      label: () => `Giới tính: ${game.player.gender === 'nu' ? 'Nữ' : 'Nam'}`,
      act: () => {
        if (game.bossRoom?.boss?.awake) hud.toast('Đang huyết chiến với Boss, không thể đổi!');
        else game.setGender(game.player.gender === 'nu' ? 'nam' : 'nu');
      },
    },
    {
      type: 'slider',
      min: renderCfg.camera.distanceMin ?? 11.0,
      max: renderCfg.camera.distanceMax ?? 19.0,
      step: 0.1,
      defaultVal: defaultCamDist,
      get: () => settings.camDist,
      set: (v) => {
        keep({ camDist: v });
        rig.setDistance(v);
      },
      label: (v) => `Góc nhìn sau lưng: ${Number(v).toFixed(1)}m`,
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
      // Chỉ có ở chế độ thử nghiệm dev (?dev=1)
      label: () => `Đổi hành để thử: ${elements.palettes[game.player.element].name}`,
      show: () => isDevMenu,
      act: () => {
        picker.open(game.player.element, game.player.gender);
        return true;
      },
    },
    {
      // Chỉ có ở chế độ thử nghiệm dev (?dev=1)
      label: () => `Đổi nghề để thử: ${game.player.job?.name || 'Chưa có'}`,
      show: () => isDevMenu,
      act: () => {
        const ids = [null, ...classes.data.map((c) => c.id)];
        game.setJob(ids[(ids.indexOf(game.player.job?.id || null) + 1) % ids.length]);
      },
    },
    {
      label: () => 'Đo FPS (15 quái)',
      show: () => isDevMenu && !village.active,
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
    if (village.active) syncVillageStory();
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
  () => Math.max(1, ...MAPS.filter(unlocked).map((m) => m.index)),
);
// Chọn map ở cổng làng: chỉ hiện map đã mở (việc 3.1)
// Ông lang (việc 3.7): mua Mật ong rừng, luyện Đột phá đan. Số ở src/data/items/pills.json
const langNote = document.querySelector('#ong-lang .panel-note');
const inv = () => game.player.inventory;
const HONEY = pills.mat_ong_rung;
const DAN = pills.dot_pha_dan_dan_linh;
const DAN_TU_KHI = pills.dot_pha_dan_tu_khi;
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
        langNote.textContent = ok ? 'Đan đã thành. Tu tới Dẫn Linh tầng 10 rồi vượt thiên kiếp lên Tụ Khí.' : 'Chưa đủ nguyên liệu. Nấm lim xanh rơi từ tinh anh và boss vùng Khởi Nguyên (Tầng 1–10).';
        if (ok) {
          sound.play('ren');
          const spot = village.near(game.player.pos);
          weaponGlow.vfx?.play('len_tang', { origin: spot ? new THREE.Vector3(spot.x, 0, spot.z) : game.player.pos, element: 'hoa', radius: 1.1, unscaled: true });
        }
        return false;
      },
    },
    {
      label: () => `Luyện ${DAN_TU_KHI.name}: ${recipeText(DAN_TU_KHI.recipe)} · có ${inv().count('dot_pha_dan_tu_khi')}`,
      show: () => !!DAN_TU_KHI && (game.realm.realm >= 1 || inv().count('ngoc_phu_sa') > 0),
      act: () => {
        const ok = inv().brew(DAN_TU_KHI.recipe, 'dot_pha_dan_tu_khi');
        langNote.textContent = ok ? 'Đan đã thành. Tu tới Tụ Khí tầng 10 rồi vượt thiên kiếp lên Ngưng Thần.' : 'Chưa đủ nguyên liệu. Ngọc phù sa sông Hồng rơi từ tinh anh và boss Hồi 2 Sông Nước (Tầng 11–20).';
        if (ok) {
          sound.play('ren');
          const spot = village.near(game.player.pos);
          weaponGlow.vfx?.play('len_tang', { origin: spot ? new THREE.Vector3(spot.x, 0, spot.z) : game.player.pos, element: 'thuy', radius: 1.1, unscaled: true });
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
  if (ok && story.tribulation?.win) hud.whisper(story.tribulation.win.speaker, story.tribulation.win.text, 'jade', 6.5);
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
  if (story.tribulation?.start) hud.whisper(story.tribulation.start.speaker, story.tribulation.start.text, 'jade', 6.4);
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
      hud.toast(`Đã chọn nghề ${c.name}!`);
      const jl = story.tribulation?.jobs?.[c.id];
      if (jl) hud.whisper(jl.speaker, jl.text, 'jade', 6.5);
      return true;
    },
  })),
  () => sound.play('nut'),
);
const needJob = () => game.realm.realm >= 1 && !game.player.job;

// Sổ Long Mạch (CotTruyen_50Map mục 3.6): xem tiến độ nhổ cọc và đọc lại các thẻ tre ký ức nhặt trong hũ kho báu ẩn
const slmEl = document.getElementById('so-long-mach');
const soLongMach = {
  get isOpen() {
    return !slmEl.hidden;
  },
  open() {
    const clearedN = MAPS.filter((m) => save.data.cleared.includes(m.id)).length;
    const loreN = MAPS.filter((m) => save.data.lore.includes(m.id)).length;
    const dragonState = save.data.cleared.includes('map_20')
      ? 'Đã phá Huyệt Cuống Tim Cửa Biển Ngư Tinh · Khai mở đường về Kinh Kỳ'
      : save.data.cleared.includes('map_10')
        ? 'Rồng Tản Viên đã mở một mắt · Giếng Làng đầy nước · Đang xuôi mạch Sông Hồng'
        : 'Đầu rồng Tản Viên còn bị ghim · Giếng Làng Thát Đoài đang cạn khô';
    slmEl.querySelector('.slm-sub').textContent = `Đã nhổ ${clearedN}/${MAPS.length} cọc · Thu thập ${loreN}/${MAPS.length} thẻ tre ký ức · ${dragonState}`;
    const listEl = slmEl.querySelector('.slm-list');
    listEl.innerHTML = MAPS.map((def) => {
      const sm = story.maps[def.id] || {};
      const isCleared = save.data.cleared.includes(def.id);
      const hasLore = save.data.lore.includes(def.id);
      const elemName = elements.palettes[def.element]?.name || def.element;
      const actHeader =
        def.index === 1
          ? '<div class="slm-act-head" style="margin:2px 0 8px;padding:6px 10px;border-left:3px solid #e6b44c;background:rgba(230,180,76,0.12);color:#ffe29c;font-weight:700;font-size:13px;">HỒI 1 · KHỞI NGUYÊN (Tầng 1–10 · Cảnh giới Dẫn Linh · Tân Thủ)</div>'
          : def.index === 11
            ? '<div class="slm-act-head" style="margin:14px 0 8px;padding:6px 10px;border-left:3px solid #4ce8ff;background:rgba(76,232,255,0.12);color:#b8f6ff;font-weight:700;font-size:13px;">HỒI 2 · SÔNG NƯỚC — MẠCH MÁU SÔNG HỒNG (Tầng 11–20 · Cảnh giới Tụ Khí · Hoàng Giai)</div>'
            : '';
      return `${actHeader}<div class="slm-item${isCleared ? ' cleared' : ''}">
        <div class="slm-row">
          <span>${sm.stakeName || `Tầng ${def.index}: ${def.name}`} · hành ${elemName}</span>
          <span class="slm-badge">${isCleared ? 'Đã nhổ cọc' : unlocked(def) ? 'Đang trấn yểm' : 'Chưa mở'}</span>
        </div>
        <div class="slm-lore${hasLore ? '' : ' locked'}">${
          hasLore
            ? `<b>${sm.bambooTitle}:</b> ${sm.bambooText}`
            : 'Chưa nhặt thẻ tre ký ức (mở hũ kho báu ẩn trong tầng này để thu thập).'
        }</div>
      </div>`;
    }).join('');
    slmEl.hidden = false;
  },
  close() {
    slmEl.hidden = true;
  },
};
slmEl.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  if (e.target.closest('[data-do="close"]')) {
    sound.play('nut');
    soLongMach.close();
  }
});

const mapMenu = new Menu(
  document.getElementById('maps'),
  null,
  [
    {
      label: () => `Xem Sổ Long Mạch (${save.data.cleared.length}/${MAPS.length} cọc · ${save.data.lore.length}/${MAPS.length} thẻ tre)`,
      act: () => {
        soLongMach.open();
        return true;
      },
    },
    ...MAPS.map((def) => ({
      label: () => `[${def.index <= 10 ? 'Hồi 1' : 'Hồi 2'}] Tầng ${def.index}: ${def.name}${save.data.cleared.includes(def.id) ? ' · đã nhổ cọc' : ''}`,
      show: () => mapSelectAll || unlocked(def),
      act: () => {
        enterMap(def.id, mapSelectAll);
        return true;
      },
    })),
    { label: () => 'Để sau', act: () => true },
  ],
  () => sound.play('nut'),
);
const carousel = new WeaponCarousel3D({
  rootEl: document.getElementById('carousel-3d'),
  scene,
  game,
  rig,
  footRing,
  sound,
  onBeforeOpen: () => {
    if (village.active) {
      game.startRun();
      moveTo(false);
      applyTheme();
    }
  },
  onLaunched: (wCfg, el, _gender, heroName) => {
    const elName = elements.palettes[el]?.name || el;
    const who = heroName ? `${heroName} · ` : '';
    hud.setHeroIdentity?.(game.player.name, game.player.element, game.player.job?.name || 'Tán Tu');
    hud.toast(`${who}Xuất chiến · ${wCfg.title} (Hành ${elName}) — Tầng ${game.mapDef.index}: ${game.mapDef.name}`);
    const sm = story.maps[game.mapDef.id];
    if (sm?.enter) hud.whisper('Tàn hồn Sư phụ (Ngọc bội)', sm.enter, 'jade', 6.0);
  },
});

function panelOpen() {
  return carousel.isOpen || soLongMach.isOpen || jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden || !!bench;
}
window.addEventListener('keydown', (e) => {
  if (carousel.isOpen) return;
  if (e.code === 'KeyB') {
    if (bag.isOpen) bag.close();
    else if (!panelOpen()) bag.open();
  }
  if (e.code !== 'Escape') return;
  if (soLongMach.isOpen) soLongMach.close();
  else if (mapMenu.isOpen) mapMenu.close();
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
const urlParams = new URLSearchParams(location.search);
const skipStartupCarousel =
  urlParams.has('audit_weapons') ||
  urlParams.has('xem_coc') ||
  urlParams.has('xem_huyet') ||
  urlParams.has('xem_trong') ||
  urlParams.has('xem_doc') ||
  urlParams.has('test_5giai') ||
  urlParams.has('test_boss10') ||
  urlParams.has('test_boss20') ||
  urlParams.has('lang') ||
  urlParams.has('skip_carousel');
if (!skipStartupCarousel) {
  moveTo(false);
  applyTheme();
  const savedName = (save.data.char?.name || '').trim();
  const reqStep = urlParams.get('step');
  carousel.open({
    startStep: reqStep || (savedName ? 'weapon' : 'name'),
    name: savedName,
    gender: save.data.char?.gender || game.player.gender,
    element: save.data.char?.element || game.player.element || 'kim',
    weaponId: save.data.char?.weapon || game.weapon || 'ds_kd',
  });
} else {
  if (mapById(reqMapParam) || urlParams.has('xem_huyet') || urlParams.has('xem_trong') || urlParams.has('xem_doc')) {
    if (!save.data.char?.element) game.setElement('hoa');
    const reqW = urlParams.get('weapon');
    if (reqW) {
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_dg', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW];
      if (jId) game.applyArsenalLoadout({ gender: save.data.char?.gender || 'nam', element: 'hoa', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      else game.setWeapon(reqW);
    }
    moveTo(false);
    applyTheme();
    const gyAt = (px, pz) => (game.map?.heightAt ? game.map.heightAt(px, pz) : 0);
    if (urlParams.has('xem_huyet') && game.maze?.bossGate) {
      const [gx, gz] = game.maze.bossGate.center;
      const px = gx;
      const pz = gz + 6.8;
      game.quest.seals = game.quest.need;
      game.player.pos.set(px, gyAt(px, pz), pz);
      game.player.obj.rotation.y = Math.PI;
      game.player.hp = game.player.maxHp = 9999;
      for (let dz = -34; dz <= 32; dz += 3) {
        for (let dx = -34; dx <= 34; dx += 3) game.fog.reveal(gx + dx, gz + dz);
      }
    } else if (urlParams.has('xem_doc')) {
      const spot = game.maze?.fortressGate
        ? { x: game.maze.fortressGate.cx + (game.maze.fortressGate.dirX || 0) * -4.2, z: game.maze.fortressGate.cz + (game.maze.fortressGate.dirZ || 1) * -4.2 }
        : game.maze?.bridgeZone
          ? { x: game.maze.bridgeZone.cx, z: game.maze.bridgeZone.cz }
          : game.maze?.landmarkDrum || { x: game.player.pos.x, z: game.player.pos.z };
      game.map.resolveCircle(spot, game.player.radius);
      game.player.pos.set(spot.x, gyAt(spot.x, spot.z), spot.z);
      game.player.obj.rotation.y = -Math.PI * 0.75;
      game.player.hp = game.player.maxHp = 99999;
      for (let dz = -24; dz <= 24; dz += 3) {
        for (let dx = -24; dx <= 24; dx += 3) game.fog.reveal(spot.x + dx, spot.z + dz);
      }
    } else if (urlParams.has('xem_trong') && game.maze?.landmarkDrum) {
      const { x, z } = game.maze.landmarkDrum;
      const px = x + 4.8;
      const pz = z + 4.8;
      game.player.pos.set(px, gyAt(px, pz), pz);
      game.player.obj.rotation.y = -Math.PI * 0.75;
      game.player.hp = game.player.maxHp = 9999;
      for (let dz = -18; dz <= 18; dz += 3) {
        for (let dx = -18; dx <= 18; dx += 3) game.fog.reveal(x + dx, z + dz);
      }
    }
    rig.snap();
  } else if (urlParams.has('lang') || save.data.place !== 'map') {
    if (urlParams.has('lang') && !save.data.char?.element) game.setElement('hoa');
    goHome();
  } else applyLights(lights, game.theme.colors);
  if (!save.data.char?.element && !urlParams.has('lang') && !urlParams.has('audit_weapons') && !mapById(reqMapParam) && !urlParams.has('xem_huyet') && !urlParams.has('xem_trong') && !urlParams.has('xem_doc')) picker.open(undefined, game.player.gender);
}
loading.remove();

// Đường tắt xem nhanh Cọc Trấn Yểm ở chế độ dev (tự loại bỏ hoàn toàn khi build bản thật)
if (import.meta.env.DEV) {
  if (urlParams.has('test_5giai')) {
    picker.el.hidden = true;
    game.applyArsenalLoadout({ gender: 'nam', element: 'hoa', jobId: 'dau_si', weaponId: 'ds_gi', subId: 'ds_dg' });
    moveTo(false);
    applyTheme();
    rig.snap();
    const demoSpecs = [
      { level: 8, baseId: 'mu_chien_giap', rarity: 'tan_thu', quality: 'thuong', mapElement: 'kim' },
      { level: 16, baseId: 'ao_dao_bao', rarity: 'hoang', quality: 'trung', mapElement: 'moc' },
      { level: 26, baseId: 'thuong_dong', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
      { level: 36, baseId: 'phu_qua_bau', rarity: 'dia', quality: 'thuong', mapElement: 'tho' },
      { level: 48, baseId: 'ao_chien_giap', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
      { level: 50, baseId: 'kiem_dong', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
    ];
    for (const sp of demoSpecs) {
      const it = makeItem(sp);
      if (sp.rarity === 'thien') it.upgrade = 15;
      game.player.inventory.add(it);
    }
    bag.open();
  }
  if (urlParams.has('test_boss10')) {
    (async () => {
      picker.el.hidden = true;
      const reqW = urlParams.get('weapon') || 'ps_ql';
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_dg', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW] || 'phap_su';
      for (const m of MAPS) save.clearMap(m.id);
      moveTo(false);
      applyTheme();
      game.applyArsenalLoadout({ gender: 'nam', element: 'hoa', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      // Trang bị trọn bộ Thiên Giai +15 (Lưu Ly Thất Sắc 7 màu) để kiểm thử Hào quang 5 Giai + Thực chiến Đại Boss Tản Viên
      const wBaseMap = { ps_ql: 'quat_long', ds_rx: 'riu_xeo', ds_gi: 'thuong_dong', ds_kd: 'kiem_dong', xt_cu: 'cung_sung', xt_no: 'no_lien', xt_pc: 'phi_cham', ps_gt: 'gay_than', ps_cc: 'chuoi_cuom', tt_dk: 'doan_kiem', tt_cg: 'cung_go', tt_nt: 'ngoc_thach' };
      const thienSpecs = [
        { level: 50, baseId: wBaseMap[reqW] || 'quat_long', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: jId === 'phap_su' ? 'phu_qua_bau' : 'phu_dao_gam', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: 'mu_dao_bao', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: 'ao_dao_bao', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: 'quan_dao_bao', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: 'tay_dao_bao', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
        { level: 50, baseId: 'giay_dao_bao', rarity: 'thien', quality: 'thuong', mapElement: 'hoa' },
      ];
      for (const sp of thienSpecs) {
        const it = makeItem(sp);
        it.upgrade = 15;
        game.player.inventory.add(it);
        game.player.inventory.equip(it.uid);
      }
      const r = game.bossRoom;
      if (r) {
        game.quest.seals = game.quest.need;
        const side = new THREE.Vector3(-r.faceDir.z, 0, r.faceDir.x);
        game.player.pos.copy(r.center).addScaledVector(r.faceDir, 4.2).addScaledVector(side, 1.4);
        if (game.map?.heightAt) game.player.pos.y = game.map.heightAt(game.player.pos.x, game.player.pos.z);
        game.player.obj.rotation.y = Math.atan2(r.center.x - game.player.pos.x, r.center.z - game.player.pos.z);
        game.player.hp = game.player.maxHp = 999999;
        for (let dx = -22; dx <= 22; dx += 3) {
          for (let dz = -22; dz <= 22; dz += 3) game.fog.reveal(r.center.x + dx, r.center.z + dz);
        }
        // Đặt 1 Cột sáng Thiên Giai 7 màu tách thoáng sang bên trái nhân vật (cách xa chân Boss) để Graphic Tester soi trực tiếp
        const dropSamplePos = game.player.pos.clone().addScaledVector(side, -4.4).addScaledVector(r.faceDir, 1.4);
        if (game.map?.heightAt) dropSamplePos.y = game.map.heightAt(dropSamplePos.x, dropSamplePos.z);
        game.vfx.play('cot_sang_do_quy', {
          origin: dropSamplePos,
          kind: 'thien',
          prismatic: true,
          giaiRank: 4,
          loop: true,
          essential: true,
        });
        if (r.boss) {
          if (urlParams.get('phase') === '2') {
            game.bossRoom?.onBossAwaken?.(r.boss);
            r.boss.shown = true;
            r.boss.state = 'chase';
            r.boss.stateT = 0;
            r.boss.playerOutside = false;
            r.boss.immune = false;
            r.boss.takeHit(r.boss.maxHp * 0.5);
          } else {
            r.boss.wake();
          }
        }
        rig.snap();
      }
    })();
  }
  if (urlParams.has('test_boss20')) {
    (async () => {
      picker.el.hidden = true;
      const reqW = urlParams.get('weapon') || 'ds_gi';
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_dg', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW] || 'dau_si';
      for (const m of MAPS) save.clearMap(m.id);
      moveTo(false);
      applyTheme();
      game.applyArsenalLoadout({ gender: 'nam', element: 'kim', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      // Trang bị trọn bộ Hoàng Giai Thượng Phẩm cấp 20 (+6) chuẩn Hồi 2 Tụ Khí để đấu Đại Boss Cự Quái Ngư Tinh Map 20!
      const wBaseMap = { ps_ql: 'quat_long', ds_rx: 'riu_xeo', ds_gi: 'thuong_dong', ds_kd: 'kiem_dong', xt_cu: 'cung_sung', xt_no: 'no_lien', xt_pc: 'phi_cham', ps_gt: 'gay_than', ps_cc: 'chuoi_cuom', tt_dk: 'doan_kiem', tt_cg: 'cung_go', tt_nt: 'ngoc_thach' };
      const hoangSpecs = [
        { level: 20, baseId: wBaseMap[reqW] || 'thuong_dong', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: jId === 'phap_su' ? 'phu_qua_bau' : 'phu_dao_gam', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: 'mu_chien_giap', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: 'ao_chien_giap', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: 'quan_chien_giap', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: 'tay_chien_giap', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
        { level: 20, baseId: 'giay_chien_giap', rarity: 'hoang', quality: 'thuong', mapElement: 'kim' },
      ];
      for (const sp of hoangSpecs) {
        const it = makeItem(sp);
        it.upgrade = 6;
        game.player.inventory.add(it);
        game.player.inventory.equip(it.uid);
      }
      const r = game.bossRoom;
      if (r) {
        game.quest.seals = game.quest.need;
        const side = new THREE.Vector3(-r.faceDir.z, 0, r.faceDir.x);
        game.player.pos.copy(r.center).addScaledVector(r.faceDir, 4.4).addScaledVector(side, 1.4);
        if (game.map?.heightAt) game.player.pos.y = game.map.heightAt(game.player.pos.x, game.player.pos.z);
        game.player.obj.rotation.y = Math.atan2(r.center.x - game.player.pos.x, r.center.z - game.player.pos.z);
        game.player.hp = game.player.maxHp = 999999;
        for (let dx = -24; dx <= 24; dx += 3) {
          for (let dz = -24; dz <= 24; dz += 3) game.fog.reveal(r.center.x + dx, r.center.z + dz);
        }
        const dropSamplePos = game.player.pos.clone().addScaledVector(side, -4.2).addScaledVector(r.faceDir, 1.2);
        if (game.map?.heightAt) dropSamplePos.y = game.map.heightAt(dropSamplePos.x, dropSamplePos.z);
        game.vfx.play('cot_sang_do_quy', {
          origin: dropSamplePos,
          kind: '#f5b841',
          giaiRank: 1,
          loop: true,
          essential: true,
        });
        if (r.boss) r.boss.wake();
        rig.snap();
      }
    })();
  }
  const xemCoc = new URLSearchParams(location.search).get('xem_coc');
  if (xemCoc) {
    (async () => {
      picker.el.hidden = true;
      if (!save.data.char?.element) game.setElement('kim');
      for (const m of MAPS) save.clearMap(m.id);
      const targetMap =
        xemCoc === 'pha_coc' || xemCoc === 'boss_giai_doan_2'
          ? 'map_08'
          : xemCoc === 'map_02_kho_bao' || xemCoc === 'so_long_mach'
            ? 'map_02'
            : MAPS.some((m) => m.id === xemCoc)
              ? xemCoc
              : 'map_01';
      await enterMap(targetMap);
      const r = game.bossRoom;
      if (xemCoc === 'map_02_kho_bao' || xemCoc === 'so_long_mach') {
        save.addLore('map_01');
        save.addLore('map_08');
        game.secrets.jar.root.visible = true;
        game.player.pos.copy(game.secrets.jarPos);
        game.secrets.update(0.05);
        game.secrets.update(0.35);
      }
      // Đặt nhân vật đứng lệch nhẹ sang bên để thấy trọn Boss Trống Đồng 3D và Cây Cọc Trấn Yểm phía sau
      const side = new THREE.Vector3(-r.faceDir.z, 0, r.faceDir.x);
      game.player.pos.copy(r.center).addScaledVector(r.faceDir, 4.4).addScaledVector(side, 2.2);
      if (game.map?.heightAt) game.player.pos.y = game.map.heightAt(game.player.pos.x, game.player.pos.z);
      game.player.obj.rotation.y = Math.atan2(r.center.x - game.player.pos.x, r.center.z - game.player.pos.z);
      game.player.hp = 99999;
      game.player.maxHp = 99999;
      for (let dx = -12; dx <= 12; dx += 3) {
        for (let dz = -12; dz <= 12; dz += 3) game.fog.reveal(r.center.x + dx, r.center.z + dz);
      }
      rig.snap();
      if (xemCoc === 'so_long_mach') {
        soLongMach.open();
      } else if (xemCoc === 'boss_giai_doan_2' && r.boss) {
        r.boss.wake();
        r.boss.stateT = 3;
        r.boss.update(0.05);
        r.boss.takeHit(r.boss.maxHp * 0.52);
      } else if (xemCoc === 'boss_can_tay' && r.boss) {
        // Xoay chính diện ngực trống đồng & tay phải của Boss về phía camera (+X, +Z) và zoom sát vào nắm tay cầm Đại Kiếm Đồng
        r.boss.state = 'chase';
        r.boss.immune = false;
        r.boss.model.setPhaseLook?.('kim', 'kim', 1);
        r.boss.model.eyes.visible = true;
        r.boss.moveSpeed = 0;
        r.boss.cooldowns.fill(999);
        const camYaw = Math.PI * 0.18;
        game.player.pos.set(r.boss.pos.x + Math.sin(camYaw) * 3.6, 0, r.boss.pos.z + Math.cos(camYaw) * 3.6);
        r.boss.obj.rotation.y = camYaw;
        r.boss.pose(0.15, 0, 1);
        r.boss.obj.updateMatrixWorld(true);
        const handTarget = new THREE.Object3D();
        r.boss.model.gripAnchor.getWorldPosition(handTarget.position);
        handTarget.position.y -= 0.15;
        scene.add(handTarget);
        renderCfg.camera.bossZoom = 0.24;
        rig.follow(handTarget);
        rig.zoomTo = 0.24;
        for (let k = 0; k < 40; k++) rig.update(0.1);
        document.getElementById('hud').hidden = true;
        document.getElementById('controls').hidden = true;
      } else if (xemCoc === 'pha_coc' && r.boss) {
        setTimeout(() => {
          if (r.boss && !r.boss.dead) r.boss.die();
        }, 900);
      }
    })();
  }
}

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
const weaponGlow = new WeaponGlow(game.player, game.vfx);
function frame(now) {
  const realDt = (now - last) / 1000;
  const dt = Math.min(realDt, 0.1);
  last = now;
  const paused = carousel.isOpen || soLongMach.isOpen || jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden;

  if (!orientation.isPortrait()) {
    const home = village.active;
    if (carousel.isOpen) {
      carousel.update(dt);
      game.vfx.update(dt, realDt);
      game.critFlashes.update(realDt, rig.camera);
      game.elementalWake.update(realDt, rig.camera, game.vfx.quality, game.player.model, game.player.pos);
    } else if (!paused) {
      if (trib.active) {
        game.player.update(dt, moveInput, rig.camera, trib);
        game.subVisual.update(dt);
        game.afterimages.update(realDt);
        game.elementalWake.update(realDt, rig.camera, game.vfx.quality, game.player.model);
        hud.setDash(game.player.dashCharges, game.player.dashCfg.maxCharges, game.player.dashCdT, game.player.dashCfg.cooldown);
        trib.update(dt);
        game.vfx.update(dt, realDt);
      } else if (home) {
        game.player.update(dt, moveInput, rig.camera, village);
        game.subVisual.update(dt);
        game.afterimages.update(realDt);
        game.elementalWake.update(realDt, rig.camera, game.vfx.quality, game.player.model);
        hud.setDash(game.player.dashCharges, game.player.dashCfg.maxCharges, game.player.dashCdT, game.player.dashCfg.cooldown);
        game.player.updateMp(dt);
        if (needJob() && !panelOpen()) jobMenu.open();
        village.update(dt, game.player.pos);
      } else game.update(dt, moveInput, rig.camera);
    }
    footRing.update(dt, game.player);
    if (!paused) weaponGlow.update(dt);
    else if (village.active && weaponGlow.vfx) weaponGlow.vfx.update(0, dt);
    puzzle.update(dt);
    const boss = home || trib.active ? null : game.bossRoom.boss;
    sound.setMode(boss && boss.awake ? 'boss' : 'map');
    rig.shake = paused || home ? 0 : game.vfx.shakeAmount;
    hud.setRealm(game.realm, canBreak(game.realm, game.player.inventory));
    const nearSealedBoss =
      boss && !boss.dead && !game.bossRoom.down && Math.hypot(game.player.pos.x - boss.pos.x, game.player.pos.z - boss.pos.z) < 25;
    rig.zoomTo = boss && (boss.awake || nearSealedBoss) ? renderCfg.camera.bossZoom : 1;
    rig.update(dt, paused ? null : game.player.velocity, nearSealedBoss || (boss && boss.awake) ? boss.pos : null);
    updateDreadAtmosphere(dt);
    if (carousel.controlsCamera) carousel.applyCamera(rig.camera);
    const p = game.player.pos;
    sun.position.copy(p).add(sunOffset);
    sun.target.position.copy(p);

    hud.setHp(game.player.hp, game.player.maxHp);
    hud.setHeroIdentity?.(game.player.name, game.player.element, game.player.job?.name || 'Tán Tu');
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
// Đường tắt kiểm định tự động Quy tắc vàng toàn bộ 12 Vũ khí 3D × Nam & Nữ qua ?audit_weapons=1
{
  const auditParam = new URLSearchParams(location.search).get('audit_weapons');
  if (auditParam) {
    picker.el.hidden = true;
    const rows = runGoldenRuleAudit(game.player.model);
    const box = document.createElement('pre');
    box.id = 'weapon-audit-report';
    box.style.cssText = 'position:fixed;left:12px;top:64px;z-index:80;max-height:78vh;overflow:auto;padding:10px 14px;background:rgba(8,6,4,0.92);border:1.5px solid #e6b44c;color:#ffeab8;font:600 12px/1.45 ui-monospace,Consolas,monospace;pointer-events:auto;';
    box.textContent =
      '=== BÁO CÁO ĐO QUY TẮC VÀNG 12 VŨ KHÍ 3D (NAM & NỮ) ===\n' +
      rows.map((r) => `${r.gender.padEnd(3)} | ${r.id.padEnd(5)} | TayPhải:${String(r.gripRCm).padStart(4)}cm | TayTrái:${String(r.gripLCm).padStart(4)}cm | CổTayP:${String(r.wristRDeg).padStart(4)}° | CổTayT:${String(r.wristLDeg).padStart(4)}° | SànMin:${String(r.minFloorCm).padStart(5)}cm | ${r.name}`).join('\n');
    document.body.appendChild(box);
  }
}

window.__vkmt = { renderer, scene, camera: rig.camera, rig, game, carousel, joystick, keyboard, moveInput, hud, quality, sound, save, menu, puzzle, bag, picker, village, npcPanel, mapMenu, pillMenu, kiepMenu, jobMenu, soLongMach, trib, goHome, enterMap, runGoldenRuleAudit: () => runGoldenRuleAudit(game.player.model) };

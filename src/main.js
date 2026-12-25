import { demTai } from './core/TaiAnToan.js'; // phải đứng đầu: bọc cách tải file trước khi có ai tải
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
import { mauNenMap } from './map/BiomeDecorHoi45.js';
import { loadBricks } from './map/FireDecor.js';
import { loadCoLoaModels } from './map/RoomModels.js';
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
import { HerbalistPanel } from './ui/HerbalistPanel.js';
import { LongMachPanel } from './ui/LongMachPanel.js';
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
import { nguoiNoi } from './core/loiDan.js';
import { SUBS } from './skills/SubSkill.js';
import { loadAllMonPhu } from './render/mon_phu.js';
import { runGoldenRuleAudit } from './render/weaponAudit.js';
import { WeaponCarousel3D, loadCarouselWeapons } from './ui/WeaponCarousel3D.js';
import { GUARD, Tribulation, canBreak, pillFor } from './core/Tribulation.js';
import { LEVEL, QuestLog } from './core/QuestLog.js';
import { QuestPanel } from './ui/QuestPanel.js';
import { REALMS } from './core/Realm.js';
import { TienCanhAtmosphereVfx, mountTienCanhShowcaseBar } from './render/TienCanhPreset.js';
import { loadUiImages } from './ui/uiImages.js';
import { ManTai } from './ui/ManTai.js';
import { PhimMoDau, chuaXemPhim } from './ui/PhimMoDau.js';
import { giuChuongTrinh } from './render/giuChuongTrinh.js';
import { canhMatHinh } from './ui/MatHinh.js';
import { chuanBiTang, hieuUngCuaTang, hieuUngNhanVat, napAnh, napHieuUng } from './render/chuanBiTang.js';

blockBrowserZoom();
const save = new Save();
const bootParams = new URLSearchParams(location.search);
const isDevMenu = import.meta.env.DEV || bootParams.has('dev');
if (
  bootParams.has('test_5giai') ||
  bootParams.has('test_npc_ui') ||
  bootParams.has('test_kiep') ||
  bootParams.has('test_boss10') ||
  bootParams.has('test_boss20') ||
  bootParams.has('test_boss30') ||
  bootParams.has('test_dai_yeu') ||
  bootParams.has('test_luyen_khi') ||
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
  await Promise.all([loadRegionalMonsterSprites([...monModels]), loadBiomeLandmarkSprites(lmIds), def.biome === 'thanh_co_loa' && loadCoLoaModels()]);
}

const reqMapParam = bootParams.get('map');
// Map sẽ vào khi bước qua cổng làng: map đang chơi dở, nếu không có thì map đầu (hoặc ?map=map_XX khi test)
const currentMapId = () => (unlocked(mapById(save.data.mapId)) ? save.data.mapId : MAPS[0].id);
const startId = bootParams.has('test_boss30')
  ? 'map_30'
  : bootParams.has('test_boss20')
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
  bootParams.has('test_npc_ui') ||
  bootParams.has('test_kiep') ||
  bootParams.has('test_boss10') ||
  bootParams.has('test_boss20') ||
  bootParams.has('test_boss30') ||
  bootParams.has('test_dai_yeu') ||
  bootParams.has('test_luyen_khi') ||
  bootParams.has('lang') ||
  bootParams.has('skip_carousel')
);
if (willOpenStartupCarousel) document.body.classList.add('carousel-3d-open');
const loading = document.getElementById('loading');
// Dựng xong menu và các bảng chưa. Mở game lúc đang cầm dọc thì onChange chạy trước khi có menu: chưa được gọi tới
let booted = false;
// Cảnh map, quái, boss. Mở game vào màn chọn nhân vật thì phần này tải ngầm (napMapNgam), không bắt người chơi chờ
const loadWorldAssets = () => {
  const startDef = mapById(startId);
  return Promise.all([loadTiger(), loadTreeSpirit(), loadBronzeBoss(), preloadSpritesForMap(startDef), loadBricks(themes[startDef.theme])]);
};
// Thầy địa lý ở làng, model vũ khí phụ, hình các bảng: thiếu thì game vẫn chạy, tải sau cùng
const loadExtras = () => {
  loadUiImages();
  return Promise.all([loadAllMonPhu(), loadGeomancer()]);
};
// Phim mở đầu: tự chiếu ở lần đầu vào game, trong lúc đó game tải ngầm. ?phim=1 chiếu lại, ?phim=0 bỏ qua (để chạy thử)
const sound = new Sound({ music: true, sfx: true, ...save.data.settings });
const phim = (window.__phim = new PhimMoDau(sound));
const phimXong =
  willOpenStartupCarousel && bootParams.get('phim') !== '0' && (bootParams.get('phim') === '1' || (chuaXemPhim() && !bootParams.has('step') && !bootParams.has('map')))
    ? phim.chieu()
    : null;
try {
  await Promise.all([loadModels(), loadHero(), loadCarouselWeapons(), ...(willOpenStartupCarousel ? [] : [loadWorldAssets(), loadExtras()])]);
} catch (e) {
  loading.dataset.giu = '1';
  if (!window.__moBanMoi()) {
    loading.onclick = window.__taiLai;
    loading.textContent = 'Không tải được hình ảnh game. Kiểm tra mạng rồi chạm để thử lại.';
  }
  throw e;
}
loading.dataset.giu = '1';
loading.onclick = null;
loading.textContent = 'Đang dựng cảnh…';
await phimXong; // dựng cảnh làm máy đứng vài giây, chờ xem hết phim
await new Promise((r) => setTimeout(r, 30)); // nhường một nhịp cho chữ kịp hiện, đoạn dưới dựng cảnh mất vài giây
const container = document.getElementById('game');
const { renderer, scene, sun, lights, onResize, resize } = createRenderer(container, renderCfg, false);
giuChuongTrinh(renderer);
canhMatHinh(renderer.domElement, () => save.flush());
if (!import.meta.env.DEV) renderer.debug.checkShaderErrors = false; // hỏi lỗi sau mỗi lần biên dịch làm máy phải đứng chờ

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
  deferMap: willOpenStartupCarousel,
  saved: save.mapProgress(startId),
  char: save.data.char,
  onSaveChar: (c) => save.setChar(c),
  onSave: (id, progress) => save.setMap(id, progress),
  onFinish: (seconds) => showFinish(seconds),
  onStakeBroken: (def) => {
    const sm = story.maps[def.id];
    if (sm?.afterStake) hud.whisper(nguoiNoi(def.id, 'after'), sm.afterStake, 'jade', 6.4);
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
const tienCanhVfx = new TienCanhAtmosphereVfx(scene);
let showcaseBar = null;
let inHomeView = false;

// Âm thanh: iPhone chỉ mở tiếng sau khi người chơi chạm
Object.assign(sound, { music: settings.music, sfx: settings.sfx });
sound.listener = game.player.pos;
game.vfx.onSound = (id, phase, at) => sound.play(id, phase, at);
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(ev, () => sound.unlock(), true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sound.suspend();
    hud.autoAttackOff();
    joystick.release();
    if (bench) {
      bench = null;
      game.stopBenchmark();
      quality.restartMeasure();
      hud.toast('Đã dừng đo FPS vì chuyển sang ứng dụng khác');
    }
    game.save();
    if (booted && !panelOpen()) menu.open();
  } else if (!orientation.isPortrait()) {
    sound.unlock();
  }
});
window.addEventListener('pagehide', () => game.save());
rig.follow(game.player.obj);
// Màu trời, sương và ánh sáng động: tự chuyển sang Tử Khí Huyết Thực âm u nghẹt thở khi tiến gần Huyệt Trấn Yểm của Boss!
const _bgBase = new THREE.Color();
const _bgDread = new THREE.Color();
const _cTmp1 = new THREE.Color();
const _cTmp2 = new THREE.Color();
let curDreadK = 0;
let curDoiK = 0;

function applyTheme() {
  curDreadK = 0;
  curDoiK = 0;
  scene.background = new THREE.Color(game.theme.background);
  scene.fog = new THREE.Fog(game.theme.background, ...game.theme.fog);
  tienCanhVfx.syncTheme(game.theme, !inHomeView && !document.body.classList.contains('kiep'));
  showcaseBar?.refresh();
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
  const nen = mauNenMap(game.theme, game.map?.biome); // map 43, 47, 50 đổi ánh sáng dần
  if (Math.abs(want - curDreadK) < 0.002 && Math.abs(nen.k - curDoiK) < 0.002) return;
  curDreadK += (want - curDreadK) * Math.min(1, dt * 2.2);
  curDoiK = nen.k;
  const baseC = nen.mau;
  _bgBase.set(nen.nen);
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

// Chết: khóa 0.9s chống chạm nhầm, hỗ trợ cả Tái Chiến ngay hoặc Về Làng Thát Đoài (Lỗi #19, #20 PLAN.md)
const deathScreenEl = document.getElementById('death');
deathScreenEl.addEventListener('pointerdown', (e) => e.stopPropagation());
deathScreenEl.addEventListener('pointerup', (e) => {
  e.stopPropagation();
  if (!hud.canRetryDeath) return;
  const act = e.target.closest('[data-death-act]')?.dataset.deathAct;
  sound.play('nut');
  if (act === 'home') {
    hud.showDeath(false);
    goHome();
  } else {
    game.startRun();
    rig.snap();
  }
});

const fpsEl = document.getElementById('fps');
// ?do_may=1: hiện thêm cạnh số FPS: ms máy tính toán mỗi khung, số lượt vẽ, nghìn tam giác, độ phân giải vẽ
const perf = bootParams.has('do_may') ? { ms: 0 } : null;
if (perf) renderer.info.autoReset = false;
const fps = new FpsCounter(
  fpsEl,
  perf &&
    ((frames) => {
      const { calls, triangles } = renderer.info.render;
      const text = ` · JS ${(perf.ms / frames).toFixed(1)}ms · ${calls} lượt · ${Math.round(triangles / 1000)}k · ${renderer.domElement.width}x${renderer.domElement.height}`;
      perf.ms = 0;
      return text;
    }),
);
fpsEl.hidden = !settings.fps;
const orientation = setupOrientationGuard(document.getElementById('rotate-overlay'), {
  onChange: (isPortrait) => {
    resize();
    if (isPortrait) {
      sound.suspend();
      hud.autoAttackOff();
      joystick.release();
      if (booted && !panelOpen()) menu.open();
    } else if (!document.hidden) {
      sound.unlock();
    }
  },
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
hud.onHpPill = () => game.useHpPill();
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
  // Cổng làng: vào tầng đang đi dở (hoặc tầng mới mở). Thầy địa lý & Cô lái đò Lam: Địa Đồ Sổ Long Mạch & Chọn Huyệt
  if (spot.id === 'gate') enterMap(currentMapId());
  else if (spot.id === 'ong_lang') {
    pillMenu.open(spot.hello);
  } else if (spot.id === 'tien_chi') {
    questPanel.open({ village: true, greeting: spot.hello });
  } else if (spot.id === 'thay_dia_ly') {
    mapSelectAll = false;
    soLongMach.open({ hostNpc: 'thay_dia_ly', greeting: spot.hello, allowAll: false });
  } else if (spot.id === 'lam') {
    mapSelectAll = false;
    soLongMach.open({ hostNpc: 'lam', greeting: spot.hello, allowAll: false });
  } else npcPanel.open(spot);
};

// Làng (GDD 8) là cảnh riêng; đèn và nhân vật chuyển qua lại giữa hai cảnh
const village = new Village();
const movable = [game.player.obj, game.afterimages.group, game.critFlashes.mesh, game.elementalWake.group, footRing.mesh, sun.target, ...Object.values(lights)];
function moveTo(home) {
  inHomeView = !!home;
  village.active = home;
  rig.setVillageMode?.(home);
  (home ? village.scene : scene).add(...movable);
  applyLights(lights, home ? look.lang : game.theme.colors);
  game.syncHeroRim(home);
  document.body.classList.toggle('lang', home);
  save.setPlace(home ? 'lang' : 'map');
  tienCanhVfx.syncTheme(game.theme, !home && !document.body.classList.contains('kiep'));
  showcaseBar?.refresh();
  quality.restartMeasure();
}
function formatNpcPersonalGreeting(spotId, baseLine) {
  const heroName = (game.player.name || '').trim();
  if (!heroName || !baseLine) return baseLine;
  const prefixes = {
    thu_tu: `${heroName} cháu ta đấy ư! `,
    tien_chi: `${heroName} đấy à! `,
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
    if (s.isDog || s.id === 'gate') continue;
    if (!s.baseHello && s.hello) s.baseHello = s.hello;
    const entry = npcLines[s.id];
    const base = entry ? (after10 ? entry.after10 : entry.before10) : s.baseHello;
    if (base) s.hello = formatNpcPersonalGreeting(s.id, base);
  }
  if (after10 && !save.data.story?.wellRestored) {
    save.setStoryFlag('wellRestored', true);
    hud.whisper(story.village.afterMap10.speaker, story.village.afterMap10.text, 'jade', 6.5);
  } else if (!after10 && !save.data.story?.metVillage && save.data.char?.element) {
    save.setStoryFlag('metVillage', true);
    hud.whisper(story.village.firstArrival.speaker, story.village.firstArrival.text, 'jade', 6.8);
  }
  if (!save.data.story?.hintVillageGate && save.data.char?.element) {
    save.setStoryFlag('hintVillageGate', true);
    hud.toast('💡 Gợi ý tân thủ: Tiến qua Cổng Làng Đá Ong (phía Đông Bắc) để bước vào Mê Trận!', 4.2);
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
  if (quests.anyDone) hud.toast('Có việc đã xong, gặp Cụ Tiên Chỉ trước đình để nhận thưởng', 4);
}
// Vào mê cung: đi lại từ đầu, giữ tiến độ như khi chết (GDD 2.3).
// Map khác map đang dựng (hoặc map vừa qua) thì bỏ map cũ, dựng map mới (việc 3.1).
let switching = false;
let mapSelectAll = false;
const manTai = new ManTai();
let dangDoiTang = false; // đang dựng tầng mới sau màn chuyển tầng: khung hình không chạy trận đấu, không vẽ
const khungKe = () =>
  new Promise((r) => {
    const t = setTimeout(r, 80); // ứng dụng bị ẩn thì không có khung hình nào tới
    requestAnimationFrame(() => {
      clearTimeout(t);
      setTimeout(r, 0);
    });
  });
async function dungTang(def) {
  manTai.mo(def);
  dangDoiTang = true;
  await khungKe();
  await khungKe();
  const goc = demTai();
  const dem = setInterval(() => {
    const n = demTai();
    if (n.batDau > goc.batDau) manTai.dat((0.3 * (n.xong - goc.xong)) / (n.batDau - goc.batDau));
  }, 120);
  try {
    await preloadSpritesForMap(def);
    if (def.theme !== game.mapDef.theme) await loadBricks(themes[def.theme]);
  } finally {
    clearInterval(dem);
  }
  const buoc = game.loadSteps(def.id, save.mapProgress(def.id));
  for (let r = buoc.next(); !r.done; r = buoc.next()) {
    manTai.dat(0.3 + r.value * 0.3);
    await khungKe();
  }
  minimap.setMap(game.map, game.fog);
  applyTheme();
  moveTo(false); // đèn phải về cảnh trận trước khi biên dịch chất liệu
  rig.snap();
  await chuanBiTang(game, quality.bloom, rig.camera, { bao: (k) => manTai.dat(0.6 + k * 0.38) }).catch((e) => console.warn(e));
  veThuPhongBoss();
}
// Vẽ thử một khung ở phòng boss sau tấm màn: hình khối, bóng đổ của phòng boss lên GPU sẵn, tới nơi không khựng
function veThuPhongBoss(kin = false) {
  const p = game.player.pos;
  const cu = p.clone();
  const { guardPos: b, faceDir: d } = game.bossRoom;
  p.set(b.x + d.x * 5, b.y, b.z + d.z * 5);
  rig.snap();
  sun.position.copy(p).add(sunOffset);
  sun.target.position.copy(p);
  scene.updateMatrixWorld();
  quality.beforeRender();
  if (kin) quality.bloom.renderHidden(scene, rig.camera);
  else quality.bloom.render(scene, rig.camera);
  p.copy(cu);
  rig.snap();
}
async function enterMap(id, bypassUnlock = false) {
  if (trib.active) return void hud.toast('Đang độ thiên kiếp, chưa thể vào tầng khác');
  if (!game.world) {
    canMap();
    await worldReady;
  }
  const def = mapById(id);
  if (switching || !def || (!bypassUnlock && !unlocked(def))) return;
  if (id !== game.mapDef.id || game.finished) {
    switching = true;
    try {
      await dungTang(def);
    } catch (e) {
      console.error(e);
      if (!game.world) return void manTai.loi('Không dựng được tầng này. Chạm để tải lại game.', window.__taiLai);
      hud.toast('Mạng yếu, chưa tải được tầng này. Thử lại sau');
      manTai.dong();
      return;
    } finally {
      switching = false;
      dangDoiTang = !game.world;
    }
    last = performance.now();
    await khungKe(); // khung đầu tiên vẽ sau tấm màn
    await khungKe();
    manTai.dong();
  } else {
    game.startRun();
    moveTo(false);
    rig.snap();
  }
  hud.toast(`Tầng ${game.mapDef.index}: ${game.mapDef.name}`);
  if (!save.data.story?.hintSealsRage) {
    save.setStoryFlag('hintSealsRage', true);
    hud.toast('💡 Hạ 3 Tinh Anh thu đủ Ấn Triện mở phòng Boss trước khi đồng hồ Cuồng Nộ về 0!', 4.4);
  }
  const sm = story.maps[game.mapDef.id];
  if (sm?.enter) hud.whisper(nguoiNoi(game.mapDef.id), sm.enter, 'jade', 6.0);
}

// Bảng thông báo có 1 nút (qua map, kết quả đo FPS) — kích hoạt ở pointerup chống chạm nhầm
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
panel.querySelector('button').addEventListener('pointerup', (e) => {
  e.stopPropagation();
  sound.play('nut');
  panel.hidden = true;
  panelNext?.();
});
function showFinish(seconds) {
  const m = Math.floor(seconds / 60);
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  // Ghi đã qua, mở map sau; vào lại map này để cày thì đi từ đầu (GDD 2.3)
  save.clearMap(game.mapDef.id);
  quests.onClear(game.mapDef);
  const next = MAPS[MAPS.indexOf(game.mapDef) + 1];
  if (next) save.setCurrent(next.id);
  const sm = story.maps[game.mapDef.id];
  const stakeDone = sm?.stakeName ? `Đã nhổ ${sm.stakeName}. ` : '';
  const opened =
    game.mapDef.id === 'map_10' && next
      ? `Rồng Tản Viên hé mở một mắt, giếng Làng Thát Đoài đầy nước mát trở lại! Đã mở Hồi 2 (Sông Nước) — Tầng ${next.index}: ${next.name}.`
      : game.mapDef.id === 'map_20' && next
        ? `Huyệt Cuống Tim Cửa Biển đã thông, phù sa đỏ tuôn ra khơi! Đã mở Hồi 3 (Biển Đảo) — Tầng ${next.index}: ${next.name}.`
        : next
          ? `Long mạch dẫn sang tầng ${next.index}: ${next.name}.`
          : 'Đã đoạt lại Long Châu Đáy Vực Hạ Long — Khép lại Hồi 3 Biển Đảo, phơi bày bí mật "Trận đè lên trận" trước ngưỡng Hồi 4 Hỏa Diệm!';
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
      label: () => 'Đài Thần Binh 3D (Chọn Vũ Khí)',
      show: () => !trib.active,
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể mở Đài Thần Binh!');
          return false;
        }
        carousel.open({ startStep: 'weapon', chiVuKhi: true });
        return true;
      },
    },
    {
      label: () => 'Mật Thất Tổ Sư (Nam / Nữ · Ngũ Hành)',
      show: () => !trib.active,
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể vào Mật Thất!');
          return false;
        }
        carousel.open();
        return true;
      },
    },
    {
      label: () => `Chọn Huyệt Mê Trận (Đang ở Tầng ${game.mapDef.index}/${MAPS.length})`,
      show: () => !trib.active,
      act: () => {
        if (game.bossRoom?.boss?.awake) {
          hud.toast('Đang huyết chiến với Boss, không thể chuyển tầng!');
          return false;
        }
        mapSelectAll = true;
        soLongMach.open({ hostNpc: 'thay_dia_ly', allowAll: true });
        return true;
      },
    },
    {
      label: () => `Sổ Long Mạch (${save.data.cleared.length}/${MAPS.length} cọc · ${save.data.lore.length}/${MAPS.length} thẻ tre)`,
      show: () => !trib.active,
      act: () => {
        soLongMach.open({ hostNpc: 'thay_dia_ly', allowAll: mapSelectAll });
        return true;
      },
    },
    {
      label: () => `Nhiệm vụ đang làm (${quests.active.length})`,
      act: () => {
        questPanel.open({ greeting: 'Việc con đang gánh đây. Xong thì về đình gặp già.' });
        return true;
      },
    },
    {
      label: () => (trib.active ? 'Bỏ độ kiếp, về làng' : 'Hồi thành (về làng)'),
      show: () => !village.active,
      act: () => {
        if (game.player.dead) return true;
        if (!trib.active && game.player.calmT < eco.townCalm) hud.toast(`Đang giao tranh, chờ yên ${eco.townCalm} giây rồi hồi thành`);
        else goHome();
        return true;
      },
    },
    {
      // Đổi qua lại vũ khí trong Menu Tạm dừng (chỉ khóa khi đang đối đầu Boss đã thức tỉnh)
      label: () => `Vũ khí: ${game.weaponName}`,
      show: () => game.weapons.length > 1 && !trib.active,
      act: () => {
        if (game.bossRoom?.boss?.awake) hud.toast('Đang huyết chiến với Boss, không thể đổi vũ khí!');
        else game.setWeapon(game.weapons[(game.weapons.indexOf(game.weapon) + 1) % game.weapons.length]);
      },
    },
    {
      // Vũ khí phụ của nghề (việc 3.11)
      label: () => `Vũ khí phụ: ${SUBS[game.sub]?.name || ''}`,
      show: () => game.subs.length > 1 && !trib.active,
      act: () => {
        if (game.bossRoom?.boss?.awake) hud.toast('Đang huyết chiến với Boss, không thể đổi pháp bảo!');
        else game.setSub(game.subs[(game.subs.indexOf(game.sub) + 1) % game.subs.length]);
      },
    },
    {
      label: () => `Giới tính: ${game.player.gender === 'nu' ? 'Nữ' : 'Nam'}`,
      show: () => !trib.active,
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
      // Chỉ điện thoại có (đoạn đầu index.html)
      label: () => `Cỡ nút và chữ: ${window.__coHud?.() ?? ''}`,
      show: () => !!window.__coHud,
      act: () => {
        window.__coHud(true);
        quality.apply(quality.level); // giữ nguyên độ nét hình 3D
      },
    },
    {
      label: () => 'Xem lại phim mở đầu',
      act: () => {
        phim.chieu({ cho: false });
        return true;
      },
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
      show: () => isDevMenu && !village.active && !trib.active,
      act: () => {
        startBench();
        return true;
      },
    },
    {
      show: () => !village.active && !trib.active,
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
// Nhiệm vụ của Cụ Tiên Chỉ (GDD 8.1)
const quests = new QuestLog({
  save,
  maps: MAPS,
  isUnlocked: unlocked,
  realm: () => game.realm.realm,
  onChange: (q, event) => {
    if (event === 'step' || event === 'piece') hud.pulseQuest();
    if (event === 'done') {
      hud.pulseQuest();
      hud.toast(`Xong việc: ${quests.title(q)}. Về làng gặp Cụ Tiên Chỉ nhận thưởng`, 4);
      sound.play('len_tang');
    }
    if (event === 'died') hud.toast('Đã gục ngã, lượt này không tính cho việc "không gục ngã"', 4);
  },
});
game.onQuestKill = (m, def) => quests.onKill(m, def);
game.onPlayerDown = (def) => quests.onDeath(def);
game.onMapReset = (def) => quests.onMapReset(def);
const questPanel = new QuestPanel({
  el: document.getElementById('nhiem-vu'),
  log: quests,
  game,
  sound,
  onNote: (text) => hud.toast(text),
});
const questTrack = document.getElementById('quest-track');
questTrack.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (panelOpen()) return;
  sound.play('nut');
  questPanel.open({ greeting: 'Việc con đang gánh đây. Xong thì về đình gặp già.' });
});
// Ô theo dõi trong trận và dấu trên đầu Cụ Tiên Chỉ
function drawQuests(home) {
  hud.setQuests(
    trib.active
      ? []
      : quests.active
        .map((q) => {
          const map = quests.mapOf(q);
          const done = quests.isDone(q);
          const here = !home && map.id === game.mapDef.id;
          return {
            text: `${here || done ? '' : `T${map.index} · `}${quests.short(q)}`,
            prog: done ? 'Xong' : q.died ? 'Hỏng' : q.type === 'clear' ? '' : `${q.have}/${q.need}`,
            done,
            here,
            color: LEVEL[q.level].color,
          };
        })
        .sort((a, b) => b.here - a.here),
  );
  if (home) village.setQuestMark(quests.anyDone ? 'tra' : quests.full ? null : 'nhan');
}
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
// Giao diện 4: Ông Lang Hiên Thuốc Nam (Sơn Mài - Khảm Đồng - Giấy Dó + Khói Đan Hương)
const pillMenu = new HerbalistPanel(document.getElementById('ong-lang'), game, sound, (element) => {
  if (!weaponGlow.vfx) return;
  const spot = village.near(game.player.pos);
  const pos = spot ? new THREE.Vector3(spot.x, 0, spot.z) : game.player.pos;
  weaponGlow.vfx.play('len_tang', { origin: pos, element: element || 'moc', radius: 1.1, unscaled: true });
});

// Thiên kiếp 3D (việc 3.8): ở làng, tầng 10, có Đột phá đan thì chạm thanh tu vi để lên Đỉnh Thiên Trụ đón 3 đợt lôi kiếp
const trib = new Tribulation(
  game,
  (ok) => {
    goHome();
    hud.toast(ok ? `⚡ Đột phá đại thành: Bước vào cảnh giới ${game.realm.name}!` : 'Thiên kiếp thất bại — Đột phá đan vẫn còn, hồi sức rồi thử lại!');
    if (ok && story.tribulation?.win) hud.whisper(story.tribulation.win.speaker, story.tribulation.win.text, 'jade', 6.5);
    game.player.hp = game.player.maxHp;
  },
  () => rig.camera,
);
// Đèn chớp sấm làm đổi số đèn của cảnh, nên núi, nhân vật và sét đều phải biên dịch lại: làm sau tấm màn cho khỏi khựng
async function startTrib() {
  if (switching) return;
  switching = true;
  const ke = REALMS[game.realm.realm + 1]?.name;
  manTai.mo({ element: 'kim', name: 'Đỉnh Thiên Trụ', nhan: ke ? `Độ thiên kiếp lên ${ke}` : 'Độ thiên kiếp' });
  dangDoiTang = true;
  try {
    await khungKe();
    await khungKe();
    vaoKiep();
    manTai.dat(0.3);
    const { bloom } = quality;
    const viec = [bloom.compile(trib.group, scene, rig.camera), bloom.compile(game.player.obj, scene, rig.camera), napHieuUng(game, bloom, rig.camera, ['loi_kiep_troi', 'loi_kiep_giang', 'canh_bao_tron', 'len_tang'])];
    await Promise.race([Promise.all(viec), new Promise((r) => setTimeout(r, 7000))]);
    manTai.dat(0.9);
    scene.updateMatrixWorld();
    quality.beforeRender();
    bloom.render(scene, rig.camera);
  } catch (e) {
    console.warn(e);
  } finally {
    dangDoiTang = false;
    switching = false;
    last = performance.now();
  }
  await khungKe();
  await khungKe();
  manTai.dong();
}
function vaoKiep() {
  village.active = false;
  rig.setVillageMode?.(false);
  scene.add(...movable);
  document.body.classList.remove('lang');
  document.body.classList.add('kiep');
  scene.background = new THREE.Color(kiepCfg.look.background);
  scene.fog = new THREE.Fog(kiepCfg.look.background, ...kiepCfg.look.fog);
  applyLights(lights, kiepCfg.look.colors);
  trib.start(guardUse);
  if (story.tribulation?.start) hud.whisper(story.tribulation.start.speaker, story.tribulation.start.text, 'jade', 6.4);
  rig.snap();
}
const guardMax = () => Math.min(GUARD.max, game.player.inventory.count(GUARD.pill));
let guardUse = 0;
const kiepNote = document.querySelector('#kiep .panel-note');
const kiepMenu = new Menu(
  document.getElementById('kiep'),
  null,
  [
    {
      label: () => '⚡ Lên Đỉnh Thiên Trụ Vượt Kiếp',
      act: () => {
        startTrib();
        return true;
      },
    },
    {
      // Hộ Kiếp Đan (thưởng nhiệm vụ): chạm để đổi số viên uống
      label: () => (guardMax() ? `Uống Hộ Kiếp Đan: ${guardUse}/${guardMax()} viên (sét nhẹ đi ${Math.round(guardUse * GUARD.reduce * 100)}%)` : 'Chưa có Hộ Kiếp Đan (thưởng nhiệm vụ khó)'),
      act: () => {
        guardUse = guardUse >= guardMax() ? 0 : guardUse + 1;
      },
    },
    { label: () => 'Để sau', act: () => true },
  ],
  () => sound.play('nut'),
);
hud.onRealm = () => {
  if (!canBreak(game.realm, game.player.inventory)) {
    if (game.realm.isPeak) hud.toast('Đã tới cảnh giới cao nhất: Chân Tiên viên mãn');
    else if (game.realm.need === null) hud.toast('Cần Đột phá đan (khai lò luyện ở Ông Lang) để Độ Thiên Kiếp');
    return;
  }
  if (!village.active) return hud.toast('Về Làng Thát Đoài rồi mới lên đỉnh núi Độ Thiên Kiếp');
  const nextRealmName = REALMS[game.realm.realm + 1]?.name || 'cảnh giới mới';
  kiepNote.textContent = `Bước lên Đỉnh Thiên Trụ đón 3 đợt Cửu Trọng Lôi Kiếp. Sống sót sẽ đột phá lên ${nextRealmName} (tiêu hao 1 ${pills[pillFor(game.realm)].name}). Thất bại vẫn giữ nguyên đan và về làng an toàn.`;
  guardUse = guardMax();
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

// Giao diện 5: Địa Đồ Sổ Long Mạch & Chọn Huyệt Mê Trận (Thầy Địa Lý & Cô Lái Đò Lam)
const soLongMach = new LongMachPanel({
  el: document.getElementById('so-long-mach'),
  maps: MAPS,
  save,
  getPlayer: () => game.player,
  isUnlocked: unlocked,
  onEnterMap: (id, bypass) => enterMap(id, bypass),
  sound,
});
const mapMenu = {
  get isOpen() {
    return false;
  },
  open: () => soLongMach.open({ hostNpc: 'thay_dia_ly', allowAll: mapSelectAll }),
  close: () => soLongMach.close(),
};
const carousel = new WeaponCarousel3D({
  rootEl: document.getElementById('carousel-3d'),
  renderer,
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
    if (!save.data.story?.hintSealsRage) {
      save.setStoryFlag('hintSealsRage', true);
      hud.toast('💡 Hạ 3 Tinh Anh thu đủ Ấn Triện mở phòng Boss trước khi đồng hồ Cuồng Nộ về 0!', 4.4);
    }
    const sm = story.maps[game.mapDef.id];
    if (sm?.enter) hud.whisper(nguoiNoi(game.mapDef.id), sm.enter, 'jade', 6.0);
  },
});

function panelOpen() {
  return phim.dangChieu || questPanel.isOpen || carousel.isOpen || soLongMach.isOpen || jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden || !!bench;
}
window.addEventListener('keydown', (e) => {
  if (carousel.isOpen) return;
  if (e.code === 'KeyB') {
    if (bag.isOpen) bag.close();
    else if (!panelOpen()) bag.open();
  }
  if (e.code !== 'Escape') return;
  if (questPanel.isOpen) questPanel.close();
  else if (soLongMach.isOpen) soLongMach.close();
  else if (mapMenu.isOpen) mapMenu.close();
  else if (kiepMenu.isOpen) kiepMenu.close();
  else if (pillMenu.isOpen) pillMenu.close();
  else if (npcPanel.isOpen) npcPanel.close();
  else if (picker.isOpen) picker.close();
  else if (bag.isOpen) bag.close();
  else if (puzzle.isOpen) puzzle.close();
  else if (menu.isOpen) menu.close();
  else if (!panelOpen()) menu.open();
});


const sunOffset = sun.position.clone();
resize();
rig.snap();
const urlParams = new URLSearchParams(location.search);
const skipStartupCarousel = !willOpenStartupCarousel;
if (!skipStartupCarousel) {
  moveTo(false);
  applyTheme();
  const savedName = (save.data.char?.name || '').trim();
  const reqStep = urlParams.get('step');
  carousel.open({
    startStep: reqStep || (save.data.char?.element ? 'weapon' : undefined),
    name: savedName,
    gender: save.data.char?.gender || game.player.gender,
    element: save.data.char?.element || game.player.element || 'kim',
    weaponId: save.data.char?.weapon || game.weapon || 'ds_kd',
  });
} else {
  document.body.classList.remove('carousel-3d-open');
  if (mapById(reqMapParam) || urlParams.has('xem_huyet') || urlParams.has('xem_trong') || urlParams.has('xem_doc')) {
    if (!save.data.char?.element) game.setElement('hoa');
    const reqW = urlParams.get('weapon');
    if (reqW) {
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien', ds_sd: 'dau_si', xt_pl: 'xa_tien', ps_nd: 'phap_su' };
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
    hud.toast(`Tầng ${game.mapDef.index}: ${game.mapDef.name}`);
    if (!save.data.story?.hintSealsRage || bootParams.has('reset_save')) {
      save.setStoryFlag('hintSealsRage', true);
      hud.toast('💡 Hạ 3 Tinh Anh thu đủ Ấn Triện mở phòng Boss trước khi đồng hồ Cuồng Nộ về 0!', 4.4);
    }
  } else if (urlParams.has('lang') || save.data.place !== 'map') {
    if (urlParams.has('lang') && !save.data.char?.element) game.setElement('hoa');
    goHome();
  } else applyLights(lights, game.theme.colors);
  if (
    !save.data.char?.element &&
    !urlParams.has('lang') &&
    !urlParams.has('test_kiep') &&
    !urlParams.has('test_npc_ui') &&
    !urlParams.has('test_5giai') &&
    !urlParams.has('test_boss10') &&
    !urlParams.has('test_boss20') &&
    !urlParams.has('test_boss30') &&
    !urlParams.has('xem_coc') &&
    !urlParams.has('audit_weapons') &&
    !mapById(reqMapParam) &&
    !urlParams.has('xem_huyet') &&
    !urlParams.has('xem_trong') &&
    !urlParams.has('xem_doc')
  ) {
    picker.open(undefined, game.player.gender);
  }
}
loading.remove();
booted = true;

// Lúc người chơi chọn nhân vật, vũ khí: chỉ tải file ngầm. Dựng map làm máy đứng hình vài giây và rất tốn bộ nhớ,
// nên chờ tới khi bấm XUẤT CHIẾN (hoặc vào map bằng đường khác) mới dựng.
// Lượt chuẩn bị cả cảnh trận thì nạp luôn ảnh và hiệu ứng của tầng, để vào trận không khựng.
carousel.chuanBiChatLieu = (obj) => {
  const viec = [quality.bloom.compile(obj, scene, rig.camera)];
  if (obj !== scene || !game.world) return viec[0];
  viec.push(napHieuUng(game, quality.bloom, rig.camera, hieuUngCuaTang(game)), napAnh(game, renderer));
  return Promise.all(viec).then(() => {
    // Cảnh trận chỉ được hiện khi đèn sảnh đã tắt; làm xong trả lại ngay trong cùng một nhịp
    carousel._showWorld();
    carousel._tatDenSanh(true);
    veThuPhongBoss(true);
    carousel._tatDenSanh(false);
    carousel._hideWorld();
  });
};
let canMap;
const luotCanMap = new Promise((r) => (canMap = r));
async function napMapNgam() {
  carousel.onNeedWorld = canMap;
  const goc = demTai();
  const pct = () => {
    const n = demTai();
    return Math.min(99, Math.floor(((n.xong - goc.xong) / Math.max(1, n.batDau - goc.batDau)) * 100));
  };
  carousel.worldProgress = () => ({ pct: pct() });
  for (;;) {
    const bao = setInterval(() => carousel.setWorldLoading({ pct: pct() }), 250);
    try {
      await loadWorldAssets();
      break;
    } catch (e) {
      console.error(e);
      clearInterval(bao);
      carousel.setWorldLoading({ loi: true });
      await new Promise((r) => (carousel.onRetryWorld = r));
    } finally {
      clearInterval(bao);
    }
  }
  carousel.worldProgress = () => ({ dung: true });
  loadExtras().catch((e) => console.warn(e));
  await luotCanMap;
  carousel.setWorldLoading({ dung: true });
  await new Promise((r) => setTimeout(r, 80)); // cho chữ "Đang dựng cảnh" kịp hiện
  for (const _ of game.loadSteps(startId, save.mapProgress(startId))) await khungKe();
  minimap.setMap(game.map, game.fog);
  applyTheme();
  carousel.onWorldReady();
}
const worldReady = willOpenStartupCarousel ? napMapNgam() : Promise.resolve();

// Đường tắt xem nhanh Cọc Trấn Yểm ở chế độ dev (tự loại bỏ hoàn toàn khi build bản thật)
if (import.meta.env.DEV) {
  if (urlParams.has('test_npc_ui')) {
    picker.close();
    game.applyArsenalLoadout({ name: 'Trần Minh Khôi', gender: 'nam', element: 'hoa', jobId: 'dau_si', weaponId: 'ds_gi', subId: 'ds_dg' });
    const pInv = game.player.inventory;
    pInv.coins = 5000;
    pInv.scrap = 240;
    pInv.pills.nam_lim_xanh = 5;
    pInv.pills.ngoc_phu_sa = 5;
    pInv.pills.ngoc_trai_ha_long = 5;
    for (const sp of [
      { level: 8, baseId: 'mu_chien_giap', rarity: 'tan_thu', quality: 'thuong', mapElement: 'hoa' },
      { level: 12, baseId: 'ao_dao_bao', rarity: 'hoang', quality: 'trung', mapElement: 'moc' },
      { level: 14, baseId: 'thuong_dong', rarity: 'hoang', quality: 'thuong', mapElement: 'hoa' },
      { level: 6, baseId: 'tay_chien_giap', rarity: 'tan_thu', quality: 'ha', mapElement: 'kim' },
    ]) {
      pInv.add(makeItem(sp));
    }
    save.data.cleared.push('map_01', 'map_02', 'map_03');
    save.data.lore.push('map_01', 'map_02');
    goHome();
  }
  if (urlParams.has('test_dai_yeu')) {
    picker.close();
    moveTo(false);
    applyTheme();
    game.applyArsenalLoadout({ name: 'Trần Minh Khôi', gender: 'nam', element: 'hoa', jobId: 'dau_si', weaponId: 'ds_gi', subId: 'ds_kh' });
    if (game.player.inventory.equipped.vu_khi_chinh) {
      game.player.inventory.equipped.vu_khi_chinh.upgrade = 13;
      game.player.applyGear();
    }
    const uMob = game.spawnUniqueWorldBossNow();
    if (uMob) {
      const spot = new THREE.Vector3(uMob.pos.x + 4.2, 0, uMob.pos.z + 4.2);
      game.map.resolveCircle(spot, game.player.radius);
      const py = game.map?.heightAt ? game.map.heightAt(spot.x, spot.z) : 0;
      game.player.reset(spot.x, spot.z, py);
      const yaw = Math.atan2(uMob.pos.x - spot.x, uMob.pos.z - spot.z);
      game.player.obj.rotation.y = yaw;
      game.player.targetYaw = yaw;
      game.player.hp = game.player.maxHp = 99999;
      for (let dz = -22; dz <= 22; dz += 3) {
        for (let dx = -22; dx <= 22; dx += 3) game.fog.reveal(uMob.pos.x + dx, uMob.pos.z + dz);
      }
      rig.snap();
    }
  }
  if (urlParams.has('test_luyen_khi')) {
    picker.close();
    const reqUpg = Math.min(15, Math.max(0, Number(urlParams.get('upg') ?? 13)));
    const openForge = urlParams.get('forge') === '1';
    game.applyArsenalLoadout({ name: 'Trần Minh Khôi', gender: 'nam', element: 'hoa', jobId: 'dau_si', weaponId: 'ds_gi', subId: 'ds_kh' });
    const pInv = game.player.inventory;
    pInv.coins = 12000;
    pInv.scrap = 320;
    pInv.pills.linh_phu_ho_khi = 5;
    pInv.pills.chan_hoa_tinh_hoa = 6;
    if (pInv.equipped.vu_khi_chinh) {
      pInv.equipped.vu_khi_chinh.upgrade = reqUpg;
    }
    for (const [bId, uLv] of [['kiem_dong', 7], ['riu_xeo', 10], ['thuong_dong', 14]]) {
      const it = makeItem({ level: 12, baseId: bId, rarity: 'hoang', quality: 'thuong', mapElement: 'hoa' });
      it.upgrade = uLv;
      pInv.add(it);
    }
    game.player.applyGear();
    if (openForge) {
      goHome();
      const smith = village.spots.find((s) => s.id === 'tho_ren');
      if (smith) {
        npcPanel.open(smith);
        if (pInv.equipped.vu_khi_chinh) npcPanel.pick(pInv.equipped.vu_khi_chinh.uid);
      }
    } else {
      moveTo(false);
      applyTheme();
      rig.snap();
    }
  }
  if (urlParams.has('test_kiep')) {
    picker.close();
    game.applyArsenalLoadout({ name: 'Trần Minh Khôi', gender: 'nam', element: 'kim', jobId: null, weaponId: 'tt_dk', subId: null });
    game.realm.realm = 0;
    game.realm.tier = 10;
    game.realm.exp = 0;
    game.player.inventory.pills.dot_pha_dan_dan_linh = 2;
    startTrib();
  }
  if (urlParams.has('test_5giai')) {
    picker.close();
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
      picker.close();
      const reqW = urlParams.get('weapon') || 'ps_ql';
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien', ds_sd: 'dau_si', xt_pl: 'xa_tien', ps_nd: 'phap_su' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_dg', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW] || 'phap_su';
      for (const m of MAPS) save.clearMap(m.id);
      moveTo(false);
      applyTheme();
      game.applyArsenalLoadout({ gender: 'nam', element: 'hoa', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      // Trang bị trọn bộ Thiên Giai +15 (Lưu Ly Thất Sắc 7 màu) để kiểm thử Hào quang 5 Giai + Thực chiến Đại Boss Tản Viên
      const wBaseMap = { ps_ql: 'quat_long', ds_rx: 'riu_xeo', ds_gi: 'thuong_dong', ds_kd: 'kiem_dong', xt_cu: 'cung_sung', xt_no: 'no_lien', xt_pc: 'phi_cham', ps_gt: 'gay_than', ps_cc: 'chuoi_cuom', ds_sd: 'song_dao', xt_pl: 'phi_luan', ps_nd: 'dan_nguyet', tt_dk: 'doan_kiem', tt_cg: 'cung_go', tt_nt: 'ngoc_thach' };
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
      picker.close();
      const reqW = urlParams.get('weapon') || 'ds_gi';
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien', ds_sd: 'dau_si', xt_pl: 'xa_tien', ps_nd: 'phap_su' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_dg', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW] || 'dau_si';
      for (const m of MAPS) save.clearMap(m.id);
      moveTo(false);
      applyTheme();
      game.applyArsenalLoadout({ gender: 'nam', element: 'kim', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      // Trang bị trọn bộ Hoàng Giai Thượng Phẩm cấp 20 (+6) chuẩn Hồi 2 Tụ Khí để đấu Đại Boss Cự Quái Ngư Tinh Map 20!
      const wBaseMap = { ps_ql: 'quat_long', ds_rx: 'riu_xeo', ds_gi: 'thuong_dong', ds_kd: 'kiem_dong', xt_cu: 'cung_sung', xt_no: 'no_lien', xt_pc: 'phi_cham', ps_gt: 'gay_than', ps_cc: 'chuoi_cuom', ds_sd: 'song_dao', xt_pl: 'phi_luan', ps_nd: 'dan_nguyet', tt_dk: 'doan_kiem', tt_cg: 'cung_go', tt_nt: 'ngoc_thach' };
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
  if (urlParams.has('test_boss30')) {
    (async () => {
      picker.close();
      const reqW = urlParams.get('weapon') || 'ds_gi';
      const jobMap = { ps_ql: 'phap_su', ps_gt: 'phap_su', ps_cc: 'phap_su', ds_rx: 'dau_si', ds_gi: 'dau_si', ds_kd: 'dau_si', xt_cu: 'xa_tien', xt_no: 'xa_tien', xt_pc: 'xa_tien', ds_sd: 'dau_si', xt_pl: 'xa_tien', ps_nd: 'phap_su' };
      const subMap = { phap_su: 'ps_qb', dau_si: 'ds_kh', xa_tien: 'xt_pt' };
      const jId = jobMap[reqW] || 'dau_si';
      for (const m of MAPS) save.clearMap(m.id);
      moveTo(false);
      applyTheme();
      game.applyArsenalLoadout({ name: 'Trần Minh Khôi', gender: 'nam', element: 'thuy', jobId: jId, weaponId: reqW, subId: subMap[jId] });
      const wBaseMap = { ps_ql: 'quat_long', ds_rx: 'riu_xeo', ds_gi: 'thuong_dong', ds_kd: 'kiem_dong', xt_cu: 'cung_sung', xt_no: 'no_lien', xt_pc: 'phi_cham', ps_gt: 'gay_than', ps_cc: 'chuoi_cuom', ds_sd: 'song_dao', xt_pl: 'phi_luan', ps_nd: 'dan_nguyet', tt_dk: 'doan_kiem', tt_cg: 'cung_go', tt_nt: 'ngoc_thach' };
      const huyenSpecs = [
        { level: 30, baseId: wBaseMap[reqW] || 'thuong_dong', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: jId === 'phap_su' ? 'phu_qua_bau' : 'phu_khien_dong', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: 'mu_chien_giap', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: 'ao_chien_giap', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: 'quan_chien_giap', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: 'tay_chien_giap', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
        { level: 30, baseId: 'giay_chien_giap', rarity: 'huyen', quality: 'thuong', mapElement: 'thuy' },
      ];
      for (const sp of huyenSpecs) {
        const it = makeItem(sp);
        it.upgrade = 9;
        game.player.inventory.add(it);
        game.player.inventory.equip(it.uid);
      }
      const r = game.bossRoom;
      if (r) {
        game.quest.seals = game.quest.need;
        const side = new THREE.Vector3(-r.faceDir.z, 0, r.faceDir.x);
        game.player.pos.copy(r.center).addScaledVector(r.faceDir, 4.8).addScaledVector(side, 1.6);
        if (game.map?.heightAt) game.player.pos.y = game.map.heightAt(game.player.pos.x, game.player.pos.z);
        game.player.obj.rotation.y = Math.atan2(r.center.x - game.player.pos.x, r.center.z - game.player.pos.z);
        game.player.hp = game.player.maxHp = 999999;
        for (let dx = -26; dx <= 26; dx += 3) {
          for (let dz = -26; dz <= 26; dz += 3) game.fog.reveal(r.center.x + dx, r.center.z + dz);
        }
        const dropSamplePos = game.player.pos.clone().addScaledVector(side, -4.4).addScaledVector(r.faceDir, 1.3);
        if (game.map?.heightAt) dropSamplePos.y = game.map.heightAt(dropSamplePos.x, dropSamplePos.z);
        game.vfx.play('cot_sang_do_quy', {
          origin: dropSamplePos,
          kind: '#3ae8ff',
          giaiRank: 2,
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
      picker.close();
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
    if (m.dead || (m.boss && !m.awake)) continue;
    if (m.uniqueBoss) {
      markers.push({ x: m.pos.x, z: m.pos.z, color: '#ffd859', r: 7, isUnique: true });
      continue;
    }
    if (!game.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
    if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > game.fog.radius + 2) continue;
    const col = quests.wants(m, game.mapDef.id) ? '#ffe14a' : m.boss ? '#ff3b1f' : m.elite ? '#ff9a2e' : m.giant ? '#ff682b' : m.partyLeader ? '#3ef0c8' : '#e0442a';
    const rad = m.boss ? 7 : m.elite || m.giant ? 5.2 : m.partyLeader ? 4.8 : m.leader ? 4 : 3;
    markers.push({ x: m.pos.x, z: m.pos.z, color: col, r: rad });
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
let boVuKhiDaNap = '';
function frame(now) {
  const frameStart = perf ? performance.now() : 0;
  const realDt = Math.max(0, now - last) / 1000; // khung đầu sau khi tải có thể mang mốc giờ cũ hơn last: không cho thời gian chạy lùi
  const dt = Math.min(realDt, 0.1);
  last = now;
  if (dangDoiTang || phim.dangChieu) return void requestAnimationFrame(frame);
  const paused = questPanel.isOpen || carousel.isOpen || soLongMach.isOpen || jobMenu.isOpen || kiepMenu.isOpen || pillMenu.isOpen || mapMenu.isOpen || npcPanel.isOpen || picker.isOpen || menu.isOpen || bag.isOpen || puzzle.isOpen || !panel.hidden;

  // Đổi vũ khí thì nạp sẵn hiệu ứng của món mới, để nhát đầu tiên không khựng
  const boVuKhi = `${game.weapon}/${game.sub}`;
  if (game.world && boVuKhi !== boVuKhiDaNap) {
    boVuKhiDaNap = boVuKhi;
    napHieuUng(game, quality.bloom, rig.camera, hieuUngNhanVat(game)).catch(() => {});
  }

  // Map chưa dựng xong: chỉ có sảnh chọn nhân vật
  if (!game.world) {
    if (!orientation.isPortrait()) {
      if (carousel.isOpen) carousel.update(dt);
      game.vfx.update(dt, realDt);
      game.critFlashes.update(realDt, rig.camera);
      game.elementalWake.update(realDt, rig.camera, game.vfx.quality, game.player.model, game.player.pos);
      rig.update(dt, null, null);
      if (carousel.controlsCamera) carousel.applyCamera(rig.camera);
      sun.position.copy(game.player.pos).add(sunOffset);
      sun.target.position.copy(game.player.pos);
      quality.beforeRender();
      quality.bloom.render(scene, rig.camera);
      quality.measure(realDt); // máy yếu thì hạ mức đồ họa ngay từ màn chọn nhân vật
    }
    requestAnimationFrame(frame);
    return;
  }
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
    if (!paused) tienCanhVfx.update(dt, p);
    const curOverlayFlag = document.body.classList.contains('carousel-3d-open') || document.body.classList.contains('kiep');
    if (showcaseBar && showcaseBar._lastOverlayFlag !== curOverlayFlag) {
      showcaseBar._lastOverlayFlag = curOverlayFlag;
      showcaseBar.refresh();
    }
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
    hud.update(dt, rig.camera, viewW, viewH, home || trib.active ? [] : game.monsters, game.fog, paused, game.player.pos);
    drawQuests(home);
    if (!home && !trib.active) drawMaps(p, now);

    if (perf) renderer.info.reset();
    quality.beforeRender();
    quality.bloom.render(home ? village.scene : scene, rig.camera);
    if (perf) perf.ms += performance.now() - frameStart;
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

showcaseBar = mountTienCanhShowcaseBar({
  getActiveMapId: () => game.mapDef?.id || '',
  isInVillage: () => !!village.active,
  onSelectMap: async (id) => {
    if (carousel?.isOpen) carousel.close?.();
    document.body.classList.remove('carousel-3d-open');
    await enterMap(id, true);
    showcaseBar?.refresh();
  },
  onToggleStyle: (enabled) => {
    if (village.active) {
      hud.toast(enabled ? '🌞 Đã bật Tiên Cảnh Genshin — Bấm chọn 1 trong 5 map trên thanh để xem!' : '🌙 Đã chuyển về Bản Tối Cũ');
      return;
    }
    const prevPos = game.player.pos.clone();
    const prevYaw = game.player.obj.rotation.y;
    const prevExplored = game.fog?.explored ? new Uint8Array(game.fog.explored) : null;
    game.loadMap(game.mapDef.id, save.mapProgress(game.mapDef.id));
    game.player.pos.copy(prevPos);
    if (game.map?.heightAt) game.player.pos.y = game.map.heightAt(prevPos.x, prevPos.z);
    game.player.obj.rotation.y = prevYaw;
    game.player.targetYaw = prevYaw;
    if (prevExplored && game.fog?.explored && prevExplored.length === game.fog.explored.length) {
      game.fog.explored.set(prevExplored);
      game.fog.texture.needsUpdate = true;
      game.fog.version++;
    }
    minimap.setMap(game.map, game.fog);
    applyTheme();
    moveTo(false);
    rig.snap();
    hud.toast(enabled ? '🌞 Đã bật Tiên Cảnh Genshin Tươi Sáng!' : '🌙 Đã chuyển về Bản Tối Cũ để so sánh!');
  },
});

window.__vkmt = { renderer, scene, camera: rig.camera, rig, game, carousel, joystick, keyboard, moveInput, hud, quality, sound, save, menu, puzzle, bag, picker, village, npcPanel, mapMenu, pillMenu, kiepMenu, jobMenu, soLongMach, quests, questPanel, trib, goHome, enterMap, runGoldenRuleAudit: () => runGoldenRuleAudit(game.player.model) };

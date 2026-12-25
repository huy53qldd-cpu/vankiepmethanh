import * as THREE from 'three';
import mapsData from '../data/maps.json';
import monstersData from '../data/monsters.json';
import bossesData from '../data/bosses.json';
import mainWeapons from '../data/skills/main_weapons.json';
import elements from '../data/elements.json';
import playerCfg from '../data/player.json';
import rules from '../data/rules.json';
import themes from '../data/themes.json';
import spawning from '../data/spawning.json';
import { generateMaze } from '../map/MazeGen.js';
import { MapView } from '../map/MapView.js';
import { Fog } from '../map/Fog.js';
import { Player } from './Player.js';
import { makeHero } from '../render/hero.js';
import { Monster } from '../ai/Monster.js';
import { BasicAttack } from '../skills/BasicAttack.js';
import { VfxManager } from '../vfx/VfxManager.js';
import { computeDamage, floorDifficulty } from '../combat/damage.js';
import { SealQuest } from './SealQuest.js';
import { BossRoom } from './BossRoom.js';
import { Secrets } from './Secrets.js';
import { Boss } from '../ai/Boss.js';
import { DonCho } from '../ai/DonCho.js';
import { themDonTinhAnh } from '../ai/hanhVi.js';
import { Traps } from '../map/Traps.js';
import { Nav } from '../map/Nav.js';
import { makeRng } from './rng.js';
import { planSpawns, respawnTime } from './SpawnPlan.js';
import { Inventory } from '../items/Inventory.js';
import { BASES, makeStarterLoadout } from '../items/items.js';
import { Realm } from './Realm.js';
import pills from '../data/items/pills.json';
import classes from '../data/classes.json';
import comboData from '../data/combo.json';
import { SubSkill, SUBS } from '../skills/SubSkill.js';
import { napMonPhu } from '../render/mon_phu.js';
import { SubWeaponVisual } from '../render/SubWeaponVisual.js';
import { packBits, unpackBits } from '../save/Save.js';
import { disposeTree } from '../render/disposeTree.js';
import { ShadowAfterimagePool } from '../vfx/ShadowAfterimage.js';
import { CritFlashPool } from '../vfx/CritFlashPool.js';
import { ElementalWakePool } from '../vfx/ElementalWakePool.js';
import { applyTienCanhToTheme, applyTienCanhDecorPass } from '../render/TienCanhPreset.js';
import { ganTachMau } from '../render/tachMau.js';
import { ganKhongKhi, khongKhiCua } from '../render/khongKhi.js';

// Theme của map: kết hợp theme gốc + hành (_byElement) + bản sắc riêng của từng thắng cảnh (_byBiome)
export function themeFor(def) {
  const base = themes[def.theme];
  const mergeLayer = (src, over) => {
    if (!over) return src;
    const out = { ...src };
    for (const [k, v] of Object.entries(over)) {
      out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...src[k], ...v } : v;
    }
    return out;
  };
  let res = mergeLayer(base, themes._byElement?.[def.element]);
  res = mergeLayer(res, themes._byBiome?.[def.biome]);
  return ganTachMau(ganKhongKhi(applyTienCanhToTheme(res, def), def.biome), def.biome);
}

// Ghép mọi phần của một map: mê cung, mây mù, nhân vật, quái, đánh thường, VFX.

const MONSTERS = Object.fromEntries((monstersData.data || monstersData).map((m) => [m.id, themDonTinhAnh(m)]));
const BOSSES = Object.fromEntries(bossesData.data.map((b) => [b.id, b]));
const BORROW = comboData.borrow || {};
const SKILLS = Object.fromEntries((mainWeapons.data || mainWeapons).map((s) => [s.id, s]));

// Bộ đệm tĩnh Zero-GC dùng lại mỗi khung hình cho chia góc vây quanh & tính sát thương (Lỗi #13 PLAN.md)
const _surChasers = [];
const _surAngles = [];
const _surOrder = [];
const _surOpen = new Float64Array(32);
const _defCombatScratch = { armor: 0, magicResist: 0, element: 'kim', armorMul: 1, mrMul: 1, resist: null };

// Thủ lĩnh bầy: quái thường to hơn, nhiều máu hơn, đánh đau hơn (monsters.json: leader)
function leaderOf(id) {
  const def = MONSTERS[id];
  const L = monstersData.leader;
  const big = (v) => v && v * L.scaleMul;
  return {
    ...def,
    name: `${L.prefix} ${def.name}`,
    rank: 'leader',
    scale: big(def.scale),
    radius: big(def.radius),
    front: big(def.front),
    stats: { ...def.stats, hp: def.stats.hp * L.hpMul, atk: def.stats.atk * L.damageMul },
  };
}

// Cự Yêu (Quái Khổng Lồ): thân hình đồ sộ 1.65x, máu dày 4.4x, hạ gục nổ mưa tiền đồng 5x & nguyên liệu Luyện Khí
function giantOf(id) {
  const def = MONSTERS[id];
  const k = rules.fieldBoss.giant;
  const big = (v) => v && +(v * k.size).toFixed(2);
  return {
    ...def,
    name: `Cự Yêu · ${def.name}`,
    rank: 'giant',
    scale: big(def.scale),
    radius: big(def.radius),
    front: big(def.front),
    stats: {
      ...def.stats,
      hp: Math.round(def.stats.hp * k.hp),
      atk: +(def.stats.atk * k.atk).toFixed(2),
      armor: (def.stats.armor || 0) + k.resist,
      magicResist: (def.stats.magicResist || 0) + k.resist,
    },
  };
}

// Yêu Tướng Hộ Đàn (Thủ Lĩnh Nhóm): thống lĩnh bãi săn lớn / gò cao, thưởng đậm Tu Vi & đồ phẩm chất tốt
function partyLeaderOf(id) {
  const def = MONSTERS[id];
  const k = rules.fieldBoss.partyLeader;
  const big = (v) => v && +(v * k.size).toFixed(2);
  return {
    ...def,
    name: `Yêu Tướng · ${def.name}`,
    rank: 'party_leader',
    scale: big(def.scale),
    radius: big(def.radius),
    front: big(def.front),
    stats: {
      ...def.stats,
      hp: Math.round(def.stats.hp * k.hp),
      atk: +(def.stats.atk * k.atk).toFixed(2),
      armor: (def.stats.armor || 0) + k.resist,
      magicResist: (def.stats.magicResist || 0) + k.resist,
    },
  };
}

const UNIQUE_TITLES_BY_BIOME = {
  cuc_phuong: 'Sơn Quân Bạch Hổ Vương',
  suoi_da_bac: 'Thác Bạc Huyền Giao Tinh',
  bach_dang: 'Bạch Đằng Trầm Thiết Tướng',
  hang_con_moong: 'Cổ Động Huyết Thạch Vương',
  trang_an: 'Hàm Rồng Ngọc Giáp Vương',
  deo_hai_van: 'Hải Vân Thiên Ưng Chúa',
  mai_chau: 'Thượng Ngàn Độc Vu Vương',
  dia_dao_cu_chi: 'Xích Thổ Kim Cang Tướng',
  chan_nui_tan_vien: 'Tản Viên Lôi Dực Vương',
  dinh_tan_vien: 'Cửu Tiêu Lôi Đình Yêu Vương',
  bach_hac: 'Tam Giang Hắc Giao Vương',
  bai_boi_chon_lang: 'Phù Sa Cổ Giải Vương',
  bai_dau_to_trang: 'Bạch Tơ Thiên Điệp Chúa',
  thanh_co_loa: 'Cổ Loa Kim Quy Linh Tướng',
  gom_bat_trang: 'Xích Diễm Hỏa Đào Vương',
  de_vo: 'Hồng Hà Cuồng Ngưu Ma',
  dam_da_trach: 'Dạ Trạch Huyền Xà Vương',
  cho_dem_pho_hien: 'Phố Hiến Dạ Minh Vương',
  luc_dau_giang: 'Bình Than Thiết Giáp Vương',
  cua_bien_ngu_tinh: 'Trấn Hải Ngư Tinh Vương',
  dong_van: 'Mã Pì Lèng Dê Đá Vương',
  mu_cang_chai: 'Nghìn Bậc Ốc Gương Vương',
  son_doong: 'Địa Uyên Nhện Rêu Chúa',
  hoang_thanh_hue: 'Mưa Đêm Mối Quỷ Vương',
  cau_vang: 'Vân Hải Báo Mây Vương',
  hoang_sa: 'Sóng Dữ Hải Yêu Vương',
  my_son: 'Tháp Gạch Hỏa Cạp Vương',
  bau_trang: 'Bạch Sa Dông Vương',
  tay_nguyen: 'Đại Ngàn Bò Tót Vương',
  chu_dang_ya: 'Hỏa Sơn Tê Giác Vương',
  truong_sa: 'Rạn Sâu Hải Yêu Vương',
  tra_su: 'Trà Sư Bọ Ngựa Vương',
  than_u_minh: 'U Minh Sói Than Vương',
  cho_noi: 'Bến Đêm Thử Tinh Vương',
  oc_eo: 'Phù Nam Heo Vàng Vương',
  that_son: 'Bảy Núi Gấu Đá Vương',
  vuon_ngai: 'Mộng Cảnh Ngải Vương',
  ba_den: 'Dạ Hành Ba Móng Vương',
  lo_luyen_hon: 'Trấn Lò Hũ Đồng Vương',
  huyet_rong: 'Nghìn Năm Âm Binh Vương',
};

function uniqueBossOf(id, mapDef) {
  const def = MONSTERS[id];
  const k = rules.fieldBoss.unique;
  const big = (v) => v && +(v * k.size).toFixed(2);
  const title =
    UNIQUE_TITLES_BY_BIOME[mapDef?.biome] ||
    (mapDef?.region === 'bien_dao'
      ? 'Đông Hải Huyết Giao Vương'
      : mapDef?.region === 'song_nuoc'
        ? 'Hồng Hà Kim Quy Cổ Yêu'
        : 'Sơn Quân Bạch Hổ Vương');
  return {
    ...def,
    name: title,
    rank: 'unique_boss',
    scale: big(def.scale),
    radius: big(def.radius),
    front: big(def.front),
    stats: {
      ...def.stats,
      hp: Math.round(def.stats.hp * k.hp),
      atk: +(def.stats.atk * k.atk).toFixed(2),
      armor: (def.stats.armor || 0) + k.resist,
      magicResist: (def.stats.magicResist || 0) + k.resist,
      leashRange: Math.max(28, (def.stats.leashRange || 16) * 1.6),
    },
  };
}

export class Game {
  // char: trang bị đã lưu; onSaveChar(trang bị)
  // saved: tiến độ map đã lưu (hoặc null); onSave(mapId, tiến độ); onFinish(giây): bước qua cổng
  constructor({ scene, ui, feel, mapId = 'map_01', deferMap = false, saved = null, char = null, onSaveChar = null, onSave = null, onFinish = null, onStakeBroken = null, onTreasureLore = null }) {
    this.onSave = onSave;
    this.onFinish = onFinish;
    this.onStakeBroken = onStakeBroken;
    this.onTreasureLore = onTreasureLore;
    // root: cảnh chính, giữ nhân vật, VFX, vòng nhắm (dùng suốt game).
    // scene: nhóm riêng của map đang chơi; đổi map thì bỏ cả nhóm (loadMap, unloadMap).
    this.root = scene;
    this.ui = ui;
    this.feel = feel;
    this.vfx = new VfxManager(scene, { quality: 'mid' });
    this.strikes = new DonCho(this); // đòn tròn hẹn giờ của quái và boss

    const initGender = char?.gender === 'nu' ? 'nu' : playerCfg.gender || 'nam';
    this.player = new Player(makeHero(initGender), { ...playerCfg, gender: initGender, name: char?.name || '' });
    this.subVisual = new SubWeaponVisual(
      this.player,
      () => this.sub || (this.player.inventory?.equipped?.vu_khi_phu?.base === 'phu_ngoc_boi' ? 'tt_nb' : null),
    );
    this.critFlashes = new CritFlashPool(scene);
    this.elementalWake = new ElementalWakePool(scene);
    this.afterimages = new ShadowAfterimagePool(scene);
    this.bulletTimeT = 0;
    this.bulletTimeScale = 1;
    this.onCameraPunch = null;
    this.player.onSpawnAfterimage = (op = 0.86) => {
      this.afterimages.spawn(this.player.obj, this.player.model.skin, this.player.attackElement, 0.56, op, this.player.gender);
    };
    this.onDash = () => {
      this.onCameraPunch?.(-1.45, 0.16);
      this.vfx.emitSound('chem', 'charge', this.player.pos);
    };
    this.onPerfectDash = () => {
      const dCfg = playerCfg.dash;
      this.bulletTimeT = dCfg.bulletTimeSec || 0.55;
      this.bulletTimeScale = dCfg.bulletTimeScale || 0.28;
      this.onCameraPunch?.(-2.15, 0.24);
      this.ui.damageNumber(this.player.pos, 0, 'perfect');
      this.vfx.play('len_tang', { element: this.player.attackElement, origin: this.player.pos, radius: 1.15, live: true });
      this.vfx.emitSound('nhat_do', 'burst', this.player.pos);
    };
    // Cảnh giới, tu vi (việc 3.2): chỉ số cộng theo tầng nên phải có trước applyGear
    this.realm = this.player.realm = new Realm(char?.realm);
    this.player.inventory = new Inventory(char, () => {
      this.player.applyGear();
      this.player.baseEmissive = this.player.flashMats.map((m) => m.emissive.clone());
      const wornWeapon = this.player.inventory.equipped.vu_khi_chinh;
      const wornSkill = wornWeapon && BASES[wornWeapon.base]?.weaponSkill;
      if (wornSkill && SKILLS[wornSkill] && wornSkill !== this.weapon) {
        this.weapon = wornSkill;
        this.player.model.setWeapon(BORROW[wornSkill] || wornSkill, wornSkill);
        this.player.onWeaponChanged();
      }
      const wornSub = this.player.inventory.equipped.vu_khi_phu;
      const wornSubSkill = wornSub && BASES[wornSub.base]?.subSkill;
      if (wornSub?.base === 'phu_ngoc_boi') napMonPhu('tt_nb');
      if (wornSubSkill && SUBS[wornSubSkill] && (!this.player.job || SUBS[wornSubSkill].class === this.player.job.id) && wornSubSkill !== this.sub) {
        this.sub = wornSubSkill;
        napMonPhu(this.sub);
        this.subSkill?.reset();
      }
      // Đổi vũ khí khác hành: Gậy thần đổi dạng đòn theo (thiên thạch / gai đất)
      if (this.attack) {
        const skill = this.skillFor(this.weapon);
        if (this.attack.skill !== skill) this.attack.setSkill(skill);
      }
      this.saveChar();
    });
    this.saveChar = () => {
      this.realmDirty = false;
      onSaveChar?.({
        ...this.player.inventory.state(),
        name: this.player.name || '',
        element: this.player.element,
        gender: this.player.gender,
        weapon: this.weapon,
        realm: this.realm.state(),
        job: this.player.job?.id || null,
        sub: this.sub,
      });
    };
    this.player.element = char?.element || playerCfg.element;
    this.player.job = classes.data.find((c) => c.id === char?.job) || null;
    this.player.mp = this.player.maxMp;
    this.player.applyGear();
    this.syncHeroRim();
    scene.add(this.player.obj);
    // Vũ khí Tán tu đang cầm (GDD 4.2); món đã lưu mà chưa có model thì về đoản kiếm
    this.weapon = this.weapons.includes(char?.weapon) ? char.weapon : playerCfg.weapon;
    this.player.model.setWeapon(BORROW[this.weapon] || this.weapon, this.weapon);
    this.player.onWeaponChanged();
    this.attack = new BasicAttack(this.skillFor(this.weapon), this);
    // Vũ khí phụ (việc 3.11): 1 món của nghề, đổi trong menu hoặc qua ô Pháp bảo phụ trong Túi đồ
    this.sub = SUBS[char?.sub] && SUBS[char.sub].class === this.player.job?.id ? char.sub : this.subs[0] || null;
    this.subSkill = new SubSkill(this);
    napMonPhu(this.sub || 'tt_nb');
    this.ensureStarterGear(false);

    // Vòng đỏ cam dưới chân quái đang được tự nhắm (GDD 9.2)
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1, 32),
      new THREE.MeshBasicMaterial({
        color: elements.targetRingColor,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.renderOrder = 30;
    this.targetRing.visible = false;
    scene.add(this.targetRing);

    this.monsters = [];
    if (!deferMap) return void this.loadMap(mapId, saved);
    // Mở game thẳng vào màn chọn nhân vật: hình của map còn tải ngầm, main.js gọi loadMap sau.
    // Chưa có world thì main.js không chạy phần nào của trận đấu.
    this.world = null;
    this.scene = scene;
    this.mapDef = (mapsData.data || mapsData).find((m) => m.id === mapId);
    this.mapElement = this.mapDef.element;
    this.theme = themeFor(this.mapDef);
  }

  // Dựng một map (GDD 2.1): mê cung, mây mù, quái, ấn triện, phòng boss, bẫy, kho báu.
  // Ảnh tường và sàn của theme phải nạp trước (loadBricks).
  loadMap(mapId, saved = null) {
    const steps = this.loadSteps(mapId, saved);
    while (!steps.next().done);
  }

  // Như loadMap nhưng chia nhỏ: mỗi lần yield trả về phần đã xong (0..1), để màn chuyển tầng vẽ kịp thanh tải.
  // this.world chỉ có giá trị khi dựng xong hẳn, trước đó main.js không chạy trận đấu.
  *loadSteps(mapId, saved = null) {
    if (this.world) this.unloadMap();
    yield 0.05;
    this.mapDef = (mapsData.data || mapsData).find((m) => m.id === mapId);
    if (!this.mapDef) throw new Error(`Không có map ${mapId} trong maps.json`);
    this.mapElement = this.mapDef.element;
    this.theme = themeFor(this.mapDef);
    this.vfx.setWarningColor(this.theme.tachMau?.baoDon);
    this.syncHeroRim();
    const world = new THREE.Group();
    world.name = mapId;
    this.scene = world;

    const L = this.mapDef.layout;
    this.maze = generateMaze(this.mapDef.seed, L);
    this.rng = this.maze.rng;
    yield 0.12;
    this.map = new MapView(world, this.maze, L, this.theme, this.mapDef);
    yield 0.5;
    applyTienCanhDecorPass(this.map.group, this.theme, this.maze.landmarkCenter);
    this.fog = new Fog(world, this.map, L, this.theme.mist, this.theme.cloudAlpha ?? 1);
    this.nav = new Nav(this.map);
    yield 0.58;

    this.monsters = [];
    this.surroundRef = 0;
    this.time = 0;
    this.deadT = 0;
    this.finished = false;
    this.elitePlan = this.planElites();
    this.spawnPlan = this.planSpawns();
    this.quest = new SealQuest(this);
    this.bossRoom = new BossRoom(this);
    this.placeSecrets();
    // Bố cục map đã đổi so với lúc lưu thì chơi lại map từ đầu (trang bị vẫn giữ)
    this.layoutKey = [
      this.mapDef.seed,
      L.generator || 'grid',
      L.mazeW || L.valleyW || 0,
      L.mazeH || L.valleyH || 0,
      ...L.nodes,
      L.corridorTiles,
      L.wallTiles,
      ...(L.rooms || []),
      L.loopChance,
      ...Object.values(khongKhiCua(this.mapDef.biome)?.boCuc || {}),
    ].join('x');
    this.applyProgress(saved?.layout === this.layoutKey ? saved : {});
    yield 0.64;
    for (const k of this.runSteps()) yield 0.64 + k * 0.36;
    this.root.add(world);
    this.world = world;
  }

  // Bỏ map đang chơi, trả lại hết bộ nhớ GPU của nó (trước khi sang map khác)
  unloadMap() {
    this.save();
    for (const m of this.monsters) m.dispose();
    this.monsters = [];
    this.strikes.clear();
    this.attack.reset();
    this.subSkill?.reset();
    this.vfx.clear();
    this.elementalWake?.clear();
    this.ui.clearBars();
    this.targetRing.visible = false;
    this.traps?.dispose();
    this.fog.dispose();
    this.map.dispose();
    this.root.remove(this.world);
    disposeTree(this.world);
    this.world = null;
  }

  // Tán tu: 3 vũ khí có model; đã có nghề: 3 vũ khí chính của nghề (việc 3.10, model mượn tạm theo combo.json borrow)
  get weapons() {
    const job = this.player.job;
    if (!job) return this.player.model.weapons.filter((id) => SKILLS[id]?.class === 'tan_tu');
    return Object.values(SKILLS).filter((s) => s.class === job.id && s.shape.type !== 'ground_instant').map((s) => s.id);
  }

  get subs() {
    const job = this.player.job;
    return job ? Object.values(SUBS).filter((s) => s.class === job.id).map((s) => s.id) : [];
  }

  setSub(id) {
    this.sub = id;
    if (id && this.player.inventory?.equipped?.vu_khi_phu) {
      const matchBase = Object.values(BASES).find((b) => b.slot === 'vu_khi_phu' && b.subSkill === id);
      if (matchBase) {
        this.player.inventory.equipped.vu_khi_phu.base = matchBase.id;
        this.player.inventory.equipped.vu_khi_phu.element = this.player.element;
        this.player.applyGear();
        this.player.baseEmissive = this.player.flashMats.map((m) => m.emissive.clone());
      }
    }
    napMonPhu(id);
    this.subSkill.reset();
    this.saveChar();
  }

  // Bảo đảm nhân vật Cấp 1 luôn khoác đúng bộ trang bị Tân Thủ mộc mạc (áo vải thô, giày cỏ, vũ khí tân thủ)
  ensureStarterGear(replaceStarter = false) {
    const eq = this.player.inventory?.equipped;
    if (!eq) return;
    const starter = makeStarterLoadout({
      weaponSkill: this.weapon,
      subSkill: this.sub,
      jobId: this.player.job?.id || null,
      element: this.player.element,
    });
    let changed = false;
    for (const [slot, item] of Object.entries(starter)) {
      if (!eq[slot] || (replaceStarter && eq[slot].starter && (eq[slot].upgrade || 0) === 0)) {
        eq[slot] = item;
        changed = true;
      }
    }
    if (changed) {
      this.player.applyGear();
      this.player.baseEmissive = this.player.flashMats.map((m) => m.emissive.clone());
    }
  }

  // Nút skill vũ khí phụ; moveDir: hướng joystick (Bùa)
  useSub(moveDir) {
    if (this.player.dead || this.finished) return false;
    return this.subSkill.use(moveDir);
  }

  // Gậy thần của mệnh Thổ là gai đá trồi dưới chân (GDD 5.2)
  skillFor(id) {
    if (id === 'ps_gt' && this.player.attackElement === 'tho' && SKILLS.ps_gt_t) return SKILLS.ps_gt_t;
    return SKILLS[id];
  }

  get weaponName() {
    return SKILLS[this.weapon].name;
  }

  setWeapon(id) {
    this.weapon = id;
    if (this.player.inventory?.equipped?.vu_khi_chinh) {
      const matchBase = Object.values(BASES).find((b) => b.weaponSkill === id);
      if (matchBase) {
        this.player.inventory.equipped.vu_khi_chinh.base = matchBase.id;
        this.player.inventory.equipped.vu_khi_chinh.element = this.player.element;
        this.player.applyGear();
      }
    }
    this.player.model.setWeapon(BORROW[id] || id, id);
    this.player.onWeaponChanged();
    this.attack.setSkill(this.skillFor(id));
    this.saveChar();
  }

  setPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 16);
    if (!clean) return;
    this.player.name = clean;
    this.ui.setHeroIdentity?.(this.player.name, this.player.element, this.player.job?.name || '');
    this.saveChar();
  }

  // home: đang ở làng thì dùng viền theo hành như cũ
  syncHeroRim(home = false) {
    const pal = elements.palettes[this.player?.element] || elements.palettes.kim;
    const v = home ? null : this.theme?.tachMau?.vienHero; // map có tách màu: viền ngọc trai cố định, không theo hành
    this.player?.model?.setRimLight?.(v?.mau || pal.primary, v?.manh ?? 0.44);
  }

  // Áp dụng đồng bộ Tên + Giới tính + Ngũ hành + Nghề + Vũ khí chính 3D + Pháp bảo phụ 3D từ Đài Thần Binh 3D
  applyArsenalLoadout({ name, gender, element, jobId, weaponId, subId }) {
    if (name && String(name).trim()) {
      this.player.name = String(name).trim().slice(0, 16);
    }
    if (gender && gender !== this.player.gender) this.player.setGender(gender);
    if (element) {
      this.player.element = element;
      if (this.player.inventory?.equipped?.vu_khi_chinh) {
        this.player.inventory.equipped.vu_khi_chinh.element = element;
      }
      if (this.player.inventory?.equipped?.vu_khi_phu) {
        this.player.inventory.equipped.vu_khi_phu.element = element;
      }
    }
    this.player.job = jobId ? classes.data.find((c) => c.id === jobId) || null : null;
    const targetSub = subId && SUBS[subId] && SUBS[subId].class === this.player.job?.id ? subId : this.subs[0] || null;
    this.sub = targetSub;
    napMonPhu(this.sub || 'tt_nb');
    this.subSkill.reset();
    const targetWeapon = weaponId && SKILLS[weaponId] ? weaponId : this.weapons[0];
    this.weapon = targetWeapon;
    this.ensureStarterGear(true);
    this.setWeapon(targetWeapon);
    if (this.sub) this.setSub(this.sub);
    this.player.applyGear();
    this.player.baseEmissive = this.player.flashMats.map((m) => m.emissive.clone());
    this.syncHeroRim();
    this.player.mp = this.player.maxMp;
    this.player.hp = this.player.maxHp;
    this.ui.setHeroIdentity?.(this.player.name, this.player.element, this.player.job?.name || '');
    this.saveChar();
  }

  // Bẫy, trống đồng, kho báu: vị trí cố định theo seed. Trống và kho báu nằm ở đường cụt.
  placeSecrets() {
    const rng = makeRng(this.mapDef.seed + 77);
    const { map, maze } = this;
    const reach = (this.mapDef.layout.corridorTiles / 2 + 0.5) * map.ts;
    const nodes = maze.corridorNodes.map((n) => {
      const [x, z] = n.center;
      const ox = !map.isWallAt(x + reach, z) + !map.isWallAt(x - reach, z);
      const oz = !map.isWallAt(x, z + reach) + !map.isWallAt(x, z - reach);
      return { x, z, dist: n.dist, ox, oz, isAlcove: !!n.isAlcove };
    });
    const far = (list, min) => (n) => list.every((o) => Math.hypot(o.x - n.x, o.z - n.z) >= min);
    const taken = [];
    const take = (list) => {
      const n = list.find(far(taken, 16)) || list[0] || nodes[nodes.length - 1];
      taken.push(n);
      return n;
    };
    const ends = rng.shuffle(nodes.filter((n) => (n.isAlcove || n.ox + n.oz === 1) && n.dist >= 4));
    const halls = rng.shuffle(nodes.filter((n) => n.dist >= 3 && ((n.ox === 2 && n.oz === 0) || (n.ox === 0 && n.oz === 2))));
    const drum = take(ends.length ? ends : halls);
    const jar = take(ends.filter((n) => n !== drum));
    // Trống ở gần chỗ xuất phát hơn, giải xong thì kho báu nằm trên đường đi tiếp
    const [first, second] = drum.dist <= jar.dist ? [drum, jar] : [jar, drum];
    this.secrets = new Secrets(this, first, second);
    const t = this.mapDef.traps;
    const count = rng.int(t.count[0], t.count[1]);
    const spots = [];
    for (const n of halls) {
      if (spots.length >= count) break;
      if (!far(taken, 6)(n) || !far(spots, 12)(n)) continue;
      spots.push({ x: n.x, z: n.z, axis: n.ox === 2 ? 'z' : 'x' }); // xếp ngang lối đi
    }
    this.traps = new Traps(this, t, spots);
  }

  // Tiến độ được GIỮ khi chết và khi đóng game (GDD 2.3)
  progress() {
    return {
      layout: this.layoutKey,
      ...this.quest.state(),
      bossDown: this.bossRoom.down,
      solved: this.secrets.solved,
      opened: this.secrets.opened,
      explored: packBits(this.fog.explored),
    };
  }

  applyProgress(s) {
    this.quest.apply(s);
    this.bossRoom.down = !!s.bossDown;
    this.secrets.apply(s);
    if (s.explored) {
      unpackBits(s.explored, this.fog.explored);
      this.fog.refresh();
    } else this.fog.reset();
  }

  setElement(element) {
    this.player.element = element;
    // Đồng bộ luôn hành của vũ khí đang cầm trên tay khi đổi hành để nhát chém mang đúng 100% nguyên tố vừa chọn!
    if (this.player.inventory?.equipped?.vu_khi_chinh) {
      this.player.inventory.equipped.vu_khi_chinh.element = element;
    }
    this.player.applyGear();
    this.syncHeroRim();
    this.attack.setSkill(this.skillFor(this.weapon)); // Gậy thần đổi dạng theo hành
    this.saveChar();
  }

  setGender(gender) {
    this.player.setGender(gender);
    this.saveChar();
  }

  save() {
    if (this.realmDirty) this.saveChar();
    if (this.onSave && this.secrets && !this.finished) this.onSave(this.mapDef.id, this.progress());
  }

  // Chơi lại map từ con số 0 (nút trong menu, hoặc sau khi qua map)
  resetProgress() {
    this.finished = false;
    this.applyProgress({});
    this.onMapReset?.(this.mapDef);
    this.startRun();
    this.save();
  }

  // Đo FPS (GDD 13: đánh nhau với 15 quái): luôn giữ đủ count con quanh nhân vật, không mất máu
  startBenchmark(count) {
    this.startRun();
    this.benchmarking = count;
    this.ui.autoAttack = true;
  }

  stopBenchmark() {
    this.benchmarking = 0;
    this.ui.autoAttack = false;
    this.startRun();
  }

  keepBenchmark() {
    const p = this.player.pos;
    let n = 0;
    for (const m of this.monsters) if (!m.dead && m.aggro) n++;
    const minBenchHp = Math.max(120, Math.round(this.player.atk * 16));
    let spawnedThisFrame = 0;
    for (; n < this.benchmarking && spawnedThisFrame < 4; n++, spawnedThisFrame++) {
      const a = Math.random() * Math.PI * 2;
      const d = 3 + Math.random() * 2.5;
      const m = this.spawnMonster(this.rng.pick(this.mapDef.monsters.pool), p.x + Math.cos(a) * d, p.z + Math.sin(a) * d);
      m.aggro = true;
      if (m.maxHp < minBenchHp) m.maxHp = m.hp = minBenchHp;
    }
  }

  // Cộng tu vi khi hạ quái, tinh anh, boss (gọi từ SealQuest.dropLoot). Lưu khi lên tầng, còn lại lưu cùng tiến độ map
  gainExp(source) {
    this.addExp(this.realm.expFor(source, this.mapDef.index, this.spawnPlan.length));
  }

  // Tu vi thưởng nhiệm vụ
  gainExpUnits(units, mapIndex) {
    this.addExp(this.realm.expUnits(units, mapIndex));
  }

  addExp(v) {
    if (!v) return;
    const up = this.realm.gain(v);
    this.ui.setRealm(this.realm);
    this.realmDirty = true;
    if (!up) return;
    this.player.applyGear();
    this.player.hp = this.player.maxHp; // lên tầng thì hồi đầy máu
    this.ui.toast(`Tu vi tăng: ${this.realm.name}`);
    this.vfx.play('len_tang', { element: this.player.element, origin: this.player.pos, radius: 1.45, live: true });
    this.vfx.emitSound('len_tang', 'burst', this.player.pos);
    this.saveChar();
  }

  // Uống Mật ong rừng (việc 3.7, pills.json): tăng tốc đánh một lúc, có hồi
  usePill(id = 'mat_ong_rung') {
    const def = pills[id];
    const inv = this.player.inventory;
    if (this.player.dead || this.pillWait > 0 || inv.count(id) <= 0) return false;
    inv.addPill(id, -1);
    this.pillWait = def.cooldown;
    this.pillOn = def.buff.seconds;
    this.player.buffSpeed = def.buff.attackSpeed;
    this.ui.toast(`${def.name}: tốc đánh +${Math.round(def.buff.attackSpeed * 100)}% trong ${def.buff.seconds} giây`);
    if (this.pillVfx) this.vfx.release(this.pillVfx);
    this.pillVfx = this.vfx.play('uong_mat_ong', {
      element: this.player.element,
      origin: this.player.pos,
      live: true,
      timing: { charge: 120, burst: def.buff.seconds * 1000, fade: 260 },
    });
    this.vfx.emitSound('nhat_do', 'burst', this.player.pos);
    return true;
  }

  // Bình MP (việc 3.11): hồi tức thì % MP tối đa, có hồi chiêu
  useMpot(id = 'nuoc_gieng_ngoc') {
    const def = pills[id];
    const p = this.player;
    if (p.dead || !p.maxMp || this.mpotWait > 0 || p.inventory.count(id) <= 0) return false;
    p.inventory.addPill(id, -1);
    p.mp = Math.min(p.maxMp, p.mp + p.maxMp * def.restore);
    if (def.over) p.mpOver = { perSecond: def.over.perSecond, t: def.over.seconds };
    this.mpotWait = def.cooldown;
    this.vfx.play('hoi_linh_luc', { element: 'thuy', origin: p.pos, live: true });
    this.vfx.emitSound('nhat_do', 'burst', p.pos);
    return true;
  }

  // Hồi Nguyên Đan (thưởng nhiệm vụ, không bán): hồi dần một phần máu, có hồi chiêu
  useHpPill(id = 'hoi_nguyen_dan') {
    const def = pills[id];
    const p = this.player;
    if (p.dead || this.hpWait > 0 || p.hp >= p.maxHp || p.inventory.count(id) <= 0) return false;
    p.inventory.addPill(id, -1);
    this.hpWait = def.cooldown;
    this.hpOn = def.heal.seconds;
    this.vfx.play('hoi_linh_luc', { element: 'moc', origin: p.pos, live: true });
    this.vfx.emitSound('nhat_do', 'burst', p.pos);
    return true;
  }

  updatePills(dt) {
    if (this.hpWait > 0) this.hpWait -= dt;
    if (this.hpOn > 0 && !this.player.dead) {
      const { heal } = pills.hoi_nguyen_dan;
      const t = Math.min(dt, this.hpOn);
      this.hpOn -= t;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + (this.player.maxHp * heal.ratio * t) / heal.seconds);
    }
    this.ui.setHpPill(this.player.inventory.count('hoi_nguyen_dan'), this.hpWait || 0);
    if (this.mpotWait > 0) this.mpotWait -= dt;
    const sk = this.subSkill;
    this.ui.setSkill(sk.skill, sk.cost, sk.cd, this.player.mp >= sk.cost, sk.bamLai);
    this.ui.setMpot(this.player.inventory.count('nuoc_gieng_ngoc'), this.mpotWait || 0, this.player.maxMp > 0);
    if (this.pillWait > 0) this.pillWait -= dt;
    if (this.pillOn > 0 && (this.pillOn -= dt) <= 0) {
      this.player.buffSpeed = 0;
      if (this.pillVfx) {
        this.vfx.release(this.pillVfx);
        this.pillVfx = null;
      }
    }
    this.ui.setPill(this.player.inventory.count('mat_ong_rung'), this.pillWait || 0, this.pillOn || 0);
    this.ui.setDash?.(this.player.dashCharges, this.player.dashCfg.maxCharges, this.player.dashCdT, this.player.dashCfg.cooldown);
    this.player.updateMp(dt);
  }

  // Nguyên liệu vùng rơi từ tinh anh, boss (pills.json: drop); bỏ vào túi luôn
  dropMaterials(source) {
    for (const [id, def] of Object.entries(pills)) {
      if (def.kind === 'mp') this.dropMpot(id, def, source);
      if (def.kind !== 'material' || def.region !== this.mapDef.region) continue;
      if (Math.random() >= (def.drop?.[source] || 0)) continue;
      this.player.inventory.addPill(id);
      this.ui.toast(`Nhặt được ${def.name} (có ${this.player.inventory.count(id)})`);
    }
  }

  // Tinh anh rơi thêm bình MP (GDD 2.6), không vượt số mang tối đa
  dropMpot(id, def, source) {
    const range = def.drop?.[source];
    if (!range || !this.player.maxMp) return;
    const inv = this.player.inventory;
    const n = Math.min(range[0] + Math.floor(Math.random() * (range[1] - range[0] + 1)), def.carry - inv.count(id));
    if (n <= 0) return;
    inv.addPill(id, n);
    this.ui.toast(`Nhặt được ${n} bình ${def.name} (có ${inv.count(id)}/${def.carry})`);
  }

  // Chọn nghề khi lên Tụ Khí (việc 3.9): đầy MP ngay
  setJob(id) {
    this.player.job = classes.data.find((c) => c.id === id) || null;
    this.player.mp = this.player.maxMp;
    this.player.applyGear();
    this.sub = this.subs[0] || null;
    napMonPhu(this.sub);
    this.setWeapon(this.weapons[0]);
  }

  finishMap() {
    this.finished = true;
    if (this.onFinish) this.onFinish(this.time);
  }

  // Đường cong độ khó không lạm phát xuyên suốt 50 Map chuẩn LMHT (progression_50maps.json)
  harder(def) {
    const fd = floorDifficulty(this.mapDef?.index || 1);
    if (fd.hp === 1 && fd.atk === 1 && fd.defAdd === 0) return def;
    const baseArmor = def.stats.armor || 0;
    const baseMr = def.stats.magicResist || 0;
    const armorWeight = baseArmor >= baseMr ? 1.0 : 0.45;
    const mrWeight = baseMr >= baseArmor ? 1.0 : 0.45;
    return {
      ...def,
      stats: {
        ...def.stats,
        hp: Math.max(1, Math.round(def.stats.hp * fd.hp)),
        atk: +(def.stats.atk * fd.atk).toFixed(2),
        armor: +(baseArmor + fd.defAdd * armorWeight).toFixed(1),
        magicResist: +(baseMr + fd.defAdd * mrWeight).toFixed(1),
      },
    };
  }

  spawnMonster(id, x, z, opts) {
    const rawDef = opts?.uniqueBoss
      ? uniqueBossOf(id, this.mapDef)
      : opts?.giant
        ? giantOf(id)
        : opts?.partyLeader
          ? partyLeaderOf(id)
          : opts?.leader
            ? leaderOf(id)
            : MONSTERS[id];
    const def = this.harder(rawDef);
    const element = def.element === 'map' ? this.mapElement : def.element;
    const m = new Monster(def, element, new THREE.Vector3(x, 0, z), this, opts);
    m.settle();
    if (this.map.heightAt) m.pos.y = this.map.heightAt(m.pos.x, m.pos.z);
    m.home.copy(m.pos);
    this.monsters.push(m);
    return m;
  }

  spawnBoss() {
    const r = this.bossRoom;
    const def = this.harder(BOSSES[this.mapDef.boss]);
    const element = def.element === 'map' ? this.mapElement : def.element;
    r.boss = new Boss(def, element, (r.guardPos || r.center).clone(), this, r.rect, r.faceDir);
    this.monsters.push(r.boss);
  }

  // Tinh anh: mỗi con giữ một phòng thường (không có nhóm quái trong phòng đó). Vị trí cố định theo seed.
  planElites() {
    const e = this.mapDef.elites;
    const rooms = this.rng.shuffle(this.maze.rooms.filter((r) => r.kind === 'normal'));
    const spots = rooms.map((r) => ({ room: r, c: r.center }));
    for (const n of this.maze.corridorNodes) if (spots.length < e.count && n.dist >= 8) spots.push({ c: n.center });
    return spots.slice(0, e.count).map((s) => ({ id: this.rng.pick(e.pool), x: s.c[0], z: s.c[1], room: s.room }));
  }

  // Quái thường còn được ra đòn không (maps.json: attackers), để cả bầy không đánh cùng một lúc
  canAttack(m) {
    const kind = (x) => (x.def.ai === 'ranged_caster' ? 'ranged' : 'melee');
    const max = this.mapDef.monsters.attackers[kind(m)];
    let n = 0;
    for (const o of this.monsters) if (o.common && !o.dead && (o.state === 'windup' || o.state === 'lunge') && kind(o) === kind(m)) n++;
    return n < max;
  }

  // Rải quái theo seed: quái lẻ, tốp nhỏ, bãi có thủ lĩnh (SpawnPlan.js, spawning.json)
  planSpawns() {
    const ok = this.mapDef.monsters.pool.filter((id) => !!MONSTERS[id]);
    const pool = ok.length ? ok : ['quai_ho_xam', 'quai_tinh_linh_cay'];
    const far = pool.filter((id) => MONSTERS[id].ai === 'ranged_caster');
    const near = pool.filter((id) => !far.includes(id));
    return planSpawns({
      maze: this.maze,
      monsters: this.mapDef.monsters,
      mapIndex: this.mapDef.index,
      elites: this.elitePlan,
      rng: this.rng,
      near: near.length ? near : far,
      far: far.length ? far : near,
    });
  }

  // Gọi con quái của một chỗ trong spawnPlan ra
  spawnSlot(s) {
    let pack = null;
    if (s.pack !== undefined) {
      pack = this.packs[s.pack] ||= [];
      for (let i = pack.length - 1; i >= 0; i--) if (pack[i].dead) pack.splice(i, 1);
    }
    const m = this.spawnMonster(s.id, s.x, s.z, { pack, slot: s, leader: s.leader, giant: s.giant, partyLeader: s.partyLeader });
    pack?.push(m);
    return m;
  }

  // Quái đã hạ mọc lại sau một lúc, khi người chơi đã đi khỏi (như bãi luyện công Võ Lâm)
  updateRespawn(dt) {
    if (this.finished || this.benchmarking || !this.respawnQueue.length) return;
    this.respawnT += dt;
    if (this.respawnT < spawning.respawn.tick) return;
    this.respawnT = 0;
    const p = this.player.pos;
    let n = spawning.respawn.perTick;
    for (let i = 0; i < this.respawnQueue.length && n > 0; i++) {
      const q = this.respawnQueue[i];
      if (q.at > this.time || Math.hypot(q.s.x - p.x, q.s.z - p.z) < spawning.respawn.minDistance) continue;
      this.respawnQueue.splice(i--, 1);
      this.spawnSlot(q.s);
      n--;
    }
  }

  // Mọi quái chết trong mê trận đều qua đây (gọi từ Monster.die)
  onMonsterDown(m) {
    if (this.benchmarking) return;
    const wait = m.slot ? respawnTime(m.slot) : 0;
    if (wait) this.respawnQueue.push({ s: m.slot, at: this.time + wait });
    if (!m.summoned) this.onQuestKill?.(m, this.mapDef);
  }

  // Khi người chơi đang săn quái ngoài đồng/rừng: tỷ lệ trồi lên Cự Yêu bất ngờ & tích cơ duyên triệu xuất Đại Yêu Duy Nhất Toàn Vùng!
  onFieldMonsterKilled(deadMob) {
    if (this.finished || this.player.dead || this.benchmarking) return;
    this.uniqueKillProgress = (this.uniqueKillProgress || 0) + 1;

    // 1) 8% cơ hội Cự Yêu (Quái Khổng Lồ) bất ngờ trồi lên khi hạ quái thường (tối đa 3 lần kỳ biến mỗi lượt)
    if (!deadMob.specialRank && (this.dynamicGiantsSpawned || 0) < rules.fieldBoss.giantSurpriseMax && Math.random() < rules.fieldBoss.giantSurpriseChance) {
      this.dynamicGiantsSpawned = (this.dynamicGiantsSpawned || 0) + 1;
      const ang = Math.random() * Math.PI * 2;
      const gx = deadMob.pos.x + Math.cos(ang) * 3.2;
      const gz = deadMob.pos.z + Math.sin(ang) * 3.2;
      if (!this.map.isWallAt(gx, gz)) {
        const gMob = this.spawnMonster(deadMob.def.id, gx, gz, { giant: true });
        gMob.aggro = true;
        this.vfx.play('len_tang', { element: this.mapElement, origin: gMob.pos, radius: 1.5, live: true });
        this.ui.toast(`🔥 Kỳ biến bãi săn: ${gMob.def.name} khổng lồ vừa hiện thân!`, 3.4);
      }
    }

    // 2) Đủ 14 quái bị hạ trên bản đồ -> Đại Yêu Duy Nhất Toàn Vùng giáng thế kèm thông báo chấn động khắp cõi!
    if (!this.uniqueBossSpawned && this.uniqueKillProgress >= rules.fieldBoss.uniqueKills) {
      this.spawnUniqueWorldBossNow();
    }
  }

  spawnUniqueWorldBossNow() {
    if (this.uniqueBossSpawned) return null;
    this.uniqueBossSpawned = true;
    const pool = (this.mapDef.monsters?.pool || []).filter((id) => !!MONSTERS[id]);
    const baseId = pool[0] || 'quai_m1_manh_ho';
    const p = this.player.pos;

    // Chọn trảng rộng / gò cao gần người chơi (khoảng 18m..46m) để người chơi thấy trên Minimap và chạy tới săn ngay
    const candidates = [
      ...this.maze.rooms.filter((r) => r.kind === 'normal').map((r) => r.center),
      ...this.maze.corridorNodes.map((n) => n.center),
    ];
    let best = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(c[0] - p.x, c[1] - p.z);
      if (d < 14) continue;
      const score = Math.abs(d - 28);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    const [ux, uz] = best || [p.x + 12, p.z - 12];
    const uMob = this.spawnMonster(baseId, ux, uz, { uniqueBoss: true });
    this.uniqueWorldBoss = uMob;

    const dx = uMob.pos.x - p.x;
    const dz = uMob.pos.z - p.z;
    const dirLabel =
      Math.abs(dx) < 8
        ? dz < 0
          ? 'phía Bắc'
          : 'phía Nam'
        : Math.abs(dz) < 8
          ? dx > 0
            ? 'phía Đông'
            : 'phía Tây'
          : dz < 0
            ? dx > 0
              ? 'Đông Bắc'
              : 'Tây Bắc'
            : dx > 0
              ? 'Đông Nam'
              : 'Tây Nam';

    this.vfx.play('len_tang', { element: 'hoa', origin: uMob.pos, radius: 2.1, live: true });
    this.vfx.emitSound('len_tang', 'burst', p);
    this.vfx.shake(0.24);
    this.ui.announceWorldEvent?.(
      '⚡ ĐẠI YÊU XUẤT THẾ TOÀN VÙNG ⚡',
      `${uMob.def.name} vừa giáng lâm tại bãi săn hướng ${dirLabel} — Dấu Hoàng Kim đã hiện trên Bản Đồ!`,
      'crimson',
    );
    return uMob;
  }

  // Bắt đầu (hoặc chơi lại) map. Bố cục giữ nguyên theo seed; quái hồi lại (GDD 2.3).
  startRun() {
    for (const _ of this.runSteps());
  }

  *runSteps() {
    for (const m of this.monsters) m.dispose();
    this.monsters = [];
    this.strikes.clear();
    this.attack.reset();
    this.subSkill?.reset();
    this.vfx.clear();
    this.elementalWake?.clear();
    this.ui.clearBars();
    this.packs = [];
    this.hpOn = 0;
    this.respawnQueue = [];
    this.respawnT = 0;
    for (let i = 0; i < this.spawnPlan.length; i++) {
      this.spawnSlot(this.spawnPlan[i]);
      if (i % 10 === 9) yield (i / this.spawnPlan.length) * 0.85;
    }
    this.uniqueKillProgress = 0;
    this.dynamicGiantsSpawned = 0;
    this.uniqueBossSpawned = false;
    this.uniqueWorldBoss = null;
    const affixes = this.quest.rollAffixes(this.elitePlan.length);
    this.elitePlan.forEach((s, index) => {
      if (!this.quest.downed.has(index)) this.spawnMonster(s.id, s.x, s.z, { affix: affixes[index], group: { index, alive: 0 } });
    });
    yield 0.9;
    this.bossRoom.restart();
    if (!this.bossRoom.down) this.spawnBoss();
    this.traps.reset();
    const [sx, sz] = this.maze.startRoom.center;
    this.player.mapBoostMul = 1;
    this.player.applyGear();
    // Hộ Mạch Long Khí chỉ hỗ trợ khi người chơi nhảy cóc từ Menu sang tầng cao hơn cấp hiện tại để xem trước map
    if (this.mapDef.index > this.player.level + 2) {
      const fd = floorDifficulty(this.mapDef.index);
      const needScale = Math.max(1, fd.hp * 0.78);
      const curRatio = this.player.maxHp / ((this.player.cfg.maxHp || 100) * (this.player.job?.stats?.hpMul || 1));
      if (curRatio < needScale) {
        this.player.mapBoostMul = needScale / Math.max(1, curRatio);
        this.player.applyGear();
      }
    }
    this.player.reset(sx, sz, this.map.heightAt ? this.map.heightAt(sx, sz) : 0);
    this.time = 0;
    this.deadT = 0;
    this.runKills = 0;
    this.lostCoins = 0;
    this.deathShown = false;
    this.ui.showDeath(false);
    this.fog.reveal(sx, sz);
    this.save();
  }

  damagePlayer(monster, atk) {
    if (this.player.invulnerable || Math.random() < (this.player.gear?.dodge || 0)) {
      this.ui.damageNumber(this.player.pos, 0, 'dodge');
      return;
    }
    const pc = this.player.combat;
    _defCombatScratch.armor = pc.armor;
    _defCombatScratch.magicResist = pc.magicResist;
    _defCombatScratch.element = this.player.element;
    _defCombatScratch.armorMul = pc.armorMul ?? 1;
    _defCombatScratch.mrMul = pc.mrMul ?? 1;
    _defCombatScratch.resist = pc.resist || null;
    const { amount } = computeDamage(
      { atk: monster.stats.atk * monster.damageMul, element: monster.element },
      atk.damageCoef,
      atk.damageType,
      _defCombatScratch, // bị đánh thì tính theo mệnh nhân vật (Zero-GC)
    );
    this.hurtPlayer(amount, this.feel.hurtShake);
  }

  hurtPlayer(amount, shake) {
    if (this.player.dead || this.benchmarking || this.player.invulnerable) return;
    // Khiên đồng: giảm thẳng sát thương nhận vào, nhớ phần đã đỡ để lúc khiên nổ trả lại (SubSkill.noKhien)
    const khien = this.player.guard;
    if (khien?.giam) {
      const do_ = amount * khien.giam;
      khien.daDo += do_;
      amount -= do_;
      if (khien.vfx) this.vfx.retrigger(khien.vfx);
    }
    // Pháp sư "Linh lực hộ thể" (GDD 4.4): MP đỡ một phần sát thương, tắt khi MP dưới 25%
    const t = this.player.job?.trait;
    if (t?.shield && this.player.mp >= this.player.maxMp * t.offBelow) {
      const cover = Math.min(amount * (t.shield[this.realm.realm] || 0), this.player.mp / t.mpPerDamage);
      this.player.mp -= cover * t.mpPerDamage;
      amount -= cover;
    }
    this.player.takeDamage(amount);
    this.ui.damageNumber(this.player.pos, amount, 'hurt');
    this.vfx.emitSound(this.player.dead ? 'nguoi_choi_chet' : 'trung_don', 'burst', this.player.pos);
    if (shake) this.vfx.shake(shake);
    if (this.player.dead) this.lostCoins = this.player.inventory.loseCoins(); // GDD 2.3
  }

  // La bàn chỉ tới cửa kết giới; cửa mở rồi thì chỉ vào giữa phòng boss
  get bossTarget() {
    return this.quest.gateOpen ? this.maze.bossRoom.center : this.maze.bossGate.center;
  }

  update(dt, input, camera) {
    // Khựng hình: mô phỏng dừng, chỉ tia trúng đòn / quái chết / rung màn hình vẫn chạy; cảnh báo quái dừng theo quái
    const simDt = this.vfx.consumeHitStop(dt);
    if (simDt === 0) {
      this.vfx.update(0, dt);
      this.critFlashes.update(dt, camera);
      this.elementalWake.update(dt * 0.55, camera, this.vfx.quality, null);
    }
    this.fog.update(dt);
    this.map.update(dt, this);
    if (simDt === 0) return;
    this.time += simDt;
    if (this.bulletTimeT > 0) {
      this.bulletTimeT = Math.max(0, this.bulletTimeT - dt);
    }
    const mobDt = this.bulletTimeT > 0 ? simDt * this.bulletTimeScale : simDt;

    this.player.update(simDt, input, camera, this.map);
    this.subVisual.update(simDt);
    this.critFlashes.update(dt, camera);
    this.afterimages.update(dt);
    this.updatePills(simDt);
    this.fog.reveal(this.player.pos.x, this.player.pos.z);
    this.nav.update(mobDt, this.player.pos);
    this.attack.update(simDt, this.ui.attacking);
    this.subSkill.update(simDt);
    this.elementalWake.update(dt, camera, this.vfx.quality, this.player.model, this.player.pos);
    this.vfx.update(simDt, dt); // sau khi nhân vật cử động, để hiệu ứng trên tay không trễ một khung

    this.assignSurround();
    for (let i = this.monsters.length - 1; i >= 0; i--) {
      const m = this.monsters[i];
      if (!m.update(mobDt)) {
        m.dispose();
        this.monsters.splice(i, 1);
      }
    }
    this.updateRespawn(simDt);
    this.separateMonsters();
    this.quest.update(simDt);
    this.strikes.update(mobDt);
    this.bossRoom.update(mobDt);
    this.secrets.update(simDt);
    this.traps.update(mobDt);
    if (this.benchmarking) this.keepBenchmark();

    const target = this.player.dead ? null : this.attack.findTarget(playerCfg.targetRingRange);
    this.targetRing.visible = !!target;
    if (target) {
      this.targetRing.position.set(target.pos.x, (target.pos.y || 0) + 0.05, target.pos.z);
      this.targetRing.scale.setScalar(target.radius * 1.4);
    }

    if (this.player.dead) {
      this.deadT += simDt;
      if (this.deadT > rules.death.showDelaySec && !this.deathShown) {
        this.deathShown = true;
        this.onPlayerDown?.(this.mapDef);
        this.ui.showDeath(true, {
          lost: this.lostCoins || 0,
          time: this.time,
          kills: this.runKills || 0,
          floorName: `Tầng ${this.mapDef.index}: ${this.mapDef.name}`,
        });
      }
    }
  }

  // Chia góc vây quanh người chơi cho quái cận chiến đang đuổi và đã thấy mặt (Zero-GC: 0 cấp phát mảng/object mỗi khung)
  assignSurround() {
    const p = this.player.pos;
    _surChasers.length = 0;
    _surAngles.length = 0;
    _surOrder.length = 0;
    let sx = 0;
    let sz = 0;
    for (let i = 0; i < this.monsters.length; i++) {
      const m = this.monsters[i];
      m.surroundAngle = null;
      if (m.dead || !m.aggro || m.boss || m.def.ai === 'ranged_caster') continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 16 || dist < 1e-3 || !this.map.hasLineOfSight(m.pos.x, m.pos.z, p.x, p.z)) continue;
      const idx = _surChasers.length;
      _surChasers.push(m);
      _surAngles.push(Math.atan2(dz, dx));
      _surOrder.push(idx);
      sx += dx / dist;
      sz += dz / dist;
    }
    const K = _surChasers.length;
    if (K < 2) return;
    if (Math.hypot(sx, sz) / K > 0.35) this.surroundRef = Math.atan2(sz, sx);

    const N = 24;
    const R = monstersData.crowd;
    let bx = 0;
    let bz = 0;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI;
      if (this.map.castRay(p.x, p.z, Math.cos(a), Math.sin(a), R + 0.85) < R + 0.75) {
        bx += Math.cos(a);
        bz += Math.sin(a);
      }
    }
    const ref = Math.hypot(bx, bz) > 0.5 ? Math.atan2(-bz, -bx) : this.surroundRef;
    const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

    let openCount = 0;
    for (let i = 0; i < N; i++) {
      const a = ref - Math.PI + ((i + 0.5) / N) * Math.PI * 2;
      if (this.map.castRay(p.x, p.z, Math.cos(a), Math.sin(a), R + 0.85) >= R + 0.75) {
        _surOpen[openCount++] = a;
      }
    }
    if (openCount < 2) return;

    _surOrder.sort((ia, ib) => wrap(_surAngles[ia] - ref) - wrap(_surAngles[ib] - ref));
    for (let i = 0; i < K; i++) {
      const u = ((i + 0.5) / K) * openCount - 0.5;
      const lo = Math.max(0, Math.min(openCount - 1, Math.floor(u)));
      const hi = Math.max(0, Math.min(openCount - 1, Math.ceil(u)));
      const t = u - Math.floor(u);
      _surChasers[_surOrder[i]].surroundAngle = wrap(_surOpen[lo] + wrap(_surOpen[hi] - _surOpen[lo]) * t);
    }
  }

  // Quái không chồng lên nhau, không chồng lên nhân vật và không bị đẩy lún vào tường (Zero-GC: bỏ new Set() mỗi khung)
  separateMonsters() {
    const list = this.monsters;
    const p = this.player;
    for (let i = 0; i < list.length; i++) list[i]._sepMoved = false;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.dead || (!a.boss && !a.obj.parent)) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.dead || (!b.boss && !b.obj.parent)) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const min = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= min * min || d2 < 1e-6) continue;
        const d = Math.sqrt(d2);
        // Boss nặng: không bị quái con đẩy
        const push = (min - d) / d;
        const ka = a.boss ? 0 : b.boss ? 1 : 0.5;
        if (ka > 0) {
          a.pos.x -= dx * push * ka;
          a.pos.z -= dz * push * ka;
          a._sepMoved = true;
        }
        if (ka < 1) {
          b.pos.x += dx * push * (1 - ka);
          b.pos.z += dz * push * (1 - ka);
          b._sepMoved = true;
        }
      }
      if (!p.dead && a.state !== 'lunge') {
        const dx = a.pos.x - p.pos.x;
        const dz = a.pos.z - p.pos.z;
        const min = a.radius + p.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const who = a.boss ? p.pos : a.pos; // boss thì người chơi bị đẩy ra
          const k = a.boss ? -1 : 1;
          who.x += (dx / d) * (min - d) * k;
          who.z += (dz / d) * (min - d) * k;
          if (a.boss) {
            this.map.resolveCircle(p.pos, p.radius);
            if (this.map.heightAt) p.pos.y = this.map.heightAt(p.pos.x, p.pos.z);
          } else a._sepMoved = true;
        }
      }
      if (a._sepMoved) {
        a.settle();
        if (this.map.heightAt) a.pos.y = this.map.heightAt(a.pos.x, a.pos.z);
      }
    }
  }
}

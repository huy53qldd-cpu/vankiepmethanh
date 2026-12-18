import rarityData from '../data/items/rarities.json';
import baseData from '../data/items/bases.json';
import affixData from '../data/items/affixes.json';
import drops from '../data/items/drops.json';
import elements from '../data/elements.json';
import eco from '../data/economy.json';

// Hệ thống Trang bị 50 Tầng (5 Phẩm Giai × 10 Cấp: Tân Thủ -> Hoàng -> Huyền -> Địa -> Thiên):
// - Khóa chặt Phẩm Giai theo tầng Map (1..50), chấm dứt hoàn toàn việc nhặt đồ Huyền/Địa/Thiên ở tầng thấp.
// - Tách 5 ô phòng cụ thành 2 nhánh khắc chế rõ rệt: Chiến Giáp (Giáp + Máu) và Đạo Bào / Pháp Y (Kháng Phép + Linh lực / Thân pháp).
// - Đủ 5 hình thái tiến hóa cho 12 Vũ khí chính + 10 Vũ khí phụ / Pháp bảo + 10 Phòng cụ.

export const RARITIES = rarityData.data;
export const QUALITIES = rarityData.qualities;
export const SLOTS = baseData.slots;
export const BAG_SIZE = drops.bag;

export const RARITY = Object.fromEntries(RARITIES.map((r, i) => [r.id, { ...r, rank: i }]));
for (const [oldId, newId] of Object.entries(rarityData.legacyMap || {})) {
  if (!RARITY[oldId] && RARITY[newId]) RARITY[oldId] = RARITY[newId];
}

const RAW_BASES = Object.fromEntries(baseData.data.map((b) => [b.id, b]));
const LEGACY_BASE_MAP = {
  mu: 'mu_chien_giap',
  ao: 'ao_chien_giap',
  quan: 'quan_chien_giap',
  giap_tay: 'tay_chien_giap',
  giap_chan: 'chan_chien_giap',
};
export const BASES = { ...RAW_BASES };
for (const [oldId, newId] of Object.entries(LEGACY_BASE_MAP)) {
  if (RAW_BASES[newId]) BASES[oldId] = RAW_BASES[newId];
}

const AFFIXES = Object.fromEntries(affixData.data.map((a) => [a.id, a]));

// Mỗi Giai làm chủ đúng 10 tầng Map (0: Map 1-10 Tân Thủ, 1: Map 11-20 Hoàng, 2: Map 21-30 Huyền, 3: Map 31-40 Địa, 4: Map 41-50 Thiên)
export const giaiIndexOf = (level = 1) => Math.min(4, Math.max(0, Math.floor((Math.max(1, level) - 1) / 10)));
export const giaiOf = (level = 1) => RARITIES[giaiIndexOf(level)];

let _uidSeq = 1;
export const freshUid = () =>
  `it_${Date.now().toString(36)}_${(_uidSeq++).toString(36)}_${Math.floor(Math.random() * 46656).toString(36)}`;

const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

function rollQuality(weights = { ha: 0.7, trung: 0.25, thuong: 0.05 }, rng = Math.random) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  if (!entries.length) return 'ha';
  let x = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [qId, w] of entries) {
    if ((x -= w) < 0) return qId;
  }
  return entries[0][0];
}

function computeMainStat(base, giai, qual, level) {
  const lv = Math.min(50, Math.max(1, level || 1));
  const mulBase = giai.mainStatMul * qual.mul;
  const kAtkHp = mulBase * (1 + baseData.growth * (lv - 1));
  const kDef = mulBase * (1 + (baseData.defGrowth || 0.045) * (lv - 1));
  const kMp = mulBase * (1 + (baseData.mpGrowth || 0.055) * (lv - 1));
  const kPct = (1 + 0.12 * (giai.auraRank || 0)) * (qual.id === 'thuong' ? 1.08 : qual.id === 'trung' ? 1.04 : 1.0);
  const out = {};
  for (const [s, v] of Object.entries(base.mainStat)) {
    if (s === 'armor' || s === 'magicResist') out[s] = +(v * kDef).toFixed(1);
    else if (s === 'maxMp' || s === 'mpRegen') out[s] = +(v * kMp).toFixed(2);
    else if (s === 'hp' || s === 'atk') out[s] = +(v * kAtkHp).toFixed(1);
    else out[s] = +(v * kPct).toFixed(4);
  }
  return out;
}

// Chuyển đổi mượt món đồ lưu từ phiên bản cũ sang chuẩn 5 Giai + Chiến Giáp / Đạo Bào
export function normalizeItem(it) {
  if (!it || typeof it !== 'object') return null;
  const mappedBase = LEGACY_BASE_MAP[it.base] || it.base;
  const base = RAW_BASES[mappedBase];
  if (!base) return null;
  const lv = Math.min(50, Math.max(1, it.level || 1));
  let rarityId = rarityData.legacyMap?.[it.rarity] || it.rarity;
  const floorGiai = giaiOf(lv);
  // Khóa chống đồ vượt cấp vô lý từ save cũ (ví dụ Thiên/Địa ở tầng 1): tối đa chỉ cao hơn tầng 1 bậc nếu là đồ đột phá tầng 10/20/30/40
  const maxAllowedRank = Math.min(4, giaiIndexOf(lv) + (lv % 10 === 0 ? 1 : 0));
  if (!RARITY[rarityId] || RARITY[rarityId].rank > maxAllowedRank) {
    rarityId = floorGiai.id;
  }
  const giai = RARITY[rarityId];
  const qualId = QUALITIES[it.quality] ? it.quality : 'ha';
  const qual = QUALITIES[qualId];
  const mainStat = it.mainStat && Object.keys(it.mainStat).length ? it.mainStat : computeMainStat(base, giai, qual, lv);
  const cleanAffixes = Array.isArray(it.affixes) ? it.affixes.filter((a) => a && AFFIXES[a.stat]) : [];
  return {
    ...it,
    base: base.id,
    rarity: giai.id,
    quality: qualId,
    level: lv,
    mainStat,
    affixes: cleanAffixes,
    upgrade: Math.min(eco.upgrade.max, Math.max(0, it.upgrade | 0)),
  };
}

export function makeItem({
  level = 1,
  slot: fixedSlot = null,
  baseId = null,
  rarity: fixedRarity = null,
  quality: fixedQuality = null,
  qualityWeights = null,
  armorType = null,
  mapElement = 'kim',
  jobId = null,
  noAffixes = false,
  rng = Math.random,
} = {}) {
  const lv = Math.min(50, Math.max(1, Math.round(level || 1)));
  let base = baseId ? RAW_BASES[baseId] : null;
  if (!base) {
    const slot = fixedSlot || pick(SLOTS, rng).id;
    const targetClass = jobId || (lv >= 11 ? null : 'tan_tu');
    let candidates = baseData.data.filter((b) => {
      if (b.slot !== slot) return false;
      if (armorType && b.armorType && b.armorType !== armorType) return false;
      if (b.class && targetClass && b.class !== targetClass) return false;
      return true;
    });
    if (!candidates.length) candidates = baseData.data.filter((b) => b.slot === slot);
    base = pick(candidates, rng);
  }

  const giai = fixedRarity && RARITY[fixedRarity] ? RARITY[fixedRarity] : RARITY[giaiOf(lv).id];
  const qualId = fixedQuality && QUALITIES[fixedQuality] ? fixedQuality : rollQuality(qualityWeights || drops.normal.qualityWeights, rng);
  const qual = QUALITIES[qualId];

  const allowed = base.elements || elements.order;
  const element = mapElement && allowed.includes(mapElement) && rng() < drops.elementMap ? mapElement : pick(allowed, rng);
  const mainStat = computeMainStat(base, giai, qual, lv);

  const realm = giai.rank;
  const affixCount = noAffixes ? 0 : (giai.affixesByQuality?.[qualId] ?? giai.affixes ?? 0);
  const pool = affixData.data.filter((a) => !a.byRealm || a.byRealm[realm] > 0);
  const affixes = [];
  for (let i = 0; i < affixCount && pool.length > 0; i++) {
    const a = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const val = a.byRealm
      ? a.byRealm[realm]
      : +(a.range[0] + rng() * (a.range[1] - a.range[0])).toFixed(3);
    const x = { stat: a.id, value: val };
    if (a.perElement) x.element = pick(elements.order, rng);
    affixes.push(x);
  }

  const uid = freshUid();
  return { uid, base: base.id, rarity: giai.id, quality: qualId, element, level: lv, mainStat, affixes, upgrade: 0, starter: !!noAffixes };
}

// Tạo bộ đồ Tân Thủ Cấp 1 mộc mạc khi người chơi bắt đầu hoặc xuất chiến từ Đài Thần Binh 3D
export function makeStarterLoadout({ weaponSkill = 'tt_dk', subSkill = null, jobId = null, element = 'kim' } = {}) {
  const wBase = baseData.data.find((b) => b.weaponSkill === weaponSkill) || RAW_BASES.doan_kiem;
  const sBase = subSkill
    ? baseData.data.find((b) => b.subSkill === subSkill)
    : RAW_BASES.phu_ngoc_boi;
  const preferMystic = jobId === 'phap_su' || weaponSkill.startsWith('ps_') || weaponSkill === 'tt_nt';
  const arch = preferMystic ? 'dao_bao' : 'chien_giap';
  const makeStarter = (bId) =>
    makeItem({
      level: 1,
      baseId: bId,
      rarity: 'tan_thu',
      quality: 'ha',
      mapElement: element,
      noAffixes: true,
      rng: () => 0,
    });
  const out = {
    vu_khi_chinh: makeStarter(wBase.id),
    ao: makeStarter(arch === 'dao_bao' ? 'ao_dao_bao' : 'ao_chien_giap'),
    quan: makeStarter(arch === 'dao_bao' ? 'quan_dao_bao' : 'quan_chien_giap'),
    giap_chan: makeStarter(arch === 'dao_bao' ? 'chan_dao_bao' : 'chan_chien_giap'),
  };
  if (sBase) out.vu_khi_phu = makeStarter(sBase.id);
  return out;
}

// Rơi trang bị từ nguồn: 'normal' | 'leader' | 'elite' | 'boss' | 'treasure'
export function rollDrops(source, level, mapElement, jobId = null, rng = Math.random) {
  const d = drops[source];
  if (!d || rng() >= d.chance) return [];
  const lv = Math.min(50, Math.max(1, Math.round(level || 1)));
  const items = [];
  for (let i = 0; i < d.count; i++) {
    // Đột phá cuối vùng: chỉ Đại Boss ở Tầng 10 / 20 / 30 / 40 có tỷ lệ nhỏ rơi 1 món Hạ Phẩm của Giai kế tiếp
    const isBreakthroughBoss =
      source === 'boss' &&
      i === d.count - 1 &&
      lv % 10 === 0 &&
      lv < 50 &&
      d.breakthroughChance &&
      rng() < d.breakthroughChance;
    if (isBreakthroughBoss) {
      const nextGiai = RARITIES[giaiIndexOf(lv) + 1];
      items.push(
        makeItem({
          level: lv + 1,
          rarity: nextGiai.id,
          quality: 'ha',
          mapElement,
          jobId,
          rng,
        }),
      );
    } else {
      items.push(
        makeItem({
          level: lv,
          qualityWeights: d.qualityWeights,
          mapElement,
          jobId,
          rng,
        }),
      );
    }
  }
  return items;
}

export function fitMul(itemEl, heroEl) {
  const f = elements.gearFit;
  if (elements.generates[itemEl] === heroEl) return f.itemFeedsHero;
  if (itemEl === heroEl) return f.same;
  if (elements.overcomes[heroEl] === itemEl) return f.heroBeatsItem;
  if (elements.overcomes[itemEl] === heroEl) return f.itemBeatsHero;
  return 1;
}

export function mainMul(it, heroEl) {
  return Math.min(1 + eco.upgrade.totalCap, fitMul(it.element, heroEl) + eco.upgrade.perLevel * (it.upgrade || 0));
}

export function sumStats(equipped, heroEl) {
  const t = {
    hp: 0,
    atk: 0,
    armor: 0,
    magicResist: 0,
    attackSpeed: 0,
    moveSpeed: 0,
    critChance: 0,
    critDamage: 0,
    dodge: 0,
    penetration: 0,
    lethality: 0,
    lifesteal: 0,
    maxMp: 0,
    mpRegen: 0,
    resist: {},
  };
  for (const it of Object.values(equipped || {})) {
    if (!it || !BASES[it.base]) continue;
    const k = mainMul(it, heroEl);
    for (const [s, v] of Object.entries(it.mainStat || {})) {
      if (s in t) t[s] += v * k;
    }
    for (const a of it.affixes || []) {
      const def = AFFIXES[a.stat];
      if (!def) continue;
      if (a.element) t.resist[a.element] = Math.min(AFFIXES.resist.cap, (t.resist[a.element] || 0) + a.value);
      else t[a.stat] = Math.min(def.cap ?? Infinity, (t[a.stat] || 0) + a.value);
    }
  }
  return t;
}

const MAIN = {
  hp: 'Sinh lực',
  atk: 'Công cộng thêm',
  armor: 'Giáp vật lý',
  magicResist: 'Kháng phép',
  attackSpeed: 'Tốc đánh',
  moveSpeed: 'Tốc chạy',
  maxMp: 'Linh lực tối đa',
  mpRegen: 'Hồi linh lực/s',
};
const FLAT = ['hp', 'atk', 'armor', 'magicResist', 'maxMp', 'mpRegen', 'lethality'];

export const mpCap = (id, base) => base * AFFIXES[id].capOfBase;
const fmt = (stat, v) => (FLAT.includes(stat) ? `${Math.round(v * 10) / 10}` : `${Math.round(v * 1000) / 10}%`);

export function itemTierBaseName(it) {
  const b = BASES[it.base];
  if (!b) return 'Trang bị';
  const rank = RARITY[it.rarity]?.rank ?? 0;
  return b.tierNames?.[rank] || b.name;
}

export const itemQualityLabel = (it) => QUALITIES[it.quality]?.name || 'Hạ Phẩm';

export function itemArchetypeLabel(it) {
  const b = BASES[it.base];
  if (!b) return '';
  if (b.armorType === 'chien_giap') return 'Chiến Giáp · Kháng Vật Lý';
  if (b.armorType === 'dao_bao') return 'Đạo Bào · Kháng Phép';
  if (b.slot === 'vu_khi_chinh') return 'Thần Binh Chính';
  if (b.slot === 'vu_khi_phu') return 'Pháp Bảo Phụ';
  return '';
}

export function itemIconClass(it) {
  const b = BASES[it.base];
  if (!b) return 'vu_khi_chinh';
  if (b.slot === 'vu_khi_chinh' && (RARITY[it.rarity]?.rank ?? 0) >= 4) return 'vu_khi_thien';
  return b.icon || b.slot;
}

export const itemName = (it) =>
  `${itemTierBaseName(it)} hành ${elements.palettes[it.element]?.name || it.element}${it.upgrade ? ` +${it.upgrade}` : ''}`;

export const slotOf = (it) => BASES[it.base]?.slot;

export function describe(it, heroEl, worn) {
  const k = mainMul(it, heroEl);
  const kw = worn ? mainMul(worn, heroEl) : 1;
  const statKeys = [...new Set([...Object.keys(it.mainStat || {}), ...Object.keys(worn !== it && worn?.mainStat ? worn.mainStat : {})])];
  const lines = statKeys.map((s) => {
    const curVal = (it.mainStat?.[s] || 0) * k;
    const wornVal = worn ? (worn.mainStat?.[s] || 0) * kw : 0;
    const d = curVal - wornVal;
    const show = worn !== it && Math.abs(d) >= (FLAT.includes(s) ? 0.05 : 0.0005);
    return {
      text: `${MAIN[s] || s} +${fmt(s, curVal)}`,
      diff: show ? `${d > 0 ? '▲ +' : '▼ −'}${fmt(s, Math.abs(d))}` : '',
      up: d > 0,
    };
  });
  for (const a of it.affixes || []) {
    const def = AFFIXES[a.stat];
    if (!def) continue;
    const name = a.element ? `Kháng hành ${elements.palettes[a.element].name}` : def.name;
    lines.push({ text: `${name} +${fmt(a.stat, a.value)}`, affix: true });
  }
  return lines;
}

export function fitText(it, heroEl) {
  const p = Math.round((fitMul(it.element, heroEl) - 1) * 100);
  return p ? `${p > 0 ? 'Hợp' : 'Kỵ'} mệnh: ${p > 0 ? '+' : '−'}${Math.abs(p)}% chỉ số chính` : 'Không hợp, không kỵ mệnh';
}

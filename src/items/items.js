import rarityData from '../data/items/rarities.json';
import baseData from '../data/items/bases.json';
import affixData from '../data/items/affixes.json';
import drops from '../data/items/drops.json';
import elements from '../data/elements.json';
import eco from '../data/economy.json';

// Trang bị (GDD 6, 7): sinh món đồ ngẫu nhiên, tính chỉ số. Món thật lưu trong save theo mẫu docs/mau-json/item.json.

export const RARITIES = rarityData.data;
export const SLOTS = baseData.slots;
export const BAG_SIZE = drops.bag;
export const RARITY = Object.fromEntries(RARITIES.map((r, i) => [r.id, { ...r, rank: i }]));
export const BASES = Object.fromEntries(baseData.data.map((b) => [b.id, b]));
const AFFIXES = Object.fromEntries(affixData.data.map((a) => [a.id, a]));

// Cảnh giới của món đồ: mỗi cảnh giới 10 map (GDD 3)
const realmOf = (level) => Math.min(4, Math.max(0, Math.floor((level - 1) / 10)));

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function rollRarity(min) {
  const list = RARITIES.filter((r, i) => r.dropRate > 0 && i >= RARITY[min].rank);
  let x = Math.random() * list.reduce((s, r) => s + r.dropRate, 0);
  for (const r of list) if ((x -= r.dropRate) < 0) return r;
  return list[0];
}

// level: số thứ tự map; rarity: ép đúng phẩm này, không ghi thì ngẫu nhiên từ min trở lên; jobId: nghề hiện tại để rơi đúng vũ khí nghề
export function makeItem({ level = 1, min = 'pham', rarity: fixed = null, mapElement = 'kim', jobId = null } = {}) {
  const slot = pick(SLOTS).id;
  const targetClass = jobId || (level >= 11 ? null : 'tan_tu');
  let candidates = baseData.data.filter((b) => b.slot === slot && (!b.class || !targetClass || b.class === targetClass));
  if (!candidates.length) candidates = baseData.data.filter((b) => b.slot === slot);
  const base = pick(candidates);
  const rarity = fixed ? RARITY[fixed] : rollRarity(min);
  const allowed = base.elements || elements.order;
  const element = mapElement && allowed.includes(mapElement) && Math.random() < drops.elementMap ? mapElement : pick(allowed);
  const k = rarity.mainStatMul * (1 + baseData.growth * (level - 1));
  const mainStat = {};
  // Chỉ số dạng % không tăng theo map
  for (const [s, v] of Object.entries(base.mainStat)) mainStat[s] = v < 1 ? +(v * rarity.mainStatMul).toFixed(4) : +(v * k).toFixed(1);
  const realm = realmOf(level);
  const pool = affixData.data.filter((a) => !a.byRealm || a.byRealm[realm] > 0);
  const affixes = [];
  for (let i = 0; i < rarity.affixes; i++) {
    const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const x = { stat: a.id, value: a.byRealm ? a.byRealm[realm] : +(a.range[0] + Math.random() * (a.range[1] - a.range[0])).toFixed(3) };
    if (a.perElement) x.element = pick(elements.order);
    affixes.push(x);
  }
  const uid = `it_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  return { uid, base: base.id, rarity: rarity.id, element, level, mainStat, affixes, upgrade: 0 };
}

// Các món rơi ra từ một nguồn: 'normal' | 'elite' | 'boss' | 'treasure'
export function rollDrops(source, level, mapElement, jobId = null) {
  const d = drops[source];
  if (!d || Math.random() >= d.chance) return [];
  return Array.from({ length: d.count }, () => makeItem({ level, min: d.min, mapElement, jobId }));
}

// Đồ so với mệnh nhân vật (GDD 6), chỉ áp vào chỉ số chính
export function fitMul(itemEl, heroEl) {
  const f = elements.gearFit;
  if (elements.generates[itemEl] === heroEl) return f.itemFeedsHero;
  if (itemEl === heroEl) return f.same;
  if (elements.overcomes[heroEl] === itemEl) return f.heroBeatsItem;
  if (elements.overcomes[itemEl] === heroEl) return f.itemBeatsHero;
  return 1;
}

// Hệ số chỉ số chính: hợp mệnh cộng với tôi luyện, có trần tổng (GDD 7.3)
export function mainMul(it, heroEl) {
  return Math.min(1 + eco.upgrade.totalCap, fitMul(it.element, heroEl) + eco.upgrade.perLevel * (it.upgrade || 0));
}

// Cộng chỉ số của các món đang mặc
export function sumStats(equipped, heroEl) {
  const t = { hp: 0, atk: 0, armor: 0, magicResist: 0, attackSpeed: 0, moveSpeed: 0, critChance: 0, critDamage: 0, dodge: 0, penetration: 0, lifesteal: 0, maxMp: 0, mpRegen: 0, resist: {} };
  for (const it of Object.values(equipped)) {
    if (!it) continue;
    const k = mainMul(it, heroEl);
    for (const [s, v] of Object.entries(it.mainStat)) t[s] += v * k;
    for (const a of it.affixes) {
      if (a.element) t.resist[a.element] = Math.min(AFFIXES.resist.cap, (t.resist[a.element] || 0) + a.value);
      else t[a.stat] = Math.min(AFFIXES[a.stat].cap ?? Infinity, t[a.stat] + a.value); // dòng MP: trần theo gốc của nghề, tính ở Player
    }
  }
  return t;
}

const MAIN = { hp: 'Máu', atk: 'Công', armor: 'Giáp', magicResist: 'Kháng phép', attackSpeed: 'Tốc đánh', moveSpeed: 'Tốc chạy' };
const FLAT = ['hp', 'atk', 'armor', 'magicResist', 'maxMp', 'mpRegen'];

// Trần dòng MP so với chỉ số gốc (GDD 4.6)
export const mpCap = (id, base) => base * AFFIXES[id].capOfBase;
const fmt = (stat, v) => (FLAT.includes(stat) ? `${Math.round(v * 10) / 10}` : `${Math.round(v * 1000) / 10}%`);

export const itemName = (it) => `${BASES[it.base].name} hành ${elements.palettes[it.element].name}${it.upgrade ? ` +${it.upgrade}` : ''}`;
export const slotOf = (it) => BASES[it.base].slot;

// Dòng chỉ số để hiện. diff: chênh lệch so với món đang mặc cùng ô
export function describe(it, heroEl, worn) {
  const k = mainMul(it, heroEl);
  const kw = worn ? mainMul(worn, heroEl) : 1;
  const lines = Object.entries(it.mainStat).map(([s, v]) => {
    const d = v * k - (worn?.mainStat[s] || 0) * kw;
    const show = worn && worn !== it && Math.abs(d) >= (FLAT.includes(s) ? 0.05 : 0.0005);
    return { text: `${MAIN[s]} +${fmt(s, v * k)}`, diff: show ? `${d > 0 ? '▲' : '▼'}${fmt(s, Math.abs(d))}` : '', up: d > 0 };
  });
  for (const a of it.affixes) {
    const name = a.element ? `Kháng hành ${elements.palettes[a.element].name}` : AFFIXES[a.stat].name;
    lines.push({ text: `${name} +${fmt(a.stat, a.value)}`, affix: true });
  }
  return lines;
}

export function fitText(it, heroEl) {
  const p = Math.round((fitMul(it.element, heroEl) - 1) * 100);
  return p ? `${p > 0 ? 'Hợp' : 'Kỵ'} mệnh: ${p > 0 ? '+' : '−'}${Math.abs(p)}% chỉ số chính` : 'Không hợp, không kỵ mệnh';
}

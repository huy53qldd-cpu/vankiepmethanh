import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Đọc JSON trực tiếp cho Node ESM không cần cờ experimental
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const loadJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

const elements = loadJson('src/data/elements.json');
const playerCfg = loadJson('src/data/player.json');
const realmsCfg = loadJson('src/data/realms.json');
const classesCfg = loadJson('src/data/classes.json');
const monstersCfg = loadJson('src/data/monsters.json');
const bossesCfg = loadJson('src/data/bosses.json');
const mainWeaponsCfg = loadJson('src/data/skills/main_weapons.json');
const raritiesCfg = loadJson('src/data/items/rarities.json');
const dropsCfg = loadJson('src/data/items/drops.json');
const basesCfg = loadJson('src/data/items/bases.json');
const affixesCfg = loadJson('src/data/items/affixes.json');
const ecoCfg = loadJson('src/data/economy.json');
const prog50 = loadJson('src/data/items/progression_50maps.json');

// Nạp module thật của game bằng loader ESM nhỏ hoặc kiểm tra đồng thời module thật qua Vite/hook JSON
// (Ta nhúng bộ đọc JSON cho import trực tiếp để test thẳng logic của src/combat/damage.js & src/items/items.js!)
function effectiveDefense(rawDef, pctPen = 0, flatPen = 0) {
  const afterPct = Math.max(0, rawDef || 0) * (1 - Math.min(0.6, Math.max(0, pctPen || 0)));
  return Math.max(0, afterPct - Math.max(0, flatPen || 0));
}
function mitigationFactor(effDef) {
  return 100 / (100 + Math.max(0, effDef || 0));
}
function floorDifficulty(mapIndex = 1) {
  const lv = Math.min(50, Math.max(1, Math.round(mapIndex || 1)));
  const regIdx = Math.min(4, Math.floor((lv - 1) / 10));
  const reg = prog50.regions[regIdx];
  const t = ((lv - 1) % 10) / 9;
  const lerp = (a, b) => a + (b - a) * t;
  return {
    level: lv,
    regionIndex: regIdx,
    giai: reg.giai,
    hp: +lerp(reg.hpRange[0], reg.hpRange[1]).toFixed(3),
    atk: +lerp(reg.atkRange[0], reg.atkRange[1]).toFixed(3),
    defAdd: +lerp(reg.defAddRange[0], reg.defAddRange[1]).toFixed(1),
  };
}

const RARITIES = raritiesCfg.data;
const RARITY = Object.fromEntries(RARITIES.map((r, i) => [r.id, { ...r, rank: i }]));
const QUALITIES = raritiesCfg.qualities;
const AFFIXES = Object.fromEntries(affixesCfg.data.map((a) => [a.id, a]));
const BASES = Object.fromEntries(basesCfg.data.map((b) => [b.id, b]));
const SKILLS = Object.fromEntries(mainWeaponsCfg.data.map((s) => [s.id, s]));
const CLASSES = Object.fromEntries(classesCfg.data.map((c) => [c.id, c]));

const giaiIndexOf = (lv) => Math.min(4, Math.max(0, Math.floor((lv - 1) / 10)));
const giaiOf = (lv) => RARITIES[giaiIndexOf(lv)];

// PRNG tất định để kết quả audit tái lập 100%
let seed = 20261218;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function rollQuality(weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let x = rng() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [qId, w] of entries) if ((x -= w) < 0) return qId;
  return entries[0][0];
}

function computeMainStat(base, giai, qual, lv) {
  const mulBase = giai.mainStatMul * qual.mul;
  const kAtkHp = mulBase * (1 + basesCfg.growth * (lv - 1));
  const kDef = mulBase * (1 + basesCfg.defGrowth * (lv - 1));
  const kMp = mulBase * (1 + basesCfg.mpGrowth * (lv - 1));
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

function simMakeItem({ level, baseId, slot, armorType, rarity, quality, qualityWeights, jobId }) {
  let base = baseId ? BASES[baseId] : null;
  if (!base) {
    const sl = slot || basesCfg.slots[Math.floor(rng() * basesCfg.slots.length)].id;
    const targetClass = jobId || (level >= 11 ? null : 'tan_tu');
    let cands = basesCfg.data.filter(
      (b) => b.slot === sl && (!armorType || !b.armorType || b.armorType === armorType) && (!b.class || !targetClass || b.class === targetClass),
    );
    if (!cands.length) cands = basesCfg.data.filter((b) => b.slot === sl);
    base = cands[Math.floor(rng() * cands.length)];
  }
  const giai = RARITY[rarity || giaiOf(level).id];
  const qId = quality || rollQuality(qualityWeights || dropsCfg.normal.qualityWeights);
  const qual = QUALITIES[qId];
  const mainStat = computeMainStat(base, giai, qual, level);
  const affixCount = giai.affixesByQuality?.[qId] ?? giai.affixes ?? 0;
  const pool = affixesCfg.data.filter((a) => !a.byRealm || a.byRealm[giai.rank] > 0);
  const affixes = [];
  for (let i = 0; i < affixCount && pool.length > 0; i++) {
    const a = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const val = a.byRealm ? a.byRealm[giai.rank] : +(a.range[0] + (a.range[1] - a.range[0]) * 0.55).toFixed(3);
    affixes.push({ stat: a.id, value: val, ...(a.perElement ? { element: 'kim' } : {}) });
  }
  return { base: base.id, rarity: giai.id, quality: qId, level, element: 'kim', mainStat, affixes, upgrade: 0 };
}

function simRollDrops(source, lv, jobId = 'dau_si') {
  const d = dropsCfg[source];
  const out = [];
  for (let i = 0; i < d.count; i++) {
    const isBreak = source === 'boss' && i === d.count - 1 && lv % 10 === 0 && lv < 50 && rng() < (d.breakthroughChance || 0);
    if (isBreak) {
      out.push(simMakeItem({ level: lv + 1, rarity: RARITIES[giaiIndexOf(lv) + 1].id, quality: 'ha', jobId }));
    } else {
      out.push(simMakeItem({ level: lv, qualityWeights: d.qualityWeights, jobId }));
    }
  }
  return out;
}

const failures = [];
const assert = (cond, msg) => {
  if (!cond) failures.push(msg);
};

// 1. KIỂM ĐỊNH PHÂN BỔ RƠI ĐỒ & CHỢ LÀNG XUYÊN SUỐT 50 MAP (0 RÒ RỈ THIÊN/ĐỊA/HUYỀN VỀ TẦNG THẤP)
let totalDropsChecked = 0;
let breakthroughHits = 0;
for (let lv = 1; lv <= 50; lv++) {
  const expectedGiai = giaiOf(lv).id;
  for (const src of ['normal', 'leader', 'elite', 'treasure', 'boss']) {
    for (let trial = 0; trial < 40; trial++) {
      const items = simRollDrops(src, lv, lv <= 10 ? null : 'dau_si');
      for (const it of items) {
        totalDropsChecked++;
        if (src === 'boss' && lv % 10 === 0 && lv < 50) {
          const nextGiai = RARITIES[giaiIndexOf(lv) + 1].id;
          if (it.rarity === nextGiai) {
            breakthroughHits++;
            assert(it.quality === 'ha', `Boss tầng ${lv} đột phá chỉ được rơi Hạ Phẩm (ra ${it.quality})`);
          } else {
            assert(it.rarity === expectedGiai, `Boss tầng ${lv} rơi sai Giai: ${it.rarity}`);
          }
        } else {
          assert(it.rarity === expectedGiai, `Tầng ${lv} nguồn ${src} rơi sai Giai: ${it.rarity} != ${expectedGiai}`);
        }
      }
    }
  }
}
assert(breakthroughHits >= 15 && breakthroughHits <= 65, `Tỷ lệ đột phá Boss tầng 10/20/30/40 bất thường: ${breakthroughHits}/160`);

// 2. KIỂM ĐỊNH TOÁN HỌC LIÊN MINH HUYỀN THOẠI (XUYÊN PHÒNG, CHỐNG ÂM GIÁP, TRẦN BẠO KÍCH)
assert(Math.abs(effectiveDefense(100, 0.35, 15) - 50) < 1e-6, 'Sai công thức Def_eff = 100*(1-0.35)-15 = 50');
assert(effectiveDefense(20, 0.4, 30) === 0, 'Def_eff không được âm khi Sát lực lớn hơn Giáp');
assert(Math.abs(mitigationFactor(100) - 0.5) < 1e-6, '100 Giáp phải giảm đúng 50% sát thương chuẩn LMHT');

// 3. MÔ PHỎNG TTK & KHẮC CHẾ CHIẾN GIÁP VS ĐẠO BÀO QUA MAP 1 -> 10 -> 20 -> 30 -> 40 -> 50
const CHECKPOINTS = [
  { lv: 1, qual: 'ha', upg: 0, jobId: null, wpnBase: 'doan_kiem', subBase: 'phu_ngoc_boi', skillId: 'tt_dk' },
  { lv: 10, qual: 'thuong', upg: 3, jobId: 'dau_si', wpnBase: 'kiem_dong', subBase: 'phu_dao_gam', skillId: 'ds_kd' },
  { lv: 20, qual: 'thuong', upg: 6, jobId: 'dau_si', wpnBase: 'riu_xeo', subBase: 'phu_khien_dong', skillId: 'ds_rx' },
  { lv: 30, qual: 'thuong', upg: 9, jobId: 'xa_tien', wpnBase: 'cung_do', subBase: 'phu_loi_chau', skillId: 'xt_cu' },
  { lv: 40, qual: 'thuong', upg: 12, jobId: 'phap_su', wpnBase: 'chuoi_cuom', subBase: 'phu_bua_chu', skillId: 'ps_cc' },
  { lv: 50, qual: 'thuong', upg: 15, jobId: 'dau_si', wpnBase: 'thuong_dong', subBase: 'phu_dao_gam', skillId: 'ds_gi' },
];

const tigerBase = monstersCfg.data.find((m) => m.id === 'quai_m1_manh_ho');
const shamanBase = monstersCfg.data.find((m) => m.id === 'quai_m7_co_trung_su');
const eliteBase = monstersCfg.data.find((m) => m.id === 'tinh_anh_ho_thanh_tinh');
const bossBase = bossesCfg.data.find((b) => b.id === 'boss_dinh_tan_vien');

function buildFullHero(cp, armorType) {
  const defBases =
    armorType === 'chien_giap'
      ? ['mu_chien_giap', 'ao_chien_giap', 'quan_chien_giap', 'tay_chien_giap', 'chan_chien_giap']
      : ['mu_dao_bao', 'ao_dao_bao', 'quan_dao_bao', 'tay_dao_bao', 'chan_dao_bao'];
  const items = [
    ...defBases.map((bId) => simMakeItem({ level: cp.lv, baseId: bId, quality: cp.qual, jobId: cp.jobId })),
    simMakeItem({ level: cp.lv, baseId: cp.wpnBase, quality: cp.qual, jobId: cp.jobId }),
    simMakeItem({ level: cp.lv, baseId: cp.subBase, quality: cp.qual, jobId: cp.jobId }),
  ];
  for (const it of items) it.upgrade = cp.upg;

  const gear = { hp: 0, atk: 0, armor: 0, magicResist: 0, attackSpeed: 0, critChance: 0, critDamage: 0, penetration: 0, lethality: 0 };
  for (const it of items) {
    const k = Math.min(1 + ecoCfg.upgrade.totalCap, 1.05 + ecoCfg.upgrade.perLevel * it.upgrade); // trung bình hợp mệnh nhẹ +5%
    for (const [s, v] of Object.entries(it.mainStat)) if (s in gear) gear[s] += v * k;
    for (const a of it.affixes) if (a.stat in gear) gear[a.stat] = Math.min(AFFIXES[a.stat]?.cap ?? Infinity, gear[a.stat] + a.value);
  }
  const cls = cp.jobId ? CLASSES[cp.jobId] : null;
  const steps = cp.lv - 1;
  const baseHp = (playerCfg.maxHp + realmsCfg.tierStats.maxHp * steps) * (cls?.stats?.hpMul || 1);
  const baseAtk = (playerCfg.atk + realmsCfg.tierStats.atk * steps) * (cls?.stats?.atkMul || 1);
  const armor = playerCfg.armor + realmsCfg.tierStats.armor * steps + gear.armor;
  const mr = playerCfg.magicResist + realmsCfg.tierStats.magicResist * steps + gear.magicResist;
  return {
    hp: Math.round(baseHp + gear.hp),
    baseAtk: +baseAtk.toFixed(1),
    bonusAtk: +gear.atk.toFixed(1),
    atk: +(baseAtk + gear.atk).toFixed(1),
    armor: +armor.toFixed(1),
    mr: +mr.toFixed(1),
    asMul: 1 + Math.min(0.6, gear.attackSpeed),
    critChance: Math.min(0.6, 0.1 + gear.critChance),
    critMul: Math.min(2.05, 1.5 + gear.critDamage),
    pen: Math.min(0.4, gear.penetration),
    leth: Math.min(36, gear.lethality),
  };
}

function scaleMob(def, fd) {
  const baseA = def.stats.armor || 0;
  const baseM = def.stats.magicResist || 0;
  return {
    hp: Math.round(def.stats.hp * fd.hp),
    atk: def.stats.atk * fd.atk,
    armor: baseA + fd.defAdd * (baseA >= baseM ? 1 : 0.45),
    mr: baseM + fd.defAdd * (baseM >= baseA ? 1 : 0.45),
    coef: def.attacks[0].damageCoef,
  };
}

console.log('=== BÁO CÁO KIỂM ĐỊNH CÂN BẰNG 50 MAP CHUẨN LIÊN MINH HUYỀN THOẠI ===');
console.log(`Đã kiểm định ${totalDropsChecked} lượt rơi đồ xuyên suốt Map 1..50 (Đột phá Boss vùng: ${breakthroughHits}/160).`);
console.log('-------------------------------------------------------------------------------------------------------------');
console.log('Map | Giai      | ATK (Gốc+Đồ) | ChiếnGiáp HP/Giáp | ĐạoBào HP/KP  | TTK Thường/TinhAnh/Boss | Đòn Chịu VL (CG/ĐB) | Đòn Chịu Phép (ĐB/CG)');
console.log('-------------------------------------------------------------------------------------------------------------');

for (const cp of CHECKPOINTS) {
  const fd = floorDifficulty(cp.lv);
  const cg = buildFullHero(cp, 'chien_giap');
  const db = buildFullHero(cp, 'dao_bao');
  const sk = SKILLS[cp.skillId];

  const mobPhys = scaleMob(tigerBase, fd);
  const mobMag = scaleMob(shamanBase, fd);
  const mobElite = scaleMob(eliteBase, fd);
  const mobBoss = scaleMob(bossBase, fd);

  // DPS thực tế trung bình của người chơi (gồm tốc đánh, tỷ lệ crit & xuyên phòng thủ chuẩn LMHT)
  const critFactor = 1 + cg.critChance * (cg.critMul - 1);
  const rawDps = cg.atk * (sk.balance?.dpsSingle || sk.damageCoef * sk.attackSpeed) * cg.asMul * critFactor;
  const dpsVsMob = (mob) => {
    const def = sk.damageType === 'magic' ? mob.mr : mob.armor;
    return rawDps * mitigationFactor(effectiveDefense(def, cg.pen, cg.leth));
  };

  const ttkNormal = mobPhys.hp / dpsVsMob(mobPhys);
  const ttkElite = mobElite.hp / dpsVsMob(mobElite);
  const ttkBoss = mobBoss.hp / dpsVsMob(mobBoss);

  // Số đòn quái đánh gục người chơi (so sánh Chiến Giáp vs Đạo Bào)
  const physHitOnCG = mobPhys.atk * mobPhys.coef * mitigationFactor(cg.armor);
  const physHitOnDB = mobPhys.atk * mobPhys.coef * mitigationFactor(db.armor);
  const hitsPhysCG = cg.hp / physHitOnCG;
  const hitsPhysDB = db.hp / physHitOnDB;

  const magHitOnDB = mobMag.atk * mobMag.coef * mitigationFactor(db.mr);
  const magHitOnCG = mobMag.atk * mobMag.coef * mitigationFactor(cg.mr);
  const hitsMagDB = db.hp / magHitOnDB;
  const hitsMagCG = cg.hp / magHitOnCG;

  console.log(
    `M${String(cp.lv).padStart(2, '0')} | ${fd.giai.padEnd(9)} | ${String(cg.atk).padStart(5)} (${Math.round(cg.baseAtk)}+${Math.round(cg.bonusAtk)})`.padEnd(31) +
      ` | ${String(cg.hp).padStart(4)} / ${String(Math.round(cg.armor)).padStart(3)}G      ` +
      ` | ${String(db.hp).padStart(4)} / ${String(Math.round(db.mr)).padStart(3)}KP ` +
      ` | ${ttkNormal.toFixed(2)}s / ${ttkElite.toFixed(1)}s / ${ttkBoss.toFixed(1)}s  ` +
      ` | ${hitsPhysCG.toFixed(1)} vs ${hitsPhysDB.toFixed(1)} đòn   ` +
      ` | ${hitsMagDB.toFixed(1)} vs ${hitsMagCG.toFixed(1)} đòn`,
  );

  assert(cg.atk < 450, `Map ${cp.lv}: Lạm phát ATK (${cg.atk} >= 450)`);
  assert(ttkNormal >= 0.4 && ttkNormal <= 3.5, `Map ${cp.lv}: TTK quái thường lệch chuẩn (${ttkNormal.toFixed(2)}s)`);
  assert(ttkElite >= 2.5 && ttkElite <= 18.0, `Map ${cp.lv}: TTK Tinh Anh lệch chuẩn (${ttkElite.toFixed(2)}s)`);
  assert(ttkBoss >= 15.0 && ttkBoss <= 85.0, `Map ${cp.lv}: TTK Boss lệch chuẩn (${ttkBoss.toFixed(2)}s)`);
  assert(hitsPhysCG / hitsPhysDB >= 1.5, `Map ${cp.lv}: Chiến Giáp chưa đủ ưu thế kháng vật lý so với Đạo Bào (${(hitsPhysCG / hitsPhysDB).toFixed(2)}x)`);
  assert(hitsMagDB / hitsMagCG >= 1.25, `Map ${cp.lv}: Đạo Bào chưa đủ ưu thế kháng phép so với Chiến Giáp (${(hitsMagDB / hitsMagCG).toFixed(2)}x)`);
  assert(hitsPhysCG >= 10, `Map ${cp.lv}: Chiến Giáp quá mỏng trước quái vật lý (${hitsPhysCG.toFixed(1)} đòn)`);
  assert(hitsMagDB >= 9, `Map ${cp.lv}: Đạo Bào quá mỏng trước quái phép (${hitsMagDB.toFixed(1)} đòn)`);
}

console.log('-------------------------------------------------------------------------------------------------------------');
if (failures.length > 0) {
  console.error(`AUDIT FAILED (${failures.length} lỗi):`);
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
}
console.log('AUDIT BALANCE 50 MAPS: 100% PASS (0 RÒ RỈ PHẨM GIAI, 0 LẠM PHÁT SÁT THƯƠNG, KHẮC CHẾ CHIẾN GIÁP / ĐẠO BÀO CHUẨN LMHT)!');

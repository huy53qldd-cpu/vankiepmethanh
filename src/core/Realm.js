import cfg from '../data/realms.json';

// Cảnh giới và tu vi (GDD 3, việc 3.2). Số liệu ở src/data/realms.json (lấy từ docs/CanBangEXP_v2.xlsx).
// EXP tính lại từ 0 mỗi tầng; tầng 10 thì dừng, chờ Đột phá đan + thiên kiếp (việc 3.8).

export const REALMS = cfg.realms;
export const MAX_TIER = REALMS[0].tierExp.length + 1;

// Cảnh giới (0 = Dẫn Linh) của map số index
export const realmOfMap = (index) => Math.min(REALMS.length - 1, Math.floor((index - 1) / 10));

export class Realm {
  // saved: { realm, tier, exp } trong bản lưu nhân vật
  constructor(saved) {
    this.realm = Math.min(Math.max(saved?.realm | 0, 0), REALMS.length - 1);
    this.tier = Math.min(Math.max(saved?.tier | 0 || 1, 1), MAX_TIER);
    this.exp = Math.max(+saved?.exp || 0, 0);
  }

  get def() {
    return REALMS[this.realm];
  }

  get name() {
    return `${this.def.name} tầng ${this.tier}`;
  }

  // Đã tới tầng cuối của cảnh giới cuối, không còn gì để đột phá
  get isPeak() {
    return this.realm === REALMS.length - 1 && this.tier === MAX_TIER;
  }

  // EXP cần để lên tầng sau; null khi đã tầng 10 (chờ đột phá)
  get need() {
    return this.tier < MAX_TIER ? this.def.tierExp[this.tier - 1] : null;
  }

  // Phần trăm thanh tu vi (0..1)
  get fill() {
    const n = this.need;
    return n ? Math.min(this.exp / n, 1) : 1;
  }

  // Cộng chỉ số theo tầng (realms.json: tierStats)
  stat(key) {
    return (cfg.tierStats[key] || 0) * (this.realm * MAX_TIER + this.tier - 1);
  }

  // EXP một lần hạ. source: 'normal' | 'leader' | 'elite' | 'boss' | 'treasure'; mapIndex: số thứ tự map; normals: số quái thường của map
  expFor(source, mapIndex, normals) {
    const e = cfg.exp;
    const inRegion = (mapIndex - 1) % 10;
    const one = e.base * (1 + e.growth) ** inRegion;
    let v;
    if (source === 'normal' || source === 'leader') v = (one * e.tableNormalCount) / Math.max(normals, 1) * (source === 'leader' ? e.leaderMul : 1);
    else if (source === 'elite') v = one * e.eliteMul;
    else if (source === 'boss') v = one * e.bossMul;
    else v = one * (e[source] || 0);
    if (realmOfMap(mapIndex) < this.realm) v *= e.lowerRealmMul;
    return v;
  }

  // EXP thưởng ngoài việc hạ quái (nhiệm vụ): units lần quái thường gốc của map, cùng luật cảnh giới thấp
  expUnits(units, mapIndex) {
    const e = cfg.exp;
    const v = units * e.base * (1 + e.growth) ** ((mapIndex - 1) % 10);
    return realmOfMap(mapIndex) < this.realm ? v * e.lowerRealmMul : v;
  }

  // Cộng EXP, trả về số tầng vừa lên
  gain(amount) {
    let up = 0;
    if (this.need === null) return 0;
    this.exp += amount;
    while (this.need !== null && this.exp >= this.need) {
      this.exp -= this.need;
      this.tier++;
      up++;
    }
    if (this.need === null) this.exp = 0;
    return up;
  }

  state() {
    return { realm: this.realm, tier: this.tier, exp: Math.round(this.exp * 100) / 100 };
  }
}

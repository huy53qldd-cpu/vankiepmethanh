import cfg from '../data/quests.json';
import pills from '../data/items/pills.json';
import monstersData from '../data/monsters.json';
import eco from '../data/economy.json';
import { BAG_SIZE, makeItem } from '../items/items.js';

// Nhiệm vụ của Cụ Tiên Chỉ (GDD 8.1): 4 đẳng cấp, giết quái / thu thập mảnh / giết thủ lĩnh / vượt tầng.
// Chỉ lo luật và tiến độ, không vẽ gì. state nằm trong bản lưu (save.data.quests):
// { offers: { de: việc, … }, active: [việc], done: { de: số lần, … }, nextId }
// Một việc: { id, level, type, map, mon?, need, have, rate?, miss?, noDeath?, died?, reward }

export const LEVELS = cfg.levels;
export const LEVEL = Object.fromEntries(LEVELS.map((l) => [l.id, l]));
export const MAX_ACTIVE = cfg.maxActive;
const MON = Object.fromEntries(monstersData.data.map((m) => [m.id, m]));

const between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const pickWeighted = (list) => {
  let r = Math.random() * list.reduce((n, x) => n + x.weight, 0);
  return list.find((x) => (r -= x.weight) < 0) || list[list.length - 1];
};
const scale = (level) => 1 + eco.growth * (level - 1);

export const pieceName = (monId) => {
  const own = cfg.pieces[monId];
  return own || `${cfg.pieces[MON[monId]?.ai] || 'Mảnh hồn'} ${MON[monId]?.name || ''}`.trim();
};

export class QuestLog {
  // maps: danh sách map; isUnlocked(def); realm(): cảnh giới đang ở; onChange(việc, sự kiện): 'step' | 'piece' | 'done' | 'died'
  constructor({ save, maps, isUnlocked, realm, onChange }) {
    this.save = save;
    this.maps = maps;
    this.isUnlocked = isUnlocked;
    this.realm = realm;
    this.onChange = onChange;
    const s = (save.data.quests ||= {});
    s.offers ||= {};
    s.active ||= [];
    s.done ||= {};
    s.nextId ||= 1;
    const ok = (q) => q && LEVEL[q.level] && q.reward && isUnlocked(this.mapOf(q)) && (!q.mon || MON[q.mon]);
    // Tầng đổi loài quái (map 31–50 có quái riêng): việc cũ nhắm loài không còn ở đó thì chuyển sang loài cùng kiểu đánh
    const doiLoai = (q) => {
      const pool = q?.mon && this.mapOf(q)?.monsters.pool.filter((id) => MON[id]);
      if (pool?.length && !pool.includes(q.mon)) q.mon = pool.find((id) => MON[id].ai === MON[q.mon]?.ai) || pool[0];
    };
    s.active.forEach(doiLoai);
    Object.values(s.offers).forEach(doiLoai);
    s.active = s.active.filter(ok);
    for (const l of LEVELS) if (!ok(s.offers[l.id])) delete s.offers[l.id];
    this.state = s;
  }

  get active() {
    return this.state.active;
  }

  get full() {
    return this.active.length >= MAX_ACTIVE;
  }

  get anyDone() {
    return this.active.some((q) => this.isDone(q));
  }

  mapOf(q) {
    return this.maps.find((m) => m.id === q.map);
  }

  isDone(q) {
    return q.have >= q.need;
  }

  // Bảng việc đang chờ nhận, đủ mỗi đẳng cấp một việc
  offers() {
    let fresh = false;
    for (const l of LEVELS) {
      if (this.state.offers[l.id]) continue;
      this.state.offers[l.id] = this.roll(l);
      fresh = true;
    }
    if (fresh) this.save.flush();
    return LEVELS.map((l) => this.state.offers[l.id]);
  }

  roll(level) {
    const open = this.maps.filter((m) => this.isUnlocked(m));
    const top = Math.max(...open.map((m) => m.index));
    // Tầng của cảnh giới thấp hơn cho ít tu vi, nên không giao việc lùi qua vùng cũ
    const low = Math.min(top, this.realm() * 10 + 1);
    const same = (a, b) => a.type === b.type && a.map === b.map && a.mon === b.mon;
    const others = [...this.active, ...Object.values(this.state.offers)];
    let q;
    for (let i = 0; i < 12; i++) {
      const job = pickWeighted(level.jobs);
      const index = Math.min(top, Math.max(low, top + between(job.map)));
      const map = open.find((m) => m.index === index) || open[open.length - 1];
      q = { level: level.id, type: job.type, map: map.id, need: between(job.need), have: 0 };
      if (job.species || job.type === 'collect') {
        const pool = map.monsters.pool.filter((id) => MON[id]);
        q.mon = pool[Math.floor(Math.random() * pool.length)];
      }
      if (job.rate) q.rate = job.rate;
      if (job.noDeath) q.noDeath = true;
      if (!others.some((o) => same(o, q))) break;
    }
    q.id = this.state.nextId++;
    q.reward = this.rollReward(level.reward, this.mapOf(q));
    return q;
  }

  // Bốc phần thưởng ngay lúc ra việc để người chơi thấy trước đúng thứ sẽ nhận
  rollReward(r, map) {
    const lucky = (x) => Math.random() < x.chance;
    const out = {
      exp: r.exp,
      coin: Math.round(r.coin * scale(map.index)),
      items: r.items.filter(lucky).map((x) => x.quality),
      pills: r.pills.filter(lucky).map((x) => [x.id, x.n]),
    };
    const mat = r.material && Object.keys(pills).find((k) => pills[k]?.kind === 'material' && pills[k].region === map.region);
    if (mat) out.pills.push([mat, r.material]);
    return out;
  }

  rerollCost(q) {
    return Math.round(cfg.reroll.coin * scale(this.mapOf(q).index));
  }

  reroll(levelId, inv) {
    const old = this.state.offers[levelId];
    const cost = this.rerollCost(old);
    if (inv.coins < cost) return false;
    inv.coins -= cost;
    inv.onChange?.();
    this.state.offers[levelId] = this.roll(LEVEL[levelId]); // việc cũ còn trong offers nên không bốc trùng lại nó
    this.save.flush();
    return true;
  }

  accept(levelId) {
    const q = this.state.offers[levelId];
    if (!q || this.full) return null;
    this.active.push(q);
    delete this.state.offers[levelId];
    this.save.flush();
    this.onChange?.(q, 'accept');
    return q;
  }

  abandon(id) {
    const i = this.active.findIndex((q) => q.id === id);
    if (i < 0) return;
    const [q] = this.active.splice(i, 1);
    this.save.flush();
    this.onChange?.(q, 'abandon');
  }

  // Trả việc, nhận thưởng. Trả về { ok, why?, items } ; túi đầy thì chưa trả được, không mất thưởng
  claim(id, game) {
    const q = this.active.find((x) => x.id === id);
    if (!q || !this.isDone(q)) return { ok: false, why: 'chua_xong' };
    const inv = game.player.inventory;
    const r = q.reward;
    if (inv.bag.length + r.items.length > BAG_SIZE) return { ok: false, why: 'tui_day' };
    this.active.splice(this.active.indexOf(q), 1);
    this.state.done[q.level] = (this.state.done[q.level] || 0) + 1;
    this.save.flush();
    const map = this.mapOf(q);
    const items = r.items.map((quality) => makeItem({ level: map.index, quality, mapElement: game.player.element, jobId: game.player.job?.id }));
    for (const it of items) inv.add(it);
    for (const [pid, n] of r.pills) inv.addPill(pid, n);
    inv.addCoins(r.coin);
    game.gainExpUnits(r.exp, map.index);
    game.saveChar();
    this.onChange?.(q, 'claim');
    return { ok: true, items };
  }

  // Một con quái vừa chết trong mê trận
  onKill(m, mapDef) {
    if (m.boss) return;
    const chief = m.leader || !!m.specialRank;
    for (const q of this.active) {
      if (q.map !== mapDef.id || this.isDone(q)) continue;
      if (q.mon && q.mon !== m.def.id) continue;
      if (q.type === 'kill') {
        if (!m.elite) this.step(q, 'step');
      } else if (q.type === 'leader') {
        if (chief) this.step(q, 'step');
      } else if (q.type === 'collect') {
        q.miss = (q.miss || 0) + 1;
        if (Math.random() < q.rate || q.miss > cfg.pity / q.rate) {
          q.miss = 0;
          this.step(q, 'piece');
        }
      }
    }
  }

  step(q, event) {
    q.have++;
    if (this.isDone(q)) {
      this.save.flush();
      event = 'done';
    }
    this.onChange?.(q, event);
  }

  // Hạ boss, qua tầng
  onClear(mapDef) {
    for (const q of this.active) {
      if (q.type !== 'clear' || q.map !== mapDef.id || this.isDone(q)) continue;
      if (q.noDeath && q.died) q.died = false; // hỏng lượt này, tầng đã mở lại từ đầu nên được thử tiếp
      else this.step(q, 'done');
    }
    this.save.flush();
  }

  onDeath(mapDef) {
    for (const q of this.active) {
      if (!q.noDeath || q.died || q.map !== mapDef.id || this.isDone(q)) continue;
      q.died = true;
      this.save.flush();
      this.onChange?.(q, 'died');
    }
  }

  // Chơi lại tầng từ đầu thì được thử lại việc "không gục ngã"
  onMapReset(mapDef) {
    for (const q of this.active) if (q.map === mapDef.id && q.died) q.died = false;
    this.onChange?.(null, 'reset');
  }

  // Con này có đang cần cho việc nào không (bản đồ nhỏ tô màu riêng)
  wants(m, mapId) {
    for (const q of this.active) {
      if (q.map !== mapId || this.isDone(q)) continue;
      if (q.type === 'leader') {
        if (m.leader || m.specialRank) return true;
      } else if (q.mon && q.mon === m.def.id) return true;
    }
    return false;
  }

  // Chữ mô tả
  title(q) {
    const name = MON[q.mon]?.name;
    if (q.type === 'kill') return name ? `Diệt ${q.need} ${name}` : `Diệt ${q.need} quái`;
    if (q.type === 'collect') return `Thu ${q.need} ${pieceName(q.mon)}`;
    if (q.type === 'leader') return `Hạ ${q.need} thủ lĩnh`;
    return q.noDeath ? 'Vượt tầng, không gục ngã' : 'Hạ boss, vượt tầng';
  }

  detail(q) {
    const map = this.mapOf(q);
    const name = MON[q.mon]?.name;
    if (q.type === 'kill') return name ? `Loài ${name} đang quấy phá, trừ bớt giúp dân làng.` : 'Loài nào cũng tính.';
    if (q.type === 'collect') return `Rơi từ ${name}, tỉ lệ ${Math.round(q.rate * 100)}%.`;
    if (q.type === 'leader') return 'Tính cả Thủ lĩnh, Yêu Tướng, Cự Yêu và Đại Yêu.';
    return q.noDeath ? `Hạ boss ${map.name} trong một lượt không gục lần nào.` : `Lấy đủ ấn triện, hạ boss và nhổ cọc ở ${map.name}.`;
  }

  // Chữ ngắn cho ô theo dõi trong trận
  short(q) {
    if (q.type === 'kill') return MON[q.mon]?.name || 'Diệt quái';
    if (q.type === 'collect') return pieceName(q.mon);
    if (q.type === 'leader') return 'Hạ thủ lĩnh';
    return q.noDeath ? 'Vượt tầng không gục' : 'Vượt tầng';
  }
}

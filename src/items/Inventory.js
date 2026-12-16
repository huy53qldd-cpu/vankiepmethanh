import eco from '../data/economy.json';
import { BAG_SIZE, BASES, slotOf, sumStats } from './items.js';
import { deathLoss, makeStock, salvageValue, sellPrice, buyPrice, today, upgradeCost } from './economy.js';

export const STORE_SIZE = eco.store;
const valid = (list) => (list || []).filter((it) => it && BASES[it.base]);

// Túi đồ, đồ đang mặc, tiền đồng, đồng vụn, kho ở làng, hàng chợ phiên. Giữ khi chết và khi chơi lại map (GDD 2.3).
export class Inventory {
  constructor(saved, onChange) {
    this.bag = valid(saved?.bag);
    this.store = valid(saved?.store);
    this.equipped = {};
    for (const [slot, it] of Object.entries(saved?.equipped || {})) if (it && BASES[it.base]) this.equipped[slot] = it;
    this.coins = saved?.coins || 0;
    this.scrap = saved?.scrap || 0;
    // Đan dược, nguyên liệu (việc 3.7): { id: số lượng }
    this.pills = { ...(saved?.pills || {}) };
    this.shop = { day: saved?.shop?.day || '', items: valid(saved?.shop?.items) };
    this.onChange = onChange;
    this.unseen = false; // có món mới chưa xem
  }

  get full() {
    return this.bag.length >= BAG_SIZE;
  }

  get storeFull() {
    return this.store.length >= STORE_SIZE;
  }

  state() {
    const { bag, equipped, coins, scrap, store, shop, pills } = this;
    return { bag, equipped, coins, scrap, store, shop, pills };
  }

  stats(heroEl) {
    return sumStats(this.equipped, heroEl);
  }

  isWorn(it) {
    return this.equipped[slotOf(it)] === it;
  }

  add(it) {
    if (this.full) return false;
    this.bag.push(it);
    this.unseen = true;
    this.onChange();
    return true;
  }

  // Lấy món ra khỏi túi; false nếu không có trong túi
  take(it) {
    const i = this.bag.indexOf(it);
    if (i < 0) return false;
    this.bag.splice(i, 1);
    return true;
  }

  equip(it) {
    const i = this.bag.indexOf(it);
    if (i < 0) return;
    const slot = slotOf(it);
    const old = this.equipped[slot];
    if (old) this.bag[i] = old;
    else this.bag.splice(i, 1);
    this.equipped[slot] = it;
    this.onChange();
  }

  unequip(it) {
    const slot = slotOf(it);
    if (this.equipped[slot] !== it || this.full) return;
    delete this.equipped[slot];
    this.bag.push(it);
    this.onChange();
  }

  discard(it) {
    if (this.take(it)) this.onChange();
  }

  addCoins(n) {
    this.coins += n;
    this.onChange();
  }

  // Chết: mất một phần tiền đang mang (GDD 2.3). Trả về số tiền mất
  loseCoins() {
    const n = deathLoss(this.coins);
    if (n) this.addCoins(-n);
    return n;
  }

  // Ông thủ từ: cất vào kho / lấy ra
  toStore(it) {
    if (this.storeFull || !this.take(it)) return;
    this.store.push(it);
    this.onChange();
  }

  fromStore(it) {
    const i = this.store.indexOf(it);
    if (i < 0 || this.full) return;
    this.store.splice(i, 1);
    this.bag.push(it);
    this.onChange();
  }

  // Thợ rèn. Trả về 'ok' | 'fail' | null (không đủ tiền, đồng vụn, hoặc đã tối đa)
  upgrade(it, rng = Math.random) {
    const c = upgradeCost(it);
    if (!c || this.coins < c.coin || this.scrap < c.scrap) return null;
    this.scrap -= c.scrap;
    const ok = rng() < c.chance;
    if (ok) {
      this.coins -= c.coin;
      it.upgrade = c.level;
    }
    this.onChange();
    return ok ? 'ok' : 'fail';
  }

  salvage(it) {
    if (!this.take(it)) return 0;
    const n = salvageValue(it);
    this.scrap += n;
    this.onChange();
    return n;
  }

  // Bà hàng chợ phiên: sang ngày mới thì đổi hàng
  openShop(level, jobId = null) {
    if (this.shop.day === today()) return;
    this.shop = { day: today(), items: makeStock(level, jobId) };
    this.onChange();
  }

  sell(it) {
    if (!this.take(it)) return 0;
    const n = sellPrice(it);
    this.addCoins(n);
    return n;
  }

  buy(it) {
    const i = this.shop.items.indexOf(it);
    const price = buyPrice(it);
    if (i < 0 || this.full || this.coins < price) return false;
    this.shop.items.splice(i, 1);
    this.coins -= price;
    this.bag.push(it);
    this.onChange();
    return true;
  }

  // Số đan / nguyên liệu đang có
  count(id) {
    return this.pills[id] || 0;
  }

  addPill(id, n = 1) {
    this.pills[id] = Math.max(0, this.count(id) + n);
    this.onChange?.();
  }

  // Mua ở Ông lang: đủ tiền và chưa mang tối đa
  buyPill(def, id) {
    if (this.coins < def.price || this.count(id) >= def.carry) return false;
    this.coins -= def.price;
    this.addPill(id);
    return true;
  }

  // Luyện theo công thức { nguyên liệu: số, coins: tiền }
  canBrew(recipe) {
    return Object.entries(recipe).every(([k, n]) => (k === 'coins' ? this.coins : this.count(k)) >= n);
  }

  brew(recipe, id) {
    if (!this.canBrew(recipe)) return false;
    for (const [k, n] of Object.entries(recipe)) {
      if (k === 'coins') this.coins -= n;
      else this.pills[k] -= n;
    }
    this.addPill(id);
    return true;
  }
}

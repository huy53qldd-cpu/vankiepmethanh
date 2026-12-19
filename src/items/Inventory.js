import eco from '../data/economy.json';
import { BAG_SIZE, BASES, freshUid, giaiOf, normalizeItem, slotOf, sumStats } from './items.js';
import { deathLoss, makeStock, salvageValue, sellPrice, buyPrice, today, upgradeCost } from './economy.js';

export const STORE_SIZE = eco.store;
const valid = (list) => (list || []).map(normalizeItem).filter((it) => it && BASES[it.base]);

// Túi đồ, đồ đang mặc (7 ô), tiền đồng, đồng vụn, kho ở làng, hàng chợ phiên khóa theo Phẩm Giai.
export class Inventory {
  constructor(saved, onChange) {
    const seen = new Set();
    const ensureUnique = (it) => {
      if (!it) return null;
      if (!it.uid || seen.has(it.uid)) it.uid = freshUid();
      seen.add(it.uid);
      return it;
    };
    this.bag = valid(saved?.bag).map(ensureUnique);
    this.store = valid(saved?.store).map(ensureUnique);
    this.equipped = {};
    for (const [slot, rawIt] of Object.entries(saved?.equipped || {})) {
      const it = ensureUnique(normalizeItem(rawIt));
      if (it && BASES[it.base]) this.equipped[slot] = it;
    }
    this.coins = saved?.coins || 0;
    this.scrap = saved?.scrap || 0;
    this.pills = { ...(saved?.pills || {}) };
    this.shop = {
      day: saved?.shop?.day || '',
      giai: saved?.shop?.giai || '',
      job: saved?.shop?.job || '',
      items: valid(saved?.shop?.items).map(ensureUnique),
    };
    this.onChange = onChange;
    this.unseen = false;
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
    const norm = normalizeItem(it);
    if (!norm) return false;
    this.bag.push(norm);
    this.unseen = true;
    this.onChange();
    return true;
  }

  take(it) {
    const i = this.bag.indexOf(it);
    if (i < 0) return false;
    this.bag.splice(i, 1);
    return true;
  }

  equip(itOrUid) {
    const it = typeof itOrUid === 'string' ? this.bag.find((x) => x.uid === itOrUid) : itOrUid;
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

  loseCoins() {
    const n = deathLoss(this.coins);
    if (n) this.addCoins(-n);
    return n;
  }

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

  // Luyện Khí Thuật (+1 -> +15): hỗ trợ Chân Hỏa Tinh Hoa (+20% tỷ lệ) & Linh Phù Hộ Khí (giữ cấp không tụt từ +7 trở lên)
  upgrade(it, optsOrRng = {}, maybeRng = Math.random) {
    const isFn = typeof optsOrRng === 'function';
    const opts = isFn ? {} : optsOrRng || {};
    const rng = isFn ? optsOrRng : maybeRng;
    const useChanHoa = !!opts.useChanHoa && this.count('chan_hoa_tinh_hoa') > 0;
    const useHoKhi = !!opts.useHoKhi && this.count('linh_phu_ho_khi') > 0;
    const c = upgradeCost(it, { useChanHoa });
    if (!c || this.coins < c.coin || this.scrap < c.scrap) return null;
    this.scrap -= c.scrap;
    if (useChanHoa && c.baseChance < 1) this.addPill('chan_hoa_tinh_hoa', -1);
    const ok = rng() < c.chance;
    let outcome = 'ok';
    if (ok) {
      this.coins -= c.coin;
      it.upgrade = c.level;
      outcome = 'ok';
    } else {
      this.coins -= Math.max(1, Math.floor(c.coin * 0.35));
      if (c.riskDrop) {
        if (useHoKhi) {
          this.addPill('linh_phu_ho_khi', -1);
          outcome = 'protected';
        } else {
          it.upgrade = Math.max(0, (it.upgrade || 0) - 1);
          outcome = 'dropped';
        }
      } else {
        outcome = 'fail';
      }
    }
    this.onChange();
    return outcome;
  }

  salvage(it) {
    if (!this.take(it)) return 0;
    const n = salvageValue(it);
    this.scrap += n;
    this.onChange();
    return n;
  }

  // Bà hàng chợ phiên: đổi hàng khi sang ngày mới HOẶC khi người chơi đột phá sang Phẩm Giai / Nghề mới
  openShop(level, jobId = null) {
    const gId = giaiOf(level).id;
    const jKey = jobId || 'tan_tu';
    const hasOutOfTier = this.shop.items.some((it) => it.rarity !== gId);
    if (this.shop.day === today() && this.shop.giai === gId && this.shop.job === jKey && this.shop.items.length > 0 && !hasOutOfTier) return;
    this.shop = { day: today(), giai: gId, job: jKey, items: makeStock(level, jobId) };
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

  count(id) {
    return this.pills[id] || 0;
  }

  addPill(id, n = 1) {
    this.pills[id] = Math.max(0, this.count(id) + n);
    this.onChange?.();
  }

  buyPill(def, id) {
    if (this.coins < def.price || this.count(id) >= def.carry) return false;
    this.coins -= def.price;
    this.addPill(id);
    return true;
  }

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

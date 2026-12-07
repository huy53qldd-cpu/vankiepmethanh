import { BAG_SIZE, BASES, slotOf, sumStats } from './items.js';

// Túi đồ và đồ đang mặc. Giữ khi chết và khi chơi lại map (GDD 2.3).
export class Inventory {
  constructor(saved, onChange) {
    this.bag = (saved?.bag || []).filter((it) => BASES[it.base]);
    this.equipped = {};
    for (const [slot, it] of Object.entries(saved?.equipped || {})) if (it && BASES[it.base]) this.equipped[slot] = it;
    this.onChange = onChange;
    this.unseen = false; // có món mới chưa xem
  }

  get full() {
    return this.bag.length >= BAG_SIZE;
  }

  state() {
    return { bag: this.bag, equipped: this.equipped };
  }

  stats(heroEl) {
    return sumStats(this.equipped, heroEl);
  }

  add(it) {
    if (this.full) return false;
    this.bag.push(it);
    this.unseen = true;
    this.onChange();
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
    const i = this.bag.indexOf(it);
    if (i < 0) return;
    this.bag.splice(i, 1);
    this.onChange();
  }
}

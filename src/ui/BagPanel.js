import { BAG_SIZE, RARITY, SLOTS, describe, fitText, itemName, slotOf } from '../items/items.js';
import elements from '../data/elements.json';

// Màn túi đồ: trái = đồ đang mặc, giữa = túi, phải = chi tiết món đang chọn (so với món đang mặc).
// Game tạm dừng khi mở. Dùng pointerdown vì trang chặn cử chỉ chạm mặc định.

const slotName = Object.fromEntries(SLOTS.map((s) => [s.id, s.name]));

export class BagPanel {
  constructor(el, btn, player, onClick, canOpen) {
    this.el = el;
    this.btn = btn;
    this.player = player;
    this.inv = player.inventory;
    this.selected = null;
    this.askDrop = false;
    this.wornEl = el.querySelector('.worn');
    this.gridEl = el.querySelector('.grid');
    this.infoEl = el.querySelector('.info');
    this.statEl = el.querySelector('.stats');
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const t = e.target.closest('[data-uid],[data-do]');
      if (!t) return;
      e.preventDefault();
      onClick();
      if (t.dataset.uid) this.select(t.dataset.uid);
      else this.act(t.dataset.do);
    });
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!canOpen()) return;
      onClick();
      this.open();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open() {
    this.inv.unseen = false;
    this.selected = null;
    this.askDrop = false;
    this.el.hidden = false;
    this.draw();
  }

  close() {
    this.el.hidden = true;
  }

  update() {
    this.btn.classList.toggle('new', this.inv.unseen);
  }

  select(uid) {
    this.selected = [...this.inv.bag, ...Object.values(this.inv.equipped)].find((i) => i.uid === uid) || null;
    this.askDrop = false;
    this.draw();
  }

  act(what) {
    const it = this.selected;
    if (what === 'close') return this.close();
    if (what === 'drop' && !this.askDrop) {
      this.askDrop = true;
      return this.draw();
    }
    this.askDrop = false;
    if (what === 'equip') this.inv.equip(it);
    if (what === 'unequip') this.inv.unequip(it);
    if (what === 'drop') {
      this.inv.discard(it);
      this.selected = null;
    }
    this.draw();
  }

  cell(it, label = '') {
    if (!it) return `<div class="cell empty">${label}</div>`;
    const dot = elements.palettes[it.element].primary;
    return `<div class="cell${it === this.selected ? ' on' : ''}" data-uid="${it.uid}" style="--c:${RARITY[it.rarity].color}"><i style="background:${dot}"></i>${slotName[slotOf(it)]}</div>`;
  }

  draw() {
    const { inv, player: p } = this;
    this.wornEl.innerHTML = SLOTS.map((s) => this.cell(inv.equipped[s.id], s.name)).join('');
    this.gridEl.innerHTML = Array.from({ length: BAG_SIZE }, (_, i) => this.cell(inv.bag[i])).join('');
    this.statEl.textContent = `Máu ${p.maxHp} · Công ${Math.round(p.atk * 10) / 10} · Giáp ${Math.round(p.armor)} · Kháng phép ${Math.round(p.magicResist)}`;
    const it = this.selected;
    if (!it) {
      this.infoEl.innerHTML = `<p>${inv.bag.length || Object.keys(inv.equipped).length ? 'Chạm một món để xem.' : 'Túi trống. Hạ quái để nhặt đồ.'}</p>`;
      return;
    }
    const worn = inv.equipped[slotOf(it)];
    const r = RARITY[it.rarity];
    const lines = describe(it, p.element, worn)
      .map((l) => `<div class="${l.affix ? 'affix' : ''}">${l.text}${l.diff ? ` <span class="${l.up ? 'up' : 'down'}">${l.diff}</span>` : ''}</div>`)
      .join('');
    const buttons =
      worn === it
        ? `<button data-do="unequip">${inv.full ? 'Túi đầy' : 'Tháo'}</button>`
        : `<button data-do="equip" class="main">Mặc</button><button data-do="drop">${this.askDrop ? 'Bỏ hẳn?' : 'Bỏ'}</button>`;
    this.infoEl.innerHTML = `<b style="color:${r.color}">${itemName(it)}</b><small>${r.name}${worn === it ? ' · đang mặc' : ''}</small>${lines}<small>${fitText(it, p.element)}</small><div class="row">${buttons}</div>`;
  }
}

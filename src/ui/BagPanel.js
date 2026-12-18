import { BAG_SIZE } from '../items/items.js';
import { reductionPercent } from '../combat/damage.js';
import { cells, infoHtml, purseHtml, wornCells } from './itemView.js';

// Màn túi đồ: trái = đồ đang mặc, giữa = túi, phải = chi tiết món đang chọn (so với món đang mặc).
// Game tạm dừng khi mở. Dùng pointerdown vì trang chặn cử chỉ chạm mặc định.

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
    this.titleEl = el.querySelector('.bag-head b');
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

  draw() {
    const { inv, player: p, selected: it } = this;
    if (this.titleEl) {
      this.titleEl.textContent = p.name ? `Túi đồ · ${p.name}` : 'Túi đồ';
    }
    this.wornEl.innerHTML = wornCells(inv, it);
    this.gridEl.innerHTML = cells(inv.bag, BAG_SIZE, it);
    const physRed = Math.round(reductionPercent(p.armor));
    const magRed = Math.round(reductionPercent(p.magicResist));
    const totalAtk = Math.round(p.atk * 10) / 10;
    const baseAtk = Math.round((p.baseAtk || 0) * 10) / 10;
    const bonusAtk = Math.round((p.bonusAtk || 0) * 10) / 10;
    this.statEl.innerHTML = `Máu ${p.maxHp} · Công ${totalAtk} <small>(${baseAtk}+${bonusAtk})</small> · Giáp ${Math.round(p.armor)} <small>(−${physRed}% VL)</small> · Kháng phép ${Math.round(p.magicResist)} <small>(−${magRed}% Phép)</small> ${purseHtml(inv)}`;
    if (!it) {
      this.infoEl.innerHTML = `<p>${inv.bag.length || Object.keys(inv.equipped).length ? 'Chạm một món để xem.' : 'Túi trống. Hạ quái để nhặt đồ.'}</p>`;
      return;
    }
    const buttons = inv.isWorn(it)
      ? `<button data-do="unequip">${inv.full ? 'Túi đầy' : 'Tháo'}</button>`
      : `<button data-do="equip" class="main">Mặc</button><button data-do="drop">${this.askDrop ? 'Bỏ hẳn?' : 'Bỏ'}</button>`;
    this.infoEl.innerHTML = infoHtml(it, p, `<div class="row">${buttons}</div>`);
  }
}

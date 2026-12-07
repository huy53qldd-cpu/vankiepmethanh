import elements from '../data/elements.json';
import { EFFECTS } from '../combat/Status.js';

// Màn chọn hành nhân vật (GDD 4.1). Hiện lần đầu vào game; bản thử cho đổi lại trong menu.
const TEXT = {
  kim: 'Giảm giáp của quái',
  moc: 'Gây độc, mất máu dần',
  thuy: 'Làm quái chậm lại',
  hoa: 'Đủ 3 ấn lửa thì nổ lan',
  tho: 'Giữ chân quái tại chỗ',
};

export class ElementPicker {
  constructor(el, onClick, onPick) {
    this.el = el;
    const name = (id) => elements.palettes[id].name;
    el.querySelector('.els').innerHTML = elements.order
      .map((id) => {
        const p = elements.palettes[id];
        const weak = elements.order.find((o) => elements.overcomes[o] === id);
        return `<button data-el="${id}" style="--c:${p.primary};--d:${p.dark}"><b>${p.name}</b><em>${EFFECTS[id].name}</em><span>${TEXT[id]}</span><small>Khắc ${name(elements.overcomes[id])} · Bị ${name(weak)} khắc</small></button>`;
      })
      .join('');
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const b = e.target.closest('[data-el]');
      if (!b) return;
      e.preventDefault();
      onClick();
      this.el.hidden = true;
      onPick(b.dataset.el);
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open(current) {
    for (const b of this.el.querySelectorAll('[data-el]')) b.classList.toggle('on', b.dataset.el === current);
    this.el.hidden = false;
  }
}

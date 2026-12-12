// Menu tạm dừng (GDD 9.1, 11.6, 12.3): nhạc, tiếng hiệu ứng, mức đồ họa, hiện FPS, đo FPS, chơi lại từ đầu.
export class Menu {
  // items: [{ label(vừa mở menu?) → chữ, act() → true thì đóng menu, show() → false thì ẩn }]
  // Dùng pointerdown vì trang chặn cử chỉ chạm mặc định, iPhone không sinh sự kiện click.
  constructor(el, openBtn, items, onClick) {
    this.el = el;
    this.buttons = [];
    const list = el.querySelector('.menu-list');
    for (const it of items) {
      const b = document.createElement('button');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onClick();
        if (it.act()) this.close();
        else this.refresh();
      });
      list.appendChild(b);
      this.buttons.push([b, it]);
    }
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    openBtn?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick();
      this.open();
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  open() {
    this.refresh(true);
    this.el.hidden = false;
  }

  close() {
    this.el.hidden = true;
  }

  refresh(opening = false) {
    for (const [b, it] of this.buttons) {
      b.hidden = !!it.show && !it.show();
      b.textContent = it.label(opening);
    }
  }
}

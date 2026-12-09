import elements from '../data/elements.json';

// Màn chọn hành nhân vật (GDD 4.1): ngôi sao tương sinh, tương khắc (hình Gemini vẽ).
// Chạm một hành: ô tròn sáng lên, phóng vào giữa, bảng giải thích hiện bên dưới. Bấm "Chọn" mới nhận, chạm ra ngoài bảng thì về lại ngôi sao.
// Hiện lần đầu vào game; bản thử cho đổi lại trong menu.
// Lời giới thiệu HUY duyệt 2026-12-09
const TEXT = {
  kim: 'Cao thủ phá giáp, đến từ thành cổ Cổ Loa, nơi lò đúc đồng đỏ lửa ngày đêm, rèn nên những kim tu mà không áo giáp nào cản nổi.',
  moc: 'Cao thủ dụng độc, đến từ vùng núi Tây Bắc, nơi sản sinh ra những độc tu vang danh khắp Đại Việt.',
  thuy: 'Cao thủ ngự thủy, đến từ cửa sông Bạch Đằng, nơi những thủy tu mượn sức con nước, ghìm bước muôn quân.',
  hoa: 'Cao thủ dụng hỏa, đến từ miền gió Lào xứ Nghệ, nơi những hỏa tu chỉ cần ba ấn lửa là thiêu rụi cả bầy yêu quái.',
  tho: 'Cao thủ trấn địa, đến từ núi đá Hoa Lư, nơi những thổ tu chỉ một lần giậm chân, kẻ địch liền chôn chân tại chỗ.',
};

// Tâm từng ô tròn trong hình ngu_hanh.webp (0..1)
const SPOT = { kim: [0.5, 0.161], thuy: [0.857, 0.419], moc: [0.72, 0.839], hoa: [0.279, 0.839], tho: [0.143, 0.419] };

const nameOf = (id) => elements.palettes[id].name;

export class ElementPicker {
  constructor(el, onClick, onPick) {
    this.el = el;
    this.zoomed = null;
    this.zoomAt = 0;
    const spots = elements.order
      .map((id) => {
        const [x, y] = SPOT[id];
        return `<div class="hanh" data-el="${id}" style="--x:${x};--y:${y};--c:${elements.palettes[id].primary}"><b>${nameOf(id)}</b></div>`;
      })
      .join('');
    el.innerHTML = `<div class="nh-chu trai"><p class="panel-title">Chọn hành cho nhân vật</p><p>Chạm một hành để xem</p></div>
      <div class="sao"><div class="sao-hinh"></div>${spots}</div>
      <div class="nh-chu phai"><p class="sinh">Mũi tên vàng: tương sinh</p><p class="khac">Mũi tên đỏ: tương khắc</p></div>
      <div class="panel nh-bang"></div>`;
    this.star = el.querySelector('.sao');
    this.info = el.querySelector('.nh-bang');
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      // Vừa phóng vào thì bỏ qua cú chạm thứ hai, tránh chọn nhầm
      if (this.zoomed && performance.now() - this.zoomAt < 350) return;
      if (!this.zoomed) {
        const spot = e.target.closest('[data-el]');
        if (!spot) return;
        onClick();
        this.zoom(spot.dataset.el);
        return;
      }
      const act = e.target.closest('[data-do]')?.dataset.do;
      if (!act && e.target.closest('.nh-bang')) return;
      onClick();
      const id = this.zoomed;
      this.zoom(null);
      if (act !== 'pick') return;
      this.el.hidden = true;
      onPick(id);
    });
  }

  get isOpen() {
    return !this.el.hidden;
  }

  // id: hành đang xem, null thì về lại cả ngôi sao
  zoom(id) {
    this.zoomed = id;
    this.zoomAt = performance.now();
    this.el.classList.toggle('xem', !!id);
    for (const b of this.el.querySelectorAll('.hanh')) b.classList.toggle('sang', b.dataset.el === id);
    if (!id) return;
    const [x, y] = SPOT[id];
    this.star.style.setProperty('--px', x);
    this.star.style.setProperty('--py', y);
    this.info.style.setProperty('--c', elements.palettes[id].primary);
    this.info.innerHTML = `<p class="panel-title">${nameOf(id)}</p><p class="nh-ta">${TEXT[id]}</p>
      <div class="row"><button data-do="pick" class="main">Chọn ${nameOf(id)}</button></div>`;
  }

  open(current) {
    this.zoom(null);
    for (const b of this.el.querySelectorAll('.hanh')) b.classList.toggle('on', b.dataset.el === current);
    this.el.hidden = false;
  }
}

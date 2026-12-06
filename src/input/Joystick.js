// Joystick ảo (GDD 9.1): xuất hiện tại chỗ ngón tay chạm trong nửa trái màn hình.
// Đọc kết quả qua joystick.x, joystick.y (mỗi trục -1..1; y dương = đẩy lên trên màn hình)
// và joystick.active.

export class Joystick {
  constructor(root, cfg) {
    this.cfg = cfg;
    this.x = 0;
    this.y = 0;
    this.active = false;
    this.pointerId = null;
    this.cx = 0;
    this.cy = 0;

    this.base = document.createElement('div');
    this.base.className = 'joy-base';
    this.knob = document.createElement('div');
    this.knob.className = 'joy-knob';
    this.base.appendChild(this.knob);
    root.appendChild(this.base);

    const size = cfg.radius * 2;
    this.base.style.width = this.base.style.height = `${size}px`;
    this.knob.style.width = this.knob.style.height = `${Math.round(size * 0.45)}px`;

    this.showIdle();

    window.addEventListener('pointerdown', (e) => this.onDown(e), { passive: false });
    window.addEventListener('pointermove', (e) => this.onMove(e), { passive: false });
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', (e) => this.onUp(e));
    window.addEventListener('blur', () => this.release());
    window.addEventListener('resize', () => {
      if (!this.active) this.showIdle();
    });
  }

  // Khi không chạm: hiện joystick mờ ở góc trái dưới để người chơi biết chỗ điều khiển
  showIdle() {
    if (!this.cfg.idleHint) {
      this.base.style.display = 'none';
      return;
    }
    this.base.style.display = 'block';
    this.base.classList.add('idle');
    this.placeAt(this.cfg.idleHintX, window.innerHeight - this.cfg.idleHintY);
    this.setKnob(0, 0);
  }

  placeAt(x, y) {
    this.cx = x;
    this.cy = y;
    this.base.style.transform = `translate(${x - this.cfg.radius}px, ${y - this.cfg.radius}px)`;
  }

  setKnob(dx, dy) {
    this.knob.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px)`;
  }

  onDown(e) {
    if (this.pointerId !== null) return;
    if (e.clientX > window.innerWidth * this.cfg.zoneWidth) return;
    if (e.target.closest && e.target.closest('[data-ui]')) return;
    e.preventDefault();
    this.pointerId = e.pointerId;
    this.active = true;
    this.base.classList.remove('idle');
    this.base.style.display = 'block';
    this.placeAt(e.clientX, e.clientY);
    this.update(e.clientX, e.clientY);
  }

  onMove(e) {
    if (e.pointerId !== this.pointerId) return;
    e.preventDefault();
    this.update(e.clientX, e.clientY);
  }

  onUp(e) {
    if (e.pointerId !== this.pointerId) return;
    this.release();
  }

  release() {
    this.pointerId = null;
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.showIdle();
  }

  update(px, py) {
    const r = this.cfg.radius;
    let dx = px - this.cx;
    let dy = py - this.cy;
    const len = Math.hypot(dx, dy);
    if (len > r) {
      dx = (dx / len) * r;
      dy = (dy / len) * r;
    }
    this.setKnob(dx, dy);

    let nx = dx / r;
    let ny = -dy / r;
    const mag = Math.hypot(nx, ny);
    const dz = this.cfg.deadZone;
    if (mag < dz) {
      nx = ny = 0;
    } else {
      // Bỏ vùng chết rồi giãn lại về 0..1 để đẩy nhẹ vẫn đi chậm mượt
      const k = (mag - dz) / (1 - dz) / mag;
      nx *= k;
      ny *= k;
    }
    this.x = nx;
    this.y = ny;
  }
}

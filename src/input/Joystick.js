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

    // Đầu dò ẩn đọc vùng an toàn tai thỏ / Dynamic Island của điện thoại (Lỗi #27 PLAN.md)
    this.safeProbe = document.createElement('div');
    this.safeProbe.style.cssText =
      'position:fixed;left:env(safe-area-inset-left,0px);bottom:env(safe-area-inset-bottom,0px);width:0;height:0;pointer-events:none;visibility:hidden;';
    root.appendChild(this.safeProbe);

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

  // Khi không chạm: hiện joystick mờ ở góc trái dưới (tránh vùng tai thỏ safe-area-inset) để người chơi biết chỗ điều khiển
  showIdle() {
    if (!this.cfg.idleHint) {
      this.base.style.display = 'none';
      return;
    }
    this.base.style.display = 'block';
    this.base.classList.add('idle');
    const safeL = this.safeProbe?.offsetLeft || 0;
    const safeB = window.innerHeight - (this.safeProbe?.offsetTop || window.innerHeight);
    this.placeAt(this.cfg.idleHintX + safeL, window.innerHeight - this.cfg.idleHintY - Math.max(0, safeB * 0.5));
    this.setKnob(0, 0);
  }

  placeAt(x, y) {
    const r = this.cfg.radius;
    const safeL = this.safeProbe?.offsetLeft || 0;
    const safeB = Math.max(0, window.innerHeight - (this.safeProbe?.offsetTop || window.innerHeight));
    const minX = safeL + r + 8;
    const maxX = Math.max(minX, window.innerWidth * this.cfg.zoneWidth - r * 0.25);
    const minY = r + 54;
    const maxY = Math.max(minY, window.innerHeight - safeB - r - 8);
    this.cx = Math.min(maxX, Math.max(minX, x));
    this.cy = Math.min(maxY, Math.max(minY, y));
    this.base.style.transform = `translate(${this.cx - r}px, ${this.cy - r}px)`;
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

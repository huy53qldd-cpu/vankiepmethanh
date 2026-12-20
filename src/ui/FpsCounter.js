// Bộ đếm FPS (GDD 12.3). Chạm vào để làm mờ / hiện lại.
// Sau này sẽ chuyển công tắc bật/tắt vào menu.
export class FpsCounter {
  // probe(): trả thêm số đo để tìm chỗ nặng trên điện thoại (mở game với ?do_may=1)
  constructor(el, probe = null) {
    this.el = el;
    this.probe = probe;
    this.frames = 0;
    this.acc = 0;
    this.value = 0;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      el.classList.toggle('hidden-text');
    });
  }

  update(dt) {
    this.frames++;
    this.acc += dt;
    if (this.acc >= 0.5) {
      this.value = Math.round(this.frames / this.acc);
      this.el.textContent = `${this.value} FPS${this.probe ? this.probe(this.frames) : ''}`;
      this.frames = 0;
      this.acc = 0;
    }
  }
}

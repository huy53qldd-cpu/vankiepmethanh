// Bộ đếm FPS (GDD 12.3). Chạm vào để làm mờ / hiện lại.
// Sau này sẽ chuyển công tắc bật/tắt vào menu.
export class FpsCounter {
  constructor(el) {
    this.el = el;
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
      this.el.textContent = `${this.value} FPS`;
      this.frames = 0;
      this.acc = 0;
    }
  }
}

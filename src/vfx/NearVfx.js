// Hiệu ứng DUY TRÌ chỉ chạy khi nhân vật ở gần và chỗ đó đã khám phá (đỡ tốn hạt, không lộ qua mây mù).
// Gọi update(on) mỗi khung; ra xa thì tắt ngay, lại gần thì tự bật lại.

const RANGE = [20, 24]; // [gần hơn thì bật, xa hơn thì tắt] (m)

export class NearVfx {
  constructor(game, vfxId, opts, range = RANGE) {
    this.range = range;
    this.game = game;
    this.vfxId = vfxId;
    this.opts = opts;
    this.handle = null;
    this.starts = 0; // tăng mỗi lần hiệu ứng được tạo lại
  }

  get alive() {
    return !!this.handle && this.game.vfx.isAlive(this.handle);
  }

  update(on) {
    const { game: g, opts } = this;
    const o = opts.origin;
    const d = Math.hypot(o.x - g.player.pos.x, o.z - g.player.pos.z);
    if (this.alive) {
      if (!on || d > this.range[1]) this.stop();
      return;
    }
    this.handle = null;
    if (!on || d > this.range[0] || !g.fog.isExploredAt(o.x, o.z)) return;
    this.handle = g.vfx.play(this.vfxId, opts);
    if (this.handle) this.starts++;
  }

  retrigger() {
    if (this.handle) this.game.vfx.retrigger(this.handle);
  }

  // Kết thúc có nhịp fade (vỡ khiên, nhặt ấn, mở kết giới)
  release() {
    if (this.handle) this.game.vfx.release(this.handle);
    this.handle = null;
  }

  stop() {
    if (this.handle) this.game.vfx.stop(this.handle);
    this.handle = null;
  }
}

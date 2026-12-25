import Q from '../data/quality.json';
import { Bloom } from './Bloom.js';
import { datPhanCay } from '../map/Jungle.js';
import { datPhanCanh } from '../map/CanhRieng.js';

// Mức đồ họa Thấp / Trung / Cao và chế độ Tự chọn (GDD 12.3).

const ORDER = ['low', 'mid', 'high'];

export class Quality {
  constructor({ renderer, sun, resize, vfx }) {
    Object.assign(this, { renderer, sun, resize, vfx });
    this.bloom = new Bloom(renderer);
    this.mode = 'auto';
    this.frames = 0;
    this.acc = 0;
    this.strikes = 0;
    this.shadowTick = 0;
  }

  get label() {
    const name = Q.levels[this.level].name;
    return this.mode === 'auto' ? `Tự chọn (${name})` : name;
  }

  set(mode) {
    this.mode = Q.levels[mode] ? mode : 'auto';
    const touch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.apply(this.mode === 'auto' ? (touch ? 'mid' : 'high') : this.mode);
  }

  next() {
    const list = ['auto', ...ORDER];
    this.set(list[(list.indexOf(this.mode) + 1) % list.length]);
    return this.mode;
  }

  apply(level) {
    this.level = level;
    const c = Q.levels[level];
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, c.maxPixelRatio) * c.renderScale * (window.__tiLeHud || 1));
    const hasShadow = c.shadow > 0;
    this.renderer.shadowMap.enabled = hasShadow;
    this.sun.castShadow = hasShadow;
    const s = this.sun.shadow;
    if (hasShadow) s.mapSize.set(c.shadow, c.shadow);
    if (s.map) {
      s.map.dispose();
      s.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.bloom.setConfig(c.bloom);
    this.vfx.quality = level;
    datPhanCay(c.foliage ?? 1);
    datPhanCanh(c.foliage ?? 1);
    this.resize();
    this.restartMeasure();
  }

  // Gọi trước mỗi lần vẽ cảnh: mức Thấp chỉ vẽ lại bóng cách khung cho nhẹ máy
  beforeRender() {
    const every = Q.levels[this.level].shadowEvery || 1;
    this.renderer.shadowMap.autoUpdate = every === 1;
    this.shadowTick = (this.shadowTick + 1) % every;
    if (every > 1 && this.shadowTick === 0) this.renderer.shadowMap.needsUpdate = true;
  }

  restartMeasure() {
    this.frames = this.acc = this.strikes = 0;
  }

  // dt thật của khung hình (giây). Tự chọn: máy đuối thì hạ 1 mức, không tự tăng lại để khỏi nhấp nháy.
  measure(dt) {
    if (this.mode !== 'auto' || this.level === 'low') return;
    if (dt > 0.5) return this.restartMeasure(); // vừa chuyển ứng dụng
    this.frames++;
    this.acc += dt;
    if (this.acc < Q.auto.window) return;
    const fps = this.frames / this.acc;
    this.frames = this.acc = 0;
    this.strikes = fps < Q.auto.minFps ? this.strikes + 1 : 0;
    if (this.strikes >= Q.auto.strikes) this.apply(ORDER[ORDER.indexOf(this.level) - 1]);
  }
}

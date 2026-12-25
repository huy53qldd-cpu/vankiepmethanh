import * as THREE from 'three';
import timingTable from '../data/vfx_timing.json';
import elements from '../data/elements.json';
import { createPlaceholder } from './placeholder/index.js';
import { donHieuUng } from '../render/giuChuongTrinh.js';

// Quản lý vòng đời hiệu ứng (GDD 11.5).
// - Tìm hiệu ứng thật trong src/vfx/effects/<vfxId>.js (của AI VFX); chưa có thì dùng hiệu ứng tạm.
// - Chạy 3 nhịp charge → burst → fade theo timing (ms). Hiệu ứng DUY TRÌ (loop) giữ nhịp burst
//   cho tới khi gọi release().
// - Giới hạn số hạt toàn cục theo mức đồ họa; rung màn hình và khựng hình (hit-stop) do đây quản lý.

const realEffects = import.meta.glob(['./effects/*.js', '!./effects/_*.js'], { eager: true });
const REAL = {};
for (const [path, mod] of Object.entries(realEffects)) {
  const def = mod.default;
  if (def && def.id) REAL[def.id] = def;
}

const PARTICLE_CAP = { low: 600, mid: 1500, high: 4000 };
// Nhóm hiệu ứng phản hồi tức thì vẫn chạy xuyên qua lúc khựng hình (hit-stop) để thấy lực đòn;
// còn cảnh báo quái và chiêu gắn theo động tác nhân vật/quái phải dừng cùng mô phỏng để không lệch nhịp.
const UNSCALED_IDS = new Set([
  'tia_trung_don',
  'quai_chet',
  'boss_chet',
  'nhat_tien',
  'len_tang',
  'hoi_linh_luc',
  'tho_ren_dap_de',
]);

const palettes = {};
for (const [k, p] of Object.entries(elements.palettes)) {
  palettes[k] = {
    primary: new THREE.Color(p.primary),
    secondary: new THREE.Color(p.secondary),
    glow: new THREE.Color(p.glow),
    dark: new THREE.Color(p.dark),
  };
}
const warnColor = new THREE.Color(elements.warningColor);

export class VfxManager {
  constructor(scene, { quality = 'mid' } = {}) {
    this.scene = scene;
    this.quality = quality;
    this.active = [];
    this.particleBudgetUsed = 0;
    this.shakeAmount = 0;
    this.hitStopLeft = 0;
    this.onSound = null; // (vfxId, nhịp, vị trí) → phát tiếng (src/audio/Sound.js)
    this.stats = { active: 0, particles: 0, real: Object.keys(REAL).length };
  }

  static hasReal(id) {
    return !!REAL[id];
  }

  static listIds() {
    return Object.keys(timingTable).filter((k) => !k.startsWith('_'));
  }

  static palette(element) {
    return palettes[element] || palettes.kim;
  }

  // opts: { element, origin, direction, targetPoint, radius, timing, angle, range, swing, loop, tip, size }
  play(vfxId, opts = {}) {
    const t = opts.timing || timingTable[vfxId] || { charge: 100, burst: 200, fade: 200 };
    const timing = { charge: t.charge, burst: t.burst, fade: t.fade };
    const loop = opts.loop ?? !!t.loop;
    const def = REAL[vfxId];
    const budget = def?.budget?.[this.quality] ?? 0;
    const capLeft = PARTICLE_CAP[this.quality] - this.particleBudgetUsed;
    // Hết ngân sách hạt thì bỏ qua hiệu ứng phụ; vòng cảnh báo và đòn đánh của người chơi luôn phải hiện
    const mustShow = opts.essential || vfxId.startsWith('canh_bao');
    if (def && budget > capLeft) {
      if (!mustShow) return null;
      for (let i = 0; i < this.active.length && this.particleBudgetUsed + budget > PARTICLE_CAP[this.quality]; i++) {
        const old = this.active[i];
        if (old.id === 'tia_trung_don' || old.id === 'quai_chet') {
          this.stop(old);
          i--;
        }
      }
    }

    const ctx = this.makeCtx(opts, timing, this.scene);
    const inst = def ? def.create(ctx) : createPlaceholder(vfxId, ctx);
    const h = {
      id: vfxId,
      inst,
      timing,
      loop,
      t: 0,
      phase: timing.charge <= 0 ? 'burst' : 'charge',
      released: false,
      budget,
      real: !!def,
      unscaled: opts.unscaled ?? UNSCALED_IDS.has(vfxId),
      at: opts.targetPoint && !opts.live ? ctx.targetPoint : ctx.origin,
    };
    this.particleBudgetUsed += budget;
    this.callPhase(h, h.phase);
    this.active.push(h);
    return h;
  }

  // Màu báo đòn của map đang chơi; bỏ trống thì về màu chung trong elements.json
  setWarningColor(mau) {
    warnColor.set(mau || elements.warningColor);
  }

  // Những gì một hiệu ứng được biết khi dựng (GDD 11.5)
  makeCtx(opts, timing, scene) {
    // live: hiệu ứng BÁM đọc direction, targetPoint đang thay đổi (hào quang tinh anh), nên không clone
    const vec = (v) => (opts.live ? v : v.clone());
    return {
      scene,
      quality: this.quality,
      element: opts.element || 'kim',
      palette: VfxManager.palette(opts.element || 'kim'),
      warningColor: warnColor,
      origin: opts.origin ? opts.origin : new THREE.Vector3(),
      direction: opts.direction ? vec(opts.direction) : new THREE.Vector3(0, 0, 1),
      targetPoint: opts.targetPoint ? vec(opts.targetPoint) : (opts.origin || new THREE.Vector3()).clone(),
      radius: opts.radius ?? 1,
      timing,
      angle: opts.angle ?? 60,
      range: opts.range ?? 2,
      reach: opts.reach ?? 0, // tầm trúng đòn thật của đòn cận chiến (0 = không có)
      swing: opts.swing ?? 1,
      host: opts.host || null,
      tip: opts.tip || null, // đầu vũ khí (Vector3 sống, game cập nhật mỗi khung), ví dụ đầu Gậy thần lúc cast
      size: opts.size ?? 1, // nhịp 3 to hơn (finisher.hitbox)
      kind: opts.kind || null, // phân loại chất liệu đòn trúng / biến thể hiệu ứng
      weaponId: opts.weaponId || null,
      aeroStyle: !!opts.aeroStyle,
      sampleBlade: opts.sampleBlade || null,
      getOrigin: opts.getOrigin || null,
      getGroundY: opts.getGroundY || null,
      giaiRank: opts.giaiRank ?? 0,
      prismatic: !!opts.prismatic,
    };
  }

  // Dựng thử các hiệu ứng sắp dùng vào nhóm riêng, không vẽ, không tiếng: để máy biên dịch sẵn trong màn tải (render/chuanBiTang.js).
  // list: [[vfxId, opts], …]. Trả về hàm dọn; chương trình vẽ vẫn được giữ lại sau khi dọn.
  rehearse(list, group) {
    const insts = [];
    for (const [id, opts] of list) {
      const def = REAL[id];
      if (!def) continue;
      try {
        const inst = def.create(this.makeCtx(opts, { charge: 100, burst: 200, fade: 200 }, group));
        insts.push(inst);
        inst.onPhase?.('charge');
        inst.update(0.016, 'charge', 16);
        inst.onPhase?.('burst');
        inst.update(0.016, 'burst', 116);
      } catch (e) {
        console.warn('Dựng thử hiệu ứng', id, e);
      }
    }
    return () => donHieuUng(() => insts.forEach((i) => i.dispose()));
  }

  callPhase(h, phase) {
    h.phase = phase;
    const r = h.inst.onPhase ? h.inst.onPhase(phase) : null;
    if (r && r.shake) this.shake(r.shake);
    this.emitSound(h.id, phase, h.at);
  }

  // Đã có hiệu ứng thật của AI VFX chưa
  hasReal(vfxId) {
    return !!REAL[vfxId];
  }

  emitSound(id, phase, at) {
    if (this.onSound) this.onSound(id, phase, at);
  }

  // Hiệu ứng DUY TRÌ: kết thúc nhịp burst, chuyển sang fade
  // Hiệu ứng thường: dừng sớm, nhảy sang nhịp fade (ví dụ quái chết khi đang hiện vòng cảnh báo).
  release(h) {
    if (!h || !this.active.includes(h)) return;
    h.released = true;
    if (!h.loop && h.phase !== 'fade') {
      h.t = h.timing.charge + h.timing.burst;
      this.callPhase(h, 'fade');
    }
  }

  // Tắt ngay, không chạy nhịp fade (ví dụ hiệu ứng duy trì ở quá xa nhân vật)
  stop(h) {
    const i = this.active.indexOf(h);
    if (i < 0) return;
    donHieuUng(() => h.inst.dispose());
    this.particleBudgetUsed -= h.budget;
    this.active.splice(i, 1);
  }

  // Làm mới hiệu ứng duy trì (ví dụ dính lại phá giáp)
  refresh(h) {
    if (h && h.phase !== 'fade') h.t = Math.min(h.t, h.timing.charge);
  }

  // Gọi lại nhịp burst của hiệu ứng duy trì khi có sự kiện (phản đòn bị đánh, hút máu đánh trúng, tách đôi)
  retrigger(h) {
    if (this.isAlive(h) && h.loop && h.phase === 'burst') this.callPhase(h, 'burst');
  }

  isAlive(h) {
    return h && this.active.includes(h);
  }

  shake(amount) {
    this.shakeAmount = Math.min(1, this.shakeAmount + amount);
  }

  hitStop(ms) {
    this.hitStopLeft = Math.max(this.hitStopLeft, ms / 1000);
  }

  // Trả về dt dùng cho mô phỏng game (0 khi đang khựng hình)
  consumeHitStop(dt) {
    if (this.hitStopLeft > 0) {
      this.hitStopLeft -= dt;
      return 0;
    }
    return dt;
  }

  update(dt, realDt = dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const h = this.active[i];
      const stepDt = h.unscaled ? realDt : dt;
      if (stepDt <= 0) continue;
      const ms = stepDt * 1000;
      h.t += ms;
      const { charge, burst, fade } = h.timing;
      if (h.phase === 'charge' && h.t >= charge) this.callPhase(h, 'burst');
      if (h.phase === 'burst') {
        if (h.loop) {
          if (h.released) {
            h.t = charge + burst;
            this.callPhase(h, 'fade');
          }
        } else if (h.t >= charge + burst) this.callPhase(h, 'fade');
      }
      h.inst.update(stepDt, h.phase, h.t);
      const end = h.loop ? h.phase === 'fade' && h.t >= charge + burst + fade : h.t >= charge + burst + fade;
      if (end || (h.inst.isDone && h.inst.isDone())) {
        donHieuUng(() => h.inst.dispose());
        this.particleBudgetUsed -= h.budget;
        this.active.splice(i, 1);
      }
    }
    this.shakeAmount = Math.max(0, this.shakeAmount - realDt * 3);
    this.stats.active = this.active.length;
    this.stats.particles = this.particleBudgetUsed;
  }

  clear() {
    donHieuUng(() => {
      for (const h of this.active) h.inst.dispose();
    });
    this.active.length = 0;
    this.particleBudgetUsed = 0;
  }
}

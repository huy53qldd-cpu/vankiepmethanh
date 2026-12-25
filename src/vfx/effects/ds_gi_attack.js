import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { NO, TEN, taoNo, taoTen } from './_khoi/dam_net.js';

// Trường giáo nhịp 1 "Độc Long Xuất Động": một mũi giáo khí lớn vọt hết tầm đâm, hai luồng gió kẹp sát, dấu nổ xuyên ngay đầu mũi.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

// Phần chung của cú đâm, nhịp 3 dùng lại với cỡ lớn hơn. moc: mũi giáo; toi: hết tầm đâm
export function taoCuDam(ctx, { dai, rong, no, kep = 0.2 }) {
  const mui = taoTen(ctx, { dai, rong, kieu: TEN.mui });
  const phu = ctx.quality === 'low' ? [] : [-1, 1].map((b) => ({ b, k: taoTen(ctx, { dai: dai * 0.7, rong: rong * 0.3, kieu: TEN.kim }) }));
  const dau = taoNo(ctx, 2, { thu: 12 });
  const huong = new THREE.Vector3();
  const moc = new THREE.Vector3();
  const toi = new THREE.Vector3();
  const chot = () => {
    huong.subVectors(ctx.targetPoint, ctx.origin);
    if (huong.lengthSq() < 1e-4) huong.copy(ctx.direction);
    const l = huong.length();
    huong.normalize();
    moc.copy(ctx.origin).addScaledVector(huong, -0.4);
    toi.copy(ctx.origin).addScaledVector(huong, Math.max(1.2, l + 0.25));
  };
  return {
    huong,
    moc,
    toi,
    ban(now) {
      chot();
      dau.no(now, p.copy(ctx.origin), { co: no * 0.7, doi: 0.18, kieu: NO.xuyen, huong });
      dau.no(now + 0.05, p.copy(toi).addScaledVector(huong, -0.35), { co: no, doi: 0.24, kieu: NO.xuyen, huong });
    },
    nhip(now, t) {
      dau.nhip(now);
      if (t < 0) return;
      if (t < 0.05) chot();
      const k = 1 - (1 - Math.min(1, t / 0.06)) ** 2;
      const tan = Math.max(0, (t - 0.12) / 0.2);
      p.copy(moc).lerp(toi, k);
      mui.nhip(now, p, huong, { co: 0.35 + 0.65 * k, tan, to: 1 - 0.35 * Math.min(1, tan) });
      for (const o of phu) {
        p.copy(moc).lerp(toi, k * 0.86).addScaledVector(v.set(huong.z, 0, -huong.x), o.b * kep * (1 + 1.4 * tan)).setY(p.y + 0.05 * o.b);
        o.k.nhip(now, p, huong, { co: 0.3 + 0.7 * k, tan: Math.min(1, tan * 1.1) });
      }
    },
    dispose() {
      [mui, dau, ...phu.map((o) => o.k)].forEach((k) => k.dispose());
    },
  };
}
export function vangDoc(ctx, hat, now, a, b, huong, n, manh = 1) {
  const bay = BAY[ctx.element] || BAY.kim;
  for (let i = 0; i < n; i++) {
    p.copy(a).lerp(b, ngauNhien(0.2, 1));
    v.set(ngauNhien(-1, 1), ngauNhien(-0.6, 1), ngauNhien(-1, 1)).multiplyScalar(1.7 * manh).addScaledVector(huong, ngauNhien(3, 12));
    if (i % 2) hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.6, 1.1), co: bay.co * ngauNhien(0.7, 1.4), can: 3.4 });
    else hat.phun(now, p, v, { kieu: HAT.tia, doi: ngauNhien(0.16, 0.3), co: ngauNhien(0.08, 0.14), keo: 0.5, can: 3 });
  }
}

export default {
  id: 'ds_gi_attack',
  budget: { low: 8, mid: 18, high: 28 },
  create(ctx) {
    const so = this.budget[ctx.quality] || 18;
    const dam = taoCuDam(ctx, { dai: 3.6, rong: 0.46, no: 1.15 });
    const hat = taoHat(ctx, so);
    let now = 0;
    let no = -1;
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        dam.ban(now);
        vangDoc(ctx, hat, now, dam.moc, dam.toi, dam.huong, so);
      },
      update(dt) {
        now += dt;
        dam.nhip(now, no < 0 ? -1 : now - no);
        hat.nhip(now);
      },
      isDone: () => no >= 0 && now - no > 0.42,
      dispose() {
        dam.dispose();
        hat.dispose();
      },
    };
  },
};

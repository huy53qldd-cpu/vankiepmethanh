import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat, taoMui, taoVanh, taoXoan } from './_khoi/net_muc.js';

// Trường giáo nhịp 1 "Độc Long Xuất Động": tụ một điểm sáng ở mũi giáo, rồi mũi khí hình lá giáo phóng thẳng tới hết tầm,
// ba dải lụa xoắn quanh trục như mũi khoan, vành khí nổ lần lượt dọc đường đâm.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

export default {
  id: 'ds_gi_attack',
  budget: { low: 16, mid: 34, high: 56 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 34;
    const it = ctx.quality === 'low';
    const huong = new THREE.Vector3();
    const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];
    const mui = taoMui(ctx, { rong: 0.4 });
    const xoan = taoXoan(ctx, { dai: it ? 2 : 3, r: 0.36, vong: 1.5, quay: 26, rong: 0.17 });
    const hat = taoHat(ctx, so);
    let vanh = null;
    let now = 0;
    let no = -1;
    let gom = 0;
    let xong = false;
    const chot = () => {
      huong.subVectors(ctx.targetPoint, ctx.origin);
      if (huong.lengthSq() < 1e-4) huong.copy(ctx.direction);
      const l = huong.length();
      huong.normalize();
      a.copy(ctx.origin).addScaledVector(huong, -1.9);
      b.copy(ctx.origin).addScaledVector(huong, Math.max(1.15, l + 0.35));
    };
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        chot();
        const dat = (t, r, luc, doi) => ({ p: a.clone().lerp(b, t), n: huong, r, luc: no + luc, doi });
        vanh = taoVanh(ctx, it ? [dat(0.62, 0.72, 0.03, 0.26)] : [dat(0.34, 0.5, 0.01, 0.22), dat(0.66, 0.78, 0.035, 0.27), dat(0.97, 0.42, 0.06, 0.24)]);
        hat.phun(now, p.copy(ctx.origin), v.set(0, 0, 0), { kieu: HAT.sao, co: 1.7, doi: 0.16 });
        const bay = BAY[ctx.element] || BAY.kim;
        for (let i = 0; i < so * 0.7; i++) {
          p.copy(a).lerp(b, ngauNhien(0.25, 0.8));
          v.set(ngauNhien(-1, 1), ngauNhien(-0.8, 1), ngauNhien(-1, 1)).multiplyScalar(1.7).addScaledVector(huong, ngauNhien(4, 12));
          hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.6, 1.1), co: bay.co * ngauNhien(0.6, 1.15), can: 4 });
        }
      },
      update(dt, phase) {
        now += dt;
        if (no < 0) {
          // Khí bị hút về mũi giáo
          gom += dt * so * 1.6;
          while (gom > 1) {
            gom -= 1;
            v.set(ngauNhien(-1, 1), ngauNhien(-1, 1), ngauNhien(-1, 1)).normalize().multiplyScalar(ngauNhien(0.35, 0.7));
            p.copy(ctx.origin).add(v);
            hat.phun(now, p, v.multiplyScalar(-1 / 0.11), { kieu: HAT.tan, doi: 0.11, co: 0.07, keo: 0.12, can: 0.02 });
          }
        } else {
          const t = now - no;
          if (t < 0.05) {
            // Mũi giáo thật còn đang lao tới: gốc nét đi theo mũi
            chot();
            mui.dat(a, b);
            xoan.dat(p.copy(a).addScaledVector(huong, 0.9), b);
          }
          const dau = 1 - (1 - Math.min(1, t / 0.075)) ** 2;
          mui.nhip(now, dau, Math.max(0, (t - 0.06) / 0.25));
          xoan.nhip(now, Math.min(1.35, t / 0.085), Math.max(0, (t - 0.07) / 0.24));
          vanh.nhip(now);
          xong = t > 0.36 && hat.xong(now);
        }
        hat.nhip(now);
      },
      isDone: () => xong,
      dispose() {
        mui.dispose();
        xoan.dispose();
        hat.dispose();
        vanh?.dispose();
      },
    };
  },
};

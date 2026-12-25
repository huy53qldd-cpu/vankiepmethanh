import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { taoDayDan } from './_khoi/day_dan.js';
import { matChem, mauThienThanh, taoMuc } from './_khoi/nguyet.js';
import { NO, taoChem, taoNo, taoVongDat } from './_khoi/dam_net.js';

// Đàn Nhật Di nhịp 3: vũng mực loang dưới chân địch trong lúc nhạc công xoay người; gảy trọn dây thì dây sáng vồng qua đầu cắm xuống,
// một bông sao lớn nở ngay giữa, các nhát trăng cuộn từ đất lên ba tầng, sóng đất lan hết vùng đòn.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

export default {
  id: 'ps_nd_attack3',
  budget: { low: 16, mid: 36, high: 56 },

  create(goc) {
    const ctx = mauThienThanh(goc);
    const so = this.budget[ctx.quality] || 36;
    const it = ctx.quality === 'low';
    const dau = ctx.tip || ctx.origin.clone().setY(ctx.origin.y + 1.2);
    const cho = Math.max(0.1, ctx.timing.charge / 1000);
    const R = 3;
    const datY = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : ctx.origin.y);
    const chan = taoMuc(ctx, { tam: ctx.origin.clone(), R: 1.7, muc: 0.8 });
    const cung = taoChem(ctx, 8, { doan: 56 });
    const day = taoDayDan(ctx, { so: it ? 4 : 7, rong: 0.13, rung: 0.1, not: 0, doan: 30 });
    const sao = taoNo(goc, 2, { thu: 12, mau: ctx.mau });
    const hat = taoHat(goc, so);
    const bay = BAY[goc.element] || BAY.kim;
    const tam = new THREE.Vector3();
    const huong = new THREE.Vector3();
    let vung = null;
    let song = null;
    let now = 0;
    let no = -1;
    let gom = 0;
    const chot = () => {
      tam.copy(ctx.targetPoint);
      tam.y = datY(tam.x, tam.z) + 0.08;
      huong.subVectors(tam, ctx.origin).setY(0);
      if (huong.lengthSq() < 0.04) huong.copy(ctx.direction).setY(0);
      huong.normalize();
    };
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        chot();
        vung?.dispose();
        vung = taoMuc(ctx, { tam: tam.clone(), R: R * 1.1, muc: 0.95 });
        song = taoVongDat(ctx, { tam: tam.clone(), R: R * 1.12, tia: 0 });
        const c = it ? 4 : 7;
        for (let i = 0; i < c; i++) {
          const g = (i / c) * 6.283;
          const e = tam.clone().add(v.set(Math.sin(g), 0, Math.cos(g)).multiplyScalar(R * 0.62));
          const b = dau.clone().lerp(e, 0.55);
          b.y = Math.max(dau.y, tam.y) + 2.4;
          day.dat(i, dau, b, e);
        }
        const tang = it ? [[0.4, 1, 1]] : [[0.35, 1, 1], [1.0, 0.76, -1], [1.7, 0.5, 1]];
        tang.forEach(([h, k, s], i) => {
          for (const j of [0, 1]) {
            p.copy(tam).y += h;
            cung.chem({ tam: p, ...matChem(huong, 7 * s, 5 * s), R: R * k, w: 1.15 * k + 0.15, tu: j * 180 + i * 55, quet: 200, luc: now + 0.04 + i * 0.045, giay: 0.13, tan: 0.36, no: 0.1 });
          }
        });
        sao.no(now, dau, { co: 1.1, doi: 0.22, kieu: NO.phep, huong, he: 'kim' });
        sao.no(now + 0.06, p.copy(tam).setY(tam.y + 0.9), { co: 2.5, doi: 0.34, kieu: NO.phep, huong, he: 'kim' });
        for (let i = 0; i < so; i++) {
          const g = ngauNhien(0, 6.283);
          const r = Math.sqrt(Math.random()) * R * 0.9;
          p.copy(tam).add(v.set(Math.sin(g) * r, ngauNhien(0.1, 0.6), Math.cos(g) * r));
          v.set(Math.cos(g) * 2.4, ngauNhien(2.5, 6), -Math.sin(g) * 2.4);
          hat.phun(now + ngauNhien(0.03, 0.16), p, v, i % 2 ? { kieu: HAT.tia, doi: 0.4, co: 0.13, keo: 0.4, can: 2 } : { ...bay, doi: bay.doi * ngauNhien(1.1, 1.6), co: bay.co * ngauNhien(0.8, 1.4) });
        }
      },
      update(dt) {
        now += dt;
        if (!vung) {
          chot();
          vung = taoMuc(ctx, { tam: tam.clone(), R: R * 1.1, muc: 0.95 });
        }
        if (no < 0) {
          gom += dt * so * 1.4;
          while (gom > 1) {
            gom -= 1;
            const doi = ngauNhien(0.14, 0.24);
            p.set(ngauNhien(-1, 1), ngauNhien(-0.5, 1), ngauNhien(-1, 1)).normalize().multiplyScalar(ngauNhien(0.7, 1.4));
            v.copy(p).multiplyScalar(-1 / doi);
            hat.phun(now, p.add(dau), v, { kieu: HAT.tia, doi, co: 0.1, keo: 0.12, can: 0.02 });
          }
        }
        const k = Math.min(1, now / cho);
        const t = no < 0 ? 0 : now - no;
        chan.nhip(now, { no: 0.9 * k, quay: now * 0.9, tan: THREE.MathUtils.smoothstep(t, 0.05, 0.35) });
        vung.nhip(now, { no: no < 0 ? 0.75 * THREE.MathUtils.smoothstep(k, 0.1, 1) : 0.8 + 0.15 * Math.min(1, t / 0.15), quay: now * (0.5 + k * 0.7), tan: THREE.MathUtils.smoothstep(t, 0.3, 0.7) });
        if (no >= 0) {
          day.nhip(now, { dau: Math.min(1, t / 0.08), duoi: THREE.MathUtils.smoothstep(t, 0.1, 0.36) * 0.96, tan: Math.max(0, (t - 0.2) / 0.22), rung: 0.16 * Math.exp(-t * 5) });
          song.nhip(now, (t - 0.04) / 0.55);
        }
        cung.nhip(now);
        sao.nhip(now);
        hat.nhip(now);
      },
      isDone: () => no >= 0 && now - no > 0.8,
      dispose() {
        [chan, vung, song, cung, day, sao, hat].forEach((x) => x?.dispose());
      },
    };
  },
};

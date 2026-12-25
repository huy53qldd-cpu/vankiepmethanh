import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { taoDayDan } from './_khoi/day_dan.js';
import { mauThienThanh, taoMuc } from './_khoi/nguyet.js';
import { NO, TEN, taoNo, taoTen } from './_khoi/dam_net.js';

// Đàn Nhật Di nhịp 1, 2: vung tay thì mực loang dưới chân; gảy xuống thì dây đàn sáng bật căng tới địch và ba lưỡi âm trăng khuyết to dần
// nối nhau lướt dọc đường đòn. Màu thiên thanh rực trên nền mực, tàn hạt theo hành.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

export default {
  id: 'ps_nd_attack',
  budget: { low: 8, mid: 18, high: 28 },

  create(goc) {
    const ctx = mauThienThanh(goc);
    const so = this.budget[ctx.quality] || 18;
    const it = ctx.quality === 'low';
    const dau = ctx.tip || ctx.origin.clone().setY(ctx.origin.y + 1.2);
    const cho = Math.max(0.05, ctx.timing.charge / 1000);
    const L = ctx.range || 8;
    const huong = new THREE.Vector3();
    const ngang = new THREE.Vector3();
    const ben = ctx.swing < 0 ? -1 : 1;
    const muc = taoMuc(ctx, { tam: ctx.origin.clone(), R: 1.7, muc: 0.85 });
    const day = taoDayDan(ctx, { so: it ? 3 : 5, rong: 0.13, rung: 0.12, not: 0, doan: 30 });
    const luoi = [[1.0, 1.25, 0], [0.8, 1.0, 0.045], [0.62, 0.75, 0.09]].slice(0, it ? 2 : 3).map(([dai, rong, tre]) => ({ k: taoTen(ctx, { dai: dai * 1.5, rong, kieu: TEN.luoi }), tre }));
    const sao = taoNo(goc, 1, { thu: 12, mau: ctx.mau });
    const hat = taoHat(goc, so);
    const bay = BAY[goc.element] || BAY.kim;
    let now = 0;
    let no = -1;
    let gom = 0;
    const datY = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : ctx.origin.y);
    const chot = () => {
      huong.copy(ctx.direction).setY(0);
      if (huong.lengthSq() < 1e-5) huong.set(0, 0, 1);
      huong.normalize();
      ngang.set(huong.z, 0, -huong.x);
    };
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        chot();
        const c = it ? 3 : 5;
        for (let i = 0; i < c; i++) {
          const k = i / (c - 1) - 0.5;
          const e = ctx.origin.clone().addScaledVector(huong, L * 0.8).addScaledVector(ngang, k * 1.5);
          e.y = datY(e.x, e.z) + 1;
          const b = dau.clone().lerp(e, 0.32).addScaledVector(ngang, k * 1.9);
          b.y += 0.2;
          day.dat(i, p.copy(dau).addScaledVector(ngang, k * 0.3).clone(), b, e);
        }
        sao.no(now, p.copy(dau).addScaledVector(huong, 0.3), { co: 1.05, doi: 0.22, kieu: NO.phep, huong, he: 'kim' });
        for (let i = 0; i < so; i++) {
          p.copy(dau).addScaledVector(huong, ngauNhien(0.3, L * 0.7)).addScaledVector(ngang, ngauNhien(-0.9, 0.9));
          v.copy(huong).multiplyScalar(ngauNhien(2, 7)).setY(ngauNhien(0.2, 1.6));
          hat.phun(now + ngauNhien(0, 0.1), p, v, i % 2 ? { kieu: HAT.tia, doi: 0.28, co: 0.11, keo: 0.4, can: 2 } : { ...bay, doi: bay.doi * ngauNhien(0.8, 1.3), co: bay.co * ngauNhien(0.8, 1.3) });
        }
      },
      update(dt) {
        now += dt;
        if (no < 0) {
          gom += dt * so * 2;
          while (gom > 1) {
            gom -= 1;
            const doi = ngauNhien(0.12, 0.2);
            p.set(ngauNhien(-1, 1), ngauNhien(-0.5, 1), ngauNhien(-1, 1)).normalize().multiplyScalar(ngauNhien(0.5, 1));
            v.copy(p).multiplyScalar(-1 / doi);
            hat.phun(now, p.add(dau), v, { kieu: HAT.tia, doi, co: 0.08, keo: 0.12, can: 0.02 });
          }
        }
        const t = no < 0 ? 0 : now - no;
        muc.nhip(now, { no: 0.7 * Math.min(1, now / cho) + 0.25 * Math.min(1, t / 0.2), quay: now * 0.9 * ben, tan: THREE.MathUtils.smoothstep(t, 0.15, 0.5) });
        if (no >= 0) {
          day.nhip(now, { dau: Math.min(1, t / 0.07), duoi: THREE.MathUtils.smoothstep(t, 0.08, 0.3) * 0.96, tan: Math.max(0, (t - 0.16) / 0.2), rung: 0.16 * Math.exp(-t * 6) });
          for (const l of luoi) {
            const u = (now - no - l.tre) / 0.2;
            if (u < 0) continue;
            const x = 0.6 + (L - 0.4) * Math.min(1, 1 - (1 - Math.min(1, u)) ** 1.5);
            p.copy(ctx.origin).addScaledVector(huong, x);
            p.y = datY(p.x, p.z) + 1.05;
            l.k.nhip(now, p, huong, { tan: Math.min(1, Math.max(0, (u - 0.9) / 0.6)), to: 0.45 + 0.55 * Math.min(1, u * 1.4) });
          }
        }
        sao.nhip(now);
        hat.nhip(now);
      },
      isDone: () => no >= 0 && now - no > 0.55,
      dispose() {
        [muc, day, sao, hat, ...luoi.map((l) => l.k)].forEach((k) => k.dispose());
      },
    };
  },
};

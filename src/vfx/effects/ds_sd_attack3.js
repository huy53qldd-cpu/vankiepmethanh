import * as THREE from 'three';
import { taoHat } from './_khoi/net_muc.js';
import { matChem } from './_khoi/nguyet.js';
import { NO, taoChem, taoNo, taoVongDat } from './_khoi/dam_net.js';
import { gocNguoi, matDat, vangTheoNet } from './_khoi/don_chem.js';

// Song đao Nghịch Lân nhịp 3: vừa xoay vừa lao, mỗi nửa vòng bỏ lại hai nhát trăng đối nhau; dừng chân thì hai đao chém thành một chữ X lớn, đất nứt.
const p = new THREE.Vector3();
const LAN = 5;

export default {
  id: 'ds_sd_attack3',
  budget: { low: 18, mid: 40, high: 62 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 40;
    const it = ctx.quality === 'low';
    const quet = Math.max(0.15, ctx.timing.burst / 1000);
    const huong = ctx.direction.clone().setY(0).normalize();
    const goc = new THREE.Vector3();
    const cung = taoChem(ctx, LAN * 2 + 4);
    const hat = taoHat(ctx, so + 10, { san: matDat(ctx, ctx.origin.x, ctx.origin.z) + 0.02 });
    const no = taoNo(ctx, 1, { thu: 12 });
    const R = Math.min(2.4, ctx.range || 1.9) * 1.12;
    let vong = null;
    let now = 0;
    let lan = 0;
    let luc = -1;
    const ket = () => {
      luc = now;
      gocNguoi(ctx, goc);
      vong = taoVongDat(ctx, { tam: goc.clone().addScaledVector(huong, 0.9), R: 2.7, tia: 1 });
      goc.y += 1.1;
      for (const b of [1, -1]) {
        const m = matChem(huong, 40 * b);
        const o = { tam: goc, ...m, R: R * 1.36, w: 1.35, tu: 92 * b, quet: -184 * b, luc: now + (b < 0 ? 0.04 : 0), giay: 0.08, tan: 0.34, no: 0.1 };
        cung.chem(o);
        vangTheoNet(ctx, hat, { ...o, m }, Math.round(so * 0.22), { manh: 1.3 });
        if (!it) cung.chem({ ...o, R: R * 1.55, w: 0.22, tu: 70 * b, quet: -140 * b, luc: now + 0.05, no: 0.14, tan: 0.26 });
      }
      no.no(now + 0.05, p.copy(goc).addScaledVector(huong, R * 1.2), { co: 1.5, doi: 0.28, kieu: NO.nang, huong });
    };
    return {
      onPhase(phase) {
        if (phase === 'fade' && luc < 0) ket();
      },
      update(dt, phase) {
        now += dt;
        if (phase !== 'fade') {
          while (lan < LAN && now >= (lan * quet) / LAN) {
            gocNguoi(ctx, goc).y += 0.92 + 0.16 * (lan % 3);
            const pha = lan * 1.9;
            const m = matChem(huong, 13 * Math.cos(pha), 9 * Math.sin(pha));
            for (const k of it ? [0] : [0, 1]) {
              const o = { tam: goc, ...m, R: R * (k ? 0.92 : 1.05), w: k ? 0.62 : 0.95, tu: 90 - lan * 144 + k * 180, quet: -215, luc: now, giay: (quet / LAN) * 1.3, tan: 0.22, no: 0.1 };
              cung.chem(o);
              if (!k) vangTheoNet(ctx, hat, { ...o, m }, Math.round((so * 0.55) / LAN), {});
            }
            lan++;
          }
        }
        cung.nhip(now);
        hat.nhip(now);
        no.nhip(now);
        vong?.nhip(now, (now - luc) / 0.5);
      },
      getHeadWorldPosition: (out) => out.copy(goc),
      isDone: () => luc >= 0 && now - luc > 0.6,
      dispose() {
        [cung, hat, no, vong].forEach((k) => k?.dispose());
      },
    };
  },
};

import * as THREE from 'three';
import { taoHat } from './_khoi/net_muc.js';
import { matChem } from './_khoi/nguyet.js';
import { taoChem, taoVongDat } from './_khoi/dam_net.js';
import { gocNguoi, matDat, vangTheoNet } from './_khoi/don_chem.js';
import { taoCuDam, vangDoc } from './ds_gi_attack.js';

// Trường giáo nhịp 3 "Phi Long Tại Thiên": xoay người trên không kéo hai vòng giáo lớn quanh thân, lao xuống thành cú đâm to gấp đôi, đất nứt dưới chân.
export default {
  id: 'ds_gi_attack3',
  budget: { low: 20, mid: 44, high: 70 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 44;
    const it = ctx.quality === 'low';
    const cho = ctx.timing.charge / 1000;
    const goc = new THREE.Vector3();
    const cung = taoChem(ctx, 4, { doan: 56 });
    const dam = taoCuDam(ctx, { dai: 5.6, rong: 0.86, no: 1.9, kep: 0.42 });
    const hat = taoHat(ctx, so);
    let vong = null;
    let now = 0;
    let no = -1;
    let lan = 0;
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        dam.ban(now);
        vangDoc(ctx, hat, now, dam.moc, dam.toi, dam.huong, Math.round(so * 0.65), 1.5);
        gocNguoi(ctx, goc).addScaledVector(ctx.direction, 1.3);
        goc.y = matDat(ctx, goc.x, goc.z);
        vong = taoVongDat(ctx, { tam: goc.clone(), R: 2.7, tia: 1 });
      },
      update(dt) {
        now += dt;
        // Hai vòng giáo quanh thân lúc bật nhảy, vòng sau cao hơn và nghiêng ngược lại
        if (no < 0 && lan < 2 && now > cho * (0.06 + 0.36 * lan)) {
          gocNguoi(ctx, goc).y += 0.85 + lan * 0.5;
          const s = lan ? -1 : 1;
          const m = matChem(ctx.direction, 16 * s, 10 * s);
          const o = { tam: goc, ...m, R: 2.35 + 0.2 * lan, w: 0.95, tu: 160 - lan * 60, quet: -335, luc: now, giay: Math.max(0.1, cho * 0.42), tan: 0.26 };
          cung.chem(o);
          if (!it) cung.chem({ ...o, ...matChem(ctx.direction, 26 * s, 4 * s), R: 1.7, w: 0.34, quet: -290, luc: now + 0.03, no: 0.14, tan: 0.22 });
          vangTheoNet(ctx, hat, { ...o, m }, Math.round(so * 0.16), {});
          lan++;
        }
        dam.nhip(now, no < 0 ? -1 : now - no);
        vong?.nhip(now, (now - no) / 0.55);
        cung.nhip(now);
        hat.nhip(now);
      },
      isDone: () => no >= 0 && now - no > 0.65,
      dispose() {
        [cung, dam, hat, vong].forEach((k) => k?.dispose());
      },
    };
  },
};

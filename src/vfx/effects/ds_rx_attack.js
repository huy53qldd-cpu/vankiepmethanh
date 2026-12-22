import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat, taoVetLuoi } from './_khoi/net_muc.js';

// Rìu xéo nhịp 1, 2 và Trường giáo nhịp 2: vệt chém bám đúng lưỡi thật, mép ngoài chạm đúng tầm trúng đòn.
// - Rìu: nét to, dày, nặng, thân mực đậm, kéo theo bụi và mảnh hành.
// - Giáo: hai nét mảnh lồng nhau (mũi giáo và ngù), nhanh và sắc.
const v = new THREE.Vector3();
const n = new THREE.Vector3();
const truoc = new THREE.Vector3();

export default {
  id: 'ds_rx_attack',
  budget: { low: 26, mid: 54, high: 90 },

  create(ctx) {
    const giao = ctx.weaponId === 'ds_gi' || ctx.aeroStyle;
    const so = this.budget[ctx.quality] || 54;
    const song = giao ? 0.3 : 0.44;
    const vet = taoVetLuoi(ctx, { song, tam: ctx.range * 0.97, hep: giao ? 0.8 : 0.62, trong: giao ? 0.3 : -0.22, loi: giao ? 1.25 : 1 });
    const phu = giao && ctx.quality !== 'low' ? taoVetLuoi(ctx, { song: song * 0.75, tam: ctx.range * 0.66, trong: 0.5, loi: 0.6, hep: 0.92 }) : null;
    const hat = taoHat(ctx, so, { san: ctx.getGroundY ? ctx.getGroundY(ctx.origin.x, ctx.origin.z) + 0.02 : -1e3 });
    const cach = ctx.quality === 'low' ? 2 : 1;
    let now = 0;
    let khung = 0;
    let co = false;
    let xong = false;
    return {
      onPhase() {},
      update(dt, phase) {
        now += dt;
        khung++;
        // Lưỡi còn đang đi: ghi thêm điểm, văng hạt theo chiều lưỡi đi
        if (phase !== 'fade' && vet.lay(now, dt)) {
          phu?.lay(now, dt);
          if (co) {
            v.subVectors(vet.dau, truoc).divideScalar(Math.max(dt, 1e-3));
            const nhanh = Math.min(16, v.length());
            v.normalize();
            const bay = BAY[ctx.element] || BAY.kim;
            const soHat = Math.max(1, Math.round((so * dt) / Math.max(0.12, ctx.timing.burst / 1000) / cach));
            for (let i = 0; i < soHat && nhanh > 3; i++) {
              n.copy(truoc).lerp(vet.dau, Math.random());
              ctx.getOrigin?.(truoc);
              const ra = ngauNhien(0, 0.55);
              n.x += (n.x - truoc.x) * ra * 0.4;
              n.z += (n.z - truoc.z) * ra * 0.4;
              const s = nhanh * ngauNhien(0.12, 0.42);
              truoc.subVectors(n, truoc).setY(0).normalize();
              truoc.multiplyScalar(ngauNhien(0.6, 2.2)).addScaledVector(v, s);
              truoc.y += ngauNhien(0.2, 1.8);
              hat.phun(now, n, truoc, { ...bay, doi: bay.doi * ngauNhien(0.7, 1.35), co: bay.co * ngauNhien(0.6, 1.3) * (giao ? 0.8 : 1.15) });
            }
            // Rìu nặng cày bụi sát đất
            if (!giao && khung % 2 === 0 && ctx.quality !== 'low') {
              n.copy(vet.dau);
              n.y = (ctx.getGroundY ? ctx.getGroundY(n.x, n.z) : ctx.origin.y) + 0.18;
              truoc.copy(v).multiplyScalar(1.6).setY(0.5);
              hat.phun(now, n, truoc, { kieu: HAT.khoi, co: ngauNhien(0.5, 0.85), doi: ngauNhien(0.4, 0.6), can: 2.5, roi: 0.3 });
            }
          }
          truoc.copy(vet.dau);
          co = true;
        }
        vet.nhip(now);
        phu?.nhip(now);
        hat.nhip(now);
        xong = phase === 'fade' && now > ctx.timing.burst / 1000 + song * 1.35 && hat.xong(now);
      },
      getHeadWorldPosition: (out) => out.copy(vet.dau),
      isDone: () => xong,
      dispose() {
        vet.dispose();
        phu?.dispose();
        hat.dispose();
      },
    };
  },
};

import * as THREE from 'three';
import { HAT, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { matChem } from './_khoi/nguyet.js';
import { TEN, taoChem, taoTen } from './_khoi/dam_net.js';
import { createBoomerangFanMesh } from '../../render/weapons/vu_khi_nghe_moi.js';

// Tinh Hà Phiến: chiếc quạt thật xoay tít, đẩy trước mặt một lưỡi gió trăng khuyết lớn, sau lưng cuốn theo các vòng gió và lông vũ rơi lả tả.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

export default {
  id: 'ps_ql_attack',
  budget: { low: 10, mid: 24, high: 40 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 24;
    const it = ctx.quality === 'low';
    const quat = createBoomerangFanMesh();
    if (quat) {
      quat.mat.emissive.copy(ctx.palette.primary).multiplyScalar(0.22);
      quat.mat.emissive.r += 0.2;
      quat.mat.emissive.g += 0.18;
      quat.mat.emissive.b += 0.15;
      ctx.scene.add(quat.mesh);
    }
    const gio = taoTen(ctx, { dai: 1.5, rong: 0.98, kieu: TEN.luoi });
    const cung = taoChem(ctx, 8, { doan: 36 });
    const hat = taoHat(ctx, so);
    const huong = ctx.direction.clone();
    const cu = ctx.origin.clone();
    let now = 0;
    let tat = -1;
    let vong = 0;
    let long = 0;
    return {
      onPhase(phase) {
        if (phase === 'fade' && tat < 0) tat = now;
      },
      update(dt) {
        now += dt;
        v.subVectors(ctx.origin, cu).setY(0);
        const di = v.length();
        if (di > 0.004) huong.copy(v).divideScalar(di);
        const co = tat < 0 ? Math.min(1, 0.4 + now * 8) : Math.max(0, 1 - (now - tat) / 0.12);
        if (quat) {
          quat.mesh.position.copy(ctx.origin);
          quat.mesh.rotation.set(-Math.PI / 2 + 0.5, 0, now * 24);
          quat.mesh.scale.setScalar(Math.max(0.01, 1.45 * co));
          quat.mesh.visible = co > 0.02;
        }
        gio.nhip(now, p.copy(ctx.origin).addScaledVector(huong, 0.42), huong, { to: 0.55 + 0.45 * co, tan: tat < 0 ? 0 : Math.min(1, (now - tat) / 0.16) });
        if (tat < 0) {
          vong -= dt;
          if (vong <= 0) {
            vong = it ? 0.12 : 0.075;
            cung.chem({ tam: ctx.origin, ...matChem(huong, ngauNhien(-24, 24), ngauNhien(-12, 12)), R: 0.95, w: 0.5, tu: ngauNhien(0, 360), quet: -250, luc: now, giay: 0.08, tan: 0.2, no: 0.25, sang: 0.3 });
          }
          long += di * (it ? 1.2 : 2.6);
          while (long > 1) {
            long -= 1;
            p.copy(cu).lerp(ctx.origin, Math.random()).add(v.set(ngauNhien(-0.5, 0.5), ngauNhien(-0.3, 0.4), ngauNhien(-0.5, 0.5)));
            v.set(ngauNhien(-1.2, 1.2), ngauNhien(0.2, 1.8), ngauNhien(-1.2, 1.2)).addScaledVector(huong, ngauNhien(0, 2));
            hat.phun(now, p, v, { kieu: HAT.la, doi: ngauNhien(0.5, 1), co: ngauNhien(0.16, 0.32), roi: -1.4, can: 2.6 });
          }
        }
        cu.copy(ctx.origin);
        cung.nhip(now);
        hat.nhip(now);
      },
      getHeadWorldPosition: (o) => o.copy(ctx.origin),
      isDone: () => tat >= 0 && now - tat > 0.6,
      dispose() {
        [gio, cung, hat].forEach((k) => k.dispose());
        if (quat) {
          quat.mesh.parent?.remove(quat.mesh);
          quat.mat.dispose();
        }
      },
    };
  },
};

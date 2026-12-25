import * as THREE from 'three';
import { BAY, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { matChem } from './_khoi/nguyet.js';
import { TEN, taoChem, taoTen } from './_khoi/dam_net.js';
import { taoLuanBay } from '../../render/weapons/bo_vo.js';

// Phi luân Thái Sơ: bánh xe thật xoay tít giữa các lưỡi trăng cuốn quanh, kéo một đuôi khí đặc màu;
// mỗi lần chạm địch thì cắt một nhát trăng khuyết quanh con đó rồi mới bật sang con kế.
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const LEN = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion();

export default {
  id: 'xt_pl_attack',
  budget: { low: 14, mid: 30, high: 46 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 30;
    const it = ctx.quality === 'low';
    const truc = new THREE.Vector3(0, 1, 0);
    const [x, y] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
    const huong = ctx.direction.clone();
    const luan = taoLuanBay();
    if (luan) {
      luan.mat.emissive.lerp(ctx.palette.primary, 0.25);
      ctx.scene.add(luan.mesh);
    }
    const duoi = taoTen(ctx, { dai: 3, rong: 0.5, kieu: TEN.cau });
    const cung = taoChem(ctx, 16, { doan: 40 });
    const hat = taoHat(ctx, so);
    const bay = BAY[ctx.element] || BAY.kim;
    let lan = 0;
    let now = 0;
    let tat = -1;
    let khung = 0;
    let xoay = 0;

    const nay = () => {
      const s = lan++ % 2 ? -1 : 1;
      p.copy(ctx.origin);
      cung.chem({ may: true, tam: p, ...matChem(huong, 26 * s), R: 1.45, w: 0.85, tu: 150 * s, quet: -290 * s, luc: now, giay: 0.09, tan: 0.26, no: 0.28 });
      if (!it) cung.chem({ may: true, tam: p, ...matChem(huong, -38 * s), R: 1.05, w: 0.34, tu: 60 * s, quet: -240 * s, luc: now + 0.03, giay: 0.08, tan: 0.22, no: 0.5, dam: 0.8 });
      for (let k = 0; k < (it ? 3 : 7); k++) {
        v.set(ngauNhien(-1, 1), ngauNhien(0, 1), ngauNhien(-1, 1)).multiplyScalar(ngauNhien(2, 4)).addScaledVector(ctx.direction, ngauNhien(1, 4));
        hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.7, 1.1), co: bay.co * ngauNhien(0.6, 1) });
      }
    };

    return {
      onPhase(phase) {
        if (phase === 'fade' && tat < 0) tat = now;
      },
      update(dt) {
        now += dt;
        khung++;
        const d = ctx.direction;
        if (tat < 0) {
          if (ctx.host ? ctx.host.lan > lan : khung > 2 && huong.dot(d) < 0.8) nay();
          huong.copy(d);
        }
        // Mặt đĩa ngửa về phía người xem, chúi nhẹ theo hướng bay
        truc.copy(LEN).addScaledVector(huong, -0.28).normalize();
        x.copy(huong).addScaledVector(truc, -huong.dot(truc)).normalize();
        y.crossVectors(truc, x);
        const c = tat < 0 ? Math.min(1, 0.65 + now * 5) : Math.max(0, 1 - (now - tat) / 0.09);
        // Ba lưỡi trăng xoáy quanh bánh xe, nối nhau không dứt
        xoay -= dt;
        if (tat < 0 && xoay <= 0) {
          xoay = it ? 0.09 : 0.055;
          const g = -now * 1100;
          cung.chem({ may: true, tam: ctx.origin, x, y, R: 0.92, w: 0.52, tu: g, quet: -215, luc: now, giay: 0.05, tan: 0.13, no: 0.12, sang: 0.35 });
        }
        duoi.nhip(now, p.copy(ctx.origin).addScaledVector(huong, 0.25), huong, { co: Math.min(1, 0.2 + now * 4), tan: tat < 0 ? 0 : Math.min(1, (now - tat) / 0.16) });
        if (luan) {
          luan.mesh.position.copy(ctx.origin);
          luan.mesh.quaternion.setFromUnitVectors(Z, truc).multiply(q.setFromAxisAngle(Z, -now * 24));
          luan.mesh.visible = c > 0.02;
          luan.mesh.scale.setScalar(Math.max(0.02, c) * 1.9);
        }
        cung.nhip(now);
        hat.nhip(now);
      },
      getHeadWorldPosition: (out) => out.copy(ctx.origin),
      isDone: () => tat >= 0 && now - tat > 0.4,
      dispose() {
        [duoi, cung, hat].forEach((k) => k.dispose());
        if (luan) {
          luan.mesh.parent?.remove(luan.mesh);
          luan.mat.dispose();
        }
      },
    };
  },
};

import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoChau, taoDat, taoHat, taoMui, taoXoan, taoXoayKhi } from './_khoi/net_muc.js';
import { NO, taoNo } from './_khoi/dam_net.js';

// Chuỗi hạt cườm: linh khí tụ thành xoáy sáng trước lòng bàn tay, chuỗi hạt mã não xâu trên sợi sáng phóng xoắn xuyên 10 m,
// hết đà thì dây đứt, hạt văng ra. Nhịp 3: xoáy lớn dưới chân, luồng sáng to, hai chuỗi hạt xoắn đôi quanh luồng.
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const LEN = new THREE.Vector3(0, 1, 0);

export function buildChuoiCuomEffect(ctx, ket, so) {
  const it = ctx.quality === 'low';
  const cho = Math.max(0.05, ctx.timing.charge / 1000);
  const co = Math.max(0.85, ctx.size || 1);
  const L = ctx.range || 10;
  const huong = new THREE.Vector3(0, 0, 1);
  const [a, b, tam] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const xa = ket ? 1.12 : 0.98; // xoáy đứng trước lòng bàn tay
  const cao = ket ? 1.22 : 1.28;
  const chau = taoChau(ctx, ket ? { so: it ? 20 : 30, dai: 2, r: 0.58 * co, buoc: 1.15, quay: 10, gian: 0.3, co: 0.125 * co } : { so: it ? 18 : 26, dai: 1, r: 0.3 * co, buoc: 1.55, quay: 9, gian: 0.29, co: 0.115 * co });
  const day = taoXoan(ctx, { dai: ket ? 2 : 1, r: (ket ? 0.58 : 0.3) * co, vong: ((ket ? 1.15 : 1.55) * L) / 6.283, quay: ket ? 10 : 9, rong: 0.13, thon: 0, doan: 90 });
  const luong = taoMui(ctx, { rong: (ket ? 0.78 : 0.34) * co, kieu: 1 });
  const xoay = taoXoayKhi(ctx);
  const nen = ket ? taoXoayKhi(ctx) : null;
  const hat = taoHat(ctx, so);
  let vanh = null;
  let vet = null;
  let now = 0;
  let no = -1;
  let gom = 0;
  let xong = false;

  const chot = () => {
    huong.copy(ctx.direction).setY(0);
    if (huong.lengthSq() < 1e-5) huong.set(0, 0, 1);
    huong.normalize();
    if (ctx.slopePitch) huong.multiplyScalar(Math.cos(ctx.slopePitch)).setY(Math.sin(ctx.slopePitch));
    tam.copy(ctx.origin).addScaledVector(huong, xa);
    tam.y += cao;
    a.copy(tam);
    b.copy(ctx.origin).addScaledVector(huong, L);
    b.y += cao - 0.15;
  };

  return {
    onPhase(phase) {
      if (phase !== 'burst' || no >= 0) return;
      no = now;
      chot();
      vanh = taoNo(ctx, 2, { thu: 12 });
      vanh.no(now, tam, { co: (ket ? 1.9 : 1.15) * co, doi: 0.26, kieu: NO.phep, huong });
      vanh.no(now + 0.1, b, { co: (ket ? 1.7 : 1) * co, doi: 0.26, kieu: NO.xuyen, huong });
      const bay = BAY[ctx.element] || BAY.kim;
      for (let i = 0; i < so * 0.55; i++) {
        const t = Math.random();
        p.copy(a).lerp(b, t);
        v.set(ngauNhien(-1, 1), ngauNhien(-0.5, 1.2), ngauNhien(-1, 1)).multiplyScalar(ket ? 2.6 : 1.5).addScaledVector(huong, ngauNhien(1, 6));
        hat.phun(now + t * 0.1, p, v, { ...bay, doi: bay.doi * ngauNhien(0.8, 1.5), co: bay.co * ngauNhien(0.7, 1.3), can: 2.6 });
      }
      if (ket && !it && ctx.getGroundY) {
        const ng = huong.clone().setY(0).normalize();
        const g = ctx.origin.clone().addScaledVector(ng, 1.3);
        g.y = ctx.getGroundY(g.x, g.z);
        vet = taoDat(ctx, { tam: g, huong: ng, R: 1.0, dai: 5.4 });
      }
    },
    update(dt) {
      now += dt;
      if (no < 0) {
        chot();
        const k = Math.min(1, now / cho);
        const hien = THREE.MathUtils.smoothstep(k, 0.3, 0.95);
        xoay.nhip(now, { tam, mat: huong, co: (ket ? 0.95 : 0.5) * co * (0.35 + 0.65 * hien), quay: now * 3 + k * k * 4, mo: hien * 0.9 });
        if (nen) {
          p.copy(ctx.origin);
          p.y = (ctx.getGroundY ? ctx.getGroundY(p.x, p.z) : p.y) + 0.07;
          nen.nhip(now, { tam: p, mat: LEN, co: 2.1 * co * (0.3 + 0.7 * THREE.MathUtils.smoothstep(k, 0, 0.6)), quay: now * 1.2, mo: THREE.MathUtils.smoothstep(k, 0, 0.35) * 0.85 });
        }
        // Hạt sáng bay vòng quanh rồi chui vào xoáy
        gom += dt * so * (ket ? 0.75 : 0.8);
        while (gom > 1) {
          gom -= 1;
          const g = ngauNhien(0, 6.283);
          const r = ngauNhien(0.6, ket ? 1.7 : 1);
          v.set(Math.sin(g) * r, ngauNhien(-0.6, 0.7), Math.cos(g) * r);
          p.copy(tam).add(v);
          const doi = ngauNhien(0.2, 0.34);
          v.multiplyScalar(-1 / doi).add(new THREE.Vector3(-Math.cos(g), 0.6, Math.sin(g)).multiplyScalar(0.9));
          hat.phun(now, p, v, { kieu: ctx.element === 'moc' ? HAT.la : HAT.tan, doi, co: 0.085, keo: 0.06, can: 0.02 });
        }
      } else {
        const t = now - no;
        const chay = Math.min(1, t / 0.11);
        const dau = 1 - (1 - chay) ** 1.6;
        const tan = ket ? Math.max(0, (t - 0.24) / 0.36) : Math.max(0, (t - 0.16) / 0.3);
        if (t < 0.03) {
          chau.dat(a, b);
          day.dat(a, b);
          luong.dat(a, b);
        }
        // Chuỗi hạt đi tiếp sau đầu luồng cho mắt kịp thấy từng hạt
        chau.nhip(now, L * dau + Math.max(0, t - 0.11) * 5, Math.max(0, (t - (ket ? 0.3 : 0.22)) / 0.4));
        day.nhip(now, Math.min(1.4, dau * 1.05 + t * 0.6), tan);
        luong.nhip(now, dau, Math.max(0, (t - (ket ? 0.2 : 0.1)) / (ket ? 0.32 : 0.2)));
        xoay.nhip(now, { tam, mat: huong, co: (ket ? 0.95 : 0.5) * co * (1 + 0.35 * Math.min(1, t / 0.12)), quay: now * 3 + 4 + t * 6, tan: Math.max(0, (t - 0.12) / 0.34) });
        if (nen) {
          p.copy(ctx.origin);
          p.y = (ctx.getGroundY ? ctx.getGroundY(p.x, p.z) : p.y) + 0.07;
          nen.nhip(now, { tam: p, mat: LEN, co: 2.1 * co * (1 + t * 0.5), quay: now * 1.2, tan: Math.min(1, t / 0.5), mo: 0.85 });
        }
        vanh.nhip(now);
        if (vet) {
          const u = vet.u;
          u.uT.value = now;
          u.uNo.value = Math.min(1, t / 0.1) * 0.7;
          u.uChay.value = Math.min(1, t / 0.14);
          u.uNong.value = Math.max(0, 1 - t / 0.5);
          u.uMo.value = (1 - THREE.MathUtils.smoothstep(t, 0.35, 0.65)) * 0.8;
        }
        xong = t > 0.75;
      }
      hat.nhip(now);
    },
    isDone: () => xong,
    dispose() {
      [chau, day, luong, xoay, nen, hat, vanh, vet].forEach((k) => k?.dispose());
    },
  };
}

export default {
  id: 'ps_cc_attack',
  budget: { low: 18, mid: 38, high: 64 },
  create(ctx) {
    return buildChuoiCuomEffect(ctx, false, this.budget[ctx.quality] || 38);
  },
};

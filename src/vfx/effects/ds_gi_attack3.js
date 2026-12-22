import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoDat, taoHat, taoLac, taoMui, taoVanh, taoVetLuoi, taoXoan } from './_khoi/net_muc.js';

// Trường giáo nhịp 3 "Phi Long Tại Thiên": xoay người vẽ vòng lụa quanh thân trên không, lao xuống đâm,
// mũi khí lớn phóng hết tầm và một con Chim Lạc đục xuyên tách khỏi mũi giáo, vỗ cánh bay thẳng về trước. Đất rạch một đường theo đòn.
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const LEN = new THREE.Vector3(0, 1, 0);

export default {
  id: 'ds_gi_attack3',
  budget: { low: 40, mid: 84, high: 130 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 84;
    const it = ctx.quality === 'low';
    const cho = ctx.timing.charge / 1000;
    const huong = new THREE.Vector3();
    const [a, b, truoc] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const datY = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : 0);
    const vet = taoVetLuoi(ctx, { song: 0.36, tam: 2.35, trong: 0.2, hep: 0.75, loi: 1.2 });
    const mui = taoMui(ctx, { rong: 0.62 });
    const xoan = taoXoan(ctx, { dai: it ? 2 : 3, r: 0.62, vong: 2, quay: 24, rong: 0.24 });
    const lac = taoLac(ctx);
    const hat = taoHat(ctx, so);
    let vanh = null;
    let nen = null;
    let now = 0;
    let no = -1;
    let co = false;
    let xong = false;
    const chot = () => {
      huong.subVectors(ctx.targetPoint, ctx.origin);
      if (huong.lengthSq() < 1e-4) huong.copy(ctx.direction);
      const l = huong.length();
      huong.normalize();
      a.copy(ctx.origin).addScaledVector(huong, -2.1);
      b.copy(ctx.origin).addScaledVector(huong, Math.max(1.8, l + 0.5));
    };
    return {
      onPhase(phase) {
        if (phase !== 'burst' || no >= 0) return;
        no = now;
        chot();
        const dat = (t, r, luc, doi) => ({ p: a.clone().lerp(b, t), n: huong, r, luc: no + luc, doi });
        vanh = taoVanh(ctx, it ? [dat(0.5, 1.15, 0.02, 0.34)] : [dat(0.24, 0.8, 0, 0.3), dat(0.52, 1.25, 0.04, 0.36), dat(0.86, 0.8, 0.09, 0.34)]);
        const goc = ctx.getOrigin ? ctx.getOrigin(new THREE.Vector3()) : ctx.origin.clone();
        const ngang = huong.clone().setY(0).normalize();
        const tam = goc.addScaledVector(ngang, 1.25);
        tam.y = datY(tam.x, tam.z);
        if (ctx.getGroundY) nen = taoDat(ctx, { tam, huong: ngang, R: 1.15, dai: Math.max(2.4, ctx.range - 1.2) });
        hat.phun(now, p.copy(ctx.origin), v.set(0, 0, 0), { kieu: HAT.sao, co: 3.1, doi: 0.2 });
        const bay = BAY[ctx.element] || BAY.kim;
        for (let i = 0; i < so * 0.55; i++) {
          p.copy(a).lerp(b, ngauNhien(0.15, 0.75));
          v.set(ngauNhien(-1, 1), ngauNhien(-0.6, 1.2), ngauNhien(-1, 1)).multiplyScalar(2.6).addScaledVector(huong, ngauNhien(3, 13));
          hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.8, 1.5), co: bay.co * ngauNhien(0.7, 1.45), can: 3 });
        }
        for (let i = 0; i < (it ? 3 : 7); i++) {
          p.copy(tam).addScaledVector(ngang, i * 0.5).setY(tam.y + 0.22);
          v.set(ngauNhien(-1.6, 1.6), 0.5, ngauNhien(-1.6, 1.6));
          hat.phun(now, p, v, { kieu: HAT.khoi, co: ngauNhien(0.6, 1), doi: ngauNhien(0.45, 0.7), can: 2.4, roi: 0.3 });
        }
      },
      update(dt) {
        now += dt;
        if (no < 0) {
          // Vòng lụa quanh thân lúc xoay trên không; dừng ghi trước khi mũi giáo gập vào thế đâm
          if (now > cho * 0.12 && now < cho * 0.8) {
            vet.lay(now, dt);
            if (co) {
              v.subVectors(vet.dau, truoc).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 14).multiplyScalar(0.3);
              const bay = BAY[ctx.element] || BAY.kim;
              for (let i = 0; i < (it ? 1 : 2); i++) hat.phun(now, p.copy(truoc).lerp(vet.dau, Math.random()), v, { ...bay, doi: bay.doi * ngauNhien(0.7, 1.2), co: bay.co * 0.8 });
            }
            truoc.copy(vet.dau);
            co = true;
          }
        } else {
          const t = now - no;
          if (t < 0.05) {
            chot();
            mui.dat(a, b);
            xoan.dat(p.copy(a).addScaledVector(huong, 0.7), b);
          }
          mui.nhip(now, 1 - (1 - Math.min(1, t / 0.09)) ** 2, Math.max(0, (t - 0.09) / 0.3));
          xoan.nhip(now, Math.min(1.35, t / 0.11), Math.max(0, (t - 0.1) / 0.3));
          // Chim Lạc: hiện ra từ mũi giáo, vỗ hai nhịp cánh, bay quá tầm đâm rồi tan thành bụi sáng
          const k = Math.min(1, t / 0.62);
          const xa = 1 - (1 - k) ** 1.9;
          p.copy(b).addScaledVector(huong, -1.9 + xa * 3.1);
          p.y += 0.45 + 0.55 * k;
          v.copy(huong).setY(huong.y * 0.3 + 0.1);
          lac.nhip(now, { tam: p, toi: v, len: LEN, co: 0.5 + 0.62 * Math.min(1, t / 0.18), vo: 0.22 + 0.55 * Math.sin(t * 19 + 0.6), tan: THREE.MathUtils.smoothstep(t, 0.36, 0.66) });
          vanh.nhip(now);
          if (nen) {
            const u = nen.u;
            u.uT.value = now;
            u.uNo.value = Math.min(1, t / 0.1);
            u.uChay.value = Math.min(1, t / 0.15);
            u.uVong.value = Math.min(1, t / 0.36);
            u.uNong.value = Math.max(0, 1 - t / 0.55);
            u.uMo.value = 1 - THREE.MathUtils.smoothstep(t, 0.45, 0.8);
          }
          xong = t > 0.82;
        }
        vet.nhip(now);
        hat.nhip(now);
      },
      isDone: () => xong,
      dispose() {
        vet.dispose();
        mui.dispose();
        xoan.dispose();
        lac.dispose();
        hat.dispose();
        vanh?.dispose();
        nen?.dispose();
      },
    };
  },
};

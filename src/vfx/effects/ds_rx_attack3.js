import * as THREE from 'three';
import comboData from '../../data/combo.json';
import { BAY, HAT, ngauNhien, taoCot, taoDa, taoDat, taoHat } from './_khoi/net_muc.js';
import { NO, taoChem, taoNo, taoVongDat } from './_khoi/dam_net.js';

// Rìu xéo nhịp 3 "Trảm Long Mạch": tụ khí vào lưỡi lúc bật nhảy, bổ một nét dọc to bản từ sau gáy xuống đất, rìu cắm thì nổ một khối lớn, hố lún, khe nứt chạy thẳng về trước,
// đá và tinh thể của hành trồi lên lần lượt theo khe, cột khí phụt lên. Hình khớp đúng vùng trúng đòn trong combo.json.
const CFG = comboData.weapons.ds_rx[2].slamImpact;
const v = new THREE.Vector3();
const n = new THREE.Vector3();

export default {
  id: 'ds_rx_attack3',
  budget: { low: 48, mid: 104, high: 170 },

  create(ctx) {
    const so = this.budget[ctx.quality] || 104;
    const it = ctx.quality === 'low';
    const huong = new THREE.Vector3(ctx.direction.x, 0, ctx.direction.z).normalize();
    const ben = new THREE.Vector3(huong.z, 0, -huong.x);
    const datY = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : ctx.origin.y);
    const cho = ctx.timing.charge / 1000;
    const R = CFG.craterRadius;
    const dai = CFG.fissureRange - 0.35;
    const bo = taoChem(ctx, 3, { doan: 48 });
    const khoiNo = taoNo(ctx, 2, { thu: 12 });
    let daBo = false;
    let vong = null;
    const hat = taoHat(ctx, so, { san: datY(ctx.origin.x, ctx.origin.z) + 0.02 });
    const tam = new THREE.Vector3();
    const khoi = [];
    let nen = null;
    let now = 0;
    let no = -1;
    let gom = 0;
    let xong = false;

    // Đúng lúc rìu cắm đất
    function bung() {
      no = now;
      if (ctx.sampleBlade?.(v, n)) tam.copy(v).lerp(n, 0.78);
      else tam.copy(ctx.origin).addScaledVector(huong, CFG.offset);
      tam.y = datY(tam.x, tam.z);
      nen = taoDat(ctx, { tam, huong, R, dai });
      khoi.push(nen);
      // Tinh thể trồi lên hai bên khe, thưa dần và thấp dần về cuối
      const gai = [];
      const them = (a, b, ngang, cao, luc, nghieng) => {
        const p = tam.clone().addScaledVector(huong, b).addScaledVector(ben, a);
        p.y = datY(p.x, p.z) - 0.08;
        const h = new THREE.Vector3(0, 1, 0).addScaledVector(ben, nghieng * Math.sign(a || 1)).addScaledVector(huong, ngauNhien(0.05, 0.3));
        gai.push({ p, h: h.normalize(), ngang, cao, luc: no + luc, doi: ngauNhien(0.72, 0.9) });
      };
      const cap = it ? 5 : 8;
      for (let i = 0; i < cap; i++) {
        const b = 0.75 + ((dai - 0.75) * i) / (cap - 1);
        const nho = 1 - 0.45 * (i / (cap - 1));
        const luc = 0.02 + 0.16 * (b / dai);
        them(ngauNhien(0.3, 0.5), b, ngauNhien(0.3, 0.46) * nho, ngauNhien(0.75, 1.25) * nho, luc, ngauNhien(0.35, 0.7));
        them(-ngauNhien(0.3, 0.5), b + ngauNhien(-0.15, 0.2), ngauNhien(0.3, 0.46) * nho, ngauNhien(0.7, 1.15) * nho, luc + 0.015, ngauNhien(0.35, 0.7));
        if (!it && i % 2) them(ngauNhien(0.65, 0.95) * (i % 4 < 2 ? 1 : -1), b, 0.2, ngauNhien(0.35, 0.55), luc + 0.03, 0.9);
      }
      // Vành đá bật quanh hố
      const vanh = it ? 6 : 10;
      for (let i = 0; i < vanh; i++) {
        const g = (i / vanh) * Math.PI * 2 + ngauNhien(-0.2, 0.2);
        if (Math.cos(g) > 0.8) continue;
        const r = R * ngauNhien(0.42, 0.62);
        const p = tam.clone().addScaledVector(huong, Math.cos(g) * r).addScaledVector(ben, Math.sin(g) * r);
        p.y = datY(p.x, p.z) - 0.1;
        const h = new THREE.Vector3(0, 0.75, 0).addScaledVector(huong, Math.cos(g)).addScaledVector(ben, Math.sin(g)).normalize();
        gai.push({ p, h, ngang: ngauNhien(0.34, 0.55), cao: ngauNhien(0.35, 0.6), luc: no + 0.01, doi: ngauNhien(0.7, 0.95) });
      }
      khoi.push(taoDa(ctx, gai));
      // Đá văng
      const da = [];
      for (let i = 0; i < (it ? 8 : 18); i++) {
        const g = ngauNhien(0, Math.PI * 2);
        const s = ngauNhien(1.2, 3.6);
        const h = new THREE.Vector3().addScaledVector(huong, Math.cos(g) * s + 0.8).addScaledVector(ben, Math.sin(g) * s).setY(ngauNhien(3, 6.2));
        const c = ngauNhien(0.09, 0.25);
        da.push({ p: tam.clone().addScaledVector(huong, ngauNhien(0, 1.6)), h, ngang: c, cao: c * ngauNhien(0.7, 1.2), luc: no, doi: ngauNhien(0.8, 1.15) });
      }
      khoi.push(taoDa(ctx, da, { bay: true }));
      // Cột khí phụt theo khe
      const cot = [{ p: tam.clone().addScaledVector(huong, 0.25), ngang: 0.85, cao: 2.7, luc: no, doi: 0.5 }];
      const sc = it ? 3 : 6;
      for (let i = 0; i < sc; i++) {
        const b = 0.9 + ((dai - 1.1) * i) / (sc - 1);
        const p = tam.clone().addScaledVector(huong, b).addScaledVector(ben, ngauNhien(-0.12, 0.12));
        p.y = datY(p.x, p.z);
        cot.push({ p, ngang: ngauNhien(0.42, 0.62), cao: ngauNhien(1.5, 2.1) * (1 - 0.35 * (i / sc)), luc: no + 0.03 + 0.15 * (b / dai), doi: ngauNhien(0.42, 0.56) });
      }
      khoi.push(taoCot(ctx, cot));
      // Chớp, bụi, tàn
      v.copy(tam).setY(tam.y + 0.35);
      khoiNo.no(now, v.setY(tam.y + 0.55), { co: 2.5, doi: 0.4, kieu: NO.nang, huong: n.set(0, 1, 0) });
      khoiNo.no(now + 0.05, v.addScaledVector(huong, 1.7).setY(tam.y + 0.4), { co: 1.7, doi: 0.36, kieu: NO.nang, huong: n });
      vong = taoVongDat(ctx, { tam: tam.clone(), R: R * 1.2, tia: 1 });
      const bay = BAY[ctx.element] || BAY.kim;
      for (let i = 0; i < so * 0.6; i++) {
        const g = ngauNhien(0, Math.PI * 2);
        const s = ngauNhien(1.5, 5.5);
        n.set(0, 0, 0).addScaledVector(huong, Math.cos(g) * s + 1.4).addScaledVector(ben, Math.sin(g) * s).setY(ngauNhien(1.5, 5.5));
        v.copy(tam).addScaledVector(huong, ngauNhien(0, 2.2)).setY(tam.y + 0.15);
        hat.phun(now, v, n, { ...bay, doi: bay.doi * ngauNhien(0.9, 1.7), co: bay.co * ngauNhien(0.8, 1.7) });
      }
      for (let i = 0; i < so * 0.16; i++) {
        const g = (i / (so * 0.16)) * Math.PI * 2;
        n.set(0, 0, 0).addScaledVector(huong, Math.cos(g) * 3.4).addScaledVector(ben, Math.sin(g) * 3.4).setY(0.7);
        v.copy(tam).addScaledVector(n, 0.12).setY(tam.y + 0.25);
        hat.phun(now, v, n, { kieu: HAT.khoi, co: ngauNhien(0.8, 1.35), doi: ngauNhien(0.6, 0.95), can: 2.8, roi: 0.35 });
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst' && no < 0) bung();
      },
      update(dt, phase) {
        now += dt;
        const con = cho - now;
        if (phase === 'charge' && ctx.sampleBlade?.(v, n)) {
          // Linh khí bị hút vào lưỡi rìu suốt lúc lấy đà
          gom += dt * so * (it ? 0.5 : 0.95);
          v.lerp(n, 0.78);
          while (gom > 1) {
            gom -= 1;
            const g = ngauNhien(0, 6.283);
            const r = ngauNhien(0.7, 1.35);
            const p = new THREE.Vector3(Math.sin(g) * r, ngauNhien(-0.7, 0.9), Math.cos(g) * r);
            const doi = ngauNhien(0.16, 0.26);
            n.copy(p).multiplyScalar(-1 / doi);
            hat.phun(now, p.add(v), n, { doi, co: 0.075, keo: 0.12, kieu: ctx.element === 'moc' ? HAT.la : HAT.tan, can: 0.02 });
          }
        }
        // Nhát bổ dọc: mặt phẳng đứng trước mặt, từ sau gáy vòng qua đầu xuống chỗ rìu cắm
        if (!daBo && con < 0.075) {
          daBo = true;
          const goc = (ctx.getOrigin ? ctx.getOrigin(v) : v.copy(ctx.origin)).clone().addScaledVector(huong, 0.45);
          goc.y += 1.05;
          const o = { tam: goc, x: huong.clone(), y: new THREE.Vector3(0, 1, 0), luc: now, giay: 0.085, tan: 0.3 };
          bo.chem({ ...o, R: 2.15, w: 1.15, tu: 150, quet: -192, no: 0.06 });
          bo.chem({ ...o, R: 1.55, w: 0.42, tu: 130, quet: -165, luc: now + 0.02, no: 0.14 });
          bo.chem({ ...o, R: 2.4, w: 0.16, tu: 120, quet: -150, luc: now + 0.03, no: 0.12 });
        }
        bo.nhip(now);
        khoiNo.nhip(now);
        hat.nhip(now);
        if (no >= 0) {
          const t = now - no;
          const u = nen.u;
          u.uT.value = now;
          u.uNo.value = 1 - (1 - Math.min(1, t / 0.13)) ** 3;
          u.uChay.value = 1 - (1 - Math.min(1, t / 0.2)) ** 2;
          u.uVong.value = Math.min(1, t / 0.42);
          u.uNong.value = Math.max(0, 1 - t / 0.85);
          u.uMo.value = 1 - THREE.MathUtils.smoothstep(t, 0.75, 1.15);
          for (let i = 1; i < khoi.length; i++) khoi[i].nhip(now);
          vong.nhip(now, t / 0.7);
          xong = t > 1.18;
        }
      },
      getHeadWorldPosition: (out) => out.copy(no >= 0 ? tam : ctx.origin),
      isDone: () => xong,
      dispose() {
        bo.dispose();
        khoiNo.dispose();
        vong?.dispose();
        hat.dispose();
        khoi.forEach((k) => k.dispose());
      },
    };
  },
};

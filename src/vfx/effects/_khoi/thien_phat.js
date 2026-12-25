import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoCot, taoDa, taoHat } from './net_muc.js';
import { NO, TEN, taoNo, taoTen, taoVongDat } from './dam_net.js';

// Thiên Phạt Trượng: trời phóng xuống những ngọn thương khí khổng lồ. Gậy vung lên hút linh khí về đầu gậy, thương xé trời cắm phập xuống chân địch,
// đất nứt, tinh thể của hành trồi thành vành quanh mũi thương. Hành Thổ không gọi trời mà gọi đất: gai đá đâm ngược lên.
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const LEN = new THREE.Vector3(0, 1, 0);
const matDat = (ctx, x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : ctx.targetPoint.y);

// Đầu gậy: tia khí bị hút vào, sao lớn dần rồi loé đúng lúc phóng
function dauGay(ctx, hat, manh) {
  let gom = 0;
  let loe = false;
  return (now, dt, cho) => {
    const dau = ctx.tip;
    if (!dau || now > cho) return;
    gom += dt * manh;
    while (gom > 1) {
      gom -= 1;
      const doi = ngauNhien(0.12, 0.2);
      p.set(ngauNhien(-1, 1), ngauNhien(-0.7, 1), ngauNhien(-1, 1)).normalize().multiplyScalar(ngauNhien(0.6, 1.1));
      v.copy(p).multiplyScalar(-1 / doi);
      hat.phun(now, p.add(dau), v, { kieu: HAT.tia, doi, co: 0.09, keo: 0.12, can: 0.02 });
    }
    if (!loe && cho - now < 0.09) {
      loe = true;
      hat.phun(now, dau, v.set(0, 0, 0), { kieu: HAT.sao, co: 1.5, doi: 0.16 });
    }
  };
}

// Vành tinh thể, đá văng, cột khí, vòng nứt, dấu nổ tại một điểm cắm
function camDat(ctx, hat, tam, now, { R, gai, cao, cot, no, so }) {
  const it = ctx.quality === 'low';
  const khoi = [];
  const ds = [];
  const n = it ? Math.ceil(gai * 0.6) : gai;
  for (let i = 0; i < n; i++) {
    const g = (i / n) * 6.283 + ngauNhien(-0.25, 0.25);
    const r = R * ngauNhien(0.3, 0.52);
    const q = new THREE.Vector3(tam.x + Math.sin(g) * r, 0, tam.z + Math.cos(g) * r);
    q.y = matDat(ctx, q.x, q.z) - 0.1;
    ds.push({ p: q, h: new THREE.Vector3(Math.sin(g), ngauNhien(0.8, 1.5), Math.cos(g)).normalize(), ngang: ngauNhien(0.24, 0.4), cao: cao * ngauNhien(0.7, 1.2), luc: now + ngauNhien(0, 0.05), doi: ngauNhien(0.45, 0.6) });
  }
  khoi.push(taoDa(ctx, ds));
  if (!it) {
    const vang = Array.from({ length: Math.round(gai * 1.2) }, () => {
      const g = ngauNhien(0, 6.283);
      const s = ngauNhien(1.4, 3.8);
      const c = ngauNhien(0.09, 0.2);
      return { p: tam.clone(), h: new THREE.Vector3(Math.sin(g) * s, ngauNhien(3, 6), Math.cos(g) * s), ngang: c, cao: c, luc: now, doi: ngauNhien(0.5, 0.75) };
    });
    khoi.push(taoDa(ctx, vang, { bay: true }));
  }
  khoi.push(taoCot(ctx, Array.from({ length: cot }, (_, i) => {
    const g = (i / cot) * 6.283;
    const r = i ? R * 0.34 : 0;
    return { p: new THREE.Vector3(tam.x + Math.sin(g) * r, tam.y, tam.z + Math.cos(g) * r), ngang: i ? 0.4 : 0.8, cao: (i ? 1.5 : 2.6) * (0.6 + cao * 0.5), luc: now + (i ? 0.04 : 0), doi: i ? 0.4 : 0.46 };
  })));
  const vong = taoVongDat(ctx, { tam, R, tia: 1 });
  const dau = taoNo(ctx, 1, { thu: 12 });
  dau.no(now, p.copy(tam).setY(tam.y + 0.45), { co: no, doi: 0.3, kieu: NO.nang, huong: LEN });
  const bay = BAY[ctx.element] || BAY.kim;
  for (let i = 0; i < so; i++) {
    const g = ngauNhien(0, 6.283);
    const s = ngauNhien(2, 6.5);
    v.set(Math.sin(g) * s, ngauNhien(1.5, 6), Math.cos(g) * s);
    p.copy(tam).setY(tam.y + 0.2);
    if (i % 5 === 0) hat.phun(now, p, v.setY(0.7), { kieu: HAT.khoi, co: ngauNhien(0.7, 1.1), doi: ngauNhien(0.4, 0.6), can: 3, roi: 0.3 });
    else if (i % 2) hat.phun(now, p, v, { kieu: HAT.tia, doi: ngauNhien(0.2, 0.36), co: ngauNhien(0.1, 0.16), keo: 0.4, can: 2.6 });
    else hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.8, 1.3), co: bay.co * ngauNhien(0.9, 1.7) });
  }
  return {
    nhip(t0) {
      khoi.forEach((k) => k.nhip(t0));
      dau.nhip(t0);
      vong.nhip(t0, (t0 - now) / 0.6);
    },
    dispose: () => [...khoi, vong, dau].forEach((k) => k.dispose()),
  };
}

// Thương trời. ket: nhịp 3, thương lớn kèm ba thương nhỏ cắm quanh
export function dienSao(ctx, ket, so) {
  const it = ctx.quality === 'low';
  const cho = Math.max(0.05, ctx.timing.charge / 1000);
  const roi = Math.max(0.1, ctx.timing.burst / 1000);
  const hat = taoHat(ctx, so);
  const gay = dauGay(ctx, hat, so * (ket ? 1.2 : 1.6));
  const chinh = { k: taoTen(ctx, { dai: ket ? 6.4 : 4.8, rong: ket ? 0.92 : 0.6, kieu: TEN.mui }), lech: new THREE.Vector3(), tre: 0, to: 1 };
  const ds = [chinh];
  if (ket) {
    for (let i = 0; i < (it ? 2 : 3); i++) {
      const g = i * 2.1 + ngauNhien(0, 0.5);
      ds.push({ k: taoTen(ctx, { dai: 3.6, rong: 0.4, kieu: TEN.mui }), lech: new THREE.Vector3(Math.sin(g) * 1.35, 0, Math.cos(g) * 1.35), tre: 0.07 + 0.055 * i, to: 0.6 });
    }
  }
  const troi = new THREE.Vector3();
  const huong = new THREE.Vector3();
  const cham = [];
  let now = 0;
  let phong = -1;
  return {
    onPhase(phase) {
      if (phase !== 'charge' && phong < 0) {
        phong = now;
        troi.copy(ctx.origin);
      }
      return null;
    },
    update(dt) {
      now += dt;
      gay(now, dt, cho);
      if (phong >= 0) {
        for (const d of ds) {
          const t = now - phong - d.tre;
          if (t < 0) continue;
          const k = Math.min(1, t / roi);
          if (!d.cam) {
            // đích bám địch cho tới lúc cắm
            d.dich = (d.dich || new THREE.Vector3()).copy(ctx.targetPoint).add(d.lech);
            d.dich.y = matDat(ctx, d.dich.x, d.dich.z);
            huong.subVectors(d.dich, troi).sub(d.lech);
            if (huong.lengthSq() < 0.2) huong.copy(ctx.direction);
            d.h = (d.h || new THREE.Vector3()).copy(huong).normalize();
            d.dau = (d.dau || new THREE.Vector3()).copy(troi).add(d.lech).lerp(p.copy(d.dich).setY(d.dich.y + 0.12), k ** 1.35);
            if (k >= 1) {
              d.cam = now;
              cham.push(camDat(ctx, hat, d.dich.clone(), now, d === chinh ? { R: ket ? 2.7 : 1.8, gai: ket ? 12 : 7, cao: ket ? 1 : 0.7, cot: ket ? 4 : 1, no: ket ? 2.1 : 1.5, so: Math.round(so * 0.5) } : { R: 1.2, gai: 4, cao: 0.5, cot: 1, no: 0.95, so: Math.round(so * 0.1) }));
            }
          }
          const tan = d.cam ? Math.max(0, (now - d.cam - 0.09) / 0.2) : 0;
          d.k.nhip(now, d.dau, d.h, { co: Math.min(1, 0.3 + k * 1.2), tan: Math.min(1, tan), to: 1 - 0.4 * Math.min(1, tan) });
        }
      }
      cham.forEach((c) => c.nhip(now));
      hat.nhip(now);
    },
    getHeadWorldPosition: (o) => o.copy(chinh.dau || ctx.origin),
    isDone: () => phong >= 0 && now - phong > roi + (ket ? 0.95 : 0.7),
    dispose() {
      ds.forEach((d) => d.k.dispose());
      cham.forEach((c) => c.dispose());
      hat.dispose();
    },
  };
}

// Hành Thổ: gai đá đâm ngược từ đất, cây giữa cao quá đầu quái
export function dienDat(ctx, ket, so) {
  const it = ctx.quality === 'low';
  const cho = Math.max(0.05, ctx.timing.charge / 1000);
  const hat = taoHat(ctx, so);
  const gay = dauGay(ctx, hat, so * 1.4);
  let now = 0;
  let cam = null;
  let gai = null;
  let no = -1;
  return {
    onPhase(phase) {
      if (phase === 'charge' || no >= 0) return null;
      no = now;
      const tam = ctx.targetPoint.clone();
      tam.y = matDat(ctx, tam.x, tam.z);
      const ds = [];
      const n = ket ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const g = i * 2.4;
        const r = i ? 0.42 : 0;
        const q = new THREE.Vector3(tam.x + Math.sin(g) * r, tam.y - 0.12, tam.z + Math.cos(g) * r);
        ds.push({ p: q, h: new THREE.Vector3(Math.sin(g) * (i ? 0.3 : 0.05), 1, Math.cos(g) * (i ? 0.3 : 0.05)).normalize(), ngang: (i ? 0.42 : 0.62) * (ket ? 1.3 : 1), cao: (i ? 1.3 : 2.1) * (ket ? 1.35 : 1), luc: now + i * 0.018, doi: 0.55 });
      }
      gai = taoDa(ctx, ds);
      cam = camDat(ctx, hat, tam, now, { R: ket ? 2.7 : 1.8, gai: ket ? 14 : 8, cao: ket ? 1.05 : 0.7, cot: ket ? 3 : 1, no: ket ? 2 : 1.4, so: Math.round(so * (it ? 0.4 : 0.6)) });
      return null;
    },
    update(dt) {
      now += dt;
      gay(now, dt, cho);
      gai?.nhip(now);
      cam?.nhip(now);
      hat.nhip(now);
    },
    isDone: () => no >= 0 && now - no > (ket ? 0.9 : 0.72),
    dispose() {
      [gai, cam, hat].forEach((k) => k?.dispose());
    },
  };
}

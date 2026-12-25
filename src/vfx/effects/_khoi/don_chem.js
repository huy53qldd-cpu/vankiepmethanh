import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './net_muc.js';
import { matChem } from './nguyet.js';
import { NO, taoChem, taoNo, taoVongDat } from './dam_net.js';

// Khung chung cho các đòn chém cận chiến: vài nhát trăng khuyết đậm nét, hạt văng theo chiều lưỡi, chớp ở cuối nhát, vòng đất nếu là đòn nặng.
// Mỗi vũ khí chỉ khai bảng số: nét nào, nghiêng bao nhiêu, to bao nhiêu, trễ bao nhiêu.
const v = new THREE.Vector3();
const p = new THREE.Vector3();

export const tamDanh = (ctx) => ctx.reach || ctx.range || 2.2;
export const gocNguoi = (ctx, out = new THREE.Vector3()) => (ctx.getOrigin ? ctx.getOrigin(out) : out.copy(ctx.origin));
export const matDat = (ctx, x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : ctx.origin.y);

// Hạt văng tiếp tuyến theo một nhát
export function vangTheoNet(ctx, hat, { tam, m, R, tu, quet, luc, giay }, n, { manh = 1, khoi = 0 } = {}) {
  const bay = BAY[ctx.element] || BAY.kim;
  const chieu = Math.sign(quet);
  for (let i = 0; i < n; i++) {
    const u = (i + Math.random()) / n;
    const g = ((tu + quet * u) * Math.PI) / 180;
    const r = R * ngauNhien(0.66, 1.06);
    p.copy(tam).addScaledVector(m.x, Math.cos(g) * r).addScaledVector(m.y, Math.sin(g) * r);
    p.y += ngauNhien(-0.15, 0.2);
    v.copy(m.x).multiplyScalar(-Math.sin(g) * chieu).addScaledVector(m.y, Math.cos(g) * chieu).multiplyScalar(ngauNhien(2, 9) * manh);
    v.addScaledVector(m.x, Math.cos(g) * 1.6).addScaledVector(m.y, Math.sin(g) * 1.6);
    v.y += ngauNhien(-0.2, 1.3);
    const t = luc + giay * u;
    if (i % 2 === 0) hat.phun(t, p, v, { kieu: HAT.tia, doi: ngauNhien(0.18, 0.32), co: ngauNhien(0.07, 0.13), keo: 0.5, can: 2.6 });
    else hat.phun(t, p, v, { ...bay, doi: bay.doi * ngauNhien(0.7, 1.15), co: bay.co * ngauNhien(0.6, 1.5), keo: Math.max(bay.keo, ctx.element === 'hoa' ? 0.22 : 0) });
  }
  for (let i = 0; i < khoi; i++) {
    const g = ((tu + quet * ((i + 0.5) / khoi)) * Math.PI) / 180;
    p.copy(tam).addScaledVector(m.x, Math.cos(g) * R * 0.9).addScaledVector(m.y, Math.sin(g) * R * 0.9);
    p.y = matDat(ctx, p.x, p.z) + 0.2;
    v.copy(m.x).multiplyScalar(Math.cos(g)).addScaledVector(m.y, Math.sin(g)).setY(0.5);
    hat.phun(luc + (giay * i) / khoi, p, v, { kieu: HAT.khoi, co: ngauNhien(0.6, 1), doi: ngauNhien(0.45, 0.65), can: 2.4, roi: 0.3 });
  }
}

// cfg.net: [{ ng nghiêng độ, R tỉ lệ tầm, w rộng (tỉ lệ tầm), tu, quet độ, tre, giay, tan, no, day }] tính cho tay chém từ trái qua; chiều kia tự lật
// cfg.cao: độ cao tâm nhát; cfg.so: hạt thấp/trung/cao; cfg.chop: chớp ở cuối nhát; cfg.dat: vòng đất { R, tia, truoc }
export function donChem(ctx, cfg) {
  const so = cfg.so[ctx.quality] ?? cfg.so.mid;
  const it = ctx.quality === 'low';
  const ben = ctx.swing < 0 ? 1 : -1;
  const T = tamDanh(ctx);
  const quet = cfg.theoQuet ? Math.max(0.1, ctx.timing.burst / 1000) : 0;
  const net = it ? cfg.net.slice(0, 2) : cfg.net;
  const cung = taoChem(ctx, net.length);
  const goc = gocNguoi(ctx);
  const day = matDat(ctx, goc.x, goc.z);
  const hat = taoHat(ctx, so + 4, { san: day + 0.02 });
  const huong = ctx.direction.clone().setY(0).normalize();
  const no = cfg.chop ? taoNo(ctx, 1, { thu: 12 }) : null;
  let vong = null;
  goc.y += cfg.cao ?? 1.05;
  let now = 0;
  let het = 0.4;
  net.forEach((n, i) => {
    const giay = quet ? quet * (n.giay ?? 0.9) : n.giay ?? 0.08;
    const luc = (n.tre || 0) * (quet || 1);
    const m = matChem(huong, n.ng * ben, (n.chuc || 0));
    const o = { tam: goc, ...m, R: T * n.R, w: T * n.w, tu: n.tu * ben, quet: n.quet * ben, luc, giay, tan: n.tan ?? 0.24, no: n.no ?? 0.05, day: n.day || 0, may: n.may ?? true };
    cung.chem(o);
    het = Math.max(het, luc + giay + o.tan);
    if (!i) vangTheoNet(ctx, hat, { ...o, m }, so, { manh: cfg.manh || 1, khoi: it ? 0 : cfg.khoi || 0 });
    if (!i && no) {
      const g = ((o.tu + o.quet * (cfg.chop.u ?? 0.55)) * Math.PI) / 180;
      p.copy(goc).addScaledVector(m.x, Math.cos(g) * o.R).addScaledVector(m.y, Math.sin(g) * o.R);
      no.no(luc + giay * (cfg.chop.u ?? 0.55), p, { co: cfg.chop.co, doi: 0.18, kieu: NO.chem, huong: v.copy(m.x).multiplyScalar(-Math.sin(g)).addScaledVector(m.y, Math.cos(g)) });
    }
  });
  if (cfg.dat) {
    const t = goc.clone().addScaledVector(huong, cfg.dat.truoc || 0);
    t.y = matDat(ctx, t.x, t.z);
    vong = taoVongDat(ctx, { tam: t, R: cfg.dat.R * (cfg.dat.theoTam ? T : 1), tia: cfg.dat.tia ?? 0 });
    het = Math.max(het, (cfg.dat.tre || 0) + (cfg.dat.doi || 0.5));
  }
  return {
    onPhase: (ph) => (ph === 'burst' && cfg.rung ? { shake: cfg.rung } : null),
    update(dt) {
      now += dt;
      cung.nhip(now);
      hat.nhip(now);
      no?.nhip(now);
      vong?.nhip(now, (now - (cfg.dat.tre || 0)) / (cfg.dat.doi || 0.5));
    },
    getHeadWorldPosition: (o) => o.copy(goc).addScaledVector(huong, T * 0.7),
    isDone: () => now > het + 0.1,
    dispose() {
      [cung, hat, no, vong].forEach((k) => k?.dispose());
    },
  };
}

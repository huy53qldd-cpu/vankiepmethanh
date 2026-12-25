import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './net_muc.js';
import { NO, taoNo, taoTen } from './dam_net.js';

// Khung chung cho mọi đòn bay: chớp ở đầu vũ khí lúc vận sức, dấu nổ lúc buông, viên đạn đặc màu kéo đuôi rách, hạt rơi dọc đường, hết tầm thì vỡ.
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const h = new THREE.Vector3();

// cfg: { ten: {dai, rong, kieu}, them: [{dai, rong, kieu, lech:[ngang, cao], tre}], no: cỡ nổ lúc buông, tu: gom khí lúc vận sức, so: ngân sách hạt, mat: hạt mỗi mét }
export function donBay(ctx, cfg) {
  const so = cfg.so[ctx.quality] ?? cfg.so.mid;
  const cho = (ctx.timing?.charge ?? 0) / 1000;
  const coCho = cho > 0.01;
  const dan = [cfg.ten, ...(ctx.quality === 'low' ? [] : cfg.them || [])].map((c) => ({ c, k: taoTen(ctx, c) }));
  const hat = so ? taoHat(ctx, so + 6) : null;
  const no = cfg.no && (coCho || cfg.noLuon) ? taoNo(ctx, 2, { thu: 12 }) : null;
  const bay = BAY[ctx.element] || BAY.kim;
  const xuat = new THREE.Vector3();
  const cu = new THREE.Vector3();
  let now = 0;
  let pha = coCho ? 'charge' : 'burst';
  let luc = coCho ? -1 : 0;
  let tat = -1;
  let gom = 0;
  let quang = 0;

  const buong = () => {
    luc = now;
    xuat.copy(ctx.origin);
    cu.copy(xuat);
    no?.no(now, p.copy(xuat).addScaledVector(ctx.direction, 0.25), { co: cfg.no, doi: 0.2, kieu: NO.xuyen, huong: ctx.direction });
  };
  if (!coCho) buong();

  return {
    onPhase(phase) {
      pha = phase;
      if (phase === 'burst' && luc < 0) {
        buong();
        return cfg.rung ? { shake: cfg.rung } : null;
      }
      if (phase === 'fade' && tat < 0) tat = now;
      return null;
    },
    update(dt) {
      now += dt;
      h.copy(ctx.direction);
      if (h.lengthSq() < 1e-6) h.set(0, 0, 1);
      h.normalize();
      if (pha === 'charge') {
        // Gom khí: tia bị hút vào đầu vũ khí, ngôi sao lớn dần ngay trước lúc buông
        const k = Math.min(1, now / cho);
        if (hat && cfg.tu) {
          gom += dt * cfg.tu * (0.4 + k);
          while (gom > 1) {
            gom -= 1;
            const doi = ngauNhien(0.12, 0.2);
            p.set(ngauNhien(-1, 1), ngauNhien(-1, 1), ngauNhien(-1, 1)).normalize().multiplyScalar(ngauNhien(0.5, 0.95));
            v.copy(p).multiplyScalar(-1 / doi);
            hat.phun(now, p.add(ctx.origin), v, { kieu: HAT.tia, doi, co: 0.075, keo: 0.12, can: 0.02 });
          }
        }
        if (hat && cho - now < 0.07 && !quang) {
          quang = 1;
          hat.phun(now, p.copy(ctx.origin), v.set(0, 0, 0), { kieu: HAT.sao, co: (cfg.no || 0.6) * 1.5, doi: 0.12 });
        }
      } else {
        const di = xuat.distanceTo(ctx.origin);
        const t = tat < 0 ? 0 : (now - tat) / 0.18;
        for (const d of dan) {
          const c = d.c;
          p.copy(ctx.origin);
          if (c.lech) p.addScaledVector(v.set(h.z, 0, -h.x), c.lech[0]).setY(p.y + c.lech[1]);
          if (c.tre) p.addScaledVector(h, -c.tre);
          // đuôi kéo dài dần theo quãng đã bay, không thò ngược qua người bắn
          d.k.nhip(now, p, h, { co: Math.min(1, (di + 0.5) / (c.dai * 0.86)), tan: Math.min(1, Math.max(0, t)), to: 1 - 0.3 * Math.min(1, t) });
        }
        if (hat && tat < 0 && cfg.mat) {
          quang += cu.distanceTo(ctx.origin) * cfg.mat;
          while (quang > 1) {
            quang -= 1;
            p.copy(cu).lerp(ctx.origin, Math.random());
            v.set(ngauNhien(-1, 1), ngauNhien(-0.4, 1), ngauNhien(-1, 1)).multiplyScalar(1.3).addScaledVector(h, ngauNhien(0.5, 3));
            hat.phun(now, p, v, { ...bay, doi: bay.doi * ngauNhien(0.6, 1), co: bay.co * ngauNhien(0.7, 1.2) });
          }
          cu.copy(ctx.origin);
        }
      }
      hat?.nhip(now);
      no?.nhip(now);
    },
    getHeadWorldPosition: (o) => o.copy(ctx.origin),
    isDone: () => tat >= 0 && now - tat > 0.3,
    dispose() {
      dan.forEach((d) => d.k.dispose());
      hat?.dispose();
      no?.dispose();
    },
  };
}

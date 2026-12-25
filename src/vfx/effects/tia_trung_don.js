import * as THREE from 'three';
import { BAY, HAT, ngauNhien, taoHat } from './_khoi/net_muc.js';
import { NO, taoNo } from './_khoi/dam_net.js';

// Cú chạm: ĐIỂM NHẤN của mọi đòn đánh (HUY 2026-12-25). Dấu nổ hình sao gai sắc cạnh theo loại vũ khí (chém, xuyên, nặng, phép) và theo hành,
// bật ra trong ba khung hình rồi vỡ thành mũi gai; kèm tia văng theo hướng đòn và mảnh vụn của hành.
// Mọi cú chạm trong trận dùng CHUNG một lần vẽ dấu nổ và mỗi hành một lần vẽ hạt, nên đánh cả đám cũng không nặng thêm.

const KIEU = { slash: NO.chem, pierce: NO.xuyen, blunt: NO.nang, magic: NO.phep };
const DOI = 0.26;
const SONG = 0.75; // hạt sống lâu nhất
const v = new THREE.Vector3();
const p = new THREE.Vector3();
const chung = { gio: 0, no: null, hat: {}, dung: 0 };

function lay(ctx) {
  if (!chung.no) chung.no = taoNo(ctx, 28);
  if (chung.no.mesh.parent !== ctx.scene) ctx.scene.add(chung.no.mesh);
  let h = chung.hat[ctx.element];
  if (!h) h = chung.hat[ctx.element] = taoHat(ctx, 200);
  if (h.mesh.parent !== ctx.scene) ctx.scene.add(h.mesh);
  return h;
}

export default {
  id: 'tia_trung_don',
  budget: { low: 7, mid: 13, high: 20 },

  // ctx.size: 1 đòn thường, lớn hơn ở nhịp 3 hoặc chí mạng; ctx.kind: slash, pierce, blunt, magic
  create(ctx) {
    const hat = lay(ctx);
    const kieu = KIEU[ctx.kind] ?? NO.chem;
    const co = THREE.MathUtils.clamp(ctx.size || 1, 0.6, 1.9);
    const d = ctx.direction;
    const tam = ctx.origin.clone();
    if (tam.y < 0.15) tam.y += 0.82;
    const goc = chung.gio;
    let t = 0;
    let mat = false;
    chung.dung++;

    v.copy(d);
    // Chém: vết rạch cắt chéo thân quái; các kiểu khác chỉ theo hướng đòn
    if (kieu === NO.chem) v.set(d.z, ngauNhien(0.35, 0.8) * (Math.random() < 0.5 ? -1 : 1), -d.x).addScaledVector(d, 0.35).normalize();
    chung.no.no(goc, tam, { co: (kieu === NO.chem ? 1.6 : kieu === NO.xuyen ? 1.7 : 1.45) * co, doi: DOI * (0.85 + 0.2 * co), huong: v, kieu, he: ctx.element });

    const n = this.budget[ctx.quality] || 13;
    const bay = BAY[ctx.element] || BAY.kim;
    const rong = kieu === NO.xuyen ? 0.45 : kieu === NO.nang ? 1.5 : 1;
    for (let i = 0; i < n; i++) {
      const tia = i < n * 0.45;
      p.set(ngauNhien(-1, 1), ngauNhien(-0.35, 1), ngauNhien(-1, 1)).multiplyScalar(rong).add(d).normalize();
      p.multiplyScalar(ngauNhien(4, tia ? 11 : 6) * (0.75 + 0.25 * co));
      if (tia) hat.phun(goc, tam, p, { kieu: HAT.tia, doi: ngauNhien(0.16, 0.3), co: ngauNhien(0.1, 0.17) * co, keo: 0.5, can: 3.4 });
      else hat.phun(goc, tam, p, { ...bay, doi: Math.min(SONG, bay.doi * ngauNhien(0.8, 1.2)), co: bay.co * ngauNhien(1, 1.7) });
    }

    return {
      onPhase() {},
      update(dt) {
        t += dt;
        chung.gio = Math.max(chung.gio, goc + t);
        chung.no.nhip(chung.gio);
        hat.nhip(chung.gio);
      },
      isDone: () => t > SONG,
      dispose() {
        if (mat) return;
        mat = true;
        if (--chung.dung > 0) return;
        chung.gio += 2; // không còn cú nào đang chạy: cất hết, khỏi tốn lần vẽ
        chung.no.mesh.removeFromParent();
        Object.values(chung.hat).forEach((h) => h.mesh.removeFromParent());
      },
    };
  },
};

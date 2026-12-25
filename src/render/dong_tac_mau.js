import * as THREE from 'three';
import riu from '../data/dong_tac/ds_rx.json';

// Đòn đánh chép từ người thật (HUY gửi clip mẫu). Thân và chân theo nguyên bản mẫu, tay nắm cán do can_dai.js và khop_tay.js lo.
// Rìu: HUY duyệt 2026-12-25. bat: false thì cả game đánh theo biên đạo cũ.
// Dữ liệu trong src/data/dong_tac, do tools/chep_dong_tac.js chép ra, tools/dong_goi_riu.js đóng gói. don[nhịp] = { can: hướng cán, nam_can: chỗ nắm, span: hai tay cách nhau,
//   tu, dai: nhịp bắt đầu ở giây nào của bản chép (ba nhịp nối liền chung một bản) và dài bao lâu, chem: [từ, tới] lúc lưỡi đang chém, lưỡi xoay theo hướng bay }
// Đường đi của hông tách riêng (di): người chơi bước tới thật trong trận, xem Player.buocDon.
export const MAU = { bat: true, don: { ds_rx: moGoi(riu) } };

// Số nguyên 16 bit gói base64: mỗi khung [xương x 4, hông 3, đường đi 2, tay 6, khuỷu 6]
function moGoi(g) {
  const doc = (chu) => {
    const byte = Uint8Array.from(atob(chu), (c) => c.charCodeAt(0));
    const so = new Int16Array(byte.buffer);
    const rong = g.xuong.length * 4 + 17;
    const nguoi = { fps: g.fps, xuong: g.xuong, q: [], hong: [], di: [], tay: [], cui: [] };
    for (let i = 0; i < so.length; i += rong) {
      const lay = (a, n, k) => Array.from(so.subarray(i + a, i + a + n), (x) => x / k);
      const h = g.xuong.length * 4;
      nguoi.q.push(g.xuong.map((_, k) => lay(k * 4, 4, 32000)));
      nguoi.hong.push(lay(h, 3, 5000).map((x) => x * g.hong));
      nguoi.di.push(lay(h + 3, 2, 5000));
      nguoi.tay.push(lay(h + 5, 6, 5000));
      nguoi.cui.push(lay(h + 11, 6, 32000));
    }
    return nguoi;
  };
  const chung = { can: g.can, nam_can: g.nam_can, span: g.span };
  const [nam, nu] = [doc(g.nam), doc(g.nu)];
  return Object.fromEntries(Object.entries(g.don).map(([k, d]) => [k, { ...chung, ...d, nam, nu }]));
}

const RAD = Math.PI / 180;
const [qa, qb] = [new THREE.Quaternion(), new THREE.Quaternion()];
const va = new THREE.Vector3();

// Đọc bảng [giây, số...] theo đường cong mượt qua các nút (Catmull - Rom, giây không đều)
function docBang(bang, t, c) {
  const n = bang.length;
  if (t <= bang[0][0]) return bang[0][c];
  if (t >= bang[n - 1][0]) return bang[n - 1][c];
  let k = 0;
  while (t >= bang[k + 1][0]) k++;
  const doc = (i) => {
    const [a, b] = [bang[Math.max(0, i - 1)], bang[Math.min(n - 1, i + 1)]];
    return (b[c] - a[c]) / (b[0] - a[0]);
  };
  const h = bang[k + 1][0] - bang[k][0];
  const u = (t - bang[k][0]) / h;
  const [u2, u3] = [u * u, u * u * u];
  return (2 * u3 - 3 * u2 + 1) * bang[k][c] + (u3 - 2 * u2 + u) * h * doc(k) + (3 * u2 - 2 * u3) * bang[k + 1][c] + (u3 - u2) * h * doc(k + 1);
}

// Hướng cán ở giây t. Bảng ghi [giây, góc quanh thân, góc ngẩng], đọc theo hướng thật nên đi qua đỉnh đầu vẫn mượt
function huongCan(d, t, out) {
  d.canV ||= d.can.map(([g, a, b]) => [g, Math.sin(a * RAD) * Math.cos(b * RAD), Math.sin(b * RAD), Math.cos(a * RAD) * Math.cos(b * RAD)]);
  return out.set(docBang(d.canV, t, 1), docBang(d.canV, t, 2), docBang(d.canV, t, 3)).normalize();
}

export function layMau(id, move, nu) {
  if (!MAU.bat || !move) return null;
  const d = MAU.don[id]?.[move];
  const nguoi = d?.[nu ? 'nu' : 'nam'];
  return nguoi ? { d, nguoi } : null;
}

// Đặt dáng người mẫu ở giây t vào pose, trả về bộ kênh cho phần nắm vũ khí
// phan: đã qua bao nhiêu phần của nhịp (0 tới 1), nên đánh nhanh chậm theo tốc đánh vẫn đủ động tác
export function dungMau({ d, nguoi }, phan, pose, bones, out) {
  const t = d.tu + d.dai * Math.min(1, phan);
  nguoi.chiSo ||= nguoi.xuong.map((n) => bones.findIndex((b) => b.name.replace(/mixamorig:?/, '') === n));
  const n = nguoi.q.length;
  const x = Math.max(0, Math.min(n - 1, t * nguoi.fps));
  const f = Math.min(n - 2, Math.floor(x));
  const u = x - f;
  nguoi.chiSo.forEach((i, k) => i >= 0 && pose.q[i].copy(qa.fromArray(nguoi.q[f][k]).slerp(qb.fromArray(nguoi.q[f + 1][k]), u)));
  const tron = (a, j) => a[f][j] + (a[f + 1][j] - a[f][j]) * u;
  pose.p.set(tron(nguoi.hong, 0), tron(nguoi.hong, 1), tron(nguoi.hong, 2));
  const [dx, dz] = [tron(nguoi.di, 0), tron(nguoi.di, 1)];
  const lien = out.nhip === d && phan >= out.phan;
  const goc = nguoi.di[Math.round(d.tu * nguoi.fps)];
  (out.buoc ||= new THREE.Vector3()).x += dx - (lien ? out.dx : goc[0]);
  out.buoc.z += dz - (lien ? out.dz : goc[1]);
  Object.assign(out, { nhip: d, phan, dx, dz });
  out.mau = true;
  (out.at ||= new THREE.Vector3()).set(tron(nguoi.tay, 0), tron(nguoi.tay, 1), tron(nguoi.tay, 2));
  huongCan(d, t, (out.huong ||= new THREE.Vector3()));
  (out.khuyuP ||= new THREE.Vector3()).set(tron(nguoi.cui, 0), tron(nguoi.cui, 1), tron(nguoi.cui, 2));
  (out.khuyuT ||= new THREE.Vector3()).set(tron(nguoi.cui, 3), tron(nguoi.cui, 4), tron(nguoi.cui, 5));
  out.nam = docBang(d.nam_can, t, 1);
  out.hai = 1;
  out.span = d.span;
  const luc = Math.max(d.chem[0], Math.min(d.chem[1], t));
  out.canh = huongCan(d, luc + 0.012, (out.luoi ||= new THREE.Vector3())).sub(huongCan(d, luc - 0.012, va)).normalize();
  return out;
}

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlGiao from '../../assets/vu-khi/ds_gi.glb?url';
import urlGay from '../../assets/vu-khi/ps_gt.glb?url';
import urlRiu from '../../assets/vu-khi/ds_rx.glb?url';
import comboData from '../../data/combo.json';
import { bodyIk } from '../bodyIk.js';

// Vũ khí cán dài của nghề: Giáo (ds_gi), Rìu xéo (ds_rx) của Đấu sĩ và Gậy thần (ps_gt) của Pháp sư. Cùng một bộ máy, khác dáng.
// Mỗi dáng cho: tay phải nắm ở đâu (r), cán chĩa hướng nào (d), tay trái cũng nắm cán cách tay phải bao xa (span, 0 là tay trái buông),
// cùng vặn lưng (yaw) và cúi (bend). Cán đi qua hai nắm tay nên luôn nằm trong tay, không lệch.
// Tọa độ theo nhân vật, chưa nhân SCALE của hero.js: x+ bên trái, y+ lên, z+ phía trước.
// Hai món chỉ đổi hình, nhịp đánh mượn của vũ khí cùng kiểu (combo.json: borrow), nên tên nhịp là của đoản kiếm (cheo_trai, cheo_phai, ngang) hoặc của ngọc (nhip_1..3).

const MODELS = {
  // grip: chỗ tay phải nắm, tính từ chân cán theo phần chiều dài; stretch: nối dài cán (to: phần cán dưới mũi, add: dài thêm,
  // đều theo chiều dài model gốc); pull: tay trái hụt thì kéo cả cán lại gần vai trái, không để rời cán
  // lean: bàn tay phải nghiêng theo cẳng tay mạnh cỡ nào (1: nửa đường), cán đi chéo lòng bàn tay, đỡ gập cổ tay khi đâm
  ds_gi: { url: urlGiao, grip: 0.22, tint: 0.55, pull: true, lean: 1.8, thumb: 1, underLeft: true, stretch: { to: 0.57, add: 0.28 } },
  ps_gt: { url: urlGay, grip: 0.4, tint: 0.55, lean: 1.15 },
  ds_rx: { url: urlRiu, grip: 0.34, tint: 0.45, slim: true, rear: true, thumb: 1, lean: 1.25 }, // rear: tay trái nắm phía đuôi cán, tay phải gần lưỡi; lean: khóa cổ tay ≤ 43° cho mọi vũ khí cán dài
};
const FIST = { fingers: [1.05, 1.3, 0.9], thumb: 0.5, back: -0.014 }; // ngón tay gập ở 3 khớp (radian), ngón cái
const Y = new THREE.Vector3(0, 1, 0);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

// r: 3 số, d: 3 số, span, yaw, bend, low (hông hạ, m), go (hông lao tới trước, m), foot (chân trước bước tới, m) → một mảng để pha trộn
// x (tùy chọn, toàn thân): roll (nghiêng sườn, + ngả sang phải), head (cúi đầu, âm là ngửa), shrug (nhún vai lên, radian),
// l (chỗ cổ tay trái khi tay trái buông cán), claw (ngón tay trái co bao nhiêu: 0 xòe thẳng, 1 nắm),
// lift / liftL (nhấc chân phải / trái, m), wide (hai chân dang rộng gấp mấy lần), back (chân phải lùi tới đâu, m)
const LEFT0 = [0.08, 1.15, 0.2];
const P = (r, d, span = 0, yaw = 0, bend = 0, low = 0, go = 0, foot = 0.2, x = {}) => [
  ...r, ...d, span, yaw, bend, low, go, foot, x.roll || 0, x.head || 0, x.shrug || 0, ...(x.l || LEFT0), x.claw ?? 0.55, x.spin || 0, x.lift || 0, x.liftL || 0, x.wide ?? 1, x.back ?? -0.34,
];
const [RX, DX, SPAN, YAW, BEND, LOW, GO, FOOT, ROLL, HEAD, SHRUG, LX, CLAW, SPIN, LIFT, LIFT_L, WIDE, BACK] = [0, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 23];
const REACH = 0.54; // m, tay với tới từ vai
const BEND_MAX = 0.75; // radian
const HOLD = 0.16; // giây giữ thế sau khi ra đòn
// Lúc nghỉ, chạy: vũ khí đi theo tay của hoạt ảnh (quy tắc vàng bổ sung, HUY 2026-12-13: chạy mà gậy đứng cứng là sai).
// SWAY: nắm tay dời theo bao nhiêu phần dao động của cổ tay hoạt ảnh; TILT: cán nghiêng theo bao nhiêu phần góc lắc cẳng tay
const SWAY = 0.5;
const TILT = 0.8;
const NAT = 0.7; // cầm một tay: cán theo hướng nắm tay tự nhiên bao nhiêu phần (còn lại theo dáng đặt sẵn)

// Thương / Đại đao (HUY chốt 2026-12-15, hướng B): hai món chung một bộ động tác, học theo video mẫu thương HUY gửi
// (docs/hinh-dich/HocVideo_Thuong.md). Nghỉ, chạy: cầm MỘT tay, cán chéo thấp, mũi chúc gần đất. Đánh: đổi HAI tay, tấn thấp,
// cán ngang hông, lực từ hông và lưng. body: chỗ nắm tay r tính theo VAI (hạ tấn, lao tới, vặn lưng thì tay đi theo), vai đẩy
// ra khi với xa; chiều cán d vẫn theo nhân vật. r viết như lúc đứng thẳng nhìn trước.
// Tay phải nắm phía đuôi (tay đẩy, sát hông), tay trái nắm phía trước.
const SPEAR = {
  calm: P([-0.24, 1.04, 0.14], [-0.3, 0.24, 0.923]),
  guard: P([-0.22, 1.04, 0.14], [-0.16, 0.14, 0.977], 0.54, -0.48, 0.1, 0.16, 0, 0.35, { wide: 1.5, back: -0.45 }),
  run: P([-0.24, 1.06, 0.14], [-0.22, 0.12, 0.968]),
  body: true,
  nat: 0.15, // cầm một tay: cán giữ chéo thấp như dáng đặt, chỉ lắc nhẹ theo cẳng tay
  beats: {
    // Đòn 1: đâm thẳng 3,5 m. Vặn người sang phải, kéo cán về hông → hông xoay, lao tới, hai tay duỗi đâm ngang ngực
    cheo_trai: {
      hold: 0.1,
      recover: 0.14,
      to: 'cheo_phai',
      keys: [
        [0.45, P([-0.22, 1.02, -0.12], [0.08, 0.02, 1], 0.5, -0.85, 0.12, 0.3, -0.12, 0.35, { wide: 1.7, back: -0.45 })],
        [1, P([-0.06, 1.22, 0.3], [0.04, 0, 1], 0.5, -0.45, 0.25, 0.34, 0.5, 1.0, { head: -0.2, wide: 1.4, back: -0.9 })],
      ],
    },
    // Đòn 2: quay người chém bán nguyệt trước mặt 3 m, phải sang trái; cán ngang hông, lưỡi đi trước, người văng theo
    cheo_phai: {
      edge: 'trai',
      arc: [-100, 100],
      over: 30,
      keys: [
        [0, P([-0.26, 1.05, 0.12], [-0.92, 0, 0.38], 0.5, -0.75, 0.15, 0.32, -0.05, 0.4, { wide: 1.7, back: -0.5 })],
        [0.5, P([-0.12, 1.12, 0.42], [0.05, 0, 1], 0.45, -0.1, 0.22, 0.36, 0.15, 0.6, { wide: 1.7, back: -0.55 })],
        [1, P([-0.04, 1.1, 0.4], [0.92, 0, 0.38], 0.45, 0.55, 0.2, 0.38, 0.1, 0.6, { roll: -0.06, wide: 1.8, back: -0.55 })],
      ],
      settle: P([-0.04, 1.08, 0.36], [0.95, -0.05, 0.25], 0.45, 0.65, 0.2, 0.4, 0.06, 0.6, { roll: -0.06, wide: 1.8, back: -0.55 }),
    },
    // Đòn 3: xoay người cực nhanh một vòng lấy đà (cán quét ngang quanh người), giơ cán quá đầu, hai tay bổ thẳng xuống đất
    // trước mặt; đất nứt chạy 5 m về trước
    ngang: {
      slam: true,
      hold: 0.24,
      recover: 0.2,
      jump: 0.3,
      leap: [0.45, 1],
      keys: [
        [0.2, P([-0.24, 1.02, 0.1], [-0.6, 0, 0.8], 0.5, -0.7, 0.15, 0.36, 0, 0.4, { spin: -6.283, wide: 1.6, back: -0.45 })],
        [0.5, P([-0.18, 1.12, 0.36], [0.1, 0.05, 1], 0.45, -0.3, 0.1, 0.25, 0, 0.4, { spin: -3.6, wide: 1.4, back: -0.4 })],
        [0.76, P([-0.08, 1.78, 0.18], [0.05, 0.75, -0.66], 0.4, -0.1, -0.15, 0.05, 0.05, 0.4, { spin: -0.9, shrug: 0.18, head: 0.1, lift: 0.2, back: -0.4 })],
        [1, P([-0.06, 1.12, 0.5], [0.02, -0.36, 0.93], 0.45, -0.2, 0.5, 0.48, 0.32, 0.9, { head: -0.3, wide: 1.6, back: -0.8 })],
      ],
      settle: P([-0.06, 1.1, 0.48], [0.02, -0.33, 0.94], 0.45, -0.2, 0.55, 0.48, 0.3, 0.9, { head: -0.35, wide: 1.6, back: -0.8 }),
    },
  },
};
// Gậy thần (làm lại lần 3, 2026-12-13 theo HUY): cast phải thần bí, tà dị, dùng cả thân chứ không chỉ tay.
// Mỗi nhịp: thu người (gather: hạ trụ, khom lưng, cúi đầu, tay trái quắp lấy khí) rồi bung ra (push: đứng dậy, ưỡn ngực,
// ngửa đầu nhìn trời, gậy giơ chéo 45° về phía địch, tay trái hất ra xòe ngón). Gậy không bắn đạn, gọi thiên thạch (BasicAttack: meteor).
// Nhịp 3 (chiêu to): khom sâu ôm gậy ngang trước hông, rồi hai tay giơ thẳng gậy ngang lên trời, lưng ưỡn, hông đẩy tới,
// đầu ngửa như đang chỉ huy ngũ hành.
const STAFF = {
  calm: P([-0.28, 1.04, 0.27], [0.05, 1, 0.1]), // cẳng tay gần ngang, nắm tay dựng: cán đứng, cổ tay thẳng
  guard: P([-0.27, 1.06, 0.28], [0.03, 1, 0.15], 0, 0.1),
  run: P([-0.27, 1.13, 0.3], [0.05, 1, 0], 0, 0, 0.04),
  beats: {
    nhip_1: {
      gather: 0.45,
      pull: P([-0.3, 0.97, 0.2], [0.1, 1, -0.05], 0, -0.35, 0.25, 0.14, -0.04, 0.3, { roll: 0.08, head: 0.18, l: [0.24, 0.98, 0.36], claw: 0.8 }),
      push: P([-0.2, 1.5, 0.68], [0, 1, 1], 0, 0.3, -0.2, 0.05, 0.12, 0.42, { roll: -0.06, head: -0.28, shrug: 0.1, l: [0.5, 1.02, -0.22], claw: 0.2 }),
    },
    nhip_2: {
      gather: 0.45,
      pull: P([-0.16, 1.0, 0.26], [-0.3, 1, 0.2], 0, 0.2, 0.18, 0.11, -0.03, 0.28, { roll: 0.12, head: 0.12, l: [0.22, 1.36, 0.42], claw: 0.7 }),
      push: P([-0.28, 1.48, 0.66], [0.12, 1, 1], 0, -0.15, -0.25, 0.05, 0.1, 0.42, { roll: 0.1, head: -0.3, shrug: 0.08, l: [0.42, 1.4, 0.36], claw: 0.3 }),
    },
    nhip_3: {
      gather: 0.5,
      pull: P([-0.22, 0.9, 0.3], [1, 0.05, 0], 0.48, 0, 0.35, 0.22, -0.05, 0.36, { head: 0.3 }),
      push: P([-0.24, 2.0, -0.05], [1, 0, 0], 0.48, 0, -0.32, 0.04, 0.12, 0.42, { head: -0.45, shrug: 0.25 }),
    },
  },
  // Tay trái lúc đánh: cổ tay trước ngực lệch trái (theo nhân vật, chưa nhân cỡ), lòng bàn tay hướng ra trước, ngón co một nửa
  chest: [0.08, 1.15, 0.2],
  claw: 0.55,
};
SPEAR.stance = true; // đứng tấn, dồn người theo đòn. Mũi giáo sáng, vệt xé gió: VFX ds_gi_attack(3), BasicAttack phát
SPEAR.tilt = true;
STAFF.stance = true;
// Đổi thế cao thấp (hông ↔ quá đầu): nắm tay đi vòng cung ra trước người, không đi thẳng sát vai (khuỷu gập còn 14°, cổ tay bẻ
// tới 157° ở khung chuyển, đo 2026-12-13). arc: m ra trước cho mỗi m tay đổi độ cao
STAFF.arc = 0.35;
// Rìu xéo / Bổng, làm lại 2026-12-14 theo tranh 6 tư thế HUY duyệt (docs/hinh-dich/dong-tac/ds_rx_nhip1.jpg).
// Mỗi nhịp là chuỗi tư thế keys: [mốc 0..1, dáng], nối mượt qua từng mốc.
// Nhịp quét (sweep trong combo.json): hông xoay trước, rìu kéo theo sau rồi văng vượt qua người. arc: lưỡi rìu đi từ góc nào tới
// góc nào (độ, + bên trái, 0 phía trước), khớp góc trúng đòn. Góc xoay cả người (spin) tự tính = góc rìu cần tới - hướng cán so với người,
// làm sau cùng nên tay không rời cán. settle: thế giữ sau khi quét, cũng là thế lấy đà của nhịp xoay ngược lại.
// edge: lưỡi rìu hướng về đâu: 'trai' | 'phai' theo chiều quét, không ghi là bổ xuống / hướng ra trước.
const AXE = {
  calm: P([-0.2, 1.06, 0.26], [-0.7, 0.62, 0.2], 0.3),
  guard: P([-0.24, 1.0, 0.24], [-0.8, 0.5, 0.2], 0.3, -0.1, 0.06, 0.1),
  run: P([-0.2, 1.08, 0.26], [-0.65, 0.68, 0.2], 0.3, 0, 0.05),
  beats: {
    // Làm lại theo video mẫu HUY gửi 2026-12-14: tay duỗi hết, tấn rộng thật thấp, văng quá đà, nhảy cao xoay người.
    // Nhịp 1: quét ngang một vòng lớn, phải sang trái
    cheo_phai: {
      edge: 'trai',
      arc: [-150, 150],
      over: 45, // văng quá đà thêm (độ) sau khi quét, chỉ để nhìn
      keys: [
        [0, P([-0.34, 0.81, 0.34], [-1.01, -0.19, -0.14], 0.31, -0.72, 0.3, 0.36, -0.08, 0.5, { roll: 0.02, wide: 1.6, head: -0.2, back: -0.55 })],
        [0.3, P([-0.4, 1.05, 0.5], [-1.13, 0.03, 0.08], 0.31, -0.46, 0.05, 0.2, 0, 0.3, { roll: 0.06, lift: 0.2, back: -0.3 })],
        [0.62, P([-0.15, 1.13, 0.72], [-0.54, 0.03, 0.81], 0.29, 0.05, -0.1, 0.22, 0.05, 0.55, { roll: 0.13, wide: 1.5, back: -0.5 })],
        [1, P([0.38, 1.1, 0.69], [1.01, 0.15, 0.29], 0.28, 0.47, 0.2, 0.4, 0.1, 0.65, { roll: -0.12, wide: 1.75, back: -0.65 })],
      ],
      settle: P([0.3, 0.88, 0.62], [0.89, -0.24, -0.04], 0.26, 0.69, 0.34, 0.42, 0.04, 0.6, { roll: -0.02, wide: 1.7, head: -0.2, back: -0.6 }),
    },
    // Nhịp 2: xoay ngược, chém xiên từ thấp bên trái lên cao bên phải
    cheo_trai: {
      edge: 'phai',
      arc: [150, -150],
      over: 45,
      keys: [
        [0, P([0.46, 0.8, 0.54], [0.72, -0.32, 0.3], 0.28, 0.5, 0.38, 0.42, -0.04, 0.55, { roll: 0.01, wide: 1.65, head: -0.25, back: -0.55 })],
        [0.3, P([0.38, 0.94, 0.57], [1.02, -0.13, 0.17], 0.24, 0.23, 0.2, 0.24, 0, 0.3, { roll: 0.01, liftL: 0.18, back: -0.35 })],
        [0.62, P([0.1, 1.17, 0.75], [0.39, 0.26, 0.59], 0.27, -0.23, -0.12, 0.14, 0.05, 0.4, { roll: -0.13, wide: 1.3, back: -0.45 })],
        [1, P([-0.31, 1.49, 0.52], [-0.82, 0.56, -0.22], 0.32, -0.58, -0.18, 0.1, 0.08, 0.5, { roll: 0.15, wide: 1.3, shrug: 0.15, head: 0.05, lift: 0.14, back: -0.45 })],
      ],
      settle: P([-0.33, 1.41, 0.32], [-0.58, 0.78, -0.21], 0.31, -0.57, -0.1, 0.16, 0.02, 0.45, { roll: 0.02, wide: 1.3, shrug: 0.1, back: -0.45 }),
    },
    // Nhịp 3: nhún sâu, nhảy cao xoay một vòng, bổ xuống và quỳ thấp
    ngang: {
      jump: 1.15,
      leap: [0.24, 1],
      keys: [
        [0.22, P([-0.24, 0.67, 0.34], [-1.04, -0.18, -0.11], 0.32, -0.61, 0.5, 0.46, -0.04, 0.45, { roll: -0.02, wide: 1.5, head: -0.35, back: -0.5, spin: -6.283 })],
        [0.46, P([-0.25, 1.45, 0.43], [-0.76, 0.54, 0.08], 0.31, -0.29, -0.1, 0, 0, 0.15, { lift: 0.4, liftL: 0.2, shrug: 0.12, back: -0.2, spin: -4.2 })],
        [0.74, P([-0.11, 1.75, 0.22], [-0.03, 0.56, -0.85], 0.3, 0.02, -0.45, 0, 0.06, 0.15, { roll: -0.01, lift: 0.45, liftL: 0.4, shrug: 0.22, head: 0.2, back: -0.5, spin: -1.3 })],
        [1, P([0.06, 0.66, 0.81], [-0.23, -0.54, 0.77], 0.31, 0.29, 0.72, 0.48, 0.14, 0.68, { roll: -0.04, wide: 1.6, head: -0.3, back: -0.62, spin: 0 })],
      ],
      settle: P([0.12, 0.53, 0.81], [0.01, -0.34, 1.06], 0.33, 0.15, 0.78, 0.52, 0.1, 0.66, { roll: 0.02, wide: 1.6, head: -0.4, back: -0.6 }),
    },
  },
  stance: true,
};
// Góc cán trên mặt đất theo nhân vật (+ bên trái); spin của từng mốc quét = góc cần tới - góc này
const bearing = (p) => Math.atan2(p[DX], p[DX + 2]);
export function aimSpins() {
  for (const b of [...Object.values(AXE.beats), ...Object.values(SPEAR.beats)]) {
    const rad = (b.arc || [0, 0]).map((a) => (a * Math.PI) / 180);
    if (b.arc) {
      for (const [u, p] of b.keys) p[SPIN] = rad[0] + (rad[1] - rad[0]) * u - bearing(p);
      b.settle[SPIN] = rad[1] + Math.sign(rad[1] - rad[0]) * ((b.over || 0) * Math.PI) / 180 - bearing(b.settle);
    }
    b.pull = b.keys[0][1];
    b.push = b.keys.at(-1)[1];
  }
}
aimSpins();
// Đi mượt qua các mốc (Catmull-Rom theo mốc không đều)
function along(out, keys, u) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [t1, b] = keys[i];
  const [t2, c] = keys[i + 1];
  const [t0, a] = keys[i - 1] || keys[i];
  const [t3, d] = keys[i + 2] || keys[i + 1];
  const h = t2 - t1;
  const k = clamp01((u - t1) / h);
  const [k2, k3] = [k * k, k * k * k];
  for (let n = 0; n < out.length; n++) {
    const m1 = t2 > t0 ? ((c[n] - a[n]) / (t2 - t0)) * h : 0;
    const m2 = t3 > t1 ? ((d[n] - b[n]) / (t3 - t1)) * h : 0;
    out[n] = (2 * k3 - 3 * k2 + 1) * b[n] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * c[n] + (k3 - k2) * m2;
  }
}
export const CFG = MODELS;
export const SETS = { ds_gi: SPEAR, ps_gt: STAFF, ds_rx: AXE };
const SWEEP = Object.fromEntries(Object.entries(comboData.weapons).map(([id, steps]) => [id, Object.fromEntries(steps.map((s) => [s.pose, s.sweep || 0]))]));
export const SWEEP_EASE = 0.82; // lưỡi rìu, vệt sáng (ds_rx_attack) và thứ tự trúng đòn cùng một nhịp quét

// Cán rìu HUY dựng dày ~12 cm, tay không ôm được: nắn thẳng và thon phần cán còn ~5 cm, đầu rìu giữ nguyên.
// Số đo theo phần chiều dài model; tâm cán ở từng độ cao đo trên lưới 2026-12-13.
const SHAFT = [[0, 0.049], [0.075, 0.056], [0.125, 0.069], [0.175, 0.077], [0.25, 0.084], [1, 0.084]];
function slimShaft(scene) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const at = o.geometry.attributes.position;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    const L = max.y - min.y;
    for (let i = 0; i < at.count; i++) {
      const h = (at.getY(i) - min.y) / L;
      const n = Math.max(1, SHAFT.findIndex(([y]) => y >= h));
      const [[y0, c0], [y1, c1]] = [SHAFT[n - 1], SHAFT[n]];
      const x = at.getX(i) - (c0 + ((c1 - c0) * (h - y0)) / (y1 - y0)) * L;
      const z = at.getZ(i);
      const r = Math.hypot(x, z);
      const keep = smooth(clamp01((h - 0.6) / 0.09)); // từ đai đồng trở lên giữ nguyên
      const R = 0.055 * L;
      const slim = r <= R ? r * 0.36 : r - R * 0.64; // dải khăn đỏ ngoài cán chỉ dời vào
      const k = r > 1e-5 ? (slim + (r - slim) * keep) / r : 1;
      at.setX(i, x * k);
      at.setZ(i, z * k);
    }
    o.geometry.computeVertexNormals();
  });
}

const scenes = {};
async function load(id) {
  if (scenes[id]) return;
  const { scene } = await new GLTFLoader().loadAsync(MODELS[id].url);
  if (MODELS[id].slim) slimShaft(scene);
  if (MODELS[id].stretch) stretchShaft(scene, MODELS[id].stretch);
  scenes[id] = scene;
}

// Nối dài cán giáo (HUY 2026-12-14: tầm thương/kích gấp 1,5 lần kiếm): kéo giãn đoạn cán, mũi giáo giữ nguyên hình
function stretchShaft(scene, { to, add }) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingBox();
    const { min, max } = o.geometry.boundingBox;
    const L = max.y - min.y;
    const at = o.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + add * L * clamp01((at.getY(i) - min.y) / (to * L)));
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}

function facing(up, out, q, basis, bx, by, bz) {
  by.copy(up).normalize();
  bx.crossVectors(by, out).normalize();
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz.crossVectors(bx, by)));
}

function make(id, { root, bones, bone, isFemale = false }) {
  const set = SETS[id];
  const cfg = MODELS[id];
  const side = cfg.rear ? -1 : 1; // tay trái nắm phía mũi (1) hay phía đuôi cán (-1)
  const [v1, v2, v3, v4, goal, pole] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [q, q1, q2, grasp] = [0, 0, 0, 0].map(() => new THREE.Quaternion());
  const basis = new THREE.Matrix4();
  const [bx, by, bz] = [0, 0, 0].map(() => new THREE.Vector3());
  const face = (up, out, o) => facing(up, out, o, basis, bx, by, bz);

  // Cán: gốc ở chỗ tay phải nắm, mũi theo +Y
  const rod = new THREE.Group();
  const model = scenes[id].clone();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone());
    m.emissiveMap = m.map;
    m.emissive.setRGB(cfg.tint, cfg.tint * 0.92, cfg.tint * 0.85); // tự sáng nhẹ như thân nhân vật
  });
  const box = new THREE.Box3().setFromObject(model);
  const length = box.max.y - box.min.y;
  model.position.y -= box.min.y + length * cfg.grip;
  const blade = new THREE.Group(); // xoay quanh cán để lưỡi rìu hướng theo chiều vung
  blade.add(model);
  rod.add(blade);
  rod.name = `can_${id}`;
  root.add(rod);
  // Vệt sáng TẠM bám theo lưỡi rìu để thấy đường vung (chờ Gemini làm VFX thật): dải nối các vị trí lưỡi trong TRAIL giây gần nhất
  const TRAIL = 0.17;
  const SEG = 40;
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new THREE.BufferAttribute(new Float32Array(SEG * 6), 3);
  const trailCol = new THREE.BufferAttribute(new Float32Array(SEG * 6), 3);
  trailGeo.setAttribute('position', trailPos);
  trailGeo.setAttribute('color', trailCol);
  trailGeo.setIndex([...Array(SEG - 1).keys()].flatMap((n) => [n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2]));
  const trail = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  trail.frustumCulled = false;
  trail.visible = false;
  const bladed = id === 'ds_rx' || id === 'ds_gi';
  if (bladed) root.add(trail);
  const [trailIn, trailOut] = id === 'ds_gi' ? [0.72, 1.02] : [0.5, 1.06];
  const trailTint = new THREE.Color();
  const marks = []; // [mép trong, mũi] theo thế giới, tuổi
  function drawTrail(dt, on, glowHex) {
    trailTint.set(glowHex || '#ffcf87');
    const tr = 0.35 + trailTint.r * 0.65;
    const tg = 0.32 + trailTint.g * 0.68;
    const tb = 0.28 + trailTint.b * 0.72;
    for (const m of marks) m.age += dt;
    while (marks.length && marks[marks.length - 1].age > TRAIL) marks.pop();
    if (on && dt > 0) {
      rod.updateMatrixWorld(true);
      const now = { a: rod.localToWorld(new THREE.Vector3(0, tipAt * trailIn, 0)), b: rod.localToWorld(new THREE.Vector3(0, tipAt * trailOut, 0)), age: 0 };
      const prev = marks[0];
      // Chèn thêm điểm giữa theo cung tròn quanh người để vệt cong, không gãy khúc khi xoay nhanh
      if (prev && prev.age <= dt + 1e-4) {
        const c = root.getWorldPosition(new THREE.Vector3());
        const arcMid = (p, q, k) => {
          const a0 = Math.atan2(p.x - c.x, p.z - c.z);
          let d = Math.atan2(q.x - c.x, q.z - c.z) - a0;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          const r = THREE.MathUtils.lerp(Math.hypot(p.x - c.x, p.z - c.z), Math.hypot(q.x - c.x, q.z - c.z), k);
          return new THREE.Vector3(c.x + Math.sin(a0 + d * k) * r, THREE.MathUtils.lerp(p.y, q.y, k), c.z + Math.cos(a0 + d * k) * r);
        };
        for (const k of [0.25, 0.5, 0.75]) marks.unshift({ a: arcMid(prev.a, now.a, k), b: arcMid(prev.b, now.b, k), age: dt * (1 - k) });
      } else marks.length = 0;
      marks.unshift(now);
      marks.length = Math.min(marks.length, SEG);
    }
    trail.visible = marks.length > 1;
    for (let n = 0; n < SEG; n++) {
      const m = marks[Math.min(n, marks.length - 1)];
      if (!m) break;
      const f = n < marks.length ? Math.max(0, 1 - m.age / TRAIL) ** 1.4 : 0;
      for (const [o, p, k] of [[0, m.a, 0.03], [1, m.b, 0.55]]) {
        v2.copy(p);
        root.worldToLocal(v2);
        trailPos.setXYZ(n * 2 + o, v2.x, v2.y, v2.z);
        trailCol.setXYZ(n * 2 + o, k * f * tr, k * f * tg, k * f * tb);
      }
    }
    trailPos.needsUpdate = trailCol.needsUpdate = true;
  }
  const tipAt = length * (1 - cfg.grip); // từ chỗ tay phải nắm tới mũi (m)

  const { here, turn, reach } = bodyIk(root);
  const hips = bone('Hips');
  const legs = ['Left', 'Right'].map((n) => ['UpLeg', 'Leg', 'Foot'].map((o) => bone(n + o)));
  const foot = new THREE.Quaternion();
  // Đứng tấn: hông hạ và lao tới theo đòn, hai bàn chân bám đất, chân trái bước lên trước
  function plant(w) {
    if (w < 0.01) return;
    const feet = legs.map((l) => l[2].getWorldQuaternion(new THREE.Quaternion()));
    here(hips, goal);
    goal.y -= cur[LOW] * w;
    goal.z += cur[GO] * w;
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    const fxL = isFemale ? 0.08 : 0.13;
    const fxR = isFemale ? -0.12 : -0.18;
    legs.forEach((l, i) => {
      const toe = 0.09 + cur[i === 0 ? LIFT_L : LIFT];
      if (i === 0) reach(l, goal.set(fxL * cur[WIDE], toe, cur[FOOT]), pole.set(isFemale ? 0.1 : 0.2, 0, 1).normalize(), w);
      else reach(l, goal.set(fxR * cur[WIDE], toe, cur[BACK]), pole.set(isFemale ? -0.32 : -0.45, 0, 0.9).normalize(), w);
      l[2].quaternion.copy(l[2].parent.getWorldQuaternion(foot).invert().multiply(feet[i]));
      l[2].updateMatrixWorld(true);
    });
  }
  const spine = ['Spine', 'Spine1', 'Spine2'].map(bone).filter(Boolean);
  const neck = ['Neck', 'Head'].map(bone).filter(Boolean);
  const clavs = ['RightShoulder', 'LeftShoulder'].map(bone);
  root.updateMatrixWorld(true);

  // Bàn tay nắm cán: hệ trục +Y về phía ngón cái (dọc cán), +Z từ cổ tay ra khớp ngón; hold: tâm nắm tay tính từ cổ tay theo hệ trục đó
  function makeHand(side, sign) {
    const hand = bone(`${side}Hand`);
    const get = (n) => here(bone(`${side}Hand${n}`), new THREE.Vector3());
    const wrist = here(hand, new THREE.Vector3());
    const up = get('Index1').sub(get('Middle1')).normalize();
    const out = get('Middle1').sub(wrist);
    out.addScaledVector(up, -out.dot(up)).normalize();
    const curl = (n, axis, angle) => turn(bone(`${side}Hand${n}`), q.setFromAxisAngle(axis, angle));
    const saved = [];
    const fold = (n, axis, angle) => {
      const b0 = bone(`${side}Hand${n}`).quaternion.clone();
      curl(n, axis, angle);
      saved.push([bone(`${side}Hand${n}`), bone(`${side}Hand${n}`).quaternion.clone(), b0]);
    };
    for (const f of ['Index', 'Middle']) FIST.fingers.forEach((angle, i) => fold(`${f}${i + 1}`, up, angle * sign));
    for (const i of [1, 2, 3]) fold(`Thumb${i}`, out, -FIST.thumb * sign);
    const hold = new THREE.Vector3();
    for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) hold.add(get(n));
    const frame = face(up, out, new THREE.Quaternion());
    hold.divideScalar(6).sub(wrist).applyQuaternion(q1.copy(frame).invert());
    hold.z += FIST.back;
    frame.premultiply(root.getWorldQuaternion(q1)).premultiply(hand.getWorldQuaternion(q2).invert());
    return {
      hand,
      arm: ['Arm', 'ForeArm', 'Hand'].map((n) => bone(side + n)),
      frame,
      back: frame.clone().invert(),
      hold,
      close: () => saved.forEach(([o, f]) => o.quaternion.copy(f)),
      // Ngón co k phần (0 duỗi như lúc dựng, 1 nắm chặt)
      claw: (k, w) => saved.forEach(([o, f, b0]) => o.quaternion.slerp(q2.copy(b0).slerp(f, k), w)),
    };
  }
  const right = makeHand('Right', 1);
  const left = makeHand('Left', -1);
  // Vai phải lúc đứng gốc: dáng body viết chỗ nắm tay theo vai này
  const shoulder0 = here(right.arm[0], new THREE.Vector3());
  const shoulderNow = new THREE.Vector3();
  const off = new THREE.Vector3();
  // Đẩy vai (xương đòn) về phía nắm tay khi tay với gần hết tầm, như người thật vươn vai ra đâm. Tối đa PUSH radian
  const PUSH = 0.32;
  const clavPos = new THREE.Vector3();
  function protract(clav, h, target, w) {
    if (!clav || w < 0.01) return;
    here(clav, clavPos);
    const armLen = here(h.arm[0], v1).distanceTo(here(h.arm[1], v2)) + v2.distanceTo(here(h.arm[2], v3));
    const d = here(h.arm[0], v1).distanceTo(target);
    const k = clamp01((d - armLen * 0.8) / (armLen * 0.4)) * w;
    if (k < 0.01) return;
    v1.sub(clavPos).normalize();
    v2.copy(target).sub(clavPos).normalize();
    const full = new THREE.Quaternion().setFromUnitVectors(v1, v2);
    const angle = 2 * Math.acos(Math.min(1, Math.abs(full.w)));
    turn(clav, new THREE.Quaternion().slerp(full, (k * Math.min(angle, PUSH)) / Math.max(angle, 1e-6)));
  }

  // Xoay bàn tay về hệ trục at (theo nhân vật). Cẳng tay vặn theo một nửa như tay người
  const goalQ = new THREE.Quaternion();
  const part = new THREE.Quaternion();
  function pose(h, at, w) {
    goalQ.copy(root.getWorldQuaternion(q1)).multiply(at).multiply(h.back);
    h.hand.getWorldPosition(v1).sub(h.arm[1].getWorldPosition(v2)).normalize();
    part.copy(goalQ).multiply(h.hand.getWorldQuaternion(q2).invert());
    let roll = 2 * Math.atan2(part.x * v1.x + part.y * v1.y + part.z * v1.z, part.w);
    roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    h.arm[1].getWorldQuaternion(q2).premultiply(q.setFromAxisAngle(v1, roll * 0.5 * w));
    h.arm[1].quaternion.copy(h.arm[1].parent.getWorldQuaternion(q1).invert().multiply(q2));
    h.arm[1].updateMatrixWorld(true);
    h.hand.getWorldQuaternion(q2).slerp(goalQ, w);
    h.hand.quaternion.copy(h.arm[1].getWorldQuaternion(q1).invert().multiply(q2));
    h.hand.updateMatrixWorld(true);
  }

  // Đưa nắm tay h tới điểm at (theo nhân vật), cán dọc theo trục dir; w: 0 theo thân, 1 tới hẳn
  const wantQ = new THREE.Quaternion();
  const elbow = new THREE.Vector3();
  const fa = new THREE.Vector3();
  const side0 = new THREE.Vector3(); // hướng vai → chỗ nắm (vuông góc cán), dùng khi cẳng tay gần song song cán
  // steady (tay trái): hướng cổ tay → khớp ngón lấy từ vai trỏ ra chỗ nắm, vuông góc cán, và dùng CÙNG một hướng
  // cho cả lúc đặt cổ tay lẫn lúc xoay bàn tay. Theo cẳng tay như tay phải thì hướng đổi sau khi với tới, bàn tay
  // trái lật ngược ra ngoài, nắm tay lệch khỏi cán tới 20 cm (quy tắc vàng HUY 2026-12-13: tay luôn nắm vũ khí)
  function grip(h, at, dir, sign, hint, w, steady = false) {
    if (w < 0.01) return;
    if (steady) {
      v3.copy(at).sub(here(h.arm[0], elbow));
      v3.addScaledVector(dir, -v3.dot(dir)).normalize();
      side0.copy(v3);
      face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
      reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
      // Lượt 2, 3: bàn tay theo cẳng tay vừa đặt, không gục ở cổ tay (HUY 2026-12-13: cổ tay lỏng lẻo). Lúc đâm cẳng tay
      // chạy gần dọc cán, bàn tay vuông góc cán thì cổ tay gập tới 107°: cho bàn tay nghiêng nửa đường theo cẳng tay,
      // cán đi chéo qua lòng bàn tay như tay người thật nắm (tâm nắm tay vẫn nằm trên cán)
      for (let i = 0; i < (cfg.lean ? 4 : 2); i++) {
        here(h.arm[2], fa).sub(here(h.arm[1], elbow)).normalize();
        v4.copy(fa).addScaledVector(dir, -fa.dot(dir));
        v3.copy(v4.lengthSq() > 0.04 ? v4.normalize() : side0);
        v3.addScaledVector(fa, h === right ? cfg.lean || 1 : 1).normalize();
        // Giáo múa: bàn tay không được lệch cẳng tay quá BEND_MAX (cán quay nhanh, có lúc gần dọc cẳng tay làm cổ tay lật)
        if (cfg.lean) {
          const bent = v3.angleTo(fa);
          if (bent > BEND_MAX) v3.lerp(fa, 1 - BEND_MAX / bent).normalize();
        }
        v4.copy(dir).multiplyScalar(sign).addScaledVector(v3, -v3.dot(dir) * sign).normalize();
        face(v4, v3, wantQ);
        reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
      }
      pose(h, wantQ, w);
      return;
    }
    // Cổ tay vuông góc cán: hướng cẳng tay hiện tại bỏ phần dọc theo cán
    here(h.arm[2], v3).sub(here(h.arm[1], elbow)).normalize();
    v3.addScaledVector(dir, -v3.dot(dir)).normalize();
    face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
    reach(h.arm, goal.copy(at).sub(v2.copy(h.hold).applyQuaternion(wantQ)), pole.copy(hint).normalize(), w);
    here(h.arm[2], v3).sub(here(h.arm[1], elbow)).normalize();
    v3.addScaledVector(dir, -v3.dot(dir)).normalize();
    face(v4.copy(dir).multiplyScalar(sign), v3, wantQ);
    pose(h, wantQ, w);
  }

  // Chốt cuối cho mọi vũ khí cán dài (Giáo, Rìu, Gậy): tính thuần trong TỌA ĐỘ THẾ GIỚI (World Space).
  // Nếu xoay bàn tay để giảm góc gập cổ tay ≤ 43°, đồng thời dịch nhẹ cổ tay bằng IK 2 khớp (recenter) để tâm lòng bàn tay KHÔNG BAO GIỜ RỜI TRỤC CÁN (≤ 1.58 cm)!
  const middleR = bone('RightHandMiddle1');
  const middleL = bone('LeftHandMiddle1');
  const [wElbow, wWrist, wMid, wFa, wHandDir] = [0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  const [wFixQ, savedWorldHandQ, invRootQ] = [0, 0, 0].map(() => new THREE.Quaternion());
  function unbend(h, recenterAt = null, hint = null, weight = 1) {
    const midBone = h === right ? middleR : middleL;
    if (!midBone) return;
    h.arm[1].updateMatrixWorld(true);
    h.arm[2].updateMatrixWorld(true);
    midBone.updateMatrixWorld(true);
    wFa.copy(h.arm[2].getWorldPosition(wWrist)).sub(h.arm[1].getWorldPosition(wElbow)).normalize();
    wHandDir.copy(midBone.getWorldPosition(wMid)).sub(wWrist).normalize();
    const bent = wHandDir.angleTo(wFa);
    const maxRad = 0.745; // ~42.7° ≤ 45°
    if (bent <= maxRad) return;
    wFixQ.setFromUnitVectors(wHandDir, wFa);
    q1.identity().slerp(wFixQ, 1 - maxRad / bent);
    savedWorldHandQ.copy(h.hand.getWorldQuaternion(q2)).premultiply(q1);
    h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
    h.hand.updateMatrixWorld(true);

    if (recenterAt && hint && weight > 0.01) {
      for (let pass = 0; pass < 3; pass++) {
        invRootQ.copy(root.getWorldQuaternion(q)).invert();
        q2.copy(invRootQ).multiply(savedWorldHandQ).multiply(h.frame);
        goal.copy(recenterAt).sub(v2.copy(h.hold).applyQuaternion(q2));
        reach(h.arm, goal, pole.copy(hint).normalize(), weight);
        h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
        h.hand.updateMatrixWorld(true);
        wFa.copy(h.arm[2].getWorldPosition(wWrist)).sub(h.arm[1].getWorldPosition(wElbow)).normalize();
        wHandDir.copy(midBone.getWorldPosition(wMid)).sub(wWrist).normalize();
        const bent2 = wHandDir.angleTo(wFa);
        if (bent2 <= 0.76) break;
        wFixQ.setFromUnitVectors(wHandDir, wFa);
        q1.identity().slerp(wFixQ, 1 - 0.755 / bent2);
        savedWorldHandQ.premultiply(q1);
      }
      // Đảm bảo vị trí cổ tay chốt cuối đặt lòng bàn tay trùng khít trục cán
      invRootQ.copy(root.getWorldQuaternion(q)).invert();
      q2.copy(invRootQ).multiply(savedWorldHandQ).multiply(h.frame);
      goal.copy(recenterAt).sub(v2.copy(h.hold).applyQuaternion(q2));
      reach(h.arm, goal, pole.copy(hint).normalize(), weight);
      h.hand.quaternion.copy(h.hand.parent.getWorldQuaternion(q).invert().multiply(savedWorldHandQ));
      h.hand.updateMatrixWorld(true);
    }
  }

  // Chống cán/lưỡi vũ khí dài xuyên qua cơ thể hoặc đâm xuyên sàn ở MỌI góc độ (360°):
  // Đẩy nhẹ hướng cán rodDir ra ngoài biên hình trụ thân mình & nâng khỏi mặt sàn trước khi đặt tay phải và tay trái -> cả 2 tay vẫn nắm chặt 0cm trôi cán!
  const buttLen = length * cfg.grip;
  const bodyCapsules = [
    [bone('Hips'), bone('Spine2'), 0.21],
    [bone('Spine2'), bone('Head'), 0.17],
    [bone('LeftUpLeg'), bone('LeftLeg'), 0.14],
    [bone('RightUpLeg'), bone('RightLeg'), 0.14],
  ];
  const [segA, segB, capP, capQ, ptRod, ptCap] = [0, 0, 0, 0, 0, 0].map(() => new THREE.Vector3());
  function preventRodClip(gripPos, axisDir) {
    for (let iter = 0; iter < 4; iter++) {
      segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      // 1. Chống mũi hoặc đuôi cán xuyên xuống mặt sàn (y >= 0.07m)
      if (segB.y < 0.07 && tipAt > 0.1) {
        axisDir.y += (0.075 - segB.y) / tipAt;
        axisDir.normalize();
        segB.copy(gripPos).addScaledVector(axisDir, tipAt);
      }
      if (segA.y < 0.06 && buttLen > 0.1) {
        axisDir.y -= (0.065 - segA.y) / buttLen;
        axisDir.normalize();
        segA.copy(gripPos).addScaledVector(axisDir, -buttLen);
      }
      // 2. Chống thân cán cắt xuyên qua lồng ngực, hông, đầu hoặc đùi
      let adjusted = false;
      for (const [ba, bb, rad] of bodyCapsules) {
        if (!ba || !bb) continue;
        here(ba, capP);
        here(bb, capQ);
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          ptRod.lerpVectors(segA, segB, u);
          v1.subVectors(capQ, capP);
          const len2 = Math.max(1e-5, v1.lengthSq());
          const t = clamp01(v2.subVectors(ptRod, capP).dot(v1) / len2);
          ptCap.copy(capP).addScaledVector(v1, t);
          const dist = ptRod.distanceTo(ptCap);
          if (dist < rad) {
            const pen = rad - dist + 0.012;
            v3.subVectors(ptRod, ptCap);
            if (v3.lengthSq() < 1e-6) v3.set(-0.5, 0, 0.86);
            v3.normalize();
            // Đẩy nhẹ nắm tay ra khỏi thân nếu gần nắm tay, hoặc xoay nhẹ trục cán
            const lever = (u * (buttLen + tipAt)) - buttLen;
            if (Math.abs(lever) < 0.24) {
              gripPos.addScaledVector(v3, pen * 0.75);
            } else {
              axisDir.addScaledVector(v3, (pen / lever) * 0.65).normalize();
            }
            adjusted = true;
          }
        }
      }
      if (!adjusted) break;
    }
  }

  const cur = [...set.calm];
  const from = [...set.calm];
  const rest = [...set.calm];
  const mix = (out, a, b, k) => {
    for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  };
  let last = null;
  let lastT = 0;
  let holding = 0; // tay trái đang nắm cán: 0 buông, 1 nắm
  let busyW = 0;
  let twistW = 0; // vặn lưng theo đòn: đủ cả khi vừa chạy vừa đánh, để vai trái lên kịp và tay trái nắm được cán
  let slide = -1; // chỗ tay trái nắm trên cán (m từ tay phải), trượt êm chứ không nhảy theo từng khung
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const frameNow = new THREE.Quaternion();
  const shoulder = new THREE.Vector3();
  // Dao động của tay hoạt ảnh quanh vị trí trung bình (cổ tay so với vai, hướng cẳng tay)
  const animRel = new THREE.Vector3();
  const animAvg = new THREE.Vector3();
  const animFa = new THREE.Vector3();
  const faAvg = new THREE.Vector3();
  const swayQ = new THREE.Quaternion();
  let swayInit = false;
  let bulgeNow = 0;

  // Cán gắn vào nắm tay phải: đi qua tâm nắm tay, theo hướng dáng muốn (rodDir) vì bàn tay có thể nắm chéo cán
  const rodDir = new THREE.Vector3();
  let aim = false;
  // Lưỡi rìu: edgeNow (theo nhân vật, chưa tính spin) xoay êm quanh cán tới hướng cần, rồi đổi ra góc của blade
  const edgeNow = new THREE.Vector3(0, 0, 1);
  const edgeTo = new THREE.Vector3();
  const axis = new THREE.Vector3();
  function turnBlade(dt, side) {
    axis.set(0, 1, 0).applyQuaternion(rod.quaternion);
    if (side) edgeTo.crossVectors(Y, axis).multiplyScalar(side === 'trai' ? 1 : -1);
    else edgeTo.crossVectors(v1.set(1, 0, 0), axis);
    if (edgeTo.lengthSq() < 0.01) return;
    edgeTo.normalize();
    edgeNow.addScaledVector(axis, -edgeNow.dot(axis));
    if (edgeNow.lengthSq() < 1e-4) edgeNow.copy(edgeTo);
    edgeNow.normalize();
    const angle = Math.atan2(v1.crossVectors(edgeNow, edgeTo).dot(axis), edgeNow.dot(edgeTo));
    edgeNow.applyAxisAngle(axis, angle * (1 - Math.exp(-dt * 28)));
    v1.copy(edgeNow).applyQuaternion(q.copy(rod.quaternion).invert());
    blade.rotation.y = Math.atan2(v1.z, -v1.x);
  }
  // Xoay cả người và rìu quanh trục đứng, nhấc lên khi nhảy. Làm sau khi tay đã nắm cán nên tay không lệch
  function whirl(angle, up) {
    if (Math.abs(angle) < 1e-4 && up < 1e-4) return;
    const spinQ = new THREE.Quaternion().setFromAxisAngle(Y, angle);
    here(hips, goal).applyQuaternion(spinQ);
    goal.y += up;
    turn(hips, spinQ);
    hips.position.copy(hips.parent.worldToLocal(root.localToWorld(goal)));
    hips.updateMatrixWorld(true);
    rod.position.applyQuaternion(spinQ);
    rod.position.y += up;
    rod.quaternion.premultiply(spinQ);
  }
  let faceYaw = null; // hướng nhân vật khung trước: quay sang quái khác giữa chuỗi thì người xoay tiếp từ chỗ cũ, không giật
  function placeRod() {
    root.getWorldQuaternion(q1).invert();
    frameNow.copy(q1).multiply(right.hand.getWorldQuaternion(q2)).multiply(right.frame);
    rod.position.copy(here(right.hand, v2)).add(v3.copy(right.hold).applyQuaternion(frameNow));
    if (aim) frameNow.premultiply(q2.setFromUnitVectors(v4.set(0, 1, 0).applyQuaternion(frameNow), rodDir));
    rod.quaternion.copy(frameNow);
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    const beat = s.dead ? null : set.beats[s.move];
    const release = s.release > 0 ? s.release : 0.25; // trang xem nhân vật không báo lúc đòn trúng
    if (s.dead) mix(rest, set.calm, set.calm, 0);
    else if (s.backpedal) {
      // Lùi chiến thuật: giữ vững thế thủ chiến binh 2 tay (guard) hướng mũi vũ khí về phía kẻ địch trước mặt!
      mix(rest, set.guard, set.guard, 0);
    } else {
      // Chạy tiến: chuyển mượt sang thế xách vũ khí cơ động; đứng yên giữ chất thủ chiến binh (chỉ pha 35% calm)
      const releaseTwoHand = Math.max(s.calm * 0.35, smooth(clamp01(s.run * 2.2)));
      mix(rest, set.guard, set.calm, releaseTwoHand);
      mix(rest, rest, set.run, s.run);
    }
    let busy = 0;
    let twist = 0;
    let jump = 0;
    let edge = null;
    root.getWorldDirection(v1);
    const yawNow = Math.atan2(v1.x, v1.z);
    let bulge = 0; // nắm tay đi vòng ra trước (m) lúc đổi thế
    const arc = set.arc || 0;
    // Chỉ khi đường thẳng đi ngang tầm vai (một đầu quá đầu, một đầu dưới ngực)
    const swing = (a, b, t) =>
      Math.max(a[RX + 1], b[RX + 1]) > 1.6 && Math.min(a[RX + 1], b[RX + 1]) < 1.2 ? arc * Math.abs(b[RX + 1] - a[RX + 1]) * Math.sin(Math.PI * t) : 0;
    if (beat) {
      if (s.move !== last || s.t < lastT) {
        for (let i = 0; i < cur.length; i++) from[i] = cur[i];
        from[RX + 2] += bulgeNow; // nắm tay đang đi vòng ra trước: nối tiếp từ đó, không giật về
        if (faceYaw !== null && beat.arc) {
          const d = from[SPIN] - (yawNow - faceYaw) - beat.pull[SPIN];
          from[SPIN] = beat.pull[SPIN] + Math.atan2(Math.sin(d), Math.cos(d));
        }
      }
      const k = Math.max(0, s.t / release);
      const sweep = Math.min(SWEEP[id]?.[s.move] || 0, s.until * 0.42);
      edge = beat.edge || null;
      if (beat.jump && k < 1) {
        const [j0, j1] = beat.leap || [0.1, 1];
        jump = beat.jump * Math.sin(Math.PI * clamp01((k - j0) / (j1 - j0)));
      }
      if (sweep) {
        // Rìu: lấy đà, quét vòng, giữ thế tới nhịp sau; chạy đi thì về thế chạy ngay
        const t = s.t - release;
        if (t < 0) mix(cur, from, beat.pull, smooth(k));
        else if (t < sweep) {
          const u = (t / sweep) ** SWEEP_EASE;
          along(cur, beat.keys, u);
          // Lưỡi rìu phải tới đúng góc trúng đòn lúc này: cả người xoay bù phần còn lại
          cur[SPIN] = ((beat.arc[0] + (beat.arc[1] - beat.arc[0]) * u) * Math.PI) / 180 - bearing(cur);
        }
        else if (s.run > 0.3 || s.t > s.until) mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
        else mix(cur, cur, beat.settle, 1 - Math.exp(-dt * 12));
      } else if (beat.keys && k < 1) {
        const [k0, p0] = beat.keys[0];
        if (k < k0) mix(cur, from, p0, smooth(k / k0));
        else along(cur, beat.keys, k);
      } else if (k < 1) {
        const g = clamp01(k / beat.gather);
        const hit = k < beat.gather ? 0 : ((k - beat.gather) / (1 - beat.gather)) ** 1.6;
        mix(cur, from, beat.pull, smooth(g));
        if (hit > 0) mix(cur, beat.pull, beat.push, hit);
        bulge = hit > 0 ? swing(beat.pull, beat.push, hit) : swing(from, beat.pull, smooth(g));
      } else if (s.t < release + (beat.hold || HOLD)) mix(cur, beat.push, beat.settle || beat.push, smooth((s.t - release) / HOLD));
      else if (beat.to && s.t >= s.until) mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
      else {
        const back = smooth(clamp01((s.t - release - (beat.hold || HOLD)) / (beat.recover || Math.max(0.15, s.until - release))));
        // to: rút về thẳng thế lấy đà của nhịp kế (giáo), không qua thế thủ
        mix(cur, beat.settle || beat.push, beat.to ? set.beats[beat.to].pull : rest, back);
        bulge = swing(beat.push, rest, back);
      }
      const end = Math.max(release + (beat.hold || HOLD), s.until);
      busy = s.t < end ? 1 - s.run : 0;
      twist = s.t < end ? 1 : 0;
    } else mix(cur, cur, rest, 1 - Math.exp(-dt * 10));
    last = s.move;
    lastT = s.t;
    faceYaw = yawNow;
    busyW += (busy - busyW) * (1 - Math.exp(-dt * 14));
    twistW += (twist - twistW) * (1 - Math.exp(-dt * 30));

    const w = s.dead ? 0 : 1;
    right.close();
    const twoHand = !s.dead && cur[SPAN] > 0.18;
    if (twoHand) left.close();
    holding += ((twoHand ? 1 : 0) - holding) * (1 - Math.exp(-dt * (beat ? 38 : 22)));

    if (w && set.stance) plant(busyW);
    if (w) {
      // Lưng xoay, cúi theo đòn
      for (const o of spine) {
        turn(o, q.setFromAxisAngle(Y, (cur[YAW] * twistW) / spine.length));
        turn(o, q.setFromAxisAngle(v1.set(1, 0, 0), cur[BEND] / spine.length));
        if (cur[ROLL]) turn(o, q.setFromAxisAngle(v1.set(0, 0, 1), cur[ROLL] / spine.length));
      }
      // Đầu cúi / ngửa theo thế (ngửa nhìn trời lúc gọi thiên thạch), vai nhún lên khi giơ tay cao
      if (cur[HEAD]) for (const o of neck) turn(o, q.setFromAxisAngle(v1.set(1, 0, 0), cur[HEAD] / neck.length));
      if (cur[SHRUG] && clavs[0] && clavs[1]) {
        turn(clavs[0], q.setFromAxisAngle(v1.set(0, 0, 1), -cur[SHRUG]));
        turn(clavs[1], q.setFromAxisAngle(v1.set(0, 0, 1), cur[SHRUG]));
      }
      dir.set(cur[DX], cur[DX + 1], cur[DX + 2]).normalize();
      bulgeNow = bulge;
      at.set(cur[RX], cur[RX + 1], cur[RX + 2] + bulge);
      // body: nắm tay theo vai (hông hạ, lao tới, lưng vặn, cúi thì tay đi theo), chỉ lúc đánh và thủ thế
      if (set.body && twistW > 0.01) {
        here(right.arm[0], shoulderNow);
        off.copy(at).sub(shoulder0).applyAxisAngle(Y, cur[YAW] * twistW).add(shoulderNow);
        at.lerp(off, twistW);
      }
      // Ngoài lúc đánh: nắm tay đưa theo tay hoạt ảnh (vung khi chạy, nhấp nhô khi thở), cán nghiêng theo cẳng tay
      const sw = 1 - twistW;
      here(right.arm[2], animRel).sub(here(right.arm[0], v4));
      if (!swayInit) {
        here(right.arm[2], animFa).sub(here(right.arm[1], v4)).normalize();
        animAvg.copy(animRel);
        faAvg.copy(animFa);
        swayInit = true;
      }
      if (sw > 0.5) {
        const k = 1 - Math.exp(-dt * 2);
        animAvg.lerp(animRel, k);
        faAvg.lerp(animFa, k).normalize();
      }
      if (sw > 0.01) {
        // Giới hạn biên độ: lúc vừa đổi đứng ↔ chạy, trung bình chưa theo kịp thì không văng tay, không lật cán
        v4.copy(animRel).sub(animAvg).clampLength(0, 0.12);
        at.addScaledVector(v4, SWAY * sw);
        if (cur[SPAN] > 0.18) {
          // Cầm hai tay: cán quay theo góc lắc của cẳng tay (tối đa ~26°)
          swayQ.setFromUnitVectors(faAvg, animFa);
          const tilt = 2 * Math.acos(Math.min(1, Math.abs(swayQ.w)));
          dir.applyQuaternion(q2.identity().slerp(swayQ, TILT * sw * Math.min(1, 0.45 / Math.max(tilt, 1e-6)))).normalize();
        } else {
          // Cầm một tay: cán ngả theo hướng ngón cái của nắm tay thẳng cổ tay (vuông góc cẳng tay, chếch lên),
          // nên cẳng tay vung tới đâu cán lắc theo tới đó, cổ tay không phải bẻ
          v4.copy(Y).addScaledVector(animFa, -animFa.y);
          if (v4.lengthSq() > 0.01) dir.lerp(v4.normalize(), (set.nat ?? NAT) * sw).normalize();
        }
      }
      preventRodClip(at, dir);
      rodDir.copy(dir);
      aim = !!set.stance;
      if (set.body) protract(clavs[0], right, at, twistW);
      grip(right, at, dir, 1, v1.set(-0.6, -0.4, -0.7), 1, !!set.stance);
      // Cẳng tay sau IK (khung sau dùng để nghiêng cán theo): cán quay cùng cẳng tay nên cổ tay giữ nguyên góc
      here(right.arm[2], animFa).sub(here(right.arm[1], v4)).normalize();
      // Tay phải có lúc không vươn tới đích (đâm hết tầm), nên cán thật lệch khỏi at, dir: tay trái nắm theo cán thật
      unbend(right);
      placeRod();
      at.copy(rod.position);
      dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
      if (holding > 0.01) {
        // Tay trái nắm chỗ xa nhất trên cán mà vai với tới, tính đúng chiều dài thực xương cánh tay + cẳng tay để cổ tay không bị hụt 2–3cm!
        const leftReach = Math.min(REACH, here(left.arm[0], v1).distanceTo(here(left.arm[1], v2)) + v2.distanceTo(here(left.arm[2], v3)) - 0.042);
        here(left.arm[0], shoulder);
        let best = 0.12;
        let nearest = Infinity;
        for (let t = cur[SPAN]; t >= 0.1; t -= 0.02) {
          const d = v2.copy(at).addScaledVector(dir, t * side).distanceTo(shoulder);
          if (d <= leftReach) {
            best = t;
            break;
          }
          if (d < nearest) {
            nearest = d;
            best = t;
          }
        }
        slide = slide < 0 || holding < 0.18 ? best : slide + (best - slide) * (1 - Math.exp(-dt * 14));
        if (v2.copy(at).addScaledVector(dir, slide * side).distanceTo(shoulder) > leftReach + 0.008) slide = best;
        // Mọi vũ khí cầm 2 tay (Giáo, Rìu, Gậy nhịp 3): nếu tay trái hụt tầm với thì vươn xương đòn + kéo nhẹ cán về gần vai trái để 0cm hở cán
        protract(clavs[1], left, v2.copy(at).addScaledVector(dir, slide * side), holding);
        here(left.arm[0], shoulder);
        const far = v2.copy(at).addScaledVector(dir, slide * side).distanceTo(shoulder) - leftReach;
        if (far > 0.002) {
          v3.copy(shoulder).sub(v2).normalize();
          at.addScaledVector(v3, far + 0.006);
          grip(right, at, rodDir, 1, v1.set(-0.6, -0.4, -0.7), 1, true);
          unbend(right);
          placeRod();
          at.copy(rod.position);
          dir.set(0, 1, 0).applyQuaternion(rod.quaternion);
        }
        at.addScaledVector(dir, slide * side);
        const leftHint = cfg.underLeft ? v1.set(0.38, -0.82, -0.42) : v1.set(0.6, -0.4, -0.7);
        grip(left, at, dir, cfg.thumb ?? -1, leftHint, holding, true);
        unbend(left, at, leftHint, holding);
      } else if (set.chest && twistW > 0.01) {
        // Tay trái tụ khí trước ngực: tính từ vai trái nên theo người khi vặn, lao tới
        here(left.arm[0], shoulder);
        goal.set(cur[LX], cur[LX + 1], cur[LX + 2]).add(shoulder).sub(v2.set(0.18, 1.37, 0));
        reach(left.arm, goal, pole.set(0.7, -0.5, -0.5).normalize(), twistW);
        // Bàn tay nối thẳng cẳng tay (hơi ngửa lên ~20°), không gục ở cổ tay; ngón cái chếch lên
        here(left.arm[2], fa).sub(here(left.arm[1], elbow)).normalize();
        v3.copy(fa).addScaledVector(Y, 0.35).normalize();
        v4.set(-0.3, 1, 0).addScaledVector(v3, -v3.y + 0.3 * v3.x).normalize();
        face(v4, v3, wantQ);
        pose(left, wantQ, twistW);
        left.claw(cur[CLAW], twistW);
      }
      if (set === AXE) turnBlade(dt, edge);
      if (set === AXE || set === SPEAR) whirl(cur[SPIN], jump);
    } else {
      aim = false;
      placeRod();
    }

    if (bladed) {
      const k = beat ? s.t / release : 0;
      const from0 = id === 'ds_gi' ? 0.1 : 0.3;
      drawTrail(dt, !!beat && (beat.arc ? s.t > release - 0.03 && s.t < release + 0.3 : k > from0 && k < 1.12), s.glow);
    }

    // Chạm sàn khi gục thì không lún xuống
    if (s.dead) {
      rod.updateMatrixWorld(true);
      tip.set(0, tipAt, 0).applyQuaternion(rod.quaternion).add(rod.position);
      if (rod.position.y < 0.05 || tip.y < 0.05) rod.position.y += 0.05 - Math.min(rod.position.y, tip.y);
    }
  }

  return {
    show(on) {
      rod.visible = on;
      marks.length = 0;
      trail.visible = false;
      last = null;
    },
    update,
    // Mũi cán (đạn của Gậy thần bay ra từ đây)
    muzzle: (out) => {
      rod.updateMatrixWorld(true);
      return rod.localToWorld(out.set(0, tipAt, 0));
    },
    // Đoạn lưỡi/đầu vũ khí trong không gian thế giới cho dải Vệt kiếm khí 3D Ngũ Hành (Chặng 3)
    bladeSegment: (outBase, outTip) => {
      rod.updateMatrixWorld(true);
      const innerK = id === 'ds_gi' ? 0.58 : id === 'ps_gt' ? 0.68 : 0.44;
      rod.localToWorld(outBase.set(0, tipAt * innerK, 0));
      rod.localToWorld(outTip.set(0, tipAt * 1.04, 0));
      return true;
    },
    // Thương: góc chếch của cán lúc đâm hết, để VFX ds_gi_attack bay đúng hướng. Đòn chém, đòn bổ thì không (VFX đặt ở chân)
    thrust: set.tilt
      ? (move) => {
          const b = set.beats[move];
          return b && !b.arc && !b.slam ? Math.atan2(b.push[DX + 1], b.push[DX + 2]) : null;
        }
      : undefined,
  };
}

export default ['ds_gi', 'ps_gt', 'ds_rx'].map((id) => ({ id, load: () => load(id), make: (a) => make(id, a) }));

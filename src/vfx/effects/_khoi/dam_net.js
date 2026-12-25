import * as THREE from 'three';
import { chat, HE, mauDam } from './net_muc.js';

// Bộ khối "đậm nét" (HUY 2026-12-25: hiệu ứng cũ nhạt nhòa, không có điểm nhấn).
// Bốn luật:
// 1. Màu đặc như nét cọ tranh bìa: sống lưỡi trắng nóng, thân màu hành bão hòa, sợi mực tối; hào quang chỉ hắt mỏng ra ngoài mép.
// 2. Biến mất bằng cách RÁCH VỤN, không mờ dần.
// 3. Cú chạm là điểm nhấn: một dấu nổ to, sắc cạnh, bật ra trong 3 khung hình rồi vỡ.
// 4. Mỗi khối là một lần vẽ, hình tính theo đồng hồ nên máy chậm vẫn liền nét.

export function dung(ctx, geo, mat, thu) {
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = thu;
  ctx.scene.add(m);
  return {
    mesh: m,
    u: mat.uniforms,
    dispose() {
      m.parent?.remove(m);
      geo.dispose();
      mat.dispose();
    },
  };
}
const O_VUONG = () => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const cot = (geo, ten, so, n = 4) => {
  const a = new THREE.InstancedBufferAttribute(new Float32Array(so * n), n);
  a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute(ten, a);
  return a;
};

// ---------------------------------------------------------------- 1. Nhát chém: trăng khuyết đặc màu, viền mực, sống lưỡi trắng nóng
const CHEM_VERT = /* glsl */ `
  attribute vec2 aQ;
  attribute vec4 aTam, aX, aY, aGoc, aThem; // tâm+lúc | trục trước+R | trục trái+rộng | góc đầu, góc quét, giây quét, giây tan | riêng(+10: ngả mặt), nở, hào quang, dày
  varying vec2 vQ;
  varying vec4 vP;
  varying vec2 vW;
  void main() {
    float t = uT - aTam.w, song = aGoc.z + aGoc.w;
    if (t < 0.0 || t >= song) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float g = aGoc.x + aGoc.y * aQ.x;
    float tn = clamp((t - aGoc.z) / aGoc.w, 0.0, 1.0), chay = clamp(t / aGoc.z, 0.0, 1.0);
    float dau = 1.0 - pow(1.0 - chay, 1.6);
    // Bụng nét nằm lệch về phía đầu, hai mũi nhọn hoắt; lúc đang vung thì mũi cũng nhọn
    float hinh = pow(max(0.0, sin(3.14159 * pow(aQ.x, 1.55))), 0.85);
    hinh *= mix(sqrt(smoothstep(0.0, 0.16, dau - aQ.x)), 1.0, smoothstep(0.85, 1.0, chay));
    float mong = 1.0 - 0.5 * tn * tn;
    float r = aX.w * (1.0 + aThem.y * (1.0 - (1.0 - tn) * (1.0 - tn))) - aY.w * hinh * mong * (aQ.y - 0.1);
    vec3 n = cross(aX.xyz, aY.xyz), x = aX.xyz, y = aY.xyz;
    if (aThem.x > 5.0) {
      n = normalize(n + normalize(cameraPosition - aTam.xyz) * 0.7);
      x = normalize(x - n * dot(x, n));
      y = cross(n, x);
    }
    vec3 p = aTam.xyz + (x * cos(g) + y * sin(g)) * r + n * aThem.w * hinh * aQ.y;
    vQ = aQ;
    vW = vec2(hinh, dau);
    vP = vec4(tn, chay, fract(aThem.x), aThem.z);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const CHEM_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying vec4 vP;
  varying vec2 vW;
  void main() {
    float u = vQ.x, v = vQ.y, d = vP.x, s = vP.z, dau = vW.y;
    if (u > dau + 0.002 || vW.x < 0.015) discard;
    float con = 1.0 - d;
    // Hào quang hắt ra ngoài sống lưỡi (v < 0): cộng sáng, không che nền
    if (v < 0.0) {
      float q = 1.0 + v / 0.5;
      float a = q * q * q * vP.w * con * con * smoothstep(0.0, 0.35, vW.x);
      gl_FragColor = vec4(uC2 * a, 0.0) * uMo;
      return;
    }
    // Sợi lông bút rất dài chạy dọc nét: hai cỡ, cỡ to chia mảng, cỡ nhỏ làm xước
    float to = nh(vec2(u * 0.34 + s, v * 0.95 + s * 3.1)).a;
    float nho = nh(vec2(u * 0.5 + s * 2.0, v * 2.6 + s)).a;
    float soi = to * 0.6 + nho * 0.42;
    float may = nh(vec2(u * 1.3 - d * 0.35 + s, v * 0.8 + s)).r;
    float he = 0.0;
    if (uHe > 0.5 && uHe < 1.5) { he = pow(1.0 - abs(sin(v * 7.0 + sin(u * 11.0 + s * 6.0) * 1.3 + may * 2.5)), 4.0) * 0.32; }
    else if (uHe > 1.5 && uHe < 2.5) { he = (1.0 - smoothstep(0.02, 0.16, nh(vec2(u * 1.5 + s, v * 0.5 - d * 0.2)).g)) * 0.34 * smoothstep(0.12, 0.4, v); }
    else if (uHe > 2.5 && uHe < 3.5) { float lua = nh(vec2(u * 1.2 - d * 0.5 + s, v * 0.55 - d * 0.4)).b; soi = mix(soi, lua * 1.15, 0.45); he = (lua - 0.4) * 0.4; }
    else if (uHe > 3.5) { float vo = smoothstep(0.03, 0.2, nh(vec2(u * 1.6 + s, v * 0.5)).g); soi = mix(soi, vo * 0.85, 0.35); he = (vo - 0.7) * 0.3; }
    else he = pow(nho, 3.0) * 0.3;
    // Mép trong tơi thành từng sợi mực, rách dần từ đuôi lên và từ trong ra
    float cat = v * v * 0.86 - 0.2 + (1.0 - vW.x) * 0.08 + d * (1.34 - u * 0.45 + v * 0.35);
    float a = smoothstep(cat, cat + 0.09, soi + (1.0 - v) * 0.16);
    a *= smoothstep(0.0, 0.03, v);
    // Sắc độ: sát sống lưỡi nóng nhất, tụt nhanh về màu sâu rồi mực; sợi bút làm lệch sắc cho ra chất tranh
    float k = 0.9 - pow(v, 0.7) * 0.94 + (soi - 0.5) * 0.62 + he - d * 0.26;
    vec3 c = dai(clamp(k, 0.0, 0.92));
    c *= 0.86 + 0.28 * nho;
    // Sống lưỡi trắng nóng, một sợi sáng phụ chạy song song
    float song = smoothstep(0.012, 0.03, v) * (1.0 - smoothstep(0.06, 0.06 + 0.075 * con, v));
    float phu = exp(-pow((v - 0.3 - 0.05 * sin(u * 5.0 + s * 9.0)) / 0.018, 2.0)) * smoothstep(0.4, 0.7, to) * con;
    float mui = smoothstep(0.14, 0.0, dau - u) * (1.0 - smoothstep(0.85, 1.0, vP.y));
    vec3 nong = mix(uC3, vec3(1.0), 0.55);
    c = mix(c, nong * 1.12, clamp(song * (1.0 - d * 0.6) + phu * 0.75 + mui * 0.7, 0.0, 1.0));
    float al = a;
    vec3 rgb = c * a + uC2 * (1.0 - v) * con * 0.12 * a;
    if (al < 0.01) discard;
    gl_FragColor = vec4(rgb, al) * uMo;
  }
`;
export function taoChem(ctx, so, { doan = 48, thu = 7 } = {}) {
  const geo = new THREE.InstancedBufferGeometry();
  const HANG = [-0.5, 0, 0.0001, 0.12, 0.45, 1]; // hàng đầu nằm ngoài sống lưỡi để vẽ hào quang
  const NG = HANG.length;
  const q = [];
  const idx = [];
  for (let i = 0; i <= doan; i++) for (let j = 0; j < NG; j++) q.push(i / doan, HANG[j]);
  for (let i = 0; i < doan; i++) {
    for (let j = 0; j < NG - 1; j++) {
      const a = i * NG + j;
      idx.push(a, a + 1, a + NG, a + 1, a + NG + 1, a + NG);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((q.length / 2) * 3), 3));
  geo.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(q), 2));
  geo.setIndex(idx);
  const A = ['aTam', 'aX', 'aY', 'aGoc', 'aThem'].map((t) => cot(geo, t, so));
  for (let i = 0; i < so; i++) A[0].array[i * 4 + 3] = 1e6;
  geo.instanceCount = so;
  const k = dung(ctx, geo, chat(ctx, CHEM_VERT, CHEM_FRAG), thu);
  let i = 0;
  let het = 0;
  return {
    ...k,
    // tam; x: hướng góc 0; y: hướng góc +90; R: tầm sống lưỡi; w: bề rộng bụng nét; tu, quet: độ; may: ngả mặt nét về người xem; luc, giay, tan: giây; no: nở
    chem({ tam, x, y, R, w, tu, quet, luc, giay = 0.08, tan = 0.24, no = 0.05, day = 0, may = true, sang = 0.55 }) {
      const o = i * 4;
      A[0].array.set([tam.x, tam.y, tam.z, luc], o);
      A[1].array.set([x.x, x.y, x.z, R], o);
      A[2].array.set([y.x, y.y, y.z, w], o);
      A[3].array.set([(tu * Math.PI) / 180, (quet * Math.PI) / 180, giay, tan], o);
      A[4].array.set([Math.random() * 0.99 + (may ? 10 : 0), no, sang, day], o);
      A.forEach((a) => (a.needsUpdate = true));
      het = Math.max(het, luc + giay + tan);
      i = (i + 1) % so;
    },
    nhip: (now) => (k.u.uT.value = now),
    xong: (now) => now >= het,
  };
}

// ---------------------------------------------------------------- 2. Dấu nổ: hình sao gai sắc cạnh, luôn quay mặt về người xem. Một lần vẽ cho mọi dấu, mọi hành
export const NO = { chem: 0, xuyen: 1, nang: 2, phep: 3 };
const NO_VERT = /* glsl */ `
  attribute vec4 aTam, aHuong, aThem; // tâm+lúc | hướng+cỡ | kiểu, riêng, đời, hành
  uniform vec3 uMau[20];
  varying vec2 vQ;
  varying vec4 vP;
  varying vec3 vA, vB, vC, vD;
  varying float vHe;
  void main() {
    float t = (uT - aTam.w) / aThem.z;
    if (t < 0.0 || t >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec4 g = viewMatrix * vec4(aTam.xyz, 1.0);
    vec2 d = (viewMatrix * vec4(aHuong.xyz, 0.0)).xy;
    float l = length(d);
    d = l > 0.05 ? d / l : vec2(1.0, 0.0);
    float no = 1.0 - pow(1.0 - clamp(t / 0.22, 0.0, 1.0), 3.0);
    float co = aHuong.w * (0.35 + 0.65 * no + 0.16 * t);
    vQ = position.xy * 1.25;
    g.xy += (d * vQ.x + vec2(-d.y, d.x) * vQ.y) * co;
    g.xyz *= 1.0 - 1.1 / max(2.0, -g.z);
    int h = int(aThem.w + 0.5) * 4;
    vA = uMau[h]; vB = uMau[h + 1]; vC = uMau[h + 2]; vD = uMau[h + 3];
    vHe = aThem.w;
    vP = vec4(t, aThem.x, aThem.y, no);
    gl_Position = projectionMatrix * g;
  }
`;
const NO_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying vec4 vP;
  varying vec3 vA, vB, vC, vD;
  varying float vHe;
  float bam(float x) { return fract(sin(x * 91.7 + vP.z * 47.3) * 4373.5); }
  vec3 mau(float k) {
    k = clamp(k, 0.0, 1.0);
    vec3 c = mix(vA, vB, smoothstep(0.0, 0.34, k));
    c = mix(c, vC, smoothstep(0.3, 0.64, k));
    return mix(c, mix(vD, vec3(1.0), 0.35) * 1.1, smoothstep(0.66, 1.0, k));
  }
  void main() {
    float t = vP.x, kieu = vP.y, s = vP.z;
    vec2 p = vQ;
    float r = length(p);
    if (r > 1.24) discard;
    float a = atan(p.y, p.x);
    float con = 1.0 - t, ra = 1.0 - pow(con, 3.2);
    float truoc = kieu > 0.5 && kieu < 1.5 ? 0.5 + 0.5 * cos(a) : 1.0; // xuyên: dồn về phía trước
    vec4 n = nh(p * 0.24 + s * 5.0 - vec2(t * 0.1, 0.0));
    vec4 n2 = nh(p * 0.5 + s * 3.0 + (n.rg - 0.5) * 0.16);

    // 1. Vệt mực toé phía sau cho nổi khối trên mọi nền
    float gm = nh(vec2(a * 0.95 + s, 0.3 + s)).a;
    float bm = (0.36 + 0.5 * gm * mix(0.45, 1.0, truoc)) * (0.45 + 0.55 * ra) * (kieu > 1.5 && kieu < 2.5 ? 1.15 : 1.0);
    float muc = smoothstep(bm, bm * 0.72, r + (n.r - 0.5) * 0.24) * smoothstep(1.0, 0.45, t) * 0.78;

    // 2. Khối năng lượng cháy rách từ trong ra
    float lon = (kieu > 1.5 ? 0.62 : 0.5) * (0.5 + 0.5 * ra) * mix(0.7, 1.12, truoc);
    // Chất của từng hành: Hỏa ngọn lửa, Thổ mảng đá vát bắn toả, Thủy tia nước toé, còn lại nét cọ. Không dùng ô tổ ong (nhìn như mai rùa)
    float manh = floor((a + 3.14159) * 0.159155 * 13.0 + (n.g - 0.5) * 0.5);
    float toe = smoothstep(0.28, 0.72, nh(vec2(a * 0.477465 + s, r * 0.22 - t * 0.15 + s)).r * 0.55 + nh(vec2(a * 0.95493 + s * 2.0, r * 0.3 - t * 0.2)).a * 0.45);
    float vatLieu = uT * 0.0 + (vHe > 2.5 && vHe < 3.5 ? n2.b * 0.9 + n.r * 0.3
      : vHe > 3.5 ? mix(n.r, bam(mod(manh, 13.0)) * 0.75 + n2.a * 0.3, smoothstep(0.08, 0.3, r))
      : vHe > 1.5 && vHe < 2.5 ? mix(n.r, toe * 0.95 + n2.a * 0.2, smoothstep(0.06, 0.26, r)) : n2.a);
    float kh = 1.0 - r / lon + (vatLieu - 0.5) * 0.85;
    float rach = t * 1.25 - 0.1 - r * 0.25 * (1.0 - t);
    float ak = smoothstep(0.0, 0.07, kh) * smoothstep(rach, rach + 0.12, vatLieu * 0.75 + 0.3 - 0.35 * (1.0 - r / lon) * t);
    float kk = 0.3 + kh * 0.85 - t * 0.75;

    // 3. Chùm tia sắc bắn toả: mỗi tia dài ngắn, dày mỏng khác nhau, gốc rời tâm dần
    float N = vHe > 3.5 ? 15.0 : vHe > 1.5 && vHe < 2.5 ? 21.0 : 27.0;
    float at = a + (vHe > 0.5 && vHe < 1.5 ? r * 1.1 : 0.0) + (vHe > 2.5 && vHe < 3.5 ? (n.r - 0.5) * 0.5 * r : 0.0);
    float kt = (at + 3.14159) * 0.159155 * N, it = floor(kt), ft = abs(fract(kt) - 0.5) * 2.0;
    float bi = bam(mod(it, N)), bj = bam(mod(it, N) + 31.0);
    float dai1 = (0.42 + 0.78 * bi * bi) * mix(0.35, 1.05, truoc);
    float mut = dai1 * (0.3 + 0.7 * ra) * 1.05, goc = mut * smoothstep(0.12, 0.95, t);
    float dt = clamp((r - goc) / max(mut - goc, 0.01), 0.0, 1.0);
    float be = (0.3 + 0.62 * bj) * pow(1.0 - dt, 0.8) * smoothstep(0.0, 0.18, dt + (1.0 - smoothstep(0.1, 0.3, t))) * (1.0 - t * 0.6);
    float at2 = smoothstep(be, be - 0.22, ft) * step(goc, r) * step(r, mut) * step(0.22, bj + bi * 0.4);
    float kt2 = 1.05 - dt * 0.75 - t * 0.35 - ft * 0.3;

    // 4. Chớp lõi: vết rạch dài (chém), mũi xuyên, hoặc sao bốn cánh, bóp mảnh dần
    float gon = pow(max(0.0, 1.0 - t * 1.45), 1.4);
    float dx = abs(p.x), dy = abs(p.y);
    float dd = kieu < 0.5 ? 1.2 : kieu < 1.5 ? (p.x > 0.0 ? 1.2 : 0.5) : 0.8;
    float ngang = smoothstep(0.075 * gon + 0.004, 0.0, dy / max(0.02, pow(max(0.0, 1.0 - dx / dd), 1.3)) * 0.9);
    float doc = smoothstep(0.055 * gon + 0.003, 0.0, dx / max(0.02, pow(max(0.0, 1.0 - dy / (kieu < 0.5 ? 0.42 : kieu < 1.5 ? 0.4 : 0.8)), 1.3)));
    float loi = max(max(ngang, doc), smoothstep(0.27 * gon, 0.1 * gon, r)) * smoothstep(0.0, 0.12, gon);

    vec3 rgb = vA * 0.6 * muc;
    float A = muc;
    float al = ak; vec3 c = mau(kk);
    rgb = mix(rgb, c, al); A = max(A, al);
    rgb = mix(rgb, mau(kt2), at2); A = max(A, at2);
    rgb = mix(rgb, mix(vD, vec3(1.0), 0.7) * 1.15, loi); A = max(A, loi);
    // quầng màu mỏng quanh tâm
    rgb += vC * exp(-r * 3.4) * con * con * 0.5;
    if (A < 0.01 && r > 0.9) discard;
    gl_FragColor = vec4(rgb, A) * uMo;
  }
`;
// mau: bốn màu riêng (đàn Nhật Di); bỏ trống thì mỗi dấu theo màu hành của nó
export function taoNo(ctx, so = 6, { thu = 26, mau = null } = {}) {
  const bang = Object.keys(HE).flatMap((h) => mau || mauDam(h));
  const geo = O_VUONG();
  const A = ['aTam', 'aHuong', 'aThem'].map((t) => cot(geo, t, so));
  for (let i = 0; i < so; i++) A[0].array[i * 4 + 3] = 1e6;
  for (let i = 0; i < so; i++) A[2].array[i * 4 + 2] = 1;
  geo.instanceCount = so;
  const k = dung(ctx, geo, chat(ctx, NO_VERT, NO_FRAG, { uMau: bang }), thu);
  let i = 0;
  return {
    ...k,
    // co: bán kính (m); doi: giây; huong: hướng đòn; kieu: NO.*
    no(luc, tam, { co = 0.9, doi = 0.24, huong = null, kieu = NO.chem, he = ctx.element, rieng = Math.random() } = {}) {
      const o = i * 4;
      A[0].array.set([tam.x, tam.y, tam.z, luc], o);
      A[1].array.set([huong ? huong.x : 1, huong ? huong.y : 0, huong ? huong.z : 0, co], o);
      A[2].array.set([kieu, rieng, doi, HE[he] ?? 0], o);
      A.forEach((a) => (a.needsUpdate = true));
      i = (i + 1) % so;
    },
    nhip: (now) => (k.u.uT.value = now),
  };
}

// ---------------------------------------------------------------- 3. Đạn: đầu tên đặc màu kéo đuôi rách, luôn quay mặt rộng về người xem
export const TEN = { mui: 0, kim: 1, cau: 2, luoi: 3 };
const TEN_VERT = /* glsl */ `
  uniform vec3 uDau, uHg;
  uniform float uDai, uRong;
  varying vec2 vQ;
  void main() {
    vQ = vec2(position.x * 0.5 + 0.5, position.y);
    vec3 b = normalize(cross(uHg, cameraPosition - uDau) + vec3(1e-5));
    vec3 p = uDau + uHg * (vQ.x - 0.86) * uDai + b * vQ.y * uRong;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const TEN_FRAG = /* glsl */ `
  varying vec2 vQ;
  uniform float uKieu, uTan, uDai, uRong;
  void main() {
    float x = vQ.x, y = abs(vQ.y); // x: 0 đuôi..1 mũi
    float chay = uT * 2.6;
    vec4 n = nh(vec2(x * 0.55 - chay + uHat, vQ.y * 0.33 + uHat));
    float soi = nh(vec2(x * 0.3 - chay * 0.8, vQ.y * 0.8 + uHat)).a;
    float f; // nửa bề rộng của hình tại x
    float duoi = clamp(x / 0.8, 0.0, 1.0);
    if (uKieu < 0.5) {
      float dau = x > 0.72 ? smoothstep(1.0, 0.72, x) : 0.0;           // đầu mũi tên
      float canh = x > 0.6 && x <= 0.72 ? smoothstep(0.6, 0.72, x) * 0.42 + 0.2 : 0.0; // ngạnh vuốt ngược
      f = max(max(pow(dau, 0.9), canh), 0.5 * pow(duoi, 0.8) * smoothstep(1.0, 0.75, x) * (0.6 + 0.75 * soi));
    } else if (uKieu < 1.5) {
      f = (x > 0.8 ? pow(smoothstep(1.0, 0.8, x), 0.8) : 0.25 + 0.75 * pow(duoi, 1.6)) * (0.75 + 0.35 * soi * (1.0 - x));
    } else if (uKieu < 2.5) {
      float cx = (x - 0.86) * uDai / uRong;
      f = max(sqrt(max(0.0, 0.92 - cx * cx * 0.92)), 0.72 * pow(duoi, 1.3) * step(x, 0.86) * (0.55 + 0.75 * n.r));
    } else {
      // lưỡi gió: trăng khuyết ôm về phía trước, hai cánh vuốt ra sau
      float cong = 0.97 - 0.42 * y * y;
      float day = 0.24 * (1.0 - y * y) + 0.02;
      float trongLuoi = step(cong - day - 0.35 * soi * (1.0 - y), x) * step(x, cong);
      f = trongLuoi > 0.5 ? 1.0 : 0.0;
      if (f < 0.5) discard;
      float k = (cong - x) / (day + 0.18);
      vec3 c = mix(mix(uC3, vec3(1.0), 0.4) * 1.12, uC2, smoothstep(0.2, 0.28, k));
      c = mix(c, uC1, smoothstep(0.58, 0.66, k + (soi - 0.5) * 0.3));
      c = mix(c, uC0, smoothstep(0.92, 1.0, k + (soi - 0.5) * 0.3));
      c = mix(uC0, c, smoothstep(0.0, 0.05, k));
      if (n.a < uTan * 1.3 - 0.1 || y > 0.985) discard;
      gl_FragColor = vec4(c, 1.0) * uMo;
      return;
    }
    if (f < 0.012) discard;
    float q = y / f;
    float e = fwidth(q) + 0.02;
    float al = smoothstep(1.0 + e, 1.0 - e, q);
    // đuôi rách thành từng sợi
    float rach = (1.0 - x) * 0.72 - 0.2 + uTan * 1.4;
    al *= smoothstep(rach, rach + 0.07, max(n.a, soi * 0.9) + smoothstep(0.6, 0.8, x) * (1.0 - uTan) * 0.6);
    if (al < 0.01) discard;
    vec3 c = uC0;
    float k = 1.02 - q * 0.86 - (1.0 - x) * 0.34 + (soi - 0.5) * 0.5;
    c = dai(clamp(k, 0.0, 0.86));
    c = mix(c, mix(uC3, vec3(1.0), 0.5) * 1.12, smoothstep(0.3 + e, 0.3 - e, q + (1.0 - x) * 0.7));
    c = mix(uC0, c, smoothstep(1.0, 0.86, q));
    gl_FragColor = vec4(c * al, al) * uMo;
  }
`;
export function taoTen(ctx, { dai = 2.2, rong = 0.3, kieu = TEN.mui, thu = 9 } = {}) {
  const geo = new THREE.PlaneGeometry(2, 2);
  const k = dung(ctx, geo, chat(ctx, TEN_VERT, TEN_FRAG, { uDau: new THREE.Vector3(), uHg: new THREE.Vector3(0, 0, 1), uDai: dai, uRong: rong, uKieu: kieu, uTan: 0 }), thu);
  k.mesh.visible = false;
  return {
    ...k,
    // dau: mũi đạn; co: 0..1 độ dài đuôi đã kéo ra; tan: 0..1 rách dần
    nhip(now, dau, huong, { co = 1, tan = 0, to = 1 } = {}) {
      k.u.uT.value = now;
      k.u.uDau.value.copy(dau);
      k.u.uHg.value.copy(huong).normalize();
      k.u.uDai.value = Math.max(0.2, dai * co);
      k.u.uRong.value = rong * to;
      k.u.uTan.value = tan;
      k.mesh.visible = tan < 1;
    },
    an: () => (k.mesh.visible = false),
  };
}

// ---------------------------------------------------------------- 4. Vòng đất: vành chấn dày có răng, nằm sát mặt đất
const VD_VERT = /* glsl */ `
  attribute vec2 aQ;
  varying vec2 vQ;
  void main() { vQ = aQ; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
const VD_FRAG = /* glsl */ `
  varying vec2 vQ;
  uniform float uP, uTia;
  void main() {
    float r = length(vQ), a = atan(vQ.y, vQ.x) * 0.159155;
    float con = 1.0 - uP;
    float o = 0.18 + 0.8 * (1.0 - pow(1.0 - min(1.0, uP * 1.5), 2.8));
    float rang = nh(vec2(a * 4.0 + uHat, uHat)).a, min1 = nh(vec2(a * 9.0 + uHat, r * 0.35 - uP * 0.3)).a;
    o *= 0.95 + 0.07 * rang;
    // Sóng bụi khí: mép trước sắc, phía sau kéo thành sợi hướng tâm
    float k = (o - r) / (0.34 * con + 0.05);
    float al = smoothstep(0.0, 0.035, k) * smoothstep(k * 0.95 + uP * 0.75 - 0.12, k * 0.95 + uP * 0.75 + 0.1, min1 * 0.75 + rang * 0.35);
    al *= step(k, 1.2);
    float kk = 0.78 - k * 0.8 + (min1 - 0.5) * 0.6 - uP * 0.45;
    vec3 c = dai(clamp(kk, 0.0, 0.9));
    float mep = smoothstep(0.0, 0.03, k) * (1.0 - smoothstep(0.04, 0.09, k)) * con * smoothstep(0.35, 0.6, rang);
    c = mix(c, mix(uC3, vec3(1.0), 0.45), mep);
    // Khe nứt toả từ tâm: ruột sáng, bờ mực
    float N = 9.0, kn = a * N + (nh(vQ * 0.3 + uHat).r - 0.5) * 0.9, g = abs(fract(kn) * 2.0 - 1.0);
    float b1 = fract(sin((floor(kn) + uHat) * 12.9) * 437.0);
    float dn = min(0.92, o) * (0.5 + 0.5 * b1);
    float rn = 0.2 * pow(max(0.0, 1.0 - r / max(dn, 0.01)), 0.8) + 0.015;
    float tia = uTia * smoothstep(rn, rn * 0.7, 1.0 - g) * step(r, dn) * smoothstep(1.0, 0.6, uP);
    float ruot = smoothstep(rn * 0.62, rn * 0.35, 1.0 - g);
    vec3 ct = mix(uC0 * 0.6, mix(uC1, uC3, con * con), ruot);
    float A = max(al, tia);
    vec3 rgb = mix(c * al, ct, tia);
    if (A < 0.01) discard;
    gl_FragColor = vec4(rgb, A) * uMo;
  }
`;
export function taoVongDat(ctx, { tam, R = 2, tia = 1 }) {
  const NR = 6;
  const NG = 40;
  const P = [];
  const Q = [];
  const idx = [];
  const cao = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : tam.y);
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j <= NG; j++) {
      const g = (j / NG) * Math.PI * 2;
      const [a, b] = [(Math.cos(g) * i) / NR, (Math.sin(g) * i) / NR];
      const [x, z] = [tam.x + a * R, tam.z + b * R];
      P.push(x, cao(x, z) + 0.08, z);
      Q.push(a, b);
      if (i < NR && j < NG) {
        const k = i * (NG + 1) + j;
        idx.push(k, k + 1, k + NG + 1, k + 1, k + NG + 2, k + NG + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2));
  geo.setIndex(idx);
  const mat = chat(ctx, VD_VERT, VD_FRAG, { uP: 0, uTia: tia });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = mat.polygonOffsetUnits = -3;
  const k = dung(ctx, geo, mat, 4);
  k.mesh.visible = false;
  return {
    ...k,
    nhip(now, p) {
      k.u.uT.value = now;
      k.u.uP.value = Math.min(1, Math.max(0, p));
      k.mesh.visible = p > 0 && p < 1;
    },
  };
}

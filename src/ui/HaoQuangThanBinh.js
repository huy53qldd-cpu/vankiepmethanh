import * as THREE from 'three';
import urlQuangTichDiet from '../assets/thien-than-binh/quang_tich_diet.webp?url';
import urlHqTichDiet from '../assets/thien-than-binh/hq_tich_diet.webp?url';
import urlHqThanNo from '../assets/thien-than-binh/hq_lac_hong_than_no.webp?url';
import urlHqDoThanKich from '../assets/thien-than-binh/hq_do_than_kich.webp?url';
import urlHqTanVienPhu from '../assets/thien-than-binh/hq_tan_vien_phu.webp?url';
import urlHqNghichLan from '../assets/thien-than-binh/hq_nghich_lan.webp?url';
import urlHqHongBangCung from '../assets/thien-than-binh/hq_hong_bang_cung.webp?url';
import urlHqTangTinhCham from '../assets/thien-than-binh/hq_tang_tinh_cham.webp?url';
import urlHqThaiSo from '../assets/thien-than-binh/hq_thai_so.webp?url';
import urlHqThienPhat from '../assets/thien-than-binh/hq_thien_phat_truong.webp?url';
import urlHqVoVi from '../assets/thien-than-binh/hq_luan_hoi_chau.webp?url';
import urlHqNhatDi from '../assets/thien-than-binh/hq_nhat_di.webp?url';
import urlHqTinhHa from '../assets/thien-than-binh/hq_thien_ha_phien.webp?url';
import urlTrongQuang from '../assets/thien-than-binh/trong_quang.webp?url';
import urlKhienRua from '../assets/thien-than-binh/khien_rua.webp?url';
import urlChimLac from '../assets/phim-mo-dau/chim_lac.webp?url';
import soLieu from '../data/hao_quang.json';
import { NEN } from './NenHaoQuang.js';

// Hào quang riêng của từng Thiên Thần Binh trên Đài Thần Binh (HUY 2026-12-24: không có ánh sáng đặc thù thì món nào
// cũng như đồ chơi). Mỗi món gồm:
// - hq: bản đồ quầng nướng sẵn từ model (tools/nuong_quang_vu_khi.py), ô trái là quầng quanh dáng, ô phải là quầng phần phát sáng.
// - so: số liệu của món trong src/data/hao_quang.json (cỡ, thế đặt, khổ tấm quầng, ngưỡng chỗ phát sáng).
// - set: màu của phần tự phát sáng, có luồng sáng chạy dọc. ruc: độ sáng phần đó, toa: độ sáng quầng trùm ngoài. tuMau: 1 thì giữ màu gốc của model.
// - hoDen: viên ngọc hố đen. tam: tâm, r: bán kính (phần của chiều cao, gốc ở giữa vũ khí); nho, lon: độ sáng vành quanh ngọc và vành sau lưng.
// - sam: hệ số nhân màu phần không phát sáng; chuaVang: 1 thì chừa chỗ ngả vàng ra.
// - nen: cảnh ánh sáng sau lưng (NenHaoQuang.js). tam, r tính bằng mét trên đài. hat: hạt bay, bán kính đi từ tu tới toi, len: bốc lên.
// - sao: ngôi sao ở mũi từng cây châm. vet: vệt sáng sau đuôi cây đang phi. hoDen.sau: hố đen lùi về sau bao nhiêu.
// - tia: dây và mũi tên bằng ánh sáng, tọa độ trong file GLB. trong: mặt trống đồng sau lưng. chim: đàn Chim Lạc bay vòng. khien: khiên mai rùa.
// - toi: đài tối đi bao nhiêu khi món này đứng giữa.
export const HAO_QUANG = {
  ds_kd: {
    hq: urlHqTichDiet,
    so: soLieu.tich_diet,
    mau: 0xffdfba,
    vien: 0.62,
    set: 0xfff4e2,
    sam: [0.42, 0.42, 0.42],
    chuaVang: 1, // thép đen: chỗ không ngả vàng thì sẫm lại, tia sét mới nổi
    hoDen: { anh: urlQuangTichDiet, tam: [0.003, -0.178], r: 0.0385, nho: 1.5, lon: 0.62, rLon: 0.27, ngoc: true },
    toi: 0.88,
  },
  xt_no: {
    hq: urlHqThanNo,
    so: soLieu.lac_hong_than_no,
    mau: 0xffb648,
    vien: 0.5,
    sauLung: -0.3,
    set: 0x3dff9c,
    sam: [1.22, 0.95, 0.56], // vàng đậm, gỗ ấm
    tia: [
      { tu: [0.214, 0.05, -0.6], toi: [-0.1, 0.135, 0], day: 0.006 },
      { tu: [0.214, 0.05, 0.6], toi: [-0.1, 0.135, 0], day: 0.006 },
      { tu: [-0.06, 0.137, -0.034], toi: [0.5, 0.2, -0.06], day: 0.0075, mui: 1 },
      { tu: [-0.06, 0.142, 0], toi: [0.56, 0.225, 0], day: 0.0075, mui: 1 },
      { tu: [-0.06, 0.137, 0.034], toi: [0.5, 0.2, 0.06], day: 0.0075, mui: 1 },
    ],
    mauTia: 0xffc65a,
    trong: { anh: urlTrongQuang, r: 0.5, mau: 0xffce78 },
    chim: { anh: urlChimLac, so: 9, r: 0.6, co: 0.1 },
    khien: { anh: urlKhienRua, so: 3, r: 0.56, co: 0.085 },
    toi: 0.86,
  },
  ds_gi: {
    hq: urlHqDoThanKich,
    so: soLieu.do_than_kich,
    mau: 0xff6a24,
    vien: 0.5,
    set: 0xff4a14,
    ruc: 0.8,
    sam: [1.1, 0.9, 0.7],
    nen: { loai: 'nhatThuc', tam: [0.05, 0.72], r: 0.95 },
    hat: { so: 26, mau: 0xff7a2a, tu: 0.15, toi: 0.95, xoay: 0.5, len: 0.45, co: 0.013 },
    toi: 0.88,
  },
  ds_rx: {
    hq: urlHqTanVienPhu,
    so: soLieu.tan_vien_phu,
    mau: 0xff7a22,
    vien: 0.6,
    set: 0xff5210,
    ruc: 1.3,
    toa: 0.75,
    sam: [0.95, 0.9, 0.85],
    nen: { loai: 'dungNham', tam: [0, 0.22], r: 0.95 },
    hat: { so: 30, mau: 0xff8a30, tu: 0.1, toi: 0.6, xoay: 0.25, len: 0.8, co: 0.014 },
    toi: 0.88,
  },
  ds_sd: {
    hq: urlHqNghichLan,
    so: soLieu.nghich_lan,
    mau: 0xff4a26,
    vien: 0.55,
    set: 0xff3216,
    ruc: 1.1,
    sam: [1, 1, 1],
    nen: { loai: 'vayRong', tam: [0, 0.02], r: 0.72 },
    hat: { so: 26, mau: 0xff5a2a, tu: 0.05, toi: 0.75, xoay: 0.2, len: 0.12, co: 0.012 },
    toi: 0.88,
  },
  xt_cu: {
    hq: urlHqHongBangCung,
    so: soLieu.hong_bang_cung,
    mau: 0xffa040,
    vien: 0.7,
    set: 0xff4a08,
    ruc: 0.6,
    sam: [1.1, 0.95, 0.75],
    nen: { loai: 'matTroi', tam: [0.02, 0], r: 0.98 },
    chim: { anh: urlChimLac, so: 11, r: 0.66, co: 0.13, mau: 0xff7a22 },
    hat: { so: 26, mau: 0xffa040, tu: 0.3, toi: 0.7, xoay: 0.4, len: 0.6, co: 0.013 },
    toi: 0.88,
  },
  xt_pc: {
    hq: urlHqTangTinhCham,
    so: soLieu.tang_tinh_cham,
    mau: 0x8a5cff,
    vien: 0.6,
    set: 0xa67cff,
    ruc: 0.7,
    toa: 0.7,
    tuMau: 1,
    sam: [0.95, 0.85, 0.95],
    nen: { loai: 'tinhVan', tam: [0.3, 0.12, -0.75], r: 0.9 },
    hoDen: { anh: urlQuangTichDiet, tam: [1.5, 0.72], r: 0.3, nho: 0.9, den: true, sau: -1.6 },
    vet: { mau: 0xa06bff, dai: 2.3, rong: 0.5 },
    sao: { mau: 0xc9a8ff, co: 0.11 },
    hat: { so: 26, mau: 0xc6a4ff, tu: 0.7, toi: 0.05, xoay: 1.8, len: 0, co: 0.008, tam: [0.5, 0.25] },
    toi: 0.9,
  },
  xt_pl: {
    hq: urlHqThaiSo,
    so: soLieu.thai_so,
    mau: 0xffe6b0,
    vien: 0.65,
    set: 0xb8c4ff,
    ruc: 0.8,
    toa: 0.5,
    sam: [1.05, 0.95, 0.8],
    nen: { loai: 'khoiNguyen', tam: [0, 0], r: 0.86 },
    hat: { so: 28, mau: 0xffe9bc, tu: 0.08, toi: 0.85, xoay: 0.7, len: 0, co: 0.012 },
    toi: 0.88,
  },
  ps_gt: {
    hq: urlHqThienPhat,
    so: soLieu.thien_phat_truong,
    mau: 0x9ab4ff,
    vien: 0.55,
    set: 0x7aa8ff,
    ruc: 0.2,
    toa: 0.16,
    tuMau: 0.7,
    sam: [1.1, 0.95, 0.75],
    nen: { loai: 'matBao', tam: [0.04, 0.63], r: 0.95 },
    hat: { so: 22, mau: 0x9cc0ff, tu: 0.85, toi: 0.15, xoay: 2.2, len: 0, co: 0.012 },
    toi: 0.9,
  },
  ps_cc: {
    hq: urlHqVoVi,
    so: soLieu.luan_hoi_chau,
    mau: 0xffedc4,
    vien: 0.45,
    set: 0xc4d4ff,
    ruc: 0.45,
    toa: 0.3,
    tuMau: 1,
    sam: [1.05, 0.92, 0.72],
    nen: { loai: 'voVi', tam: [0, 0], r: 0.8 },
    hat: { so: 34, mau: 0xffeec8, tu: 0.3, toi: 0.9, xoay: 0.35, len: 0.05, co: 0.011 },
    toi: 0.86,
  },
  ps_ql: {
    hq: urlHqTinhHa,
    so: soLieu.thien_ha_phien,
    mau: 0x9cc4ff,
    vien: 0.55,
    set: 0x8fc0ff,
    ruc: 0.45,
    toa: 0.45,
    tuMau: 0.7,
    sam: [0.95, 0.95, 1],
    nen: { loai: 'nganHa', tam: [0, 0.02], r: 0.92 },
    chim: { anh: urlChimLac, so: 10, r: 0.6, co: 0.1, mau: 0xcfe0ff },
    hat: { so: 24, mau: 0xcfe2ff, tu: 0.25, toi: 0.8, xoay: 0.9, len: 0, co: 0.01 },
    toi: 0.88,
  },
  ps_nd: {
    hq: urlHqNhatDi,
    so: soLieu.nhat_di,
    mau: 0x9fd4ec,
    vien: 0.65,
    set: 0x86cdf0, // thiên thanh nhu hòa, không vàng (HUY 2026-12-24)
    toa: 0.8,
    sam: [0.84, 0.74, 0.66],
    sauLung: -0.5, // đàn nằm chéo vào trong, quầng và cảnh phải lùi sau đuôi đàn
    nen: { loai: 'thienThanh', tam: [0, 0.04, -0.95], r: 1.2 },
    hat: { so: 26, mau: 0xc4e8fa, tu: 0.1, toi: 0.85, xoay: 0.4, len: 0.25, co: 0.006 },
    toi: 0.86,
  },
};

export const PHAN_CHIEU = 0.95;
const R_VANH = 0.4; // mép trong của quầng nằm ở 0,4 nửa cạnh ảnh
const nhieu = /* glsl */ `
  float bam(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float nhieu(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(bam(i), bam(i + vec2(1, 0)), f.x), mix(bam(i + vec2(0, 1)), bam(i + vec2(1, 1)), f.x), f.y);
  }`;
const doNen = /* glsl */ `
  float fbm(vec2 p) { return nhieu(p) * 0.54 + nhieu(p * 2.1 + 5.3) * 0.29 + nhieu(p * 4.3 + 1.7) * 0.17; }
  float saoNho(vec2 q, float t) {
    vec2 i = floor(q); float h = bam(i);
    vec2 c = fract(q) - 0.5 - (vec2(bam(i + 3.0), bam(i + 8.0)) - 0.5) * 0.6;
    return step(0.8, h) * exp(-dot(c, c) * 90.0) * (0.6 + 0.4 * sin(t * 3.0 + h * 60.0));
  }
  // Một tia sét từ tâm ra theo góc g, đổi hình mỗi nhịp, lúc có lúc không
  float tiaSet(vec2 p, float g, float s) {
    vec2 d = vec2(cos(g), sin(g));
    float x = dot(p, d), y = dot(p, vec2(-d.y, d.x)), k = floor(uTime * 8.0 + s * 0.4);
    y += (nhieu(vec2(x * 6.0, k * 3.7 + s)) - 0.5) * 0.4 * x + (nhieu(vec2(x * 24.0, k + s * 7.0)) - 0.5) * 0.07;
    return step(0.42, bam(vec2(floor(k * 0.34), s))) * step(0.0, x) * smoothstep(0.98, 0.5, x) * 0.007 / (abs(y) + 0.007);
  }`;
const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// Tấm luôn quay mặt về ống kính, giữ nguyên tâm
const vertMat = /* glsl */ `
  uniform float uCo;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    c.xy += position.xy * uCo * length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix * c;
  }`;

const cong = (uniforms, vertexShader, fragmentShader, depthTest = true) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

const taiAnh = (url, mau) => {
  const t = new THREE.TextureLoader().load(url);
  if (mau) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// Thép và vàng cần có cảnh xung quanh để phản chiếu: vài dải sáng hẹp trong phòng tối, lưỡi xoay là vệt sáng chạy dọc
export function phongPhanChieu(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x05070c);
  const geo = new THREE.PlaneGeometry(1, 1);
  const bo = [geo];
  const den = (mau, manh, w, h, ...p) => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(mau).multiplyScalar(manh), side: THREE.DoubleSide });
    const o = new THREE.Mesh(geo, m);
    o.scale.set(w, h, 1);
    o.position.set(...p);
    o.lookAt(0, 0, 0);
    s.add(o);
    bo.push(m);
  };
  den('#ffd9a0', 9, 1.6, 6, -5, 2, 3);
  den('#a9c8ff', 8, 1.2, 7, 5, 1, -2);
  den('#ffffff', 7, 5, 1.2, 0, 6, 1);
  den('#ff9a4a', 3, 6, 1, 0, -4, 3);
  den('#fff0d8', 4, 0.7, 5, 2.5, 1, 6);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  for (const b of bo) b.dispose();
  return rt;
}

export class HaoQuang {
  // cha: nhóm đang giữ model; cao: chiều cao vũ khí trong game
  constructor(id, cha, model, cao, env) {
    const cfg = HAO_QUANG[id];
    this.id = id;
    this.cfg = cfg;
    this.u = { uTime: { value: 0 }, uMo: { value: 0 } };
    this.nhom = new THREE.Group();
    this.anh = [];
    cha.add(this.nhom);
    this.mats = [];
    model.traverse((o) => {
      if (o.isMesh && o.material?.metalnessMap) this._chatLieu(o.material, cao, env);
      else if (o.isMesh && o.material?.userData.mauGoc !== undefined) this._phanRieng(o.material, env);
    });
    const tex = taiAnh(cfg.hq);
    this.anh.push(tex);
    const them = (geo, mat, thu) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = thu;
      this.nhom.add(m);
      return m;
    };
    const tam = new THREE.PlaneGeometry(cfg.so.kho[0] * cao, cfg.so.kho[1] * cao);
    // Nhiều cây đang phi: quầng, sao, vệt sáng gắn vào từng cây để bay theo cây đó
    this.cay = [];
    model.traverse((o) => o.name === 'cay_phi' && this.cay.push({ o, goc: o.position.clone(), huong: new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), phu: new THREE.Group() }));
    for (const c of this.cay) c.o.add(c.phu);
    const quanh = (geo, mat, thu, z = 0) => {
      const cha = this.cay.length ? this.cay.map((c) => c.phu) : [this.nhom];
      for (const g of cha) {
        const m = new THREE.Mesh(geo, mat);
        m.renderOrder = thu;
        m.position.z = z;
        g.add(m);
      }
    };
    // Quầng quanh dáng: nằm sau vũ khí, lung linh như hơi nóng
    quanh(tam, cong({ ...this.u, tex: { value: tex }, mau: { value: new THREE.Color(cfg.mau) }, k: { value: cfg.vien } }, vert, /* glsl */ `
      uniform sampler2D tex; uniform vec3 mau; uniform float uTime, uMo, k; varying vec2 vUv; ${nhieu}
      void main() {
        float n = nhieu(vec2(vUv.x * 9.0, vUv.y * 13.0 - uTime * 1.1));
        vec2 uv = vUv + vec2(n - 0.5, 0.0) * 0.022;
        float a = texture2D(tex, vec2(uv.x * 0.5, uv.y)).r;
        a = a * (0.62 + 0.62 * n) * (0.92 + 0.08 * sin(uTime * 2.1));
        gl_FragColor = vec4(mau * a * k * uMo, 1.0);
      }`), 3, (cfg.sauLung ?? -0.05) * cao);
    // Quầng của tia sét: trùm lên trên, luồng sáng chạy từ chuôi lên mũi, thỉnh thoảng lóe
    if (cfg.set) {
      quanh(tam, cong({ ...this.u, tex: { value: tex }, mau: { value: new THREE.Color(cfg.set) }, k: { value: cfg.toa ?? 1 } }, vert, /* glsl */ `
        uniform sampler2D tex; uniform vec3 mau; uniform float uTime, uMo, k; varying vec2 vUv; ${nhieu}
        void main() {
          float a = texture2D(tex, vec2(0.5 + vUv.x * 0.5, vUv.y)).r;
          float chay = pow(0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 5.0), 3.0);
          float loe = step(0.86, nhieu(vec2(uTime * 7.0, 3.0)));
          gl_FragColor = vec4(mau * a * (0.6 + 0.75 * chay + 0.5 * loe) * k * uMo, 1.0);
        }`, false), 9);
    }
    if (cfg.tia) this._tia(them, model.userData.quyDoi, cao);
    if (cfg.trong) this._trong(them, cao);
    if (cfg.nen) this._nen(them);
    if (cfg.hat) this._hat(them);
    if (cfg.vet) this._vet(cao);
    if (cfg.sao) this._sao(cao);
    if (cfg.chim) this._chim(them, cfg.nen ? 1 : cao);
    if (cfg.khien) this._khien(them, cao);
    if (cfg.hoDen) {
      const h = cfg.hoDen;
      const quang = taiAnh(h.anh, true);
      this.anh.push(quang);
      const mot = new THREE.PlaneGeometry(2, 2);
      const vanh = (r, k, depthTest, thu, z, ruc) => {
        const m = them(mot, cong({ ...this.u, tex: { value: quang }, uCo: { value: (r * cao) / R_VANH }, k: { value: k } }, vertMat, /* glsl */ `
          uniform sampler2D tex; uniform float uTime, uMo, k; varying vec2 vUv; ${nhieu}
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p), g = atan(p.y, p.x);
            // Vật chất cuốn quanh hố đen: càng sát miệng càng nhanh
            float xoay = g + uTime * 0.55 / max(r, 0.3);
            float soi = nhieu(vec2(cos(xoay), sin(xoay)) * 3.2 + r * 9.0);
            vec3 c = texture2D(tex, vUv).rgb;
            float vien = exp(-pow((r - 0.415) / 0.014, 2.0));
            c = c * (0.55 + 0.9 * soi) + vec3(1.0, 0.9, 0.74) * vien * ${ruc ? '0.9' : '0.25'};
            // Ánh sáng tràn ra ngoài miệng hố
            c += vec3(1.0, 0.72, 0.42) * ${ruc ? '0.75' : '0.2'} * exp(-max(r - 0.4, 0.0) * 6.5) * smoothstep(0.36, 0.42, r) * smoothstep(1.0, 0.7, r);
            gl_FragColor = vec4(c * k * (0.94 + 0.06 * sin(uTime * 3.1)) * uMo, 1.0);
          }`, depthTest), thu);
        m.position.set(h.tam[0] * cao, h.tam[1] * cao, z * cao);
        m.frustumCulled = false;
        return m;
      };
      const xa = h.sau !== undefined; // hố đen nằm tít phía sau, vũ khí che lên trên
      vanh(h.r, h.nho, xa, xa ? 2 : 10, h.sau ?? 0.03, true);
      if (h.den) {
        const m = them(mot, new THREE.ShaderMaterial({
          uniforms: { ...this.u, uCo: { value: h.r * cao * 1.02 } }, vertexShader: vertMat, transparent: true, depthWrite: false, depthTest: xa,
          fragmentShader: 'uniform float uMo; varying vec2 vUv; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, uMo * smoothstep(1.0, 0.9, length(vUv * 2.0 - 1.0))); }',
        }), xa ? 1.5 : 9.5);
        m.position.set(h.tam[0] * cao, h.tam[1] * cao, (h.sau ?? 0.03) * cao);
        m.frustumCulled = false;
      }
      if (!h.rLon) return;
      // Lòng hố đen sau lưng nuốt hết cảnh phía sau
      const den = them(mot, new THREE.ShaderMaterial({
        uniforms: { ...this.u, uCo: { value: h.rLon * cao * 1.02 } }, vertexShader: vertMat, transparent: true, depthWrite: false,
        fragmentShader: 'uniform float uMo; varying vec2 vUv; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 0.94 * uMo * smoothstep(1.0, 0.93, length(vUv * 2.0 - 1.0))); }',
      }), 1);
      den.position.set(h.tam[0] * cao, h.tam[1] * cao, -0.16 * cao);
      den.frustumCulled = false;
      vanh(h.rLon, h.lon, true, 2, -0.16, false);
    }
  }

  // Dây nỏ, mũi tên bằng ánh sáng: dải mỏng luôn quay mặt về ống kính, tất cả gộp một lưới
  _tia(them, doi, cao) {
    const g = { position: [], cuoi: [], phu: [] };
    const idx = [];
    const p = (a) => new THREE.Vector3(...a).applyEuler(new THREE.Euler(...doi.xoay)).sub(new THREE.Vector3(...doi.tam)).multiplyScalar(doi.ti);
    this.cfg.tia.forEach((t, i) => {
      const a = p(t.tu);
      const b = p(t.toi);
      for (const [k, m] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
        g.position.push(...a);
        g.cuoi.push(...b);
        g.phu.push(k, m, t.day * cao * 4, t.mui ? 1 + i * 0.13 : -1 - i * 0.13);
      }
      const o = i * 4;
      idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.position, 3));
    geo.setAttribute('cuoi', new THREE.Float32BufferAttribute(g.cuoi, 3));
    geo.setAttribute('phu', new THREE.Float32BufferAttribute(g.phu, 4));
    geo.setIndex(idx);
    const m = them(geo, cong({ ...this.u, mau: { value: new THREE.Color(this.cfg.mauTia) } }, /* glsl */ `
      attribute vec3 cuoi; attribute vec4 phu; varying vec3 vP;
      void main() {
        vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(cuoi, 1.0);
        vec4 p = mix(a, b, phu.x);
        vec2 d = normalize(b.xy / b.z - a.xy / a.z) * -1.0;
        p.xy += vec2(-d.y, d.x) * phu.y * phu.z;
        p.z += 0.02;
        vP = vec3(phu.x, phu.y, phu.w);
        gl_Position = projectionMatrix * p;
      }`, /* glsl */ `
      uniform vec3 mau; uniform float uTime, uMo; varying vec3 vP; ${nhieu}
      void main() {
        float ten = step(0.0, vP.z), x = vP.x, y = abs(vP.y);
        // Đầu mũi tên: phình ra rồi nhọn lại
        float mui = ten * smoothstep(0.87, 0.885, x) * (1.0 - x) / 0.13;
        float rong = max(0.1, mui * 0.62);
        float loi = smoothstep(rong + 0.05, rong - 0.05, y);
        float toa = exp(-y * y * 5.5) * (1.0 - smoothstep(0.8, 1.0, y));
        float chay = pow(0.5 + 0.5 * sin(x * 9.0 - uTime * 7.0 + vP.z * 9.0), 4.0);
        float rung = 0.85 + 0.15 * nhieu(vec2(x * 18.0, uTime * 14.0));
        float dau = smoothstep(0.0, 0.06, x);
        vec3 o = (vec3(1.0, 0.95, 0.8) * loi * (0.55 + 0.45 * chay) + mau * toa * (0.2 + 0.3 * chay)) * rung * dau;
        gl_FragColor = vec4(o * uMo, 1.0);
      }`), 9);
    m.frustumCulled = false;
  }

  // Mặt trống đồng Đông Sơn bằng ánh sáng, xoay chậm sau lưng, lòng tối lại để vũ khí nổi lên
  _trong(them, cao) {
    const c = this.cfg.trong;
    const tex = taiAnh(c.anh);
    this.anh.push(tex);
    const mot = new THREE.PlaneGeometry(2, 2);
    const z = (this.cfg.sauLung - 0.12) * cao;
    const den = them(mot, new THREE.ShaderMaterial({
      uniforms: { ...this.u, uCo: { value: c.r * cao * 1.5 } }, vertexShader: vertMat, transparent: true, depthWrite: false,
      fragmentShader: 'uniform float uMo; varying vec2 vUv; void main() { gl_FragColor = vec4(0.012, 0.006, 0.0, 0.88 * uMo * smoothstep(1.0, 0.5, length(vUv * 2.0 - 1.0))); }',
    }), 1);
    const m = them(mot, cong({ ...this.u, tex: { value: tex }, mau: { value: new THREE.Color(c.mau) }, uCo: { value: c.r * cao * 1.5 } }, vertMat, /* glsl */ `
      uniform sampler2D tex; uniform vec3 mau; uniform float uTime, uMo; varying vec2 vUv;
      void main() {
        vec2 p = (vUv * 2.0 - 1.0) * 1.5;
        float r = length(p), g = uTime * 0.09;
        vec2 q = mat2(cos(g), -sin(g), sin(g), cos(g)) * p;
        float net = texture2D(tex, q * 0.5 + 0.5).r * step(r, 1.0);
        // Sóng sáng lan từ mặt trời giữa trống ra vành
        float song = exp(-pow((r - fract(uTime * 0.22) * 1.5) / 0.16, 2.0));
        float giua = exp(-r * r * 9.0) * (0.9 + 0.1 * sin(uTime * 2.4));
        float vien = exp(-abs(r - 0.97) * 13.0) * 0.5 * smoothstep(1.5, 1.05, r);
        vec3 o = mau * net * (0.8 + 0.8 * song) + vec3(1.0, 0.82, 0.5) * giua * 0.8 + mau * vien * (0.75 + 0.5 * song);
        gl_FragColor = vec4(o * uMo, 1.0);
      }`), 2);
    for (const o of [den, m]) {
      o.position.z = z;
      o.frustumCulled = false;
    }
  }

  // Cảnh ánh sáng riêng của món: một tấm vừa che tối vừa cộng sáng
  _nen(them) {
    const c = this.cfg.nen;
    const m = them(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { ...this.u, uCo: { value: c.r } }, vertexShader: vertMat, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      fragmentShader: /* glsl */ `
        uniform float uTime, uMo; varying vec2 vUv; ${nhieu} ${doNen}
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p), g = atan(p.y, p.x), t = uTime, toi = 0.0;
          if (r > 1.0) discard;
          vec2 huong = p / max(r, 0.001);
          vec3 o = vec3(0.0);
          ${NEN[c.loai]}
          gl_FragColor = vec4(o * smoothstep(1.0, 0.8, r), clamp(toi, 0.0, 1.0)) * uMo;
        }`,
    }), 1);
    m.position.set(c.tam[0], c.tam[1], c.tam[2] ?? -0.3);
    m.frustumCulled = false;
  }

  // Hạt sáng: tàn lửa bốc lên, bụi sao bị hút vào, vạn vật tan ra... cùng một lưới
  _hat(them) {
    const c = this.cfg.hat;
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
    geo.instanceCount = c.so;
    geo.setAttribute('so', new THREE.InstancedBufferAttribute(Float32Array.from({ length: c.so }, (_, i) => i / c.so), 1));
    const tam = c.tam || this.cfg.nen.tam;
    const m = them(geo, cong({ ...this.u, mau: { value: new THREE.Color(c.mau) }, di: { value: new THREE.Vector4(c.tu, c.toi, c.xoay, c.len) }, co: { value: c.co } }, /* glsl */ `
      attribute float so; uniform float uTime, co; uniform vec4 di; varying vec2 vUv; varying float vSang;
      float h(float n) { return fract(sin(n * 91.7 + 3.1) * 437.5); }
      void main() {
        float d = fract(h(so) + uTime * (0.1 + 0.12 * h(so + 2.0)));
        float g = h(so + 5.0) * 6.2832 + di.z * d;
        vec4 t = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(modelMatrix[0].xyz);
        vec2 q = vec2(cos(g), sin(g)) * mix(di.x, di.y, d) * (0.7 + 0.5 * h(so + 7.0));
        q.y += di.w * d;
        t.xy += (q + position.xy * co * (0.6 + 1.1 * h(so + 9.0)) * 2.0) * s;
        t.z += (h(so + 11.0) - 0.5) * 0.7;
        vUv = position.xy;
        vSang = smoothstep(0.0, 0.15, d) * smoothstep(1.0, 0.6, d);
        gl_Position = projectionMatrix * t;
      }`, /* glsl */ `
      uniform vec3 mau; uniform float uMo; varying vec2 vUv; varying float vSang;
      void main() {
        float l = dot(vUv, vUv);
        gl_FragColor = vec4((mau * exp(-l * 4.0) + vec3(1.0) * exp(-l * 26.0)) * smoothstep(1.0, 0.6, l) * vSang * uMo, 1.0);
      }`), 6);
    m.position.set(tam[0], tam[1], 0);
    m.frustumCulled = false;
  }

  // Sao ở mũi từng cây châm, lần lượt tắt rồi sáng lại từ trái sang phải
  _sao(cao) {
    this.cay.forEach((c, i) => {
      const geo = new THREE.PlaneGeometry(2, 2);
      const m = new THREE.Mesh(geo, cong({ ...this.u, mau: { value: new THREE.Color(this.cfg.sao.mau) }, co: { value: this.cfg.sao.co * (i ? 0.7 : 1) }, thu: { value: i / this.cay.length } }, /* glsl */ `
        uniform float uTime, co, thu; varying vec2 vUv; varying float vSang;
        void main() {
          vec4 t = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float d = fract(uTime * 0.3 - thu * 0.8);
          vSang = 0.16 + 0.95 * smoothstep(0.02, 0.16, d) + 1.6 * exp(-pow((d - 0.1) / 0.05, 2.0));
          t.xy += position.xy * co * (0.65 + 0.35 * vSang) * length(modelMatrix[0].xyz);
          vUv = position.xy;
          gl_Position = projectionMatrix * t;
        }`, /* glsl */ `
        uniform vec3 mau; uniform float uMo; varying vec2 vUv; varying float vSang;
        void main() {
          vec2 a = abs(vUv);
          float l = length(vUv);
          float tia = exp(-a.x * 32.0) * exp(-a.y * 3.6) + exp(-a.y * 32.0) * exp(-a.x * 3.6);
          vec3 o = mau * (tia * 0.9 + exp(-l * 7.0) * 0.7) + vec3(1.0) * exp(-l * 22.0) * 1.3;
          gl_FragColor = vec4(o * smoothstep(1.0, 0.6, l) * vSang * uMo, 1.0);
        }`, false));
      m.renderOrder = 11;
      m.position.y = cao * 0.5;
      m.frustumCulled = false;
      c.phu.add(m);
    });
  }

  // Vệt sáng kéo dài sau đuôi cây đang phi: lõi trắng mảnh, hai bên tím, luồng sáng chạy ngược về sau
  _vet(cao) {
    const v = this.cfg.vet;
    const dai = v.dai * cao;
    const geo = new THREE.PlaneGeometry(v.rong * cao, dai);
    geo.translate(0, cao * 0.2 - dai / 2, -0.04 * cao);
    this.cay.forEach((c, i) => {
      const m = new THREE.Mesh(geo, cong({ ...this.u, mau: { value: new THREE.Color(v.mau) }, thu: { value: i } }, vert, /* glsl */ `
        uniform vec3 mau; uniform float uTime, uMo, thu; varying vec2 vUv; ${nhieu}
        void main() {
          float x = abs(vUv.x * 2.0 - 1.0), y = vUv.y;
          float tat = pow(y, 1.6) * smoothstep(1.0, 0.86, y);
          float soi = nhieu(vec2(vUv.x * 22.0, y * 5.0 + uTime * 3.2 + thu * 7.0));
          float loi = exp(-x * x * mix(900.0, 90.0, y));
          float toa = exp(-x * x * mix(60.0, 9.0, y)) * (0.35 + 0.9 * soi * soi);
          gl_FragColor = vec4((mau * toa * 1.5 + vec3(0.92, 0.88, 1.0) * loi * (0.8 + 0.6 * soi)) * tat * uMo, 1.0);
        }`));
      m.renderOrder = 4;
      c.phu.add(m);
    });
  }

  // Đàn Chim Lạc bay vòng quanh trống, ngược chiều kim đồng hồ như trên mặt trống Đông Sơn
  _chim(them, cao) {
    const c = this.cfg.chim;
    const tex = taiAnh(c.anh);
    this.anh.push(tex);
    const geo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    geo.instanceCount = c.so;
    geo.setAttribute('so', new THREE.InstancedBufferAttribute(Float32Array.from({ length: c.so }, (_, i) => i / c.so), 1));
    const m = them(geo, cong({ ...this.u, tex: { value: tex }, r: { value: c.r * cao }, co: { value: c.co * cao }, mau: { value: new THREE.Color(c.mau ?? 0xffde9a) } }, /* glsl */ `
      attribute float so; uniform float uTime, r, co; varying vec2 vUv; varying float vSo;
      void main() {
        float le = fract(sin(so * 91.7) * 437.5);
        float g = so * 6.2832 + uTime * 0.32;
        float k = r * (0.94 + 0.2 * le);
        vec4 t = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(modelMatrix[0].xyz);
        // Quay lưng về tâm trống, đầu hướng theo chiều bay; ảnh gốc bay sang phải
        vec2 d = vec2(-sin(g), cos(g)), n = vec2(-cos(g), -sin(g));
        vec2 p = position.xy * co * (0.75 + 0.5 * le);
        t.xy += (vec2(cos(g), sin(g)) * k + d * p.x + n * p.y) * s;
        t.z -= 0.25;
        float nhip = mod(floor(uTime * 6.0 + le * 9.0), 4.0);
        nhip = nhip > 2.5 ? 1.0 : nhip;
        vUv = vec2((uv.x + nhip) / 3.0, uv.y);
        vSo = le;
        gl_Position = projectionMatrix * t;
      }`, /* glsl */ `
      uniform sampler2D tex; uniform vec3 mau; uniform float uTime, uMo; varying vec2 vUv; varying float vSo;
      void main() {
        float a = texture2D(tex, vUv).a;
        gl_FragColor = vec4(mau * a * (0.75 + 0.25 * sin(uTime * 2.0 + vSo * 20.0)) * uMo, 1.0);
      }`), 4);
    m.frustumCulled = false;
  }

  // Khiên mai rùa Kim Quy lơ lửng canh quanh nỏ
  _khien(them, cao) {
    const c = this.cfg.khien;
    const tex = taiAnh(c.anh);
    this.anh.push(tex);
    this.khien = [];
    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = cong({ ...this.u, tex: { value: tex }, uCo: { value: c.co * cao } }, vertMat, /* glsl */ `
      uniform sampler2D tex; uniform float uTime, uMo; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tex, vUv).rgb;
        gl_FragColor = vec4(vec3(c.r * 0.55, c.g, c.g * 0.62) * (1.05 + 0.2 * sin(uTime * 1.7)) * uMo, 1.0);
      }`);
    for (let i = 0; i < c.so; i++) {
      const m = them(geo, mat, 5);
      m.frustumCulled = false;
      this.khien.push(m);
    }
    this.vongKhien = c.r * cao;
  }

  // Trả lại chất kim loại của model, thêm phần tự phát sáng. Ngọc hố đen thì không phản chiếu gì
  _chatLieu(m, cao, env) {
    const c = this.cfg;
    const h = c.hoDen?.ngoc && c.hoDen;
    const { phat } = c.so;
    m.metalness = 1;
    m.roughness = 0.85;
    m.envMap = env;
    m.envMapIntensity = PHAN_CHIEU;
    m.emissiveMap = null;
    m.userData.haoQuang = true;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, {
        uSet: { value: new THREE.Color(c.set).multiplyScalar(c.ruc ?? 1) },
        uPhat: { value: new THREE.Vector4(...(phat.w || [0, 0, 0]), phat.trang || 0) },
        uNguong: { value: new THREE.Vector4(...phat.nguong, c.tuMau || 0, c.chuaVang || 0) },
        uTu: { value: 1.6 * (c.ruc ?? 1) },
        uSam: { value: new THREE.Vector3(...c.sam) },
        uNgoc: { value: h ? new THREE.Vector3(h.tam[0] * cao, h.tam[1] * cao, h.r * cao * 1.06) : new THREE.Vector3(0, 0, 1e-4) },
      });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCho;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCho = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCho; uniform float uTime, uMo; uniform vec3 uSet, uNgoc, uSam; uniform vec4 uPhat, uNguong; uniform float uTu;')
        .replace('#include <emissivemap_fragment>', /* glsl */ `
          {
            vec3 c = sampledDiffuseColor.rgb;
            float trang = smoothstep(uNguong.x, uNguong.y, dot(c, uPhat.xyz) + uPhat.w * min(c.r, min(c.g, c.b)));
            float chay = pow(0.5 + 0.5 * sin(vCho.y * 14.0 - uTime * 5.0), 3.0);
            totalEmissiveRadiance += mix(uSet, c * uTu, uNguong.z) * trang * (0.9 + 1.1 * chay) * uMo;
          }`)
        .replace('#include <opaque_fragment>', /* glsl */ `
          {
            vec3 c = diffuseColor.rgb;
            outgoingLight = totalEmissiveRadiance + (outgoingLight - totalEmissiveRadiance) * mix(uSam, vec3(1.0), uNguong.w * smoothstep(0.03, 0.14, c.r - c.b));
          }
          outgoingLight *= smoothstep(uNgoc.z * 0.9, uNgoc.z, length(vCho.xy - uNgoc.xy));
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'hao-quang';
    m.needsUpdate = true;
    this.mats.push(m);
  }

  // Phần không có ảnh của Nhật Di: nhạn là vàng trơn; dây và ánh trong lỗ chim là ánh sáng, sáng dịu chạy dọc thân đàn
  _phanRieng(m, env) {
    m.userData.haoQuang = true;
    m.envMap = env;
    m.metalness = m.userData.phatSang ? 0 : 0.35;
    m.roughness = m.userData.phatSang ? 1 : 0.5;
    this.mats.push(m);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u, { uSang: { value: new THREE.Color(m.userData.mauGoc) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCho;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCho = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCho; uniform float uTime, uMo; uniform vec3 uSang;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uSang * (0.15 + uMo * ' + (m.userData.phatSang ? '(0.95 + 0.85 * pow(0.5 + 0.5 * sin(vCho.x * 6.0 - uTime * 1.7), 3.0))' : '0.1') + ');');
    };
    m.customProgramCacheKey = () => `hao-quang-day${m.userData.phatSang}`;
    m.needsUpdate = true;
  }

  // k: 0 là đứng bên lề, 1 là đứng giữa đài
  update(t, k) {
    this.u.uTime.value = t;
    this.u.uMo.value = k;
    this.nhom.visible = k > 0.01;
    this.cay.forEach((c, i) => {
      c.phu.visible = k > 0.01;
      // Cây đầu lao tới lui nhẹ; hai cây sau chờ, chốc chốc nhích lên như sắp phóng
      const n = i ? Math.pow(0.5 + 0.5 * Math.sin(t * 1.5 + i * 2.4), 3) * 0.05 : Math.sin(t * 1.9) * 0.018;
      c.o.position.copy(c.goc).addScaledVector(c.huong, n);
    });
    this.khien?.forEach((m, i) => {
      const g = t * 0.35 + (i / this.khien.length) * Math.PI * 2 + 0.6;
      m.position.set(Math.cos(g) * this.vongKhien, Math.sin(g) * this.vongKhien * 0.72 + Math.sin(t * 1.3 + i) * 0.015, Math.sin(g + 0.8) * 0.12);
    });
  }

  dispose() {
    for (const t of this.anh) t.dispose();
  }
}

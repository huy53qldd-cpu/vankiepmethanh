import * as THREE from 'three';

// Thời tiết riêng từng map: mưa, cát bay, cánh hoa, tơ, tro, tàn lửa, bong bóng... (khong_khi.json, mục thoiTiet).
// Hạt chạy hoàn toàn trong GPU quanh nhân vật, mỗi lớp đúng 1 lượt vẽ.
// dang: 0 chấm mềm · 1 vệt dài theo hướng bay · 2 mảnh dẹt xoay (lá, cánh hoa) · 3 vòng bong bóng · 4 cụm mờ lớn (khói, sương)
const LOAI = {
  la: { van: [0.5, -0.7, 0.4], lac: 0.9, co: [0.11, 0.2], dang: 2, duc: 0.9 },
  canh_hoa: { van: [0.9, -0.8, 0.5], lac: 1.0, co: [0.1, 0.17], dang: 2, duc: 0.95 },
  mua: { van: [2.6, -21, 1.6], lac: 0, co: [0.022, 0.85], dang: 1, duc: 0.42 },
  cat: { van: [9.5, -0.5, 4.5], lac: 0.5, co: [0.035, 0.8], dang: 1, duc: 0.5 },
  gio: { van: [8, 0.15, -3], lac: 0.35, co: [0.03, 1.3], dang: 1, duc: 0.34 },
  bui: { van: [0.25, 0.12, 0.15], lac: 0.7, co: [0.05, 0.1], dang: 0, duc: 0.8, cong: true },
  than: { van: [0.5, 1.5, 0.3], lac: 0.8, co: [0.05, 0.11], dang: 0, duc: 1, cong: true },
  tro: { van: [0.35, -0.55, 0.25], lac: 0.9, co: [0.06, 0.12], dang: 2, duc: 0.8 },
  to_bay: { van: [0.6, -0.42, 0.35], lac: 1.2, co: [0.06, 0.13], dang: 0, duc: 0.9 },
  bong: { van: [0.5, 0.1, 0.35], lac: 1.1, co: [0.07, 0.14], dang: 0, duc: 0.75 },
  bong_bong: { van: [0.08, 1.05, 0.05], lac: 0.35, co: [0.07, 0.2], dang: 3, duc: 0.8 },
  bot_song: { van: [2.4, 0.5, 1.6], lac: 1, co: [0.04, 0.09], dang: 0, duc: 0.75 },
  dom_dom: { van: [0.12, 0.08, 0.1], lac: 1.5, co: [0.09, 0.2], dang: 0, duc: 1, cong: true, nhay: 1 },
  sao: { van: [0.05, 0.02, 0.05], lac: 0.3, co: [0.04, 0.1], dang: 0, duc: 1, cong: true, nhay: 1 },
  den_troi: { van: [0.22, 0.5, 0.12], lac: 0.5, co: [0.2, 0.34], dang: 0, duc: 1, cong: true },
  khoi: { van: [0.9, 0.85, 0.5], lac: 0.6, co: [2.4, 4.6], dang: 4, duc: 0.16 },
  suong: { van: [0.7, 0.03, 0.35], lac: 0.5, co: [4.5, 8.5], dang: 4, duc: 0.2 },
  xoay: { van: [7, 0.2, -7], lac: 1.2, co: [0.03, 0.95], dang: 1, duc: 0.34 },
};

const VERT = `
attribute vec4 aHat;
uniform float uT; uniform vec3 uTam; uniform vec3 uHop; uniform vec3 uVan; uniform float uLac; uniform vec2 uCo; uniform float uDang; uniform float uNhay;
varying vec2 vUv; varying float vMo; varying float vTron;
void main() {
  vUv = uv * 2.0 - 1.0;
  vTron = aHat.w;
  float p = aHat.w * 6.2832;
  vec3 di = aHat.xyz * uHop + uVan * uT * (0.75 + 0.5 * aHat.w);
  di += uLac * vec3(sin(uT * 0.9 + p), sin(uT * 0.7 + p * 2.3) * 0.35, cos(uT * 0.8 + p * 1.7));
  vec3 rel = mod(di - uTam, uHop) - uHop * 0.5;
  vec3 w = uTam + rel;
  vec3 bien = abs(rel) / (uHop * 0.5);
  vMo = 1.0 - smoothstep(0.72, 1.0, max(bien.x, max(bien.y, bien.z)));
  vMo *= mix(1.0, 0.25 + 0.75 * sin(uT * (1.2 + aHat.x * 1.6) + p) * sin(uT * 0.7 + p), uNhay);
  vec4 mv = viewMatrix * vec4(w, 1.0);
  float co = mix(uCo.x, uCo.y, fract(aHat.w * 7.13));
  vec2 g = vUv * co * 0.5;
  if (uDang > 0.5 && uDang < 1.5) {
    vec2 h = normalize((viewMatrix * vec4(uVan, 0.0)).xy + 1e-4);
    g = h * vUv.y * uCo.y * 0.5 * (0.6 + 0.8 * aHat.x) + vec2(-h.y, h.x) * vUv.x * uCo.x * 0.5;
  } else if (uDang > 1.5 && uDang < 2.5) {
    float a = uT * (1.0 + aHat.x * 2.0) + p;
    g.x *= 0.25 + 0.75 * abs(sin(uT * (1.4 + aHat.y) + p));
    g = mat2(cos(a), -sin(a), sin(a), cos(a)) * g;
  }
  mv.xy += g;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = `
uniform vec3 uMau; uniform vec3 uMau2; uniform float uDuc; uniform float uDang;
varying vec2 vUv; varying float vMo; varying float vTron;
void main() {
  float r = length(vUv);
  float a;
  if (uDang < 0.5) a = pow(max(0.0, 1.0 - r), 1.6) * 1.4;
  else if (uDang < 1.5) a = (1.0 - abs(vUv.y)) * (1.0 - vUv.x * vUv.x);
  else if (uDang < 2.5) a = 1.0 - smoothstep(0.82, 1.0, length(vec2(vUv.x * (1.35 + 0.5 * vUv.y), vUv.y)));
  else if (uDang < 3.5) a = smoothstep(0.62, 0.86, r) * (1.0 - smoothstep(0.9, 1.0, r)) + 0.9 * (1.0 - smoothstep(0.0, 0.2, length(vUv - vec2(-0.35, 0.4)))) + 0.12 * step(r, 0.9);
  else a = pow(max(0.0, 1.0 - r), 1.3);
  a = min(1.0, a) * uDuc * max(0.0, vMo);
  if (a < 0.012) discard;
  gl_FragColor = vec4(mix(uMau, uMau2, fract(vTron * 3.7)), a);
  #include <colorspace_fragment>
}`;

const HOP = [36, 15, 36];

function lopHat({ loai, mau, so }) {
  const L = LOAI[loai];
  if (!L) return null;
  const goc = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = goc.index;
  g.setAttribute('position', goc.attributes.position);
  g.setAttribute('uv', goc.attributes.uv);
  const hat = new Float32Array(so * 4);
  for (let i = 0; i < hat.length; i++) hat[i] = Math.random();
  g.setAttribute('aHat', new THREE.InstancedBufferAttribute(hat, 4));
  g.instanceCount = so;
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: L.cong ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uT: { value: 0 },
      uTam: { value: new THREE.Vector3() },
      uHop: { value: new THREE.Vector3(...HOP) },
      uVan: { value: new THREE.Vector3(...L.van) },
      uLac: { value: L.lac },
      uCo: { value: new THREE.Vector2(...L.co) },
      uDang: { value: L.dang },
      uNhay: { value: L.nhay || 0 },
      uDuc: { value: L.duc },
      uMau: { value: new THREE.Color(mau[0]) },
      uMau2: { value: new THREE.Color(mau[1]) },
    },
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = L.dang === 4 ? 21 : 26;
  return m;
}

export class ThoiTiet {
  constructor(cfg) {
    this.group = new THREE.Group();
    this.group.name = 'thoi_tiet';
    this.lop = [cfg, cfg.phu].filter(Boolean).map(lopHat).filter(Boolean);
    this.group.add(...this.lop);
    this.t = 0;
    if (cfg.chop) {
      // Chớp xa: sáng nhẹ cả khung rồi tắt dần, không nháy gắt
      this.chop = new THREE.Mesh(
        new THREE.SphereGeometry(9, 10, 6),
        new THREE.MeshBasicMaterial({ color: cfg.chop, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
      );
      this.chop.renderOrder = 27;
      this.chop.visible = false;
      this.chop.frustumCulled = false;
      this.group.add(this.chop);
      this.cho = 4;
    }
  }

  update(dt, p) {
    this.t += dt;
    for (const m of this.lop) {
      m.material.uniforms.uT.value = this.t;
      m.material.uniforms.uTam.value.set(p.x, (p.y || 0) + 4.6, p.z);
    }
    if (!this.chop) return;
    this.cho -= dt;
    if (this.cho < 0) this.cho = 6 + Math.random() * 6;
    const o = this.cho < 0.9 ? 0.16 * Math.sin((1 - this.cho / 0.9) * Math.PI) : 0;
    this.chop.visible = o > 0.004;
    this.chop.material.opacity = o;
    this.chop.position.copy(p);
  }
}

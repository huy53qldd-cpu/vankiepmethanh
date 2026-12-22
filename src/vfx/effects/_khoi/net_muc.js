import * as THREE from 'three';

// Bộ khối dựng hiệu ứng "nét mực linh khí" cho Rìu xéo, Trường giáo, Chuỗi hạt cườm.
// Lối vẽ: nét bút lông có lõi sáng, thân màu ngũ hành, mép rách và viền mực tối, nên đứng trên nền sáng hay tối đều rõ hình.
// Mỗi khối là MỘT lần vẽ, mọi chuyển động tính trong GPU theo đồng hồ uT. Ngũ hành đổi bằng số (uHe), không đẻ thêm chương trình vẽ.
// Trộn màu kiểu nhân sẵn alpha: cùng một nét vừa cộng sáng ở lõi vừa phủ mực ở mép.

export const HE = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- Ảnh nhiễu dùng chung (lát liền mạch, tạo một lần)
// R: mây mềm. G: khoảng cách tới cạnh mảnh vỡ (vết nứt). B: gân lửa. A: sợi lông bút, dài theo chiều u.
let anh = null;
export function anhNhieu() {
  if (anh) return anh;
  const N = 192;
  const bam = (x, y, h) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(h, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const luoi = (u, v, px, py, h) => {
    const x = u * px;
    const y = v * py;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let fx = x - xi;
    let fy = y - yi;
    fx *= fx * (3 - 2 * fx);
    fy *= fy * (3 - 2 * fy);
    const x1 = (xi + 1) % px;
    const y1 = (yi + 1) % py;
    const a = bam(xi, yi, h);
    const c = bam(xi, y1, h);
    return a + (bam(x1, yi, h) - a) * fx + (c + (bam(x1, y1, h) - c) * fx - a - (bam(x1, yi, h) - a) * fx) * fy;
  };
  const O = 7;
  const tam = [];
  for (let i = 0; i < O * O; i++) tam.push([(i % O) + 0.15 + 0.7 * bam(i, 3, 9), Math.floor(i / O) + 0.15 + 0.7 * bam(i, 7, 5)]);
  const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const v = j / N;
      const k = (j * N + i) * 4;
      const m = luoi(u, v, 4, 4, 1) * 0.5 + luoi(u, v, 9, 9, 2) * 0.28 + luoi(u, v, 21, 21, 3) * 0.15 + luoi(u, v, 48, 48, 4) * 0.07;
      const g = 1 - Math.abs(luoi(u, v, 5, 5, 11) * 2 - 1) * 0.6 - Math.abs(luoi(u, v, 13, 13, 12) * 2 - 1) * 0.4;
      const s = luoi(u, v, 2, 24, 21) * 0.5 + luoi(u, v, 3, 56, 22) * 0.32 + luoi(u, v, 7, 90, 23) * 0.18;
      const x = u * O;
      const y = v * O;
      let f1 = 9;
      let f2 = 9;
      for (let b = -1; b <= 1; b++) {
        for (let a = -1; a <= 1; a++) {
          const cx = Math.floor(x) + a;
          const cy = Math.floor(y) + b;
          const t = tam[((cy + O) % O) * O + ((cx + O) % O)];
          const dx = t[0] + (cx < 0 ? -O : cx >= O ? O : 0) - x;
          const dy = t[1] + (cy < 0 ? -O : cy >= O ? O : 0) - y;
          const l = Math.sqrt(dx * dx + dy * dy);
          if (l < f1) {
            f2 = f1;
            f1 = l;
          } else if (l < f2) f2 = l;
        }
      }
      d[k] = Math.min(255, Math.max(0, (m - 0.18) * 1.55 * 255));
      d[k + 1] = Math.min(255, (f2 - f1) * 255);
      d[k + 2] = Math.min(255, Math.max(0, g * g * 255));
      d[k + 3] = Math.min(255, Math.max(0, (s - 0.16) * 1.5 * 255));
    }
  }
  anh = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  anh.wrapS = anh.wrapT = THREE.RepeatWrapping;
  anh.magFilter = THREE.LinearFilter;
  anh.minFilter = THREE.LinearMipmapLinearFilter;
  anh.generateMipmaps = true;
  anh.needsUpdate = true;
  return anh;
}

// ---------------------------------------------------------------- Chất liệu chung
// smoothstep có sẵn không bảo đảm kết quả khi mốc đầu lớn hơn hoặc bằng mốc cuối (tùy chip điện thoại), mà ở đây dùng kiểu đảo chiều rất nhiều
const MEM = /* glsl */ `
  float mem(float a, float b, float x) {
    float d = b - a;
    float t = clamp((x - a) / (abs(d) < 1e-5 ? 1e-5 : d), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }
  #define smoothstep mem
`;
const DAU_VERT = /* glsl */ `
  uniform float uT;
  uniform float uHat;
`;
const DAU_FRAG = /* glsl */ `
  uniform sampler2D uNh;
  uniform vec3 uC0, uC1, uC2, uC3;
  uniform float uHe, uT, uMo, uHat;
  // 0: mực tối, 0.35: màu phụ, 0.68: màu chính, 1: lõi sáng
  vec3 dai(float k) {
    k = clamp(uHe < 0.5 ? k * 0.84 : k, 0.0, 1.0);
    vec3 c = mix(uC0, uC1, smoothstep(0.0, 0.36, k));
    c = mix(c, uC2, smoothstep(0.3, 0.68, k));
    return mix(c, uC3, smoothstep(0.66, 1.0, k));
  }
  vec4 nh(vec2 p) { return texture2D(uNh, p); }
`;

export function mauHe(ctx) {
  const p = ctx.palette;
  const s = (c) => c.clone().convertLinearToSRGB();
  return [s(p.dark), s(p.secondary), s(p.primary), s(p.glow)];
}

export function chat(ctx, vs, fs, u = {}, o = {}) {
  const [c0, c1, c2, c3] = ctx.mau || (ctx.mau = mauHe(ctx));
  const uniforms = {
    uNh: { value: anhNhieu() },
    uC0: { value: c0 },
    uC1: { value: c1 },
    uC2: { value: c2 },
    uC3: { value: c3 },
    uHe: { value: HE[ctx.element] ?? 0 },
    uT: { value: 0 },
    uMo: { value: 1 },
    uHat: { value: Math.random() },
  };
  for (const [k, v] of Object.entries(u)) uniforms[k] = { value: v };
  return new THREE.ShaderMaterial({
    vertexShader: MEM + DAU_VERT + vs,
    fragmentShader: MEM + DAU_FRAG + fs,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    ...o,
  });
}

function dat(ctx, geo, mat, thu = 5) {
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

// ---------------------------------------------------------------- 1. Vệt lưỡi: dải lụa bám đúng đường lưỡi thật đi qua
const VET_VERT = /* glsl */ `
  attribute vec3 aNgoai;
  attribute vec4 aPh; // x: 0 mép trong, 1 mép ngoài; y: lúc sinh; z: quãng đường; w: độ mở đầu nét
  uniform float uSong, uNang, uHep;
  varying vec4 vP;
  void main() {
    float t = max(0.0, (uT - aPh.y) / uSong);
    vec3 trong = mix(position, aNgoai, clamp(1.0 - aPh.w + uHep * smoothstep(0.0, 1.0, t), 0.0, 0.94));
    vec3 p = mix(trong, aNgoai, aPh.x);
    p.y += uNang * t * t * (1.25 - aPh.x);
    vP = vec4(aPh.x, t, aPh.z, aPh.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const VET_FRAG = /* glsl */ `
  varying vec4 vP;
  uniform float uLoi;
  void main() {
    float v = vP.x, t = vP.y, s = vP.z, e = 1.0 - v;
    if (t > 1.35) discard;
    vec4 may = nh(vec2(s * 0.12 - uT * 0.3, v * 0.42 + uHat));
    vec4 but = nh(vec2(s * 0.035 + uHat, v * 0.62 + uHat));
    vec4 gan = nh(vec2(s * 0.17 - uT * 0.55, v * 0.4 - uT * 0.35 + uHat));
    float n = mix(but.a, may.r, 0.4);
    float k = 1.04 - e * 0.98 - t * 0.5;
    float loi = exp(-pow((e - 0.055) / 0.045, 2.0)) * uLoi;
    float them = 0.0;
    if (uHe < 0.5) {
      n = but.a;
      them = pow(nh(vec2(s * 0.02, v * 1.7 + uHat)).a, 5.0) * 1.1 * (1.0 - t);
      k -= 0.1;
      loi += 0.6 * exp(-pow((e - 0.2) / 0.018, 2.0));
    } else if (uHe < 1.5) {
      float st = abs(sin(v * 9.0 + sin(s * 1.9 + uHat * 6.0) * 1.2 + may.r * 3.2));
      them = pow(1.0 - st, 5.0) * 0.95 * (1.0 - t * 0.6);
      n = mix(n, st, 0.3);
    } else if (uHe < 2.5) {
      float ca = 1.0 - smoothstep(0.03, 0.2, nh(vec2(s * 0.13 - uT * 0.2, v * 0.33 + uHat)).g);
      them = ca * 0.6;
      n = mix(may.r, but.a, 0.45) + ca * 0.12;
      loi += smoothstep(0.62, 0.8, gan.b) * smoothstep(0.3, 0.0, e) * 0.7;
    } else if (uHe < 3.5) {
      n = mix(gan.b, may.r, 0.35);
      k += (gan.b - 0.42) * 0.75;
      e += (may.r - 0.5) * 0.12;
    } else {
      float vo = smoothstep(0.04, 0.24, nh(vec2(s * 0.14, v * 0.3 + uHat)).g);
      n = mix(vo * 0.9, but.a, 0.45);
      k = k * 0.86 + (vo - 0.5) * 0.22;
    }
    float cat = t * 1.15 + e * 0.42 - 0.34;
    float a = smoothstep(cat, cat + 0.2, n) * smoothstep(0.0, 0.025, e) * smoothstep(0.0, 0.16, v) * uMo;
    float mui = smoothstep(0.14, 0.0, t);
    k = clamp(k + (n - 0.5) * 0.5 + mui * 0.3, 0.0, 1.0);
    vec3 rgb = dai(k) * a + mix(uC3, vec3(1.0), 0.35) * (loi * (1.0 - t * 0.7) + them * k + mui * 0.35) * a;
    gl_FragColor = vec4(rgb, a * mix(0.92, 0.3, k));
  }
`;

// tam: kéo mép ngoài ra tới đúng tầm trúng đòn (mét). truc: 'ngang' quét quanh thân, 'doc' bổ dọc qua đầu.
export function taoVetLuoi(ctx, { song = 0.32, tam = 0, truc = 'ngang', nang = null, hep = 0.8, loi = 1, trong = 0, muc = 200 } = {}) {
  const geo = new THREE.BufferGeometry();
  const P = new Float32Array(muc * 6);
  const Q = new Float32Array(muc * 6);
  const H = new Float32Array(muc * 8);
  const idx = new Uint16Array((muc - 1) * 6);
  for (let i = 0; i < muc - 1; i++) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const aP = new THREE.BufferAttribute(P, 3);
  const aQ = new THREE.BufferAttribute(Q, 3);
  const aH = new THREE.BufferAttribute(H, 4);
  geo.setAttribute('position', aP);
  geo.setAttribute('aNgoai', aQ);
  geo.setAttribute('aPh', aH);
  geo.setDrawRange(0, 0);
  const bay = { hoa: 0.42, moc: 0.16, thuy: -0.2, kim: 0, tho: -0.12 }[ctx.element] ?? 0;
  const k = dat(ctx, geo, chat(ctx, VET_VERT, VET_FRAG, { uSong: song, uNang: nang ?? bay, uHep: hep, uLoi: loi }), 6);
  const [a0, b0, a1, b1, g, g0, u0, u1, x, y] = Array.from({ length: 10 }, () => new THREE.Vector3());
  let n = 0;
  let duong = 0;
  let co = false;
  const dauRa = new THREE.Vector3();

  const ghi = (a, b, t, mo) => {
    if (n >= muc) return;
    a.toArray(P, n * 6);
    a.toArray(P, n * 6 + 3);
    b.toArray(Q, n * 6);
    b.toArray(Q, n * 6 + 3);
    H.set([0, t, duong, mo, 1, t, duong, mo], n * 8);
    n++;
  };
  const cung = (out, p, q, t) => {
    // nội suy theo cung quanh trục người: góc và tầm đổi đều, không cắt thẳng dây cung
    u0.subVectors(p, g0);
    u1.subVectors(q, g);
    const l0 = u0.length() || 1e-4;
    const l1 = u1.length() || 1e-4;
    u0.divideScalar(l0);
    u1.divideScalar(l1);
    const goc = u0.angleTo(u1);
    if (goc > 1e-3 && goc < 3.1) {
      const s = Math.sin(goc);
      u0.multiplyScalar(Math.sin((1 - t) * goc) / s).addScaledVector(u1, Math.sin(t * goc) / s);
    } else u0.lerp(u1, t).normalize();
    return out.copy(g0).lerp(g, t).addScaledVector(u0, l0 + (l1 - l0) * t);
  };

  return {
    ...k,
    dau: dauRa,
    get soDiem() {
      return n;
    },
    // Gọi mỗi khung lúc lưỡi đang quét
    lay(now, dt, mo = 1) {
      if (!ctx.sampleBlade || !ctx.sampleBlade(a1, b1)) return false;
      if (ctx.getOrigin) ctx.getOrigin(g);
      else g.copy(ctx.origin);
      dauRa.copy(a1).lerp(b1, 0.78);
      if (truc === 'ngang') {
        g.y = (a1.y + b1.y) * 0.5;
        if (tam > 0) {
          x.subVectors(b1, g).setY(0);
          const l = x.length() || 1e-4;
          if (l < tam) b1.addScaledVector(x.divideScalar(l), tam - l);
        }
      } else {
        g.y += 1.05;
        if (tam > 0) {
          x.subVectors(b1, g);
          const l = x.length() || 1e-4;
          if (l < tam) b1.addScaledVector(x.divideScalar(l), tam - l);
        }
      }
      if (trong) a1.lerp(b1, trong);
      if (!co) {
        co = true;
        g0.copy(g);
        ghi(a1, b1, now, mo * 0.15);
      } else {
        const goc = x.subVectors(b0, g0).angleTo(y.subVectors(b1, g));
        const lan = Math.max(1, Math.min(12, Math.ceil(goc / 0.09)));
        const buoc = b0.distanceTo(b1) / lan;
        for (let i = 1; i <= lan; i++) {
          const t = i / lan;
          duong += buoc;
          cung(x, a0, a1, t);
          cung(y, b0, b1, t);
          ghi(x, y, now - dt * (1 - t), Math.min(1, mo * (0.25 + duong * 0.9)));
        }
      }
      a0.copy(a1);
      b0.copy(b1);
      g0.copy(g);
      geo.setDrawRange(0, Math.max(0, n - 1) * 6);
      aP.needsUpdate = aQ.needsUpdate = aH.needsUpdate = true;
      return true;
    },
    nhip(now) {
      k.u.uT.value = now;
    },
  };
}

// ---------------------------------------------------------------- 2. Hạt: tia kim, lá, giọt nước, tàn lửa, vụn đá, khói, tia chớp sao
export const HAT = { tia: 0, la: 1, giot: 2, tan: 3, vun: 4, khoi: 5, sao: 6 };
export const HAT_HE = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
const HAT_VERT = /* glsl */ `
  attribute vec4 aVi, aVan; // vị trí + lúc sinh, vận tốc + đời
  attribute vec4 aKieu;     // cỡ, loại, số riêng, kéo dài
  attribute vec2 aLuc;      // rơi, cản gió
  uniform float uSan;
  varying vec2 vQ;
  varying vec4 vK; // loại, tuổi 0..1, số riêng, sáng
  void main() {
    float t = uT - aVi.w;
    float u = t / aVan.w;
    if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float c = max(aLuc.y, 0.01);
    float ex = exp(-c * t);
    vec3 p = aVi.xyz + aVan.xyz * (1.0 - ex) / c;
    p.y += 0.5 * aLuc.x * t * t;
    vec3 v = aVan.xyz * ex + vec3(0.0, aLuc.x * t, 0.0);
    float ky = aKieu.y;
    if (p.y < uSan) { p.y = uSan + 0.01; v *= 0.05; }
    vec3 g = (viewMatrix * vec4(p, 1.0)).xyz;
    vec2 d = (viewMatrix * vec4(v, 0.0)).xy;
    float l = length(d);
    float a = aKieu.z * 6.283 + t * (aKieu.z - 0.5) * (ky > 4.5 ? 1.6 : 11.0);
    vec2 tr = (aKieu.w > 0.0 && l > 0.05) ? d / l : vec2(cos(a), sin(a));
    float co = aKieu.x;
    if (ky > 4.5 && ky < 5.5) co *= 0.55 + 1.25 * sqrt(u);
    else if (ky > 5.5) co *= 0.45 + 0.75 * sqrt(u);
    else co *= 1.0 - u * u;
    vec2 q = position.xy;
    float dai = 1.0 + aKieu.w * l;
    float lat = ky > 0.5 && ky < 1.5 ? 0.45 + 0.55 * abs(cos(t * 7.0 + aKieu.z * 9.0)) : 1.0;
    g.xy += tr * q.y * co * dai + vec2(-tr.y, tr.x) * q.x * co * lat;
    vQ = q * 2.0;
    vK = vec4(ky, u, aKieu.z, 1.0);
    gl_Position = projectionMatrix * vec4(g, 1.0);
  }
`;
const HAT_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying vec4 vK;
  uniform vec3 uBui;
  void main() {
    float ky = vK.x, u = vK.y, r = length(vQ);
    float a = 0.0, phu = 1.0;
    vec3 c = vec3(0.0);
    if (ky < 0.5) {
      a = smoothstep(1.0 - abs(vQ.y), 0.0, abs(vQ.x) * 2.4);
      c = mix(dai(1.0 - u * 0.5), vec3(1.0), smoothstep(0.3, 0.0, abs(vQ.x)) * (1.0 - u) * 0.7);
      a *= 1.0 - u * u; phu = 0.25;
    } else if (ky < 1.5) {
      float w = 0.52 * (1.0 - vQ.y * vQ.y) * (1.0 - 0.35 * vQ.y);
      a = smoothstep(0.0, 0.12, w - abs(vQ.x));
      float gan = smoothstep(0.07, 0.02, abs(vQ.x));
      c = mix(dai(0.42 + 0.3 * step(0.0, vQ.x) + vK.z * 0.12), uC3, gan * 0.6);
      a *= smoothstep(1.0, 0.75, u); phu = 0.95;
    } else if (ky < 2.5) {
      a = smoothstep(1.0, 0.72, r);
      float vien = smoothstep(0.45, 0.95, r);
      c = mix(uC2 * 0.75, uC3, vien * 0.6) + vec3(1.0) * smoothstep(0.34, 0.1, length(vQ - vec2(-0.3, 0.35)));
      a *= smoothstep(1.0, 0.7, u); phu = 0.55;
    } else if (ky < 3.5) {
      a = pow(max(0.0, 1.0 - r), 1.4);
      c = dai(1.05 - u * 0.75 + (1.0 - r) * 0.25) * 1.5;
      a *= 1.0 - u * u; phu = 0.12;
    } else if (ky < 4.5) {
      float g = atan(vQ.y, vQ.x) + vK.z * 6.0;
      float b = 0.72 + 0.2 * cos(g * 3.0 + vK.z * 4.0) + 0.1 * cos(g * 5.0);
      a = smoothstep(b, b - 0.1, r);
      c = mix(uC0 * 1.6 + 0.05, mix(uC1, vec3(0.62, 0.5, 0.38), 0.35), smoothstep(-0.7, 0.7, vQ.y - vQ.x * 0.5));
      c = mix(c, uC3, smoothstep(0.25, 0.0, u) * 0.55);
      a *= smoothstep(1.0, 0.8, u); phu = 1.0;
    } else if (ky < 5.5) {
      vec4 n = nh(vQ * 0.21 + vK.z * 3.7);
      float d = 1.0 - r + (n.r - 0.55) * 1.15;
      a = smoothstep(0.12 + u * 0.55, 0.6 + u * 0.4, d) * smoothstep(1.0, 0.6, r) * (1.0 - u) * 0.5;
      c = mix(uBui * 0.55, uBui, smoothstep(-0.5, 0.8, vQ.y + (n.r - 0.5)));
      c = mix(c, uC2, smoothstep(0.16, 0.0, u) * 0.45); phu = 1.0;
    } else {
      float g = atan(vQ.y, vQ.x);
      float tia = nh(vec2(g * 0.159 * 2.0 + vK.z, vK.z)).a;
      float d = r / (0.35 + 0.65 * smoothstep(0.35, 0.95, tia));
      a = smoothstep(1.0, 0.15, d) * (1.0 - u) * (1.0 - u);
      c = mix(uC2, vec3(1.0), smoothstep(0.7, 0.1, d) * (1.0 - u)) * 1.25; phu = 0.1;
    }
    a *= uMo;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a * phu);
  }
`;
const BUI = { kim: '#b9a77c', moc: '#7f9a78', thuy: '#b9d6e6', hoa: '#5a4038', tho: '#a58260' };
const KHO = new THREE.PlaneGeometry(1, 1);

export function taoHat(ctx, so, { san = -1e3 } = {}) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = KHO.index.clone();
  geo.setAttribute('position', KHO.attributes.position.clone());
  const mk = (n) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(so * n), n);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const [aVi, aVan, aKieu, aLuc] = [mk(4), mk(4), mk(4), mk(2)];
  for (let i = 0; i < so; i++) {
    aVi.array[i * 4 + 3] = -99;
    aVan.array[i * 4 + 3] = 0.01;
  }
  geo.setAttribute('aVi', aVi);
  geo.setAttribute('aVan', aVan);
  geo.setAttribute('aKieu', aKieu);
  geo.setAttribute('aLuc', aLuc);
  geo.instanceCount = so;
  const k = dat(ctx, geo, chat(ctx, HAT_VERT, HAT_FRAG, { uSan: san, uBui: new THREE.Color(BUI[ctx.element] || BUI.kim).convertLinearToSRGB() }), 8);
  let i = 0;
  let het = 0;
  return {
    ...k,
    phun(now, p, v, { doi = 0.5, co = 0.1, kieu = HAT_HE[ctx.element] ?? 0, keo = 0, roi = 0, can = 1.5 } = {}) {
      aVi.array.set([p.x, p.y, p.z, now], i * 4);
      aVan.array.set([v.x, v.y, v.z, doi], i * 4);
      aKieu.array.set([co, kieu, Math.random(), keo], i * 4);
      aLuc.array.set([roi, can], i * 2);
      het = Math.max(het, now + doi);
      i = (i + 1) % so;
      aVi.needsUpdate = aVan.needsUpdate = aKieu.needsUpdate = aLuc.needsUpdate = true;
    },
    nhip(now) {
      k.u.uT.value = now;
    },
    xong: (now) => now >= het,
  };
}

// Kiểu bay riêng của mỗi hành cho hạt văng theo lưỡi
export const BAY = {
  kim: { doi: 0.3, co: 0.055, keo: 0.55, roi: -3, can: 2.4 },
  moc: { doi: 0.75, co: 0.15, keo: 0, roi: -0.9, can: 2.6 },
  thuy: { doi: 0.5, co: 0.085, keo: 0.05, roi: -9, can: 0.6 },
  hoa: { doi: 0.6, co: 0.14, keo: 0.06, roi: 2.2, can: 2.6 },
  tho: { doi: 0.6, co: 0.1, keo: 0, roi: -10, can: 0.5 },
};

// ---------------------------------------------------------------- 3. Mặt đất: hố lún, vết nứt sáng, vòng chấn, mặt trời Đông Sơn thoáng hiện
const DAT_VERT = /* glsl */ `
  attribute vec2 aQ;
  varying vec2 vQ;
  void main() { vQ = aQ; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
const DAT_FRAG = /* glsl */ `
  varying vec2 vQ; // x ngang, y dọc theo hướng bổ, mét
  uniform float uR, uDai, uNo, uChay, uNong, uVong, uSao;
  void main() {
    float r = length(vQ);
    float g = atan(vQ.x, vQ.y);
    vec2 w = vQ + (nh(vQ * 0.09 + uHat).rb - 0.5) * 0.55;
    vec4 n1 = nh(w * 0.13 + uHat);
    vec4 n2 = nh(w * 0.31 + uHat * 2.0);
    // Vết nứt tỏa quanh hố
    float mep = uR * uNo * (0.72 + 0.5 * nh(vec2(g * 0.3183 * 1.5 + uHat, 0.3)).a);
    float ngoai = smoothstep(mep, mep * 0.62, r);
    float be = mix(0.13, 0.025, clamp(r / max(uR, 0.01), 0.0, 1.0));
    float nut = smoothstep(be, be * 0.25, n1.g) * ngoai;
    nut = max(nut, smoothstep(be * 0.7, 0.0, n2.g) * ngoai * 0.55 * smoothstep(0.15, 0.6, r));
    // Khe xẻ thẳng về phía trước
    float z = vQ.y;
    float cong = (nh(vec2(z * 0.16 + uHat, uHat)).r - 0.5) * 0.7 * smoothstep(0.0, 1.0, z) + (nh(vec2(z * 0.6, uHat)).r - 0.5) * 0.16;
    float dauKhe = uDai * uChay;
    float rong = 0.3 * smoothstep(dauKhe, dauKhe - 1.3, z) * smoothstep(-0.5, 0.35, z) * (0.65 + 0.7 * nh(vec2(z * 0.4, uHat + 0.5)).r);
    float dx = abs(vQ.x - cong);
    float khe = uDai > 0.0 ? smoothstep(rong, rong * 0.55, dx) * step(0.001, rong) : 0.0;
    float vien = uDai > 0.0 ? smoothstep(rong + 0.42, rong, dx) * step(0.02, rong) : 0.0;
    float ho = smoothstep(uR * 0.42 * uNo, 0.0, r);
    float tat = max(nut, khe);
    // Năng lượng chảy trong khe: nóng rồi nguội dần
    float chay = 0.55 + 0.75 * nh(vec2(vQ.x * 0.25, vQ.y * 0.2 - uT * 0.35)).b;
    float nong = uNong * chay;
    vec3 rgb = vec3(0.0);
    float a = 0.0;
    float nen = clamp(ho * 0.62 + vien * 0.5 + smoothstep(be * 3.2, be, n1.g) * ngoai * 0.42, 0.0, 0.78) * uMo;
    rgb += uC0 * 0.5 * nen; a = nen;
    float sang = tat * uMo;
    vec3 ruot = mix(uC0 * 0.6, dai(0.45 + nong * 0.6), clamp(nong * 1.5, 0.0, 1.0));
    rgb = mix(rgb, ruot, sang); a = max(a, sang * 0.96);
    rgb += uC2 * (vien * 0.55 + nut * 0.25 + ho * 0.35) * nong * uMo * 0.8;
    // Vòng chấn quét ra
    if (uVong > 0.0 && uVong < 1.0) {
      float R = uR * 1.55 * (1.0 - pow(1.0 - uVong, 2.2));
      float but = nh(vec2(g * 0.3183 + uHat, (r - R) * 0.35)).a;
      float day = mix(0.75, 0.22, uVong);
      float v = smoothstep(day, 0.0, R - r) * smoothstep(-0.05, 0.03, R - r) * smoothstep(uVong * 0.95 - 0.1, uVong * 0.95 + 0.25, but + 0.25);
      v *= 1.0 - uVong * uVong;
      rgb = mix(rgb, dai(1.0 - (R - r) / day * 0.8), v * 0.85) + uC3 * v * smoothstep(0.12, 0.0, R - r) * 0.7;
      a = max(a, v * 0.6);
    }
    // Mặt trời trống đồng 14 tia, lóe lên rồi tan
    if (uSao > 0.0) {
      float rr = r / (uR * 0.6);
      float tia = smoothstep(0.02, -0.02, rr - mix(0.3, 0.92, pow(abs(cos(g * 7.0)), 2.5)));
      float vong = smoothstep(0.035, 0.015, abs(rr - 1.08)) + smoothstep(0.03, 0.012, abs(rr - 1.24)) * step(0.2, cos(g * 48.0) + 0.6);
      float s = (tia * smoothstep(0.1, 0.6, rr + 0.35) + vong) * uSao;
      rgb += mix(uC2, uC3, 0.6) * s; a = max(a, s * 0.25);
    }
    if (a < 0.004 && dot(rgb, rgb) < 0.0001) discard;
    gl_FragColor = vec4(rgb, a);
  }
`;
export function taoDat(ctx, { tam, huong, R = 2.6, dai = 0 }) {
  const le = R * 1.65;
  const [x0, x1, z0, z1] = [-le, le, -le, Math.max(le, dai + 0.6)];
  const nx = 18;
  const nz = Math.round((nx * (z1 - z0)) / (x1 - x0));
  const P = new Float32Array((nx + 1) * (nz + 1) * 3);
  const Q = new Float32Array((nx + 1) * (nz + 1) * 2);
  const idx = [];
  const y0 = ctx.getGroundY ? ctx.getGroundY(tam.x, tam.z) : tam.y;
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      const a = x0 + ((x1 - x0) * i) / nx;
      const b = z0 + ((z1 - z0) * j) / nz;
      const x = tam.x + huong.x * b + huong.z * a;
      const z = tam.z + huong.z * b - huong.x * a;
      const y = ctx.getGroundY ? ctx.getGroundY(x, z) : y0;
      P.set([x, (Math.abs(y - y0) > 1.2 ? y0 : y) + 0.045, z], k * 3);
      Q.set([a, b], k * 2);
      if (i < nx && j < nz) idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('aQ', new THREE.BufferAttribute(Q, 2));
  geo.setIndex(idx);
  const mat = chat(ctx, DAT_VERT, DAT_FRAG, { uR: R, uDai: dai, uNo: 0, uChay: 0, uNong: 1, uVong: 0, uSao: 0 });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -3;
  mat.polygonOffsetUnits = -3;
  return dat(ctx, geo, mat, 2);
}

// ---------------------------------------------------------------- 4. Khối đá, tinh thể: mọc từ đất hoặc văng theo cung, có mặt vát và ánh sáng thật
const DA_VERT = /* glsl */ `
  attribute vec3 aGoc, aHuong, aDangCo; // chỗ mọc, hướng nghiêng hoặc vận tốc, cỡ (ngang, cao, số riêng)
  attribute vec2 aGio;                  // lúc bắt đầu, thời gian sống
  uniform float uBay;                   // 0: mọc từ đất, 1: văng
  varying vec3 vN, vL;
  varying vec2 vS;
  mat3 quay(vec3 k, float a) {
    float c = cos(a), s = sin(a), t = 1.0 - c;
    return mat3(t*k.x*k.x+c, t*k.x*k.y+s*k.z, t*k.x*k.z-s*k.y, t*k.x*k.y-s*k.z, t*k.y*k.y+c, t*k.y*k.z+s*k.x, t*k.x*k.z+s*k.y, t*k.y*k.z-s*k.x, t*k.z*k.z+c);
  }
  void main() {
    float t = uT - aGio.x;
    float u = t / aGio.y;
    if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 p = position, n = normal, g = aGoc;
    float s = aDangCo.z;
    if (uBay > 0.5) {
      vec3 truc = normalize(vec3(s - 0.5, fract(s * 7.0) - 0.3, fract(s * 13.0) - 0.5));
      mat3 R = quay(truc, t * (6.0 + s * 9.0) + s * 6.0);
      p = R * (p * vec3(aDangCo.x, aDangCo.y, aDangCo.x * (0.7 + 0.5 * fract(s * 5.0))));
      n = R * n;
      g += aHuong * t + vec3(0.0, -5.6 * t * t, 0.0);
      float nay = aGoc.y - 0.02;
      if (g.y < nay) g.y = nay;
      p *= smoothstep(1.0, 0.75, u);
    } else {
      float moc = 1.0 - pow(1.0 - clamp(t / 0.11, 0.0, 1.0), 3.0);
      moc *= 1.0 + 0.16 * sin(clamp(t / 0.22, 0.0, 1.0) * 3.1416);
      float lun = smoothstep(0.68, 1.0, u);
      mat3 X = quay(vec3(0.0, 1.0, 0.0), s * 6.283);
      p = X * p; n = X * n;
      p *= vec3(aDangCo.x, aDangCo.y, aDangCo.x);
      vec3 len = normalize(aHuong);
      vec3 ngang = normalize(cross(vec3(0.0, 0.0, 1.0), len));
      mat3 T = mat3(ngang, len, cross(ngang, len));
      p = T * p; n = T * n;
      p += len * aDangCo.y * (moc - 1.0 - lun * 1.05);
    }
    vN = n; vL = position; vS = vec2(s, u);
    gl_Position = projectionMatrix * viewMatrix * vec4(g + p, 1.0);
  }
`;
const DA_FRAG = /* glsl */ `
  varying vec3 vN, vL;
  varying vec2 vS;
  uniform float uBay;
  void main() {
    vec3 n = normalize(vN);
    float den = 0.5 + 0.5 * dot(n, normalize(vec3(0.45, 0.8, 0.35)));
    float cao = clamp(vL.y, 0.0, 1.0);
    vec2 q = vec2(vL.x + vL.z, vL.y) * 0.4 + vS.x * 3.0;
    vec4 h = nh(q);
    float nut = smoothstep(0.1, 0.02, h.g);
    float nguoi = smoothstep(0.0, 0.7, vS.y);
    vec3 c;
    if (uHe < 0.5) {
      c = mix(uC0 * 1.3, uC1 * 1.05, smoothstep(0.1, 0.65, den)) + uC2 * pow(den, 3.0) * 0.55 + vec3(1.0, 0.93, 0.74) * pow(den, 14.0) * 0.8 + uC3 * nut * 0.22;
    } else if (uHe < 1.5) {
      float dot1 = smoothstep(0.05, 0.0, abs(fract(vL.y * 3.0 + vS.x) - 0.5) - 0.42);
      c = mix(uC0 * 1.5, uC1 * 1.1, den) + uC2 * (0.35 * cao + 0.3 * pow(den, 4.0)) + uC3 * nut * 0.3 - dot1 * 0.05;
    } else if (uHe < 2.5) {
      c = mix(uC1 * 0.7, uC2, den * 0.8 + cao * 0.35) + vec3(0.85, 0.97, 1.0) * pow(den, 5.0) * 0.8 + uC3 * nut * 0.45;
    } else if (uHe < 3.5) {
      c = mix(vec3(0.07, 0.045, 0.045), vec3(0.34, 0.2, 0.17), den);
      c += mix(uC2, uC3, 0.55 + 0.45 * h.r) * nut * (1.7 - nguoi * 1.5) + uC2 * (1.0 - cao) * 0.75 * (1.0 - nguoi);
    } else {
      c = mix(uC0 * 1.7 + 0.03, vec3(0.56, 0.38, 0.23), den * (0.7 + 0.45 * h.r));
      c += uC3 * nut * (0.55 - nguoi * 0.55) + uC2 * (1.0 - cao) * 0.3 * (1.0 - nguoi);
    }
    float bao = pow(1.0 - abs(n.y * 0.6 + 0.4 * den), 3.0);
    c += uC2 * bao * 0.18 + uC3 * smoothstep(0.12, 0.0, vS.y) * 0.45;
    gl_FragColor = vec4(c, 1.0);
  }
`;
let geoGai = null;
let geoDa = null;
function khoiGai() {
  if (geoGai) return geoGai;
  // Trụ năm cạnh vát nhọn, đỉnh lệch một bên
  const V = [];
  const vong = (r, y, l) => Array.from({ length: 5 }, (_, i) => new THREE.Vector3(Math.sin((i / 5) * 6.283 + l) * r * (i % 2 ? 0.86 : 1.08), y, Math.cos((i / 5) * 6.283 + l) * r));
  const a = vong(0.5, 0, 0);
  const b = vong(0.4, 0.55, 0.12);
  const dinh = new THREE.Vector3(0.1, 1, -0.05);
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    V.push(a[i], a[j], b[i], a[j], b[j], b[i], b[i], b[j], dinh);
  }
  geoGai = new THREE.BufferGeometry().setFromPoints(V);
  geoGai.computeVertexNormals();
  return geoGai;
}
function khoiDa() {
  if (geoDa) return geoDa;
  geoDa = new THREE.DodecahedronGeometry(0.5, 0).toNonIndexed();
  geoDa.computeVertexNormals();
  return geoDa;
}
// ds: [{ p, h, ngang, cao, luc, doi }]; bay: h là vận tốc
export function taoDa(ctx, ds, { bay = false } = {}) {
  const goc = bay ? khoiDa() : khoiGai();
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', goc.attributes.position.clone());
  geo.setAttribute('normal', goc.attributes.normal.clone());
  const n = ds.length;
  const A = [3, 3, 3, 2].map((k) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k));
  ds.forEach((o, i) => {
    A[0].array.set([o.p.x, o.p.y, o.p.z], i * 3);
    A[1].array.set([o.h.x, o.h.y, o.h.z], i * 3);
    A[2].array.set([o.ngang, o.cao, Math.random()], i * 3);
    A[3].array.set([o.luc, o.doi], i * 2);
  });
  ['aGoc', 'aHuong', 'aDangCo', 'aGio'].forEach((t, i) => geo.setAttribute(t, A[i]));
  geo.instanceCount = n;
  const k = dat(ctx, geo, chat(ctx, DA_VERT, DA_FRAG, { uBay: bay ? 1 : 0 }, { transparent: false, depthWrite: true, blending: THREE.NoBlending }), 0);
  return { ...k, nhip: (now) => (k.u.uT.value = now) };
}

// ---------------------------------------------------------------- 5. Cột khí: nét bút dựng đứng phụt lên từ khe nứt, luôn quay mặt về người xem
const COT_VERT = /* glsl */ `
  attribute vec4 aGoc;  // chân cột + lúc phụt
  attribute vec4 aCo;   // ngang, cao, đời, số riêng
  varying vec2 vQ;
  varying vec2 vS;
  void main() {
    float t = uT - aGoc.w;
    float u = t / aCo.z;
    if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 nhin = cameraPosition - aGoc.xyz; nhin.y = 0.0; nhin = normalize(nhin);
    vec3 ben = vec3(nhin.z, 0.0, -nhin.x);
    float len = 1.0 - pow(1.0 - min(1.0, u * 2.6), 3.0);
    vec2 q = vec2(position.x * 2.0, position.y + 0.5);
    vec3 p = aGoc.xyz + ben * q.x * aCo.x * (0.8 + 0.35 * u) + vec3(0.0, q.y * aCo.y * len - 0.08, 0.0);
    p += ben * (aCo.w - 0.5) * q.y * 0.5;
    vQ = q; vS = vec2(aCo.w, u);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const COT_FRAG = /* glsl */ `
  varying vec2 vQ, vS;
  void main() {
    float x = vQ.x, y = vQ.y, u = vS.y, h = vS.x * 7.0;
    vec4 a1 = nh(vec2(y * 0.16 - uT * 0.9, x * 0.24 + h));
    vec4 a2 = nh(vec2(x * 0.28 + h, y * 0.42 - uT * 1.5));
    float n = uHe < 0.5 ? a1.a : uHe < 1.5 ? mix(a1.a, a2.r, 0.4) : uHe < 2.5 ? mix(a2.r, a1.a, 0.5) : uHe < 3.5 ? mix(a2.b, a2.r, 0.4) : mix(a2.r, a1.a, 0.35);
    float be = (1.0 - y * 0.72) * (0.92 - 0.3 * u);
    float d = abs(x + (a2.r - 0.5) * 0.35 * y) / max(be, 0.02);
    float m = 1.0 - d - y * 0.32 - u * 0.85 + (n - 0.42) * 1.25;
    float a = smoothstep(0.02, 0.3, m) * smoothstep(0.0, 0.05, y) * smoothstep(1.0, 0.62, u) * uMo;
    float k = clamp(m * 0.85 + (1.0 - y) * 0.28 - u * 0.35, 0.0, 1.0);
    if (uHe > 3.5) k *= 0.78;
    vec3 c = dai(k) + uC3 * smoothstep(0.35, 0.0, d) * (1.0 - u) * 0.55;
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a * mix(0.85, 0.22, k));
  }
`;
// ds: [{ p, ngang, cao, luc, doi }]
export function taoCot(ctx, ds) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = KHO.index.clone();
  geo.setAttribute('position', KHO.attributes.position.clone());
  const A = [new THREE.InstancedBufferAttribute(new Float32Array(ds.length * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(ds.length * 4), 4)];
  ds.forEach((o, i) => {
    A[0].array.set([o.p.x, o.p.y, o.p.z, o.luc], i * 4);
    A[1].array.set([o.ngang, o.cao, o.doi, Math.random()], i * 4);
  });
  geo.setAttribute('aGoc', A[0]);
  geo.setAttribute('aCo', A[1]);
  geo.instanceCount = ds.length;
  const k = dat(ctx, geo, chat(ctx, COT_VERT, COT_FRAG), 7);
  return { ...k, nhip: (now) => (k.u.uT.value = now) };
}

// ---------------------------------------------------------------- 6. Vành khí: vòng bút lông vuông góc với một hướng, nở ra rồi rách tan
const VANH_VERT = /* glsl */ `
  attribute vec4 aGoc; // tâm + lúc nở
  attribute vec4 aTruc; // hướng + bán kính cuối
  attribute vec2 aDoi;  // đời, số riêng
  varying vec2 vQ, vS;
  void main() {
    float t = uT - aGoc.w;
    float u = t / aDoi.x;
    if (t < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 n = normalize(aTruc.xyz);
    vec3 a = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(n, vec3(0.0, 1.0, 0.0)));
    vec3 b = cross(n, a);
    float r = aTruc.w * (0.25 + 0.75 * (1.0 - pow(1.0 - u, 2.6)));
    vec3 p = aGoc.xyz + (a * position.x + b * position.y) * 2.0 * r;
    vQ = position.xy * 2.0; vS = vec2(aDoi.y, u);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const VANH_FRAG = /* glsl */ `
  varying vec2 vQ, vS;
  void main() {
    float r = length(vQ), u = vS.y;
    float g = atan(vQ.y, vQ.x) * 0.1592;
    float day = mix(0.5, 0.16, u);
    float e = (1.0 - r) / day;
    if (e < 0.0 || e > 1.0) discard;
    float n = nh(vec2(g + vS.x + uT * 0.15, e * 0.22 + vS.x)).a;
    n = mix(n, nh(vec2(g * 3.0, e * 0.3 - uT * 0.3)).r, uHe > 1.5 ? 0.5 : 0.2);
    float a = smoothstep(u * 1.05 + e * 0.35 - 0.2, u * 1.05 + e * 0.35 + 0.08, n) * smoothstep(0.0, 0.1, e) * uMo;
    float k = 1.05 - e * 0.8 - u * 0.35;
    vec3 c = dai(k) + uC3 * exp(-pow((e - 0.14) / 0.1, 2.0)) * (1.0 - u);
    gl_FragColor = vec4(c * a, a * mix(0.8, 0.25, clamp(k, 0.0, 1.0)));
  }
`;
// ds: [{ p, n, r, luc, doi }]
export function taoVanh(ctx, ds) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = KHO.index.clone();
  geo.setAttribute('position', KHO.attributes.position.clone());
  const A = [4, 4, 2].map((k) => new THREE.InstancedBufferAttribute(new Float32Array(ds.length * k), k));
  const ghi = (o, i) => {
    A[0].array.set([o.p.x, o.p.y, o.p.z, o.luc], i * 4);
    A[1].array.set([o.n.x, o.n.y, o.n.z, o.r], i * 4);
    A[2].array.set([o.doi, Math.random()], i * 2);
    A.forEach((a) => (a.needsUpdate = true));
  };
  ds.forEach(ghi);
  geo.setAttribute('aGoc', A[0]);
  geo.setAttribute('aTruc', A[1]);
  geo.setAttribute('aDoi', A[2]);
  geo.instanceCount = ds.length;
  const k = dat(ctx, geo, chat(ctx, VANH_VERT, VANH_FRAG), 7);
  return { ...k, ghi, nhip: (now) => (k.u.uT.value = now) };
}

export const rad = (d) => d * RAD;
export const ngauNhien = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------- 7. Mũi khí: lá giáo lớn bằng nét bút, chạy từ A tới B, luôn quay mặt rộng về người xem
const MUI_VERT = /* glsl */ `
  attribute vec2 aQ; // dọc 0..1, bên -1..1
  uniform vec3 uA, uB;
  uniform float uRong, uDau, uKieu;
  varying vec2 vQ;
  varying float vW;
  void main() {
    float u = aQ.x * uDau;
    vec3 d = uB - uA;
    vec3 p = uA + d * u;
    vec3 ben = normalize(cross(d, cameraPosition - p));
    // Kiểu 0: lá giáo (phình ở 2/3, nhọn hai đầu). Kiểu 1: luồng (đều, bóp nhẹ ở gốc)
    float s = u / max(uDau, 0.001);
    float w0 = pow(s, 0.75) * pow(max(0.0, 1.0 - s), 0.62) * 1.95;
    float w1 = smoothstep(0.0, 0.12, s) * (0.8 + 0.2 * sin(s * 9.0 - uT * 26.0)) * smoothstep(1.0, 0.86, s);
    float w = mix(w0, w1, uKieu);
    p += ben * aQ.y * uRong * w;
    vQ = vec2(u, aQ.y); vW = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const MUI_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying float vW;
  uniform float uTan, uDaiM, uKieu, uDau;
  void main() {
    float u = vQ.x, x = abs(vQ.y), m = u * uDaiM;
    vec4 a1 = nh(vec2(m * 0.06 - uT * 1.4, vQ.y * 0.36 * max(vW, 0.2) + uHat));
    vec4 a2 = nh(vec2(m * 0.16 - uT * 2.2, vQ.y * 0.28 + uHat));
    float n = uHe > 2.5 && uHe < 3.5 ? mix(a1.a, a2.b, 0.6) : mix(a1.a, a2.r, uHe < 0.5 ? 0.15 : 0.45);
    float duoi = 1.0 - u / max(uDau, 0.001);
    float cat = uTan * 1.25 + duoi * mix(0.75, 0.15, uKieu) + x * x * 0.42 - 0.32;
    float a = smoothstep(cat, cat + 0.2, n) * smoothstep(1.0, 0.94, x) * uMo;
    float song = exp(-pow(x / mix(0.075, 0.2, uKieu), 2.0));
    float mep = exp(-pow((x - 0.86) / 0.07, 2.0)) * (1.0 - uKieu);
    float k = 0.92 - x * 0.62 - uTan * 0.4 - duoi * 0.22 * (1.0 - uKieu) + (n - 0.5) * 0.55;
    vec3 c = dai(k) + mix(uC3, vec3(1.0), 0.45) * (song * (0.95 - uTan) + mep * 0.7 * (1.0 - uTan));
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a * mix(0.9, 0.3, clamp(k, 0.0, 1.0)));
  }
`;
function daiPhang(doan) {
  const geo = new THREE.BufferGeometry();
  const Q = new Float32Array((doan + 1) * 4);
  const idx = [];
  for (let i = 0; i <= doan; i++) {
    Q.set([i / doan, -1, i / doan, 1], i * 4);
    if (i < doan) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((doan + 1) * 6), 3));
  geo.setAttribute('aQ', new THREE.BufferAttribute(Q, 2));
  geo.setIndex(idx);
  return geo;
}
export function taoMui(ctx, { rong = 0.4, kieu = 0 } = {}) {
  const k = dat(ctx, daiPhang(28), chat(ctx, MUI_VERT, MUI_FRAG, { uA: new THREE.Vector3(), uB: new THREE.Vector3(0, 0, 1), uRong: rong, uDau: 0.001, uTan: 0, uDaiM: 1, uKieu: kieu }), 7);
  k.mesh.visible = false;
  return {
    ...k,
    dat(a, b) {
      k.u.uA.value.copy(a);
      k.u.uB.value.copy(b);
      k.u.uDaiM.value = a.distanceTo(b);
      k.mesh.visible = true;
    },
    // dau: đã phóng tới đâu 0..1; tan: đã rách tan tới đâu 0..1
    nhip(now, dau, tan) {
      k.u.uT.value = now;
      k.u.uDau.value = Math.max(0.001, dau);
      k.u.uTan.value = tan;
      if (tan >= 1) k.mesh.visible = false;
    },
  };
}

// ---------------------------------------------------------------- 8. Luồng xoắn: các dải lụa quấn quanh trục đòn, xoáy tới trước
const XOAN_VERT = /* glsl */ `
  attribute vec3 aQ; // dọc 0..1, bên -1..1, góc lệch của dải
  uniform vec3 uA, uB;
  uniform float uR, uVong, uQuay, uRong, uThon;
  varying vec2 vQ;
  void main() {
    vec3 d = uB - uA;
    float L = length(d);
    vec3 n = d / max(L, 1e-4);
    vec3 a = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(n, vec3(0.0, 1.0, 0.0)));
    vec3 b = cross(n, a);
    float u = aQ.x;
    float g = aQ.z + u * uVong * 6.283 - uT * uQuay;
    float r = uR * mix(1.0, pow(1.0 - u, 0.8), uThon) * smoothstep(0.0, 0.12, u);
    vec3 p = uA + d * u + (a * cos(g) + b * sin(g)) * r + n * aQ.y * uRong * (0.35 + 0.65 * sin(u * 3.1416));
    vQ = aQ.xy;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const XOAN_FRAG = /* glsl */ `
  varying vec2 vQ;
  uniform float uDau, uTan;
  void main() {
    float u = vQ.x, x = abs(vQ.y);
    if (u > uDau) discard;
    float n = nh(vec2(u * 0.7 - uT * 0.9, vQ.y * 0.22 + uHat)).a;
    float tre = (uDau - u) * 0.55;
    float cat = uTan * 1.2 + tre + x * 0.45 - 0.3;
    float a = smoothstep(cat, cat + 0.22, n) * smoothstep(1.0, 0.85, x) * uMo;
    float k = 1.0 - x * 0.7 - tre * 0.6 - uTan * 0.35;
    vec3 c = dai(k) + uC3 * exp(-x * x * 9.0) * 0.5 * (1.0 - uTan);
    if (a < 0.004) discard;
    gl_FragColor = vec4(c * a, a * mix(0.8, 0.25, clamp(k, 0.0, 1.0)));
  }
`;
export function taoXoan(ctx, { dai = 3, r = 0.34, vong = 1.6, quay = 22, rong = 0.16, thon = 1, doan = 40 } = {}) {
  const geo = new THREE.BufferGeometry();
  const Q = [];
  const idx = [];
  for (let h = 0; h < dai; h++) {
    for (let i = 0; i <= doan; i++) {
      const k = Q.length / 3;
      Q.push(i / doan, -1, (h / dai) * 6.283, i / doan, 1, (h / dai) * 6.283);
      if (i < doan) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Q.length), 3));
  geo.setAttribute('aQ', new THREE.BufferAttribute(new Float32Array(Q), 3));
  geo.setIndex(idx);
  const k = dat(ctx, geo, chat(ctx, XOAN_VERT, XOAN_FRAG, { uA: new THREE.Vector3(), uB: new THREE.Vector3(0, 0, 1), uR: r, uVong: vong, uQuay: quay, uRong: rong, uThon: thon, uDau: 0, uTan: 0 }), 7);
  k.mesh.visible = false;
  return {
    ...k,
    dat(a, b) {
      k.u.uA.value.copy(a);
      k.u.uB.value.copy(b);
      k.mesh.visible = true;
    },
    nhip(now, dau, tan) {
      k.u.uT.value = now;
      k.u.uDau.value = dau;
      k.u.uTan.value = tan;
      if (tan >= 1) k.mesh.visible = false;
    },
  };
}

// ---------------------------------------------------------------- 9. Chim Lạc: hình cắt đục xuyên thật (nhìn thấu qua khe lông, mắt, vòng tròn trống đồng), cánh vỗ được
let geoLac = null;
let vienLac = null;
function hinhLac() {
  if (geoLac) return;
  const S = (ds) => {
    const s = new THREE.Shape();
    ds.forEach(([x, y, cx, cy], i) => (i === 0 ? s.moveTo(x, y) : cx === undefined ? s.lineTo(x, y) : s.quadraticCurveTo(cx, cy, x, y)));
    s.closePath();
    return s;
  };
  const lo = (s, ds) => {
    const h = new THREE.Path();
    ds.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y)));
    h.closePath();
    s.holes.push(h);
  };
  const tron = (s, x, y, r) => {
    const h = new THREE.Path();
    h.absarc(x, y, r, 0, Math.PI * 2, true);
    s.holes.push(h);
  };
  const phan = [];
  for (const d of [1, -1]) {
    const M = (ds) => ds.map((p) => (p.length > 2 ? [p[0] * d, p[1], p[2] * d, p[3]] : [p[0] * d, p[1]]));
    // Cánh: vai vươn trước, sáu lông dài xòe răng cưa ở mép sau
    const canh = S(M([[0.09, 0.3], [0.62, 0.52, 0.32, 0.52], [1.62, 0.02, 1.2, 0.46], [1.34, -0.02], [1.42, -0.27], [1.13, -0.14], [1.16, -0.45], [0.91, -0.24], [0.89, -0.57], [0.68, -0.3], [0.62, -0.62], [0.45, -0.32], [0.36, -0.55], [0.24, -0.28], [0.09, -0.2]]));
    // Khe giữa các lông
    [[[0.36, 0.06], [0.42, 0.05], [0.5, -0.24], [0.46, -0.24]], [[0.55, 0.07], [0.62, 0.06], [0.72, -0.22], [0.67, -0.22]], [[0.75, 0.08], [0.82, 0.07], [0.95, -0.16], [0.9, -0.17]], [[0.95, 0.1], [1.02, 0.09], [1.18, -0.07], [1.13, -0.09]], [[1.13, 0.12], [1.2, 0.1], [1.38, 0.0], [1.33, -0.01]]].forEach((h) => lo(canh, M(h)));
    // Dải răng cưa và vòng tròn mặt trống trên vai cánh
    for (let i = 0; i < 5; i++) {
      const x = 0.5 + i * 0.165;
      const y = 0.37 - i * 0.028 - i * i * 0.011;
      lo(canh, M([[x - 0.055, y - 0.045], [x, y + 0.055], [x + 0.055, y - 0.06]]));
    }
    tron(canh, 0.25 * d, 0.24, 0.085);
    phan.push([canh, d]);
    const nhan = new THREE.Shape();
    nhan.absarc(0.25 * d, 0.24, 0.036, 0, Math.PI * 2);
    phan.push([nhan, d]);
    // Mào dài bay ngược ra sau
    phan.push([S(M([[0.03, 0.86], [0.34, 0.5, 0.24, 0.8], [0.28, 0.52], [0.05, 0.72, 0.18, 0.68]])), 0]);
  }
  // Mình: mỏ rất dài, cổ thon, đuôi xòe ba nấc
  const minh = S([[0, 1.5], [0.045, 0.98], [0.085, 0.84, 0.09, 0.92], [0.05, 0.62], [0.13, 0.3, 0.06, 0.42], [0.12, -0.15, 0.16, 0.05], [0.06, -0.42], [0.2, -0.86], [0.46, -1.3], [0.27, -1.2], [0.2, -1.42], [0.09, -1.24], [0, -1.5], [-0.09, -1.24], [-0.2, -1.42], [-0.27, -1.2], [-0.46, -1.3], [-0.2, -0.86], [-0.06, -0.42], [-0.12, -0.15], [-0.13, 0.3, -0.16, 0.05], [-0.05, 0.62, -0.06, 0.42], [-0.085, 0.84], [-0.045, 0.98, -0.09, 0.92]]);
  tron(minh, 0, 0.83, 0.036);
  lo(minh, [[0, 0.24], [0.06, 0.12], [0, 0.0], [-0.06, 0.12]]);
  lo(minh, [[0, -0.04], [0.045, -0.13], [0, -0.22], [-0.045, -0.13]]);
  for (const d of [1, -1]) {
    lo(minh, [[0.035 * d, -0.62], [0.075 * d, -0.62], [0.17 * d, -1.08], [0.11 * d, -1.1]]);
    lo(minh, [[0.13 * d, -0.8], [0.16 * d, -0.82], [0.31 * d, -1.12], [0.25 * d, -1.12]]);
  }
  phan.push([minh, 0]);
  const P = [];
  const F = [];
  const V = [];
  const VF = [];
  for (const [s, f] of phan) {
    const g = new THREE.ShapeGeometry(s, 5).toNonIndexed();
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      P.push(a[i], a[i + 1], 0);
      F.push(f);
    }
    g.dispose();
    const { shape, holes } = s.extractPoints(5);
    for (const v of [shape, ...holes]) {
      for (let i = 0; i < v.length; i++) {
        const b = v[(i + 1) % v.length];
        V.push(v[i].x, v[i].y, 0, b.x, b.y, 0);
        VF.push(f, f);
      }
    }
  }
  const mk = (p, f) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('aCanh', new THREE.Float32BufferAttribute(f, 1));
    return g;
  };
  geoLac = mk(P, F);
  vienLac = mk(V, VF);
}
const LAC_VERT = /* glsl */ `
  attribute float aCanh;
  uniform vec3 uTam, uToi, uLen;
  uniform float uCo, uVo;
  varying vec2 vQ;
  varying float vC;
  void main() {
    vec3 t = normalize(uToi);
    vec3 b = normalize(cross(uLen, t));
    vec3 l = cross(t, b);
    float x = position.x, z = 0.0;
    if (abs(aCanh) > 0.5) {
      float g = uVo * (0.55 + 0.45 * abs(position.x));
      float ax = abs(position.x) - 0.09;
      x = sign(position.x) * (0.09 + ax * cos(g)); z = ax * sin(g);
    }
    vQ = position.xy; vC = abs(aCanh);
    vec3 p = uTam + (b * x + t * position.y + l * z) * uCo;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const LAC_FRAG = /* glsl */ `
  varying vec2 vQ;
  varying float vC;
  uniform float uTan, uVien;
  void main() {
    float n = nh(vQ * 0.33 + uHat).r;
    float a = smoothstep(uTan * 1.2 - 0.15, uTan * 1.2 + 0.05, n + 0.12) * uMo;
    if (a < 0.01) discard;
    float dau = smoothstep(-1.4, 1.2, vQ.y);
    // Thân đồng đậm, nét khắc và viền sáng: khe đục nhìn xuyên xuống đất mới nổi rõ
    float k = 0.3 + 0.2 * dau + 0.26 * smoothstep(0.5, 1.6, abs(vQ.x)) * vC + (n - 0.5) * 0.3;
    vec3 c = uVien > 0.5 ? mix(uC3, vec3(1.0), 0.55) * 1.1 : dai(k);
    c += uC3 * smoothstep(0.12, 0.0, abs(n + 0.12 - uTan * 1.2)) * step(0.01, uTan);
    gl_FragColor = vec4(c * a, a * (uVien > 0.5 ? 0.9 : 0.94));
  }
`;
export function taoLac(ctx) {
  hinhLac();
  const u = { uTam: new THREE.Vector3(), uToi: new THREE.Vector3(0, 0, 1), uLen: new THREE.Vector3(0, 1, 0), uCo: 1, uVo: 0, uTan: 0 };
  const m1 = chat(ctx, LAC_VERT, LAC_FRAG, { ...u, uVien: 0 });
  const m2 = chat(ctx, LAC_VERT, LAC_FRAG, { ...u, uVien: 1 });
  for (const t of [...Object.keys(u), 'uHat', 'uT', 'uMo']) m2.uniforms[t] = m1.uniforms[t]; // hai lớp chung một bộ số
  const k = dat(ctx, geoLac.clone(), m1, 9);
  const line = new THREE.LineSegments(vienLac.clone(), m2);
  line.frustumCulled = false;
  line.renderOrder = 10;
  ctx.scene.add(line);
  k.mesh.visible = line.visible = false;
  return {
    u: k.u,
    nhip(now, { tam, toi, len, co, vo, tan }) {
      k.mesh.visible = line.visible = tan < 1;
      k.u.uT.value = now;
      k.u.uTam.value.copy(tam);
      k.u.uToi.value.copy(toi);
      if (len) k.u.uLen.value.copy(len);
      k.u.uCo.value = co;
      k.u.uVo.value = vo;
      k.u.uTan.value = tan;
    },
    dispose() {
      k.dispose();
      line.parent?.remove(line);
      line.geometry.dispose();
      m2.dispose();
    },
  };
}

// ---------------------------------------------------------------- 10. Hạt cườm thủy tinh, mã não: xâu thành chuỗi bay xoắn quanh trục, hết đà thì đứt dây văng ra
const CHAU_VERT = /* glsl */ `
  attribute vec4 aHatC; // thứ tự trong chuỗi, dải, số riêng, cỡ
  uniform vec3 uA, uB;
  uniform float uDauM, uGian, uR, uBuoc, uQuay, uDai, uTan, uCo;
  varying vec3 vN, vL, vNhin;
  varying float vS;
  void main() {
    vec3 d = uB - uA;
    float L = length(d);
    vec3 n = d / max(L, 1e-4);
    vec3 a = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(n, vec3(0.0, 1.0, 0.0)));
    vec3 b = cross(n, a);
    float s = uDauM - aHatC.x * uGian;
    float hien = step(0.0, s) * step(s, L + 0.001 + uTan * 9.0);
    s = min(s, L);
    float g = s * uBuoc + aHatC.y * 6.283 / uDai - uT * uQuay;
    float r = uR * smoothstep(0.0, 0.9, s) * (1.0 + 0.25 * sin(s * 1.7));
    vec3 ra = a * cos(g) + b * sin(g);
    vec3 c = uA + n * s + ra * r;
    float t2 = uTan * uTan;
    c += (ra * (0.9 + aHatC.z) + n * (aHatC.z - 0.4) * 1.4 + vec3(0.0, 1.1 * fract(aHatC.z * 7.0), 0.0)) * uTan * 1.1 - vec3(0.0, 1.6 * t2, 0.0);
    float co = aHatC.w * uCo * hien * (1.0 - smoothstep(0.45, 1.0, uTan)) * smoothstep(0.0, 0.5, s + 0.05);
    float x = uT * (5.0 + aHatC.z * 6.0) + aHatC.z * 6.0;
    mat3 R = mat3(cos(x), 0.0, -sin(x), 0.0, 1.0, 0.0, sin(x), 0.0, cos(x));
    vN = R * normal; vL = position; vS = aHatC.z;
    vec3 p = c + R * position * co;
    vNhin = normalize(cameraPosition - p);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const CHAU_FRAG = /* glsl */ `
  varying vec3 vN, vL, vNhin;
  varying float vS;
  void main() {
    vec3 n = normalize(vN);
    float vien = 1.0 - max(0.0, dot(n, vNhin));
    vec4 h = nh(vL.xy * 0.35 + vS * 5.0);
    float van = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(vL.y * 9.0 + h.r * 7.0 + vS * 20.0));
    vec3 c = mix(uC1 * 1.05, uC2, van * 0.75 + 0.15);
    c = mix(c, uC3, step(0.8, fract(vS * 3.0)) * 0.6);
    c *= 0.62 + 0.5 * max(0.0, n.y);
    c += uC3 * pow(vien, 2.2) * 0.95;
    c += vec3(1.0) * pow(max(0.0, dot(n, normalize(vNhin + vec3(0.3, 0.9, 0.2)))), 38.0);
    gl_FragColor = vec4(c, 1.0);
  }
`;
let geoHat = null;
export function taoChau(ctx, { so = 26, dai = 1, r = 0.34, buoc = 1.5, quay = 9, gian = 0.26, co = 0.105 } = {}) {
  geoHat ||= new THREE.SphereGeometry(1, 12, 9);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = geoHat.index.clone();
  geo.setAttribute('position', geoHat.attributes.position.clone());
  geo.setAttribute('normal', geoHat.attributes.normal.clone());
  const A = new Float32Array(so * dai * 4);
  for (let d = 0; d < dai; d++) for (let i = 0; i < so; i++) A.set([i, d, Math.random(), i % 5 === 0 ? 1.45 : i % 5 === 2 ? 0.75 : 1], (d * so + i) * 4);
  geo.setAttribute('aHatC', new THREE.InstancedBufferAttribute(A, 4));
  geo.instanceCount = so * dai;
  const k = dat(ctx, geo, chat(ctx, CHAU_VERT, CHAU_FRAG, { uA: new THREE.Vector3(), uB: new THREE.Vector3(0, 0, 1), uDauM: 0, uGian: gian, uR: r, uBuoc: buoc, uQuay: quay, uDai: dai, uTan: 0, uCo: co }, { transparent: false, depthWrite: true, blending: THREE.NoBlending }), 1);
  k.mesh.visible = false;
  return {
    ...k,
    dat(a, b) {
      k.u.uA.value.copy(a);
      k.u.uB.value.copy(b);
      k.mesh.visible = true;
    },
    nhip(now, dauM, tan) {
      k.u.uT.value = now;
      k.u.uDauM.value = dauM;
      k.u.uTan.value = tan;
      if (tan >= 1) k.mesh.visible = false;
    },
  };
}

// ---------------------------------------------------------------- 11. Mặt trống đồng khí: mặt trời 14 tia, vành răng cưa, vành chấm tròn, vành vạch; khoảng giữa các nét nhìn xuyên được
const TRONG_VERT = /* glsl */ `
  uniform vec3 uTam, uMat;
  uniform float uCo;
  varying vec2 vQ;
  void main() {
    vec3 n = normalize(uMat);
    vec3 a = normalize(abs(n.y) > 0.9 ? cross(n, vec3(1.0, 0.0, 0.0)) : cross(n, vec3(0.0, 1.0, 0.0)));
    vec3 b = cross(n, a);
    vQ = position.xy * 2.0;
    vec3 p = uTam + (a * position.x + b * position.y) * 2.0 * uCo;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const TRONG_FRAG = /* glsl */ `
  varying vec2 vQ;
  uniform float uTan, uQuay;
  float net(float d, float w) { return smoothstep(w, w * 0.45, abs(d)); }
  void main() {
    float r = length(vQ);
    if (r > 1.0) discard;
    float g = atan(vQ.y, vQ.x);
    float g1 = g + uQuay, g2 = g - uQuay * 0.6;
    float tia = smoothstep(0.015, -0.015, r - mix(0.13, 0.36, pow(abs(cos(g1 * 7.0)), 3.0)));
    float m = tia;
    m = max(m, net(r - 0.42, 0.014));
    m = max(m, net(r - 0.6, 0.012));
    m = max(m, net(r - 0.78, 0.014));
    m = max(m, net(r - 0.95, 0.024));
    float ra = fract(g2 * 28.0 / 6.283) - 0.5;
    m = max(m, step(0.44, r) * step(r, 0.585) * smoothstep(0.03, -0.03, abs(ra) - 0.46 * (0.585 - r) / 0.145));
    vec2 o = vec2((fract(g1 * 20.0 / 6.283) - 0.5) * 6.283 / 20.0 * 0.69, r - 0.69);
    float lo = length(o);
    m = max(m, net(lo - 0.056, 0.016)); m = max(m, smoothstep(0.026, 0.014, lo));
    float va = fract(g2 * 60.0 / 6.283) - 0.5;
    m = max(m, step(0.8, r) * step(r, 0.925) * smoothstep(0.24, 0.14, abs(va)));
    float n = nh(vQ * 0.3 + uHat).r;
    float a = m * smoothstep(uTan * 1.2 - 0.12, uTan * 1.2 + 0.08, n + 0.1) * uMo;
    float k = 1.0 - r * 0.42;
    vec3 c = dai(k) + uC3 * tia * 0.3;
    float nen = smoothstep(1.0, 0.2, r) * 0.16 * uMo * (1.0 - uTan);
    if (a + nen < 0.004) discard;
    gl_FragColor = vec4(c * a + uC2 * nen, a * 0.75);
  }
`;
export function taoTrong(ctx) {
  const k = dat(ctx, KHO.clone(), chat(ctx, TRONG_VERT, TRONG_FRAG, { uTam: new THREE.Vector3(), uMat: new THREE.Vector3(0, 0, 1), uCo: 0.5, uTan: 0, uQuay: 0 }), 7);
  k.mesh.visible = false;
  return {
    ...k,
    nhip(now, { tam, mat, co, tan = 0, quay = 0, mo = 1 }) {
      k.mesh.visible = tan < 1 && mo > 0.01;
      k.u.uT.value = now;
      k.u.uTam.value.copy(tam);
      k.u.uMat.value.copy(mat);
      k.u.uCo.value = co;
      k.u.uTan.value = tan;
      k.u.uQuay.value = quay;
      k.u.uMo.value = mo;
    },
  };
}

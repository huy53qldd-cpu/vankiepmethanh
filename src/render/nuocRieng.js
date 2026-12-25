import * as THREE from 'three';

// Mặt nước, biển mây, biển cát, dung nham của từng map (khong_khi.json: nuoc + kieuNuoc).
// 0 biển gợn sóng · 1 nước lặng · 2 cồn cát · 3 biển mây · 4 dung nham nứt vỏ · 5 ba dòng sông ba màu
// 6 vòng san hô (đổi màu theo độ xa bờ) · 7 thảm bèo, tới gần thì dạt ra · 8 vỏ tro hoặc đá nứt, bên dưới lửa thở
const FRAG = `
uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam; uniform float uKieu; uniform vec2 uTamSong; uniform vec2 uNguoi;
#include <fog_pars_fragment>
varying float vDepth; varying vec3 vWorld;
float bam(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float nhieu(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bam(i), bam(i + vec2(1, 0)), f.x), mix(bam(i + vec2(0, 1)), bam(i + vec2(1, 1)), f.x), f.y);
}
float lop(vec2 p) { return nhieu(p) * 0.55 + nhieu(p * 2.1 + 7.3) * 0.3 + nhieu(p * 4.3 + 1.7) * 0.15; }
void main() {
  float phu = smoothstep(0.02, 0.24, vDepth);
  if (phu < 0.01) discard;
  vec2 p = vWorld.xz; float t = uTime;
  float bo = smoothstep(0.05, 0.22, vDepth) * (1.0 - smoothstep(0.24, 0.52, vDepth));
  float sau = smoothstep(0.14, 0.8, vDepth);
  vec3 col; float duc = 0.94;
  if (uKieu < 0.5 || (uKieu > 4.5 && uKieu < 5.5)) {
    float s = lop(p * 0.34 + vec2(t * 0.22, -t * 0.14) + lop(p * 0.12 - t * 0.05) * 2.4);
    float gon = smoothstep(0.035, 0.0, abs(s - 0.52)) * 0.55;
    float lapLanh = smoothstep(0.74, 0.86, nhieu(p * 1.9 + vec2(-t * 0.8, t * 0.5)) * 0.6 + s * 0.5);
    vec3 dam = uDeep; vec3 nhat = uShallow;
    if (uKieu > 4.5) {
      float ngang = (p.x - uTamSong.x - p.y + uTamSong.y) * 0.7071 + sin((p.x + p.y) * 0.05 - t * 0.5) * 3.0;
      float a = smoothstep(-6.0, -1.5, ngang); float b = smoothstep(1.5, 6.0, ngang);
      dam = mix(mix(vec3(0.10, 0.36, 0.34), uDeep, a), vec3(0.16, 0.30, 0.52), b);
      nhat = mix(mix(vec3(0.30, 0.66, 0.58), uShallow, a), vec3(0.42, 0.62, 0.84), b);
    }
    col = mix(nhat, dam, sau * 0.75 + (0.5 - s) * 0.5);
    col = mix(col, uFoam, clamp(gon * 0.5 + lapLanh * 0.55 + bo * (0.35 + 0.5 * s), 0.0, 0.8));
  } else if (uKieu < 1.5) {
    float s = lop(p * 0.13 + t * 0.03);
    vec2 g = floor(p / 5.0); vec2 h = fract(p / 5.0) - 0.5 - (vec2(bam(g), bam(g + 9.1)) - 0.5) * 0.5;
    float k = fract(t * 0.22 + bam(g + 3.7)); float d = length(h);
    float vong = smoothstep(0.03, 0.0, abs(d - k * 0.32)) * (1.0 - k);
    col = mix(uShallow, uDeep, clamp(sau * 0.7 + (0.55 - s) * 1.3, 0.0, 1.0));
    col = mix(col, uFoam, clamp(vong * 0.4 + bo * 0.22 + smoothstep(0.6, 0.8, s) * 0.12, 0.0, 0.6));
  } else if (uKieu < 2.5) {
    float uon = lop(p * 0.09) * 9.0;
    float r = sin(p.x * 1.5 + p.y * 2.1 + uon) * 0.5 + 0.5;
    float to = lop(p * 0.05);
    col = mix(uDeep, uShallow, clamp(to * 1.1 + r * 0.24, 0.0, 1.0));
    col = mix(col, uFoam, smoothstep(0.6, 0.85, nhieu(p * vec2(0.5, 0.16) + vec2(-t * 1.6, -t * 0.5))) * 0.35);
    duc = 1.0;
  } else if (uKieu < 3.5) {
    float s = lop(p * 0.1 + vec2(t * 0.06, t * 0.025) + lop(p * 0.06 - t * 0.02) * 1.6);
    col = mix(uDeep, uFoam, smoothstep(0.28, 0.68, s));
    col = mix(col, uShallow, 0.25);
  } else if (uKieu > 7.5) {
    float s = lop(p * 0.24 + vec2(t * 0.01, -t * 0.008));
    float nut = 1.0 - smoothstep(0.0, 0.05, abs(s - 0.5));
    float vung = smoothstep(0.42, 0.72, lop(p * 0.06 + 3.1));
    float tho = 0.6 + 0.4 * sin(t * 0.9);
    vec3 vo = uDeep * (0.72 + 0.5 * nhieu(p * 1.7)) * mix(1.0, 0.72, vung);
    col = mix(vo, uShallow, clamp(nut * (0.55 + 0.45 * tho) + vung * 0.4 * tho, 0.0, 1.0));
    col += uFoam * nut * nut * (0.2 + 0.7 * vung) * tho;
    duc = 1.0;
  } else if (uKieu > 6.5) {
    float s = lop(p * 0.45);
    float xa = length(p - uNguoi) + (s - 0.5) * 2.4;
    float ho = max(1.0 - smoothstep(2.2, 3.6, xa), smoothstep(0.62, 0.7, lop(p * 0.11 + 4.0) + (s - 0.5) * 0.2));
    vec3 beo = mix(uShallow * 0.62, uFoam, nhieu(p * 7.0) * 0.6 + s * 0.4);
    vec3 nuoc = mix(uDeep * 0.7, uDeep * 1.5, smoothstep(0.5, 0.75, lop(p * 0.5 + t * 0.12)));
    col = mix(beo, nuoc, ho);
    duc = 0.98;
  } else if (uKieu > 5.5) {
    float s = lop(p * 0.3 + vec2(t * 0.14, -t * 0.1));
    float x = (vDepth - 0.78) * 0.62 + (lop(p * 0.09) - 0.5) * 0.5;
    col = mix(uFoam * 0.94, uShallow, smoothstep(0.02, 0.3, x));
    col = mix(col, mix(uShallow, uDeep, 0.55), smoothstep(0.5, 0.85, x));
    col = mix(col, uDeep, smoothstep(1.0, 1.7, x));
    float gon = smoothstep(0.04, 0.0, abs(s - 0.52));
    float lapLanh = smoothstep(0.76, 0.9, nhieu(p * 2.1 + vec2(-t * 0.8, t * 0.5)) * 0.6 + s * 0.5);
    col = mix(col, vec3(1.0), clamp(gon * 0.16 + lapLanh * 0.5 + bo * 0.4, 0.0, 0.8));
  } else {
    float s = lop(p * 0.3 + vec2(t * 0.05, -t * 0.03));
    float nut = 1.0 - smoothstep(0.0, 0.07, abs(s - 0.5));
    float nong = smoothstep(0.35, 0.75, lop(p * 0.07 - t * 0.02));
    vec3 vo = vec3(0.02, 0.014, 0.014);
    col = mix(vo, uDeep, nong * 0.8);
    col += (uShallow * nut + uFoam * nut * nut * nong) * (0.75 + 0.25 * sin(t * 1.3 + s * 9.0));
    col += uShallow * bo * 0.7;
    duc = 1.0;
  }
  #ifdef USE_FOG
  col = mix(col, fogColor, smoothstep(fogNear, fogFar, -(viewMatrix * vec4(vWorld, 1.0)).z) * (uKieu > 3.5 && uKieu < 4.5 ? 0.45 : 0.9));
  #endif
  gl_FragColor = vec4(col, duc * phu);
}`;

export function doiMatNuoc(m, preset, kieu, tam) {
  if (!m.uniforms?.uTime || !m.vertexShader.includes('vDepth') || !m.vertexShader.includes('vWorld')) return false;
  Object.assign(m.uniforms, {
    uDeep: { value: new THREE.Color(preset.waterDeep) },
    uShallow: { value: new THREE.Color(preset.waterShallow) },
    uFoam: { value: new THREE.Color(preset.waterFoam) },
    uKieu: { value: kieu },
    uTamSong: { value: new THREE.Vector2(...tam) },
    uNguoi: { value: new THREE.Vector2(-999, -999) },
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  });
  m.fragmentShader = FRAG;
  m.fog = true;
  m.needsUpdate = true;
  return true;
}

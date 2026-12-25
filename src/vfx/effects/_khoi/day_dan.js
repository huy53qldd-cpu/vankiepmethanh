import * as THREE from 'three';
import { chat } from './net_muc.js';

// Dây đàn ánh sáng: nhiều sợi trong MỘT lần vẽ. Mỗi sợi cong theo ba điểm (gốc, bụng, ngọn), rung như dây vừa gảy,
// hạt nốt sáng chạy dọc dây. Thẳng thì bụng nằm giữa hai đầu.
const VERT = /* glsl */ `
  attribute vec3 aA, aB, aC;
  attribute vec3 aQ; // dọc 0..1, bên -1..1, số thứ tự sợi 0..1
  uniform float uDau, uDuoi, uRong, uRung;
  varying vec3 vQ;
  varying float vM;
  vec3 cong(float s) { float o = 1.0 - s; return aA * o * o + aB * 2.0 * o * s + aC * s * s; }
  void main() {
    float s = mix(uDuoi, uDau, aQ.x);
    vec3 p = cong(s);
    vec3 d = normalize(cong(min(1.0, s + 0.02)) - cong(max(0.0, s - 0.02)) + vec3(1e-5));
    vec3 ben = normalize(cross(d, cameraPosition - p));
    float dai = distance(aA, aB) + distance(aB, aC);
    float song = sin(3.14159 * s) * uRung;
    vec3 len = normalize(cross(ben, d));
    float h = aQ.z * 5.0;
    p += ben * song * sin(uT * (62.0 + h * 7.0) + h * 2.1) * sin(s * 9.42 + h) + len * song * 0.8 * sin(uT * 47.0 + h * 3.0) * sin(s * 6.28 + h * 1.7);
    p += ben * aQ.y * uRong;
    vQ = aQ; vM = s * dai;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAG = /* glsl */ `
  varying vec3 vQ;
  varying float vM;
  uniform float uTan, uHatNot;
  void main() {
    float x = abs(vQ.y);
    float may0 = nh(vec2(vM * 0.21 - uT * 1.6, vQ.z * 0.7 + uHat)).a;
    float day = exp(-pow(x / 0.16, 2.0)) * (0.55 + 0.45 * may0);
    float quang = pow(1.0 - x, 2.4) * 0.22;
    float f = fract(vM * 0.62 - uT * 2.6 + vQ.z * 3.7) - 0.5;
    float hat = smoothstep(0.62, 0.3, length(vec2(f * 6.5, x * 1.25))) * uHatNot;
    float may = nh(vec2(vM * 0.13 - uT * 0.8, vQ.z + uHat)).r;
    float con = smoothstep(uTan * 1.25 - 0.2, uTan * 1.25 + 0.05, may + 0.12) * uMo;
    float dau = smoothstep(0.0, 0.06, vQ.x) * smoothstep(1.0, 0.94, vQ.x);
    float a = clamp(day + hat, 0.0, 1.0);
    vec3 c = mix(uC2, mix(uC3, vec3(1.0), 0.5), clamp(day * 0.9 + hat, 0.0, 1.0)) * (a + quang * 0.9);
    float k = con * dau;
    if (k * (a + quang) < 0.004) discard;
    gl_FragColor = vec4(c * k, a * k * 0.6);
  }
`;

export function taoDayDan(ctx, { so = 5, rong = 0.14, rung = 0.1, not = 1, doan = 28 } = {}) {
  const dinh = so * (doan + 1) * 2;
  const geo = new THREE.BufferGeometry();
  const Q = new Float32Array(dinh * 3);
  const idx = [];
  for (let h = 0, k = 0; h < so; h++) {
    for (let i = 0; i <= doan; i++, k += 2) {
      Q.set([i / doan, -1, h / so, i / doan, 1, h / so], k * 3);
      if (i < doan) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const [aA, aB, aC] = [0, 0, 0].map(() => new THREE.BufferAttribute(new Float32Array(dinh * 3), 3));
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dinh * 3), 3));
  geo.setAttribute('aQ', new THREE.BufferAttribute(Q, 3));
  geo.setAttribute('aA', aA);
  geo.setAttribute('aB', aB);
  geo.setAttribute('aC', aC);
  geo.setIndex(idx);
  const mat = chat(ctx, VERT, FRAG, { uDau: 0, uDuoi: 0, uRong: rong, uRung: rung, uTan: 0, uHatNot: not });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.visible = false;
  ctx.scene.add(mesh);
  const moi = (doan + 1) * 2;
  return {
    u: mat.uniforms,
    // Đặt sợi thứ i: gốc a, bụng b (bỏ trống là thẳng), ngọn c
    dat(i, a, b, c) {
      for (let k = i * moi; k < (i + 1) * moi; k++) {
        a.toArray(aA.array, k * 3);
        if (b) b.toArray(aB.array, k * 3);
        else for (let j = 0; j < 3; j++) aB.array[k * 3 + j] = (a.getComponent(j) + c.getComponent(j)) / 2;
        c.toArray(aC.array, k * 3);
      }
      aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true;
      mesh.visible = true;
    },
    // dau, duoi: đoạn dây đang hiện 0..1; tan: rách tan 0..1; rung: biên độ (mét)
    nhip(now, { dau = 1, duoi = 0, tan = 0, rung: r, mo = 1 }) {
      const u = mat.uniforms;
      u.uT.value = now;
      u.uDau.value = dau;
      u.uDuoi.value = duoi;
      u.uTan.value = tan;
      u.uMo.value = mo;
      if (r !== undefined) u.uRung.value = r;
      if (tan >= 1 || dau <= duoi) mesh.visible = false;
    },
    dispose() {
      mesh.parent?.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}

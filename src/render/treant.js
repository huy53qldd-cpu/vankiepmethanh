import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Tinh linh cây: thân gỗ khòng, sừng cành khô, tay dài có vuốt. Dựng bằng code, màu nằm ở đỉnh.

// Khúc gỗ cong, thuôn dần. pts: [x, y, z, bán kính]
function limb(pts, low, high) {
  const N = 6;
  const pos = [];
  const col = [];
  const a = new THREE.Color(low);
  const b = new THREE.Color(high);
  const c = new THREE.Color();
  const dir = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  const rings = pts.map((p, i) => {
    const n = pts[Math.min(i + 1, pts.length - 1)];
    const m = pts[Math.max(i - 1, 0)];
    dir.set(n[0] - m[0], n[1] - m[1], n[2] - m[2]).normalize();
    u.set(0, 0, 1).addScaledVector(dir, -dir.z);
    if (u.lengthSq() < 0.05) u.set(1, 0, 0).addScaledVector(dir, -dir.x);
    u.normalize();
    v.crossVectors(dir, u);
    return Array.from({ length: N }, (_, k) => {
      const t = (k / N) * Math.PI * 2;
      const r = p[3] * (k % 2 ? 0.78 : 1.12);
      return [p[0] + (u.x * Math.cos(t) + v.x * Math.sin(t)) * r, p[1] + (u.y * Math.cos(t) + v.y * Math.sin(t)) * r, p[2] + (u.z * Math.cos(t) + v.z * Math.sin(t)) * r];
    });
  });
  const shade = (i) => c.lerpColors(a, b, i / (pts.length - 1)).toArray();
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < N; k++) {
      const q = (k + 1) % N;
      pos.push(...rings[i][k], ...rings[i][q], ...rings[i + 1][k], ...rings[i][q], ...rings[i + 1][q], ...rings[i + 1][k]);
      const l = shade(i);
      const h = shade(i + 1);
      col.push(...l, ...l, ...h, ...l, ...h, ...h);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const DARK = 0x2b2233;
const BARK = 0x5d4a52;
const PALE = 0xb9a58c;
const flip = (s, pts) => pts.map(([x, y, z, r]) => [x * s, y, z, r]);

export function treantBody() {
  const parts = [
    limb([[0, 0.25, -0.1, 0.3], [0, 0.7, -0.12, 0.34], [0, 1.2, -0.06, 0.5], [0, 1.6, 0.1, 0.46], [0, 1.85, 0.2, 0.2], [0, 1.95, 0.22, 0.01]], DARK, BARK),
    limb([[0, 1.45, 0.42, 0.1], [0, 1.62, 0.5, 0.25], [0, 1.85, 0.46, 0.24], [0, 2.02, 0.36, 0.02]], BARK, PALE), // đầu
  ];
  for (const s of [-1, 1]) {
    parts.push(
      limb(flip(s, [[0.14, 0.55, -0.08, 0.22], [0.34, 0.28, 0.02, 0.17], [0.46, 0.08, 0.14, 0.13], [0.74, 0.02, 0.34, 0.02]]), BARK, DARK),
      limb(flip(s, [[0.2, 0.4, -0.12, 0.16], [0.42, 0.08, -0.3, 0.1], [0.6, 0.02, -0.52, 0.01]]), BARK, DARK),
      // sừng cành khô
      limb(flip(s, [[0.14, 1.85, 0.36, 0.1], [0.42, 2.2, 0.26, 0.08], [0.5, 2.6, 0.3, 0.05], [0.4, 2.95, 0.42, 0.005]]), BARK, PALE),
      limb(flip(s, [[0.42, 2.2, 0.26, 0.06], [0.75, 2.4, 0.2, 0.04], [0.95, 2.72, 0.28, 0.005]]), BARK, PALE),
      limb(flip(s, [[0.5, 2.55, 0.3, 0.04], [0.68, 2.8, 0.32, 0.005]]), BARK, PALE),
      // gai vai
      limb(flip(s, [[0.4, 1.5, -0.05, 0.16], [0.62, 1.85, -0.18, 0.09], [0.7, 2.12, -0.3, 0.005]]), BARK, PALE),
    );
  }
  return mergeGeometries(parts);
}

// Tay tính từ vai (gốc tọa độ), vuốt chĩa ra trước
export function treantArm(s) {
  const parts = [limb(flip(s, [[0, 0, 0, 0.2], [0.34, -0.3, 0.06, 0.15], [0.42, -0.72, 0.28, 0.17], [0.36, -0.92, 0.46, 0.16]]), BARK, DARK)];
  for (const d of [-0.12, 0, 0.12]) parts.push(limb(flip(s, [[0.36 + d, -0.9, 0.48, 0.07], [0.36 + d * 1.8, -1.02, 0.72, 0.05], [0.34 + d * 1.6, -1.2, 0.9, 0.004]]), DARK, PALE));
  return mergeGeometries(parts);
}

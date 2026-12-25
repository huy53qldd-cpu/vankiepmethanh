import * as THREE from 'three';
import { chat } from './net_muc.js';

// Vũng mực dưới đất của Đàn, bảng màu thiên thanh của Đàn, và mặt phẳng chém dùng chung cho mọi nhát trăng khuyết (nét chém nằm ở dam_net.js).

function dung(ctx, geo, mat, thu) {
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

const LEN = new THREE.Vector3(0, 1, 0);
// Mặt phẳng chém: trục trước, trục trái nghiêng lên t độ. Trả về {x, y} cho chem()
export function matChem(truoc, nghieng, chuc = 0) {
  const x = truoc.clone().setY(0).normalize();
  const trai = new THREE.Vector3(x.z, 0, -x.x);
  const a = (nghieng * Math.PI) / 180;
  const y = trai.multiplyScalar(Math.cos(a)).addScaledVector(LEN, Math.sin(a));
  if (chuc) {
    const c = (chuc * Math.PI) / 180;
    x.multiplyScalar(Math.cos(c)).addScaledVector(LEN, Math.sin(c));
  }
  return { x, y };
}

// ---------------------------------------------------------------- 2. Vũng mực xoáy trên đất: mực tối cuộn, vòng sáng mảnh, dải khí ngoài lan ra
const MUC_VERT = /* glsl */ `
  attribute vec2 aQ;
  varying vec2 vQ;
  void main() { vQ = aQ; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
const MUC_FRAG = /* glsl */ `
  varying vec2 vQ;
  uniform float uNo, uTan, uQuay, uMuc, uLan;
  float vong(float r, float o, float w) { float d = (r - o) / w; return exp(-d * d); }
  void main() {
    float r = length(vQ), g = atan(vQ.y, vQ.x) * 0.15915;
    float s = g + log(r + 0.12) * 0.42 - uQuay;
    float but = nh(vec2(s, r * 0.5 + uHat)).a;
    float may = nh(vec2(s * 2.0 + 0.3, r * 0.7 - uHat)).r;
    float con = 1.0 - uTan;
    float mep = uNo * (0.8 + 0.2 * but);
    float muc = smoothstep(mep, mep * 0.45, r) * smoothstep(0.2 + uTan * 0.7, 0.72 + uTan * 0.5, but * 0.55 + may * 0.6) * uMuc;
    float tia = smoothstep(0.62, 0.95, but) * smoothstep(mep, mep * 0.6, r) * smoothstep(0.06, 0.3, r) * con;
    float v1 = vong(r, uNo * 0.6, 0.012) * con;
    float ra = uLan;
    float v2 = vong(r, ra, 0.01) * (1.0 - smoothstep(0.55, 1.0, uTan)) * step(0.02, ra);
    float dai2 = smoothstep(ra - 0.26, ra, r) * step(r, ra) * (0.35 + 0.65 * may) * 0.42 * con * step(0.02, ra);
    vec3 rgb = uC0 * 0.3 * muc + uC2 * (tia * 0.7 + dai2 * 0.8) + mix(uC2, uC3, 0.75) * (v1 + v2) * 0.95;
    float a = clamp(muc * 0.86 + dai2 * 0.3 + (v1 + v2) * 0.35, 0.0, 1.0);
    if (a * uMo < 0.004) discard;
    gl_FragColor = vec4(rgb * uMo, a * uMo);
  }
`;
export function taoMuc(ctx, { tam, R = 2, muc = 0.8 }) {
  const NR = 7;
  const NG = 36;
  const P = [];
  const Q = [];
  const idx = [];
  const y = (x, z) => (ctx.getGroundY ? ctx.getGroundY(x, z) : tam.y);
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j <= NG; j++) {
      const r = i / NR;
      const g = (j / NG) * Math.PI * 2;
      const [a, b] = [Math.cos(g) * r, Math.sin(g) * r];
      const [x, z] = [tam.x + a * R, tam.z + b * R];
      P.push(x, y(x, z) + 0.07, z);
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
  const mat = chat(ctx, MUC_VERT, MUC_FRAG, { uNo: 0, uTan: 0, uQuay: 0, uMuc: muc, uLan: 0 });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  const k = dung(ctx, geo, mat, 4);
  k.mesh.visible = false;
  return {
    ...k,
    nhip(now, { no = 1, tan = 0, quay = now * 0.35, lan = 0, mo = 1 }) {
      const u = k.u;
      u.uT.value = now;
      u.uNo.value = Math.max(0.05, no);
      u.uTan.value = tan;
      u.uQuay.value = quay;
      u.uLan.value = lan;
      u.uMo.value = mo;
      k.mesh.visible = tan < 1 && mo > 0.01;
    },
  };
}

// Màu riêng của đàn Nhật Di: thiên thanh (HUY chọn dáng D1 ánh thiên thanh). Hành chỉ còn ở đốm sáng và khối nổ trên quái.
export const mauThienThanh = (ctx) => ({ ...ctx, mau: [new THREE.Color(0.01, 0.06, 0.17), new THREE.Color(0.03, 0.36, 0.78), new THREE.Color(0.2, 0.8, 1), new THREE.Color(0.92, 1, 1)] });

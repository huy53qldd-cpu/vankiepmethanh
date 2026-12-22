import * as THREE from 'three';
import { AURA_FLAME_FRAG } from '../vfx/shaders/tinh_anh_shaders.js';

// Dải lửa ôm thân quái cấp cao. Hình ngọn lửa dùng lại của Gemini (AURA_FLAME_FRAG), file này chỉ đặt các ngọn vào sống lưng.
// Mỗi con chỉ tốn một lần vẽ, mọi ngọn luôn quay mặt về ống kính ngay trên GPU.
// diem: [[x, y, z, rộng, cao], ...] tính bằng mét, theo gốc của model.
// nhip: các uniform nhịp chạy của chính con quái (uBioPhase, uBioMove, uBioWind, uChan), dùng chung để lửa bám thân.
const VERT = `
attribute vec4 aGoc; // xyz: chân ngọn lửa, w: số ngẫu nhiên
attribute vec2 aCo;
varying vec2 vUv;
varying float uSeed;
uniform float uBioPhase;
uniform float uBioMove;
uniform float uBioWind;
uniform vec4 uChan;
void main() {
  vUv = uv;
  uSeed = aGoc.w;
  // Bám theo thân: cùng công thức vẫy đuôi, hạ mình với kiểu thú bốn chân trong regionalMonsters.js
  vec3 g = aGoc.xyz;
  float duoi = smoothstep(uChan.w, uChan.w - 0.75, g.z);
  g.y -= smoothstep(0.1, uChan.z, g.y) * uBioWind * 0.17;
  g.x += duoi * sin(uBioPhase * 0.55 + g.z * 2.6) * 0.2;
  g.y += duoi * (uBioMove * 0.24 + uBioWind * 0.2);
  vec4 goc = modelMatrix * vec4(g, 1.0);
  float s = length(modelMatrix[1].xyz);
  vec3 phai = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 p = goc.xyz + phai * (position.x * aCo.x * s) + vec3(0.0, position.y * aCo.y * s, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = AURA_FLAME_FRAG.replace('uniform float uSeed;', 'varying float uSeed;');
const geoCache = new Map();

function dungGeo(khoa, diem) {
  if (geoCache.has(khoa)) return geoCache.get(khoa);
  const pos = [];
  const uv = [];
  const goc = [];
  const co = [];
  const idx = [];
  diem.forEach(([x, y, z, w, h], i) => {
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      pos.push(a, b, 0);
      uv.push(a + 0.5, b);
      goc.push(x, y, z, (i * 0.618) % 1);
      co.push(w, h);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aGoc', new THREE.Float32BufferAttribute(goc, 4));
  geo.setAttribute('aCo', new THREE.Float32BufferAttribute(co, 2));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 2.4);
  geoCache.set(khoa, geo);
  return geo;
}

export function taoLuaThan(khoa, { diem, ngoai, loi, dam = 0.8 }, nhip) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uOuterColor: { value: new THREE.Color(ngoai) },
      uCoreColor: { value: new THREE.Color(loi) },
      uTime: { value: Math.random() * 20 },
      uOpacity: { value: dam },
      ...nhip,
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(dungGeo(khoa, diem), mat);
  mesh.renderOrder = 24;
  return {
    mesh,
    // manh: 0 lúc thường, 1 lúc lấy đà hoặc ra đòn (lửa bùng)
    update(dt, manh = 0) {
      mat.uniforms.uTime.value = (mat.uniforms.uTime.value + dt * (1 + manh)) % 628.318;
      mat.uniforms.uOpacity.value = dam * (1 + manh * 0.5);
    },
  };
}

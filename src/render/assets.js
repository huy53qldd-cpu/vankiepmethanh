import * as THREE from 'three';
import url from '../assets/models.bin?url';

// Đọc src/assets/models.bin (do tools/gom_model.mjs gom lại). Nguồn và giấy phép: public/assets/CREDITS.md.
// Mọi model đơn vị mét, mặt nhìn về +Z, màu nằm ở đỉnh.

let head;
let bin;
let base;
const geos = {};
const clips = {};

export async function loadModels() {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`models.bin ${res.status}`);
  bin = await res.arrayBuffer();
  const n = new DataView(bin).getUint32(0, true);
  head = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, n)));
  base = 4 + n;
}

const view = (Type, at, count) => new Type(bin, base + at, count);

export function geometry(name) {
  if (geos[name]) return geos[name];
  const m = head.meshes[name];
  const n = m.verts;
  const geo = new THREE.BufferGeometry();
  const src = view(Uint16Array, m.pos, n * 3);
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = m.min[i % 3] + (src[i] / 65535) * m.span[i % 3];
  const rgb = view(Uint8Array, m.color, n * 4);
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) c.setRGB(rgb[i * 4] / 255, rgb[i * 4 + 1] / 255, rgb[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(view(Uint16Array, m.index, m.tris * 3), 1));
  if (m.skeleton) {
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(view(Uint8Array, m.joints, n * 4), 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(view(Uint8Array, m.weights, n * 4), 4, true));
  }
  geo.computeBoundingSphere();
  return (geos[name] = geo);
}

// Vật liệu chung: màu ở đỉnh, mặt phẳng kiểu low-poly
export const paint = (opts = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, ...opts });

// Model có xương. bones: { tên: Bone }
export function skinned(name, mat) {
  const sk = head.skeletons[head.meshes[name].skeleton];
  const list = sk.bones.map((b) => {
    const o = new THREE.Bone();
    o.name = b.name;
    o.position.fromArray(b.p);
    o.quaternion.fromArray(b.q);
    return o;
  });
  const root = new THREE.Group();
  sk.bones.forEach((b, i) => (b.parent < 0 ? root : list[b.parent]).add(list[i]));
  root.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(geometry(name), mat);
  mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());
  mesh.castShadow = true;
  // Khung bao cố định, đủ rộng cho mọi động tác; khỏi tính lại từng khung hình
  const s = mesh.geometry.boundingSphere;
  mesh.boundingSphere = new THREE.Sphere(s.center.clone(), s.radius * 1.3);
  root.add(mesh);
  return { root, mesh, bones: Object.fromEntries(list.map((b) => [b.name, b])) };
}

export function clip(skeleton, name) {
  const key = `${skeleton}/${name}`;
  if (clips[key]) return clips[key];
  const sk = head.skeletons[skeleton];
  const c = sk.clips[name];
  const nb = sk.bones.length;
  const times = Float32Array.from({ length: c.frames }, (_, i) => (i / (c.frames - 1)) * c.duration);
  const q = view(Int16Array, c.quat, c.frames * nb * 4);
  const p = view(Float32Array, c.pos, c.frames * c.moving.length * 3);
  const pick = (src, size, width, i, k) => Float32Array.from({ length: c.frames * size }, (_, j) => src[(Math.floor(j / size) * width + i) * size + (j % size)] * k);
  const tracks = sk.bones.map((b, i) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, pick(q, 4, nb, i, 1 / 32767)));
  c.moving.forEach((b, i) => tracks.push(new THREE.VectorKeyframeTrack(`${sk.bones[b].name}.position`, times, pick(p, 3, c.moving.length, i, 1))));
  return (clips[key] = new THREE.AnimationClip(key, c.duration, tracks));
}

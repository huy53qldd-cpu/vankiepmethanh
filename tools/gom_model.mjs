// Gom model CC0 (xem public/assets/CREDITS.md) thành 1 file nhỏ src/assets/models.bin cho game đọc.
// Cách chạy: node tools/gom_model.mjs <thư mục chứa các file .glb gốc, tên dạng goi__Model.glb>
// Người được ghép từ nhiều model (đầu, thân, chân), đổi màu và thêm khăn, áo, nón theo GDD 10.1.
// Mỗi model ra 1 lưới duy nhất, màu nằm ở đỉnh, nên mỗi nhân vật chỉ tốn 1 lượt vẽ.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

globalThis.self = globalThis;
const DIR = process.argv[2];
const OUT = 'src/assets/models.bin';
const loader = new GLTFLoader();
async function load(name) {
  const b = fs.readFileSync(path.join(DIR, `${name}.glb`));
  const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  g.scene.updateMatrixWorld(true);
  return g;
}

const header = { skeletons: {}, meshes: {} };
const chunks = [];
let size = 0;
function store(typed) {
  const b = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = Buffer.alloc((4 - (b.length % 4)) % 4);
  const at = size;
  chunks.push(b, pad);
  size += b.length + pad.length;
  return at;
}

// Túi tam giác: mỗi đỉnh { p: Vector3, c: màu hex, w: [[xương, trọng số]...] | null }
class Soup {
  constructor() {
    this.v = [];
  }

  // grid: bước lưới gộp đỉnh (m), 0 = giữ nguyên
  add(geo, matrix, color, weight = null, grid = 0) {
    const pos = geo.attributes.position;
    const idx = geo.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) {
      const k = idx ? idx.getX(i) : i;
      const p = new THREE.Vector3().fromBufferAttribute(pos, k);
      if (matrix) p.applyMatrix4(matrix);
      if (grid) p.set(...p.toArray().map((x) => Math.round(x / grid) * grid));
      this.v.push({ p, c: typeof color === 'function' ? color(p) : color, w: weight ? weight(p, k) : null });
    }
    return this;
  }

  save(name, skeleton) {
    const box = new THREE.Box3().setFromPoints(this.v.map((v) => v.p));
    const span = box.getSize(new THREE.Vector3());
    const q = (v) => ['x', 'y', 'z'].map((a) => Math.round(((v.p[a] - box.min[a]) / (span[a] || 1)) * 65535));
    const seen = new Map();
    const P = [];
    const C = [];
    const J = [];
    const W = [];
    const I = [];
    for (let t = 0; t < this.v.length; t += 3) {
      const tri = [0, 1, 2].map((j) => {
        const v = this.v[t + j];
        const p = q(v);
        const key = `${p}|${v.c}|${v.w}`;
        return { v, p, key, at: p.join() };
      });
      if (tri[0].at === tri[1].at || tri[1].at === tri[2].at || tri[0].at === tri[2].at) continue;
      for (const { v, p, key } of tri) {
        if (!seen.has(key)) {
          seen.set(key, seen.size);
          P.push(...p);
          C.push((v.c >> 16) & 255, (v.c >> 8) & 255, v.c & 255, 255);
          if (skeleton) {
            const w = v.w.slice(0, 4);
            const sum = w.reduce((s, x) => s + x[1], 0);
            const b = w.map((x) => Math.round((x[1] / sum) * 255));
            b[0] += 255 - b.reduce((s, x) => s + x, 0);
            for (let j = 0; j < 4; j++) {
              J.push(w[j] ? w[j][0] : 0);
              W.push(w[j] ? b[j] : 0);
            }
          }
        }
        I.push(seen.get(key));
      }
    }
    const m = { verts: seen.size, tris: I.length / 3, min: box.min.toArray(), span: span.toArray(), pos: store(new Uint16Array(P)), color: store(new Uint8Array(C)), index: store(new Uint16Array(I)) };
    if (seen.size > 65535) throw new Error(name);
    if (skeleton) Object.assign(m, { skeleton, joints: store(new Uint8Array(J)), weights: store(new Uint8Array(W)) });
    header.meshes[name] = m;
    console.log(name.padEnd(12), m.tris, 'tam giác', m.verts, 'đỉnh, cao', box.max.y.toFixed(2));
  }
}

// ---------- Xương ----------
// keep(tên): giữ xương nào; xương bị bỏ thì dồn trọng số về xương cha gần nhất được giữ
function readSkeleton(scene, keep) {
  let mesh;
  scene.traverse((o) => {
    if (o.isSkinnedMesh && !mesh) mesh = o;
  });
  const all = [];
  mesh.skeleton.bones[0].parent.traverse((o) => {
    if (o.isBone) all.push(o);
  });
  const bones = all.filter((b) => keep(b.name));
  const up = (b) => {
    while (b && !(b.isBone && keep(b.name))) b = b.parent;
    return b ? bones.indexOf(b) : -1;
  };
  return { bones, up, parent: bones.map((b) => up(b.parent)) };
}

function localPose(sk) {
  const world = sk.bones.map((b) => {
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    b.matrixWorld.decompose(p, q, new THREE.Vector3());
    return { p, q };
  });
  return world.map(({ p, q }, i) => {
    const a = world[sk.parent[i]];
    if (!a) return { p, q };
    const inv = a.q.clone().invert();
    return { p: p.clone().sub(a.p).applyQuaternion(inv), q: inv.multiply(q) };
  });
}

function saveSkeleton(name, sk) {
  header.skeletons[name] = { bones: localPose(sk).map(({ p, q }, i) => ({ name: sk.bones[i].name, parent: sk.parent[i], p: p.toArray().map((x) => +x.toFixed(5)), q: q.toArray().map((x) => +x.toFixed(6)) })), clips: {} };
}

// Lấy mẫu hoạt ảnh: góc xoay mọi xương, vị trí chỉ lưu xương có dịch chuyển
function saveClip(skName, sk, root, clip, name, fps) {
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(clip).play();
  const n = Math.max(2, Math.round(clip.duration * fps) + 1);
  const frames = [];
  for (let f = 0; f < n; f++) {
    mixer.setTime(Math.min(clip.duration - 1e-4, (f / (n - 1)) * clip.duration));
    root.updateMatrixWorld(true);
    frames.push(localPose(sk));
  }
  mixer.stopAllAction();
  root.updateMatrixWorld(true);
  const rest = header.skeletons[skName].bones;
  const moving = sk.bones.map((_, i) => i).filter((i) => frames.some((f) => f[i].p.distanceTo(new THREE.Vector3(...rest[i].p)) > 0.004));
  const Q = [];
  const P = [];
  for (const f of frames) {
    for (const b of f) Q.push(...b.q.toArray().map((x) => Math.round(x * 32767)));
    for (const i of moving) P.push(...f[i].p.toArray());
  }
  header.skeletons[skName].clips[name] = { duration: clip.duration, frames: n, moving, quat: store(new Int16Array(Q)), pos: store(new Float32Array(P)) };
}

// Đỉnh của lưới có xương, đưa về mét ở tư thế hiện tại
function skinnedPart(soup, mesh, sk, color, opts = {}) {
  const geo = mesh.geometry;
  const pos = new Float32Array(geo.attributes.position.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.length / 3; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
    if (opts.warp) opts.warp(v, mesh.skeleton.bones[geo.attributes.skinIndex.getX(i)]);
    v.toArray(pos, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(geo.index);
  const si = geo.attributes.skinIndex;
  const sw = geo.attributes.skinWeight;
  const weight = (_, k) => {
    const sum = {};
    for (let j = 0; j < 4; j++) {
      const w = sw.getComponent(k, j);
      if (w < 0.02) continue;
      const b = Math.max(0, sk.up(mesh.skeleton.bones[si.getComponent(k, j)]));
      sum[b] = (sum[b] || 0) + Math.round(w * 50) / 50;
    }
    return Object.entries(sum).map(([b, w]) => [+b, w]).sort((a, b) => b[1] - a[1]);
  };
  soup.add(g, null, color, weight, opts.grid || 0);
}

// ---------- Người ----------
const HUMAN = /^(Root|Hips|Abdomen|Torso|Chest|Neck|Head|(Shoulder|UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot)[LR])$/;
const files = {};
async function person(key) {
  if (files[key]) return files[key];
  const g = await load(key);
  // Nắm tay lại: gập ngón quanh trục trước sau
  g.scene.traverse((o) => {
    const m = /^(Index|Middle|Ring|Pinky|Thumb)\d([LR])$/.exec(o.name);
    if (!m) return;
    const a = (m[1] === 'Thumb' ? 0.35 : 1.15) * (m[2] === 'R' ? 1 : -1);
    o.parent.updateWorldMatrix(true, false);
    const pq = o.parent.getWorldQuaternion(new THREE.Quaternion());
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
    o.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq));
  });
  g.scene.updateMatrixWorld(true);
  return (files[key] = { scene: g.scene, sk: readSkeleton(g.scene, (n) => HUMAN.test(n)) });
}

const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// parts: [[file, tên nhóm, { vật liệu: màu | null = bỏ }]]; extra(h): khăn, áo, đồ đeo
async function makePerson(name, parts, extra, shape = null) {
  const soup = new Soup();
  let sk;
  for (const [file, group, colors] of parts) {
    const p = await person(file);
    sk = p.sk;
    p.scene.traverse((o) => {
      if (!o.isSkinnedMesh || !(o.name.startsWith(group) || o.parent.name === group)) return;
      const c = colors[o.material.name];
      if (c === null) return;
      if (c === undefined) throw new Error(`${name}: thiếu màu ${group} ${o.material.name}`);
      // Bàn tay rất nhiều tam giác mà nhỏ trên màn hình: gộp đỉnh
      skinnedPart(soup, o, p.sk, c, { grid: group.endsWith('Body') && o.material.name === 'Skin' ? 0.012 : 0 });
    });
  }
  const id = (b) => sk.bones.findIndex((x) => x.name === b);
  const h = {
    // Đồ cứng gắn vào 1 xương
    on: (bone, geo, color, m) => soup.add(geo, m, color, () => [[id(bone), 1]]),
    // Vạt áo, váy: ống loe từ y0 xuống y1, phần dưới đi theo hai chân. cut(góc, t): bỏ chỗ xẻ tà
    skirt: (y0, y1, r0, r1, color, { deep = 0.8, z = 0.05, cut = null } = {}) => {
      const geo = new THREE.CylinderGeometry(r0, r1, y0 - y1, 18, 5, true);
      const g = geo.toNonIndexed();
      const a = g.attributes.position;
      const out = [];
      for (let i = 0; i < a.count; i += 6) {
        const mid = (get) => [0, 1, 2, 3, 4, 5].reduce((sum, k) => sum + a[get](i + k), 0) / 6;
        if (cut && cut(Math.atan2(mid('getX'), mid('getZ')), 0.5 - mid('getY') / (y0 - y1))) continue;
        // Hai mặt, để nhìn từ dưới không thủng
        for (const k of [0, 1, 2, 2, 1, 0, 3, 4, 5, 5, 4, 3]) out.push(a.getX(i + k), a.getY(i + k), a.getZ(i + k));
      }
      const s = new THREE.BufferGeometry();
      s.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
      soup.add(s, at(0, (y0 + y1) / 2, z, 0, 0, 0, 1, 1, deep), color, (p) => {
        const t = Math.min(1, Math.max(0, (y0 - p.y) / (y0 - y1)));
        const left = Math.min(1, Math.max(0, 0.5 + p.x / 0.3));
        const leg = 0.75 * t;
        return [[id('Hips'), 1 - leg], [id('UpperLegL'), leg * left], [id('UpperLegR'), leg * (1 - left)]].filter((x) => x[1] > 0.01);
      });
    },
  };
  extra?.(h);
  if (shape) for (const v of soup.v) shape(v);
  const skName = parts[0][0].includes('women') ? 'nu' : 'nam';
  if (!header.skeletons[skName]) saveSkeleton(skName, sk);
  soup.save(name, skName);
}

const SKIN = 0xd9a577;
const TAN = 0xb9794c;
const HAIR = 0x1d1714;
const face = { Eyebrows: HAIR, Eye: 0x120c0a, Earrings: null };
const torus = (r, t) => new THREE.TorusGeometry(r, t, 6, 18);
const ball = (r) => new THREE.IcosahedronGeometry(r, 1);
const flat = Math.PI / 2;
const M = 'modular_men__';

// Nhân vật chính: áo giao lĩnh chàm, đai đỏ, khăn vấn đầu đỏ, búi tóc, nón lá đeo lưng, hộ tâm trống đồng
const INDIGO = 0x2f4d86;
await makePerson(
  'hero',
  [
    [`${M}Suit`, 'Suit_Body', { Suit: INDIGO, White: 0xe9dcc0, Tie: 0xe9dcc0, Skin: SKIN }],
    [`${M}Suit`, 'Suit_Legs', { Suit: 0x2a2f3f }],
    [`${M}Beach`, 'Beach_Feet', { Skin: SKIN, Red_Dark: 0x5b3b22 }],
    [`${M}Suit`, 'Suit_Head', { ...face, Skin: SKIN, Hair: HAIR }],
  ],
  (h) => {
    h.on('Head', torus(0.118, 0.02), 0xc4281c, at(0, 1.735, 0.065, flat - 0.12, 0, 0, 1, 1.12, 1.3));
    h.on('Head', ball(0.065), HAIR, at(0, 1.9, -0.0));
    h.on('Head', torus(0.04, 0.014), 0xd9a441, at(0, 1.862, 0.005, flat, 0, 0));
    for (const s of [-1, 1]) h.on('Head', new THREE.ConeGeometry(0.028, 0.24, 4), 0xc4281c, at(s * 0.03, 1.64, -0.1, 0.35, 0, Math.PI + s * 0.2));
    h.on('Hips', new THREE.CylinderGeometry(0.185, 0.19, 0.1, 16), 0xb3261b, at(0, 1.0, 0.055, 0, 0, 0, 1, 1, 0.74));
    h.on('Hips', new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), 0xe0ad4a, at(0, 1.0, 0.195, flat, 0, 0));
    h.skirt(1.0, 0.58, 0.185, 0.27, INDIGO, { cut: (a, t) => t > 0.12 && Math.abs(Math.abs(a) - flat) < 0.35 });
    h.on('Chest', new THREE.CylinderGeometry(0.085, 0.095, 0.03, 16), 0xd09a3c, at(0, 1.3, 0.185, flat - 0.08, 0, 0));
    h.on('Chest', new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), 0xf3cf7a, at(0, 1.3, 0.19, flat - 0.08, 0, 0));
    h.on('Chest', new THREE.ConeGeometry(0.3, 0.2, 18), 0xe3cd92, at(0, 1.24, -0.16, -flat - 0.12, 0, 0));
    h.on('Chest', torus(0.29, 0.012), 0xb08a4a, at(0, 1.25, -0.07, -0.12, 0, 0));
  },
);

// Thợ rèn Đa Sỹ: mình trần, khố nâu, tạp dề da, khăn đỏ, ria
await makePerson(
  'tho_ren',
  [
    [`${M}Beach`, 'Beach_Body', { LightBrown: TAN, Skin: TAN }],
    [`${M}Beach`, 'Beach_Legs', { Skin: TAN, Red_Dark: 0x4a3526, White: 0x4a3526 }],
    [`${M}Beach`, 'Beach_Feet', { Skin: TAN, Red_Dark: 0x3b2618 }],
    [`${M}Beach`, 'Beach_Head', { ...face, Skin: TAN, Hair: HAIR }],
    [`${M}Worker`, 'Worker_Head', { Worker_Yellow: null, Skin: null, Eyebrows: null, Eye: null, Moustache: HAIR, Brown: null, Brown2: null, Grey: null, Black: null, LightBrown: null, Worker_Vest: null }],
  ],
  (h) => {
    h.on('Head', torus(0.12, 0.028), 0xb3261b, at(0, 1.745, 0.065, flat - 0.1, 0, 0, 1, 1.12, 1.3));
    h.skirt(1.22, 0.55, 0.19, 0.25, 0x6b4527, { cut: (a) => Math.abs(a) > 0.95 });
    h.on('Hips', new THREE.CylinderGeometry(0.19, 0.195, 0.07, 16), 0x2e2018, at(0, 1.02, 0.055, 0, 0, 0, 1, 1, 0.76));
  },
  (v) => {
    // To ngang hơn người thường
    if (v.p.y > 0.9 && v.p.y < 1.48) v.p.z = 0.05 + (v.p.z - 0.05) * 1.12;
  },
);

// Ông thủ từ: áo the đen dài, quần trắng, khăn đóng, râu tóc bạc
await makePerson(
  'thu_tu',
  [
    [`${M}Suit`, 'Suit_Body', { Suit: 0x2b2b3a, White: 0x2b2b3a, Tie: 0x2b2b3a, Skin: SKIN }],
    [`${M}Suit`, 'Suit_Legs', { Suit: 0xeeeae0 }],
    [`${M}Suit`, 'Suit_Feet', { Black: 0x1a1a1e }],
    [`${M}King`, 'King_Head', { ...face, Skin: SKIN, Hair_White: 0xf1f0ea, Gold: null }],
  ],
  (h) => {
    for (const [y, r] of [[1.76, 0.122], [1.795, 0.118], [1.83, 0.112]]) h.on('Head', torus(r, 0.026), 0x17171d, at(0, y, 0.06, flat - 0.08, 0, 0, 1, 1.1, 1));
    h.skirt(1.06, 0.36, 0.19, 0.31, 0x2b2b3a, { cut: (a, t) => t > 0.2 && Math.abs(Math.abs(a) - flat) < 0.2 });
    h.on('Chest', torus(0.1, 0.018), 0x2b2b3a, at(0, 1.5, 0.05, flat, 0, 0));
  },
);

// Bà hàng: áo tứ thân nâu, yếm đào, váy đen, thắt lưng xanh, khăn vấn, nón quai thao
const W = 'modular_women__Suit';
await makePerson(
  'ba_hang',
  [
    [W, 'Suit_Body', { Black: 0x8a4a2c, White: 0xe8705c, Skin: SKIN }],
    [W, 'Suit_Legs', { Black: 0x1f1a1e }],
    [W, 'Suit_Feet', { Black: 0x3b2618, Skin: SKIN }],
    [W, 'Suit_Head', { Skin: SKIN, Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: 0x120c0a }],
  ],
  (h) => {
    h.skirt(1.1, 0.14, 0.16, 0.33, 0x241d22);
    h.skirt(1.12, 0.5, 0.172, 0.31, 0x8a4a2c, { cut: (a) => Math.abs(a) < 0.75 });
    h.on('Hips', new THREE.CylinderGeometry(0.168, 0.178, 0.08, 16), 0x3f9a6a, at(0, 1.12, 0.055, 0, 0, 0, 1, 1, 0.84));
    for (const s of [-1, 1]) h.on('Hips', new THREE.BoxGeometry(0.05, 0.42, 0.015), 0x3f9a6a, at(s * 0.035, 0.9, 0.235, -0.12, 0, s * 0.08));
    h.on('Head', torus(0.125, 0.026), 0x4a1f2a, at(0, 1.76, 0.05, flat - 0.1, 0, 0, 1, 1.1, 1.2));
    h.on('Head', new THREE.CylinderGeometry(0.36, 0.38, 0.07, 24), 0xe6d29c, at(0, 1.87, 0.02, -0.22, 0, 0));
    h.on('Head', new THREE.CylinderGeometry(0.385, 0.385, 0.018, 24), 0xb08a4a, at(0, 1.835, 0.028, -0.22, 0, 0));
  },
);

// Đồng Nhân: chiến binh đồng đội mũ lông chim như hình trên trống đồng. Màu là độ đậm nhạt, game tự nhân màu đồng
const B1 = 0xffffff;
const B2 = 0xb8b8b8;
const B3 = 0x7e7e7e;
await makePerson(
  'dong_nhan',
  [
    [`${M}Beach`, 'Beach_Body', { LightBrown: B1, Skin: B1 }],
    [`${M}Beach`, 'Beach_Legs', { Skin: B1, Red_Dark: B2, White: B3 }],
    [`${M}Beach`, 'Beach_Feet', { Skin: B1, Red_Dark: B3 }],
    [`${M}Beach`, 'Beach_Head', { Skin: B1, Hair: null, Eyebrows: B3, Eye: B3, Earrings: B2 }],
  ],
  (h) => {
    h.on('Head', new THREE.SphereGeometry(0.135, 12, 8, 0, 6.3, 0, 1.75), B2, at(0, 1.72, 0.05, -0.1, 0, 0, 1, 1.05, 1.12));
    h.on('Head', torus(0.135, 0.022), B3, at(0, 1.735, 0.055, flat - 0.1, 0, 0, 1, 1.12, 1));
    for (let i = -3; i <= 3; i++) h.on('Head', new THREE.ConeGeometry(0.035, 0.3, 4), i % 2 ? B2 : B1, at(i * 0.05, 1.93 - Math.abs(i) * 0.02, -0.02, -0.25, 0, -i * 0.2, 1, 1, 0.5));
    h.on('Chest', new THREE.CylinderGeometry(0.13, 0.145, 0.04, 18), B2, at(0, 1.28, 0.19, flat - 0.08, 0, 0));
    h.on('Chest', torus(0.09, 0.012), B3, at(0, 1.285, 0.212, -0.08, 0, 0));
    h.on('Chest', new THREE.ConeGeometry(0.04, 0.05, 8), B1, at(0, 1.285, 0.22, flat - 0.08, 0, 0));
    h.on('Hips', new THREE.CylinderGeometry(0.2, 0.205, 0.1, 16), B3, at(0, 1.0, 0.055, 0, 0, 0, 1, 1, 0.78));
    h.skirt(1.0, 0.5, 0.195, 0.26, B2, { cut: (a, t) => t > 0.1 && Math.abs(Math.abs(a) - flat) < 0.75 });
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1;
      h.on(`UpperArm${s}`, ball(0.105), B2, at(k * 0.19, 1.46, 0.06, 0, 0, 0, 1, 0.8, 1));
      h.on(`LowerArm${s}`, new THREE.CylinderGeometry(0.056, 0.05, 0.13, 10), B3, at(k * 0.46, 1.43, 0.075, 0, 0, flat));
      h.on(`LowerLeg${s}`, new THREE.CylinderGeometry(0.085, 0.07, 0.24, 10), B3, at(k * 0.12, 0.3, 0.065));
    }
  },
  (v) => {
    // Vai, ngực nở
    const k = v.p.y > 0.95 && v.p.y < 1.5 ? 1.18 : 1.06;
    v.p.z = 0.05 + (v.p.z - 0.05) * k;
    if (v.p.y < 0.9) v.p.x = Math.sign(v.p.x) * 0.12 + (v.p.x - Math.sign(v.p.x) * 0.12) * 1.18;
  },
);

// ---------- Thú ----------
async function animal(name, file, scale, keep, colors, clips, warp) {
  const g = await load(file);
  g.scene.scale.setScalar(scale);
  g.scene.updateMatrixWorld(true);
  const sk = readSkeleton(g.scene, keep);
  const soup = new Soup();
  g.scene.traverse((o) => {
    if (o.isSkinnedMesh && colors[o.material.name] !== null) skinnedPart(soup, o, sk, colors[o.material.name], { warp });
  });
  saveSkeleton(name, sk);
  soup.save(name, name);
  for (const [clip, out, fps] of clips) saveClip(name, sk, g.scene, g.animations.find((a) => a.name.endsWith(`|${clip}`)), out, fps);
}
const noPole = (n) => !/^(Pole|Ear[2-4]|_end)/.test(n);
// Kéo đỉnh lại gần (k < 1) hoặc ra xa (k > 1) đường nối xương với xương con
const seg = new THREE.Line3();
const near = new THREE.Vector3();
function fatten(p, bone, k) {
  const child = bone.children[0];
  bone.getWorldPosition(seg.start);
  if (!child) return;
  child.getWorldPosition(seg.end);
  seg.closestPointToPoint(p, true, near);
  p.sub(near).multiplyScalar(k).add(near);
}
// Hổ: thân sói làm bè ra, chân to, đuôi thon, tai ngắn, đầu tròn. Vằn do game vẽ bằng texture
await animal(
  'ho',
  'animals_pack__Wolf',
  0.42,
  noPole,
  { Main: 0xffffff, Main_Light: 0xf4f0e6, Eyes_Black: 0xffc83c, Nose: 0x4a3038 },
  [['Idle', 'dung', 8], ['Walk', 'di', 18], ['Gallop', 'chay', 24], ['Attack', 'vo', 20]],
  (p, bone) => {
    if (bone.name.startsWith('Tail')) return fatten(p, bone, 0.5);
    if (/LowerLeg|UpperLeg|^FF|^IK/.test(bone.name)) fatten(p, bone, 1.4);
    const head = THREE.MathUtils.smoothstep(p.z, 0.56, 0.74);
    p.x *= 1.45 + head * 0.3;
    // Tai thấp xuống, mõm ngắn lại, đầu to ra
    if (head > 0 && p.y > 0.96) p.y = 0.96 + (p.y - 0.96) * 0.45;
    if (p.z > 0.9) p.z = 0.9 + (p.z - 0.9) * 0.68;
    p.y += head * (p.y - 0.84) * 0.22;
    // Bụng, ức dày hơn
    if (!head && p.y > 0.45 && p.y < 0.72) p.y -= (0.72 - p.y) * 0.25;
  },
);
await animal(
  'trau',
  'animals_pack__Bull',
  0.29,
  noPole,
  { Main: 0x4a4a52, Muzzle: 0x6b5c58, Hooves: 0x2c2622, Main_Light: 0x5d5b60, Eye_Black: 0x141414, Eye_White: 0xe7e7e7, Horns: 0x8d8672 },
  [['Idle', 'dung', 8], ['Eating', 'gam_co', 8]],
);

// ---------- Cây cỏ, đồ làng ----------
const G1 = 0x6fa544;
const G2 = 0x4f8a3a;
const G3 = 0x3c7034;
const WOOD = 0x7a5636;
async function still(name, file, colors, extra) {
  const g = await load(file);
  const soup = new Soup();
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const c = colors[o.material.name];
    if (c === undefined) throw new Error(`${name}: thiếu màu ${o.material.name}`);
    if (c !== null) soup.add(o.geometry, o.matrixWorld, c);
  });
  extra?.(soup);
  soup.save(name);
}
await still('dua', 'crops_pack__PalmTree_4', { Wood: 0x8a6a48, Green_Tree: G1, DarkGreen_Tree: G2, Coconuts: 0x9aa64a });
for (const i of [1, 5]) await still(`cay_${i}`, `nature_pack__CommonTree_${i}`, { Wood: WOOD, Green: i === 5 ? G1 : G2, DarkGreen: G3 });
for (const i of [1, 2]) await still(`bui_${i}`, `nature_pack__Bush_${i}`, { Green: i === 1 ? G2 : G1 });
await still('hoa', 'nature_pack__Flowers', { Green: G2, Cyan: 0xe8546a, Yellow: 0xffd65a });
await still('sen', 'nature_pack__Lilypad', { Green: G2, Pink: 0xf08ab4 });
for (const i of [1, 2, 3]) await still(`da_${i}`, `nature_pack__Rock_${i}`, { Rock: 0x9a958a });
await still('rom', 'medieval_village_pack__Hay', { Hay: 0xd8b45a });
await still('xe', 'medieval_village_pack__Cart', { Wood: WOOD, Red: 0x9a6a3c, Beige: 0xd8b45a, DarkWood: 0x4b321d, Stone_Dark: 0x5a4a3a });
await still('hom', 'medieval_village_pack__Crate', { DarkWood: 0x5a3a20, Wood: 0x8f6538 });
await still('bao', 'medieval_village_pack__Bag', { Bag: 0xc4a872 });
await still('ghe', 'medieval_village_pack__Bench_1', { Wood: WOOD });
await still('noi', 'medieval_village_pack__Cauldron', { DarkMetal: 0x3f4146, Stone: 0x6b6a68, Soup: 0xc98a4a, Orange: 0xe8843a });

// Tinh linh cây: cây khô làm thân và tay, thêm chùm lá ở đầu cành, hốc miệng
const rnd = (i) => Math.abs(Math.sin(i * 127.1) * 43758.5) % 1;
await still('tinh_cay', 'nature_pack__CommonTree_Dead_1', { Wood: 0x7d5734 }, (soup) => {
  for (const { p } of soup.v) {
    const k = 0.75 + 2.05 * (1 - THREE.MathUtils.smoothstep(p.y, 0.3, 1.1));
    // Xoay cho hai cành chính dang sang hai bên, mặt trước là thân trơn
    p.set(p.z * k - 0.12, p.y, -p.x * k);
  }
  const tips = [];
  for (const { p } of [...soup.v].sort((a, b) => b.p.length() - a.p.length())) if (p.y > 1 && tips.every((t) => t.distanceTo(p) > 0.42)) tips.push(p.clone());
  tips.slice(0, 8).forEach((t, i) => soup.add(ball(0.27 + rnd(i) * 0.12), at(t.x, t.y, t.z, i, i * 2, 0, 1, 0.75, 1), [0x4f8a3a, 0x6fa544, 0x3c7034][i % 3]));
  soup.add(ball(0.1), at(0, 0.36, 0.2, 0, 0, 0, 1.2, 0.7, 0.6), 0x1c100a);
});

// Khóm tre: nhiều thân nghiêng nhẹ, lá rủ ở nửa trên
{
  const g = await load('crops_pack__Bamboo_4');
  const soup = new Soup();
  const blade = new THREE.ConeGeometry(0.075, 0.62, 3);
  blade.translate(0, -0.31, 0);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    const d = 0.12 + rnd(i) * 0.38;
    const m = at(Math.cos(a) * d, 0, Math.sin(a) * d, Math.sin(a) * 0.1, a, -Math.cos(a) * 0.1, 1.9, 1.5 + rnd(i + 9) * 0.6, 1.9);
    g.scene.traverse((o) => {
      if (o.isMesh && o.material.name === 'Green') soup.add(o.geometry, m.clone().multiply(o.matrixWorld), i % 2 ? 0x8fb052 : 0xa8b04e);
    });
    for (let j = 0; j < 15; j++) {
      const p = new THREE.Vector3(0, 1.15 + (j / 15) * 1.55, 0).applyMatrix4(m);
      const b = j * 2.3 + i;
      soup.add(blade, at(p.x, p.y, p.z, 0, -b, 0.75 + rnd(i * 20 + j) * 0.5, 1 + rnd(j) * 0.5, 1 + rnd(j) * 0.5, 0.35), [0x5c9440, 0x74a848, 0x4f8238][(i + j) % 3]);
    }
  }
  soup.save('khom_tre');
}

const json = Buffer.from(JSON.stringify(header));
const pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length + pad.length);
fs.writeFileSync(OUT, Buffer.concat([len, json, pad, ...chunks]));
console.log(OUT, Math.round(fs.statSync(OUT).size / 1024), 'KB; phần mô tả', Math.round(json.length / 1024), 'KB');

// Nén model nhân vật chính (Meshy, GLB có xương Mixamo) cho điện thoại: giảm mặt lưới, bỏ kênh thừa trong động tác.
// Ảnh da đã thu nhỏ sẵn bằng tools/anh_nhan_vat.py.
// Cách chạy: node tools/nen_nhan_vat.mjs <file gốc.glb> <da.jpg> <noi.jpg> [số mặt]
import fs from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const [, , SRC, DA, NOI, FACES = '14000'] = process.argv;
const OUT = 'src/assets/nhan_vat.glb';
const buf = fs.readFileSync(SRC);
const jsonLen = buf.readUInt32LE(12);
const g = JSON.parse(buf.subarray(20, 20 + jsonLen).toString());
const bin = buf.subarray(28 + jsonLen);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function read(i) {
  const a = g.accessors[i];
  const v = g.bufferViews[a.bufferView];
  const T = TYPE[a.componentType];
  const n = a.count * SIZE[a.type];
  const at = (v.byteOffset || 0) + (a.byteOffset || 0);
  return new T(Uint8Array.from(bin.subarray(at, at + n * T.BYTES_PER_ELEMENT)).buffer);
}

const chunks = [];
let size = 0;
const views = [];
const accessors = [];
function view(data, target) {
  const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const pad = Buffer.alloc((4 - (b.length % 4)) % 4);
  views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target && { target }) });
  chunks.push(b, pad);
  size += b.length + pad.length;
  return views.length - 1;
}
function acc(data, type, componentType, extra = {}, target) {
  accessors.push({ bufferView: view(data, target), componentType, count: data.length / SIZE[type], type, ...extra });
  return accessors.length - 1;
}

const prim = g.meshes[0].primitives[0];
const A = Object.fromEntries(Object.entries(prim.attributes).map(([k, i]) => [k, read(i)]));
const count = A.POSITION.length / 3;
const attr = new Float32Array(count * 5);
for (let i = 0; i < count; i++) {
  attr.set(A.NORMAL.subarray(i * 3, i * 3 + 3), i * 5);
  attr.set(A.TEXCOORD_0.subarray(i * 2, i * 2 + 2), i * 5 + 3);
}
await MeshoptSimplifier.ready;
const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(
  new Uint32Array(read(prim.indices)), A.POSITION, 3, attr, 5, [0.4, 0.4, 0.4, 1, 1], null, FACES * 3, 0.05, [],
);
// Chỉ giữ đỉnh còn dùng
const map = new Map();
const index = new Uint16Array(idx.length);
idx.forEach((v, i) => {
  if (!map.has(v)) map.set(v, map.size);
  index[i] = map.get(v);
});
if (map.size > 65535) throw new Error('Quá nhiều đỉnh');
const pick = (src, n, T = src.constructor, f = (x) => x) => {
  const out = new T(map.size * n);
  for (const [from, to] of map) for (let k = 0; k < n; k++) out[to * n + k] = f(src[from * n + k]);
  return out;
};
const pos = pick(A.POSITION, 3);
const min = [0, 1, 2].map((k) => pos.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity));
const max = [0, 1, 2].map((k) => pos.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity));
const mesh = {
  attributes: {
    POSITION: acc(pos, 'VEC3', 5126, { min, max }, 34962),
    NORMAL: acc(pick(A.NORMAL, 3), 'VEC3', 5126, {}, 34962),
    TEXCOORD_0: acc(pick(A.TEXCOORD_0, 2), 'VEC2', 5126, {}, 34962),
    JOINTS_0: acc(pick(A.JOINTS_0, 4), 'VEC4', 5121, {}, 34962),
    WEIGHTS_0: acc(pick(A.WEIGHTS_0, 4), 'VEC4', 5126, {}, 34962),
  },
  indices: acc(index, 'SCALAR', 5123, {}, 34963),
  material: 0,
};

// Động tác: chỉ giữ góc xoay (16 bit) và vị trí hông
const times = new Map();
const animations = g.animations.map((a) => {
  const samplers = [];
  const channels = [];
  for (const c of a.channels) {
    const path = c.target.path;
    const hips = g.nodes[c.target.node].name === 'mixamorig:Hips';
    if (path !== 'rotation' && !(path === 'translation' && hips)) continue;
    const s = a.samplers[c.sampler];
    const t = read(s.input);
    const key = t.join();
    if (!times.has(key)) times.set(key, acc(t, 'SCALAR', 5126, { min: [t[0]], max: [t[t.length - 1]] }));
    const v = read(s.output);
    const output = path === 'rotation' ? acc(Int16Array.from(v, (x) => Math.round(x * 32767)), 'VEC4', 5122, { normalized: true }) : acc(v, 'VEC3', 5126);
    channels.push({ sampler: samplers.push({ input: times.get(key), output, interpolation: s.interpolation }) - 1, target: c.target });
  }
  return { name: a.name, samplers, channels };
});

const skin = g.skins[0];
const out = {
  asset: { version: '2.0', generator: 'nen_nhan_vat.mjs', copyright: 'Model made with Meshy (https://www.meshy.ai), CC BY 4.0' },
  scene: 0,
  scenes: g.scenes,
  nodes: g.nodes,
  meshes: [{ name: 'than', primitives: [mesh] }],
  skins: [{ ...skin, inverseBindMatrices: acc(read(skin.inverseBindMatrices), 'MAT4', 5126) }],
  animations,
  materials: [{ name: 'da', normalTexture: { index: 1 }, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.7 } }],
  textures: [{ source: 0 }, { source: 1 }],
  images: [DA, NOI].map((f) => ({ mimeType: 'image/jpeg', bufferView: view(fs.readFileSync(f)) })),
  accessors,
  bufferViews: views,
  buffers: [{ byteLength: size }],
};
let json = Buffer.from(JSON.stringify(out));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20);
[0x46546c67, 2, 28 + json.length + size, json.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4));
const bh = Buffer.alloc(8);
bh.writeUInt32LE(size, 0);
bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(OUT, Buffer.concat([head, json, bh, ...chunks]));
console.log(`${OUT}: ${idx.length / 3} mặt, ${map.size} đỉnh, sai số ${err.toFixed(4)}, ${((28 + json.length + size) / 1024).toFixed(0)} KB`);

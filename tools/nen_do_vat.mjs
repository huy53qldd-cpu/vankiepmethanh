// Nén model đồ vật đứng yên (Tencent HY 3D, một khối) cho điện thoại. Quái dùng gan_xuong_ho.py, gan_xuong_cay.py.
// Việc làm:
// giảm mặt lưới, thu nhỏ ảnh, dựng đứng, chân ở y = 0, tâm ở giữa, đúng số mét.
// Cách chạy: node tools/nen_do_vat.mjs <tên> <file gốc.glb> [--mat số mặt] [--cao số mét] [--anh cỡ ảnh] [--xoay độ quanh trục đứng]
// Ghi ra src/assets/do-vat/<tên>.glb, vũ khí (muc: 'vu-khi') ra src/assets/vu-khi/<tên>.glb. Món có trong bảng MON thì không cần ghi thêm số.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

// cao: mét trong game, kể cả sừng hay nụ sen trên đỉnh. Trụ 2,8 m thì ô lồng đèn ở khoảng 2,1 m, khớp chỗ đặt lửa của phòng mẫu.
const MON = {
  tru_bieu: { mat: 2500, cao: 2.8, anh: 512 },
  cong_lang: { mat: 9000, cao: 4.6, anh: 1024 },
  '1_trong_dong_co_chim_dat': { mat: 6500, cao: 4.8, anh: 1024 },
  '2_cong_thanh_da_ong_sap': { mat: 9000, cao: 5.8, anh: 1024 },
  '3_goc_da_co_thu_re_banh': { mat: 4500, cao: 5.4, anh: 512 },
  '4_bia_da_tran_yem_gay': { mat: 3200, cao: 3.7, anh: 512 },
  '5_than_cay_muc_da_reu': { mat: 3500, cao: 2.2, anh: 512 },
  // Map 14 Cổ Loa
  co_loa_cong_thanh: { mat: 14000, cao: 7.5, anh: 1024, qua_moi_noi: 1, giu_anh: 30 },
  co_loa_dien_ngu_trieu: { mat: 14000, cao: 7.5, anh: 1024, qua_moi_noi: 1, giu_anh: 30 },
  co_loa_u_hoa_hoi: { mat: 4000, cao: 4.2, anh: 512, qua_moi_noi: 1, giu_anh: 30 },
  co_loa_gieng_ngoc: { mat: 14000, cao: 7, anh: 1024, qua_moi_noi: 1, giu_anh: 30 },
  co_loa_rao_coc: { mat: 1800, cao: 2.2, anh: 512, qua_moi_noi: 1, giu_anh: 30 },
  cung_go: { mat: 1500, cao: 1.3, anh: 512, muc: 'vu-khi' },
  ngoc_tho: { mat: 400, cao: 0.08, anh: 128, muc: 'vu-khi' },
  dai_kiem_dong: { mat: 2500, cao: 2.35, anh: 512, muc: 'vu-khi' },
  // Vũ khí nghề (file gốc ở nguon-hinh/vu-khi-nghe/, bảng id trong README.md của thư mục)
  ds_gi: { mat: 2500, cao: 2.0, anh: 512, muc: 'vu-khi' },
  ds_rx: { mat: 3000, cao: 1.45, anh: 512, muc: 'vu-khi' },
  ds_dg: { mat: 1500, cao: 0.4, anh: 512, muc: 'vu-khi' },
  ds_kh: { mat: 2800, cao: 0.72, anh: 512, muc: 'vu-khi' },
  tt_dk: { mat: 2500, cao: 1.06, anh: 512, muc: 'vu-khi' },
  xt_cu: { mat: 3000, cao: 1.3, anh: 512, muc: 'vu-khi' },
  xt_no: { mat: 3000, dai: 0.86, xoay: 90, anh: 512, muc: 'vu-khi' },
  xt_pc: { mat: 2400, dai: 0.34, anh: 512, muc: 'vu-khi' },
  xt_at: { mat: 3000, cao: 1.0, anh: 512, muc: 'vu-khi' },
  ps_cc: { mat: 2500, cao: 0.7, anh: 512, muc: 'vu-khi' },
  ps_gt: { mat: 2500, cao: 1.5, anh: 512, muc: 'vu-khi' },
  ps_ql: { mat: 2800, cao: 0.72, anh: 512, muc: 'vu-khi' },
  ps_bu: { mat: 1200, cao: 0.3, anh: 512, muc: 'vu-khi' },
  tt_nb: { mat: 1400, cao: 0.34, anh: 512, muc: 'vu-khi' },
  ds_tv: { mat: 1600, dai: 0.52, anh: 512, muc: 'vu-khi' },
  xt_lc: { mat: 1400, dai: 0.26, anh: 512, muc: 'vu-khi' },
  ps_qb: { mat: 1600, cao: 0.42, anh: 512, muc: 'vu-khi' },
  // Quái đặc hữu 3D Map 2 -> Map 7 (Tencent HY 3D -> src/assets/quai-vat/)
  quai_m2_giap_giai: { mat: 3600, cao: 1.38, anh: 512, muc: 'quai-vat' },
  quai_m2_tinh_linh_suoi: { mat: 3200, cao: 2.02, anh: 512, muc: 'quai-vat' },
  quai_m3_son_mieu: { mat: 4000, cao: 1.92, anh: 512, muc: 'quai-vat' },
  quai_m3_truc_tien_hau: { mat: 3600, cao: 1.82, anh: 512, muc: 'quai-vat' },
  quai_m4_thach_giap: { mat: 4200, cao: 2.12, anh: 512, muc: 'quai-vat' },
  quai_m4_doi_huyet: { mat: 2900, cao: 1.42, anh: 512, muc: 'quai-vat' },
  quai_m5_ngac_ngu: { mat: 3800, cao: 0.54, anh: 512, muc: 'quai-vat' },
  quai_m5_ma_troi: { mat: 2700, cao: 1.52, anh: 512, muc: 'quai-vat' },
  quai_m6_cuong_phong: { mat: 4200, cao: 1.98, anh: 512, muc: 'quai-vat' },
  quai_m6_ung_yeu: { mat: 3400, cao: 1.62, anh: 512, muc: 'quai-vat' },
  quai_m7_bu_nhin: { mat: 3400, cao: 2.05, anh: 512, muc: 'quai-vat' },
  // Thú và nỗi sợ xưa (HUY duyệt 2026-12-22)
  quai_m25_thanh_hoa_ve: { mat: 5000, cao: 1.25, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  boss_ngu_tinh_tran_hai: { mat: 12000, cao: 1.45, xoay: 90, anh: 1024, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m30_long_ve_vuc: { mat: 6000, cao: 1.3, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m24_san_ho_giap: { mat: 6000, cao: 1.45, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m26_thach_hoa_binh: { mat: 5500, cao: 1.55, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m28_nham_giap_giai: { mat: 6500, cao: 1.75, xoay: 78.5, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m12_sa_giap_giai: { mat: 5000, cao: 1.65, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m17_dam_trach_xa: { mat: 5500, cao: 1.7, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m21_cua_bien_giap: { mat: 6500, cao: 1.45, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m22_hai_au_da: { mat: 6000, cao: 1.65, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m7_co_trung_su: { mat: 5000, cao: 0.78, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m8_ho_phap_da: { mat: 6500, cao: 1.25, xoay: 90, lechX: 0.4, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 60 },
  quai_m9_yeu_binh: { mat: 5000, cao: 0.95, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m9_hac_phap_su: { mat: 6000, cao: 1.15, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  quai_m10_thien_loi_si: { mat: 7500, cao: 1.6, xoay: 90, anh: 512, muc: 'quai-vat', qua_moi_noi: 1, giu_anh: 30 },
  // Thiên Thần Binh ở màn chọn nhân vật (docs/DeXuat_ThienThanBinh.md). bong: giữ ảnh độ bóng kim loại. nghieng: xoay cho vũ khí đứng thẳng, mũi lên trên.
  ttb_dai: { mat: 14000, cao: 1.05, anh: 2048, muc: 'thien-than-binh', bong: 1 },
  ttb_nam: { mat: 20000, cao: 2.05, anh: 2048, muc: 'thien-than-binh', bong: 1 },
  ttb_nu: { mat: 20000, cao: 1.95, anh: 2048, muc: 'thien-than-binh', bong: 1 },
  ttb_do_than_kich: { mat: 9000, cao: 2.6, anh: 1024, muc: 'thien-than-binh', bong: 1, nghieng: 63.1 },
  ttb_tich_diet: { mat: 9000, cao: 1.5, anh: 1024, muc: 'thien-than-binh', bong: 1, nghieng: 61.8 }, // nén xong chạy tools/nan_thang_kiem.py, xem BAN_GIAO.md
  ttb_thien_ha_phien: { mat: 9000, cao: 0.95, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_lac_hong_than_no: { mat: 9000, dai: 1.3, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_tan_vien_phu: { mat: 9000, cao: 1.6, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_hong_bang_cung: { mat: 9000, dai: 1.6, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_thien_phat_truong: { mat: 9000, cao: 1.9, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_tang_tinh_cham: { mat: 3000, cao: 1, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_luan_hoi_chau: { mat: 13000, dai: 1.2, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_nghich_lan: { mat: 6000, cao: 1.15, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_thai_so: { mat: 9000, cao: 1, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_nhat_di: { mat: 9000, dai: 1.3, anh: 1024, muc: 'thien-than-binh', bong: 1, qua_moi_noi: 1, giu_anh: 30 },
  ttb_nhan_dan: { mat: 220, cao: 0.034, anh: 256, muc: 'thien-than-binh', qua_moi_noi: 1 }, // con nhạn của Nhật Di, chỉ dùng cho tools/ghep_dan_tranh.py
};
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { mat: { type: 'string' }, cao: { type: 'string' }, dai: { type: 'string' }, anh: { type: 'string' }, xoay: { type: 'string' }, nghieng: { type: 'string' } },
});
const [name, SRC] = positionals;
if (!/^[a-z0-9_]+$/.test(name || '') || !SRC) throw new Error('Cách chạy: node tools/nen_do_vat.mjs <tên> <file gốc.glb>');
const opt = { xoay: 0, nghieng: 0, muc: 'do-vat', ...MON[name], ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, Number(v)])) };
if (!(opt.mat > 0) || !(opt.anh > 0) || (!(opt.cao > 0) && !(opt.dai > 0))) {
  throw new Error(`"${name}" không có đủ thông số trong bảng MON, cần --mat, --anh và --cao (hoặc --dai)`);
}

const buf = fs.readFileSync(SRC);
if (buf.toString('latin1', 0, 4) !== 'glTF') throw new Error('Không phải file GLB');
const jsonLen = buf.readUInt32LE(12);
const g = JSON.parse(buf.subarray(20, 20 + jsonLen).toString());
const bin = buf.subarray(28 + jsonLen);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3 };
const TYPE = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function read(i) {
  const a = g.accessors[i];
  const v = g.bufferViews[a.bufferView];
  const T = TYPE[a.componentType];
  const n = a.count * SIZE[a.type] * T.BYTES_PER_ELEMENT;
  if (v.byteStride && v.byteStride !== n / a.count) throw new Error('Dữ liệu đan xen, chưa hỗ trợ');
  const at = (v.byteOffset || 0) + (a.byteOffset || 0);
  return new T(Uint8Array.from(bin.subarray(at, at + n)).buffer);
}

// Tìm khối duy nhất và phép xoay của nó
const found = [];
(function walk(ids, parent) {
  for (const id of ids) {
    const n = g.nodes[id];
    const m = n.matrix
      ? new Matrix4().fromArray(n.matrix)
      : new Matrix4().compose(new Vector3(...(n.translation || [0, 0, 0])), new Quaternion(...(n.rotation || [0, 0, 0, 1])), new Vector3(...(n.scale || [1, 1, 1])));
    m.premultiply(parent);
    if (n.mesh !== undefined) for (const prim of g.meshes[n.mesh].primitives) found.push({ prim, m });
    walk(n.children || [], m);
  }
})(g.scenes[g.scene || 0].nodes, new Matrix4().makeRotationFromEuler(new Euler(0, (opt.xoay * Math.PI) / 180, (opt.nghieng * Math.PI) / 180)));
if (found.length !== 1) throw new Error(`Cần đúng 1 khối, file có ${found.length}`);
const { prim, m } = found[0];
const P = read(prim.attributes.POSITION);
const N = read(prim.attributes.NORMAL);
const UV = read(prim.attributes.TEXCOORD_0);
const count = P.length / 3;
const v3 = new Vector3();
const turn = new Matrix3().getNormalMatrix(m);
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < count; i++) {
  v3.fromArray(P, i * 3).applyMatrix4(m).toArray(P, i * 3);
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i * 3 + k]);
    max[k] = Math.max(max[k], P[i * 3 + k]);
  }
  v3.fromArray(N, i * 3).applyMatrix3(turn).normalize().toArray(N, i * 3);
}
const maxSpan = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
const scale = opt.dai > 0 ? opt.dai / maxSpan : opt.cao / (max[1] - min[1]);
const origin = [(min[0] + max[0]) / 2 - (opt.lechX || 0) / scale, min[1], (min[2] + max[2]) / 2]; // lechX: mét, dời thân về giữa khi đuôi vắt sang một bên
for (let i = 0; i < P.length; i++) P[i] = (P[i] - origin[i % 3]) * scale;

const attr = new Float32Array(count * 5);
for (let i = 0; i < count; i++) {
  attr.set(N.subarray(i * 3, i * 3 + 3), i * 5);
  attr.set(UV.subarray(i * 2, i * 2 + 2), i * 5 + 3);
}
await MeshoptSimplifier.ready;
const source = new Uint32Array(read(prim.indices));
const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(source, P, 3, attr, 5, [0.4, 0.4, 0.4, opt.giu_anh || 1, opt.giu_anh || 1], null, opt.mat * 3, opt.sai || 0.1, opt.qua_moi_noi ? ['Prune', 'Permissive'] : ['Prune']);
// Chỉ giữ đỉnh còn dùng
const map = new Map();
const index = new Uint16Array(idx.length);
idx.forEach((v, i) => {
  if (!map.has(v)) map.set(v, map.size);
  index[i] = map.get(v);
});
if (map.size > 65535) throw new Error('Quá nhiều đỉnh');
const pick = (src, n) => {
  const out = new Float32Array(map.size * n);
  for (const [from, to] of map) out.set(src.subarray(from * n, from * n + n), to * n);
  return out;
};

const chunks = [];
let size = 0;
const bufferViews = [];
const accessors = [];
function view(data, target) {
  const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const pad = Buffer.alloc((4 - (b.length % 4)) % 4);
  bufferViews.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target && { target }) });
  chunks.push(b, pad);
  size += b.length + pad.length;
  return bufferViews.length - 1;
}
function acc(data, type, componentType, target, extra) {
  return accessors.push({ bufferView: view(data, target), componentType, count: data.length / SIZE[type], type, ...extra }) - 1;
}
const pos = pick(P, 3);
// Giảm mặt có thể làm chân nhích lên một chút
const foot = pos.reduce((a, v, i) => (i % 3 === 1 ? Math.min(a, v) : a), Infinity);
for (let i = 1; i < pos.length; i += 3) pos[i] -= foot;
const edge = (f, from) => [0, 1, 2].map((k) => pos.reduce((a, v, i) => (i % 3 === k ? f(a, v) : a), from));
const box = { min: edge(Math.min, Infinity), max: edge(Math.max, -Infinity) };
const primitive = {
  attributes: {
    POSITION: acc(pos, 'VEC3', 5126, 34962, box),
    NORMAL: acc(pick(N, 3), 'VEC3', 5126, 34962),
    TEXCOORD_0: acc(pick(UV, 2), 'VEC2', 5126, 34962),
  },
  indices: acc(index, 'SCALAR', 5123, 34963),
  material: 0,
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'do-vat-'));
let files;
try {
  const baseArgs = ['-I', '-X', 'utf8', path.join(import.meta.dirname, 'anh_do_vat.py'), path.resolve(SRC), tmp, String(opt.anh)];
  try {
    execFileSync('python', baseArgs, { stdio: 'inherit' });
  } catch {
    execFileSync('py', ['-3.13', ...baseArgs], { stdio: 'inherit' });
  }
  files = ['mau.jpg', 'noi.jpg', ...(opt.bong ? ['bong.jpg'] : [])].map((f) => path.join(tmp, f)).filter(fs.existsSync).map((f) => fs.readFileSync(f));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
const out = {
  asset: { version: '2.0', generator: 'nen_do_vat.mjs', copyright: 'AI-generated with Tencent HY 3D (https://hy3d.tencent.ai)' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name, mesh: 0 }],
  meshes: [{ name, primitives: [primitive] }],
  materials: [{ name, ...(files[1] && { normalTexture: { index: 1 } }), pbrMetallicRoughness: { baseColorTexture: { index: 0 }, ...(files[2] ? { metallicRoughnessTexture: { index: 2 }, metallicFactor: 1, roughnessFactor: 1 } : { metallicFactor: 0, roughnessFactor: 0.8 }) } }],
  textures: files.map((_, source) => ({ source })),
  images: files.map((f) => ({ mimeType: 'image/jpeg', bufferView: view(f) })),
  accessors,
  bufferViews,
};
out.buffers = [{ byteLength: size }];
let json = Buffer.from(JSON.stringify(out));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const head = Buffer.alloc(20);
[0x46546c67, 2, 28 + json.length + size, json.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4));
const bh = Buffer.alloc(8);
bh.writeUInt32LE(size, 0);
bh.writeUInt32LE(0x004e4942, 4);
const OUT = path.join(import.meta.dirname, '../src/assets', opt.muc, `${name}.glb`);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([head, json, bh, ...chunks]));
const faces = idx.length / 3;
const dims = [0, 1, 2].map((k) => (box.max[k] - box.min[k]).toFixed(2));
console.log(`${name}.glb: ${source.length / 3} -> ${faces} mặt, ${map.size} đỉnh, sai số ${err.toFixed(4)}`);
console.log(`rộng ${dims[0]} m, cao ${dims[1]} m, sâu ${dims[2]} m, nặng ${((28 + json.length + size) / 1024).toFixed(0)} KB`);
if (faces > opt.mat * 1.1) console.log(`CHÚ Ý: không giảm được tới ${opt.mat} mặt`);

// Giảm số mặt lưới, giữ đường nối ảnh da. tools/gan_do_mac.py gọi file này.
// Cách chạy: node tools/giam_mat.mjs <vào.bin> <ra.bin> <số đỉnh> <số mặt muốn có>
// vào.bin: vị trí (f32 x3), hướng mặt (f32 x3), toạ độ ảnh (f32 x2), chỉ số (u32). ra.bin: chỉ số (u32).
import fs from 'node:fs';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

const [, , IN, OUT, N, FACES] = process.argv;
const n = +N;
const b = Uint8Array.from(fs.readFileSync(IN)).buffer;
const pos = new Float32Array(b, 0, n * 3);
const nor = new Float32Array(b, n * 12, n * 3);
const uv = new Float32Array(b, n * 24, n * 2);
const idx = new Uint32Array(b, n * 32);
const attr = new Float32Array(n * 5);
for (let i = 0; i < n; i++) {
  attr.set(nor.subarray(i * 3, i * 3 + 3), i * 5);
  attr.set(uv.subarray(i * 2, i * 2 + 2), i * 5 + 3);
}
await MeshoptSimplifier.ready;
const [out, err] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, attr, 5, [0.3, 0.3, 0.3, 1, 1], null, FACES * 3, 0.1, []);
fs.writeFileSync(OUT, out);
console.log(`${idx.length / 3} -> ${out.length / 3} mặt, sai số ${err.toFixed(4)}`);

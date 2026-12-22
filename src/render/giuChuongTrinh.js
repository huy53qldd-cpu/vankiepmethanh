import * as THREE from 'three';

// Giữ lại chương trình vẽ (shader) đã biên dịch. Three.js hủy chương trình ngay khi chất liệu cuối cùng dùng nó bị bỏ,
// nên hiệu ứng nào phát lại, quái nào mọc lại cũng bắt máy biên dịch lại từ đầu và khựng hình 100 đến 1000 ms.
// Ở đây chỉ giữ chương trình, không giữ ảnh: chất liệu thường thì đánh dấu "còn dùng", chất liệu viết tay (ShaderMaterial)
// thì giữ lại một chất liệu đại diện cho mỗi chương trình, vì Three.js nhận mặt chương trình qua chất liệu đó.

const TOI_DA = 260;
let renderer = null;
let trongHieuUng = 0;
const daGiu = new Set(); // cacheKey của các chương trình đã giữ
const daiDien = new Set();

const boGoc = THREE.Material.prototype.dispose;
THREE.Material.prototype.dispose = function dispose() {
  if (renderer && !daiDien.has(this) && giuLai(this)) return;
  if (!daiDien.has(this)) boGoc.call(this);
};

// true: giữ nguyên cả chất liệu, không bỏ nữa
function giuLai(m) {
  if (daGiu.size >= TOI_DA || !renderer.properties.has(m)) return false;
  const ds = renderer.properties.get(m).programs;
  if (!ds) return false;
  if (m.isShaderMaterial && !trongHieuUng) return false;
  let moi = false;
  for (const p of ds.values()) {
    if (daGiu.has(p.cacheKey)) continue;
    daGiu.add(p.cacheKey);
    if (!m.isShaderMaterial) p.usedTimes++;
    moi = true;
  }
  if (!moi || !m.isShaderMaterial) return false;
  daiDien.add(m);
  return true;
}

export function giuChuongTrinh(r) {
  renderer = r;
}

// Chạy fn (dọn một hiệu ứng) và giữ chương trình của các chất liệu viết tay bị bỏ trong đó
export function donHieuUng(fn) {
  trongHieuUng++;
  try {
    fn();
  } finally {
    trongHieuUng--;
  }
}

export const soChuongTrinhGiu = () => daGiu.size;

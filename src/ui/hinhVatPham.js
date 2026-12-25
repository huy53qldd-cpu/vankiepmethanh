// Hình vật phẩm (Gemini vẽ, cắt bằng tools/cat_vat_pham.py): khóa là khóa trong pills.json, thêm 'tien_dong'
const HINH = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/vat-pham/*.webp', { eager: true, query: '?url', import: 'default' })).map(([p, u]) => [
    p.split('/').pop().slice(0, -5),
    u,
  ]),
);

export const hinhVatPham = (id, duPhong = '') => (HINH[id] ? `<img class="hinh-vp" src="${HINH[id]}" alt="" draggable="false">` : duPhong);

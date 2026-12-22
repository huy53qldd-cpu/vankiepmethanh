import { CFG } from './render/weapons/can_dai.js';
import urlNam from './assets/thien-than-binh/ttb_nam_xuong.glb?url';
import urlKich from './assets/thien-than-binh/ttb_do_than_kich.glb?url';

// Nam mặc giáp Thiên Thần Binh cầm Đồ Thần Kích (trang duyệt). Kích mượn nhịp đánh của Thương ds_gi.
// bay: dáng đứng trưng bày, hai tay nắm dưới con rồng, mũi chếch lên bên trái cho thoáng mặt.
export const URL_NAM = urlNam;
export function dungDoThanKich() {
  Object.assign(CFG.ds_gi, {
    url: urlKich, stretch: null, tint: 0, co: 0.9,
    bay: { tay: [-0.24, -0.3, 0.26], huong: [0.8, 0.6, 0.1], span: 0.4, nam: 0.27, xoay: 0 },
  });
  return CFG.ds_gi;
}
// Giáp kim loại thật: bỏ lớp tăng sáng dành cho nhân vật cũ
export function daKimLoai(hero) {
  hero.skin.material.color.set('#fff');
  hero.skin.material.emissive.set('#000');
}

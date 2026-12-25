import * as THREE from 'three';
import { khongKhiCua } from './khongKhi.js';
import { doiMatNuoc } from './nuocRieng.js';

// Hệ thống Cân Bằng Nhịp Ánh Sáng 3 Tầng Phong Cách Genshin Impact cho toàn bộ 30 Map:
// 1. 'bright' (12 map — Tiên Cảnh Ban Ngày / Bình Minh / Hoàng Hôn Rực Rỡ): Trầm Ngọc Cốc, Liyue, Quần Đảo Táo Vàng.
// 2. 'twilight' (7 map — Chạng Vạng / Trăng Bạc / Đêm Hội Đèn Lồng): Rừng Chinju, Tết Hải Đăng Phố Hiến, Sương Giang Bạch Đằng.
// 3. 'dark_fantasy' (11 map — Hơi Dark Huyền Bí có chiều sâu màu): Vực Đá Sâu (Chasm), Enkanomiya, Đảo Seirai —
//    dùng bóng tối lam chàm / tím giông / hổ phách trầm thay cho đen mực, giữ rõ chi tiết địa hình và làm nổi bật ánh đuốc, lửa xanh, VFX.

const STORAGE_KEY = 'vkmt_tien_canh_mode';
const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

let _enabled = (() => {
  if (urlParams?.get('style') === 'dark') return false;
  if (urlParams?.get('style') === 'tien_canh' || urlParams?.has('tien_canh')) return true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === '0') return false;
    if (saved === '1') return true;
  } catch {
    // ignore
  }
  return true;
})();

export function isTienCanhEnabled() {
  return _enabled;
}

export function setTienCanhEnabled(flag) {
  _enabled = !!flag;
  try {
    localStorage.setItem(STORAGE_KEY, _enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export const TIEN_CANH_SHOWCASE_MAPS = [
  { id: 'map_01', shortLabel: '1.Cúc Phương', sub: 'Sáng · Nắng xuyên rừng' },
  { id: 'map_02', shortLabel: '2.Suối Đá Bạc', sub: 'Sáng · Suối ngọc' },
  { id: 'map_04', shortLabel: '4.Hang Cổ', sub: 'Hơi Dark · Lửa hang đá' },
  { id: 'map_07', shortLabel: '7.Mai Châu', sub: 'Chiều · Lúa vàng' },
  { id: 'map_10', shortLabel: '10.Đỉnh Giông', sub: 'Hơi Dark · Mây sét tím' },
  { id: 'map_18', shortLabel: '18.Phố Hiến', sub: 'Đêm Hội · Đèn lồng' },
  { id: 'map_22', shortLabel: '22.Hạ Long', sub: 'Sáng · Biển ngọc' },
  { id: 'map_25', shortLabel: '25.Hải Đăng', sub: 'Hơi Dark · Lửa xanh đêm biển' },
];

// Phân loại rõ ràng nhịp Sáng - Trầm - Hơi Dark cho toàn bộ 30 thắng cảnh:
const BIOME_PRESETS = {
  // ================= HỒI 1: KHỞI NGUYÊN (MAP 1 -> MAP 10) =================
  // Map 1 — Bìa rừng Cúc Phương: Nắng sớm xuyên rừng già (Sáng mát, gần Boss chuyển sương rừng thâm nghiêm)
  cuc_phuong: {
    tier: 'bright',
    background: '#76cfc7',
    fog: [28, 84],
    mist: ['#92d8d0', '#dff6ef'],
    sunbeamColor: '#fff2be',
    moteColor: '#ffe999',
    bricks: { floorTint: '#c4b9a2', wildTint: '#8fc97d', wallTint: '#beb29a', topTint: '#62b462', moss: '#50c264', patch: 0.25 },
    jungleTint: '#b4ec98',
    jungleBright: 1.14,
    colors: { sky: '#b8f2e8', earth: '#5a824e', ambient: 1.36, sunColor: '#fff0bf', sun: 1.66, rimColor: '#7cf5d6', rim: 0.92 },
    dread: { radius: 44, background: '#284a4e', sky: '#588c92', earth: '#233832', ambient: 0.96, sunColor: '#e0a868', sun: 1.18, rimColor: '#ffb85c', rim: 1.25 },
  },

  // Map 2 — Khe suối Đá Bạc: Tiên cảnh suối ngọc bích & thác trắng (Sáng trong)
  suoi_da_bac: {
    tier: 'bright',
    background: '#7eceee',
    fog: [30, 88],
    mist: ['#99d8f2', '#e4f7ff'],
    sunbeamColor: '#e8fbff',
    moteColor: '#b8f4ff',
    waterDeep: '#0a4a63',
    waterShallow: '#1c829e',
    waterFoam: '#9ae4f0',
    bricks: { floorTint: '#c2d3d9', wildTint: '#95d4b6', wallTint: '#b6cad1', topTint: '#5fbe93', moss: '#48cc9f', patch: 0.22 },
    jungleTint: '#b6f2b4',
    jungleBright: 1.15,
    colors: { sky: '#c2eeff', earth: '#58877c', ambient: 1.38, sunColor: '#fff4d2', sun: 1.68, rimColor: '#82eeff', rim: 0.92 },
    dread: { radius: 44, background: '#2c5870', sky: '#629cb8', earth: '#26444a', ambient: 1.0, sunColor: '#ffd494', sun: 1.22, rimColor: '#7af0ff', rim: 1.22 },
  },

  // Map 3 — Bãi cọc ngầm Bạch Đằng: Chạng vạng sương giang chiến địa (Trầm hào hùng, nổi bật đèn bão dầu)
  bach_dang: {
    tier: 'twilight',
    background: '#4e6372',
    fog: [25, 74],
    mist: ['#485d6c', '#8aa0ae'],
    sunbeamColor: '#ffc98c',
    moteColor: '#ffd296',
    bricks: { floorTint: '#968b7e', wildTint: '#7e8c74', wallTint: '#8a7e72', topTint: '#566e54', moss: '#527c5a', patch: 0.3 },
    jungleTint: '#9cb692',
    jungleBright: 1.02,
    colors: { sky: '#9ab4c4', earth: '#463c34', ambient: 1.18, sunColor: '#ffb878', sun: 1.38, rimColor: '#ffd096', rim: 1.1 },
    dread: { radius: 44, background: '#24323d', sky: '#586e7e', earth: '#221c18', ambient: 0.92, sunColor: '#e07a48', sun: 1.05, rimColor: '#ff8c4a', rim: 1.28 },
  },

  // Map 4 — Hang Con Moong: Hơi Dark · Cổ động đá vôi & lửa chậu tiền sử (Kiểu Chasm / Vực Đá Sâu)
  hang_con_moong: {
    tier: 'dark_fantasy',
    background: '#172636',
    fog: [23, 66],
    mist: ['#1b2d40', '#3d5c74'],
    moteColor: '#ffbe78',
    bricks: { floorTint: '#8c8478', wildTint: '#7c7668', wallTint: '#7c756a', topTint: '#4d5c58', moss: '#4a8878', patch: 0.34 },
    jungleTint: '#86a898',
    jungleBright: 0.95,
    colors: { sky: '#6c96b4', earth: '#362820', ambient: 1.1, sunColor: '#ffc488', sun: 1.18, rimColor: '#76d8ff', rim: 1.2 },
    dread: { radius: 44, background: '#0e1722', sky: '#486882', earth: '#221510', ambient: 0.88, sunColor: '#ff8c52', sun: 0.98, rimColor: '#ff7844', rim: 1.32 },
  },

  // Map 5 — Thủy động Hàm Rồng · Tràng An: Huyền ảo thủy động ngọc lam & đài sen đồng
  trang_an: {
    tier: 'twilight',
    background: '#275864',
    fog: [25, 74],
    mist: ['#2e6672', '#6cb2bc'],
    sunbeamColor: '#a8f7ee',
    moteColor: '#9af5e8',
    bricks: { floorTint: '#94aba8', wildTint: '#76a892', wallTint: '#849c9a', topTint: '#4c8e72', moss: '#46ad8e', patch: 0.28 },
    jungleTint: '#98d8b2',
    jungleBright: 1.05,
    colors: { sky: '#8ce0dc', earth: '#385852', ambient: 1.24, sunColor: '#c8f6ee', sun: 1.38, rimColor: '#7ef7ec', rim: 1.12 },
    dread: { radius: 44, background: '#163640', sky: '#5298a0', earth: '#1f3432', ambient: 0.96, sunColor: '#86dcd8', sun: 1.08, rimColor: '#5ef2e4', rim: 1.25 },
  },

  // Map 6 — Đèo Hải Vân: Tiên cảnh biển mây đỉnh đèo nắng gió (Sáng khoáng đạt)
  deo_hai_van: {
    tier: 'bright',
    background: '#86ccf0',
    fog: [30, 90],
    mist: ['#a6dcf7', '#eef9ff'],
    sunbeamColor: '#fff6d6',
    moteColor: '#e6f7ff',
    bricks: { floorTint: '#c8c6be', wildTint: '#98c890', wallTint: '#bcbab2', topTint: '#68b272', moss: '#5cb876', patch: 0.22 },
    jungleTint: '#bee8a6',
    jungleBright: 1.14,
    colors: { sky: '#cceeff', earth: '#62786c', ambient: 1.38, sunColor: '#fff3ce', sun: 1.68, rimColor: '#92ecff', rim: 0.94 },
  },

  // Map 7 — Thung lũng Mai Châu: Hoàng hôn lúa chín vàng mật (Sáng ấm áp)
  mai_chau: {
    tier: 'bright',
    background: '#ebb978',
    fog: [30, 88],
    mist: ['#eabfb0', '#fff1d6'],
    sunbeamColor: '#ffe09c',
    moteColor: '#ffd97d',
    bricks: { floorTint: '#c9ab70', wildTint: '#cfb05e', wallTint: '#bc9862', topTint: '#7eb858', moss: '#76bd52', patch: 0.22 },
    jungleTint: '#d4e894',
    jungleBright: 1.12,
    colors: { sky: '#ffe4b5', earth: '#80623c', ambient: 1.34, sunColor: '#ffd17a', sun: 1.68, rimColor: '#ffe29a', rim: 0.92 },
    dread: { radius: 44, background: '#784838', sky: '#c47e5a', earth: '#462a1c', ambient: 0.98, sunColor: '#ff9654', sun: 1.22, rimColor: '#ffc466', rim: 1.22 },
  },

  // Map 8 — Cổ địa đạo Đất Thép · Củ Chi: Hơi Dark · Hầm đất sét xám nâu, vách đất đỏ & đèn dầu mù u ấm
  // Nền giữ màu trung tính: quái, đòn hành Hỏa và vòng cảnh báo đều đỏ cam, nền đỏ nữa thì không nhìn ra gì
  dia_dao_cu_chi: {
    tier: 'dark_fantasy',
    background: '#1f1b19',
    fog: [23, 66],
    mist: ['#28221e', '#56493e'],
    moteColor: '#ffd49a',
    light: { color: '#ffbe7a', pool: '#3a2412' },
    bricks: { floorTint: '#8f9088', wildTint: '#848373', wallTint: '#8c6b54', topTint: '#527846', moss: '#5c8248', patch: 0.32 },
    jungleTint: '#8eb878',
    jungleBright: 0.98,
    colors: { sky: '#97a5b0', earth: '#3a3029', ambient: 1.3, sunColor: '#f4e2c6', sun: 1.3, rimColor: '#8fd8cc', rim: 1.16 },
    dread: { radius: 44, background: '#180d0a', sky: '#6e6460', earth: '#28201c', ambient: 1.0, sunColor: '#e8b48c', sun: 1.05, rimColor: '#ff8a50', rim: 1.3 },
  },

  // Map 9 — Chân núi Tản Viên: Chạng vạng sương lam tím linh sơn & đỉnh đồng rực lửa
  chan_nui_tan_vien: {
    tier: 'twilight',
    background: '#485678',
    fog: [26, 76],
    mist: ['#4e5e82', '#94a6c8'],
    sunbeamColor: '#ffd49e',
    moteColor: '#ffe0a8',
    bricks: { floorTint: '#a6a2ad', wildTint: '#84a488', wallTint: '#96929e', topTint: '#5c8c6c', moss: '#589c78', patch: 0.28 },
    jungleTint: '#9ec4a2',
    jungleBright: 1.04,
    colors: { sky: '#a6b8dc', earth: '#4c4658', ambient: 1.22, sunColor: '#ffc894', sun: 1.42, rimColor: '#ffd89c', rim: 1.1 },
  },

  // Map 10 — Đỉnh Đầu Rồng · Đại Phong Ấn Tản Viên: Hơi Dark · Đỉnh giông sấm tím uy nghiêm (Kiểu Đảo Seirai)
  dinh_tan_vien: {
    tier: 'dark_fantasy',
    background: '#1e1936',
    fog: [25, 72],
    mist: ['#231d3e', '#52467c'],
    moteColor: '#c8a8ff',
    bricks: { floorTint: '#888298', wildTint: '#746e88', wallTint: '#78728a', topTint: '#54506c', moss: '#7c68b8', patch: 0.32 },
    colors: { sky: '#8a7ec4', earth: '#32263e', ambient: 1.14, sunColor: '#d4beff', sun: 1.28, rimColor: '#ffbe66', rim: 1.32 },
    dread: { radius: 46, background: '#130f26', sky: '#6858a8', earth: '#20162c', ambient: 0.94, sunColor: '#b494ff', sun: 1.08, rimColor: '#ff9448', rim: 1.45 },
  },

  // ================= HỒI 2: SÔNG NƯỚC (MAP 11 -> MAP 20) =================
  // Map 11 — Ngã ba Bạch Hạc: Tiên cảnh nắng thu Tam Giang (Sáng trong)
  bach_hac: {
    tier: 'bright',
    background: '#82c8ee',
    fog: [32, 92],
    mist: ['#9ed6f5', '#e8f7ff'],
    sunbeamColor: '#fff2c6',
    moteColor: '#d4f4ff',
    bricks: { floorTint: '#d2c2a2', wildTint: '#9ed186', wallTint: '#c2b498', topTint: '#6cbc6a', moss: '#5ec468', patch: 0.22 },
    jungleTint: '#c2f0a2',
    jungleBright: 1.14,
    colors: { sky: '#c4ebff', earth: '#688258', ambient: 1.36, sunColor: '#ffefc2', sun: 1.68, rimColor: '#88e6ff', rim: 0.92 },
  },

  // Map 12 — Bãi bồi chôn làng: Nắng hanh vàng cát phù sa (Sáng ấm hoang hoải)
  bai_boi_chon_lang: {
    tier: 'bright',
    background: '#e4be86',
    fog: [30, 86],
    mist: ['#e8caa0', '#fdf2dc'],
    sunbeamColor: '#ffe8b2',
    moteColor: '#ffe29e',
    bricks: { floorTint: '#cfb082', wildTint: '#c8a472', wallTint: '#bc9c70', topTint: '#8ca862', moss: '#7ea85a', patch: 0.24 },
    colors: { sky: '#ffe6be', earth: '#826646', ambient: 1.34, sunColor: '#ffd894', sun: 1.66, rimColor: '#ffe4a8', rim: 0.92 },
  },

  // Map 13 — Bãi dâu tơ trắng: Đêm trăng bạc sương tơ (Trầm huyền ảo kiểu Rừng Chinju)
  bai_dau_to_trang: {
    tier: 'twilight',
    background: '#2a4360',
    fog: [26, 76],
    mist: ['#325070', '#7ca4c4'],
    sunbeamColor: '#c8ecff',
    moteColor: '#b8f2ff',
    bricks: { floorTint: '#9eb0be', wildTint: '#82a898', wallTint: '#8ea0ae', topTint: '#5c9282', moss: '#5ca896', patch: 0.26 },
    jungleTint: '#9ed2c4',
    jungleBright: 1.06,
    colors: { sky: '#9ec8ec', earth: '#364a58', ambient: 1.22, sunColor: '#d2ecff', sun: 1.36, rimColor: '#8ef5ff', rim: 1.15 },
  },

  // Map 14 — Thành Cổ Loa: Nắng vàng cổ thành xoáy ốc (Sáng uy nghi)
  thanh_co_loa: {
    tier: 'bright',
    background: '#86c8e6',
    fog: [30, 88],
    mist: ['#a4daf0', '#eaf8ff'],
    sunbeamColor: '#fff3c8',
    moteColor: '#ffe89e',
    bricks: { floorTint: '#f2dcc4', wildTint: '#bccf94', wallTint: '#bc9e78', topTint: '#6cb464', moss: null, patch: 0.22 },
    colors: { sky: '#c6eaff', earth: '#6c7854', ambient: 1.36, sunColor: '#fff0c2', sun: 1.68, rimColor: '#94e8ff', rim: 0.94 },
  },

  // Map 15 — Làng gốm Bát Tràng: Hoàng hôn đỏ lửa lò rồng (Ấm rực)
  gom_bat_trang: {
    tier: 'bright',
    background: '#e29c72',
    fog: [28, 84],
    mist: ['#e6ae8a', '#fbe8d4'],
    sunbeamColor: '#ffd29a',
    moteColor: '#ffc278',
    bricks: { floorTint: '#c8a48a', wildTint: '#ba9276', wallTint: '#b8886c', topTint: '#7ca262', moss: '#72a45c', patch: 0.24 },
    colors: { sky: '#ffd8bc', earth: '#7e523e', ambient: 1.34, sunColor: '#ffc482', sun: 1.65, rimColor: '#ffd496', rim: 0.96 },
  },

  // Map 16 — Đê vỡ: Hơi Dark · Mưa lũ mây chì sông Hồng
  de_vo: {
    tier: 'dark_fantasy',
    background: '#33434f',
    fog: [26, 76],
    mist: ['#384a58', '#6c8292'],
    moteColor: '#a8d4ec',
    bricks: { floorTint: '#a89c92', wildTint: '#9a8e80', wallTint: '#7e6e60', topTint: '#526852', moss: '#527858', patch: 0.32 },
    colors: { sky: '#a6bacb', earth: '#54483c', ambient: 1.72, sunColor: '#d2e0ee', sun: 1.75, rimColor: '#ffd175', rim: 1.22 },
  },

  // Map 17 — Đầm Dạ Trạch: Hơi Dark · Sương mù đầm lầy huyền bí (Kiểu Đảo Tsurumi)
  dam_da_trach: {
    tier: 'dark_fantasy',
    background: '#1c3636',
    fog: [23, 66],
    mist: ['#224242', '#52807c'],
    moteColor: '#8ef5c8',
    bricks: { floorTint: '#7e9486', wildTint: '#6a8c74', wallTint: '#708678', topTint: '#48765c', moss: '#4ca678', patch: 0.32 },
    jungleTint: '#84be98',
    jungleBright: 0.98,
    colors: { sky: '#76b8b0', earth: '#283e36', ambient: 1.14, sunColor: '#a8e8d8', sun: 1.2, rimColor: '#7cf5cc', rim: 1.2 },
  },

  // Map 18 — Chợ đêm Phố Hiến: Đêm hội đèn lồng rực rỡ (Kiểu Tết Hải Đăng Liyue — nền đêm xanh trong tôn đèn lồng!)
  cho_dem_pho_hien: {
    tier: 'twilight',
    background: '#192744',
    fog: [26, 78],
    mist: ['#203256', '#4e6896'],
    sunbeamColor: '#ffd28a',
    moteColor: '#ffc86c',
    bricks: { floorTint: '#a6988c', wildTint: '#8c8278', wallTint: '#98887c', topTint: '#5c6874', moss: '#c47c38', patch: 0.26 },
    colors: { sky: '#7c9ad2', earth: '#483428', ambient: 1.2, sunColor: '#ffd08e', sun: 1.32, rimColor: '#ffb85c', rim: 1.22 },
  },

  // Map 19 — Bến Bình Than · Lục Đầu Giang: Bình minh hào khí Đông A (Sáng hào sảng)
  luc_dau_giang: {
    tier: 'bright',
    background: '#86c6e8',
    fog: [30, 90],
    mist: ['#a4d8f2', '#ecf8ff'],
    sunbeamColor: '#fff0be',
    moteColor: '#ffe49c',
    bricks: { floorTint: '#c8beaa', wildTint: '#98c886', wallTint: '#bab09c', topTint: '#66b26a', moss: '#5abc6c', patch: 0.22 },
    colors: { sky: '#c8ebff', earth: '#64785c', ambient: 1.36, sunColor: '#ffedc0', sun: 1.68, rimColor: '#92e8ff', rim: 0.94 },
  },

  // Map 20 — Cửa biển Ngư Tinh: Hơi Dark · Biển động mây bão trấn hải (Đại Boss Hồi 2)
  cua_bien_ngu_tinh: {
    tier: 'dark_fantasy',
    background: '#142638',
    fog: [25, 72],
    mist: ['#1a3148', '#446b88'],
    moteColor: '#7ce4ff',
    bricks: { floorTint: '#7e92a2', wildTint: '#6c8292', wallTint: '#6e8292', topTint: '#486272', moss: '#489cb4', patch: 0.32 },
    colors: { sky: '#6ea4c8', earth: '#223240', ambient: 1.14, sunColor: '#a4d8f8', sun: 1.24, rimColor: '#6ce8ff', rim: 1.28 },
  },

  // ================= HỒI 3: BIỂN ĐẢO (MAP 21 -> MAP 30) =================
  // Map 21 — Rừng đước cửa sông: Nắng sớm rừng ngập mặn (Sáng xanh mát)
  rung_duoc_cua_song: {
    tier: 'bright',
    background: '#76d0c8',
    fog: [30, 88],
    mist: ['#94ded6', '#e4faf6'],
    sunbeamColor: '#effcc8',
    moteColor: '#c8f7d8',
    bricks: { floorTint: '#b8bca8', wildTint: '#86c688', wallTint: '#a8b09c', topTint: '#58b46c', moss: '#4cc276', patch: 0.24 },
    jungleTint: '#b2ee9e',
    jungleBright: 1.14,
    colors: { sky: '#baf5ee', earth: '#527e64', ambient: 1.36, sunColor: '#fff2c6', sun: 1.66, rimColor: '#7ef5da', rim: 0.92 },
  },

  // Map 22 — Vịnh Hạ Long: Tiên cảnh biển ngọc đảo đá vôi (Sáng rực rỡ)
  nui_da_voi_ha_long: {
    tier: 'bright',
    background: '#6cd2d6',
    fog: [32, 94],
    mist: ['#8ee0e3', '#e4fbfa'],
    sunbeamColor: '#fff6cc',
    moteColor: '#befaf5',
    bricks: { floorTint: '#d2d0c2', wildTint: '#94d1a2', wallTint: '#c2c8be', topTint: '#5eba74', moss: '#52c78a', patch: 0.22 },
    jungleTint: '#b6f0ad',
    jungleBright: 1.15,
    colors: { sky: '#bcf5f3', earth: '#4c8479', ambient: 1.34, sunColor: '#fff3cc', sun: 1.62, rimColor: '#82f5ec', rim: 0.9 },
  },

  // Map 23 — Nghĩa địa thuyền cổ: Hơi Dark · Vịnh sương chàm tịch mịch & đèn bão ma trơi
  nghia_dia_thuyen_co: {
    tier: 'dark_fantasy',
    background: '#20364a',
    fog: [26, 74],
    mist: ['#264054', '#587c92'],
    moteColor: '#7ef0d8',
    bricks: { floorTint: '#9aa8b2', wildTint: '#8a9ca4', wallTint: '#6c7a84', topTint: '#465c64', moss: '#48988c', patch: 0.32 },
    colors: { sky: '#94bfd4', earth: '#3a4a56', ambient: 1.75, sunColor: '#bfe0ee', sun: 1.8, rimColor: '#72ebd8', rim: 1.24 },
  },

  // Map 24 — Rừng san hô đáy vịnh: Thủy cung san hô sáng trong (Kiểu Fontaine dưới nước)
  rung_san_ho: {
    tier: 'bright',
    background: '#38a6cc',
    fog: [28, 86],
    mist: ['#54bce0', '#b8efff'],
    sunbeamColor: '#b8f8ff',
    moteColor: '#9ef6ff',
    bricks: { floorTint: '#a6cad8', wildTint: '#88c8ce', wallTint: '#92bac8', topTint: '#58b4c4', moss: '#ff8ab8', patch: 0.24 },
    colors: { sky: '#9ceeff', earth: '#386e82', ambient: 1.36, sunColor: '#c8f8ff', sun: 1.58, rimColor: '#82f6ff', rim: 0.98 },
  },

  // Map 25 — Đảo Hải Đăng Lửa Xanh: Hơi Dark · Đêm biển chàm tôn luồng đèn Lửa Xanh xoay quét!
  dao_hai_dang: {
    tier: 'dark_fantasy',
    background: '#122236',
    fog: [25, 72],
    mist: ['#182d46', '#3e6488'],
    moteColor: '#66f2d8',
    bricks: { floorTint: '#7c8c9c', wildTint: '#687e8e', wallTint: '#6a7a8a', topTint: '#466272', moss: '#42b8a6', patch: 0.3 },
    colors: { sky: '#689cc4', earth: '#1e2e3e', ambient: 1.12, sunColor: '#92d4f8', sun: 1.2, rimColor: '#5ef5d8', rim: 1.28 },
  },

  // Map 26 — Đảo Hóa Đá · Hòn Vọng Phu: Chạng vạng mây tím bạc tôn vòng Kim Quang Hộ Tâm
  dao_hoa_da: {
    tier: 'twilight',
    background: '#46526c',
    fog: [26, 78],
    mist: ['#505e7a', '#96a4c0'],
    sunbeamColor: '#ffe4a8',
    moteColor: '#ffd988',
    bricks: { floorTint: '#a2a6b2', wildTint: '#8c94a4', wallTint: '#9296a4', topTint: '#647082', moss: '#7a8ca4', patch: 0.26 },
    colors: { sky: '#a4b2d0', earth: '#444858', ambient: 1.22, sunColor: '#ffd8a4', sun: 1.38, rimColor: '#ffd884', rim: 1.14 },
  },

  // Map 27 — Vườn rong biển sâu: Giếng nắng xuyên rừng tảo ngọc (Trầm mát huyền diệu)
  vuon_rong_sau: {
    tier: 'twilight',
    background: '#1e6868',
    fog: [26, 78],
    mist: ['#267c7a', '#68c4bc'],
    sunbeamColor: '#b8ffea',
    moteColor: '#8efce0',
    bricks: { floorTint: '#82b0a8', wildTint: '#68a894', wallTint: '#729e96', topTint: '#448e78', moss: '#44c89e', patch: 0.26 },
    colors: { sky: '#80e4d8', earth: '#26524c', ambient: 1.26, sunColor: '#b8fcea', sun: 1.4, rimColor: '#7afce2', rim: 1.12 },
  },

  // Map 28 — Núi lửa ngầm ngoài khơi: Hơi Dark · Nền đá bazan xám lam, chỉ khe nham thạch là đỏ cam
  nui_lua_ngam: {
    tier: 'dark_fantasy',
    background: '#151823',
    fog: [24, 68],
    mist: ['#1c202e', '#46404e'],
    moteColor: '#ff8c48',
    light: { color: '#ffa868', pool: '#4a200e' },
    bricks: { floorTint: '#7f8a9c', wildTint: '#7d8494', wallTint: '#666f80', topTint: '#484e5e', moss: '#d85828', patch: 0.34 },
    colors: { sky: '#93a2c0', earth: '#2c2a34', ambient: 1.35, sunColor: '#f2dcd0', sun: 1.35, rimColor: '#ff9a5c', rim: 1.28 },
  },

  // Map 29 — Mắt bão biển Đông: Hơi Dark · Vòng mây bão xanh thép & cột sét kim quang
  mat_bao_bien_dong: {
    tier: 'dark_fantasy',
    background: '#152238',
    fog: [25, 72],
    mist: ['#1b2c48', '#44628c'],
    moteColor: '#ffe082',
    bricks: { floorTint: '#8492a8', wildTint: '#708098', wallTint: '#707e94', topTint: '#4c586e', moss: '#5ca2d8', patch: 0.3 },
    colors: { sky: '#7696c4', earth: '#202c3e', ambient: 1.16, sunColor: '#bedeff', sun: 1.28, rimColor: '#ffd86c', rim: 1.32 },
  },

  // Map 30 — Vực Hạ Long · Long Châu Đáy Vực: Hơi Dark Huyền Thâm · Long Cung Enkanomiya (Đại Boss Hồi 3)
  vuc_ha_long: {
    tier: 'dark_fantasy',
    background: '#0f243c',
    fog: [26, 76],
    mist: ['#14304e', '#386c96'],
    moteColor: '#7cf2ff',
    bricks: { floorTint: '#8cb0c6', wildTint: '#769cb4', wallTint: '#7498ae', topTint: '#4c7088', moss: '#5ce0f0', patch: 0.3 },
    colors: { sky: '#72b0d8', earth: '#1c3248', ambient: 1.2, sunColor: '#c4f2ff', sun: 1.34, rimColor: '#ffe082', rim: 1.35 },
  },
};

function buildFallbackPreset(def) {
  const el = def?.element || 'moc';
  const byEl = {
    moc: BIOME_PRESETS.cuc_phuong,
    thuy: BIOME_PRESETS.suoi_da_bac,
    hoa: BIOME_PRESETS.gom_bat_trang,
    tho: BIOME_PRESETS.mai_chau,
    kim: BIOME_PRESETS.deo_hai_van,
  };
  return byEl[el] || BIOME_PRESETS.cuc_phuong;
}

function dampOrientalHex(hex, satScale = 0.8, lumaScale = 0.95) {
  if (!hex) return hex;
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.s = Math.min(0.54, hsl.s * satScale);
  hsl.l = Math.max(0.06, Math.min(0.84, hsl.l * lumaScale));
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${c.getHexString()}`;
}

export function applyTienCanhToTheme(res, def) {
  if (!_enabled || !res) return res;
  const preset = BIOME_PRESETS[def?.biome] || buildFallbackPreset(def);
  const tier = khongKhiCua(def?.biome)?.tang || preset.tier || 'bright';
  const isBright = tier === 'bright';
  const isTwilight = tier === 'twilight';

  // Hạ bớt độ tươi neon/pastel sang sắc độ Cổ Phong Á Đông đầm, phong trần, hoài cổ:
  const bgHex = isBright ? dampOrientalHex(preset.background, 0.74, 0.94) : preset.background;
  const mistPair = isBright
    ? [dampOrientalHex(preset.mist[0], 0.7, 0.94), dampOrientalHex(preset.mist[1], 0.68, 0.95)]
    : preset.mist;
  const rawBricks = { ...(preset.bricks || {}) };
  if (isBright) {
    for (const k of ['floorTint', 'wildTint', 'wallTint', 'topTint', 'moss']) {
      if (rawBricks[k]) rawBricks[k] = dampOrientalHex(rawBricks[k], 0.76, 0.94);
    }
  }

  // Cường độ đèn đuốc bản địa cân bằng theo từng tầng sáng:
  const lampPower = isBright ? 6.0 : isTwilight ? 22 : 36;
  const heroLamp = isBright ? 2.6 : isTwilight ? 7.8 : 11.5;
  const poolHex = isBright ? '#14120c' : isTwilight ? '#462a10' : preset.light?.pool || res.light?.pool || '#6e3410';

  const out = {
    ...res,
    daylight: isBright,
    moodTier: tier,
    tienCanhPreset: preset,
    background: bgHex,
    fog: preset.fog || [28, 82],
    mist: mistPair,
    cloudAlpha: isBright ? 0.8 : isTwilight ? 0.86 : 0.9,
    bricks: {
      ...res.bricks,
      daylight: isBright,
      moodTier: tier,
      ...rawBricks,
    },
    light: {
      ...res.light,
      ...preset.light,
      power: lampPower,
      hero: heroLamp,
      gloss: isBright ? Math.min(0.08, res.light?.gloss ?? 0.08) : Math.min(0.22, res.light?.gloss ?? 0.18),
      pool: poolHex,
    },
    colors: {
      ...res.colors,
      ...preset.colors,
      ...(isBright
        ? {
            sky: dampOrientalHex(preset.colors.sky, 0.72, 0.95),
            earth: dampOrientalHex(preset.colors.earth, 0.82, 0.94),
            ambient: Math.max(1.22, preset.colors.ambient * 0.94),
            sun: Math.max(1.52, preset.colors.sun * 0.96),
          }
        : {}),
    },
    dread: preset.dread || {
      ...(res.dread || { radius: 44 }),
      background: isBright ? '#344c58' : preset.background,
      sky: preset.colors.sky,
      earth: preset.colors.earth,
      ambient: Math.max(0.88, preset.colors.ambient * 0.76),
      sunColor: preset.colors.sunColor,
      sun: Math.max(1.0, preset.colors.sun * 0.78),
      rimColor: preset.colors.rimColor || '#ffd166',
      rim: Math.max(1.15, (preset.colors.rim || 1.0) * 1.15),
    },
  };

  if (out.jungle && out.jungle.mode !== 'none') {
    out.jungle = {
      ...out.jungle,
      daylightTint: dampOrientalHex(preset.jungleTint || (isBright ? '#b8e29c' : '#96b89c'), 0.76, 0.95),
      daylightBright: (preset.jungleBright || (isBright ? 1.12 : 1.0)) * (isBright ? 0.95 : 1.0),
      fire: isBright ? 0.35 : isTwilight ? 1.1 : out.jungle.fire,
    };
  }
  return out;
}

// Hậu xử lý vật liệu cảnh vật theo từng tầng ánh sáng (chống lóa đá vôi ban ngày, giữ chiều sâu ở map hơi dark)
export function applyTienCanhDecorPass(mapGroup, theme, giua) {
  if (!_enabled || !mapGroup || !theme?.moodTier) return;
  const tier = theme.moodTier;
  const preset = theme.tienCanhPreset || {};
  const hsl = { h: 0, s: 0, l: 0 };

  mapGroup.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.isShaderMaterial && m.uniforms && preset.waterDeep) {
        if (preset.kieuNuoc !== undefined && doiMatNuoc(m, preset, preset.kieuNuoc, giua ? [giua.x, giua.z] : [0, 0])) continue;
        if (m.uniforms.uDeep?.value?.isColor) m.uniforms.uDeep.value.set(preset.waterDeep);
        if (m.uniforms.uShallow?.value?.isColor) m.uniforms.uShallow.value.set(preset.waterShallow);
        if (m.uniforms.uFoam?.value?.isColor) m.uniforms.uFoam.value.set(preset.waterFoam);
        continue;
      }
      if ((m.isMeshLambertMaterial || m.isMeshStandardMaterial) && m.color && !m.transparent) {
        m.color.getHSL(hsl);
        if (tier === 'bright') {
          if (hsl.l > 0.01 && hsl.l < 0.26) {
            const isGreenish = hsl.h > 0.19 && hsl.h < 0.46;
            hsl.s = Math.min(0.68, hsl.s * (isGreenish ? 1.35 : 1.15) + (isGreenish ? 0.12 : 0.03));
            hsl.l = Math.min(0.54, hsl.l * 1.8 + 0.11);
            m.color.setHSL(hsl.h, hsl.s, hsl.l);
          } else if (!m.map && hsl.l > 0.56) {
            hsl.l = 0.46 + (hsl.l - 0.56) * 0.28;
            m.color.setHSL(hsl.h, hsl.s, hsl.l);
            if (m.emissive) m.emissive.multiplyScalar(0.35);
          }
        } else if (tier === 'twilight' || tier === 'dark_fantasy') {
          // Nâng nhẹ vật thể quá đen (< 0.12) để nhìn rõ hình khối 3D trong đêm mà vẫn giữ chất u tịch
          if (hsl.l > 0.005 && hsl.l < 0.14) {
            hsl.l = Math.min(0.28, hsl.l * 1.45 + 0.05);
            m.color.setHSL(hsl.h, hsl.s, hsl.l);
          }
        }
      }
    }
  });
}

// Hiệu ứng Luồng Nắng Tiên Cảnh (ở map Sáng/Chạng Vạng) & Hạt Linh Quang / Đom Đóm Đêm (ở cả 3 tầng, Zero-GC)
export class TienCanhAtmosphereVfx {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'tien_canh_atmo_vfx';
    scene.add(this.group);
    this.time = 0;
    this.showBeams = false;
    this.baseBeamOp = 0.075;

    const beamTex = this._makeBeamTexture();
    this.beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xfff2be,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.beams = [];
    const beamGeo = new THREE.PlaneGeometry(3.4, 15.5);
    const offsets = [
      [-6.5, -4.5, 0.95],
      [5.8, -5.2, 1.15],
      [-2.2, 4.8, 0.85],
      [7.4, 3.6, 1.05],
      [0.8, -1.6, 0.9],
    ];
    offsets.forEach(([ox, oz, sc], idx) => {
      const mesh = new THREE.Mesh(beamGeo, this.beamMat);
      mesh.rotation.set(-0.24, Math.PI * 0.25, -0.32);
      mesh.scale.set(sc, 1, 1);
      mesh.userData = { ox, oz, phase: idx * 1.37 };
      mesh.renderOrder = 24;
      this.group.add(mesh);
      this.beams.push(mesh);
    });

    const count = 42;
    const pos = new Float32Array(count * 3);
    this.seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.seeds[i * 3] = (Math.random() - 0.5) * 22;
      this.seeds[i * 3 + 1] = 0.5 + Math.random() * 4.2;
      this.seeds[i * 3 + 2] = (Math.random() - 0.5) * 22;
      pos[i * 3] = this.seeds[i * 3];
      pos[i * 3 + 1] = this.seeds[i * 3 + 1];
      pos[i * 3 + 2] = this.seeds[i * 3 + 2];
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.moteMat = new THREE.PointsMaterial({
      map: this._makeDotTexture(),
      color: 0xffe999,
      size: 0.23,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.motes = new THREE.Points(pGeo, this.moteMat);
    this.motes.frustumCulled = false;
    this.motes.renderOrder = 25;
    this.group.add(this.motes);
  }

  _makeBeamTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const g = c.getContext('2d');
    const gx = g.createLinearGradient(0, 0, 64, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gx;
    g.fillRect(0, 0, 64, 128);
    g.globalCompositeOperation = 'destination-in';
    const gy = g.createLinearGradient(0, 0, 0, 128);
    gy.addColorStop(0, 'rgba(255,255,255,0)');
    gy.addColorStop(0.28, 'rgba(255,255,255,0.9)');
    gy.addColorStop(0.82, 'rgba(255,255,255,0.5)');
    gy.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gy;
    g.fillRect(0, 0, 64, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  _makeDotTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,248,210,0.65)');
    gr.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  syncTheme(theme, active) {
    const tier = theme?.moodTier;
    const show = _enabled && active && !!tier;
    this.group.visible = show;
    if (!show) return;
    const preset = theme.tienCanhPreset || {};
    this.showBeams = Boolean(preset.sunbeamColor) && (tier === 'bright' || tier === 'twilight');
    this.baseBeamOp = tier === 'bright' ? 0.075 : 0.042;
    for (const b of this.beams) b.visible = this.showBeams;
    if (this.showBeams) this.beamMat.color.set(preset.sunbeamColor);
    this.moteMat.color.set(preset.moteColor || '#ffe999');
    this.moteMat.opacity = tier === 'dark_fantasy' ? 0.55 : 0.65;
  }

  update(dt, playerPos) {
    if (!this.group.visible || !playerPos) return;
    this.time += dt;
    const px = playerPos.x;
    const py = playerPos.y || 0;
    const pz = playerPos.z;

    if (this.showBeams) {
      for (let i = 0; i < this.beams.length; i++) {
        const b = this.beams[i];
        const { ox, oz, phase } = b.userData;
        b.position.set(px + ox + Math.sin(this.time * 0.25 + phase) * 0.6, py + 5.6, pz + oz);
      }
      this.beamMat.opacity = this.baseBeamOp + 0.02 * Math.sin(this.time * 0.9);
    }

    const arr = this.motes.geometry.attributes.position.array;
    const count = this.seeds.length / 3;
    for (let i = 0; i < count; i++) {
      const sx = this.seeds[i * 3];
      const sy = this.seeds[i * 3 + 1];
      const sz = this.seeds[i * 3 + 2];
      const ph = i * 0.73;
      arr[i * 3] = px + sx + Math.sin(this.time * 0.55 + ph) * 0.85;
      arr[i * 3 + 1] = py + sy + Math.sin(this.time * 0.9 + ph * 1.3) * 0.45;
      arr[i * 3 + 2] = pz + sz + Math.cos(this.time * 0.48 + ph) * 0.85;
    }
    this.motes.geometry.attributes.position.needsUpdate = true;
  }
}

// Thanh duyệt nhanh đối chiếu cả Map Sáng & Map Hơi Dark (chỉ hiện khi dev/local, có nút ✕ thu gọn)
export function mountTienCanhShowcaseBar({ getActiveMapId, isInVillage, onSelectMap, onToggleStyle }) {
  if (typeof document === 'undefined') return null;
  const showDevBar = import.meta.env.DEV || urlParams?.has('dev') || urlParams?.has('tien_canh') || urlParams?.has('style');
  if (!showDevBar) return null;

  let collapsed = false;
  const bar = document.createElement('div');
  bar.id = 'tien-canh-bar';
  bar.style.cssText = [
    'position:fixed',
    'bottom:22px',
    'left:50%',
    'transform:translateX(-50%)',
    'z-index:45',
    'display:flex',
    'align-items:center',
    'gap:3px',
    'flex-wrap:wrap',
    'justify-content:center',
    'max-width:min(54vw, 520px)',
    'padding:4px 8px',
    'border-radius:14px',
    'background:rgba(14, 24, 32, 0.82)',
    'border:1px solid rgba(152, 238, 222, 0.42)',
    'backdrop-filter:blur(8px)',
    'box-shadow:0 4px 16px rgba(0,0,0,0.28)',
    'font:600 10px/1.2 "Be Vietnam Pro", system-ui, sans-serif',
    'color:#eefcf8',
    'pointer-events:auto',
    'user-select:none',
  ].join(';');

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.style.cssText = [
    'border:1px solid rgba(255, 222, 130, 0.75)',
    'border-radius:999px',
    'padding:3px 8px',
    'cursor:pointer',
    'font:700 10px/1.2 inherit',
  ].join(';');
  toggleBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setTienCanhEnabled(!isTienCanhEnabled());
    refresh();
    onToggleStyle?.(isTienCanhEnabled());
  });
  bar.appendChild(toggleBtn);

  const mapBtns = TIEN_CANH_SHOWCASE_MAPS.map((m) => {
    const isDarkItem = m.sub.includes('Dark') || m.sub.includes('Đêm');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = m.shortLabel;
    b.title = `${m.shortLabel} — ${m.sub}`;
    b.dataset.mapId = m.id;
    b.dataset.dark = isDarkItem ? '1' : '0';
    b.style.cssText = [
      `border:1px solid ${isDarkItem ? 'rgba(168, 158, 255, 0.38)' : 'rgba(160, 230, 220, 0.32)'}`,
      'border-radius:999px',
      'padding:3px 6px',
      'background:rgba(255,255,255,0.07)',
      'color:#e8faf6',
      'cursor:pointer',
      'font:600 10px/1.2 inherit',
    ].join(';');
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectMap?.(m.id);
    });
    bar.appendChild(b);
    return b;
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.title = 'Thu gọn thanh thử nhanh';
  closeBtn.style.cssText =
    'border:none;background:transparent;color:#9cc2be;cursor:pointer;padding:2px 5px;font:700 10px/1 inherit;';
  closeBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    collapsed = !collapsed;
    refresh();
  });
  bar.appendChild(closeBtn);

  function refresh() {
    const hideForOverlay =
      document.body.classList.contains('carousel-3d-open') ||
      document.body.classList.contains('kiep') ||
      urlParams?.has('audit_weapons');
    bar.style.display = hideForOverlay ? 'none' : 'flex';
    const on = isTienCanhEnabled();
    toggleBtn.textContent = on ? '☯ Cổ Phong Cân Bằng' : '🌙 Tối Đen Cũ';
    toggleBtn.style.background = on
      ? 'linear-gradient(135deg, #2ec4a6, #e6b85c)'
      : 'rgba(30, 34, 44, 0.92)';
    toggleBtn.style.color = on ? '#0d2220' : '#d6dce8';

    const curId = isInVillage?.() ? '' : getActiveMapId?.();
    for (const b of mapBtns) {
      b.style.display = collapsed ? 'none' : '';
      const active = b.dataset.mapId === curId;
      const isDark = b.dataset.dark === '1';
      b.style.background = active
        ? isDark
          ? 'rgba(146, 132, 255, 0.34)'
          : 'rgba(122, 242, 214, 0.28)'
        : 'rgba(255,255,255,0.07)';
      b.style.borderColor = active
        ? isDark
          ? '#b8abff'
          : '#8ef7dc'
        : isDark
          ? 'rgba(168, 158, 255, 0.36)'
          : 'rgba(160, 230, 220, 0.28)';
      b.style.color = active ? '#ffffff' : isDark ? '#d8d4ff' : '#d8f2ec';
    }
    closeBtn.textContent = collapsed ? '▸' : '✕';
  }

  document.body.appendChild(bar);
  refresh();
  return { bar, refresh };
}

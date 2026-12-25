import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlDaiKiem from '../assets/vu-khi/dai_kiem_dong.glb?url';
import urlDoanKiem from '../assets/vu-khi/tt_dk.glb?url';
import urlRiu from '../assets/vu-khi/ds_rx.glb?url';
import urlGiao from '../assets/vu-khi/ds_gi.glb?url';
import urlCungDo from '../assets/vu-khi/xt_cu.glb?url';
import urlCungGo from '../assets/vu-khi/cung_go.glb?url';
import urlGay from '../assets/vu-khi/ps_gt.glb?url';
import urlChuoiCuom from '../assets/vu-khi/ps_cc.glb?url';
import urlQuatLong from '../assets/vu-khi/ps_ql.glb?url';
import urlPhiCham from '../assets/vu-khi/xt_pc.glb?url';
import urlNgoc from '../assets/vu-khi/ngoc_tho.glb?url';
import urlTichDiet from '../assets/thien-than-binh/ttb_tich_diet.glb?url';
import urlDoThanKich from '../assets/thien-than-binh/ttb_do_than_kich.glb?url';
import urlThienHaPhien from '../assets/thien-than-binh/ttb_thien_ha_phien.glb?url';
import urlLacHongThanNo from '../assets/thien-than-binh/ttb_lac_hong_than_no.glb?url';
import urlTanVienPhu from '../assets/thien-than-binh/ttb_tan_vien_phu.glb?url';
import urlHongBangCung from '../assets/thien-than-binh/ttb_hong_bang_cung.glb?url';
import urlThienPhatTruong from '../assets/thien-than-binh/ttb_thien_phat_truong.glb?url';
import urlTangTinhCham from '../assets/thien-than-binh/ttb_tang_tinh_cham.glb?url';
import urlVoVi from '../assets/thien-than-binh/ttb_luan_hoi_chau.glb?url';
import urlNghichLan from '../assets/thien-than-binh/ttb_nghich_lan.glb?url';
import urlThaiSo from '../assets/thien-than-binh/ttb_thai_so.glb?url';
import urlNhatDi from '../assets/thien-than-binh/ttb_nhat_di.glb?url';
import { loadProfWeapons, buildFeatherFanModel, buildCrossbowModel, buildSilverNeedlesModel } from '../render/weapons/vu_khi_nghe_moi.js';
import elementsData from '../data/elements.json';
import rules from '../data/rules.json';
import { HANH_TEXT, HANH_SPOT } from './ElementPicker.js';
import { makeHero } from '../render/hero.js';
import { NenDai, makeFloorEdgeFade } from './NenDai.js';
import { DAI, DaiKimQuy, taiDai } from './DaiKimQuy.js';
import soLieuHao from '../data/hao_quang.json';
import { HAO_QUANG, HaoQuang, PHAN_CHIEU, phongPhanChieu } from './HaoQuangThanBinh.js';

// Luồng tạo nhân vật trong một sảnh 3D: (đặt tên) → Ngũ Hành → Đài Thần Binh → Nam / Nữ → XUẤT CHIẾN (thứ tự HUY chốt 2026-12-24)
// - name: khắc Đạo Hiệu trên cuốn thư sơn mài (2–16 ký tự), đang tắt ở rules.json.
// - element: Chọn Bản Mệnh Ngũ Hành trên vòng tương sinh, tương khắc (hình Gemini vẽ, dùng chung với ElementPicker);
//   đổi tức thì ánh sáng giếng trời, rãnh long mạch dưới sàn, vòng chân và nhát kiếm khí nguyên tố biểu diễn.
// - weapon: Đại Điện Thờ Đài Thần Binh 3D — sàn đá xanh chạm nổi Trống Đồng phản chiếu ánh lửa,
//   nền hang động, đình làng do Gemini vẽ (NenDai.js), sương linh khí là là mặt sàn,
//   đài trống đồng Kim Quy dưới món đang chọn (DaiKimQuy.js), món hai bên bay trong bóng tối, và VFX sóng xung kích + cột linh quang + tinh linh cuốn quanh vũ khí mỗi khi chọn!
// - gender: hai tượng xám là nhân vật của game, chạm vào ai thì người đó hiện màu thật và vung kiếm hai nhịp.
//   HUY 2026-12-24 bỏ bản khung xương múa (TuongXuong.js) vì quá nặng và không ưng hiệu ứng; đừng nối lại.
//   Bấm XUẤT CHIẾN: nhân vật hiện thân tung tuyệt kỹ 1.82s rồi camera bay mượt ra đúng 15.1m sau lưng — KHÔNG CẮT CẢNH ĐEN!


const ELEMENT_THEME = {
  kim: {
    hex: 0xffd166,
    dark: 0x7c5412,
    rim: '#ffe79e',
    css: '#f5c451',
    glow: 'rgba(255, 209, 102, 0.48)',
    passive: 'Kim Cốt (Phá giáp & sắc bén)',
    relation: 'Thổ sinh Kim · Kim khắc Mộc',
  },
  moc: {
    hex: 0x2de370,
    dark: 0x0d5c2a,
    rim: '#9dffbe',
    css: '#3ae374',
    glow: 'rgba(45, 227, 112, 0.48)',
    passive: 'Sinh Sinh Bất Tức (Độc & hồi phục)',
    relation: 'Thủy sinh Mộc · Mộc khắc Thổ',
  },
  thuy: {
    hex: 0x1cc8ff,
    dark: 0x004a99,
    rim: '#b8f6ff',
    css: '#1cc8ff',
    glow: 'rgba(28, 200, 255, 0.52)',
    passive: 'Hàn Khí (+10% ST lên mục tiêu bị chậm)',
    relation: 'Kim sinh Thủy · Thủy khắc Hỏa',
  },
  hoa: {
    hex: 0xff4d1a,
    dark: 0x7a1605,
    rim: '#ffb36b',
    css: '#ff5e2b',
    glow: 'rgba(255, 77, 26, 0.52)',
    passive: 'Liệt Diễm Tâm (3 ấn nổ Hỏa Ấn)',
    relation: 'Mộc sinh Hỏa · Hỏa khắc Kim',
  },
  tho: {
    hex: 0xe69d35,
    dark: 0x633c0a,
    rim: '#ffe09c',
    css: '#e6a23c',
    glow: 'rgba(230, 157, 53, 0.48)',
    passive: 'Hậu Thổ (Định thân & Hộ thể kiên cố)',
    relation: 'Hỏa sinh Thổ · Thổ khắc Thủy',
  },
};

// Bước đặt tên: HUY 2026-12-19 tạm bỏ khi còn thử, bật lại lúc ra bản chính thức (rules.json, heroCreate.askName)
const ASK_NAME = rules.heroCreate.askName;
const STEPS = ASK_NAME ? ['name', 'element', 'weapon', 'gender'] : ['element', 'weapon', 'gender'];
const STEP_LABEL = { name: 'Đạo Hiệu', gender: 'Nam / Nữ', element: 'Ngũ Hành', weapon: 'Đài Thần Binh' };

const SUGGESTED_NAMES = {
  nam: [
    'Trần Minh Khôi',
    'Nguyễn Thiên Vũ',
    'Đặng Trường Phong',
    'Hoàng Kiếm Tâm',
    'Lý Nhật Minh',
    'Bùi Thanh Sơn',
    'Vũ Mặc Phong',
    'Phạm Long Quân',
    'Đoàn Huyền Vũ',
    'Lê Đình Kiên',
    'Trịnh Vân Hải',
    'Ngô Chấn Thiên',
  ],
  nu: [
    'Lê Vân Lam',
    'Vũ Ngọc Linh',
    'Phạm Huyền Trân',
    'Đoàn Bích Ngọc',
    'Nguyễn Thanh Hà',
    'Hoàng Diệu Anh',
    'Trần Tuyết Minh',
    'Lý Nguyệt Cầm',
    'Bùi Linh Đan',
    'Đặng Thu Thủy',
    'Ngô Bảo Châu',
    'Trịnh Như Ý',
  ],
};

// Kiến trúc dữ liệu mở rộng 5 Phẩm Giai (Tân Thủ -> Hoàng -> Huyền -> Địa -> Thiên) cho Đài Thần Binh:
// Hiện tại hiển thị bộ thần binh chuẩn nghề / khởi đầu; khi bổ sung model GLB bậc Hoàng/Huyền/Địa/Thiên vào tierUrls,
// vòng xoay tự động nạp diện mạo bậc cao tương ứng cảnh giới nhân vật mà không cần sửa luồng UI.
export const WEAPON_TIER_MODELS = {
  tiers: ['tan_thu', 'hoang', 'huyen', 'dia', 'thien'],
  note: 'Binh khí Khởi Đầu · Diện mạo Hoàng → Huyền → Địa → Thiên mở dần theo 50 tầng Mê Trận',
};

// Trên đài trưng Thiên Thần Binh (docs/DeXuat_ThienThanBinh.md); vào trận vẫn cầm vũ khí khởi đầu.
// Có model món nào thì thêm một dòng ở đây; món chưa có dòng thì đài vẫn hiện vũ khí khởi đầu.
// xoay: xoay model trước khi đặt lên đài (radian); giuHuong: giữ nguyên chiều đứng, không tự dựng cạnh dài nhất lên; dayCung: nối dây cung.
// nghieng, quay: thay cho tiltZ, yawBias của món thường khi thần binh cần thế đặt riêng (radian). nghiengDt: độ ngả trên điện thoại, tránh hàng nút phía trên.
// phi: nhân một model thành nhiều cây đang phi tới, mỗi cây { tam: chỗ đứng, huong: hướng mũi, ti: cỡ }.
// cheo: nhân đôi thành cặp bắt chéo { goc: độ ngả mỗi bên (radian), cao: chỗ hai lưỡi cắt nhau, 0 là đốc, 1 là mũi }.
const THIEN_THAN_BINH = {
  ds_kd: { url: urlTichDiet, title: 'Tịch Diệt', so: soLieuHao.tich_diet, tagline: 'Cái ác thuần túy. Kiếm rời vỏ, vạn vật quên cả tiếng thở.' },
  ds_gi: { url: urlDoThanKich, title: 'Đồ Thần Kích', so: soLieuHao.do_than_kich, giuHuong: true, nghieng: -0.92, nghiengDt: 0.97, quay: 0, tagline: 'Nắm trọn Liệt Hỏa Chi Khí. Mũi kích đi qua, máu thần cũng bốc cháy.' },
  ds_rx: { url: urlTanVienPhu, title: 'Tản Viên Phủ', so: soLieuHao.tan_vien_phu, giuHuong: true, nghieng: -0.12, quay: 0, tagline: 'Bổ xuống, đất nứt làm đôi, núi mọc thành hàng.' },
  ps_ql: { url: urlThienHaPhien, title: 'Tinh Hà Phiến', loai: 'Quạt', so: soLieuHao.thien_ha_phien, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Một cái phất tay, nghiêng ngả cả phiến Tinh Vực.' },
  xt_no: { url: urlLacHongThanNo, title: 'Lạc Hồng Thần Nỗ', so: soLieuHao.lac_hong_than_no, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Gầm lên, vạn tiễn hóa thành vạn cánh Chim Lạc.' },
  xt_cu: { url: urlHongBangCung, title: 'Hồng Bàng Cung', loai: 'Cung', so: soLieuHao.hong_bang_cung, giuHuong: true, dayCung: true, nghieng: 0, quay: 0, tagline: 'Buông dây, chim lửa che kín mặt trời.' },
  ps_gt: { url: urlThienPhatTruong, title: 'Thiên Phạt Trượng', loai: 'Trượng', so: soLieuHao.thien_phat_truong, giuHuong: true, nghieng: 0.93, quay: 0, tagline: 'Chỉ lên, trời cao mở mắt.' },
  xt_pc: { url: urlTangTinhCham, title: 'Táng Tinh Châm', so: soLieuHao.tang_tinh_cham, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Chín cây kim, chôn chín vì sao.' },
  ps_cc: { url: urlVoVi, title: 'Vô Vi', so: soLieuHao.luan_hoi_chau, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Không hề động. Chỉ là quanh nó, vạn vật tự tan biến.' },
  ds_sd: { url: urlNghichLan, title: 'Nghịch Lân', so: soLieuHao.nghich_lan, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Rèn từ hai chiếc vảy ngược nơi cổ Lạc Long Quân. Ai chạm vào, rồng nổi giận.' },
  xt_pl: { url: urlThaiSo, title: 'Thái Sơ', so: soLieuHao.thai_so, giuHuong: true, nghieng: 0, quay: 0, tagline: 'Tịch Diệt là kết thúc, Thái Sơ là khởi đầu.' },
  ps_nd: { url: urlNhatDi, title: 'Nhật Di', so: soLieuHao.nhat_di, giuHuong: true, nghieng: 0.2, quay: 0, tagline: 'Món thần binh duy nhất không sinh ra để giết.' },
};

export const CAROUSEL_WEAPONS = [
  {
    id: 'ds_kd',
    title: 'Đại Kiếm Đồng',
    shortName: 'Đại Kiếm',
    jobId: 'dau_si',
    jobLabel: 'Đấu Sĩ',
    subId: 'ds_kh',
    subLabel: 'Khiên đồng Đông Sơn',
    url: urlDaiKiem,
    tierUrls: { tan_thu: urlDaiKiem },
    targetSpan: 1.38,
    tiltZ: -0.22,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.26,
    sigDur: 1.32,
    tagline: 'Trọng kiếm Đông Sơn khắc tượng người đi kèm Khiên Trống Đồng, bổ phạt trầm hùng quét sạch chiến trường.',
    scopeText: 'Cung quét rộng (5 mục tiêu)',
    iconSvg: '<path d="M12 2L15 7L14 16L17 17L17 19L13.5 19L13.5 22L10.5 22L10.5 19L7 19L7 17L10 16L9 7Z"/>',
  },
  {
    id: 'ds_rx',
    title: 'Rìu Xéo Lạc Việt',
    shortName: 'Rìu Xéo',
    jobId: 'dau_si',
    jobLabel: 'Đấu Sĩ',
    subId: 'ds_dg',
    subLabel: 'Dao găm đồng',
    url: urlRiu,
    tierUrls: { tan_thu: urlRiu },
    targetSpan: 1.34,
    tiltZ: -0.24,
    yawBias: 0.26,
    sigMove: 'ngang',
    sigCast: 0.3,
    sigDur: 1.34,
    tagline: 'Lưỡi rìu xéo đồng thau cổ đại, vung chém vút chéo uy mãnh rồi bật nhảy bổ sập nứt đất.',
    scopeText: 'Khai Sơn Tam Tuyệt Phủ (10 mục tiêu)',
    iconSvg: '<path d="M11 2H13V22H11ZM13 4C18 4 21 7 20 12C17 10 15 10 13 11Z"/>',
  },
  {
    id: 'ds_gi',
    title: 'Trường Thương Đồng',
    shortName: 'Trường Thương',
    jobId: 'dau_si',
    jobLabel: 'Đấu Sĩ',
    subId: 'ds_dg',
    subLabel: 'Dao găm đồng',
    url: urlGiao,
    tierUrls: { tan_thu: urlGiao },
    targetSpan: 1.48,
    tiltZ: -0.26,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.26,
    sigDur: 1.32,
    tagline: 'Mũi thương đồng bọc lụa khí xuyên phá, đâm thẳng tốc độ cao và bật nhào Toàn Tử 360° phá trận.',
    scopeText: 'Đâm xuyên phá & Quét thương 260°',
    iconSvg: '<path d="M12 2L15.5 8L13 7.2V22H11V7.2L8.5 8Z"/>',
  },
  {
    id: 'ds_sd',
    title: 'Song Đao',
    shortName: 'Song Đao',
    jobId: 'dau_si',
    jobLabel: 'Đấu Sĩ',
    subId: 'ds_dg',
    subLabel: 'Dao găm đồng',
    tiltZ: 0,
    yawBias: 0.12,
    sigMove: 'xoay',
    sigCast: 0.4,
    sigDur: 1.34,
    scopeText: 'Hai tay chém liền, nhịp 3 xoay lao tới 3,4m',
    iconSvg: '<path transform="rotate(42 12 12)" d="M12 3L14.2 7.5L13.5 16H16V17.8H13V21.5H11V17.8H8V16H10.5L9.8 7.5Z"/><path transform="rotate(-42 12 12)" d="M12 3L14.2 7.5L13.5 16H16V17.8H13V21.5H11V17.8H8V16H10.5L9.8 7.5Z"/>',
  },
  {
    id: 'xt_cu',
    title: 'Cung Đỏ Chim Lạc',
    shortName: 'Cung Đỏ',
    jobId: 'xa_tien',
    jobLabel: 'Xạ Tiễn',
    subId: 'xt_at',
    subLabel: 'Áo tơi lá ẩn thân',
    url: urlCungDo,
    tierUrls: { tan_thu: urlCungDo },
    targetSpan: 1.36,
    tiltZ: -0.2,
    yawBias: 0.28,
    sigMove: 'nhip_3',
    sigCast: 0.38,
    sigDur: 1.36,
    tagline: 'Cánh cung sơn son chạm đầu Chim Lạc, kéo căng bắn tiễn nguyên tố xuyên vạn trượng.',
    scopeText: 'Tiễn xuyên phá 12m (5 mục tiêu)',
    iconSvg: '<path d="M7 3C15 5 18 9 18 12C18 15 15 19 7 21L6 19.5C12.5 17.8 15.2 14.5 15.2 12C15.2 9.5 12.5 6.2 6 4.5ZM7 4L8.5 20H7.2L5.8 4ZM4 11.2H19V12.8H4Z"/>',
  },
  {
    id: 'xt_no',
    title: 'Nỏ Liên Châu Cổ Loa',
    shortName: 'Nỏ Liên Châu',
    jobId: 'xa_tien',
    jobLabel: 'Xạ Tiễn',
    subId: 'xt_at',
    subLabel: 'Áo tơi lá ẩn thân',
    url: null,
    procedural: 'xt_no',
    targetSpan: 1.28,
    tiltZ: -0.18,
    yawBias: 0.35,
    sigMove: 'nhip_3',
    sigCast: 0.3,
    sigDur: 1.24,
    tagline: 'Thần nỏ Cổ Loa báng gỗ lim dây nỏ đàn hồi thật, nhả lẫy giật vai bắn tỏa loạt 5 tên đồng xuyên giáp.',
    scopeText: 'Loạt 5 tên tỏa nón 10m',
    iconSvg: '<path d="M11 3H13V21H11ZM4 9C9 6 15 6 20 9L19 10.6C14.8 8.2 9.2 8.2 5 10.6ZM6 10L12 15L18 10"/>',
  },
  {
    id: 'xt_pc',
    title: 'Phi Châm Đồng Đuôi Đỏ',
    shortName: 'Phi Châm',
    jobId: 'xa_tien',
    jobLabel: 'Xạ Tiễn',
    subId: 'xt_at',
    subLabel: 'Áo tơi lá ẩn thân',
    url: urlPhiCham,
    tierUrls: { tan_thu: urlPhiCham },
    targetSpan: 0.54,
    tiltZ: -0.18,
    yawBias: 0.14,
    sigMove: 'nhip_1',
    sigCast: 0.22,
    sigDur: 1.18,
    tagline: 'Chùm ba phi châm đồng khắc cổ ngữ buộc chỉ đỏ, vừa di chuyển vừa phóng nhanh điểm huyệt.',
    scopeText: 'Liên châm đuổi mục tiêu 11m',
    iconSvg: '<path d="M12 2L13.5 16L12 21L10.5 16ZM7 4L9.5 16L8.2 20L6.5 16ZM17 4L17.5 16L15.8 20L14.5 16Z"/>',
  },
  {
    id: 'xt_pl',
    title: 'Phi Luân',
    shortName: 'Phi Luân',
    jobId: 'xa_tien',
    jobLabel: 'Xạ Tiễn',
    subId: 'xt_at',
    subLabel: 'Áo tơi lá ẩn thân',
    tiltZ: 0,
    yawBias: 0.12,
    sigMove: 'nem',
    sigCast: 0.3,
    sigDur: 1.24,
    scopeText: 'Ném trúng rồi nảy thêm 4 lần',
    iconSvg: '<path d="M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16ZM12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9Z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2"/>',
  },
  {
    id: 'ps_gt',
    title: 'Gậy Thần Ngũ Hành',
    shortName: 'Gậy Thần',
    jobId: 'phap_su',
    jobLabel: 'Pháp Sư',
    subId: 'ps_bu',
    subLabel: 'Bùa giấy dó đổi chỗ',
    url: urlGay,
    tierUrls: { tan_thu: urlGay },
    targetSpan: 1.42,
    tiltZ: -0.22,
    yawBias: 0.24,
    sigMove: 'nhip_3',
    sigCast: 0.36,
    sigDur: 1.34,
    tagline: 'Quyền trượng cổ ngữ triệu gọi thiên thạch Ngũ Hành và gai nham thạch trồi từ lòng đất.',
    scopeText: 'Thiên thạch / Địa chấn 11m',
    iconSvg: '<path d="M12 2L16 6L13 9V22H11V9L8 6ZM12 4.4L10.4 6L12 7.6L13.6 6Z"/>',
  },
  {
    id: 'ps_cc',
    title: 'Chuỗi Cườm Linh Châu',
    shortName: 'Chuỗi Cườm',
    jobId: 'phap_su',
    jobLabel: 'Pháp Sư',
    subId: 'ps_bu',
    subLabel: 'Bùa giấy dó đổi chỗ',
    url: urlChuoiCuom,
    tierUrls: { tan_thu: urlChuoiCuom },
    targetSpan: 0.88,
    tiltZ: 0.16,
    yawBias: 0.18,
    sigMove: 'nhip_3',
    sigCast: 0.34,
    sigDur: 1.32,
    tagline: 'Linh châu cổ đại vừa di chuyển vừa tụ ấn, phóng luồng linh quang xuyên thấu mọi kẻ địch.',
    scopeText: 'Luồng xuyên vô hạn 10m',
    iconSvg: '<circle cx="12" cy="6" r="2.2"/><circle cx="17" cy="9" r="2.1"/><circle cx="17" cy="15" r="2.1"/><circle cx="12" cy="18" r="2.2"/><circle cx="7" cy="15" r="2.1"/><circle cx="7" cy="9" r="2.1"/>',
  },
  {
    id: 'ps_ql',
    title: 'Quạt Lông Chim Hạc & Trĩ',
    shortName: 'Quạt Lông',
    jobId: 'phap_su',
    jobLabel: 'Pháp Sư',
    subId: 'ps_bu',
    subLabel: 'Bùa giấy dó đổi chỗ',
    url: urlQuatLong,
    tierUrls: { tan_thu: urlQuatLong },
    targetSpan: 1.04,
    tiltZ: -0.14,
    yawBias: 0.14,
    sigMove: 'nhip_2',
    sigCast: 0.26,
    sigDur: 1.24,
    tagline: 'Quạt lông chim Hạc & Trĩ cán đồng Đông Sơn, phất quạt phóng phong luân xoay khứ hồi.',
    scopeText: 'Quạt xoay boomerang 9m',
    iconSvg: '<path d="M12 19L4 9C8 5 16 5 20 9ZM11 18H13V22H11Z"/>',
  },
  {
    // Trên đài và trong trận cùng một model, trong trận cầm theo render/dan_nhat_di.js
    id: 'ps_nd',
    title: 'Nhật Di',
    shortName: 'Đàn',
    jobId: 'phap_su',
    jobLabel: 'Pháp Sư',
    subId: 'ps_bu',
    subLabel: 'Bùa giấy dó đổi chỗ',
    url: null,
    tiltZ: -0.42,
    yawBias: 0.12,
    sigMove: 'gay_3',
    sigCast: 0.62,
    sigDur: 1.4,
    tagline: 'Món thần binh duy nhất không sinh ra để giết.',
    scopeText: 'Năm dây xuyên 8m, nhịp 3 nổ vùng 3m',
    iconSvg: '<path d="M17.4 2.2L21.8 6.6L6.6 21.8L2.2 17.4ZM16.6 5.4L7.4 14.6L8.1 15.3L17.3 6.1ZM18.3 7.1L9.1 16.3L9.8 17L19 7.8Z" fill-rule="evenodd"/>',
  },
  {
    id: 'tt_dk',
    title: 'Đoản Kiếm Đông Sơn',
    shortName: 'Đoản Kiếm',
    jobId: null,
    jobLabel: 'Tán Tu',
    subId: null,
    subLabel: 'Thân pháp tự do',
    url: urlDoanKiem,
    tierUrls: { tan_thu: urlDoanKiem },
    targetSpan: 1.24,
    tiltZ: -0.24,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.24,
    sigDur: 1.28,
    tagline: 'Thanh đoản kiếm đồng thau hình lá gắn bó thuở sơ nhập giang hồ, xuất chiêu lanh lẹ như chớp giật.',
    scopeText: 'Chém lướt cận chiến 2.5m',
    iconSvg: '<path d="M12 3L14.2 7.5L13.5 16H16V17.8H13V21.5H11V17.8H8V16H10.5L9.8 7.5Z"/>',
  },
  {
    id: 'tt_cg',
    title: 'Cung Gỗ Sơn Lâm',
    shortName: 'Cung Gỗ',
    jobId: null,
    jobLabel: 'Tán Tu',
    subId: null,
    subLabel: 'Thân pháp tự do',
    url: urlCungGo,
    tierUrls: { tan_thu: urlCungGo },
    targetSpan: 1.32,
    tiltZ: -0.2,
    yawBias: 0.28,
    sigMove: 'nhip_3',
    sigCast: 0.36,
    sigDur: 1.34,
    tagline: 'Cung gỗ dẻo dai của thợ săn núi Tản, điểm xạ linh hoạt giữ khoảng cách an toàn.',
    scopeText: 'Bắn tên xuyên 3 mục tiêu (11m)',
    iconSvg: '<path d="M8 3.5C14.5 5.5 17 9 17 12C17 15 14.5 18.5 8 20.5L7 19C12.5 17.2 14.6 14.3 14.6 12C14.6 9.7 12.5 6.8 7 5ZM7.5 4.5V19.5H6.4V4.5Z"/>',
  },
  {
    id: 'tt_nt',
    title: 'Mảnh Ngọc Tàn Phiến',
    shortName: 'Mảnh Ngọc',
    jobId: null,
    jobLabel: 'Tán Tu',
    subId: null,
    subLabel: 'Thân pháp tự do',
    url: urlNgoc,
    tierUrls: { tan_thu: urlNgoc },
    targetSpan: 0.62,
    tiltZ: 0.18,
    yawBias: 0.2,
    sigMove: 'nhip_3',
    sigCast: 0.34,
    sigDur: 1.3,
    tagline: 'Tàn phiến cổ ngọc ẩn chứa thần hồn sư phụ, ngưng tụ linh lực tung chưởng ngọc truy kích.',
    scopeText: 'Pháp cầu linh ngọc 10m',
    iconSvg: '<path d="M12 3L18 9L15 20L9 20L6 9Z"/>',
  },
];

const protoCache = new Map();
// Bước chọn vũ khí: bán kính vòng vũ khí, tâm vũ khí cao hơn mặt trống bao nhiêu, chỗ đặt ống kính (NenDai.js mục B phải khớp)
const VONG_R = 2.6;
const CAO_TREN_DAI = 0.86;
const MAY_DAI = [0.56, 2.75, 5.85];
// HUY 2026-12-24: vũ khí phải chiếm ít nhất 75% khung, NHƯNG cỡ các món phải hợp lý với nhau: mảnh ngọc, chuỗi hạt mà to bằng
// kiếm, nỏ là "cực kỳ vô lý". Ống kính lại gần từng món tới khi dáng món đó (không tính hào quang) cao bằng CO_TREN_MAN lần
// chiều cao màn hình (món xòe ngang thì bị chặn bởi khoảng trống giữa cột biểu tượng và bảng tên).
// Vũ khí lớn từ 0.75 trở lên; món nhỏ ngoài đời thì nhỏ theo. GIUA_KHUNG: tâm món ở đâu theo chiều cao.
const CO_TREN_MAN = {
  ds_gi: 0.9, ps_gt: 0.88, // kích to nhất, trượng thứ nhì (bày chéo nên còn dài hơn món đứng)
  ds_kd: 0.86, xt_cu: 0.84, ds_rx: 0.82, xt_no: 0.86, tt_cg: 0.8, ds_sd: 0.8, ps_ql: 0.78, xt_pl: 0.77, ps_nd: 0.8,
  tt_dk: 0.62, xt_pc: 0.62, // đoản kiếm, chùm ba cây châm: ngắn hơn hẳn đại kiếm
  ps_cc: 0.52, // chuỗi hạt cầm tay
  tt_nt: 0.36, // mảnh ngọc nằm gọn trong lòng bàn tay
};
const GIUA_KHUNG = 0.49;
const LAC = 0.18;
// Cột biểu tượng xếp hai hàng dọc theo nghề: trái Đấu sĩ rồi Pháp sư, phải Xạ tiễn rồi Tán tu
const O_NGHE = { dau_si: [1, 1], xa_tien: [2, 1], phap_su: [1, 6], tan_tu: [2, 6] };
const doDaXep = {};
function oBieuTuong(w, idx) {
  if (idx === 0) for (const k in doDaXep) delete doDaXep[k];
  const nghe = O_NGHE[w.jobId] ? w.jobId : 'tan_tu';
  const thu = (doDaXep[nghe] = (doDaXep[nghe] ?? -1) + 1);
  return `grid-column:${O_NGHE[nghe][0]};grid-row:${O_NGHE[nghe][1] + thu}`;
}
// Dáng vũ khí ở chỗ bày: một nhúm điểm trên bề mặt, đủ để tính nó chiếm bao nhiêu màn hình
function doKhung(tiltHolder, model) {
  tiltHolder.updateMatrixWorld(true);
  const diem = [];
  const v = new THREE.Vector3();
  let tong = 0;
  model.traverse((o) => (tong += o.isMesh ? o.geometry.attributes.position.count : 0));
  const buoc = Math.max(1, Math.floor(tong / 2500));
  model.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += buoc) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      // Món luôn đung đưa qua lại LAC radian: tính cả hai đầu để không lúc nào thò ra ngoài khung
      for (const g of [-LAC, LAC]) diem.push(v.x * Math.cos(g) + v.z * Math.sin(g), v.y, v.z * Math.cos(g) - v.x * Math.sin(g));
    }
  });
  return diem.length ? { diem } : null;
}
// Chỗ đứng của ống kính (nhìn thẳng) để dáng đó cao đúng tỉ lệ `cao` hoặc rộng đúng `rong` của màn hình, tâm ở (gx, gy), 0..1
function tinhChoNgam({ diem }, tan, tiLe, cao, rong, gx, gy) {
  let x = 0;
  let y = 0;
  let z = 4;
  for (let lan = 0; lan < 14; lan++) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < diem.length; i += 3) {
      const sau = Math.max(0.3, z - diem[i + 2]) * tan * 2;
      const u = 0.5 + (diem[i] - x) / (sau * tiLe);
      const w = 0.5 - (diem[i + 1] - y) / sau;
      if (u < x0) x0 = u;
      if (u > x1) x1 = u;
      if (w < y0) y0 = w;
      if (w > y1) y1 = w;
    }
    x += ((x0 + x1) / 2 - gx) * z * tan * 2 * tiLe;
    y -= ((y0 + y1) / 2 - gy) * z * tan * 2;
    z = Math.max(0.9, z * Math.max((y1 - y0) / cao, (x1 - x0) / rong));
  }
  return { x, y, z };
}
const greyTexCache = new WeakMap();

function buildProceduralShortSword() {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xeef4ff, emissive: 0x2c3648, metalness: 0.72, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb448, emissive: 0x422a08, metalness: 0.58, roughness: 0.32 });
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.056, 0.86, 4).scale(1, 1, 0.28), bladeMat);
  blade.position.y = 0.16;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.2, 4).scale(1, 1, 0.28), bladeMat);
  tip.position.y = 0.69;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.048, 0.062), goldMat);
  guard.position.y = -0.28;
  g.add(blade, tip, guard);
  return g;
}

function normalizeGlbForDisplay(scene, targetSpan = 1.36, addBowstring = false, giuHuong = false, giuThep = false) {
  const holder = new THREE.Group();
  scene.updateMatrixWorld(true);
  const rawMeshes = [];
  const allPts = [];
  const v = new THREE.Vector3();

  scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      allPts.push(v.clone());
    }
    rawMeshes.push({ geo: g, mat: o.material });
  });

  if (!allPts.length) return buildProceduralShortSword();

  const box = new THREE.Box3().setFromPoints(allPts);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const dims = [
    { axis: 0, len: size.x },
    { axis: 1, len: size.y },
    { axis: 2, len: size.z },
  ].sort((a, b) => b.len - a.len);

  const [axY, axX, axZ] = giuHuong ? [1, 0, 2] : dims.map((d) => d.axis);
  const maxSpan = Math.max(0.001, dims[0].len);
  const scale = targetSpan / maxSpan;
  holder.userData.quyDoi = { tam: center.toArray(), ti: scale }; // từ tọa độ trong file (đã xoay) sang tọa độ trên đài, khi giữ nguyên hướng
  const permSign = giuHuong || (axX === (axY + 1) % 3 && axZ === (axY + 2) % 3) ? 1 : -1;

  for (const item of rawMeshes) {
    const pos = item.geo.attributes.position;
    const cArr = [center.x, center.y, center.z];
    for (let i = 0; i < pos.count; i++) {
      const raw = [pos.getX(i) - cArr[0], pos.getY(i) - cArr[1], pos.getZ(i) - cArr[2]];
      pos.setXYZ(i, raw[axX] * scale, raw[axY] * scale, raw[axZ] * scale * permSign);
    }
    item.geo.computeVertexNormals();
    item.geo.computeBoundingBox();
    item.geo.computeBoundingSphere();

    const baseMat = Array.isArray(item.mat) ? item.mat[0] : item.mat;
    const mat = new THREE.MeshStandardMaterial({
      map: baseMat?.map || null,
      normalMap: baseMat?.normalMap || null,
      ...(giuThep && { metalnessMap: baseMat?.metalnessMap || null, roughnessMap: baseMat?.roughnessMap || null }),
      emissiveMap: baseMat?.map || null,
      color: new THREE.Color(1.52, 1.45, 1.36),
      emissive: new THREE.Color(0.42, 0.38, 0.32),
      roughness: 0.40,
      metalness: 0.38,
      side: THREE.DoubleSide,
    });
    // Phần không có ảnh (nhạn, dây, tấm sáng của Nhật Di): giữ màu của file, HaoQuang lo phần còn lại
    if (giuThep && baseMat && !baseMat.map) {
      const phatSang = baseMat.emissive.getHex() > 0;
      mat.userData.mauGoc = (phatSang ? baseMat.emissive : baseMat.color).getHex();
      mat.userData.phatSang = phatSang;
    }
    const m = new THREE.Mesh(item.geo, mat);
    m.castShadow = true;
    holder.add(m);
  }

  if (addBowstring) {
    let minY = Infinity;
    let maxY = -Infinity;
    holder.traverse((o) => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    });
    const spanY = maxY - minY;
    if (spanY > 0.2) {
      const topSum = new THREE.Vector3();
      const botSum = new THREE.Vector3();
      let topN = 0;
      let botN = 0;
      holder.traverse((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          if (y >= maxY - spanY * 0.075) {
            topSum.x += p.getX(i);
            topSum.y += y;
            topSum.z += p.getZ(i);
            topN++;
          } else if (y <= minY + spanY * 0.075) {
            botSum.x += p.getX(i);
            botSum.y += y;
            botSum.z += p.getZ(i);
            botN++;
          }
        }
      });
      if (topN > 0 && botN > 0) {
        topSum.divideScalar(topN);
        botSum.divideScalar(botN);
        const chord = new THREE.Vector3().subVectors(topSum, botSum);
        const len = chord.length();
        if (len > 0.2) {
          const strMat = new THREE.MeshStandardMaterial({
            color: 0xf7ecd2,
            emissive: 0x5c4824,
            roughness: 0.35,
            metalness: 0.2,
          });
          const strMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, len * 0.97, 6), strMat);
          strMesh.position.lerpVectors(botSum, topSum, 0.5);
          strMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), chord.normalize());
          holder.add(strMesh);
        }
      }
    }
  }
  return holder;
}

// Nhiều cây đang phi tới: mỗi cây một chỗ đứng, một hướng mũi, một cỡ (mục phi trong hao_quang.json, tính theo chiều dài một cây)
function xepPhi(cay, cao, ds) {
  const dan = new THREE.Group();
  for (const d of ds) {
    const y = new THREE.Vector3(...d.huong).normalize(); // mũi châm
    const z = new THREE.Vector3(0, 0, 1).addScaledVector(y, -y.z).normalize(); // mặt dẹt hướng về ống kính
    const g = new THREE.Group();
    g.name = 'cay_phi';
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
    g.position.set(...d.tam).multiplyScalar(cao);
    g.scale.setScalar(d.ti);
    g.add(cay.clone());
    dan.add(g);
  }
  return dan;
}

// Cặp đao bắt chéo, thanh kia quay lưng lại nên soi gương nhau; dùng chung lưới và vật liệu
function batCheo(cay, cao, { goc, cao: k }) {
  const cap = new THREE.Group();
  for (const ben of [1, -1]) {
    const tay = new THREE.Group();
    const c = cay.clone();
    c.position.y = (0.5 - k) * cao;
    const mat = new THREE.Group();
    mat.rotation.y = ben < 0 ? Math.PI : 0;
    mat.add(c);
    tay.add(mat);
    tay.rotation.z = -ben * goc;
    tay.position.z = ben * 0.035;
    cap.add(tay);
  }
  return cap;
}

export async function loadCarouselWeapons() {
  const loader = new GLTFLoader();
  await loadProfWeapons();
  await Promise.all([
    taiDai(),
    ...CAROUSEL_WEAPONS.map(async (w) => {
      if (protoCache.has(w.id)) return;
      const ttb = THIEN_THAN_BINH[w.id];
      if (ttb) {
        const gltf = await loader.loadAsync(ttb.url);
        if (ttb.so.xoay) gltf.scene.rotation.set(...ttb.so.xoay);
        const mon = normalizeGlbForDisplay(gltf.scene, ttb.so.cao, ttb.dayCung, ttb.giuHuong, !!HAO_QUANG[w.id]);
        mon.userData.quyDoi.xoay = ttb.so.xoay || [0, 0, 0];
        protoCache.set(w.id, ttb.so.phi ? xepPhi(mon, ttb.so.cao, ttb.so.phi) : ttb.so.cheo ? batCheo(mon, ttb.so.cao, ttb.so.cheo) : mon);
        return;
      }
      if (!w.url) {
        if (w.procedural === 'ps_ql') {
          const g = buildFeatherFanModel().group;
          g.scale.setScalar(1.52);
          g.position.y = -0.34;
          protoCache.set(w.id, g);
        } else if (w.procedural === 'xt_no') {
          const g = buildCrossbowModel().group;
          g.scale.setScalar(1.38);
          g.rotation.x = -Math.PI * 0.34;
          g.position.set(0, -0.06, -0.14);
          protoCache.set(w.id, g);
        } else if (w.procedural === 'xt_pc') {
          const g = buildSilverNeedlesModel().group;
          g.scale.setScalar(1.45);
          g.position.y = -0.04;
          protoCache.set(w.id, g);
        } else {
          protoCache.set(w.id, buildProceduralShortSword());
        }
        return;
      }
      const gltf = await loader.loadAsync(w.url);
      protoCache.set(w.id, normalizeGlbForDisplay(gltf.scene, w.targetSpan, w.id === 'xt_cu' || w.id === 'tt_cg'));
    }),
  ]);
}

// Chuyển đổi texture màu nhân vật sang sắc xám thạch tượng (slate-stone greyscale) có chiều sâu chạm khắc
function getGreyStoneTexture(srcTex) {
  if (!srcTex || !srcTex.image) return null;
  if (greyTexCache.has(srcTex)) return greyTexCache.get(srcTex);
  const img = srcTex.image;
  const w = Math.min(512, img.width || 256);
  const h = Math.min(512, img.height || 256);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  try {
    ctx.drawImage(img, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      // Luminance pha ánh đá xanh xám trầm mặc, tăng nhẹ tương phản nếp áo & gương mặt
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const stone = Math.max(24, Math.min(232, (lum - 115) * 0.82 + 126));
      d[i] = stone * 0.92;
      d[i + 1] = stone * 0.95;
      d[i + 2] = Math.min(255, stone * 1.03);
    }
    ctx.putImageData(id, 0, 0);
  } catch {
    ctx.fillStyle = '#787e8a';
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = srcTex.flipY;
  tex.wrapS = srcTex.wrapS;
  tex.wrapT = srcTex.wrapT;
  greyTexCache.set(srcTex, tex);
  return tex;
}

function captureOriginalMaterials(root) {
  const list = [];
  const seen = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (seen.has(m)) continue;
      seen.add(m);
      list.push({
        mat: m,
        map: m.map || null,
        emissiveMap: m.emissiveMap || null,
        greyMap: getGreyStoneTexture(m.map),
        color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
        emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0, 0, 0),
        roughness: m.roughness ?? 0.6,
        metalness: m.metalness ?? 0.2,
      });
    }
  });
  return list;
}

function applyStatueStoneState(savedMats, isAwakened, elemHex = 0xffd166) {
  for (const s of savedMats) {
    const m = s.mat;
    if (isAwakened) {
      if (m.map !== s.map) {
        m.map = s.map;
        m.emissiveMap = s.emissiveMap;
        m.needsUpdate = true;
      }
      m.color?.copy(s.color);
      m.emissive?.copy(s.emissive);
      if (m.emissive) {
        const ec = new THREE.Color(elemHex).multiplyScalar(0.08);
        m.emissive.add(ec);
      }
      if ('roughness' in m) m.roughness = s.roughness;
      if ('metalness' in m) m.metalness = s.metalness;
    } else {
      const gMap = s.greyMap || s.map;
      if (m.map !== gMap) {
        m.map = gMap;
        m.emissiveMap = gMap;
        m.needsUpdate = true;
      }
      m.color?.setRGB(0.92, 0.95, 1.02);
      m.emissive?.setRGB(0.16, 0.17, 0.21);
      if ('roughness' in m) m.roughness = 0.86;
      if ('metalness' in m) m.metalness = 0.08;
    }
  }
}

// Bộ Texture Sàn Đá Xanh Thanh Hóa + Phù Điêu Trống Đồng Đông Sơn + Rãnh Long Mạch Phát Sáng (1024x1024)
function makeSanctuaryFloorTextures() {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  // 1. Albedo & Bump cho sàn đá xanh phiến lớn + phù điêu đồng trung tâm
  const albC = document.createElement('canvas');
  albC.width = albC.height = size;
  const actx = albC.getContext('2d');

  const bmpC = document.createElement('canvas');
  bmpC.width = bmpC.height = size;
  const bctx = bmpC.getContext('2d');

  // Nền đá xanh Thanh Hóa cổ kính
  const bg = actx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  bg.addColorStop(0, '#363b42');
  bg.addColorStop(0.45, '#272c33');
  bg.addColorStop(0.82, '#1b1f25');
  bg.addColorStop(1, '#12151a');
  actx.fillStyle = bg;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Mạch gạch đá xanh phiến lớn (running-bond stone slabs) + vân đá tự nhiên
  const tileH = 86;
  const tileW = 148;
  for (let row = 0; row < Math.ceil(size / tileH) + 1; row++) {
    const y = row * tileH;
    const shift = (row % 2) * (tileW * 0.5);
    for (let col = -1; col < Math.ceil(size / tileW) + 1; col++) {
      const x = col * tileW + shift;
      const hash = Math.abs(Math.sin(row * 19.3 + col * 37.7));
      const shade = Math.round(34 + hash * 16);
      actx.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 11}, 0.44)`;
      actx.fillRect(x + 3, y + 3, tileW - 6, tileH - 6);

      // Cạnh vát nổi trên bumpMap
      bctx.strokeStyle = '#383838';
      bctx.lineWidth = 5;
      bctx.strokeRect(x + 1, y + 1, tileW - 2, tileH - 2);
      bctx.strokeStyle = '#a4a4a4';
      bctx.lineWidth = 2;
      bctx.strokeRect(x + 4, y + 4, tileW - 8, tileH - 8);
    }
  }

  // Các vết lốm đốm rêu cổ & vân cẩm thạch nhẹ
  for (let i = 0; i < 240; i++) {
    const rx = (Math.sin(i * 73.1) * 0.5 + 0.5) * size;
    const ry = (Math.cos(i * 41.9) * 0.5 + 0.5) * size;
    const rr = 14 + (i % 34);
    const distC = Math.hypot(rx - cx, ry - cy);
    const isMoss = distC > 270 && i % 3 === 0;
    actx.fillStyle = isMoss ? 'rgba(38, 56, 42, 0.18)' : 'rgba(72, 80, 92, 0.13)';
    actx.beginPath();
    actx.arc(rx, ry, rr, 0, Math.PI * 2);
    actx.fill();
  }

  // Phù điêu Trống Đồng Đông Sơn đúc nổi ở tâm sàn (bán kính 245px)
  const drumGrad = actx.createRadialGradient(cx, cy, 12, cx, cy, 248);
  drumGrad.addColorStop(0, '#5a4424');
  drumGrad.addColorStop(0.55, '#3b2e1b');
  drumGrad.addColorStop(0.92, '#28221a');
  drumGrad.addColorStop(1, 'rgba(30,26,22,0)');
  actx.fillStyle = drumGrad;
  actx.beginPath();
  actx.arc(cx, cy, 248, 0, Math.PI * 2);
  actx.fill();

  for (const [r, w] of [[242, 7], [218, 3], [182, 5], [136, 3], [88, 5]]) {
    actx.strokeStyle = 'rgba(208, 162, 78, 0.62)';
    actx.lineWidth = w;
    actx.beginPath();
    actx.arc(cx, cy, r, 0, Math.PI * 2);
    actx.stroke();

    bctx.strokeStyle = '#d8d8d8';
    bctx.lineWidth = w + 1;
    bctx.beginPath();
    bctx.arc(cx, cy, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  // Vành răng cưa Đông Sơn & 6 Chim Lạc bay ngược chiều kim đồng hồ
  actx.fillStyle = 'rgba(224, 176, 86, 0.56)';
  bctx.fillStyle = '#e0e0e0';
  for (let i = 0; i < 48; i++) {
    const a0 = (i / 48) * Math.PI * 2;
    const a1 = ((i + 0.5) / 48) * Math.PI * 2;
    const a2 = ((i + 1) / 48) * Math.PI * 2;
    for (const ctx of [actx, bctx]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * 186, cy + Math.sin(a0) * 186);
      ctx.lineTo(cx + Math.cos(a1) * 212, cy + Math.sin(a1) * 212);
      ctx.lineTo(cx + Math.cos(a2) * 186, cy + Math.sin(a2) * 186);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6 Chim Lạc sải cánh trên vành r = 160
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    for (const ctx of [actx, bctx]) {
      ctx.save();
      ctx.translate(cx + Math.cos(ba) * 158, cy + Math.sin(ba) * 158);
      ctx.rotate(ba + Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(28, 0); // mỏ dài
      ctx.lineTo(6, -5);
      ctx.lineTo(-4, -26); // cánh trên
      ctx.lineTo(-10, -6);
      ctx.lineTo(-28, -9); // đuôi xòe
      ctx.lineTo(-22, 0);
      ctx.lineTo(-28, 9);
      ctx.lineTo(-10, 6);
      ctx.lineTo(-4, 26); // cánh dưới
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Ngôi sao Mặt Trời 14 cánh ở chính tâm
  for (const [ctx, fill] of [[actx, 'rgba(238, 188, 88, 0.72)'], [bctx, '#f0f0f0']]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      const rad = i % 2 === 0 ? 78 : 30;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 2. Bản đồ Rãnh Long Mạch phát sáng theo màu Ngũ Hành (veinTex)
  const veinC = document.createElement('canvas');
  veinC.width = veinC.height = size;
  const vctx = veinC.getContext('2d');
  vctx.fillStyle = '#000000';
  vctx.fillRect(0, 0, size, size);

  vctx.shadowColor = '#ffffff';
  vctx.shadowBlur = 12;
  vctx.strokeStyle = '#ffffff';
  for (const [r, lw] of [[242, 4.5], [136, 3.5], [86, 4]]) {
    vctx.lineWidth = lw;
    vctx.beginPath();
    vctx.arc(cx, cy, r, 0, Math.PI * 2);
    vctx.stroke();
  }
  // 8 Rãnh Long Mạch uốn khúc chảy từ 8 trụ đá hội tụ vào Trống Đồng
  for (let k = 0; k < 8; k++) {
    const baseA = (k / 8) * Math.PI * 2;
    vctx.lineWidth = 4;
    vctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const rr = 242 + t * 255;
      const wave = Math.sin(t * Math.PI * 3 + k) * 0.035;
      const px = cx + Math.cos(baseA + wave) * rr;
      const py = cy + Math.sin(baseA + wave) * rr;
      if (s === 0) vctx.moveTo(px, py);
      else vctx.lineTo(px, py);
    }
    vctx.stroke();
  }

  const albedoTex = new THREE.CanvasTexture(albC);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  const bumpTex = new THREE.CanvasTexture(bmpC);
  const veinTex = new THREE.CanvasTexture(veinC);
  return { albedoTex, bumpTex, veinTex };
}

// Texture tường đá ong Xứ Đoài kết hợp chân đá xanh chạm khắc cổ ngữ cho vách điện thờ
function makeRadialGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,235,190,0.68)');
  g.addColorStop(0.65, 'rgba(255,195,110,0.2)');
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMistTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 46 + (i % 5) * 14;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    const rad = 34 + (i % 4) * 12;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(225, 236, 255, 0.22)');
    g.addColorStop(0.6, 'rgba(185, 205, 235, 0.08)');
    g.addColorStop(1, 'rgba(160, 180, 210, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _dummy = new THREE.Object3D();
const _col = new THREE.Color();
const _v1 = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

export class WeaponCarousel3D {
  constructor({ rootEl, renderer, scene, game, rig, footRing, sound, onBeforeOpen, onLaunched }) {
    this.el = rootEl;
    this.renderer = renderer;
    this.scene = scene;
    this.game = game;
    this.rig = rig;
    this.footRing = footRing;
    this.sound = sound;
    this.onBeforeOpen = onBeforeOpen;
    this.onLaunched = onLaunched;

    this.phase = 'closed'; // 'closed' | 'select' | 'manifest'
    this.step = 'name'; // 'name' | 'gender' | 'element' | 'weapon'
    this.time = 0;
    this.manifestT = 0;
    this.manifestDur = 1.82;
    this.burstDone = false;
    this.secondBeatTriggered = false;

    this.heroName = (game.player.name || '').trim();
    this.namePoolIdx = 0;
    this.gender = game.player.gender || 'nam';
    this.genderAwakened = null; // null = cả hai đều là tượng xám; 'nam' | 'nu' = người đó đã thức tỉnh
    this.statueShowcaseT = 0;
    this.statueSecondSlash = false;
    this.chiVuKhi = false; // mở từ menu trong trận chỉ để đổi vũ khí: bấm là xuất chiến luôn, không hỏi lại Nam / Nữ

    this.element = game.player.element || 'kim';

    this.selectedIdx = 0;
    this.ringAngle = 0;
    this.targetRingAngle = 0;
    this.selectPulseT = 0;

    this.anchorPos = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.wantCamPos = new THREE.Vector3();
    this.wantCamLook = new THREE.Vector3();

    this.stageGroup = null;
    this.ringGroup = null;
    this.statuesGroup = null;
    this.statues = {};
    this.dai = null;
    this.weaponNodes = [];
    this.torchLights = [];
    this.skyLight = null;
    this.skyBeamMat = null;
    this.floorMat = null;
    this.mistLayers = [];
    this.selectionWaveMesh = null;
    this.selectionWaveMat = null;
    this.selectionBeamMesh = null;
    this.selectionBeamMat = null;
    this.fadeMats = [];
    this.motesMesh = null;
    this.motesData = [];
    this.altarGlowMat = null;
    this.centerSpotlightMat = null;

    this.floorTextures = makeSanctuaryFloorTextures();
    this.floorFadeTex = makeFloorEdgeFade();
    this.glowTex = makeRadialGlowTexture();
    this.mistTex = makeMistTexture();

    this._buildDom();
    this._bindInput();
  }

  get isOpen() {
    return this.phase !== 'closed';
  }

  get controlsCamera() {
    return this.isOpen;
  }

  _buildDom() {
    const quickNames = ['Trần Minh Khôi', 'Lê Vân Lam', 'Nguyễn Thiên Vũ', 'Vũ Ngọc Linh', 'Đặng Trường Phong', 'Phạm Huyền Trân'];
    this.el.innerHTML = `
      <div class="wc-drag-zone" ></div>
      <div class="wc-burst-flash"></div>

      <header class="wc-header">
        <div class="wc-brand">LẠC HỒNG DIỄN CA · MẬT THẤT TỔ SƯ</div>
        <div class="wc-hint" id="wc-step-hint"></div>
      </header>

      <nav class="wc-stepper" aria-label="Tiến trình khởi tạo nhân vật">
        ${STEPS.map((k, i) => `<button type="button" class="wc-step-pill" data-goto-step="${k}"><i>${i + 1}</i><span>${STEP_LABEL[k]}</span></button>`).join('')}
      </nav>

      <!-- ĐẶT TÊN NHÂN VẬT (CUỐN THƯ SƠN MÀI - KHẢM ĐỒNG) -->
      <section class="wc-step-view wc-name-scroll" data-step-panel="name">
        <div class="wc-scroll-ornament">✦ DANH XƯNG HIỆP KHÁCH ✦</div>
        <h1 class="wc-scroll-title">KHẮC ĐẠO HIỆU XUẤT SƠN</h1>
        <p class="wc-scroll-sub">Đêm tông môn rực cháy, Sư phụ trao lại Ngọc Bội Chưởng Môn. Hãy lưu danh hiệu của bạn vào Sổ Long Mạch trước khi về Làng Thát Đoài.</p>
        <div class="wc-name-row" data-native-touch>
          <input id="wc-name-input" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Nhập tên nhân vật (2–16 ký tự)…" data-native-touch />
          <button type="button" id="btn-name-dice" class="wc-dice-btn" title="Gợi ý tên cổ phong Việt">🎲 Gợi ý</button>
        </div>
        <div class="wc-quick-names">
          ${quickNames.map((n) => `<button type="button" class="wc-chip-name" data-chip-name="${n}">${n}</button>`).join('')}
        </div>
        <div class="wc-name-err" id="wc-name-err">Độ dài hợp lệ: 2 – 16 ký tự chữ Việt</div>
        <button type="button" id="btn-step-name-next" class="wc-primary-btn">KHẮC ĐẠO HIỆU · TIẾP TỤC ❯</button>
      </section>

      <!-- CHỌN NAM / NỮ (hai tượng xám thức tỉnh) -->
      <section class="wc-step-view wc-gender-stage" data-step-panel="gender" hidden>
        <div class="wc-statue-plaques">
          <button type="button" class="wc-plaque" data-pick-gender="nam">
            <span class="wc-plaque-tag">TIỂU TƯỚNG ĐẠI VIỆT</span>
            <b>NAM HIỆP</b>
            <small>Thế kiếm trầm hùng<br />Thân thủ cương mãnh</small>
          </button>
          <button type="button" class="wc-plaque" data-pick-gender="nu">
            <span class="wc-plaque-tag">KIẾM NỮ ÁO CHÀM</span>
            <b>NỮ HIỆP</b>
            <small>Kiếm vũ linh hoạt<br />Thân pháp thanh thoát (+2% Bạo)</small>
          </button>
        </div>
        <div class="wc-bottom-actions">
          <button type="button" class="wc-ghost-btn" data-back-step="weapon">‹ Thần Binh</button>
          <button type="button" id="btn-step-gender-next" class="wc-primary-btn" disabled>XUẤT CHIẾN</button>
        </div>
      </section>

      <!-- CHỌN BẢN MỆNH NGŨ HÀNH (VÒNG TƯƠNG SINH TƯƠNG KHẮC, HUY chốt 2026-12-19) -->
      <section class="wc-step-view wc-element-stage" data-step-panel="element" hidden>
        <div class="wc-nh-vong">
          <div class="sao-hinh"></div>
          ${elementsData.order
            .map((k) => {
              const [x, y] = HANH_SPOT[k];
              return `<div class="hanh" role="button" aria-label="Hành ${elementsData.palettes[k].name}" data-pick-el="${k}" style="--x:${x};--y:${y};--c:${ELEMENT_THEME[k].css}"><b>${elementsData.palettes[k].name}</b></div>`;
            })
            .join('')}
        </div>
        <div class="wc-nh-mui-ten"><p class="sinh">Mũi tên vàng: tương sinh</p><p class="khac">Mũi tên đỏ: tương khắc</p></div>
        <div class="wc-nh-chu">
          <h3 id="wc-elem-title"></h3>
          <p id="wc-elem-desc"></p>
          <p class="wc-nh-noi-tai" id="wc-elem-passive"></p>
        </div>
        <div class="wc-bottom-actions">
          ${ASK_NAME ? '<button type="button" class="wc-ghost-btn" data-back-step="name">‹ Đổi tên</button>' : ''}
          <button type="button" id="btn-step-element-next" class="wc-primary-btn">CHỌN ❯</button>
        </div>
      </section>

      <!-- ĐẠI ĐIỆN ĐÀI THẦN BINH 3D -->
      <div class="wc-weapon-stage" data-step-panel="weapon" hidden>
        <aside class="wc-left-rail" data-native-touch>
          ${CAROUSEL_WEAPONS.map(
            (w, idx) => `
            <button type="button" class="wc-emblem${w.sapRaMat ? ' sap' : ''}" data-idx="${idx}" style="${oBieuTuong(w, idx)}" aria-label="${w.shortName}" title="${w.title} (${w.jobLabel})">
              <span class="wc-chevron">❯</span>
              <span class="wc-emblem-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${w.iconSvg}</svg></span>
              <span class="wc-emblem-txt">
                <b>${w.shortName}</b>
                <small>${w.sapRaMat ? 'Sắp ra mắt' : w.jobLabel}</small>
              </span>
            </button>`,
          ).join('')}
        </aside>

        <button type="button" class="wc-spin-arrow wc-prev" aria-label="Vũ khí trước">‹</button>
        <button type="button" class="wc-spin-arrow wc-next" aria-label="Vũ khí tiếp">›</button>

        <section class="wc-stat-card">
          <h2 class="wc-card-title"></h2>
          <p class="wc-card-desc"></p>
          <div class="wc-stat-rows"></div>
          <div class="wc-card-btn-row">
            <button type="button" class="wc-ghost-btn wc-back-inline" data-back-step="element" aria-label="Về bước Ngũ Hành">‹</button>
            <button type="button" id="btn-carousel-launch" class="wc-launch-btn">XUẤT CHIẾN</button>
          </div>
        </section>
      </div>
    `;

    this.stepHintEl = this.el.querySelector('#wc-step-hint');
    this.stepPills = [...this.el.querySelectorAll('.wc-step-pill')];
    this.stepPanels = [...this.el.querySelectorAll('[data-step-panel]')];
    this.nameInput = this.el.querySelector('#wc-name-input');
    this.nameErrEl = this.el.querySelector('#wc-name-err');
    this.genderNextBtn = this.el.querySelector('#btn-step-gender-next');
    this.plaqueBtns = [...this.el.querySelectorAll('.wc-plaque')];
    this.elemOrbBtns = [...this.el.querySelectorAll('[data-pick-el]')];
    this.elemNextBtn = this.el.querySelector('#btn-step-element-next');
    this.elemTitleEl = this.el.querySelector('#wc-elem-title');
    this.elemDescEl = this.el.querySelector('#wc-elem-desc');
    this.elemPassiveEl = this.el.querySelector('#wc-elem-passive');

    this.emblemBtns = [...this.el.querySelectorAll('.wc-emblem')];
    this.cardTitle = this.el.querySelector('.wc-card-title');
    this.cardDesc = this.el.querySelector('.wc-card-desc');
    this.statRowsEl = this.el.querySelector('.wc-stat-rows');
    this.launchBtn = this.el.querySelector('#btn-carousel-launch');
    this.burstFlashEl = this.el.querySelector('.wc-burst-flash');
    this.dragZone = this.el.querySelector('.wc-drag-zone');
  }

  _bindInput() {
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.nameInput) return;
      e.stopPropagation();
    });

    const bindInstantTap = (btn, handler) => {
      if (!btn) return;
      let lastTap = 0;
      btn.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        lastTap = performance.now();
        e.preventDefault();
        e.stopPropagation();
        handler();
      });
      btn.addEventListener('click', (e) => {
        if (performance.now() - lastTap < 450) return;
        e.preventDefault();
        e.stopPropagation();
        handler();
      });
    };

    const bindScrollSafeTap = (btn, handler) => {
      let downId = null;
      let startX = 0;
      let startY = 0;
      let moved = false;
      let lastTap = 0;
      btn.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        downId = e.pointerId;
        startX = e.clientX;
        startY = e.clientY;
        moved = false;
        e.stopPropagation();
      });
      btn.addEventListener('pointermove', (e) => {
        if (e.pointerId !== downId) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) moved = true;
      });
      btn.addEventListener('pointerup', (e) => {
        if (e.pointerId !== downId) return;
        downId = null;
        if (moved) return;
        lastTap = performance.now();
        e.preventDefault();
        e.stopPropagation();
        handler();
      });
      btn.addEventListener('pointercancel', () => {
        downId = null;
      });
      btn.addEventListener('click', (e) => {
        if (moved || performance.now() - lastTap < 450) return;
        e.preventDefault();
        e.stopPropagation();
        handler();
      });
    };

    // Điều hướng thanh tiến trình 4 bước & nút Quay lại
    for (const pill of this.stepPills) {
      bindInstantTap(pill, () => {
        if (this.phase !== 'select') return;
        let dest = pill.dataset.gotoStep;
        if (ASK_NAME && dest !== 'name' && !this._validateAndCommitName(false)) return;
        if (dest === 'gender' && CAROUSEL_WEAPONS[this.selectedIdx].sapRaMat) dest = 'weapon'; // món chưa ra mắt thì phải chọn món khác
        this.sound?.play('nut');
        this.setStep(dest);
      });
    }
    for (const backBtn of this.el.querySelectorAll('[data-back-step]')) {
      bindInstantTap(backBtn, () => {
        if (this.phase !== 'select') return;
        this.sound?.play('nut');
        this.setStep(backBtn.dataset.backStep);
      });
    }

    // Nhập tên & Xúc xắc gợi ý tên cổ phong
    bindInstantTap(this.el.querySelector('#btn-name-dice'), () => {
      if (this.phase !== 'select') return;
      const pool = [...SUGGESTED_NAMES.nam, ...SUGGESTED_NAMES.nu];
      const pick = pool[this.namePoolIdx % pool.length];
      this.namePoolIdx++;
      this.nameInput.value = pick;
      this.heroName = pick;
      this.nameErrEl.classList.remove('invalid');
      this.nameErrEl.textContent = `Đã chọn đạo hiệu gợi ý: ${pick}`;
      this.sound?.play('nut');
    });

    for (const chip of this.el.querySelectorAll('[data-chip-name]')) {
      bindInstantTap(chip, () => {
        if (this.phase !== 'select') return;
        const pick = chip.dataset.chipName;
        this.nameInput.value = pick;
        this.heroName = pick;
        this.nameErrEl.classList.remove('invalid');
        this.nameErrEl.textContent = `Đạo hiệu hợp lệ (${pick.length}/16 ký tự)`;
        this.sound?.play('nut');
      });
    }

    this.nameInput.addEventListener('input', () => {
      const val = this.nameInput.value.replace(/\s+/g, ' ');
      const trimmed = val.trim();
      if (trimmed.length >= 2 && trimmed.length <= 16) {
        this.nameErrEl.classList.remove('invalid');
        this.nameErrEl.textContent = `Đạo hiệu hợp lệ (${trimmed.length}/16 ký tự)`;
      } else {
        this.nameErrEl.textContent = 'Độ dài hợp lệ: 2 – 16 ký tự chữ Việt';
      }
    });

    this.nameInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        if (this._validateAndCommitName(true)) {
          this.nameInput.blur();
          this.sound?.play('len_tang', 'burst', this.anchorPos);
          this.setStep('element');
        }
      }
    });

    bindInstantTap(this.el.querySelector('#btn-step-name-next'), () => {
      if (this.phase !== 'select') return;
      if (this._validateAndCommitName(true)) {
        this.nameInput.blur();
        this.sound?.play('len_tang', 'burst', this.anchorPos);
        this.setStep('element');
      }
    });

    // Nam / Nữ: chạm thẻ bệ tượng Nam / Nữ hoặc click trực tiếp vào mô hình 3D trên sân khấu
    for (const plaque of this.plaqueBtns) {
      bindInstantTap(plaque, () => {
        if (this.phase !== 'select' || this.step !== 'gender') return;
        this.awakenGenderStatue(plaque.dataset.pickGender);
      });
    }

    bindInstantTap(this.genderNextBtn, () => {
      if (this.phase === 'select' && this.step === 'gender' && this.genderAwakened) this.launch();
    });

    // Chọn Bản Mệnh Ngũ Hành
    for (const orb of this.elemOrbBtns) {
      bindInstantTap(orb, () => {
        if (this.phase !== 'select' || this.step !== 'element') return;
        this.pickElementLive(orb.dataset.pickEl);
      });
    }

    bindInstantTap(this.el.querySelector('#btn-step-element-next'), () => {
      if (this.phase !== 'select' || this.step !== 'element') return;
      this.sound?.play('len_tang', 'burst', this.anchorPos);
      this.setStep('weapon');
    });

    // Xoay & Chọn Thần Binh 3D
    for (const btn of this.emblemBtns) {
      bindScrollSafeTap(btn, () => {
        if (this.phase !== 'select' || this.step !== 'weapon') return;
        this.selectIndex(Number(btn.dataset.idx));
      });
    }

    bindInstantTap(this.el.querySelector('.wc-prev'), () => {
      if (this.phase === 'select' && this.step === 'weapon') this.stepWeapon(-1);
    });
    bindInstantTap(this.el.querySelector('.wc-next'), () => {
      if (this.phase === 'select' && this.step === 'weapon') this.stepWeapon(1);
    });

    bindInstantTap(this.launchBtn, () => {
      if (this.phase === 'select' && this.step === 'weapon') this._chotVuKhi();
    });

    // Tương tác trên vùng sân khấu 3D:
    // - Bước gender: chạm thẳng vào tượng Nam hoặc Nữ để thức tỉnh
    // - Bước weapon: vuốt ngang để xoay vòng Thần Binh 3D!
    let dragging = false;
    let startX = 0;
    let startAngle = 0;

    this.dragZone.addEventListener('pointerdown', (e) => {
      if (this.phase !== 'select') return;
      if (this.step === 'gender') {
        const hitGender = this._pickStatueAtClient(e.clientX, e.clientY);
        if (hitGender) {
          e.preventDefault();
          this.awakenGenderStatue(hitGender);
        }
        return;
      }
      if (this.step !== 'weapon') return;
      dragging = true;
      startX = e.clientX;
      startAngle = this.targetRingAngle;
      this.dragZone.setPointerCapture?.(e.pointerId);
    });

    this.dragZone.addEventListener('pointermove', (e) => {
      if (!dragging || this.phase !== 'select' || this.step !== 'weapon') return;
      const dx = e.clientX - startX;
      const stepRad = (Math.PI * 2) / CAROUSEL_WEAPONS.length;
      this.targetRingAngle = startAngle + (dx / 150) * stepRad;
      const rawIdx = Math.round(-this.targetRingAngle / stepRad);
      const n = CAROUSEL_WEAPONS.length;
      const normIdx = ((rawIdx % n) + n) % n;
      if (normIdx !== this.selectedIdx) {
        this.selectedIdx = normIdx;
        this._triggerWeaponSelectVfx();
        this._refreshUi();
      }
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      const stepRad = (Math.PI * 2) / CAROUSEL_WEAPONS.length;
      const snappedSteps = Math.round(this.targetRingAngle / stepRad);
      this.targetRingAngle = snappedSteps * stepRad;
      const n = CAROUSEL_WEAPONS.length;
      this.selectedIdx = (((-snappedSteps) % n) + n) % n;
      this._refreshUi();
    };
    this.dragZone.addEventListener('pointerup', endDrag);
    this.dragZone.addEventListener('pointercancel', endDrag);

    this.el.addEventListener(
      'wheel',
      (e) => {
        if (this.phase !== 'select' || this.step !== 'weapon') return;
        if (e.target.closest('.wc-left-rail')) return;
        e.preventDefault();
        this.stepWeapon(e.deltaY > 0 ? 1 : -1);
      },
      { passive: false },
    );

    window.addEventListener('keydown', (e) => {
      if (this.phase !== 'select') return;
      if (e.target === this.nameInput) return;
      if (this.step === 'weapon') {
        if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') {
          e.preventDefault();
          this.stepWeapon(-1);
        } else if (e.code === 'ArrowRight' || e.code === 'ArrowDown') {
          e.preventDefault();
          this.stepWeapon(1);
        } else if (e.code === 'Enter') {
          e.preventDefault();
          this._chotVuKhi();
        }
      } else if (this.step === 'gender' && e.code === 'Enter' && this.genderAwakened) {
        e.preventDefault();
        this.launch();
      }
    });
  }

  _validateAndCommitName(showError = true) {
    const raw = (this.nameInput.value || '').replace(/\s+/g, ' ').trim();
    if (raw.length < 2 || raw.length > 16) {
      if (showError) {
        this.nameErrEl.classList.add('invalid');
        this.nameErrEl.textContent = 'Vui lòng nhập Đạo Hiệu từ 2 đến 16 ký tự!';
        this.sound?.play('nut');
        this.nameInput.focus();
      }
      return false;
    }
    this.heroName = raw;
    this.nameInput.value = raw;
    this.nameErrEl.classList.remove('invalid');
    this.game.setPlayerName?.(raw);
    return true;
  }

  _chotVuKhi() {
    if (this.chiVuKhi) return this.launch();
    if (CAROUSEL_WEAPONS[this.selectedIdx].sapRaMat) return;
    this.sound?.play('len_tang', 'burst', this.anchorPos);
    this.setStep('gender');
  }

  _pickStatueAtClient(clientX, clientY) {
    if (!this.statues.nu || !this.rig?.camera) return null;
    const rect = this.el.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.rig.camera);
    const hitsNam = _raycaster.intersectObject(this.statues.nam.hitBox, false);
    const hitsNu = _raycaster.intersectObject(this.statues.nu.hitBox, false);
    if (hitsNam.length && hitsNu.length) {
      return hitsNam[0].distance <= hitsNu[0].distance ? 'nam' : 'nu';
    }
    if (hitsNam.length) return 'nam';
    if (hitsNu.length) return 'nu';
    return null;
  }

  awakenGenderStatue(g) {
    const picked = g === 'nu' ? 'nu' : 'nam';
    this.gender = picked;
    this.genderAwakened = picked;
    this.statueShowcaseT = 0.001;
    this.statueSecondSlash = false;

    if (this.statues.nu) {
      this._capNhatTuong();
      for (const k of ['nam', 'nu']) {
        const st = this.statues[k];
        st.hero.stop();
        if (k === picked) {
          // Nhân vật được chọn lập tức vung kiếm biểu diễn dứt khoát hướng về ống kính (không lóa mặt)!
          st.hero.play('cheo_trai', 0.05, 0.42, 'ngang', 0.18);
          const worldOrigin = new THREE.Vector3(
            this.anchorPos.x + st.holder.position.x,
            this.anchorPos.y + 0.14,
            this.anchorPos.z + st.holder.position.z + 0.34,
          );
          this.game.vfx.play('tt_dk_attack', {
            element: this.element,
            origin: worldOrigin,
            direction: new THREE.Vector3(0, 0, 1),
            angle: 130,
            range: 1.78,
            swing: -1,
            unscaled: true,
          });
          this._triggerFloorShockwave(st.holder.position.x, st.holder.position.z + 0.14);
          this._emitCinemaSparks(new THREE.Vector3(worldOrigin.x, worldOrigin.y + 0.72, worldOrigin.z), 16);
        }
      }
    }

    this.sound?.play('chem', 'burst', this.anchorPos);
    this._refreshUi();
  }

  pickElementLive(elKey, withSound = true) {
    if (!ELEMENT_THEME[elKey]) return;
    this.element = elKey;
    // Đồng bộ ngay hành vào player để màu vòng chân, viền sáng đổi theo
    this.game.setElement?.(elKey);
    this._syncElementColors();
    if (withSound) this.sound?.play('nut');
    this._refreshUi();
  }

  setStep(nextStep, instantCam = false) {
    this.step = nextStep;
    this.el.dataset.step = nextStep;

    for (const p of this.stepPanels) {
      p.hidden = p.dataset.stepPanel !== nextStep;
    }

    const hints = {
      name: 'Khắc danh hiệu hiệp khách vào cuốn thư Sổ Long Mạch',
      weapon: 'Vuốt ngang hoặc chọn huy hiệu để triệu hồi Thần Binh 3D',
      gender: 'Chạm vào tượng Nam Hiệp hoặc Nữ Hiệp để thức tỉnh rồi Xuất Chiến',
    };
    if (this.stepHintEl) this.stepHintEl.textContent = hints[nextStep] ? `Bước ${STEPS.indexOf(nextStep) + 1}/${STEPS.length} · ${hints[nextStep]}` : '';

    // Ẩn/hiện các cụm 3D theo từng bước trong cùng một Đại Điện Thờ Tổ Sư
    if (this.ringGroup) this.ringGroup.visible = nextStep === 'weapon';
    if (this.backHalo) this.backHalo.visible = nextStep === 'weapon'; // bước khác thì che mất trống đồng trong nền

    if (nextStep !== 'weapon') this.chiVuKhi = false;
    this.waitLaunch = false; // đổi bước trong lúc chờ map: thôi không tự xuất chiến nữa

    if (nextStep !== 'name' && this.footRing?.mesh) this.footRing.mesh.visible = false;
    if (nextStep === 'gender') {
      for (const k of ['nam', 'nu']) this._dungTuong(k);
      this._capNhatTuong();
    } else if (nextStep === 'element') {
      this.pickElementLive(this.element, false);
    } else if (nextStep === 'weapon') {
      this._triggerWeaponSelectVfx();
    }
    if (this.statuesGroup) this.statuesGroup.visible = nextStep === 'gender';

    if (nextStep === 'name') {
      setTimeout(() => {
        if (this.isOpen && this.step === 'name' && window.innerWidth >= 760) {
          this.nameInput?.focus();
        }
      }, 60);
    }

    this._computeDesiredCamera(0);
    if (instantCam) {
      this.camPos.copy(this.wantCamPos);
      this.camLook.copy(this.wantCamLook);
    }
    this._refreshUi();
  }

  stepWeapon(dir) {
    const n = CAROUSEL_WEAPONS.length;
    this.selectIndex(((this.selectedIdx + dir) % n + n) % n);
  }

  selectIndex(idx, instant = false) {
    const n = CAROUSEL_WEAPONS.length;
    const stepRad = (Math.PI * 2) / n;
    const desired = -idx * stepRad;
    let diff = ((desired - this.targetRingAngle + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.targetRingAngle += diff;
    if (instant) this.ringAngle = this.targetRingAngle;
    const changed = this.selectedIdx !== idx;
    if (changed && !instant) this.dai?.doiVuKhi(Math.sign(diff) || 1);
    this.selectedIdx = idx;
    if (changed && !instant) {
      this._triggerWeaponSelectVfx();
    }
    this._refreshUi();
  }

  _triggerFloorShockwave(localX = 0, localZ = DAI.z) {
    this.selectPulseT = 0.001;
    if (this.selectionWaveMesh) {
      this.selectionWaveMesh.position.set(localX, 0.042, localZ);
      this.selectionWaveMesh.visible = true;
    }
    if (this.selectionBeamMesh) {
      this.selectionBeamMesh.position.set(localX, DAI.cao + 1.6, localZ);
      this.selectionBeamMesh.visible = this.step === 'weapon';
    }
  }

  // Hiệu ứng chọn Thần Binh mãn nhãn: Sóng xung kích mặt sàn đá + Cột linh quang nguyên tố + 26 hạt tinh linh xoắn ốc quanh vũ khí!
  _triggerWeaponSelectVfx() {
    this.sound?.play('chem', 'charge', this.anchorPos);
    this._triggerFloorShockwave();
    const ew = this.game.elementalWake;
    if (!ew) return;
    const wx = this.anchorPos.x;
    const wz = this.anchorPos.z + DAI.z;
    ew.flashFloorPool(wx, wz, this.element, 2.8, 0.45, 0.58);
    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 4;
      const rad = 0.24 + (i % 5) * 0.08;
      const tangSpd = 1.85 + Math.random() * 1.4;
      ew.emitParticle({
        x: wx + Math.cos(ang) * rad,
        y: this.anchorPos.y + DAI.cao + 0.05 + (i / 26) * 1.3,
        z: wz + Math.sin(ang) * rad,
        vx: -Math.sin(ang) * tangSpd + (Math.random() - 0.5) * 0.5,
        vy: 1.15 + Math.random() * 1.85,
        vz: Math.cos(ang) * tangSpd + (Math.random() - 0.5) * 0.5,
        element: this.element,
        size: 0.075 + Math.random() * 0.055,
        stretch: 1.5,
        life: 0.65 + Math.random() * 0.45,
      });
    }
  }

  open({ startStep = STEPS[0], name, gender, element, weaponId, chiVuKhi = false } = {}) {
    this.chiVuKhi = chiVuKhi;
    this.onBeforeOpen?.();

    this.heroName = (name ?? this.game.player.name ?? '').trim();
    this.nameInput.value = this.heroName;
    this.gender = gender || this.game.player.gender || 'nam';
    this.element = element || this.game.player.element || 'kim';
    const curWeapon = weaponId || this.game.weapon || 'ds_kd';
    const foundIdx = CAROUSEL_WEAPONS.findIndex((w) => w.id === curWeapon);
    const startIdx = foundIdx >= 0 ? foundIdx : 0;

    // Tạo nhân vật mới: chưa chọn ai, hai tượng xám đứng cạnh nhau. Đã có nhân vật (vào thẳng bước vũ khí): giữ người cũ
    const validStep = STEPS.includes(startStep) ? startStep : STEPS[0];
    this.genderAwakened = validStep === 'weapon' ? this.gender : null;
    this.statueShowcaseT = 0;

    this.anchorPos.copy(this.game.player.pos);
    this._buildStage3D();

    this.game.player.obj.visible = false;
    if (this.footRing?.mesh) this.footRing.mesh.visible = false;
    document.body.classList.add('carousel-3d-open');

    this.phase = 'select';
    this.time = 0;
    this.manifestT = 0;
    this.burstDone = false;
    this.secondBeatTriggered = false;
    this.el.classList.remove('launching');
    this.burstFlashEl.classList.remove('on');
    this.el.hidden = false;

    this.targetRingAngle = 0;
    this.ringAngle = 0;
    this.selectIndex(startIdx, true);
    this._syncElementColors();
    this.setStep(validStep, true);
    this.update(0.016);
  }

  _buildStage3D() {
    this._disposeStage3D();

    const g = new THREE.Group();
    g.name = 'ancestral_sanctuary_3d';
    g.position.copy(this.anchorPos);
    this.stageGroup = g;
    this.anhCho = null; // xem _napAnhVuKhi
    this.demNap = 0;
    this.daDichDai = false;
    this.weaponNodes = [];
    this.torchLights = [];
    this.mistLayers = [];
    this.fadeMats = [];

    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;

    // 1. SÀN ĐÁ XANH THANH HÓA CỔ KÍNH + PHÙ ĐIÊU TRỐNG ĐỒNG ĐÔNG SƠN & RÃNH LONG MẠCH PHẢN CHIẾU ÁNH LỬA
    this.toi = 0; // xem _lamToi
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTextures.albedoTex,
      alphaMap: this.floorFadeTex,
      bumpMap: this.floorTextures.bumpTex,
      bumpScale: 0.045,
      emissiveMap: this.floorTextures.veinTex,
      emissive: new THREE.Color(th.hex),
      emissiveIntensity: 0.92,
      roughness: 0.62, // bóng hơn thì đèn viền của map hắt thành mảng trắng lúc xuất chiến
      metalness: 0.26,
      transparent: true,
      opacity: 1,
    });
    const mainFloor = new THREE.Mesh(new THREE.CircleGeometry(10.2, 48), this.floorMat);
    mainFloor.rotation.x = -Math.PI / 2;
    mainFloor.position.y = 0.018;
    mainFloor.receiveShadow = true;
    g.add(mainFloor);
    this.fadeMats.push({ mat: this.floorMat, baseOp: 1 });

    // Viền đồng cổ quanh phù điêu Trống Đồng trên sàn (r = 3.1m)
    const bronzeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xb68940,
      emissive: 0x38240a,
      roughness: 0.38,
      metalness: 0.62,
      transparent: true,
      opacity: 1,
    });
    this.fadeMats.push({ mat: bronzeTrimMat, baseOp: 1 });

    const daisRim = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.055, 8, 48), bronzeTrimMat);
    daisRim.rotation.x = Math.PI / 2;
    daisRim.position.y = 0.032;
    g.add(daisRim);

    // 2. NỀN VẼ (Gemini) chiếu lên vách cong bao quanh: sảnh hang động khi chọn nhân vật, Đài Thần Binh khi chọn vũ khí
    this.nenDai ??= new NenDai();
    g.add(this.nenDai.build(this.step === 'weapon'));
    this.fadeMats.push({ mat: this.nenDai.mat, baseOp: 1 });

    // Luồng sáng Giếng Trời chiếu xiên huyền ảo xuống tâm mặt Trống Đồng
    this.skyBeamMat = new THREE.MeshBasicMaterial({
      color: th.hex,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 3.25, 7.1, 24, 1, true), this.skyBeamMat);
    skyBeam.position.set(0, 3.55, 0.2);
    skyBeam.rotation.x = 0.08;
    g.add(skyBeam);
    this.fadeMats.push({ mat: this.skyBeamMat, baseOp: 0.045 });

    this.skyLight = new THREE.PointLight(th.hex, 2.2, 13, 1.4);
    this.skyLight.position.set(0, 5.4, 0.6);
    g.add(this.skyLight);

    // 3. ÁNH LỬA HẮT TỪ BỐN GÓC SẢNH (chậu lửa nằm trong nền vẽ, NenDai cho lửa bập bùng)
    for (let i = 0; i < 4; i++) {
      const ang = ((i * 2 + 0.5) / 8) * Math.PI * 2;
      const pt = new THREE.PointLight(0xff8a2b, 2.6, 11.5, 1.5);
      pt.position.set(Math.sin(ang) * 5.4, 2.68, Math.cos(ang) * 5.4);
      g.add(pt);
      this.torchLights.push({ light: pt, baseInt: 2.6, seed: i * 4.2 });
    }

    // 4. LÀN SƯƠNG LINH KHÍ MỎNG TRÔI LÀ LÀ TRÊN MẶT SÀN ĐÁ
    for (let m = 0; m < 2; m++) {
      const mistMat = new THREE.MeshBasicMaterial({
        map: this.mistTex,
        color: m === 0 ? 0xdbe8ff : th.hex,
        transparent: true,
        opacity: m === 0 ? 0.26 : 0.16,
        depthWrite: false,
        blending: m === 0 ? THREE.NormalBlending : THREE.AdditiveBlending,
      });
      const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 13.5), mistMat);
      mistPlane.rotation.x = -Math.PI / 2;
      mistPlane.position.y = 0.065 + m * 0.095;
      g.add(mistPlane);
      this.mistLayers.push({ mesh: mistPlane, mat: mistMat, speed: m === 0 ? 0.055 : -0.08 });
      this.fadeMats.push({ mat: mistMat, baseOp: m === 0 ? 0.26 : 0.16 });
    }

    // 5. QUẦNG HÀO QUANG & SÓNG XUNG KÍCH + CỘT LINH QUANG KHI CHỌN THẦN BINH / THỨC TỈNH
    this.altarGlowMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: th.hex,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spotFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), this.altarGlowMat);
    spotFloor.rotation.x = -Math.PI / 2;
    spotFloor.position.set(0, 0.036, DAI.z);
    g.add(spotFloor);
    this.fadeMats.push({ mat: this.altarGlowMat, baseOp: 0.46 });

    this.centerSpotlightMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: th.hex,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const backHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.6), this.centerSpotlightMat);
    backHalo.position.set(0, DAI.cao + 0.85, DAI.z - 0.3);
    this.backHalo = backHalo;
    g.add(backHalo);
    this.fadeMats.push({ mat: this.centerSpotlightMat, baseOp: 0.24 });

    // Vòng sóng xung kích lan rộng trên sàn đá & Cột linh quang đứng khi chọn vũ khí
    this.selectionWaveMat = new THREE.MeshBasicMaterial({
      color: th.hex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.selectionWaveMesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 36), this.selectionWaveMat);
    this.selectionWaveMesh.rotation.x = -Math.PI / 2;
    this.selectionWaveMesh.position.set(0, 0.042, DAI.z);
    this.selectionWaveMesh.visible = false;
    g.add(this.selectionWaveMesh);

    this.selectionBeamMat = new THREE.MeshBasicMaterial({
      color: th.hex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.selectionBeamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 3.2, 20, 1, true), this.selectionBeamMat);
    this.selectionBeamMesh.position.set(0, DAI.cao + 1.6, DAI.z);
    this.selectionBeamMesh.visible = false;
    g.add(this.selectionBeamMesh);

    // Song tượng Nam & Nữ: dựng sau, từng người một, trong lúc người chơi còn ở bước trước (_dungTuong)
    this.bronzeTrimMat = bronzeTrimMat;
    this.statuesGroup = new THREE.Group();
    this.statuesGroup.visible = false;
    g.add(this.statuesGroup);

    // 8. ĐÀI KIM QUY VÀ VÒNG XOAY CÁC VŨ KHÍ 3D (.GLB THẬT)
    this.dai = new DaiKimQuy(th.hex);
    g.add(this.dai.nhom);
    this.ringGroup = new THREE.Group();
    this.ringGroup.position.set(0, DAI.cao + CAO_TREN_DAI, DAI.z - VONG_R);
    g.add(this.ringGroup);

    const n = CAROUSEL_WEAPONS.length;
    for (let i = 0; i < n; i++) {
      const w = CAROUSEL_WEAPONS[i];
      const angle = (i * Math.PI * 2) / n;
      const slot = new THREE.Group();
      slot.position.set(Math.sin(angle) * VONG_R, 0, Math.cos(angle) * VONG_R);

      const tiltHolder = new THREE.Group();
      const ttbDat = THIEN_THAN_BINH[w.id];
      tiltHolder.rotation.z = (window.innerHeight <= 500 && ttbDat?.nghiengDt) || (ttbDat?.nghieng ?? w.tiltZ);

      const proto = protoCache.get(w.id) || buildProceduralShortSword();
      const meshClone = proto.clone(true);
      const clonedMats = [];
      meshClone.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          o.material.transparent = true;
          clonedMats.push(o.material);
        }
      });
      tiltHolder.add(meshClone);
      tiltHolder.rotation.y = ttbDat?.quay ?? w.yawBias ?? 0;
      const khung = doKhung(tiltHolder, meshClone);
      let hao = null;
      if (HAO_QUANG[w.id]) {
        this.phongGuong ??= phongPhanChieu(this.renderer);
        hao = new HaoQuang(w.id, tiltHolder, meshClone, THIEN_THAN_BINH[w.id].so.cao, this.phongGuong.texture);
      }

      slot.add(tiltHolder);
      this.ringGroup.add(slot);
      this.weaponNodes.push({
        cfg: w,
        index: i,
        baseAngle: angle,
        slot,
        tiltHolder,
        meshClone,
        khung,
        mats: clonedMats,
        hao,
      });
    }

    // 9. 80 HẠT TÀN LỬA ĐUỐC & TINH LINH NGUYÊN TỐ BAY LƠ LỬNG (1 InstancedMesh)
    const moteCount = 80;
    const moteGeo = new THREE.OctahedronGeometry(0.034, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fadeMats.push({ mat: moteMat, baseOp: 0.88 });
    this.motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    this.motesMesh.frustumCulled = false;
    this.motesData = [];
    for (let i = 0; i < moteCount; i++) {
      this.motesData.push({
        r: 0.9 + Math.random() * 4.8,
        a: Math.random() * Math.PI * 2,
        y: 0.12 + Math.random() * 4.4,
        vy: 0.28 + Math.random() * 0.55,
        va: (Math.random() - 0.5) * 0.42,
        s: 0.55 + Math.random() * 1.15,
        isElem: i % 2 === 0,
      });
    }
    g.add(this.motesMesh);

    this.scene.add(g);
    this._hideWorld();
  }

  // Một tượng ở bước Nam / Nữ, dùng chung model và ảnh với nhân vật trong trận nên không phải tải thêm gì
  _dungTuong(genderKey) {
    if (this.statues[genderKey] || !this.statuesGroup) return;
    const [posX, yaw] = genderKey === 'nam' ? [-0.88, 0.16] : [0.88, -0.16];
    const holder = new THREE.Group();
    holder.position.set(posX, 0, -0.06);

    // Bệ đá bát giác chạm đồng dưới chân tượng
    this.stoneTrimMat ??= new THREE.MeshStandardMaterial({ color: 0x353a44, emissive: 0x101318, roughness: 0.62, metalness: 0.18 });
    const pedStone = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.14, 8), this.stoneTrimMat);
    pedStone.position.y = 0.07;
    const pedBronze = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.025, 6, 24), this.bronzeTrimMat);
    pedBronze.rotation.x = Math.PI / 2;
    pedBronze.position.y = 0.14;
    const pedRingMat = new THREE.MeshBasicMaterial({
      color: 0x667080,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pedRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 28), pedRingMat);
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.y = 0.15;
    holder.add(pedStone, pedBronze, pedRing);

    const h = makeHero(genderKey, { chi: ['tt_dk'] });
    h.setWeapon('tt_dk', 'tt_dk');
    h.root.position.y = 0.14;
    h.root.rotation.y = yaw;
    // Hai dáng đứng khác nhau: Nam thế thủ trầm ổn, Nữ dáng kiếm nữ thanh thoát
    h.st.idle = genderKey === 'nam' ? 0.4 : 2.25;
    h.update(0.05, { speed: 0, run: 0, calm: genderKey === 'nu' });
    holder.add(h.root);

    // Khối bắt chạm vô hình bao quanh thân tượng
    const hitBox = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.05, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hitBox.position.y = 1.15;
    holder.add(hitBox);

    const savedMats = captureOriginalMaterials(h.root);
    this.statues[genderKey] = { hero: h, holder, pedestalRingMat: pedRingMat, hitBox, savedMats };
    this.statuesGroup.add(holder);
    // Dịch sẵn chất liệu ở cả hai trạng thái, đưa ảnh lên card đồ họa dần dần: lúc sang bước này và lúc chạm không khựng
    this.chuanBiChatLieu?.(holder);
    applyStatueStoneState(savedMats, false);
    this.chuanBiChatLieu?.(holder);
    for (const m of savedMats) for (const t of [m.map, m.greyMap]) if (t) this.anhCho?.push({ t });
  }

  _capNhatTuong() {
    for (const k of ['nam', 'nu']) {
      const st = this.statues[k];
      const on = this.genderAwakened === k;
      applyStatueStoneState(st.savedMats, on, ELEMENT_THEME[this.element].hex);
      st.pedestalRingMat.opacity = on ? 0.92 : 0.14;
      st.pedestalRingMat.color.setHex(on ? ELEMENT_THEME[this.element].hex : 0x667080);
    }
  }

  // Cất cảnh map đi trong lúc ở sảnh: đất map có gò cao thấp nên cỏ cây sẽ chọc qua sàn, lại đỡ tốn máy vẽ thứ bị che
  _hideWorld() {
    const g = this.game;
    const keep = [this.stageGroup, g.player.obj, g.afterimages?.group, g.critFlashes?.mesh, g.elementalWake?.group, this.footRing?.mesh];
    this.hiddenWorld = this.scene.children.filter((o) => o.visible && !o.isLight && (o.isGroup || o.isMesh) && !keep.includes(o));
    for (const o of this.hiddenWorld) o.visible = false;
  }

  _showWorld() {
    for (const o of this.hiddenWorld || []) o.visible = true;
    this.hiddenWorld = null;
  }

  // Đưa ảnh của đài, các thần binh, hai tượng lên card đồ họa dần dần, hai khung hình một ảnh, để đổi bước không bị khựng.
  // Món nào chưa đủ ảnh thì chưa hiện trên vòng; món đang chọn và các món cạnh nó được nạp trước.
  _napAnhVuKhi() {
    if (!this.ringGroup || this.demNap++ % 2) return;
    if (!this.anhCho) {
      const anhCua = (nh) => {
        const ds = new Set();
        nh.traverse((o) => {
          for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture && t.image) ds.add(t);
        });
        return [...ds];
      };
      const n = this.weaponNodes.length;
      const xa = (nd) => Math.min((nd.index - this.selectedIdx + n) % n, (this.selectedIdx - nd.index + n) % n);
      this.anhCho = anhCua(this.dai.nhom).map((t) => ({ t }));
      for (const nd of [...this.weaponNodes].sort((a, b) => xa(a) - xa(b))) {
        const ds = anhCua(nd.meshClone);
        nd.choAnh = ds.length;
        for (const t of ds) this.anhCho.push({ t, nd });
      }
    }
    const a = this.anhCho.shift();
    if (!a) return;
    this.renderer.initTexture(a.t);
    if (a.nd) a.nd.choAnh--;
  }

  _syncElementColors() {
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;
    if (this.floorMat) this.floorMat.emissive.setHex(th.hex);
    if (this.skyBeamMat) this.skyBeamMat.color.setHex(th.hex);
    if (this.skyLight) this.skyLight.color.setHex(th.hex);
    if (this.altarGlowMat) this.altarGlowMat.color.setHex(th.hex);
    if (this.centerSpotlightMat) this.centerSpotlightMat.color.setHex(th.hex);
    if (this.selectionWaveMat) this.selectionWaveMat.color.setHex(th.hex);
    if (this.selectionBeamMat) this.selectionBeamMat.color.setHex(th.hex);
    if (this.mistLayers[1]) this.mistLayers[1].mat.color.setHex(th.hex);
    this.dai?.doiMau(th.hex);
  }

  _refreshUi() {
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    const elInfo = elementsData.palettes[this.element];
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;

    this.el.style.setProperty('--wc-accent', th.css);
    this.el.style.setProperty('--wc-glow', th.glow);

    const curStepIdx = STEPS.indexOf(this.step);
    for (const pill of this.stepPills) {
      const idx = STEPS.indexOf(pill.dataset.gotoStep);
      pill.classList.toggle('active', idx === curStepIdx);
      pill.classList.toggle('done', idx < curStepIdx);
    }

    // Nam / Nữ
    for (const p of this.plaqueBtns) {
      const on = this.genderAwakened === p.dataset.pickGender;
      p.classList.toggle('active', on);
    }
    this.genderNextBtn.disabled = !this.genderAwakened;
    if (this.phase === 'select' && !this.waitLaunch) {
      this.genderNextBtn.textContent = this.genderAwakened
        ? `XUẤT CHIẾN · ${this.genderAwakened === 'nu' ? 'NỮ HIỆP' : 'NAM HIỆP'}`
        : 'CHẠM TƯỢNG NAM / NỮ ĐỂ THỨC TỈNH';
    }

    // Ngũ Hành
    for (const orb of this.elemOrbBtns) {
      orb.classList.toggle('active', orb.dataset.pickEl === this.element);
    }
    this.elemTitleEl.innerHTML = `Hành ${elInfo.name} <small>${th.relation}</small>`;
    this.elemDescEl.textContent = HANH_TEXT[this.element];
    this.elemPassiveEl.textContent = `Nội tại: ${th.passive}`;
    this.elemNextBtn.textContent = `CHỌN HÀNH ${elInfo.name.toUpperCase()} ❯`;

    // Đài Thần Binh
    for (const b of this.emblemBtns) {
      const on = Number(b.dataset.idx) === this.selectedIdx;
      if (on && !b.classList.contains('active')) this.emblemCuon = b;
      b.classList.toggle('active', on);
    }
    // Cuộn danh sách tới món đang chọn (chỉ cuộn được khi bước vũ khí đang hiện)
    if (this.step === 'weapon' && this.emblemCuon) {
      this.emblemCuon.scrollIntoView({ block: 'nearest' });
      this.emblemCuon = null;
    }
    const ttb = THIEN_THAN_BINH[w.id] || w;
    this.cardTitle.textContent = ttb.title;
    this.cardDesc.textContent = ttb.tagline;

    // Món chưa có lối đánh: khóa nút
    this.launchBtn.disabled = !!w.sapRaMat;
    if (this.phase === 'select') this.launchBtn.textContent = w.sapRaMat ? 'SẮP RA MẮT' : this.chiVuKhi ? 'XUẤT CHIẾN' : 'CHỌN THẦN BINH ❯';

    // "Đại Kiếm" thành "Đại kiếm"
    const thuong = (t) => t[0] + t.slice(1).toLowerCase();
    this.statRowsEl.innerHTML = `<b>${thuong(ttb.loai || w.shortName)}</b><i></i><b>${thuong(w.jobLabel)}</b>`;
  }

  _emitCinemaSparks(origin, count = 18) {
    const ew = this.game.elementalWake;
    if (!ew) return;
    ew.flashFloorPool(origin.x, origin.z, this.element, 3.2, 0.48, 0.62);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spreadA = side * (0.35 + Math.random() * 0.95);
      const spd = 2.1 + Math.random() * 3.6;
      ew.emitParticle({
        x: origin.x + side * (0.16 + Math.random() * 0.34),
        y: origin.y + (Math.random() - 0.3) * 0.45,
        z: origin.z - 0.12 + (Math.random() - 0.5) * 0.3,
        vx: Math.sin(spreadA) * spd,
        vy: 1.2 + Math.random() * 2.6,
        vz: -Math.abs(Math.cos(spreadA)) * spd * 0.45,
        element: this.element,
        size: 0.085 + Math.random() * 0.065,
        stretch: 1.6,
        life: 0.72 + Math.random() * 0.45,
      });
    }
  }

  _computeDesiredCamera(t) {
    const swayX = Math.sin(t * 0.65) * 0.035;
    const swayY = Math.cos(t * 0.85) * 0.022;
    if (this.step === 'name') {
      const orbitX = Math.sin(t * 0.25) * 0.65;
      this.wantCamPos.set(this.anchorPos.x + orbitX, this.anchorPos.y + 2.35 + swayY, this.anchorPos.z + 5.75);
      this.wantCamLook.set(this.anchorPos.x, this.anchorPos.y + 1.05, this.anchorPos.z - 0.4);
    } else if (this.step === 'gender') {
      const focusShiftX = this.genderAwakened === 'nam' ? -0.18 : this.genderAwakened === 'nu' ? 0.18 : 0;
      this.wantCamPos.set(this.anchorPos.x + focusShiftX + swayX, this.anchorPos.y + 1.48 + swayY, this.anchorPos.z + 4.55);
      this.wantCamLook.set(this.anchorPos.x + focusShiftX * 0.5, this.anchorPos.y + 1.12, this.anchorPos.z);
    } else if (this.step === 'element') {
      this.wantCamPos.set(this.anchorPos.x + 0.38 + swayX, this.anchorPos.y + 1.56 + swayY, this.anchorPos.z + 4.48);
      this.wantCamLook.set(this.anchorPos.x + 0.42, this.anchorPos.y + 1.06, this.anchorPos.z + 0.15);
    } else {
      this.wantCamPos.set(this.anchorPos.x + MAY_DAI[0] + swayX, this.anchorPos.y + MAY_DAI[1] + swayY, this.anchorPos.z + MAY_DAI[2]);
      this.wantCamLook.set(this.anchorPos.x + 0.6, this.anchorPos.y + 1.4, this.anchorPos.z + DAI.z);
      // Món có hào quang: máy hạ thấp, lại gần, để nhìn ngước lên thần binh chứ không phải nhìn xuống đồ để bàn
      this.wantCamPos.add(_v1.set(-0.06, -1.0, -1.15).multiplyScalar(this.toi));
      this.wantCamLook.add(_v1.set(-0.1, 0.33, 0).multiplyScalar(this.toi));
      this._ngamGan(swayX, swayY);
    }
  }

  // Đưa ống kính lại gần món đang chọn cho đầy khung, đặt món vào giữa khoảng trống của màn hình
  _ngamGan(swayX, swayY) {
    const k = this.weaponNodes[this.selectedIdx]?.khung;
    const cam = this.rig?.camera;
    if (!k || !cam) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (k.W !== W || k.H !== H) {
      const cot = this.el.querySelector('.wc-left-rail').getBoundingClientRect();
      const bang = this.el.querySelector('.wc-stat-card').getBoundingClientRect();
      if (!cot.width || !bang.width) return;
      const trai = cot.right + 8; // mũi tên trái trong suốt, món rộng được lấn qua
      const phai = bang.left + 10;
      const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
      const id = this.weaponNodes[this.selectedIdx].cfg.id;
      const cho = tinhChoNgam(k, tan, W / H, CO_TREN_MAN[id] ?? 0.8, (phai - trai) / W, (trai + phai) / 2 / W, GIUA_KHUNG);
      Object.assign(k, { W, H, cho });
    }
    const x = this.anchorPos.x + k.cho.x;
    const y = this.anchorPos.y + DAI.cao + CAO_TREN_DAI + k.cho.y;
    const z = this.anchorPos.z + DAI.z;
    this.wantCamLook.set(x, y, z);
    this.wantCamPos.set(x + swayX, y + 0.12 + swayY, z + k.cho.z);
  }

  get nutXuatChien() {
    return this.chiVuKhi ? this.launchBtn : this.genderNextBtn;
  }

  // Map còn tải ngầm. pct: phần trăm; loi: hết lượt tải lại, chạm nút để thử lại; dung: tải đủ, đang dựng
  setWorldLoading({ pct = 0, loi = false, dung = false }) {
    this.worldFailed = loi;
    if (this.waitLaunch) this.nutXuatChien.textContent = loi ? 'MẠNG LỖI · CHẠM THỬ LẠI' : dung ? 'ĐANG DỰNG CẢNH…' : `ĐANG TẢI CẢNH ${pct}%`;
  }

  // Map vừa dựng xong sau lưng sảnh: dời sảnh tới chỗ xuất phát của map, ống kính dời theo nên không thấy giật
  onWorldReady() {
    if (this.stageGroup) {
      const d = this.game.player.pos.clone().sub(this.anchorPos);
      this.anchorPos.add(d);
      this.stageGroup.position.copy(this.anchorPos);
      for (const v of [this.camPos, this.camLook, this.wantCamPos, this.wantCamLook]) v.add(d);
      this.game.player.obj.visible = false;
      this._showWorld();
      this._hideWorld();
    }
    if (this.waitLaunch) {
      this.waitLaunch = false;
      this.launch();
    } else this._refreshUi();
  }

  // Món có hào quang riêng đứng giữa thì cả sảnh tối lại cho nó tỏa sáng, các món khác thì sảnh sáng như cũ
  _lamToi(dt) {
    if (this.phase === 'manifest') return;
    const muon = (this.step === 'weapon' && this.weaponNodes[this.selectedIdx]?.hao?.cfg.toi) || 0;
    this.toi += (muon - this.toi) * (1 - Math.exp(-5 * dt));
    if (this.toi < 0.002 && !muon) this.toi = 0;
    const s = 1 - this.toi;
    this.nenDai.mat.uniforms.uSang.value = 1 - this.toi * 0.86;
    this.floorMat.color.setScalar(1 - this.toi * 0.8);
    this.floorMat.emissiveIntensity *= 1 - this.toi * 0.9;
    this.altarGlowMat.opacity = 0.46 * s;
    this.centerSpotlightMat.opacity = 0.24 * s;
    this.skyBeamMat.opacity = 0.045 * s;
    for (const [i, ml] of this.mistLayers.entries()) ml.mat.opacity = (i ? 0.16 : 0.26) * s;
    for (const tl of this.torchLights) tl.light.intensity *= 1 - this.toi * 0.55;
    this.skyLight.intensity = 2.2 * (1 - this.toi * 0.5);
  }

  _tatDenSanh(tat) {
    for (const tl of this.torchLights) tl.light.visible = !tat;
    if (this.skyLight) this.skyLight.visible = !tat;
  }

  // Chất liệu phụ thuộc số đèn đang chiếu. Cảnh trận chỉ hiện ra sau khi đã tắt 5 đèn của sảnh, nên chuẩn bị sẵn theo
  // số đèn của trận; riêng nhân vật còn đứng trong sảnh một lúc nên chuẩn bị thêm theo đèn sảnh.
  // Đừng cho cảnh trận hiện khi đèn sảnh còn bật: toàn bộ chất liệu sẽ bị làm hai lần, máy đứng hình nhiều giây.
  async _chuanBiTran() {
    const p = this.game.player.obj;
    const hien = p.visible;
    p.visible = true;
    const viec = [this.chuanBiChatLieu(p)];
    this._showWorld();
    this._tatDenSanh(true);
    viec.push(this.chuanBiChatLieu(this.scene));
    this._tatDenSanh(false);
    this._hideWorld();
    p.visible = hien;
    // Quá lâu thì cứ vào trận, phần còn lại máy làm nốt lúc vẽ
    await Promise.race([Promise.all(viec), new Promise((r) => setTimeout(r, 12000))]);
  }

  launch() {
    if (this.phase !== 'select') return;
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    if (w.sapRaMat) return;
    if (!this.game.world) {
      this.waitLaunch = true;
      if (this.worldFailed) this.onRetryWorld?.();
      this.setWorldLoading(this.worldProgress?.() || {});
      this.onNeedWorld?.();
      return;
    }
    if (ASK_NAME && !this.heroName) this.heroName = (this.nameInput?.value || '').trim() || 'Vô Danh Hiệp Khách';
    this.game.applyArsenalLoadout({
      name: this.heroName,
      gender: this.gender,
      element: this.element,
      jobId: w.jobId,
      weaponId: w.id,
      subId: w.subId,
    });

    // Từ đây khóa sảnh lại (phase khác 'select') cho tới khi chuẩn bị xong
    this.phase = 'chuan_bi';
    this.nutXuatChien.textContent = 'ĐANG VÀO TRẬN…';
    this.el.classList.add('chuan-bi');
    this._chuanBiTran()
      .catch((e) => console.warn(e))
      .then(() => {
        this.el.classList.remove('chuan-bi');
        if (this.phase === 'chuan_bi' && this.stageGroup) this._xuatChien(w);
      });
  }

  _xuatChien(w) {
    this.sound?.play('len_tang', 'burst', this.anchorPos);
    const p = this.game.player;
    p.pos.copy(this.anchorPos);
    p.velocity?.set(0, 0, 0);
    p.targetYaw = 0.14;
    p.obj.position.copy(this.anchorPos);
    p.obj.position.y = 0.46;
    p.obj.rotation.set(0, 0.14, 0);
    p.obj.visible = true;
    if (this.footRing?.mesh) this.footRing.mesh.visible = true;

    if (this.statuesGroup) this.statuesGroup.visible = false;
    this.mayTu = this.camPos.clone().sub(this.anchorPos); // ống kính bay tiếp từ chỗ đang đứng
    this.nhinTu = this.camLook.clone().sub(this.anchorPos);
    this.coVong = this.ringGroup.visible;

    p.model.stop();
    const warmupMove = w.sigMove === 'ngang' ? 'cheo_trai' : 'nhip_1';
    p.model.play(warmupMove, 0.08, 0.42, null, 0.2);

    this.game.vfx.play('len_tang', {
      element: this.element,
      origin: this.anchorPos,
      radius: 1.35,
      unscaled: true,
    });
    this._emitCinemaSparks(new THREE.Vector3(this.anchorPos.x, 0.95, this.anchorPos.z), 18);

    this.phase = 'manifest';
    this.manifestT = 0;
    this.burstDone = false;
    this.secondBeatTriggered = false;
    this.el.classList.add('launching');
  }

  update(dt) {
    if (this.phase === 'closed' || !this.stageGroup) return;
    this.time += dt;
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;
    this._napAnhVuKhi();

    // 1. Nền vẽ & ánh lửa hắt sàn đá xanh bập bùng sống động
    this.nenDai.update(dt, this.step === 'weapon');
    for (const tl of this.torchLights) {
      tl.light.intensity = tl.baseInt * (0.88 + 0.16 * Math.sin(this.time * 11.4 + tl.seed) + 0.08 * Math.cos(this.time * 19.7 + tl.seed));
    }

    // Nhịp thở mạch Long Mạch dưới sàn đá
    if (this.floorMat && this.phase !== 'manifest') {
      this.floorMat.emissiveIntensity = 0.78 + 0.24 * Math.sin(this.time * 2.6);
    }

    // Sương linh khí là là trôi nhẹ trên mặt sàn
    for (const ml of this.mistLayers) {
      ml.mesh.rotation.z += ml.speed * dt;
    }

    // Sóng xung kích mặt sàn & cột linh quang khi chọn vũ khí / thức tỉnh
    if (this.selectPulseT > 0) {
      this.selectPulseT += dt;
      const p = Math.min(1, this.selectPulseT / 0.62);
      const inv = 1 - p;
      if (this.selectionWaveMesh && this.selectionWaveMat) {
        this.selectionWaveMesh.scale.setScalar(0.65 + p * 3.4);
        this.selectionWaveMat.opacity = inv * inv * 0.86;
        if (p >= 1) this.selectionWaveMesh.visible = false;
      }
      if (this.selectionBeamMesh && this.selectionBeamMat) {
        this.selectionBeamMesh.scale.set(1.15 - p * 0.55, 1, 1.15 - p * 0.55);
        this.selectionBeamMat.opacity = inv * 0.36;
        if (p >= 1) this.selectionBeamMesh.visible = false;
      }
      if (p >= 1) this.selectPulseT = 0;
    }

    // 80 hạt tàn lửa & tinh linh bay lên
    if (this.motesMesh) {
      for (let i = 0; i < this.motesData.length; i++) {
        const m = this.motesData[i];
        m.y += m.vy * dt;
        m.a += m.va * dt;
        if (m.y > 4.5) m.y = 0.12;
        _dummy.position.set(Math.cos(m.a) * m.r, m.y, Math.sin(m.a) * m.r);
        // Hạt bay sát ống kính thì nhỏ dần rồi tắt, không thì thành ô vuông trắng che mặt nhân vật
        _v1.copy(this.camPos).sub(this.anchorPos);
        const gan = THREE.MathUtils.smoothstep(_dummy.position.distanceTo(_v1), 1.4, 3.8);
        const pulse = m.s * (0.75 + 0.3 * Math.sin(this.time * 5 + i)) * gan * (1 - this.toi * 0.5);
        _dummy.scale.setScalar(pulse);
        _dummy.rotation.set(this.time * 1.5 + i, this.time * 1.1 + i, 0);
        _dummy.updateMatrix();
        this.motesMesh.setMatrixAt(i, _dummy.matrix);
        _col.setHex(m.isElem ? th.hex : 0xff9436);
        this.motesMesh.setColorAt(i, _col);
      }
      this.motesMesh.instanceMatrix.needsUpdate = true;
      if (this.motesMesh.instanceColor) this.motesMesh.instanceColor.needsUpdate = true;
    }

    this._lamToi(dt);
    this.dai?.update(dt, this.time, this.step === 'weapon' && this.phase !== 'manifest');

    // Dịch sẵn chất liệu của đài và các thần binh lúc còn ở bước trước, không thì sang Đài Thần Binh máy đứng hơn 1 giây
    if (!this.daDichDai && this.time > 0.3 && this.chuanBiChatLieu) {
      this.daDichDai = true;
      for (const nh of [this.ringGroup, this.dai.nhom]) this.chuanBiChatLieu(nh);
    }
    // Dựng sẵn hai tượng, mỗi khung hình tối đa một tượng, để sang bước Nam / Nữ là có ngay
    if (this.phase === 'select' && !this.chiVuKhi && this.time > 0.8 && !this.statues.nu) this._dungTuong(this.statues.nam ? 'nu' : 'nam');

    if (this.phase !== 'manifest') {
      // Cập nhật diễn hoạt Song Tượng ở bước chọn Nam / Nữ
      if (this.step === 'gender') {
        if (this.statueShowcaseT > 0) {
          this.statueShowcaseT += dt;
          if (!this.statueSecondSlash && this.statueShowcaseT >= 0.36 && this.genderAwakened) {
            this.statueSecondSlash = true;
            const st = this.statues[this.genderAwakened];
            st.hero.play('ngang', 0.06, 0.62, null, 0.22);
            const worldOrigin = new THREE.Vector3(
              this.anchorPos.x + st.holder.position.x,
              this.anchorPos.y + 0.14,
              this.anchorPos.z + st.holder.position.z + 0.18,
            );
            this.game.vfx.play('tt_dk_attack3', {
              element: this.element,
              origin: worldOrigin,
              direction: new THREE.Vector3(0, 0, 1),
              angle: 300,
              range: 2.05,
              swing: 1,
              unscaled: true,
            });
          }
          if (this.statueShowcaseT > 1.2) this.statueShowcaseT = 0;
        }

        for (const k of ['nam', 'nu']) {
          const st = this.statues[k];
          const isAwake = this.genderAwakened === k;
          const wantZ = isAwake ? 0.22 : -0.10;
          const wantScale = isAwake ? 1.05 : 0.95;
          st.holder.position.z += (wantZ - st.holder.position.z) * (1 - Math.exp(-8 * dt));
          const curS = st.holder.scale.x;
          st.holder.scale.setScalar(curS + (wantScale - curS) * (1 - Math.exp(-8 * dt)));
          // Nam đứng dáng Alert chiến binh (calm: false), Nữ đứng dáng kiếm nữ uyển chuyển (calm: !isAwake || idle)
          const useCalm = k === 'nu' && !st.hero.st.move;
          const glowCol = isAwake ? th.css : '#555c68';
          st.hero.update(dt, { speed: 0, run: 0, calm: useCalm, glow: glowCol });
        }
      }

      // Vòng xoay các Thần Binh 3D
      if (this.step === 'weapon') {
        this.ringAngle += (this.targetRingAngle - this.ringAngle) * (1 - Math.exp(-10.5 * dt));
        this.ringGroup.rotation.y = this.ringAngle;

        for (const n of this.weaponNodes) {
          n.slot.visible = n.choAnh === 0 || n.index === this.selectedIdx;
          const worldAng = n.baseAngle + this.ringAngle;
          // Lệch khỏi giữa bao nhiêu ô: chỉ món ở giữa đài sáng, món bên cạnh lùi ra và chìm vào bóng tối
          const lech = Math.atan2(Math.sin(worldAng), Math.cos(worldAng));
          const o = Math.min(1, (Math.abs(lech) * this.weaponNodes.length) / (Math.PI * 2));
          const focus = 1 - o * o * (3 - 2 * o);
          const goc = lech + Math.sign(lech) * 0.16 * o * (1 - Math.abs(lech) / Math.PI) - this.ringAngle;
          const bob = Math.sin(this.time * 2.2 + n.index * 0.9) * 0.022; // máy ở gần, nhấp nhô ít thôi
          n.slot.position.set(Math.sin(goc) * VONG_R, bob, Math.cos(goc) * VONG_R);
          n.slot.scale.setScalar(0.66 + focus * 0.34);

          const targetSpin = -this.ringAngle + (THIEN_THAN_BINH[n.cfg.id]?.quay ?? n.cfg.yawBias) + Math.sin(this.time * 1.35 + n.index) * LAC;
          n.tiltHolder.rotation.y = targetSpin;
          n.hao?.update(this.time, focus);
          const bright = (0.2 + focus * 1.06) * (n.hao ? 1 : 1 - this.toi * 0.85);
          for (const mat of n.mats) {
            mat.opacity = 0.8 + focus * 0.2;
            if (mat.userData.haoQuang) {
              if (mat.userData.mauGoc === undefined) mat.color.setScalar(0.2 + focus * 0.86);
              else mat.color.setHex(mat.userData.phatSang ? 0 : mat.userData.mauGoc).multiplyScalar(0.2 + focus * 0.86);
              mat.envMapIntensity = PHAN_CHIEU * (0.2 + focus * 0.8);
              mat.emissive.setScalar(0);
              continue;
            }
            mat.color.setRGB(1.04 * bright, 1.0 * bright, 0.94 * bright);
            _col.setHex(th.hex).multiplyScalar(0.05 + focus * 0.35);
            mat.emissive.setRGB(0.2 * bright + _col.r, 0.17 * bright + _col.g, 0.14 * bright + _col.b);
          }
        }
      }

      this._computeDesiredCamera(this.time);
      const camLerp = 1 - Math.exp(-6.5 * dt);
      this.camPos.lerp(this.wantCamPos, camLerp);
      this.camLook.lerp(this.wantCamLook, camLerp);
      return;
    }

    // === PHASE: 'manifest' (1.82s Nhân vật hiện thân tung Tuyệt Kỹ Thương Hiệu hướng ống kính -> nối mượt ra 15.1m sau lưng) ===
    this.manifestT += dt;
    const t = this.manifestT;
    const u = Math.min(1, t / this.manifestDur);
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    const p = this.game.player;

    const ringFade = Math.max(0, 1 - t / 0.46);
    const expand = 1 + (1 - ringFade) * 1.45;
    this.ringGroup.scale.setScalar(expand);
    this.ringGroup.rotation.y += dt * 2.6;
    for (const n of this.weaponNodes) {
      for (const mat of n.mats) mat.opacity = ringFade * 0.85;
      if (n.hao?.nhom.visible) n.hao.update(this.time, ringFade);
    }
    this.ringGroup.visible = this.coVong && ringFade > 0.01;

    const dropK = Math.max(0, 1 - t / 0.34);
    p.obj.position.set(this.anchorPos.x, this.anchorPos.y + dropK * dropK * 0.46, this.anchorPos.z);

    if (!this.secondBeatTriggered && t >= 0.36) {
      this.secondBeatTriggered = true;
      p.model.play(w.sigMove, w.sigCast, w.sigDur, null, 0.25);
      const isRanged = w.jobId === 'xa_tien' || w.jobId === 'phap_su' || w.id === 'tt_cg' || w.id === 'tt_nt';
      if (!isRanged) {
        this.game.elementalWake?.beginSwing({
          player: p,
          dir: new THREE.Vector3(0, 0, 1),
          element: this.element,
          range: 2.4,
          angleDeg: 160,
          swing: 1,
          duration: 0.42,
          isFinisher: true,
          isRanged: false,
        });
      }
      this._emitCinemaSparks(new THREE.Vector3(this.anchorPos.x, 1.2, this.anchorPos.z), 16);
      this.sound?.play('chem', 'burst', this.anchorPos);
    }

    const launchFwdYaw = THREE.MathUtils.degToRad(this.rig?.cfg?.yaw || 0) - Math.PI;
    if (t < 1.4) {
      const heroYaw = 0.14 - (t / 1.4) * 0.24;
      p.targetYaw = heroYaw;
      p.obj.rotation.y = heroYaw;
    } else {
      const turnU = Math.min(1, (t - 1.4) / 0.42);
      const easeTurn = turnU * turnU * (3 - 2 * turnU);
      const heroYaw = -0.1 + (launchFwdYaw - -0.1) * easeTurn;
      p.targetYaw = heroYaw;
      p.obj.rotation.y = heroYaw;
    }

    p.model.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
    this.game.subVisual?.update(dt);

    if (!this.burstDone && t >= 1.08) {
      this.burstDone = true;
      const muz = p.model.muzzle ? p.model.muzzle(new THREE.Vector3()) : new THREE.Vector3(this.anchorPos.x, 1.35, this.anchorPos.z + 0.5);
      this.game.critFlashes?.spawn(muz, this.element, 1.05);
      this._emitCinemaSparks(muz, 22);
      this.burstFlashEl.classList.add('on');
      this.rig.punchFov(-2.8, 0.26);
      this.sound?.play('nhat_do', 'burst', this.anchorPos);
    }

    if (t >= 1.12 && this.hiddenWorld) {
      this._tatDenSanh(true); // phải tắt trước khi cảnh trận hiện, xem _chuanBiTran
      this._showWorld();
    }
    const ruinFade = t < 1.12 ? 1 : Math.max(0, 1 - (t - 1.12) / 0.68);
    for (const f of this.fadeMats) f.mat.opacity = f.baseOp * ruinFade;
    for (const tl of this.torchLights) tl.light.intensity = tl.baseInt * ruinFade;
    if (this.skyLight) this.skyLight.intensity = 2.2 * ruinFade;

    const pushK = Math.min(1, t / 1.18);
    const pushEase = 1 - Math.pow(1 - pushK, 2.4);
    const pullOut = t > 1.25 ? Math.pow((t - 1.25) / 0.57, 2) * 1.85 : 0;
    const camZ = this.mayTu.z + pushEase * (3 - this.mayTu.z) + pullOut;
    const camY = this.mayTu.y + pushEase * (1.26 - this.mayTu.y) + pullOut * 0.55;
    const camX = (1 - pushEase) * this.mayTu.x + Math.sin(u * Math.PI) * 0.18;
    this.camPos.set(this.anchorPos.x + camX, this.anchorPos.y + camY, this.anchorPos.z + camZ);
    this.camLook.set(0, 1.18, -pullOut * 0.45).lerp(this.nhinTu, 1 - Math.min(1, pushEase * 1.6)).add(this.anchorPos);

    if (u >= 1) {
      this._finishLaunch();
    }
  }

  applyCamera(camera) {
    if (!this.controlsCamera) return;
    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
  }

  _finishLaunch() {
    const p = this.game.player;
    const launchFwdYaw = THREE.MathUtils.degToRad(this.rig?.cfg?.yaw || 0) - Math.PI;
    p.targetYaw = launchFwdYaw;
    p.obj.rotation.set(0, launchFwdYaw, 0);
    p.obj.position.copy(this.anchorPos);
    if (this.game.elementalWake) this.game.elementalWake.activeRibbon = null;

    const fromPos = this.camPos.clone();
    const fromLook = this.camLook.clone();
    this.rig.snap();
    this.rig.startTransition(fromPos, fromLook, 0.92, 1.15);

    this.phase = 'closed';
    this.el.hidden = true;
    this.el.classList.remove('launching');
    this.burstFlashEl.classList.remove('on');
    document.body.classList.remove('carousel-3d-open');
    this._disposeStage3D();

    this.onLaunched?.(CAROUSEL_WEAPONS[this.selectedIdx], this.element, this.gender, this.heroName);
  }

  _disposeStage3D() {
    this._showWorld();
    if (!this.stageGroup) return;
    // Ảnh màu là của nhân vật trong trận, giữ lại; chỉ bỏ ảnh xám khỏi card đồ họa
    for (const st of Object.values(this.statues)) for (const m of st.savedMats) m.greyMap?.dispose();
    this.stoneTrimMat = null;
    this.scene.remove(this.stageGroup);
    for (const n of this.weaponNodes) n.hao?.dispose();
    this.stageGroup.traverse((o) => {
      if (o.isMesh || o.isInstancedMesh) {
        o.geometry?.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material?.dispose();
      }
    });
    this.stageGroup = null;
    this.ringGroup = null;
    this.statuesGroup = null;
    this.statues = {};
    this.dai = null;
    this.weaponNodes = [];
    this.torchLights = [];
    this.skyLight = null;
    this.mistLayers = [];
    this.fadeMats = [];
    this.motesMesh = null;
    this.phongGuong?.dispose();
    this.phongGuong = null;
  }
}

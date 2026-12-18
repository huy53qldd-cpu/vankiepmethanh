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
import { makeHero } from '../render/hero.js';
import { loadProfWeapons, buildFeatherFanModel, buildCrossbowModel, buildSilverNeedlesModel } from '../render/weapons/vu_khi_nghe_moi.js';
import elementsData from '../data/elements.json';
import mainWeaponsData from '../data/skills/main_weapons.json';
import classesData from '../data/classes.json';
import playerCfg from '../data/player.json';
import { BASES, RARITY, itemTierBaseName, makeStarterLoadout, sumStats } from '../items/items.js';
import { reductionPercent } from '../combat/damage.js';

// Chặng 2 (Đại tu Toàn diện): Luồng Khởi Tạo Nhân Vật 4 Bước Điện Ảnh & Mật Thất Điện Thờ Đài Thần Binh 3D
// - Bước 1 (name): Khắc Đạo Hiệu Hiệp Khách trên cuốn thư sơn mài – đồng cổ (2–16 ký tự, gợi ý tên cổ phong Việt, lưu Save.js).
// - Bước 2 (gender): Song Tượng Xám Thức Tỉnh 3D — Nam & Nữ đứng 2 dáng idle riêng ở sắc xám thạch tượng;
//   chạm vào người nào thì người đó thức tỉnh màu thật + hào quang chân + rút kiếm vung chuỗi kiếm vũ hướng ống kính, bấm CHỌN NHÂN VẬT để chốt.
// - Bước 3 (element): Chọn Bản Mệnh Ngũ Hành (Kim · Mộc · Thủy [Xanh Blue Điện Quang] · Hỏa · Thổ) trên Bàn Trận Đồ Mặt Trống Đồng 3D;
//   đổi tức thì ánh sáng giếng trời, rãnh long mạch dưới sàn, vòng chân và nhát kiếm khí nguyên tố biểu diễn.
// - Bước 4 (weapon): Đại Điện Thờ Đài Thần Binh 3D — sàn đá xanh chạm nổi Trống Đồng phản chiếu ánh lửa, 8 cột đá chạm rồng/chim Lạc,
//   vách đá ong cổ kính, 8 đuốc đồng treo tường cháy thật (lua_den + PointLight), sương linh khí là là mặt sàn,
//   bệ phù văn dưới từng thần binh .glb và VFX sóng xung kích + cột linh quang + tinh linh cuốn quanh vũ khí mỗi khi chọn!
//   Bấm XUẤT CHIẾN: nhân vật hiện thân tung tuyệt kỹ 1.82s rồi camera bay mượt ra đúng 15.1m sau lưng — KHÔNG CẮT CẢNH ĐEN!

const SKILLS_BY_ID = Object.fromEntries((mainWeaponsData.data || mainWeaponsData).map((s) => [s.id, s]));
const CLASSES_BY_ID = Object.fromEntries((classesData.data || []).map((c) => [c.id, c]));

const ELEMENT_THEME = {
  kim: {
    hex: 0xffd166,
    dark: 0x7c5412,
    rim: '#ffe79e',
    css: '#f5c451',
    glow: 'rgba(255, 209, 102, 0.48)',
    title: 'Hành Kim · Phá Giáp Cổ Loa',
    passive: 'Kim Cốt (Phá giáp & sắc bén)',
    desc: 'Truyền thừa từ lò đúc đồng Cổ Loa rực lửa. Mỗi đòn tích Kim Khí xuyên thủng hộ giáp, sát thương vật lý & bạo kích cực đanh.',
    relation: 'Thổ sinh Kim · Kim khắc Mộc',
  },
  moc: {
    hex: 0x2de370,
    dark: 0x0d5c2a,
    rim: '#9dffbe',
    css: '#3ae374',
    glow: 'rgba(45, 227, 112, 0.48)',
    title: 'Hành Mộc · Độc Tu Tây Bắc',
    passive: 'Sinh Sinh Bất Tức (Độc & hồi phục)',
    desc: 'Linh khí đại ngàn Tây Bắc. Nhát đánh gieo Mộc Độc rút máu theo nhịp và chuyển hóa sinh khí rừng già hồi phục bản thân.',
    relation: 'Thủy sinh Mộc · Mộc khắc Thổ',
  },
  thuy: {
    hex: 0x1cc8ff,
    dark: 0x004a99,
    rim: '#b8f6ff',
    css: '#1cc8ff',
    glow: 'rgba(28, 200, 255, 0.52)',
    title: 'Hành Thủy · Điện Lam Bạch Đằng',
    passive: 'Hàn Khí (+10% ST lên mục tiêu bị chậm)',
    desc: 'Dòng triều điện lam cửa biển Bạch Đằng. Phủ Hàn Khí làm chậm tốc chạy & tốc đánh kẻ địch, khuếch đại sát thương truy kích.',
    relation: 'Kim sinh Thủy · Thủy khắc Hỏa',
  },
  hoa: {
    hex: 0xff4d1a,
    dark: 0x7a1605,
    rim: '#ffb36b',
    css: '#ff5e2b',
    glow: 'rgba(255, 77, 26, 0.52)',
    title: 'Hành Hỏa · Liệt Diễm Xứ Nghệ',
    passive: 'Liệt Diễm Tâm (3 ấn nổ Hỏa Ấn)',
    desc: 'Ngọn lửa gió Lào hừng hực. Tích đủ 3 tầng Hỏa Ấn trên mục tiêu sẽ kích nổ liên hoàn, thiêu rụi cả bầy yêu tà trong chớp mắt.',
    relation: 'Mộc sinh Hỏa · Hỏa khắc Kim',
  },
  tho: {
    hex: 0xe69d35,
    dark: 0x633c0a,
    rim: '#ffe09c',
    css: '#e6a23c',
    glow: 'rgba(230, 157, 53, 0.48)',
    title: 'Hành Thổ · Trấn Địa Hoa Lư',
    passive: 'Hậu Thổ (Định thân & Hộ thể kiên cố)',
    desc: 'Long mạch đá vôi Hoa Lư trầm hùng. Chấn động mặt đất chôn chân yêu quái đang lấy đà vồ và gia cố giáp trụ vững như bàn thạch.',
    relation: 'Hỏa sinh Thổ · Thổ khắc Thủy',
  },
};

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
  note: 'Binh khí Khởi Đầu · Diện mạo Hoàng → Huyền → Địa → Thiên mở dần theo 50 tầng Mê Thành',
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
    id: 'ps_gt',
    title: 'Gậy Thần Ngũ Hành',
    shortName: 'Gậy Thần',
    jobId: 'phap_su',
    jobLabel: 'Pháp Sư',
    subId: 'ps_bu',
    subLabel: 'Bùa giấy dó tốc biến',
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
    subLabel: 'Bùa giấy dó tốc biến',
    url: urlChuoiCuom,
    tierUrls: { tan_thu: urlChuoiCuom },
    targetSpan: 0.88,
    tiltZ: 0.16,
    yawBias: 0.18,
    haloRing: true,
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
    subLabel: 'Bùa giấy dó tốc biến',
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
    haloRing: true,
    sigMove: 'nhip_3',
    sigCast: 0.34,
    sigDur: 1.3,
    tagline: 'Tàn phiến cổ ngọc ẩn chứa thần hồn sư phụ, ngưng tụ linh lực tung chưởng ngọc truy kích.',
    scopeText: 'Pháp cầu linh ngọc 10m',
    iconSvg: '<path d="M12 3L18 9L15 20L9 20L6 9Z"/>',
  },
];

const protoCache = new Map();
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

function normalizeGlbForDisplay(scene, targetSpan = 1.36, addBowstring = false) {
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

  const axY = dims[0].axis;
  const axX = dims[1].axis;
  const axZ = dims[2].axis;
  const maxSpan = Math.max(0.001, dims[0].len);
  const scale = targetSpan / maxSpan;
  const permSign = axX === (axY + 1) % 3 && axZ === (axY + 2) % 3 ? 1 : -1;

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
      emissiveMap: baseMat?.map || null,
      color: new THREE.Color(1.52, 1.45, 1.36),
      emissive: new THREE.Color(0.42, 0.38, 0.32),
      roughness: 0.40,
      metalness: 0.38,
      side: THREE.DoubleSide,
    });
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

export async function loadCarouselWeapons() {
  const loader = new GLTFLoader();
  await loadProfWeapons();
  await Promise.all(
    CAROUSEL_WEAPONS.map(async (w) => {
      if (protoCache.has(w.id)) return;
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
  );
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
function makeSanctuaryWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#181412');
  g.addColorStop(0.28, '#38271a');
  g.addColorStop(0.72, '#47301e');
  g.addColorStop(0.76, '#2b3038');
  g.addColorStop(1, '#1d2127');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Khối gạch đá ong Xứ Đoài tổ ong ấm áp (phần thân tường)
  const bh = 44;
  const bw = 96;
  for (let r = 2; r < 9; r++) {
    const y = r * bh;
    const off = (r % 2) * 48;
    for (let col = -1; col < 7; col++) {
      const x = col * bw + off;
      ctx.strokeStyle = 'rgba(14, 9, 6, 0.72)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 2, y + 2, bw - 4, bh - 4);
      // Lỗ tổ ong đặc trưng đá ong
      for (let p = 0; p < 14; p++) {
        const px = x + 8 + ((p * 23 + r * 17) % (bw - 16));
        const py = y + 7 + ((p * 13 + col * 19) % (bh - 14));
        ctx.fillStyle = p % 2 === 0 ? 'rgba(22, 12, 6, 0.55)' : 'rgba(110, 74, 42, 0.25)';
        ctx.beginPath();
        ctx.arc(px, py, 2.2 + (p % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Diềm đồng Đông Sơn chạy ngang lưng tường
  ctx.fillStyle = 'rgba(176, 132, 62, 0.55)';
  ctx.fillRect(0, 382, 512, 10);
  ctx.fillRect(0, 112, 512, 7);
  for (let i = 0; i < 16; i++) {
    ctx.strokeStyle = 'rgba(218, 168, 82, 0.42)';
    ctx.lineWidth = 2;
    ctx.strokeRect(i * 32 + 5, 398, 22, 22);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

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
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

export class WeaponCarousel3D {
  constructor({ rootEl, scene, game, rig, footRing, sound, onBeforeOpen, onLaunched }) {
    this.el = rootEl;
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

    this.element = game.player.element || 'kim';
    this.elemShowcaseT = 0;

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
    this.statues = null;
    this.elemRunesGroup = null;
    this.elemRunes = [];
    this.weaponNodes = [];
    this.torchFlames = [];
    this.torchVfxList = [];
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
    this.wallTex = makeSanctuaryWallTexture();
    this.glowTex = makeRadialGlowTexture();
    this.mistTex = makeMistTexture();

    this._buildDom();
    this._bindInput();
  }

  get isOpen() {
    return this.phase !== 'closed';
  }

  get controlsCamera() {
    return this.phase === 'select' || this.phase === 'manifest';
  }

  _buildDom() {
    const quickNames = ['Trần Minh Khôi', 'Lê Vân Lam', 'Nguyễn Thiên Vũ', 'Vũ Ngọc Linh', 'Đặng Trường Phong', 'Phạm Huyền Trân'];
    this.el.innerHTML = `
      <div class="wc-drag-zone" title="Chạm tượng để thức tỉnh hoặc vuốt ngang xoay Đài Thần Binh 3D"></div>
      <div class="wc-burst-flash"></div>

      <header class="wc-header">
        <div class="wc-brand">VẠN KIẾP MÊ THÀNH · MẬT THẤT TỔ SƯ</div>
        <div class="wc-hint" id="wc-step-hint">Bước 1/4 · Khắc danh hiệu hiệp khách trước khi xuất sơn cứu Long Mạch</div>
      </header>

      <nav class="wc-stepper" aria-label="Tiến trình khởi tạo nhân vật">
        <button type="button" class="wc-step-pill" data-goto-step="name"><i>1</i><span>Đạo Hiệu</span></button>
        <button type="button" class="wc-step-pill" data-goto-step="gender"><i>2</i><span>Nam / Nữ</span></button>
        <button type="button" class="wc-step-pill" data-goto-step="element"><i>3</i><span>Ngũ Hành</span></button>
        <button type="button" class="wc-step-pill" data-goto-step="weapon"><i>4</i><span>Đài Thần Binh</span></button>
      </nav>

      <!-- BƯỚC 1: ĐẶT TÊN NHÂN VẬT (CUỐN THƯ SƠN MÀI - KHẢM ĐỒNG) -->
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

      <!-- BƯỚC 2: CHỌN NAM / NỮ (SONG TƯỢNG XÁM THỨC TỈNH 3D) -->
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
          <button type="button" class="wc-ghost-btn" data-back-step="name">‹ Đổi tên</button>
          <button type="button" id="btn-step-gender-next" class="wc-primary-btn" disabled>CHỌN NHÂN VẬT ❯</button>
        </div>
      </section>

      <!-- BƯỚC 3: CHỌN BẢN MỆNH NGŨ HÀNH (TRẬN ĐỒ TRỐNG ĐỒNG 3D) -->
      <section class="wc-step-view wc-element-stage" data-step-panel="element" hidden>
        <div class="wc-elem-medallions">
          ${elementsData.order
            .map(
              (k) => `
            <button type="button" class="wc-elem-orb" data-pick-el="${k}" style="--el-c:${ELEMENT_THEME[k].css}">
              <span class="wc-orb-ring"></span>
              <b>${elementsData.palettes[k].name}</b>
            </button>`,
            )
            .join('')}
        </div>
        <div class="wc-elem-lore-card">
          <div class="wc-elem-rel" id="wc-elem-rel"></div>
          <h3 id="wc-elem-title"></h3>
          <p id="wc-elem-desc"></p>
          <div class="wc-elem-passive" id="wc-elem-passive"></div>
        </div>
        <div class="wc-bottom-actions">
          <button type="button" class="wc-ghost-btn" data-back-step="gender">‹ Nam / Nữ</button>
          <button type="button" id="btn-step-element-next" class="wc-primary-btn">XÁC NHẬN BẢN MỆNH · ĐÀI THẦN BINH ❯</button>
        </div>
      </section>

      <!-- BƯỚC 4: ĐẠI ĐIỆN ĐÀI THẦN BINH 3D -->
      <div class="wc-weapon-stage" data-step-panel="weapon" hidden>
        <aside class="wc-left-rail" data-native-touch>
          ${CAROUSEL_WEAPONS.map(
            (w, idx) => `
            <button type="button" class="wc-emblem" data-idx="${idx}" title="${w.title} (${w.jobLabel})">
              <span class="wc-chevron">❯</span>
              <span class="wc-emblem-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${w.iconSvg}</svg></span>
              <span class="wc-emblem-txt">
                <b>${w.shortName}</b>
                <small>${w.jobLabel}</small>
              </span>
            </button>`,
          ).join('')}
        </aside>

        <button type="button" class="wc-spin-arrow wc-prev" aria-label="Vũ khí trước">‹</button>
        <button type="button" class="wc-spin-arrow wc-next" aria-label="Vũ khí tiếp">›</button>

        <section class="wc-stat-card">
          <div class="wc-card-badge"></div>
          <h2 class="wc-card-title"></h2>
          <p class="wc-card-desc"></p>
          <div class="wc-tier-note">${WEAPON_TIER_MODELS.note}</div>
          <div class="wc-divider"><span>THUỘC TÍNH KHỞI ĐẦU</span></div>
          <div class="wc-stat-rows" data-native-touch></div>
          <div class="wc-card-btn-row">
            <button type="button" class="wc-ghost-btn wc-back-inline" data-back-step="element">‹ Ngũ Hành</button>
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
    this.elemOrbBtns = [...this.el.querySelectorAll('.wc-elem-orb')];
    this.elemRelEl = this.el.querySelector('#wc-elem-rel');
    this.elemTitleEl = this.el.querySelector('#wc-elem-title');
    this.elemDescEl = this.el.querySelector('#wc-elem-desc');
    this.elemPassiveEl = this.el.querySelector('#wc-elem-passive');

    this.emblemBtns = [...this.el.querySelectorAll('.wc-emblem')];
    this.cardBadge = this.el.querySelector('.wc-card-badge');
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
        const dest = pill.dataset.gotoStep;
        if (dest !== 'name' && !this._validateAndCommitName(false)) return;
        if ((dest === 'element' || dest === 'weapon') && !this.genderAwakened) {
          this.genderAwakened = this.gender || 'nam';
        }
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

    // Bước 1: Nhập tên & Xúc xắc gợi ý tên cổ phong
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
          this.setStep('gender');
        }
      }
    });

    bindInstantTap(this.el.querySelector('#btn-step-name-next'), () => {
      if (this.phase !== 'select') return;
      if (this._validateAndCommitName(true)) {
        this.nameInput.blur();
        this.sound?.play('len_tang', 'burst', this.anchorPos);
        this.setStep('gender');
      }
    });

    // Bước 2: Chạm thẻ bệ tượng Nam / Nữ hoặc click trực tiếp vào mô hình 3D trên sân khấu
    for (const plaque of this.plaqueBtns) {
      bindInstantTap(plaque, () => {
        if (this.phase !== 'select' || this.step !== 'gender') return;
        this.awakenGenderStatue(plaque.dataset.pickGender);
      });
    }

    bindInstantTap(this.genderNextBtn, () => {
      if (this.phase !== 'select' || this.step !== 'gender' || !this.genderAwakened) return;
      this.sound?.play('len_tang', 'burst', this.anchorPos);
      this.setStep('element');
    });

    // Bước 3: Chọn Bản Mệnh Ngũ Hành
    for (const orb of this.elemOrbBtns) {
      bindInstantTap(orb, () => {
        if (this.phase !== 'select' || this.step !== 'element') return;
        orb.blur();
        this.pickElementLive(orb.dataset.pickEl);
      });
    }

    bindInstantTap(this.el.querySelector('#btn-step-element-next'), () => {
      if (this.phase !== 'select' || this.step !== 'element') return;
      this.sound?.play('len_tang', 'burst', this.anchorPos);
      this.setStep('weapon');
    });

    // Bước 4: Xoay & Chọn Thần Binh 3D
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
      if (this.phase === 'select' && this.step === 'weapon') this.launch();
    });

    // Tương tác trên vùng sân khấu 3D:
    // - Ở Bước 2 (gender): click / chạm trực tiếp vào tượng Nam hoặc tượng Nữ 3D để thức tỉnh!
    // - Ở Bước 4 (weapon): vuốt ngang để xoay vòng Thần Binh 3D!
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
      if (this.step === 'element') {
        const hitEl = this._pickRuneAtClient(e.clientX, e.clientY);
        if (hitEl) {
          e.preventDefault();
          this.pickElementLive(hitEl);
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
        if (e.target.closest('.wc-left-rail') || e.target.closest('.wc-stat-rows')) return;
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
          this.launch();
        }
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

  _pickStatueAtClient(clientX, clientY) {
    if (!this.statues || !this.rig?.camera) return null;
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

  _pickRuneAtClient(clientX, clientY) {
    if (!this.elemRunes.length || !this.rig?.camera) return null;
    const rect = this.el.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.rig.camera);
    const meshes = this.elemRunes.map((r) => r.crystal);
    const hits = _raycaster.intersectObjects(meshes, false);
    return hits.length ? hits[0].object.userData.el : null;
  }

  awakenGenderStatue(g) {
    const picked = g === 'nu' ? 'nu' : 'nam';
    this.gender = picked;
    this.genderAwakened = picked;
    this.statueShowcaseT = 0.001;
    this.statueSecondSlash = false;

    if (this.statues) {
      for (const k of ['nam', 'nu']) {
        const st = this.statues[k];
        const on = k === picked;
        applyStatueStoneState(st.savedMats, on, ELEMENT_THEME[this.element].hex);
        st.pedestalRingMat.opacity = on ? 0.92 : 0.14;
        st.pedestalRingMat.color.setHex(on ? ELEMENT_THEME[this.element].hex : 0x667080);
        st.hero.stop();
        if (on) {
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

  pickElementLive(elKey) {
    if (!ELEMENT_THEME[elKey]) return;
    this.element = elKey;
    this.elemShowcaseT = 0.001;
    // Đồng bộ ngay hành vào player để vòng hào quang dưới chân (HeroFootRing) đổi tức thì sang đúng màu Ngũ Hành mới!
    this.game.setElement?.(elKey);
    this._syncElementColors();

    // Nhân vật trung tâm lập tức tung nhát kiếm khí nguyên tố biểu diễn đúng Hành vừa bấm!
    if (this.statues) {
      const activeSt = this.statues[this.gender] || this.statues.nam;
      applyStatueStoneState(activeSt.savedMats, true, ELEMENT_THEME[this.element].hex);
      activeSt.hero.stop();
      activeSt.hero.play('ngang', 0.05, 0.58, null, 0.22);
      const origin = new THREE.Vector3(this.anchorPos.x, this.anchorPos.y + 0.14, this.anchorPos.z + 0.34);
      this.game.vfx.play('tt_dk_attack', {
        element: this.element,
        origin,
        direction: new THREE.Vector3(0, 0, 1),
        angle: 150,
        range: 1.92,
        swing: 1,
        unscaled: true,
      });
      this.game.vfx.play('tt_dk_attack3', {
        element: this.element,
        origin,
        direction: new THREE.Vector3(0, 0, 1),
        angle: 300,
        range: 2.05,
        swing: 1,
        unscaled: true,
      });
      this._triggerFloorShockwave(0, 0.18);
      this._emitCinemaSparks(new THREE.Vector3(origin.x, origin.y + 0.85, origin.z), 22);
    }
    this.sound?.play('chem', 'burst', this.anchorPos);
    this._refreshUi();
  }

  setStep(nextStep, instantCam = false) {
    this.step = nextStep;
    this.el.dataset.step = nextStep;

    for (const p of this.stepPanels) {
      p.hidden = p.dataset.stepPanel !== nextStep;
    }

    const hints = {
      name: 'Bước 1/4 · Khắc danh hiệu hiệp khách vào cuốn thư Sổ Long Mạch',
      gender: 'Bước 2/4 · Chạm trực tiếp vào tượng Nam Hiệp hoặc Nữ Hiệp để thức tỉnh thần thái kiếm khách',
      element: 'Bước 3/4 · Chạm Ấn Ngũ Hành để định Bản Mệnh và cảm nhận linh khí đại điện biến chuyển',
      weapon: 'Bước 4/4 · Vuốt ngang hoặc chọn huy hiệu để triệu hồi Thần Binh 3D và Xuất Chiến',
    };
    if (this.stepHintEl) this.stepHintEl.textContent = hints[nextStep] || '';

    // Ẩn/hiện các cụm 3D theo từng bước trong cùng một Đại Điện Thờ Tổ Sư
    if (this.ringGroup) this.ringGroup.visible = nextStep === 'weapon';
    if (this.statuesGroup) this.statuesGroup.visible = nextStep === 'gender' || nextStep === 'element';
    if (this.elemRunesGroup) this.elemRunesGroup.visible = nextStep === 'element';

    if (this.statues) {
      if (nextStep === 'gender') {
        // Khi mới từ Bước 1 bước vào Bước 2, nếu chưa thức tỉnh thì cả Nam & Nữ đứng song song ở sắc xám thạch tượng
        this.statues.nam.holder.visible = true;
        this.statues.nu.holder.visible = true;
        this.statues.nam.holder.position.set(-0.88, 0, this.genderAwakened === 'nam' ? 0.2 : -0.06);
        this.statues.nu.holder.position.set(0.88, 0, this.genderAwakened === 'nu' ? 0.2 : -0.06);
        this.statues.nam.pedestal.visible = true;
        this.statues.nu.pedestal.visible = true;
        applyStatueStoneState(this.statues.nam.savedMats, this.genderAwakened === 'nam', ELEMENT_THEME[this.element].hex);
        applyStatueStoneState(this.statues.nu.savedMats, this.genderAwakened === 'nu', ELEMENT_THEME[this.element].hex);
        if (this.footRing?.mesh) this.footRing.mesh.visible = false;
      } else if (nextStep === 'element') {
        // Bước 3: Chỉ nhân vật đã chọn đứng uy nghi giữa tâm Bàn Trận Đồ Mặt Trống Đồng 3D
        if (!this.genderAwakened) this.genderAwakened = this.gender || 'nam';
        const g = this.gender;
        for (const k of ['nam', 'nu']) {
          const st = this.statues[k];
          const on = k === g;
          st.holder.visible = on;
          st.pedestal.visible = false;
          if (on) {
            st.holder.position.set(0, -0.06, 0.18);
            st.holder.scale.setScalar(1.04);
            st.hero.root.rotation.y = 0.08;
            applyStatueStoneState(st.savedMats, true, ELEMENT_THEME[this.element].hex);
          }
        }
        this.pickElementLive(this.element);
      } else if (nextStep === 'weapon') {
        if (this.footRing?.mesh) this.footRing.mesh.visible = false;
        this._triggerWeaponSelectVfx();
      }
    }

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
    this.selectedIdx = idx;
    if (changed && !instant) {
      this._triggerWeaponSelectVfx();
    }
    this._refreshUi();
  }

  _triggerFloorShockwave(localX = 0, localZ = 2.48) {
    this.selectPulseT = 0.001;
    if (this.selectionWaveMesh) {
      this.selectionWaveMesh.position.set(localX, 0.042, localZ);
      this.selectionWaveMesh.visible = true;
    }
    if (this.selectionBeamMesh) {
      this.selectionBeamMesh.position.set(localX, 1.55, localZ);
      this.selectionBeamMesh.visible = this.step === 'weapon';
    }
  }

  // Hiệu ứng chọn Thần Binh mãn nhãn: Sóng xung kích mặt sàn đá + Cột linh quang nguyên tố + 26 hạt tinh linh xoắn ốc quanh vũ khí!
  _triggerWeaponSelectVfx() {
    this.sound?.play('chem', 'charge', this.anchorPos);
    this._triggerFloorShockwave(0, 2.48);
    const ew = this.game.elementalWake;
    if (!ew) return;
    const wx = this.anchorPos.x;
    const wz = this.anchorPos.z + 2.48;
    ew.flashFloorPool(wx, wz, this.element, 2.8, 0.45, 0.58);
    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 4;
      const rad = 0.24 + (i % 5) * 0.08;
      const tangSpd = 1.85 + Math.random() * 1.4;
      ew.emitParticle({
        x: wx + Math.cos(ang) * rad,
        y: this.anchorPos.y + 0.35 + (i / 26) * 1.55,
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

  open({ startStep = 'name', name, gender, element, weaponId } = {}) {
    this.onBeforeOpen?.();

    this.heroName = (name ?? this.game.player.name ?? '').trim();
    this.nameInput.value = this.heroName;
    this.gender = gender || this.game.player.gender || 'nam';
    this.element = element || this.game.player.element || 'kim';
    const curWeapon = weaponId || this.game.weapon || 'ds_kd';
    const foundIdx = CAROUSEL_WEAPONS.findIndex((w) => w.id === curWeapon);
    const startIdx = foundIdx >= 0 ? foundIdx : 0;

    // Nếu vào từ Bước 1 (tạo nhân vật mới), để cả Nam & Nữ ở trạng thái Tượng Xám chờ người chơi click thức tỉnh!
    const validStep = ['name', 'gender', 'element', 'weapon'].includes(startStep) ? startStep : 'name';
    this.genderAwakened = validStep === 'element' || validStep === 'weapon' ? this.gender : null;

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
    this.weaponNodes = [];
    this.torchFlames = [];
    this.torchVfxList = [];
    this.torchLights = [];
    this.mistLayers = [];
    this.elemRunes = [];
    this.fadeMats = [];

    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;

    // 1. SÀN ĐÁ XANH THANH HÓA CỔ KÍNH + PHÙ ĐIÊU TRỐNG ĐỒNG ĐÔNG SƠN & RÃNH LONG MẠCH PHẢN CHIẾU ÁNH LỬA
    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTextures.albedoTex,
      bumpMap: this.floorTextures.bumpTex,
      bumpScale: 0.045,
      emissiveMap: this.floorTextures.veinTex,
      emissive: new THREE.Color(th.hex),
      emissiveIntensity: 0.92,
      roughness: 0.36,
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

    // Bậc thềm đá bát giác nâng tâm Trống Đồng (r = 3.1m) viền đồng cổ
    const stoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0x353a44,
      emissive: 0x101318,
      roughness: 0.62,
      metalness: 0.18,
      transparent: true,
      opacity: 1,
    });
    this.fadeMats.push({ mat: stoneTrimMat, baseOp: 1 });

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

    // 2. VÁCH ĐÁ ONG CỔ KÍNH BAO QUANH 360° & VÒM TRẦN GIẾNG TRỜI (che kín tuyệt đối 100% cảnh ngoài mê cung)
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.wallTex,
      bumpMap: this.wallTex,
      bumpScale: 0.035,
      color: 0xd4c2ab,
      emissive: 0x140e0a,
      roughness: 0.78,
      metalness: 0.12,
      side: THREE.BackSide,
      transparent: true,
      opacity: 1,
    });
    const templeWall = new THREE.Mesh(new THREE.CylinderGeometry(8.15, 8.35, 7.2, 16, 1, true), wallMat);
    templeWall.position.y = 3.55;
    g.add(templeWall);
    this.fadeMats.push({ mat: wallMat, baseOp: 1 });

    // Vòm mái đá cổ có lỗ Giếng Trời tròn (Oculus) đường kính 3.4m ở đỉnh điện
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x1c1816,
      emissive: 0x09080a,
      roughness: 0.85,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.98,
    });
    const ceilingRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 8.4, 24, 2), ceilingMat);
    ceilingRing.rotation.x = Math.PI / 2;
    ceilingRing.position.y = 7.05;
    g.add(ceilingRing);
    this.fadeMats.push({ mat: ceilingMat, baseOp: 0.98 });

    const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.14, 10, 32), bronzeTrimMat);
    oculusRim.rotation.x = Math.PI / 2;
    oculusRim.position.y = 6.98;
    g.add(oculusRim);

    // Luồng sáng Giếng Trời chiếu xiên huyền ảo xuống tâm mặt Trống Đồng
    this.skyBeamMat = new THREE.MeshBasicMaterial({
      color: th.hex,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 3.25, 7.1, 24, 1, true), this.skyBeamMat);
    skyBeam.position.set(0, 3.55, 0.2);
    skyBeam.rotation.x = 0.08;
    g.add(skyBeam);
    this.fadeMats.push({ mat: this.skyBeamMat, baseOp: 0.11 });

    this.skyLight = new THREE.PointLight(th.hex, 2.2, 13, 1.4);
    this.skyLight.position.set(0, 5.4, 0.6);
    g.add(this.skyLight);

    // 3. VÒNG 8 CỘT ĐÁ CHẠM RỒNG / CHIM LẠC + XÀ ĐÁ + 8 ĐUỐC ĐỒNG TREO TƯỜNG CHÁY THẬT (lua_den + PointLight)
    const pillarCount = 8;
    const pillarR = 6.35;
    for (let i = 0; i < pillarCount; i++) {
      // Xoay nhẹ 22.5° để không có cột nào chắn giữa ống kính (+Z)
      const ang = ((i + 0.5) / pillarCount) * Math.PI * 2;
      const px = Math.sin(ang) * pillarR;
      const pz = Math.cos(ang) * pillarR;

      const col = new THREE.Group();
      col.position.set(px, 0, pz);
      col.rotation.y = ang + Math.PI; // hướng mặt đuốc vào tâm sảnh!

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.44, 1.06), stoneTrimMat);
      plinth.position.y = 0.22;
      col.add(plinth);

      const lotusBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.22, 8), bronzeTrimMat);
      lotusBase.position.y = 0.55;
      col.add(lotusBase);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 5.6, 8), stoneTrimMat);
      shaft.position.y = 3.45;
      col.add(shaft);

      // Đai đồng chạm Chim Lạc quấn thân cột
      for (const by of [2.15, 4.65]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.22, 8), bronzeTrimMat);
        band.position.y = by;
        col.add(band);
      }

      const capital = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.36, 1.08), stoneTrimMat);
      capital.position.y = 6.42;
      col.add(capital);

      // Giá đuốc đồng đầu Rồng treo tường / thân cột hướng vào sảnh
      const bracketArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.62), bronzeTrimMat);
      bracketArm.position.set(0, 2.22, 0.52);
      bracketArm.rotation.x = -0.18;
      col.add(bracketArm);

      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 6), bronzeTrimMat);
      brace.position.set(0, 1.98, 0.44);
      brace.rotation.x = 0.65;
      col.add(brace);

      const brazierCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.26, 10), bronzeTrimMat);
      brazierCup.position.set(0, 2.36, 0.78);
      col.add(brazierCup);

      const brazierRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 6, 14), bronzeTrimMat);
      brazierRim.rotation.x = Math.PI / 2;
      brazierRim.position.set(0, 2.48, 0.78);
      col.add(brazierRim);

      // Ngọn lửa đuốc đa lớp + gọi VFX lua_den thật
      const flameMat = new THREE.MeshBasicMaterial({
        color: 0xff9228,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.fadeMats.push({ mat: flameMat, baseOp: 0.94 });
      const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.58, 8), flameMat);
      flameOuter.position.set(0, 2.76, 0.78);
      col.add(flameOuter);

      const flameGlowMat = new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: 0xff7b1c,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.fadeMats.push({ mat: flameGlowMat, baseOp: 0.62 });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), flameGlowMat);
      halo.position.set(0, 2.76, 0.80);
      col.add(halo);

      g.add(col);

      // Tính tọa độ thế giới của chậu đuốc để thắp VFX lua_den thật (bù trừ +0.8*radius của lua_den.js để ngọn lửa nằm chính tâm chậu đồng!)
      const inDirX = -Math.sin(ang);
      const inDirZ = -Math.cos(ang);
      const torchRad = 0.16;
      const worldTorchPos = new THREE.Vector3(
        this.anchorPos.x + px + inDirX * 0.78 - torchRad * 0.8,
        this.anchorPos.y + 2.48,
        this.anchorPos.z + pz + inDirZ * 0.78 - torchRad * 0.8,
      );
      const fireInst = this.game.vfx?.play?.('lua_den', {
        origin: worldTorchPos,
        radius: torchRad,
        range: 0.34,
        loop: true,
        unscaled: true,
      });
      if (fireInst) this.torchVfxList.push(fireInst);

      if (i % 2 === 0) {
        const pt = new THREE.PointLight(0xff8a2b, 2.6, 11.5, 1.5);
        pt.position.set(px + inDirX * 0.95, 2.68, pz + inDirZ * 0.95);
        g.add(pt);
        this.torchLights.push({ light: pt, baseInt: 2.6, seed: i * 2.1 });
      }

      this.torchFlames.push({ mesh: flameOuter, halo, seed: i * 1.73 });
    }

    // Xà đá nối đỉnh 8 cột thành vòng cung uy nghi
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(pillarR, 0.26, 6, 16), stoneTrimMat);
    archRing.rotation.x = Math.PI / 2;
    archRing.position.y = 6.62;
    g.add(archRing);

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
    spotFloor.position.set(0, 0.036, 2.35);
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
    backHalo.position.set(0, 1.32, 2.18);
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
    this.selectionWaveMesh.position.set(0, 0.042, 2.48);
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
    this.selectionBeamMesh.position.set(0, 1.58, 2.48);
    this.selectionBeamMesh.visible = false;
    g.add(this.selectionBeamMesh);

    // 6. SONG TƯỢNG NAM & NỮ 3D (Dùng cho Bước 2 Thức Tỉnh Tượng Xám & Bước 3 Bản Mệnh Ngũ Hành)
    this.statuesGroup = new THREE.Group();
    g.add(this.statuesGroup);
    this.statues = {};
    for (const [genderKey, posX, yaw] of [['nam', -0.88, 0.16], ['nu', 0.88, -0.16]]) {
      const holder = new THREE.Group();
      holder.position.set(posX, 0, -0.06);

      // Bệ đá bát giác chạm đồng dưới chân tượng
      const ped = new THREE.Group();
      const pedStone = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.14, 8), stoneTrimMat);
      pedStone.position.y = 0.07;
      const pedBronze = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.025, 6, 24), bronzeTrimMat);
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
      ped.add(pedStone, pedBronze, pedRing);
      holder.add(ped);

      const h = makeHero(genderKey);
      h.setWeapon('tt_dk', 'tt_dk');
      h.root.position.y = 0.14;
      h.root.rotation.y = yaw;
      // Hai dáng idle khác nhau: Nam đứng thế thủ chiến binh Alert trầm ổn; Nữ đứng dáng kiếm nữ thanh thoát
      h.st.idle = genderKey === 'nam' ? 0.4 : 2.25;
      h.update(0.05, { speed: 0, run: 0, calm: genderKey === 'nu' });
      holder.add(h.root);

      // Khối bắt click 3D vô hình bao quanh thân tượng
      const hitBox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 2.05, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitBox.position.y = 1.15;
      holder.add(hitBox);

      const savedMats = captureOriginalMaterials(h.root);
      applyStatueStoneState(savedMats, false, th.hex);

      this.statuesGroup.add(holder);
      this.statues[genderKey] = {
        hero: h,
        holder,
        pedestal: ped,
        pedestalRingMat: pedRingMat,
        hitBox,
        savedMats,
        baseX: posX,
        baseYaw: yaw,
      };
    }

    // 7. 5 TRỤ TINH THỂ ẤN NGŨ HÀNH XOAY QUANH BÀN TRẬN ĐỒ TRỐNG ĐỒNG (Dùng cho Bước 3)
    this.elemRunesGroup = new THREE.Group();
    g.add(this.elemRunesGroup);
    const elemKeys = elementsData.order;
    for (let i = 0; i < elemKeys.length; i++) {
      const ek = elemKeys[i];
      const eth = ELEMENT_THEME[ek];
      const ang = (i / elemKeys.length) * Math.PI * 2 - Math.PI * 0.5;
      const rx = Math.cos(ang) * 2.15;
      const rz = Math.sin(ang) * 1.85 + 0.18;

      const rGroup = new THREE.Group();
      rGroup.position.set(rx, 0.52, rz);

      const cMat = new THREE.MeshStandardMaterial({
        color: eth.hex,
        emissive: eth.hex,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.35,
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), cMat);
      crystal.scale.set(0.85, 1.45, 0.85);
      crystal.userData.el = ek;
      rGroup.add(crystal);

      const ringMat = new THREE.MeshBasicMaterial({
        color: eth.hex,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 24), ringMat);
      haloRing.rotation.x = Math.PI * 0.36;
      rGroup.add(haloRing);

      this.elemRunesGroup.add(rGroup);
      this.elemRunes.push({ key: ek, group: rGroup, crystal, cMat, haloRing, ringMat, baseAng: ang });
    }

    // 8. VÒNG XOAY 12 VŨ KHÍ 3D (.GLB THẬT) TRÊN BỆ PHÙ VĂN LƠ LỬNG (Bước 4)
    this.ringGroup = new THREE.Group();
    this.ringGroup.position.set(0, 1.26, 0);
    g.add(this.ringGroup);

    const radius = 2.48;
    const n = CAROUSEL_WEAPONS.length;
    for (let i = 0; i < n; i++) {
      const w = CAROUSEL_WEAPONS[i];
      const angle = (i * Math.PI * 2) / n;
      const slot = new THREE.Group();
      slot.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);

      const tiltHolder = new THREE.Group();
      tiltHolder.rotation.z = w.tiltZ;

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

      let astralRing = null;
      if (w.haloRing) {
        const rMat = new THREE.MeshBasicMaterial({
          color: th.hex,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        astralRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 36), rMat);
        tiltHolder.add(astralRing);
      }

      // Bệ đá phù văn nhỏ lơ lửng dưới mỗi Thần Binh
      const miniPed = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.22, 0.11, 8), stoneTrimMat);
      miniPed.position.y = -0.88;
      slot.add(miniPed);

      const miniRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.016, 6, 16), bronzeTrimMat);
      miniRim.rotation.x = Math.PI / 2;
      miniRim.position.y = -0.83;
      slot.add(miniRim);

      const auraMat = new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: th.hex,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const baseAura = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), auraMat);
      baseAura.rotation.x = -Math.PI / 2;
      baseAura.position.y = -0.82;
      slot.add(baseAura);

      slot.add(tiltHolder);
      this.ringGroup.add(slot);
      this.weaponNodes.push({
        cfg: w,
        index: i,
        baseAngle: angle,
        slot,
        tiltHolder,
        meshClone,
        mats: clonedMats,
        auraMat,
        astralRing,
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
    for (const n of this.weaponNodes) {
      n.auraMat.color.setHex(th.hex);
      if (n.astralRing) n.astralRing.material.color.setHex(th.hex);
    }
  }

  _computePreviewStats(w) {
    const sk = SKILLS_BY_ID[w.id] || SKILLS_BY_ID.tt_dk;
    const cls = w.jobId ? CLASSES_BY_ID[w.jobId] : null;
    const elMods = {
      kim: { syn: 42, crit: 4 },
      moc: { syn: 36, crit: 2 },
      thuy: { syn: 38, crit: 3 },
      hoa: { syn: 48, crit: 4 },
      tho: { syn: 40, crit: 1 },
    };
    const em = elMods[this.element] || elMods.kim;
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;
    const genderCrit = this.gender === 'nu' ? 2 : 0;

    const starter = makeStarterLoadout({
      weaponSkill: w.id,
      subSkill: w.subId,
      jobId: w.jobId,
      element: this.element,
    });
    const curEq = this.game.player?.inventory?.equipped || {};
    const simEq = { ...starter };
    for (const [slot, it] of Object.entries(curEq)) {
      if (!it || it.starter) continue;
      if (slot === 'vu_khi_chinh') {
        if (BASES[it.base]?.weaponSkill === w.id) simEq[slot] = it;
        continue;
      }
      if (slot === 'vu_khi_phu') {
        if (BASES[it.base]?.subSkill === w.subId) simEq[slot] = it;
        continue;
      }
      simEq[slot] = it;
    }

    const gear = sumStats(simEq, this.element);
    const realm = this.game.realm;
    const rHp = realm?.stat?.('maxHp') || 0;
    const rAtk = realm?.stat?.('atk') || 0;
    const rArmor = realm?.stat?.('armor') || 0;
    const rMr = realm?.stat?.('magicResist') || 0;

    const hp = Math.round(((playerCfg.maxHp || 100) + rHp) * (cls?.stats?.hpMul || 1) + gear.hp);
    const baseAtk = ((playerCfg.atk || 20) + rAtk) * (cls?.stats?.atkMul || 1);
    const rawAtk = Math.round(baseAtk + gear.atk);
    const armor = Math.round((playerCfg.armor || 10) + rArmor + gear.armor);
    const mr = Math.round((playerCfg.magicResist ?? 10) + rMr + gear.magicResist);
    const physRed = Math.round(reductionPercent(armor));
    const magRed = Math.round(reductionPercent(mr));
    const skillDmg = Math.round(rawAtk * (sk.damageCoef || 0.4) * (sk.hitsPerAttack || 1));
    const aps = Number(sk.attackSpeed || 1.8).toFixed(1);
    const critVal = Math.round(8 + (w.jobId === 'xa_tien' ? 11 : w.jobId === 'dau_si' ? 6 : 8) + em.crit + genderCrit + (gear.critChance || 0) * 100);
    const starterWeaponName = itemTierBaseName(simEq.vu_khi_chinh);
    const giaiName = RARITY[simEq.vu_khi_chinh.rarity]?.shortName || 'Tân Thủ';
    const archName = BASES[simEq.ao?.base]?.armorType === 'dao_bao' ? 'Đạo Bào (Kháng Phép)' : 'Chiến Giáp (Kháng VL)';
    const power = Math.round(hp * 1.9 + rawAtk * 15 + (armor + mr) * 3.5 + skillDmg * 11 + Number(aps) * 90 + critVal * 8 + em.syn);

    return [
      ['Binh khí khởi đầu', `${starterWeaponName} (${giaiName})`],
      ['Y phục hộ thân', `${archName}`],
      ['Sinh lực tối đa', hp],
      ['Công kích (Gốc + Đồ)', `${rawAtk} (${Math.round(baseAtk)}+${Math.round(gear.atk)}) · ${skillDmg}/đòn`],
      ['Giáp VL / Kháng Phép', `${armor} (−${physRed}%) / ${mr} (−${magRed}%)`],
      ['Tốc đánh & Tầm đánh', `${aps} đòn/s · ${sk.range || 2.5}m`],
      ['Nội tại Ngũ Hành', th.passive],
      ['Pháp bảo phụ', w.subLabel],
      ['Lực chiến tổng', power, true],
    ];
  }

  _refreshUi() {
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    const elInfo = elementsData.palettes[this.element];
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.kim;

    this.el.style.setProperty('--wc-accent', th.css);
    this.el.style.setProperty('--wc-glow', th.glow);

    const stepOrder = ['name', 'gender', 'element', 'weapon'];
    const curStepIdx = stepOrder.indexOf(this.step);
    for (const pill of this.stepPills) {
      const idx = stepOrder.indexOf(pill.dataset.gotoStep);
      pill.classList.toggle('active', idx === curStepIdx);
      pill.classList.toggle('done', idx < curStepIdx);
    }

    // Bước 2 UI
    for (const p of this.plaqueBtns) {
      const on = this.genderAwakened === p.dataset.pickGender;
      p.classList.toggle('active', on);
    }
    if (this.genderNextBtn) {
      this.genderNextBtn.disabled = !this.genderAwakened;
      this.genderNextBtn.textContent = this.genderAwakened
        ? `CHỌN NHÂN VẬT · ${this.genderAwakened === 'nu' ? 'NỮ HIỆP' : 'NAM HIỆP'} ❯`
        : 'CHẠM TƯỢNG NAM / NỮ ĐỂ THỨC TỈNH';
    }

    // Bước 3 UI
    for (const orb of this.elemOrbBtns) {
      orb.classList.toggle('active', orb.dataset.pickEl === this.element);
    }
    if (this.elemRelEl) this.elemRelEl.textContent = th.relation;
    if (this.elemTitleEl) this.elemTitleEl.textContent = th.title;
    if (this.elemDescEl) this.elemDescEl.textContent = th.desc;
    if (this.elemPassiveEl) this.elemPassiveEl.textContent = `Nội tại bản mệnh: ${th.passive}`;

    // Bước 4 UI
    for (const b of this.emblemBtns) {
      b.classList.toggle('active', Number(b.dataset.idx) === this.selectedIdx);
    }
    const genderLabel = this.gender === 'nu' ? 'Nữ Hiệp' : 'Nam Hiệp';
    const nameLabel = this.heroName ? `${this.heroName} · ` : '';
    this.cardBadge.textContent = `${nameLabel}${genderLabel} · ${w.jobLabel} · Hành ${elInfo.name}`;
    this.cardTitle.textContent = w.title.toUpperCase();
    this.cardDesc.textContent = w.tagline;

    const rows = this._computePreviewStats(w);
    this.statRowsEl.innerHTML = rows
      .map(([k, val, hi]) => `<div class="wc-stat-row${hi ? ' power' : ''}"><span>${k}</span><b>${val}</b></div>`)
      .join('');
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
      this.wantCamPos.set(this.anchorPos.x + 0.56 + swayX, this.anchorPos.y + 1.42 + swayY, this.anchorPos.z + 5.88);
      this.wantCamLook.set(this.anchorPos.x + 0.62, this.anchorPos.y + 1.24, this.anchorPos.z + 1.85);
    }
  }

  launch() {
    if (this.phase !== 'select') return;
    if (!this.heroName) this.heroName = (this.nameInput?.value || '').trim() || 'Vô Danh Hiệp Khách';
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    this.sound?.play('len_tang', 'burst', this.anchorPos);

    if (this.statuesGroup) this.statuesGroup.visible = false;
    if (this.elemRunesGroup) this.elemRunesGroup.visible = false;

    this.game.applyArsenalLoadout({
      name: this.heroName,
      gender: this.gender,
      element: this.element,
      jobId: w.jobId,
      weaponId: w.id,
      subId: w.subId,
    });

    const p = this.game.player;
    p.pos.copy(this.anchorPos);
    p.velocity?.set(0, 0, 0);
    p.targetYaw = 0.14;
    p.obj.position.copy(this.anchorPos);
    p.obj.position.y = 0.46;
    p.obj.rotation.set(0, 0.14, 0);
    p.obj.visible = true;
    if (this.footRing?.mesh) this.footRing.mesh.visible = true;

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

    // 1. Lửa đuốc đồng treo tường & ánh sáng hắt sàn đá xanh bập bùng sống động
    for (const tf of this.torchFlames) {
      const flick = 0.88 + Math.sin(this.time * 13.5 + tf.seed) * 0.12 + Math.cos(this.time * 23.1 + tf.seed) * 0.06;
      tf.mesh.scale.set(flick, 0.92 + (flick - 0.88) * 1.4, flick);
      tf.halo.scale.setScalar(0.95 + (flick - 0.88) * 0.9);
    }
    for (const tl of this.torchLights) {
      tl.light.intensity = tl.baseInt * (0.88 + 0.16 * Math.sin(this.time * 11.4 + tl.seed) + 0.08 * Math.cos(this.time * 19.7 + tl.seed));
    }

    // Nhịp thở mạch Long Mạch dưới sàn đá
    if (this.floorMat && this.phase === 'select') {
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
        const pulse = m.s * (0.75 + 0.3 * Math.sin(this.time * 5 + i));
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

    if (this.phase === 'select') {
      // Cập nhật diễn hoạt Song Tượng ở Bước 2 (gender) & Nhân vật Bản Mệnh ở Bước 3 (element)
      if (this.statues && (this.step === 'gender' || this.step === 'element')) {
        if (this.step === 'gender' && this.statueShowcaseT > 0) {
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
          if (!st.holder.visible) continue;
          const isAwake = this.step === 'element' ? k === this.gender : this.genderAwakened === k;
          if (this.step === 'gender') {
            const wantZ = isAwake ? 0.22 : -0.10;
            const wantScale = isAwake ? 1.05 : 0.95;
            st.holder.position.z += (wantZ - st.holder.position.z) * (1 - Math.exp(-8 * dt));
            const curS = st.holder.scale.x;
            st.holder.scale.setScalar(curS + (wantScale - curS) * (1 - Math.exp(-8 * dt)));
          }
          // Nam đứng dáng Alert chiến binh (calm: false), Nữ đứng dáng kiếm nữ uyển chuyển (calm: !isAwake || idle)
          const useCalm = k === 'nu' && !st.hero.st.move;
          const glowCol = isAwake ? th.css : '#555c68';
          st.hero.update(dt, { speed: 0, run: 0, calm: useCalm, glow: glowCol });
        }

        if (this.step === 'element' && this.footRing?.mesh) {
          this.footRing.mesh.visible = true;
          this.footRing.mesh.position.set(this.anchorPos.x, this.anchorPos.y + 0.09, this.anchorPos.z + 0.18);
        }
      }

      // Cập nhật 5 Tinh thể Ngũ Hành xoay quanh bàn trận đồ ở Bước 3
      if (this.step === 'element') {
        for (const r of this.elemRunes) {
          const active = r.key === this.element;
          const orbitA = r.baseAng + this.time * 0.28;
          r.group.position.set(
            Math.cos(orbitA) * 2.08,
            0.52 + Math.sin(this.time * 2.4 + r.baseAng) * 0.08 + (active ? 0.16 : 0),
            Math.sin(orbitA) * 1.78 + 0.18,
          );
          r.crystal.rotation.y = this.time * (active ? 2.6 : 1.1);
          r.haloRing.rotation.z = this.time * 1.8;
          const sc = active ? 1.38 : 0.88;
          r.group.scale.setScalar(sc);
          r.cMat.emissiveIntensity = active ? 1.25 : 0.42;
          r.ringMat.opacity = active ? 0.92 : 0.32;
        }
      }

      // Cập nhật Vòng xoay 12 Thần Binh 3D ở Bước 4
      if (this.step === 'weapon') {
        this.ringAngle += (this.targetRingAngle - this.ringAngle) * (1 - Math.exp(-10.5 * dt));
        this.ringGroup.rotation.y = this.ringAngle;

        for (const n of this.weaponNodes) {
          const worldAng = n.baseAngle + this.ringAngle;
          const frontness = Math.max(0, (Math.cos(worldAng) + 1) * 0.5);
          const focus = Math.pow(frontness, 3.2);
          const bob = Math.sin(this.time * 2.2 + n.index * 0.9) * 0.065;
          n.slot.position.y = bob + focus * 0.11;
          n.slot.scale.setScalar(0.78 + focus * 0.36);

          const targetSpin = -this.ringAngle + n.cfg.yawBias + Math.sin(this.time * 1.35 + n.index) * 0.18;
          n.tiltHolder.rotation.y = targetSpin;
          if (n.astralRing) {
            n.astralRing.rotation.z = this.time * 1.4;
            n.astralRing.rotation.x = Math.sin(this.time * 0.9) * 0.35;
            n.astralRing.material.opacity = 0.06 + focus * 0.68;
          }

          const bright = 0.34 + focus * 0.92;
          for (const mat of n.mats) {
            mat.opacity = 0.34 + focus * 0.66;
            mat.color.setRGB(1.04 * bright, 1.0 * bright, 0.94 * bright);
            _col.setHex(th.hex).multiplyScalar(0.1 + focus * 0.3);
            mat.emissive.setRGB(0.2 * bright + _col.r, 0.17 * bright + _col.g, 0.14 * bright + _col.b);
          }
          n.auraMat.opacity = 0.1 + focus * 0.52;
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
      n.auraMat.opacity = ringFade * 0.4;
      if (n.astralRing) n.astralRing.material.opacity = ringFade * 0.6;
    }
    this.ringGroup.visible = ringFade > 0.01;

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

    if (t >= 0.92 && this.torchVfxList?.length) {
      for (const inst of this.torchVfxList) this.game.vfx?.stop?.(inst);
      this.torchVfxList = [];
    }
    const ruinFade = t < 1.12 ? 1 : Math.max(0, 1 - (t - 1.12) / 0.68);
    for (const f of this.fadeMats) f.mat.opacity = f.baseOp * ruinFade;
    for (const tl of this.torchLights) tl.light.intensity = tl.baseInt * ruinFade;
    if (this.skyLight) this.skyLight.intensity = 2.2 * ruinFade;

    const pushK = Math.min(1, t / 1.18);
    const pushEase = 1 - Math.pow(1 - pushK, 2.4);
    const pullOut = t > 1.25 ? Math.pow((t - 1.25) / 0.57, 2) * 1.85 : 0;
    const camZ = 5.88 - pushEase * 2.88 + pullOut;
    const camY = 1.42 - pushEase * 0.16 + pullOut * 0.55;
    const camX = (1 - pushEase) * 0.56 + Math.sin(u * Math.PI) * 0.18;
    this.camPos.set(this.anchorPos.x + camX, this.anchorPos.y + camY, this.anchorPos.z + camZ);
    this.camLook.set(this.anchorPos.x, this.anchorPos.y + 1.18, this.anchorPos.z - pullOut * 0.45);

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
    if (this.torchVfxList?.length) {
      for (const inst of this.torchVfxList) {
        this.game.vfx?.stop?.(inst);
      }
      this.torchVfxList = [];
    }
    if (!this.stageGroup) return;
    this.scene.remove(this.stageGroup);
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
    this.statues = null;
    this.elemRunesGroup = null;
    this.elemRunes = [];
    this.weaponNodes = [];
    this.torchFlames = [];
    this.torchLights = [];
    this.skyLight = null;
    this.mistLayers = [];
    this.fadeMats = [];
    this.motesMesh = null;
  }
}

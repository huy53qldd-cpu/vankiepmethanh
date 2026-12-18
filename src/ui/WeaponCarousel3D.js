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
import { loadProfWeapons, buildFeatherFanModel, buildCrossbowModel, buildSilverNeedlesModel } from '../render/weapons/vu_khi_nghe_moi.js';
import elementsData from '../data/elements.json';
import mainWeaponsData from '../data/skills/main_weapons.json';
import classesData from '../data/classes.json';
import playerCfg from '../data/player.json';
import { BASES, RARITY, itemTierBaseName, makeStarterLoadout, sumStats } from '../items/items.js';
import { reductionPercent } from '../combat/damage.js';

// Chặng 4 — Đài Thần Binh & Nhân Vật Vòng Xoay 3D (3D Weapon & Hero Carousel) theo chuẩn Video mẫu 2:
// - Dựng sảnh phế tích cổ Đông Sơn đuốc cháy huyền ảo trực tiếp trong không gian 3D của màn chơi.
// - Toàn bộ 9 Vũ khí 3D chính (.glb thật + Đoản kiếm Đông Sơn) lơ lửng thành vòng xoay tròn 3D (bán kính 2.48m),
//   tỏa hào quang Ngũ Hành, vuốt ngang hoặc chạm cột huy hiệu bên trái để xoay mượt đưa vũ khí ra chính diện.
// - Cột phải hiển thị bảng THUỘC TÍNH CƠ BẢN bán trong suốt kèm nút XUẤT CHIẾN rực lửa.
// - Khi bấm XUẤT CHIẾN: vòng vũ khí tỏa sáng tan vào hư không, Nhân vật Nam/Nữ hiện thân ngay giữa bệ cổ,
//   tung đúng 1.8 giây động tác tuyệt kỹ thương hiệu hướng thẳng ống kính kèm bùng nổ kim quang & kiếm khí 3D,
//   sau đó nhân vật xoay hướng Tiến (Bắc) và Camera bay vòng mượt mà ra đúng 15.1m sau lưng — KHÔNG CẮT CẢNH ĐEN!

const SKILLS_BY_ID = Object.fromEntries((mainWeaponsData.data || mainWeaponsData).map((s) => [s.id, s]));
const CLASSES_BY_ID = Object.fromEntries((classesData.data || []).map((c) => [c.id, c]));

const ELEMENT_THEME = {
  kim: { hex: 0xffd166, dark: 0x7c5412, rim: '#ffe79e', css: '#f5c451', glow: 'rgba(255, 209, 102, 0.45)' },
  moc: { hex: 0x2de370, dark: 0x0d5c2a, rim: '#9dffbe', css: '#3ae374', glow: 'rgba(45, 227, 112, 0.45)' },
  thuy: { hex: 0x26c6ff, dark: 0x0b4b78, rim: '#a4eeff', css: '#2bc4ff', glow: 'rgba(38, 198, 255, 0.45)' },
  hoa: { hex: 0xff4d1a, dark: 0x7a1605, rim: '#ffb36b', css: '#ff5e2b', glow: 'rgba(255, 77, 26, 0.5)' },
  tho: { hex: 0xe69d35, dark: 0x633c0a, rim: '#ffe09c', css: '#e6a23c', glow: 'rgba(230, 157, 53, 0.45)' },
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
    targetSpan: 1.38,
    tiltZ: -0.22,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.26,
    sigDur: 1.32,
    tagline: 'Trọng kiếm Đông Sơn khắc tượng người, bổ phạt trầm hùng quét sạch chiến trường.',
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
    targetSpan: 1.34,
    tiltZ: -0.24,
    yawBias: 0.26,
    sigMove: 'ngang',
    sigCast: 0.3,
    sigDur: 1.34,
    tagline: 'Lưỡi rìu xéo bằng đồng thau cổ đại, xoay cuồng phong 300° rồi nhảy bổ nứt đất.',
    scopeText: 'Cuồng phong 300° (10 mục tiêu)',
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
    targetSpan: 1.48,
    tiltZ: -0.26,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.26,
    sigDur: 1.32,
    tagline: 'Mũi giáo đồng bén ngọt như sấm chớp, đâm lao tốc độ cao và quét thương phá vây.',
    scopeText: 'Đâm xuyên phá & Quét thương',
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
    tagline: 'Thần nỏ Cổ Loa báng gỗ lim hộp tên đồng, nhả cò bắn tỏa loạt 5 mũi tên đồng xuyên giáp.',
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
    targetSpan: 1.24,
    tiltZ: -0.24,
    yawBias: 0.22,
    sigMove: 'ngang',
    sigCast: 0.24,
    sigDur: 1.28,
    tagline: 'Thanh đoản kiếm sắc lẹm gắn bó thuở sơ nhập giang hồ, xuất chiêu lanh lẹ như chớp giật.',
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
    targetSpan: 0.82,
    tiltZ: -0.14,
    yawBias: 0.16,
    haloRing: true,
    sigMove: 'nhip_3',
    sigCast: 0.34,
    sigDur: 1.32,
    tagline: 'Mảnh ngọc cổ khắc bóng Chim Lạc truyền linh khí qua song chưởng, điểm kích chuẩn xác.',
    scopeText: 'Pháp cầu tầm xa 10m',
    iconSvg: '<polygon points="12,2 18,8 15.5,21 8.5,21 6,8"/>',
  },
];

const protoCache = new Map();

function makeSwordBladeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, '#96a5ba');
  g.addColorStop(0.28, '#4e5868');
  g.addColorStop(0.5, '#1d222b');
  g.addColorStop(0.72, '#4e5868');
  g.addColorStop(1, '#96a5ba');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 512);

  // Rãnh huyết đồng cổ khắc dọc thân kiếm để chống lóa Bloom trắng
  ctx.strokeStyle = '#c8963e';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 36, 20, 440);
  for (let y = 60; y < 450; y += 36) {
    ctx.beginPath();
    ctx.moveTo(58, y);
    ctx.lineTo(70, y + 14);
    ctx.lineTo(58, y + 24);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildProceduralShortSword() {
  const group = new THREE.Group();
  const bladeTex = makeSwordBladeTexture();
  const steel = new THREE.MeshStandardMaterial({
    map: bladeTex,
    emissiveMap: bladeTex,
    color: 0x8f9bad,
    emissive: 0x222834,
    metalness: 0.56,
    roughness: 0.36,
    flatShading: true,
  });
  const bronze = new THREE.MeshStandardMaterial({
    map: bladeTex,
    emissiveMap: bladeTex,
    color: 0xd49a38,
    emissive: 0x3b2406,
    metalness: 0.65,
    roughness: 0.34,
  });
  const crimson = new THREE.MeshStandardMaterial({
    color: 0x8f1d16,
    emissive: 0x260604,
    roughness: 0.68,
  });

  // Lưỡi kiếm vát kim cương sắc lẹm dọc trục +Y (tổng chiều cao ~1.24m vừa khít khung hình)
  const bladeGeo = new THREE.CylinderGeometry(0.038, 0.056, 0.78, 4);
  bladeGeo.scale(1.15, 1, 0.28);
  const blade = new THREE.Mesh(bladeGeo, steel);
  blade.position.y = 0.18;
  group.add(blade);

  const tipGeo = new THREE.ConeGeometry(0.038, 0.2, 4);
  tipGeo.scale(1.15, 1, 0.28);
  const tip = new THREE.Mesh(tipGeo, steel);
  tip.position.y = 0.67;
  group.add(tip);

  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.58, 0.034), bronze);
  fuller.position.y = 0.14;
  group.add(fuller);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.058, 0.07), bronze);
  guard.position.y = -0.21;
  group.add(guard);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.22, 10), crimson);
  grip.position.y = -0.35;
  group.add(grip);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), bronze);
  pommel.position.y = -0.49;
  group.add(pommel);

  return group;
}

// Chuẩn hóa mọi GLB vũ khí: trục dài nhất dựng dọc +Y, mặt bản rộng nhất hướng ra mặt phẳng X (đối diện ống kính), tâm tại (0,0,0)
function normalizeGlbForDisplay(srcScene, targetSpan = 1.6, addBowstring = false) {
  const holder = new THREE.Group();
  srcScene.updateMatrixWorld(true);
  const rawMeshes = [];
  const allPts = [];
  const v = new THREE.Vector3();

  srcScene.traverse((o) => {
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

  // Trục dài nhất -> Y (đứng thẳng), trục rộng nhì -> X (bề bản lưỡi/cánh cung khoe rõ trước ống kính), trục mỏng nhất -> Z
  const axY = dims[0].axis;
  const axX = dims[1].axis;
  const axZ = dims[2].axis;
  const maxSpan = Math.max(0.001, dims[0].len);
  const scale = targetSpan / maxSpan;

  // Bảo đảm định thức phép hoán vị trục = +1 để không bị lật pháp tuyến (inverted normals)
  const permSign = (axX === (axY + 1) % 3 && axZ === (axY + 2) % 3) ? 1 : -1;

  for (const item of rawMeshes) {
    const pos = item.geo.attributes.position;
    const cArr = [center.x, center.y, center.z];
    for (let i = 0; i < pos.count; i++) {
      const raw = [pos.getX(i) - cArr[0], pos.getY(i) - cArr[1], pos.getZ(i) - cArr[2]];
      const nx = raw[axX] * scale;
      const ny = raw[axY] * scale;
      const nz = raw[axZ] * scale * permSign;
      pos.setXYZ(i, nx, ny, nz);
    }
    item.geo.computeVertexNormals();
    item.geo.computeBoundingBox();
    item.geo.computeBoundingSphere();

    const baseMat = Array.isArray(item.mat) ? item.mat[0] : item.mat;
    const mat = new THREE.MeshStandardMaterial({
      map: baseMat?.map || null,
      normalMap: baseMat?.normalMap || null,
      emissiveMap: baseMat?.map || null,
      color: new THREE.Color(1.55, 1.48, 1.38),
      emissive: new THREE.Color(0.45, 0.4, 0.34),
      roughness: 0.42,
      metalness: 0.36,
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
          g.scale.setScalar(2.15);
          g.position.y = -0.04;
          g.rotation.y = Math.PI * 0.45;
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

// Vẽ mặt bệ đá Trống Đồng Đông Sơn 512x512 cho sảnh phế tích cổ
function makeAltarTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 254);
  bg.addColorStop(0, '#271e18');
  bg.addColorStop(0.55, '#191412');
  bg.addColorStop(0.88, '#100d0d');
  bg.addColorStop(1, 'rgba(10,8,9,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Các vòng hoa văn Đông Sơn khắc chìm trên đá cổ
  ctx.strokeStyle = 'rgba(232, 182, 84, 0.52)';
  for (const [r, w] of [[236, 4], [218, 2], [174, 3], [128, 2], [72, 3]]) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ngôi sao Mặt Trời 12 cánh giữa bệ
  ctx.fillStyle = 'rgba(244, 194, 92, 0.42)';
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const rad = i % 2 === 0 ? 64 : 26;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // 18 vạch khắc cổ ngữ vòng ngoài
  ctx.strokeStyle = 'rgba(240, 190, 95, 0.36)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI * 2) / 18;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 182, cy + Math.sin(a) * 182);
    ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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

const _dummy = new THREE.Object3D();
const _col = new THREE.Color();
const _basePt = new THREE.Vector3();
const _tipPt = new THREE.Vector3();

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
    this.time = 0;
    this.manifestT = 0;
    this.manifestDur = 1.82;
    this.burstDone = false;
    this.secondBeatTriggered = false;

    this.gender = game.player.gender || 'nam';
    this.element = game.player.element || 'hoa';
    this.selectedIdx = 0;
    this.ringAngle = 0;
    this.targetRingAngle = 0;

    this.anchorPos = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();

    this.stageGroup = null;
    this.weaponNodes = [];
    this.torchFlames = [];
    this.fadeMats = [];
    this.motesMesh = null;
    this.motesData = [];
    this.altarGlowMat = null;
    this.centerSpotlightMat = null;

    this.altarTex = makeAltarTexture();
    this.glowTex = makeRadialGlowTexture();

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
    this.el.innerHTML = `
      <div class="wc-drag-zone" title="Vuốt ngang để xoay vòng Thần Binh 3D"></div>
      <div class="wc-burst-flash"></div>

      <header class="wc-header">
        <div class="wc-brand">VẠN KIẾP MÊ THÀNH · ĐÀI THẦN BINH</div>
        <div class="wc-hint">Vuốt ngang hoặc chạm huy hiệu để xoay vòng Vũ Khí 3D</div>
      </header>

      <div class="wc-top-bar">
        <div class="wc-gender-group">
          <button type="button" class="wc-gender-btn" data-gender="nam">Nam Hiệp</button>
          <button type="button" class="wc-gender-btn" data-gender="nu">Nữ Hiệp</button>
        </div>
        <div class="wc-elem-group">
          ${Object.entries(elementsData.palettes)
            .map(
              ([k, p]) =>
                `<button type="button" class="wc-elem-btn" data-el="${k}" style="--el-c:${ELEMENT_THEME[k].css}">${p.name}</button>`,
            )
            .join('')}
        </div>
      </div>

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
        <div class="wc-divider"><span>THUỘC TÍNH CƠ BẢN</span></div>
        <div class="wc-stat-rows" data-native-touch></div>
        <button type="button" id="btn-carousel-launch" class="wc-launch-btn">XUẤT CHIẾN</button>
      </section>
    `;

    this.elBtns = [...this.el.querySelectorAll('.wc-elem-btn')];
    this.genderBtns = [...this.el.querySelectorAll('.wc-gender-btn')];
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
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());

    // Trang chặn touchstart/touchend mặc định trong blockBrowserZoom.js để khóa zoom Safari iPhone,
    // khiến trình duyệt di động không sinh sự kiện 'click'. Dùng pointerdown/pointerup trực tiếp cho mọi nút.
    const bindInstantTap = (btn, handler) => {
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

    for (const btn of this.genderBtns) {
      bindInstantTap(btn, () => {
        if (this.phase !== 'select') return;
        this.gender = btn.dataset.gender;
        this.sound?.play('nut');
        this._refreshUi();
      });
    }

    for (const btn of this.elBtns) {
      bindInstantTap(btn, () => {
        if (this.phase !== 'select') return;
        this.element = btn.dataset.el;
        this.sound?.play('nut');
        this._syncElementColors();
        this._refreshUi();
      });
    }

    for (const btn of this.emblemBtns) {
      bindScrollSafeTap(btn, () => {
        if (this.phase !== 'select') return;
        this.selectIndex(Number(btn.dataset.idx));
      });
    }

    bindInstantTap(this.el.querySelector('.wc-prev'), () => {
      if (this.phase === 'select') this.stepWeapon(-1);
    });
    bindInstantTap(this.el.querySelector('.wc-next'), () => {
      if (this.phase === 'select') this.stepWeapon(1);
    });

    bindInstantTap(this.launchBtn, () => {
      if (this.phase === 'select') this.launch();
    });

    // Vuốt ngang trên vùng sân khấu 3D để quay mượt vòng xoay vũ khí
    let dragging = false;
    let startX = 0;
    let startAngle = 0;

    this.dragZone.addEventListener('pointerdown', (e) => {
      if (this.phase !== 'select') return;
      dragging = true;
      startX = e.clientX;
      startAngle = this.targetRingAngle;
      this.dragZone.setPointerCapture?.(e.pointerId);
    });

    this.dragZone.addEventListener('pointermove', (e) => {
      if (!dragging || this.phase !== 'select') return;
      const dx = e.clientX - startX;
      const stepRad = (Math.PI * 2) / CAROUSEL_WEAPONS.length;
      this.targetRingAngle = startAngle + (dx / 150) * stepRad;
      const rawIdx = Math.round(-this.targetRingAngle / stepRad);
      const n = CAROUSEL_WEAPONS.length;
      const normIdx = ((rawIdx % n) + n) % n;
      if (normIdx !== this.selectedIdx) {
        this.selectedIdx = normIdx;
        this.sound?.play('nut');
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
        if (this.phase !== 'select') return;
        if (e.target.closest('.wc-left-rail')) return;
        e.preventDefault();
        this.stepWeapon(e.deltaY > 0 ? 1 : -1);
      },
      { passive: false },
    );

    window.addEventListener('keydown', (e) => {
      if (this.phase !== 'select') return;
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
    });
  }

  stepWeapon(dir) {
    const n = CAROUSEL_WEAPONS.length;
    this.selectIndex(((this.selectedIdx + dir) % n + n) % n);
  }

  selectIndex(idx, instant = false) {
    const n = CAROUSEL_WEAPONS.length;
    const stepRad = (Math.PI * 2) / n;
    const desired = -idx * stepRad;
    // Quay theo cung ngắn nhất trên vòng tròn 360°
    let diff = ((desired - this.targetRingAngle + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    this.targetRingAngle += diff;
    if (instant) this.ringAngle = this.targetRingAngle;
    const changed = this.selectedIdx !== idx;
    this.selectedIdx = idx;
    if (changed && !instant) this.sound?.play('chem', 'charge', this.anchorPos);
    this._refreshUi();
  }

  open({ gender, element, weaponId } = {}) {
    this.onBeforeOpen?.();

    this.gender = gender || this.game.player.gender || 'nam';
    this.element = element || this.game.player.element || 'hoa';
    const curWeapon = weaponId || this.game.weapon || 'ds_kd';
    const foundIdx = CAROUSEL_WEAPONS.findIndex((w) => w.id === curWeapon);
    const startIdx = foundIdx >= 0 ? foundIdx : 0;

    this.anchorPos.copy(this.game.player.pos);
    this._buildStage3D();

    // Ẩn nhân vật và HUD chiến đấu trong lúc ngắm vòng xoay Thần Binh 3D (như đoạn 00:01-00:08 Video mẫu 2)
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
    this._refreshUi();
    this.update(0.016);
  }

  _buildStage3D() {
    this._disposeStage3D();

    const g = new THREE.Group();
    g.name = 'weapon_carousel_ruin_stage';
    g.position.copy(this.anchorPos);
    this.stageGroup = g;
    this.weaponNodes = [];
    this.torchFlames = [];
    this.fadeMats = [];

    // 1. Vòm phế tích đá đen mờ che hậu cảnh xa lúc chọn vũ khí, tự tan mượt khi xuất chiến
    const vaultMat = new THREE.MeshBasicMaterial({
      color: 0x0b090e,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 8.5, 28, 1, true), vaultMat);
    vault.position.y = 3.2;
    g.add(vault);
    this.fadeMats.push({ mat: vaultMat, baseOp: 0.94 });

    // Mặt sàn đá cổ sẫm dưới bệ để nuốt nền gạch mê cung lúc đang chọn vũ khí
    const darkFloorMat = new THREE.MeshBasicMaterial({
      color: 0x0c0a0d,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const darkFloor = new THREE.Mesh(new THREE.CircleGeometry(8.6, 36), darkFloorMat);
    darkFloor.rotation.x = -Math.PI / 2;
    darkFloor.position.y = 0.014;
    g.add(darkFloor);
    this.fadeMats.push({ mat: darkFloorMat, baseOp: 0.92 });

    // 2. Bệ đá Trống Đồng Đông Sơn khắc cổ ngữ ở tâm vòng xoay
    const altarMat = new THREE.MeshBasicMaterial({
      map: this.altarTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const altar = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), altarMat);
    altar.rotation.x = -Math.PI / 2;
    altar.position.y = 0.026;
    g.add(altar);
    this.fadeMats.push({ mat: altarMat, baseOp: 0.96 });

    // Quầng hào quang nguyên tố dưới tâm vũ khí chính diện
    this.altarGlowMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: ELEMENT_THEME[this.element].hex,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spotFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), this.altarGlowMat);
    spotFloor.rotation.x = -Math.PI / 2;
    spotFloor.position.set(0, 0.032, 2.35);
    g.add(spotFloor);
    this.fadeMats.push({ mat: this.altarGlowMat, baseOp: 0.52 });

    // Luồng sáng Spotlight mềm đứng ngay sau vũ khí đang được chọn
    this.centerSpotlightMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: ELEMENT_THEME[this.element].hex,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const backHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.4), this.centerSpotlightMat);
    backHalo.position.set(0, 1.24, 2.18);
    g.add(backHalo);
    this.fadeMats.push({ mat: this.centerSpotlightMat, baseOp: 0.22 });

    // 3. 6 Cột đá phế tích cổ + cổng vòm gãy + 4 Đài đuốc rực lửa ở hậu cảnh (-Z, ±X)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x262129,
      emissive: 0x100d12,
      roughness: 0.88,
      metalness: 0.12,
      transparent: true,
      opacity: 1,
    });
    this.fadeMats.push({ mat: stoneMat, baseOp: 1 });

    const bronzeTrimMat = new THREE.MeshStandardMaterial({
      color: 0x8f6b32,
      emissive: 0x2c1d08,
      roughness: 0.5,
      metalness: 0.45,
      transparent: true,
      opacity: 1,
    });
    this.fadeMats.push({ mat: bronzeTrimMat, baseOp: 1 });

    const pillarSpots = [
      [-3.8, -3.4, 4.2, true],
      [-1.7, -4.4, 4.6, true],
      [1.7, -4.4, 4.6, true],
      [3.8, -3.4, 4.0, true],
      [-4.9, -0.6, 3.5, false],
      [4.9, -0.6, 3.7, false],
    ];

    for (const [px, pz, h, hasTorch] of pillarSpots) {
      const col = new THREE.Group();
      col.position.set(px, 0, pz);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.92), stoneMat);
      plinth.position.y = 0.19;
      col.add(plinth);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, h, 8), stoneMat);
      shaft.position.y = 0.38 + h * 0.5;
      col.add(shaft);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.18, 8), bronzeTrimMat);
      band.position.y = 1.95;
      col.add(band);

      if (hasTorch) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.48), bronzeTrimMat);
        arm.position.set(0, 2.05, 0.38);
        col.add(arm);

        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.09, 0.22, 8), bronzeTrimMat);
        cup.position.set(0, 2.15, 0.56);
        col.add(cup);

        const flameMat = new THREE.MeshBasicMaterial({
          color: 0xff8c24,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.fadeMats.push({ mat: flameMat, baseOp: 0.92 });

        const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 7), flameMat);
        flameOuter.position.set(0, 2.46, 0.56);
        col.add(flameOuter);

        const flameGlowMat = new THREE.MeshBasicMaterial({
          map: this.glowTex,
          color: 0xff7b1c,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        this.fadeMats.push({ mat: flameGlowMat, baseOp: 0.55 });

        const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), flameGlowMat);
        halo.position.set(0, 2.45, 0.58);
        col.add(halo);

        this.torchFlames.push({ mesh: flameOuter, halo, seed: px * 1.7 + pz });
      }
      g.add(col);
    }

    // Dầm cổng đá cổ bắc ngang hai cột giữa hậu cảnh
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.48, 0.76), stoneMat);
    lintel.position.set(0, 4.95, -4.4);
    lintel.rotation.z = 0.03;
    g.add(lintel);

    // 4. Vòng xoay tròn 9 Vũ khí 3D (.glb thật) bán kính 2.48m, tâm cao 1.24m để 100% mũi thương/kiếm/cung nằm gọn trong khung 16:9
    this.ringGroup = new THREE.Group();
    this.ringGroup.position.set(0, 1.24, 0);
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

      // Pháp khí nhỏ (Mảnh ngọc, Chuỗi cườm) có thêm vòng kim luân Đông Sơn xoay quanh
      let astralRing = null;
      if (w.haloRing) {
        const rMat = new THREE.MeshBasicMaterial({
          color: ELEMENT_THEME[this.element].hex,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        astralRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 36), rMat);
        tiltHolder.add(astralRing);
      }

      // Đĩa hào quang nhỏ lơ lửng ngay dưới chuôi từng vũ khí
      const auraMat = new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: ELEMENT_THEME[this.element].hex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const baseAura = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), auraMat);
      baseAura.rotation.x = -Math.PI / 2;
      baseAura.position.y = -0.92;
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

    // 5. 64 Hạt tàn lửa đuốc & linh quang nguyên tố bay lơ lửng (1 InstancedMesh duy nhất, 60 FPS)
    const moteCount = 64;
    const moteGeo = new THREE.OctahedronGeometry(0.036, 0);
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
        r: 1.1 + Math.random() * 4.2,
        a: Math.random() * Math.PI * 2,
        y: 0.15 + Math.random() * 3.6,
        vy: 0.32 + Math.random() * 0.55,
        va: (Math.random() - 0.5) * 0.45,
        s: 0.6 + Math.random() * 1.15,
        isElem: i % 2 === 0,
      });
    }
    g.add(this.motesMesh);

    this.scene.add(g);
  }

  _syncElementColors() {
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.hoa;
    if (this.altarGlowMat) this.altarGlowMat.color.setHex(th.hex);
    if (this.centerSpotlightMat) this.centerSpotlightMat.color.setHex(th.hex);
    for (const n of this.weaponNodes) {
      n.auraMat.color.setHex(th.hex);
      if (n.astralRing) n.astralRing.material.color.setHex(th.hex);
    }
  }

  _computePreviewStats(w) {
    const sk = SKILLS_BY_ID[w.id] || SKILLS_BY_ID.tt_dk;
    const cls = w.jobId ? CLASSES_BY_ID[w.jobId] : null;
    const elMods = {
      kim: { syn: 42, crit: 4, passive: 'Kim Cốt (Phá giáp & sắc bén)' },
      moc: { syn: 36, crit: 2, passive: 'Sinh Sinh Bất Tức (Độc & hồi phục)' },
      thuy: { syn: 38, crit: 3, passive: 'Hàn Khí (Làm chậm & sương băng)' },
      hoa: { syn: 48, crit: 4, passive: 'Liệt Diễm Tâm (Thiêu đốt bạo phát)' },
      tho: { syn: 40, crit: 1, passive: 'Hậu Thổ (Hộ thể kiên cố)' },
    };
    const em = elMods[this.element] || elMods.hoa;
    const genderCrit = this.gender === 'nu' ? 2 : 0;

    // Mô phỏng chính xác 100% bộ trang bị Tân Thủ (hoặc đồ đang mặc nếu đã cày lên Giai cao) theo toán học LMHT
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
      ['Nội tại Ngũ Hành', em.passive],
      ['Pháp bảo phụ', w.subLabel],
      ['Lực chiến tổng', power, true],
    ];
  }

  _refreshUi() {
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    const elInfo = elementsData.palettes[this.element];
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.hoa;

    this.el.style.setProperty('--wc-accent', th.css);
    this.el.style.setProperty('--wc-glow', th.glow);

    for (const b of this.genderBtns) b.classList.toggle('active', b.dataset.gender === this.gender);
    for (const b of this.elBtns) b.classList.toggle('active', b.dataset.el === this.element);
    for (const b of this.emblemBtns) {
      const on = Number(b.dataset.idx) === this.selectedIdx;
      b.classList.toggle('active', on);
    }

    const genderLabel = this.gender === 'nu' ? 'Nữ Hiệp' : 'Nam Hiệp';
    this.cardBadge.textContent = `${genderLabel} · ${w.jobLabel} · Hành ${elInfo.name}`;
    this.cardTitle.textContent = w.title.toUpperCase();
    this.cardDesc.textContent = w.tagline;

    const rows = this._computePreviewStats(w);
    this.statRowsEl.innerHTML = rows
      .map(
        ([k, val, hi]) =>
          `<div class="wc-stat-row${hi ? ' power' : ''}"><span>${k}</span><b>${val}</b></div>`,
      )
      .join('');
  }

  // Tia hạt tinh tế cỡ điện ảnh (0.10m-0.16m) tỏa ngang hai bên lưng nhân vật khi camera ở cự ly cận 2.95m (không che mặt/cánh cung!)
  _emitCinemaSparks(origin, count = 18) {
    const ew = this.game.elementalWake;
    if (!ew) return;
    ew.flashFloorPool(this.anchorPos.x, this.anchorPos.z, this.element, 3.6, 0.52, 0.65);
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spreadA = (side * (0.35 + Math.random() * 0.95));
      const spd = 2.2 + Math.random() * 3.8;
      ew.emitParticle({
        x: origin.x + side * (0.18 + Math.random() * 0.35),
        y: origin.y + (Math.random() - 0.3) * 0.45,
        z: this.anchorPos.z - 0.15 + (Math.random() - 0.5) * 0.3,
        vx: Math.sin(spreadA) * spd,
        vy: 1.2 + Math.random() * 2.8,
        vz: -Math.abs(Math.cos(spreadA)) * spd * 0.45,
        element: this.element,
        size: 0.09 + Math.random() * 0.07,
        stretch: 1.6,
        life: 0.75 + Math.random() * 0.45,
      });
    }
  }
  launch() {
    if (this.phase !== 'select') return;
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    this.sound?.play('len_tang', 'burst', this.anchorPos);

    // Trang bị đồng bộ Giới tính + Ngũ hành + Nghề + Vũ khí 3D + Pháp bảo 3D
    this.game.applyArsenalLoadout({
      gender: this.gender,
      element: this.element,
      jobId: w.jobId,
      weaponId: w.id,
      subId: w.subId,
    });

    // Hiện thân nhân vật ngay chính tâm bệ đá, quay mặt trực diện về phía ống kính (+Z)
    const p = this.game.player;
    p.pos.copy(this.anchorPos);
    p.velocity?.set(0, 0, 0);
    p.targetYaw = 0.14;
    p.obj.position.copy(this.anchorPos);
    p.obj.position.y = 0.46; // đáp nhẹ từ không trung xuống bệ đá trong 0.36s đầu (chuẩn Video mẫu 2 00:09-00:11!)
    p.obj.rotation.set(0, 0.14, 0);
    p.obj.visible = true;
    if (this.footRing?.mesh) this.footRing.mesh.visible = true;

    p.model.stop();
    // Khởi phát nhịp ra đòn mở màn lấy thế, sau đó ở t=0.42s sẽ bung đòn Tuyệt Kỹ Thương Hiệu (Finisher) hướng thẳng ống kính!
    const warmupMove = w.sigMove === 'ngang' ? 'cheo_trai' : 'nhip_1';
    p.model.play(warmupMove, 0.08, 0.42, null, 0.2);

    // Cột linh quang Ngũ Hành bùng sáng ngay dưới chân khi nhân vật giáng thế (hạt tỏa sang hai bên, không chắn ống kính cận!)
    this.game.vfx.play('len_tang', {
      element: this.element,
      origin: this.anchorPos,
      radius: 1.35,
      unscaled: true,
    });
    this._emitCinemaSparks(new THREE.Vector3(this.anchorPos.x, 0.95, this.anchorPos.z), 16);

    this.phase = 'manifest';
    this.manifestT = 0;
    this.burstDone = false;
    this.secondBeatTriggered = false;
    this.el.classList.add('launching');
  }

  update(dt) {
    if (this.phase === 'closed' || !this.stageGroup) return;
    this.time += dt;
    const th = ELEMENT_THEME[this.element] || ELEMENT_THEME.hoa;

    // Nhấp nháy lửa đuốc phế tích cổ
    for (const tf of this.torchFlames) {
      const flick = 0.88 + Math.sin(this.time * 13.5 + tf.seed) * 0.12 + Math.cos(this.time * 23.1 + tf.seed) * 0.06;
      tf.mesh.scale.set(flick, 0.92 + (flick - 0.88) * 1.4, flick);
      tf.halo.scale.setScalar(0.95 + (flick - 0.88) * 0.9);
    }

    // Cập nhật 64 hạt tàn lửa & linh quang nguyên tố bay lên
    if (this.motesMesh) {
      for (let i = 0; i < this.motesData.length; i++) {
        const m = this.motesData[i];
        m.y += m.vy * dt;
        m.a += m.va * dt;
        if (m.y > 3.9) m.y = 0.12;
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
      // Nội suy mượt góc vòng xoay 3D
      this.ringAngle += (this.targetRingAngle - this.ringAngle) * (1 - Math.exp(-10.5 * dt));
      this.ringGroup.rotation.y = this.ringAngle;

      for (const n of this.weaponNodes) {
        const worldAng = n.baseAngle + this.ringAngle;
        // cos(worldAng) = +1 khi ở chính diện gần camera nhất (+Z), -1 khi ở xa phía sau (-Z)
        const frontness = Math.max(0, (Math.cos(worldAng) + 1) * 0.5);
        const focus = Math.pow(frontness, 3.2);
        const bob = Math.sin(this.time * 2.2 + n.index * 0.9) * 0.065;
        n.slot.position.y = bob + focus * 0.1;

        const sc = 0.78 + focus * 0.36;
        n.slot.scale.setScalar(sc);

        // Khử chính xác góc quay cha (ringAngle) để MỌI vũ khí khi ra chính diện đều khoe đúng mặt bản rộng (cánh cung/lưỡi rìu/thân kiếm) trước ống kính!
        const targetSpin = -this.ringAngle + n.cfg.yawBias + Math.sin(this.time * 1.35 + n.index) * 0.18;
        n.tiltHolder.rotation.y = targetSpin;
        if (n.astralRing) {
          n.astralRing.rotation.z = this.time * 1.4;
          n.astralRing.rotation.x = Math.sin(this.time * 0.9) * 0.35;
          n.astralRing.material.opacity = 0.06 + focus * 0.68;
        }

        const bright = 0.28 + focus * 0.94;
        for (const mat of n.mats) {
          mat.opacity = 0.3 + focus * 0.7;
          mat.color.setRGB(1.02 * bright, 0.98 * bright, 0.92 * bright);
          _col.setHex(th.hex).multiplyScalar(0.1 + focus * 0.28);
          mat.emissive.setRGB(0.18 * bright + _col.r, 0.15 * bright + _col.g, 0.13 * bright + _col.b);
        }
        n.auraMat.opacity = 0.08 + focus * 0.48;
      }

      // Camera cự ly chuẩn 5.88m: thu trọn 100% từ đốc tới mũi mọi vũ khí dài (Trường Thương, Đại Kiếm, Cung Đỏ, Gậy Thần) mà không chạm mép trên
      const swayX = Math.sin(this.time * 0.65) * 0.032;
      const swayY = Math.cos(this.time * 0.85) * 0.02;
      this.camPos.set(this.anchorPos.x + 0.56 + swayX, this.anchorPos.y + 1.38 + swayY, this.anchorPos.z + 5.88);
      this.camLook.set(this.anchorPos.x + 0.62, this.anchorPos.y + 1.24, this.anchorPos.z + 1.85);
      return;
    }

    // === PHASE: 'manifest' (1.82s Nhân vật hiện thân tung Tuyệt Kỹ Thương Hiệu hướng ống kính -> nối mượt ra 15.1m sau lưng) ===
    this.manifestT += dt;
    const t = this.manifestT;
    const u = Math.min(1, t / this.manifestDur);
    const w = CAROUSEL_WEAPONS[this.selectedIdx];
    const p = this.game.player;

    // 1. Vòng 9 vũ khí 3D dạt rộng ra ngoài và tan thành linh quang trong 0.48s đầu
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

    // 2. Nhân vật đáp từ +0.46m xuống mặt bệ đá (0..0.34s), tung đòn Finisher hướng ống kính (0.38s..1.42s), rồi xoay hướng Bắc (1.42s..1.82s)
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
      this._emitCinemaSparks(new THREE.Vector3(this.anchorPos.x, 1.2, this.anchorPos.z), 14);
      this.sound?.play('chem', 'burst', this.anchorPos);
    }

    // Quay mặt về phía ống kính suốt 1.40s đầu để khoe trọn chiêu thức, rồi xoay mượt về hướng tiến của Camera (ví dụ Tây Bắc ở yaw 45°) ở 1.40s..1.82s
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

    // Chạy diễn hoạt xương thật (dải Kiếm Khí Ngũ Hành 3D tự thu mẫu lưỡi vũ khí qua elementalWake.update!)
    p.model.update(dt, { speed: 0, run: 0, backpedal: false, calm: false });
    this.game.subVisual?.update(dt);

    // Đỉnh điểm ra đòn (t = 1.08s, khớp khoảnh khắc 00:14 của Video mẫu 2): chớp kim quang chữ X vừa vặn tại đầu vũ khí + tia hạt điện ảnh hai bên!
    if (!this.burstDone && t >= 1.08) {
      this.burstDone = true;
      const muz = p.model.muzzle ? p.model.muzzle(new THREE.Vector3()) : new THREE.Vector3(this.anchorPos.x, 1.35, this.anchorPos.z + 0.5);
      this.game.critFlashes?.spawn(muz, this.element, 1.05);
      this._emitCinemaSparks(muz, 22);
      this.burstFlashEl.classList.add('on');
      this.rig.punchFov(-2.8, 0.26);
      this.sound?.play('nhat_do', 'burst', this.anchorPos);
    }

    // 3. Làm tan mượt vòm phế tích từ 1.12s -> 1.80s để mở thông tầm mắt ra thung lũng/mê thành thật phía trước
    const ruinFade = t < 1.12 ? 1 : Math.max(0, 1 - (t - 1.12) / 0.68);
    for (const f of this.fadeMats) f.mat.opacity = f.baseOp * ruinFade;

    // 4. Đường bay Camera cận cảnh 1.82s: lướt ép sát ngực/vũ khí (5.88m -> 2.95m) đón cú vung đòn, rồi bàn giao sang CameraRig bay vọt ra 15.1m!
    const pushK = Math.min(1, t / 1.18);
    const pushEase = 1 - Math.pow(1 - pushK, 2.4);
    const pullOut = t > 1.25 ? Math.pow((t - 1.25) / 0.57, 2) * 1.85 : 0;
    const camZ = 5.88 - pushEase * 2.88 + pullOut;
    const camY = 1.38 - pushEase * 0.14 + pullOut * 0.55;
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

    // Lưu vị trí ống kính hiện tại và kích hoạt đường bay S-curve lượn vòng vai ra đúng 15.1m sau lưng (KHÔNG cắt cảnh đen!)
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

    this.onLaunched?.(CAROUSEL_WEAPONS[this.selectedIdx], this.element, this.gender);
  }

  _disposeStage3D() {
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
    this.weaponNodes = [];
    this.torchFlames = [];
    this.fadeMats = [];
    this.motesMesh = null;
  }
}

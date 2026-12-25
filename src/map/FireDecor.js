import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeRng } from '../core/rng.js';
import { NearVfx } from '../vfx/NearVfx.js';
import { WALL_KIND_LOW, WALL_KIND_JUNGLE, WALL_KIND_ABYSS } from './MazeGen.js';
import { buildBricks } from './BrickWalls.js';
import { buildJungle } from './Jungle.js';
import { glowPools } from './MazeDecor.js';
import { getBiomeTextureSet } from './BiomeTextures.js';
import { khongKhiCua } from '../render/khongKhi.js';
import { hasRoomModel, loadRoomModels, loadRoots, makeRoots, placeRoomModel } from './RoomModels.js';
import { patchWallOcclusion } from '../render/occlusionFade.js';
import { splitInstances } from '../render/splitInstances.js';

// Hệ Thống Nguồn Sáng & Đèn Bản Địa Đặc Hữu cho 10 Map Vùng 1 (Xóa sạch sự lặp lại cột đèn đường tru_bieu!):
// - Map 1 (Cúc Phương) & mảng tường thành sập Đông Nam Map 2: giữ Trụ Biểu Hoa Sen cổ rêu phong (tru_bieu.glb).
// - Map 2 (bờ suối Đá Bạc): Đá chồng rêu phong cắm đuốc suối (cairn_torch).
// - Map 3 (Bãi cọc Bạch Đằng): Cọc gỗ lim vạt nhọn treo Đèn Bão Dầu cổ trên mặt bùn (bach_dang_lantern).
// - Map 4 (Hang Con Moong): Chậu Lửa Đá Vôi Tiền Sử đục tay (cave_brazier).
// - Map 5 (Thủy động Tràng An): Đài Đèn Hoa Sen Đồng Xanh cổ (lotus_pedestal).
// - Map 6 (Đèo Hải Vân): Hoả Đài Đá Hoa Cương Rọ Sắt chống bão đèo (fortress_brazier).
// - Map 7 (Thung lũng Mai Châu): Cột Gỗ Treo Đèn Lồng Lụa Đỏ bản làng (village_lantern).
// - Map 8 (Địa đạo Củ Chi): Giá Gỗ Cài Đèn Dầu Mù U âm trong vách hầm đất thép (tunnel_lamp — thấp dưới mặt cắt đất!).
// - Map 9 (Chân núi Tản Viên): Đỉnh Lư Đồng Tam Túc Hộ Thánh trang nghiêm (temple_censer).
// - Map 10 (Đỉnh Đầu Rồng): Hỏa Đàn Đá Bazan Sọ Rồng & Vòng Mặt Trời Đông Sơn (dragon_brazier).

const files = import.meta.glob(['../assets/phong-mau/*.jpg', '../assets/phe-tich/*'], { query: '?url', import: 'default', eager: true });
let tex = null;

export async function loadBricks(theme) {
  const load = async (path) => {
    const url = files[`../assets/${path}`];
    if (!url) return null;
    const t = await new THREE.TextureLoader().loadAsync(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const d = theme.images;
  const models = Promise.all([loadRoomModels(), theme.roots && loadRoots()]);
  const [floor, wildFloor, wall, drum, top, leaf, tree, drumSink, rootTrunk, sealObelisk, rotLog] = await Promise.all(
    [
      `${d}/san.jpg`,
      `${d}/dat_rung.jpg`,
      `${d}/tuong.jpg`,
      'phong-mau/trong_dong.jpg',
      `${d}/bui_ram.jpg`,
      `${d}/la.webp`,
      `${d}/cay_da.webp`,
      hasRoomModel('1_trong_dong_co_chim_dat') ? '' : `${d}/trong_dong_chim.webp`,
      hasRoomModel('3_goc_da_co_thu_re_banh') ? '' : `${d}/goc_da_co_thu.webp`,
      hasRoomModel('4_bia_da_tran_yem_gay') ? '' : `${d}/bia_tran_yem.webp`,
      hasRoomModel('5_than_cay_muc_da_reu') ? '' : `${d}/than_cay_muc.webp`,
    ].map((p) => (p ? load(p) : Promise.resolve(null))),
  );
  await models;
  tex = { floor, wildFloor, wall, drum, top, leaf, tree, drumSink, rootTrunk, sealObelisk, rotLog };
}

export function getLoadedDecorTextures() {
  return tex;
}

const FLAME_RANGE = [16, 18];
const near = (list, x, z, d) => list.some((o) => Math.hypot(o.x - x, o.z - z) < d);

const _fixtureCache = new Map();

function pushColoredGeo(list, geo, hex, emissiveWeight = 0) {
  const gi = geo.index ? geo.toNonIndexed() : geo.clone();
  const count = gi.attributes.position.count;
  if (!gi.attributes.normal) gi.computeVertexNormals();
  const col = new THREE.Color(hex);
  const colors = new Float32Array(count * 3);
  const boost = 1 + emissiveWeight;
  for (let i = 0; i < count; i++) {
    colors[i * 3] = col.r * boost;
    colors[i * 3 + 1] = col.g * boost;
    colors[i * 3 + 2] = col.b * boost;
  }
  gi.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  for (const k of Object.keys(gi.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'color') gi.deleteAttribute(k);
  }
  geo.dispose();
  list.push(gi);
}

function getBiomeFixtureSpec(kind) {
  if (_fixtureCache.has(kind)) return _fixtureCache.get(kind);
  const parts = [];
  let flameY = 1.6;
  let flameFwd = 0;
  let radius = 0.11;
  let range = 0.24;
  let useFlameVfx = true;

  if (kind === 'cairn_torch') {
    // Map 2: Chồng đá cuội suối rêu phong cắm đuốc gỗ bọc đồng
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.42, 0).scale(1.15, 0.55, 1.05).translate(0, 0.2, 0), '#60747d');
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.30, 0).scale(1.05, 0.55, 1.0).translate(0, 0.52, 0), '#4d7a6c');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.065, 0.085, 0.92, 7).translate(0, 1.02, 0), '#59402a');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.16, 0.10, 0.22, 8).translate(0, 1.44, 0), '#8f723b');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.11, 7, 6).translate(0, 1.54, 0), '#ff9c38', 0.85);
    flameY = 1.54;
    radius = 0.1;
    range = 0.22;
  } else if (kind === 'bach_dang_lantern') {
    // Map 3: Cọc gỗ lim vạt nhọn bịt đồng đóng nghiêng + tay xà treo Đèn Bão Dầu sông Bạch Đằng
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.12, 0.17, 2.05, 7).rotateX(0.08).translate(0, 1.0, -0.06), '#4a3523');
    pushColoredGeo(parts, new THREE.ConeGeometry(0.13, 0.42, 7).rotateX(0.08).translate(0, 2.22, 0.03), '#628a76');
    pushColoredGeo(parts, new THREE.BoxGeometry(0.09, 0.09, 0.62).translate(0, 1.92, 0.22), '#5c422b');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.17, 0.14, 0.34, 7).translate(0, 1.64, 0.44), '#ff9a36', 0.95);
    pushColoredGeo(parts, new THREE.ConeGeometry(0.23, 0.14, 7).translate(0, 1.85, 0.44), '#3d4f4a');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.16, 0.18, 0.06, 7).translate(0, 1.45, 0.44), '#3d4f4a');
    flameY = 1.62;
    flameFwd = 0.44;
    radius = 0.08;
    range = 0.18;
  } else if (kind === 'cave_brazier') {
    // Map 4: Bếp Lửa Đá Vôi Thạch Nhũ Thấp sát đất (Hang Con Moong — tuyệt đối không giống trụ cột cao!)
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.48, 0.56, 0.18, 8).translate(0, 0.09, 0), '#2b323a');
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.2;
      const tooth = new THREE.ConeGeometry(0.14, 0.52 + (k % 2) * 0.14, 5)
        .rotateX(-0.24)
        .rotateY(a)
        .translate(Math.sin(a) * 0.36, 0.32, Math.cos(a) * 0.36);
      pushColoredGeo(parts, tooth, '#3c454f');
    }
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.24, 0).scale(1.2, 0.52, 1.2).translate(0, 0.30, 0), '#ff8c2b', 0.95);
    flameY = 0.44;
    radius = 0.15;
    range = 0.28;
  } else if (kind === 'lotus_pedestal') {
    // Map 5: Đài Sen Đồng Cổ Thấp đặt sát mỏm đá vôi (Thủy động Hàm Rồng Tràng An — không thân cột cao!)
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.42, 0).scale(1.15, 0.42, 1.15).translate(0, 0.15, 0), '#354846');
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const petal = new THREE.ConeGeometry(0.14, 0.38, 5)
        .rotateX(0.72)
        .rotateY(a)
        .translate(Math.sin(a) * 0.24, 0.42, Math.cos(a) * 0.24);
      pushColoredGeo(parts, petal, '#608c76');
    }
    pushColoredGeo(parts, new THREE.OctahedronGeometry(0.16, 0).translate(0, 0.48, 0), '#ffbe54', 1.0);
    flameY = 0.54;
    radius = 0.10;
    range = 0.22;
  } else if (kind === 'than_vac_dong') {
    // Map 14: chòi hỏa hồi (co_loa_u_hoa_hoi.glb) đã có vạc đồng, chỉ thêm than hồng và lửa
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.24, 0).scale(1.18, 0.55, 1.18).translate(0, 0.76, 0), '#ff7820', 0.95);
    flameY = 0.82;
    radius = 0.15;
    range = 0.28;
  } else if (kind === 'fortress_brazier') {
    // Map 6: Vạc Sắt Tam Túc Đốt Lửa Pháo Đài (Đèo Hải Vân — vạc gang đen thấp vững chãi, 0% trụ đá!)
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      pushColoredGeo(
        parts,
        new THREE.BoxGeometry(0.10, 0.48, 0.10).rotateX(-0.22).rotateY(a).translate(Math.sin(a) * 0.28, 0.22, Math.cos(a) * 0.28),
        '#1f2328',
      );
    }
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.46, 0.26, 0.36, 9).translate(0, 0.56, 0), '#282d33');
    pushColoredGeo(parts, new THREE.TorusGeometry(0.46, 0.045, 6, 12).rotateX(Math.PI * 0.5).translate(0, 0.74, 0), '#7a6338');
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.24, 0).scale(1.18, 0.55, 1.18).translate(0, 0.76, 0), '#ff7820', 0.95);
    flameY = 0.82;
    radius = 0.15;
    range = 0.28;
  } else if (kind === 'village_lantern') {
    // Map 7: Cột Gỗ Bản Cổ Treo Đèn Lồng Lụa Đỏ Ấm (Thung lũng Mai Châu — sáng dịu không khói lửa trại)
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.22, 0.28, 0.24, 7).translate(0, 0.12, 0), '#54584e');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.085, 0.11, 2.28, 7).translate(0, 1.26, 0), '#5c3f28');
    pushColoredGeo(parts, new THREE.BoxGeometry(0.09, 0.09, 0.68).translate(0, 2.28, 0.25), '#5c3f28');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.22, 10, 8).scale(0.95, 1.22, 0.95).translate(0, 1.94, 0.50), '#ff4824', 1.15);
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.14, 0.14, 0.07, 8).translate(0, 2.20, 0.50), '#d4a23e');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.13, 0.13, 0.07, 8).translate(0, 1.68, 0.50), '#d4a23e');
    pushColoredGeo(parts, new THREE.ConeGeometry(0.05, 0.26, 6).rotateX(Math.PI).translate(0, 1.52, 0.50), '#e04224');
    flameY = 1.94;
    flameFwd = 0.50;
    useFlameVfx = false;
  } else if (kind === 'tunnel_lamp') {
    // Map 8: Giá Gỗ Khung Hầm & Đĩa Đèn Dầu Mù U Đất Nung (Địa đạo Củ Chi — đặt thấp ở 1.26m dưới mặt cắt vỏ rừng!)
    pushColoredGeo(parts, new THREE.BoxGeometry(0.18, 1.42, 0.16).translate(0, 0.71, -0.06), '#543822');
    pushColoredGeo(parts, new THREE.BoxGeometry(0.14, 0.10, 0.42).translate(0, 1.12, 0.12), '#5e3f27');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.19, 0.12, 0.12, 8).translate(0, 1.20, 0.24), '#874425');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.09, 7, 6).translate(0, 1.27, 0.24), '#ffa63b', 1.0);
    flameY = 1.28;
    flameFwd = 0.24;
    radius = 0.07;
    range = 0.15;
  } else if (kind === 'temple_censer') {
    // Map 9: Đỉnh Đồng Tam Túc Tai Rồng Hộ Thánh Đền Thượng Tản Viên (bụng tròn vàng đồng cổ, hai tai vươn rộng, 0% bệ trụ xám!)
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2;
      pushColoredGeo(
        parts,
        new THREE.CylinderGeometry(0.075, 0.055, 0.46, 7).translate(Math.sin(a) * 0.25, 0.23, Math.cos(a) * 0.25),
        '#b8892c',
      );
    }
    pushColoredGeo(parts, new THREE.SphereGeometry(0.38, 12, 9).scale(1.1, 0.78, 1.1).translate(0, 0.62, 0), '#d9aa42');
    pushColoredGeo(parts, new THREE.TorusGeometry(0.32, 0.048, 6, 14).rotateX(Math.PI * 0.5).translate(0, 0.88, 0), '#f2ca64');
    for (const s of [-1, 1]) {
      pushColoredGeo(parts, new THREE.BoxGeometry(0.08, 0.34, 0.16).rotateZ(-s * 0.28).translate(s * 0.42, 0.96, 0), '#e8bc54');
    }
    pushColoredGeo(parts, new THREE.SphereGeometry(0.18, 8, 6).scale(1.1, 0.55, 1.1).translate(0, 0.92, 0), '#ffd25c', 0.95);
    flameY = 0.96;
    radius = 0.11;
    range = 0.22;
  } else if (kind === 'pearl_clam_lamp') {
    // Hồi 3 (Map 24 San Hô & Map 30 Vực Hạ Long): Trai Ngọc Lưu Ly phát sáng lam ngọc dưới đáy biển (không lửa khói)
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.42, 0).scale(1.15, 0.42, 1.1).translate(0, 0.16, 0), '#2d4c5e');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.34, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55).rotateX(Math.PI).translate(0, 0.42, 0), '#4a7a8c');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.34, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.78).translate(0, 0.58, -0.14), '#6ea4b8');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.15, 10, 8).translate(0, 0.46, 0.04), '#7cfaff', 1.25);
    flameY = 0.52;
    useFlameVfx = false;
  } else if (kind === 'blue_fire_beacon') {
    // Hồi 3 (Map 25 Đảo Hải Đăng): Đài Đá Bazan & Đồng Đông Sơn đốt Thanh Liên Linh Hỏa
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.34, 0.44, 0.42, 8).translate(0, 0.21, 0), '#2a3642');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.22, 0.28, 0.62, 8).translate(0, 0.72, 0), '#384c5c');
    pushColoredGeo(parts, new THREE.TorusGeometry(0.28, 0.045, 6, 12).rotateX(Math.PI * 0.5).translate(0, 1.05, 0), '#c89a40');
    pushColoredGeo(parts, new THREE.OctahedronGeometry(0.2, 0).translate(0, 1.2, 0), '#46ffe0', 1.3);
    flameY = 1.24;
    useFlameVfx = false;
  } else if (kind === 'shipwreck_lantern') {
    // Hồi 3 (Map 21 Rừng Đước & Map 23 Nghĩa Địa Thuyền Cổ): Đà gỗ thuyền đắm bọc đồng treo đèn bão hàng hải
    pushColoredGeo(parts, new THREE.BoxGeometry(0.22, 1.92, 0.22).rotateZ(0.09).translate(0, 0.94, -0.05), '#483424');
    pushColoredGeo(parts, new THREE.TorusGeometry(0.16, 0.038, 6, 10).rotateX(Math.PI * 0.5).translate(-0.04, 1.42, -0.05), '#568c7a');
    pushColoredGeo(parts, new THREE.BoxGeometry(0.1, 0.1, 0.64).translate(-0.06, 1.78, 0.22), '#5a402c');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.16, 0.13, 0.32, 8).translate(-0.06, 1.5, 0.44), '#ffb24c', 1.05);
    pushColoredGeo(parts, new THREE.ConeGeometry(0.22, 0.14, 8).translate(-0.06, 1.7, 0.44), '#3c5e56');
    flameY = 1.5;
    flameFwd = 0.44;
    radius = 0.08;
    range = 0.18;
  } else if (kind === 'kelp_glow_pod') {
    // Hồi 3 (Map 27 Vườn Rong Biển Sâu): Búp tảo ngọc phát quang sinh học dưới đáy biển
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.36, 0).scale(1.1, 0.45, 1.1).translate(0, 0.15, 0), '#20483e');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.07, 0.11, 1.08, 7).rotateZ(0.08).translate(0, 0.68, 0), '#26785e');
    pushColoredGeo(parts, new THREE.SphereGeometry(0.22, 10, 8).scale(0.88, 1.28, 0.88).translate(-0.05, 1.28, 0), '#7cffc4', 1.25);
    flameY = 1.28;
    useFlameVfx = false;
  } else if (kind === 'storm_rod_brazier') {
    // Hồi 3 (Map 28 Núi Lửa Ngầm & Map 29 Mắt Bão): Trụ Đinh Ba Đồng Thu Lôi & Đá Hắc Diện
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.36, 0.46, 0.34, 7).translate(0, 0.17, 0), '#242834');
    pushColoredGeo(parts, new THREE.CylinderGeometry(0.11, 0.15, 1.12, 7).translate(0, 0.88, 0), '#9c7a38');
    for (const s of [-1, 0, 1]) {
      pushColoredGeo(
        parts,
        new THREE.ConeGeometry(0.07, 0.48, 5).rotateZ(-s * 0.34).translate(s * 0.18, 1.56, 0),
        s === 0 ? '#84e8ff' : '#e2b44c',
        s === 0 ? 1.3 : 1.05,
      );
    }
    flameY = 1.52;
    useFlameVfx = false;
  } else {
    // Map 10 (dragon_brazier): Vuốt Sừng Rồng Hắc Diện Thạch Ôm Ngọc Lửa Nham Thạch (3 vuốt cong bất đối xứng, 0% trụ cột!)
    pushColoredGeo(parts, new THREE.DodecahedronGeometry(0.46, 0).scale(1.18, 0.36, 1.18).translate(0, 0.14, 0), '#202430');
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + 0.35;
      const claw = new THREE.ConeGeometry(0.14, 0.95, 5)
        .rotateX(0.36)
        .rotateY(a)
        .translate(Math.sin(a) * 0.28, 0.52, Math.cos(a) * 0.28);
      pushColoredGeo(parts, claw, '#2f3545');
    }
    pushColoredGeo(parts, new THREE.OctahedronGeometry(0.22, 0).translate(0, 0.66, 0), '#ffa630', 1.1);
    flameY = 0.74;
    radius = 0.13;
    range = 0.26;
  }

  const geometry = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  geometry.computeBoundingSphere();
  const material = patchWallOcclusion(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: '#3b1c08',
      emissiveIntensity: 0.45,
    }),
  );
  const spec = { geometry, material, flameY, flameFwd, radius, range, useFlameVfx };
  _fixtureCache.set(kind, spec);
  return spec;
}

function chooseFixtureKind(biome) {
  switch (biome) {
    case 'cuc_phuong':
      return 'tru_bieu';
    case 'suoi_da_bac':
      return 'cairn_torch';
    case 'bach_dang':
    case 'rung_truc':
      return 'bach_dang_lantern';
    case 'hang_con_moong':
      return 'cave_brazier';
    case 'trang_an':
    case 'dam_van_long':
      return 'lotus_pedestal';
    case 'deo_hai_van':
    case 'deo_da_deo':
      return 'fortress_brazier';
    case 'mai_chau':
      return 'village_lantern';
    case 'dia_dao_cu_chi':
    case 'dong_nguoi_xua':
      return 'tunnel_lamp';
    case 'chan_nui_tan_vien':
    case 'den_thuong':
      return 'temple_censer';
    case 'dinh_tan_vien':
      return 'dragon_brazier';
    // Hồi 2 Sông Nước (Map 11 -> Map 20): mỗi thắng cảnh sông Hồng dùng đúng đèn bản địa phù hợp (0% cột đèn đường tru_bieu!)
    case 'bach_hac':
      return 'bach_dang_lantern';
    case 'bai_boi_chon_lang':
      return 'cairn_torch';
    case 'bai_dau_to_trang':
      return 'village_lantern';
    case 'thanh_co_loa':
      return 'fortress_brazier';
    case 'gom_bat_trang':
      return 'cave_brazier';
    case 'de_vo':
      return 'bach_dang_lantern';
    case 'dam_da_trach':
      return 'lotus_pedestal';
    case 'cho_dem_pho_hien':
      return 'village_lantern';
    case 'luc_dau_giang':
      return 'fortress_brazier';
    case 'cua_bien_ngu_tinh':
      return 'dragon_brazier';
    // Hồi 3 Biển Đảo (Map 21 -> Map 30): đèn hàng hải, trai ngọc phát sáng, lửa xanh hải đăng & trụ thu lôi (0% tru_bieu!)
    case 'rung_duoc_cua_song':
      return 'shipwreck_lantern';
    case 'nui_da_voi_ha_long':
      return 'cairn_torch';
    case 'nghia_dia_thuyen_co':
      return 'shipwreck_lantern';
    case 'rung_san_ho':
      return 'pearl_clam_lamp';
    case 'dao_hai_dang':
      return 'blue_fire_beacon';
    case 'dao_hoa_da':
      return 'temple_censer';
    case 'vuon_rong_sau':
      return 'kelp_glow_pod';
    case 'nui_lua_ngam':
      return 'dragon_brazier';
    case 'mat_bao_bien_dong':
      return 'storm_rod_brazier';
    case 'vuc_ha_long':
      return 'pearl_clam_lamp';
    default:
      return khongKhiCua(biome)?.rieng?.den || 'tru_bieu';
  }
}

export function placeFire(map, theme) {
  const { maze, ts } = map;
  const biome = map.biomeId || (typeof map.biome === 'string' ? map.biome : null) || maze.biome || 'cuc_phuong';
  const hasPrimeval = !!maze.wallKind;
  const rng = makeRng(maze.seed + 501);
  const skip = new Set(maze.bossGate?.tiles);
  const spots = [];
  for (let tz = 0; tz < map.H; tz++)
    for (let tx = 0; tx < map.W; tx++) {
      if (map.isWallTile(tx, tz) || skip.has(tz * map.W + tx)) continue;
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const wtx = tx - dx;
        const wtz = tz - dz;
        const solid = (k) => map.isWallTile(wtx + dz * k, wtz + dx * k);
        if (!solid(0)) continue;
        const wk = hasPrimeval ? maze.wallKind[wtz * map.W + wtx] : 1;
        if (wk === WALL_KIND_ABYSS) {
          const bc = maze.bossCrater;
          const inCrater = bc && Math.hypot((tx + 0.5) * ts - bc.cx, (tz + 0.5) * ts - bc.cz) < bc.radius + 7;
          const allowRimPosts =
            biome === 'dinh_tan_vien' ||
            biome === 'bach_dang' ||
            biome === 'trang_an' ||
            biome === 'deo_hai_van' ||
            biome === 'chan_nui_tan_vien' ||
            biome === 'bach_hac' ||
            biome === 'bai_boi_chon_lang' ||
            biome === 'bai_dau_to_trang' ||
            biome === 'thanh_co_loa' ||
            biome === 'de_vo' ||
            biome === 'dam_da_trach' ||
            biome === 'cho_dem_pho_hien' ||
            biome === 'luc_dau_giang' ||
            biome === 'cua_bien_ngu_tinh' ||
            biome === 'rung_duoc_cua_song' ||
            biome === 'nui_da_voi_ha_long' ||
            biome === 'nghia_dia_thuyen_co' ||
            biome === 'rung_san_ho' ||
            biome === 'dao_hai_dang' ||
            biome === 'dao_hoa_da' ||
            biome === 'vuon_rong_sau' ||
            biome === 'nui_lua_ngam' ||
            biome === 'mat_bao_bien_dong' ||
            biome === 'vuc_ha_long' ||
            !!khongKhiCua(biome)?.rieng;
          if (inCrater || !allowRimPosts) continue;
        }
        const seen = dx > 0 || dz > 0;
        const open = [-1, 1].every((k) => !map.isWallTile(tx + dz * k, tz + dx * k));
        const rimInset = wk === WALL_KIND_ABYSS ? 0.28 : 0;
        spots.push({
          x: (tx + 0.5 - dx / 2) * ts + dx * rimInset,
          z: (tz + 0.5 - dz / 2) * ts + dz * rimInset,
          dx,
          dz,
          seen,
          wide: solid(-1) && solid(1),
          open,
          wk,
        });
      }
    }
  rng.shuffle(spots).sort((a, b) => b.seen - a.seen || b.wide - a.wide);
  const posts = [];
  const { gap, inset } = theme.posts;
  for (const s of spots) {
    const effGap = s.wk === WALL_KIND_JUNGLE ? gap * 1.16 : gap;
    if (s.wk === WALL_KIND_JUNGLE && !rng.chance(0.82)) continue;
    const [x, z] = [s.x + s.dx * 0.5, s.z + s.dz * 0.5];
    // Thành Cổ Loa cong theo bậc ô nên hai đuốc kề nhau hay bị che tầm nhìn: chỉ xét khoảng cách
    const lit = posts.some((o) => Math.hypot(o.x - x, o.z - z) < effGap && (maze.citadel || map.hasLineOfSight(x, z, o.x + o.dx * 0.5, o.z + o.dz * 0.5)));
    if (!lit) {
      const px = s.x + s.dx * inset;
      const pz = s.z + s.dz * inset;
      if (maze.bridgeZone && Math.hypot(px - maze.bridgeZone.cx, pz - maze.bridgeZone.cz) < maze.bridgeZone.span * 0.68) continue;
      if (biome === 'cuc_phuong' && maze.landmarkDrum && Math.hypot(px - maze.landmarkDrum.x, pz - maze.landmarkDrum.z) < 11.0) continue;
      if (biome === 'hang_con_moong' && maze.landmarkCenter && Math.hypot(px - maze.landmarkCenter.x, pz - maze.landmarkCenter.z) < 9.5) continue;
      if (Object.values(maze.citadel?.buildings || {}).some((b) => Math.abs(px - b.x) < b.half[0] + 3 && Math.abs(pz - b.z) < b.half[1] + 3)) continue;
      const py = map.heightAt ? map.heightAt(px, pz) : 0;
      const fixtureKind = chooseFixtureKind(biome);
      posts.push({ ...s, x: px, y: py, z: pz, fixtureKind });
    }
  }

  // Cổ Loa: 18 ụ hỏa hồi trên thành Nội đều cháy lửa
  for (const b of maze.citadel?.bastions || []) {
    const choi = hasRoomModel('co_loa_u_hoa_hoi'); // có chòi thì lửa nằm trong vạc đồng trên sàn chòi
    const y = map.heightAt(b.x, b.z) + (choi ? 0.75 : 0);
    posts.push({ x: b.x, y, z: b.z, dx: b.dir[0], dz: b.dir[1], wk: WALL_KIND_JUNGLE, seen: true, wide: true, open: true, fixtureKind: choi ? 'than_vac_dong' : chooseFixtureKind(biome) });
  }

  const drums = [];
  if (!theme.drums?.disabled && (biome === 'cuc_phuong' || biome === 'suoi_da_bac')) {
    for (const s of spots) {
      if (s.wk === 1 && s.seen && s.wide && !near(posts, s.x, s.z, 1.9) && near(posts, s.x, s.z, 4.5) && !near(drums, s.x, s.z, theme.drums.gap)) {
        const gy = map.heightAt ? map.heightAt(s.x, s.z) : 0;
        const wy = map.wallHeightAt ? map.wallHeightAt(s.x, s.z, 1) : gy + map.wallHeight;
        drums.push({ ...s, y: gy + (wy - gy) * 0.55 });
      }
    }
  }

  const roots = [];
  if (theme.roots) {
    for (const s of spots) {
      if (s.seen && s.wide && s.open && !near(posts, s.x, s.z, 2.0) && !near(drums, s.x, s.z, 2.0) && !near(roots, s.x, s.z, theme.roots.gap * 0.72)) {
        const gy = map.heightAt ? map.heightAt(s.x, s.z) : 0;
        const wy = map.wallHeightAt ? map.wallHeightAt(s.x - s.dx * 0.4, s.z - s.dz * 0.4, s.wk) : gy + map.wallHeight;
        const relH = Math.max(0.55, wy - gy);
        roots.push({ ...s, y: gy, scaleY: Math.max(0.32, Math.min(1.25, relH / Math.max(1.2, map.wallHeight))) });
      }
    }
  }
  return { posts, drums, roots };
}

const instances = (geo, mat, spots, defaultY = 0) => {
  const m = new THREE.InstancedMesh(geo, mat, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(({ x, y, z, dx, dz }, i) => {
    o.position.set(x, typeof y === 'number' ? y : defaultY, z);
    o.rotation.y = Math.atan2(dx, dz);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.computeBoundingSphere();
  return m;
};

export class FireDecor {
  constructor({ map, height, theme, posts, drums, roots = [] }) {
    const L = (this.light = theme.light);
    this.map = map;
    this.group = new THREE.Group();
    const biomeId = map.biomeId || (typeof map.biome === 'string' ? map.biome : null) || map.maze?.biome || 'cuc_phuong';
    const biomeMaps = getBiomeTextureSet(biomeId, tex);

    // Tính đúng tọa độ 3D của ngọn lửa / lồng đèn theo từng loại đèn bản địa
    let truBieuProto = null;
    this.flameSpecs = [];
    this.lamps = posts.map((p) => {
      const baseY = typeof p.y === 'number' ? p.y : map.heightAt ? map.heightAt(p.x, p.z) : 0;
      if (p.fixtureKind === 'tru_bieu') {
        this.flameSpecs.push({
          x: p.x,
          y: baseY + 1.9,
          z: p.z,
          radius: 0.11,
          range: 0.24,
          useFlameVfx: true,
        });
        return { x: p.x + p.dx * L.out, y: baseY + 2.1, z: p.z + p.dz * L.out, groundY: baseY };
      }
      const spec = getBiomeFixtureSpec(p.fixtureKind);
      const fx = p.x + p.dx * spec.flameFwd;
      const fz = p.z + p.dz * spec.flameFwd;
      this.flameSpecs.push({
        x: fx,
        y: baseY + spec.flameY,
        z: fz,
        radius: spec.radius,
        range: spec.range,
        useFlameVfx: spec.useFlameVfx,
      });
      return { x: p.x + p.dx * L.out, y: baseY + spec.flameY + 0.15, z: p.z + p.dz * L.out, groundY: baseY };
    });

    this.group.add(buildBricks({ map, height, maps: biomeMaps, lamps: this.lamps, lamp: L, ...theme.bricks }));

    if (theme.jungle && theme.jungle.mode !== 'none') {
      this.group.add(buildJungle({ map, height, theme, tex: biomeMaps, lamps: this.lamps }));
    }

    if (drums.length) {
      const bronze = new THREE.MeshLambertMaterial({ color: '#a87830', emissive: '#4a2c0c', emissiveIntensity: theme.drums.glow / 0.75 });
      const face = new THREE.MeshLambertMaterial({ map: tex.drum, color: theme.drums.color, emissive: '#e09a40', emissiveMap: tex.drum, emissiveIntensity: theme.drums.glow });
      this.group.add(instances(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 32).rotateY(Math.PI / 2).rotateX(Math.PI / 2), [bronze, face, bronze], drums, height * 0.57));
    }

    // Gom toàn bộ đèn bản địa theo từng loại vào InstancedMesh (1 draw-call duy nhất thay vì ~100 Mesh lẻ -> giữ cứng 60 FPS!)
    const byKind = new Map();
    for (const p of posts) {
      let arr = byKind.get(p.fixtureKind);
      if (!arr) {
        arr = [];
        byKind.set(p.fixtureKind, arr);
      }
      arr.push(p);
    }
    const dummy = new THREE.Object3D();
    for (const [kind, list] of byKind.entries()) {
      let geometry;
      let material;
      if (kind === 'tru_bieu') {
        if (!truBieuProto) {
          const raw = placeRoomModel('tru_bieu', [], theme.posts);
          truBieuProto = { geometry: raw.geometry, material: patchWallOcclusion(raw.material) };
        }
        geometry = truBieuProto.geometry;
        material = truBieuProto.material;
      } else {
        const spec = getBiomeFixtureSpec(kind);
        geometry = spec.geometry;
        material = spec.material;
      }
      const inst = new THREE.InstancedMesh(geometry, material, list.length);
      inst.name = `fixtures_${kind}`;
      inst.castShadow = false;
      list.forEach((p, idx) => {
        dummy.position.set(p.x, typeof p.y === 'number' ? p.y : 0, p.z);
        dummy.rotation.set(0, Math.atan2(p.dx, p.dz), 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      this.group.add(splitInstances(inst, 12));
    }

    if (roots.length) this.group.add(makeRoots(roots, { height, ...theme.roots }));
    this.posts = posts;
    this.flames = null;
    this.near = new THREE.PointLight(L.heroColor || L.color, 0, L.heroDistance || 14.5, 1.32);
    this.pools = glowPools(this.lamps.map((l) => [l.x, l.z, 6.6, L.pool, l.groundY || 0]));
    this.group.add(this.near, this.pools);
    this.want = new THREE.Vector3();
    this.time = 0;
  }

  update(dt, game) {
    const p = game.player.pos;
    this.burn(game);
    const L = this.light;
    this.time += dt;
    const flick = 1 + L.flicker * (Math.sin(this.time * 9) * 0.6 + Math.sin(this.time * 23) * 0.4);
    let best = Infinity;
    let l = null;
    for (const o of this.lamps) {
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < best) [best, l] = [d, o];
    }
    const py = p.y || 0;
    if (l) {
      const k = Math.min(1.6, best) / Math.max(0.01, best);
      this.want.set(p.x + (l.x - p.x) * k, py + 2.55, p.z + (l.z - p.z) * k);
    } else {
      this.want.set(p.x, py + 2.55, p.z);
    }
    if (this.near.position.distanceTo(this.want) > 8) this.near.position.copy(this.want);
    else this.near.position.lerp(this.want, 1 - Math.exp(-dt * 6));
    this.near.intensity = L.hero * flick;
    this.pools.material.opacity = flick * 0.85;
  }

  burn(game) {
    if (!this.flames) {
      this.flames = this.flameSpecs
        .filter((s) => s.useFlameVfx)
        .map(
          (s) =>
            new NearVfx(
              game,
              'lua_den',
              { element: 'hoa', origin: new THREE.Vector3(s.x, s.y, s.z), radius: s.radius, range: s.range },
              FLAME_RANGE,
            ),
        );
    }
    const same = this.quality === game.vfx.quality;
    this.quality = game.vfx.quality;
    for (const f of this.flames) f.update(same);
  }
}

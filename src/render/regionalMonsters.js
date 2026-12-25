import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { camera as camCfg } from '../data/render.json';
import { bronzeBossReady, makeBronzeColossus } from './bronzeBoss.js';
import { makeHoi3MonsterModel } from './hoi3Monsters.js';
import { taoLuaThan } from './quaiLua.js';
import { uVienQuai } from './tachMau.js';
import QUAI_TAM from '../data/quai_tam.json';
import { data as BOSS_DS } from '../data/bosses.json';

// Bộ Quái Đặc Hữu Vùng 1 & Vùng 2:
// - Map 1 Cúc Phương: 3D GLB gốc (ho_xam.glb, tinh_linh_cay.glb).
// - Map 2 -> Map 6 (10 loài quái + 5 Tinh anh vùng): 3D GLB Tencent HY 3D thật (src/assets/quai-vat/quai_m*.glb)
//   kèm Shader biến dạng sinh học GPU 60 FPS (vỗ cánh 3D, quẫy đuôi chữ S, kẹp càng đá, sải chân & vung binh khí, xoáy linh khí)!
// - Map 7 -> Map 20 (các loài chưa có GLB): Billboard 2.5D Nano Banana tách nền sắc nét.

const spriteUrls = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/quai-2d/*.webp', { query: '?url', import: 'default', eager: true })).map(
    ([p, url]) => [p.match(/([^/]+)\.webp$/)[1], url],
  ),
);

const glbUrls = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/quai-vat/*.glb', { query: '?url', import: 'default', eager: true })).map(
    ([p, url]) => [p.match(/([^/]+)\.glb$/)[1], url],
  ),
);

// Bảng cấu hình 10 Quái 3D GLB thật (Map 2 -> Map 6):
// animMode: 0 = biped_warrior (sải chân + xoay thân vung đòn), 1 = flyer_wing (vỗ đôi cánh 3D + lao bổ),
//           2 = serpent_swim (uốn sóng thân/đuôi chữ S + táp mồi), 3 = crab_scuttle (bò ngang + giương 2 càng đá bổ xuống),
//           4 = elemental_vortex (xoắn lốc dải nước / cánh sen 3D + lơ lửng phát sáng)
//           5 = thú bốn chân (chân đi chéo cặp, chạy nhanh thì phi, rình thấp người rồi chồm lên vồ)
//           6 = cá có hai tay trước (hai tay bò luân phiên, thân và đuôi quẫy ngang, há miệng đớp)
//           7 = rết biển thân dài cuộn chữ S (sóng chạy dọc thân, đầu ngóc lên bổ xuống)
//           8 = tôm, ốc càng lớn (chân bò so le, hai càng giương cao rồi bổ xuống, râu và đuôi đong đưa)
//           9 = rắn, giun cuộn khoanh ngóc đầu (khoanh trườn quanh tâm, cổ đong đưa, ngả ra sau rồi mổ tới)
//           10 = cóc (nhảy từng nhịp, họng phập phồng, thụp xuống rồi phóng tới)
//           11 = ong bay (cánh rung nhanh, bụng cong ra trước để chích)
// chan (kiểu 5): [z khớp vai, z khớp hông, độ cao khớp, z gốc đuôi], mét, đo trên model đã nén.
// sang.khe: [độ cao thấp nhất, z sau, z trước] vùng đá trên lưng, khe tối giữa các tảng đá phát sáng (thay cho dò màu).
// duoiX (kiểu 5): đuôi vắt ngang cạnh chân, chỗ có x lớn hơn số này là đuôi, không bước theo chân.
// dauThap (kiểu 5): [z, độ cao] nơi đầu cúi thấp hơn khớp vai, phần phía trước và phía trên chỗ đó không bước theo chân.
// nhip: tốc độ nhịp bước (thú nặng nhỏ hơn 1). doChan: độ vung chân (kiểu 5).
// sang: mau = màu cần dò trong ảnh (chỉ chỗ gần giống mới sáng), toa = màu ánh sáng tỏa ra nếu muốn khác. lua: dải lửa ôm thân, xem quaiLua.js.
const MONSTER_3D_SPECS = {
  m2_giap_giai: { glb: 'quai_m2_giap_giai', animMode: 3, height: 1.38, hoverY: 0, shadowR: 1.05, selfLight: 0.76 },
  m2_tinh_linh_suoi: { glb: 'quai_m2_tinh_linh_suoi', animMode: 4, height: 2.02, hoverY: 0.14, shadowR: 0.76, selfLight: 0.42 },
  m3_son_mieu: { glb: 'quai_m3_son_mieu', animMode: 0, height: 1.92, hoverY: 0, shadowR: 0.82, selfLight: 0.82 },
  m3_truc_tien_hau: { glb: 'quai_m3_truc_tien_hau', animMode: 2, height: 1.82, hoverY: 0.06, shadowR: 0.96, selfLight: 0.76 },
  m4_thach_giap: { glb: 'quai_m4_thach_giap', animMode: 0, height: 2.12, hoverY: 0, shadowR: 1.12, selfLight: 0.8 },
  m4_doi_huyet: { glb: 'quai_m4_doi_huyet', animMode: 1, height: 1.42, hoverY: 0.56, shadowR: 0.78, selfLight: 0.84 },
  m5_ngac_ngu: { glb: 'quai_m5_ngac_ngu', animMode: 2, height: 0.85, hoverY: 0, shadowR: 1.18, selfLight: 0.82 },
  m5_ma_troi: { glb: 'quai_m5_ma_troi', animMode: 4, height: 1.12, meshScale: 0.62, hoverY: 0.42, shadowR: 0.56, selfLight: 0.3 },
  m6_cuong_phong: { glb: 'quai_m6_cuong_phong', animMode: 0, height: 1.98, hoverY: 0, shadowR: 0.94, selfLight: 0.78 },
  m6_ung_yeu: { glb: 'quai_m6_ung_yeu', animMode: 1, height: 1.62, hoverY: 0.62, shadowR: 0.84, selfLight: 0.72 },
  m7_bu_nhin: { glb: 'quai_m7_bu_nhin', animMode: 0, height: 2.05, hoverY: 0, shadowR: 0.86, selfLight: 0.78 },
  m7_co_trung_su: {
    glb: 'quai_m7_co_trung_su', animMode: 11, height: 0.78, hoverY: 0.6, shadowR: 0.8, selfLight: 0.75,
    chan: [0.1, 0.52, -0.07, 0.35],
    sang: { mau: 0xffc850, toa: 0xffb024, manh: 1.15, giong: 0.986 },
  },
  m8_ho_phap_da: {
    glb: 'quai_m8_ho_phap_da', animMode: 5, height: 1.25, hoverY: 0, shadowR: 1.0, selfLight: 0.65, nhip: 0.85, doChan: 0.7, duoiX: 0.42, dauThap: [0.48, 0.3],
    chan: [0.18, -0.48, 0.5, -0.8],
  },
  m9_yeu_binh: {
    glb: 'quai_m9_yeu_binh', animMode: 6, height: 0.95, hoverY: 0, shadowR: 1.05, selfLight: 0.8,
    chan: [0.47, 1.42, 0.35, 0.28],
  },
  m9_hac_phap_su: {
    glb: 'quai_m9_hac_phap_su', animMode: 10, height: 1.15, hoverY: 0, shadowR: 1.1, selfLight: 0.7,
    chan: [0.45, -0.33, 0.3, 0.36],
  },
  m10_thien_loi_si: {
    glb: 'quai_m10_thien_loi_si', animMode: 5, height: 1.6, hoverY: 0, shadowR: 0.95, selfLight: 0.75,
    chan: [0.4, -0.23, 0.82, -0.45],
    sang: { mau: 0xffe878, toa: 0xffc62a, manh: 1.5, khe: [0.86, -0.32, 0.6] },
  },
  boss_ngu_tinh_tran_hai: {
    glb: 'boss_ngu_tinh_tran_hai', animMode: 7, height: 1.45, hoverY: 0, shadowR: 2.1, selfLight: 0.7,
    chan: [-0.8, 0.95, 0.6, -0.3],
    sang: { mau: 0x35e6f0, manh: 2.2, pha2: 0xff3a1a },
  },
  m28_nham_giap_giai: {
    glb: 'quai_m28_nham_giap_giai', animMode: 5, height: 1.75, hoverY: 0, shadowR: 1.25, selfLight: 0.6, nhip: 0.62, doChan: 0.62,
    chan: [0.3, -0.7, 0.62, -1.05],
    sang: { mau: 0xff5a14, toa: 0xff3c06, manh: 1.7 },
  },
  m12_sa_giap_giai: {
    glb: 'quai_m12_sa_giap_giai', animMode: 9, height: 1.65, hoverY: 0, shadowR: 1.1, selfLight: 0.55,
    chan: [0, 0.1, 0.36, 0.8],
    sang: { mau: 0xffc030, toa: 0xff9a10, manh: 0.85, giong: 0.987 },
  },
  m17_dam_trach_xa: {
    glb: 'quai_m17_dam_trach_xa', animMode: 9, height: 1.7, hoverY: 0, shadowR: 1.1, selfLight: 0.6,
    chan: [0, 0, 0.35, 0.75],
    sang: { mau: 0x46ff5a, toa: 0x2cff4a, manh: 1.6 },
  },
  m21_cua_bien_giap: {
    glb: 'quai_m21_cua_bien_giap', animMode: 10, height: 1.45, hoverY: 0, shadowR: 1.2, selfLight: 0.6,
    chan: [0.7, 0, 0.45, 0.3],
    sang: { mau: 0x8cf028, toa: 0x6cff20, manh: 1.4 },
  },
  m22_hai_au_da: {
    glb: 'quai_m22_hai_au_da', animMode: 11, height: 1.65, hoverY: 0.55, shadowR: 1.05, selfLight: 0.65,
    chan: [0.25, 0.95, -0.13, 0.83],
    sang: { mau: 0xffa81e, toa: 0xff9208, manh: 1.5 },
  },
  m30_long_ve_vuc: {
    glb: 'quai_m30_long_ve_vuc', animMode: 6, height: 1.3, hoverY: 0, shadowR: 1.3, selfLight: 0.6,
    chan: [0.75, 1.3, 0.5, 0.3],
    sang: { mau: 0x5ab8ff, manh: 1.4 },
  },
  m24_san_ho_giap: {
    glb: 'quai_m24_san_ho_giap', animMode: 8, height: 1.45, hoverY: 0, shadowR: 1.15, selfLight: 0.6, rau: true,
    chan: [0.55, 1.2, 0.5, 0.3],
    sang: { mau: 0x3fc4ff, manh: 1.9 },
  },
  m26_thach_hoa_binh: {
    glb: 'quai_m26_thach_hoa_binh', animMode: 8, height: 1.55, hoverY: 0, shadowR: 1.2, selfLight: 0.4,
    chan: [0.45, 1.2, 0.5, 0.45],
    sang: { mau: 0xff8a20, toa: 0xff4a06, manh: 1.5 },
  },
  m25_thanh_hoa_ve: {
    glb: 'quai_m25_thanh_hoa_ve', animMode: 5, height: 1.25, hoverY: 0, shadowR: 1.05, selfLight: 0.95,
    chan: [0.6, -0.26, 0.64, -0.62],
    sang: { mau: 0x35e6f0, manh: 2.2 },
    lua: {
      ngoai: 0x0d8fb0, loi: 0x8dfff0, dam: 0.85,
      diem: [[0, 0.78, 0.78, 0.4, 0.5], [0, 0.82, 0.55, 0.5, 0.72], [0, 0.8, 0.3, 0.52, 0.85], [0, 0.78, 0.04, 0.5, 0.74], [0, 0.76, -0.22, 0.46, 0.6], [0, 0.68, -0.48, 0.38, 0.46], [0, 0.3, -1.18, 0.24, 0.34]],
    },
  },
};

const texCache = new Map();
const glbCache = new Map();
const glbLoading = new Map();
const sharedGeo = new Map();
const gltfLoader = new GLTFLoader();

function g(key, factory) {
  if (!sharedGeo.has(key)) sharedGeo.set(key, factory());
  return sharedGeo.get(key);
}

function getMonsterTexture(id) {
  if (texCache.has(id)) return texCache.get(id);
  const url = spriteUrls[id];
  if (!url) return null;
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(id, tex);
  return tex;
}

function ensureMonsterGlb(kind) {
  const spec = MONSTER_3D_SPECS[kind];
  if (!spec) return Promise.resolve(null);
  if (glbCache.has(kind)) return Promise.resolve(glbCache.get(kind));
  if (glbLoading.has(kind)) return glbLoading.get(kind);
  const url = glbUrls[spec.glb];
  if (!url) return Promise.resolve(null);
  const p = gltfLoader
    .loadAsync(url)
    .then((gltf) => {
      let srcMesh = null;
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (o.isMesh && !srcMesh) srcMesh = o;
      });
      if (!srcMesh) return null;
      const geo = srcMesh.geometry.clone().applyMatrix4(srcMesh.matrixWorld);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      const proto = {
        geo,
        map: srcMesh.material?.map || null,
        normalMap: srcMesh.material?.normalMap || null,
        bbox: geo.boundingBox,
      };
      glbCache.set(kind, proto);
      return proto;
    })
    .catch(() => null);
  glbLoading.set(kind, p);
  return p;
}

export async function loadRegionalMonsterSprites(onlyIds = null) {
  const loader = new THREE.TextureLoader();
  const targetIds = onlyIds || [];
  const glbJobs = targetIds.filter((id) => id in MONSTER_3D_SPECS).map((id) => ensureMonsterGlb(id));
  const entries = onlyIds
    ? Object.entries(spriteUrls).filter(([id]) => onlyIds.includes(id) && !(id in MONSTER_3D_SPECS))
    : [];
  await Promise.all([
    ...glbJobs,
    ...entries.map(async ([id, url]) => {
      if (texCache.has(id)) return;
      try {
        const tex = await loader.loadAsync(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        texCache.set(id, tex);
      } catch {
        // Fallback lazy loader handles missing network glitch
      }
    }),
  ]);
}

function getContactShadowTexture() {
  return g('tex_mob_shadow_25d', () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(6, 5, 4, 0.72)');
    grad.addColorStop(0.55, 'rgba(8, 7, 6, 0.36)');
    grad.addColorStop(1, 'rgba(8, 7, 6, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

function getBillboardCardGeo() {
  return g('geo_mob_card_25d', () => {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    // Nghiêng nhẹ -13° đón góc chúc 29° của camera 15.1m để quái có độ dày khối 2.5D tự nhiên
    geo.rotateX(-0.22);
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.68, 0.73);
    return geo;
  });
}

// Dựng Quái 3D GLB thật (Map 2 -> Map 6) kèm Shader biến dạng sinh học GPU 60 FPS (zero CPU skinning!)
function build3DGlbMonster(kind, scale = 1, tint = null) {
  const spec = MONSTER_3D_SPECS[kind];
  if (!spec) return null;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Đĩa bóng tiếp đất mềm dưới chân (đặc biệt quan trọng cho Dơi Huyết, Ưng Yêu, Ma Trơi bay lơ lửng để rõ tâm hitbox XZ!)
  const shadowMat = g('mat_mob_shadow_25d', () =>
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
    }),
  );
  const shadowGeo = g('geo_mob_shadow_disc', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI * 0.5));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.03;
  shadowMesh.scale.set(spec.shadowR, 1, spec.shadowR * 0.85);
  shadowMesh.renderOrder = 2;
  root.add(shadowMesh);

  const motionRig = new THREE.Group();
  motionRig.position.y = spec.hoverY;
  root.add(motionRig);

  const uPhase = { value: Math.random() * 6.28 };
  const uMoveK = { value: 0 };
  const uWindupK = { value: 0 };
  const uStrikeK = { value: 0 };
  const uChan = { value: new THREE.Vector4(...(spec.chan || [0, 0, 1, 0])) };
  const uSang = { value: new THREE.Color(spec.sang?.mau ?? 0) };
  const uSangK = { value: spec.sang?.manh ?? 0 };
  const uSangRa = { value: new THREE.Color(spec.sang?.toa ?? spec.sang?.mau ?? 0) }; // màu ánh sáng tỏa ra, boss đổi khi sang pha 2
  const uDa = { value: 0 }; // 1 = đang ngủ, hóa đá

  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.color.setRGB(1.32, 1.26, 1.2);
  if (tint) mat.color.lerp(new THREE.Color(tint).multiplyScalar(3.4), 0.58);

  const modeInt = spec.animMode;
  const maxH = Math.max(0.5, spec.height);
  const selfL = spec.selfLight.toFixed(2);
  mat.customProgramCacheKey = () => `mob3d_bio2_${modeInt}_${maxH}_${selfL}_${spec.sang ? spec.sang.giong ?? 1 : 0}_${spec.rau ? 1 : 0}_${spec.doChan ?? 1}_${spec.sang?.khe ?? 0}_${spec.duoiX ?? 0}_${spec.dauThap ?? 0}`;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBioPhase = uPhase;
    sh.uniforms.uBioMove = uMoveK;
    sh.uniforms.uBioWind = uWindupK;
    sh.uniforms.uBioStrike = uStrikeK;
    sh.uniforms.uChan = uChan;
    sh.uniforms.uSang = uSang;
    sh.uniforms.uSangK = uSangK;
    sh.uniforms.uSangRa = uSangRa;
    sh.uniforms.uDa = uDa;
    sh.uniforms.uVienQuai = uVienQuai;
    sh.vertexShader =
      `uniform float uBioPhase;\nuniform float uBioMove;\nuniform float uBioWind;\nuniform float uBioStrike;\nuniform vec4 uChan;\n${spec.sang?.khe ? 'varying vec3 vGoc;\n' : ''}` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${spec.sang?.khe ? 'vGoc = transformed;' : ''}
        float hNorm = clamp(transformed.y / ${maxH.toFixed(2)}, 0.0, 1.0);
        if (${modeInt} == 1) {
          // Dơi Huyết & Ưng Yêu: vỗ đôi cánh 3D mềm mại quanh khớp bả vai + cụp lao bổ khi tung đòn!
          float wingSpan = max(0.0, abs(transformed.x) - 0.14);
          float flap = sin(uBioPhase) * (0.28 + 0.18 * uBioMove) + uBioWind * 0.36 - uBioStrike * 0.42;
          transformed.y += flap * pow(wingSpan, 1.28) * 1.35;
          transformed.z += flap * wingSpan * 0.22;
        } else if (${modeInt} == 2) {
          // Giao Ngư & Ngạc Ngư: uốn sóng sống lưng & quẫy đuôi chữ S sinh học dọc trục Z + vươn hàm đớp!
          float tailMask = smoothstep(0.45, -1.15, transformed.z);
          float headMask = smoothstep(0.15, 1.05, transformed.z);
          float wave = sin(transformed.z * 2.75 - uBioPhase * 1.35) * (0.09 + 0.16 * uBioMove);
          transformed.x += wave * (0.22 + 0.88 * tailMask);
          transformed.z += headMask * (uBioStrike * 0.26 - uBioWind * 0.16);
          transformed.y += headMask * (uBioWind * 0.12 - uBioStrike * 0.06);
        } else if (${modeInt} == 3) {
          // Giáp Giải Đá: chân đá bò nhịp lệch pha + giương cao 2 càng đá khổng lồ phía trước bổ sập xuống!
          float clawMask = smoothstep(0.10, 0.48, transformed.z) * smoothstep(0.08, 0.55, abs(transformed.x));
          float legMask = (1.0 - smoothstep(0.0, 0.45, hNorm)) * smoothstep(0.18, 0.72, abs(transformed.x));
          transformed.y += legMask * sin(uBioPhase * 1.8 + transformed.z * 7.0 + sign(transformed.x) * 1.57) * 0.075 * uBioMove;
          transformed.y += clawMask * (uBioWind * 0.32 - uBioStrike * 0.22 + sin(uBioPhase * 0.8) * 0.035);
          transformed.z += clawMask * (uBioStrike * 0.24 - uBioWind * 0.10);
        } else if (${modeInt} == 4) {
          // Tinh Linh Suối Bạc & Ma Trơi Hoa Đăng: xoắn lốc dải nước / cánh sen 3D quanh trục đứng!
          float swirl = (hNorm - 0.35) * (0.26 * sin(uBioPhase * 0.85) + uBioWind * 0.48 - uBioStrike * 0.55);
          float cs = cos(swirl);
          float sn = sin(swirl);
          vec2 xz = vec2(transformed.x * cs - transformed.z * sn, transformed.x * sn + transformed.z * cs);
          float pulse = 1.0 + sin(uBioPhase * 1.5 + hNorm * 4.0) * 0.038 + uBioWind * 0.08;
          transformed.x = xz.x * pulse;
          transformed.z = xz.y * pulse;
        } else if (${modeInt} == 5) {
          // Thú bốn chân: mỗi chân quay quanh khớp vai hoặc khớp hông, chân đang đưa tới thì nhấc lên
          float truoc = step((uChan.x + uChan.y) * 0.5, transformed.z);
          float phai = step(0.0, transformed.x);
          float khongDuoi = smoothstep(uChan.w - 0.08, uChan.w, transformed.z)${spec.duoiX ? ` * (1.0 - smoothstep(${(spec.duoiX - 0.06).toFixed(2)}, ${(spec.duoiX + 0.04).toFixed(2)}, transformed.x))` : ''}${spec.dauThap ? ` * (1.0 - smoothstep(${(spec.dauThap[0] - 0.05).toFixed(2)}, ${(spec.dauThap[0] + 0.07).toFixed(2)}, transformed.z) * smoothstep(${(spec.dauThap[1] - 0.06).toFixed(2)}, ${(spec.dauThap[1] + 0.04).toFixed(2)}, transformed.y))` : ''};
          float duoi = smoothstep(uChan.w, uChan.w - 0.75, transformed.z);
          float w = (1.0 - smoothstep(uChan.z * 0.5, uChan.z * 1.05, transformed.y)) * khongDuoi;
          float phi = smoothstep(0.45, 0.95, uBioMove);
          float leDi = mix(phai, 1.0 - phai, truoc) * 3.1416;
          float lePhi = truoc * 2.7 + phai * 0.55;
          float pha = uBioPhase + mix(leDi, lePhi, phi);
          float goc = sin(pha) * mix(0.42, 0.62, phi) * uBioMove;
          goc += truoc * (uBioStrike * 0.95 + uBioWind * 0.22) - (1.0 - truoc) * (uBioStrike * 0.5 + uBioWind * 0.12);
          goc *= w * ${(spec.doChan ?? 1).toFixed(2)};
          float khopZ = mix(uChan.y, uChan.x, truoc);
          vec2 c = vec2(transformed.z - khopZ, transformed.y - uChan.z);
          float cg = cos(goc);
          float sg = sin(goc);
          transformed.z = khopZ + c.x * cg - c.y * sg;
          transformed.y = uChan.z + c.x * sg * 0.35 + c.y * cg;
          transformed.y += max(0.0, cos(pha)) * 0.16 * w * w * uBioMove;
          // Thân: lưng nhún theo nhịp phi, rình thì hạ mình, đầu lắc nhẹ khi đứng thở
          float than = 1.0 - w;
          transformed.y += than * sin(uBioPhase + 0.6) * transformed.z * 0.075 * uBioMove * phi;
          transformed.y -= smoothstep(0.1, uChan.z, transformed.y) * uBioWind * 0.17;
          float dau = smoothstep(uChan.x + 0.1, uChan.x + 0.6, transformed.z) * than;
          transformed.x += dau * sin(uBioPhase * 0.42) * 0.045 * (1.0 - uBioMove);
          transformed.y += dau * (uBioStrike * 0.1 - uBioWind * 0.1);
          transformed.x += duoi * sin(uBioPhase * 0.55 + transformed.z * 2.6) * 0.2;
          transformed.y += duoi * (uBioMove * 0.24 + uBioWind * 0.2);
        } else if (${modeInt} == 6) {
          // Cá hai tay: uChan = [z khớp vai, z mũi, độ cao khớp vai, nửa bề ngang thân]
          float tay = smoothstep(uChan.w * 0.75, uChan.w * 1.25, abs(transformed.x)) * smoothstep(0.75, 0.35, abs(transformed.z - uChan.x));
          tay = max(tay, (1.0 - smoothstep(uChan.z * 0.35, uChan.z * 0.75, transformed.y)) * smoothstep(0.85, 0.45, abs(transformed.z - uChan.x)));
          tay *= 1.0 - smoothstep(uChan.z * 0.9, uChan.z * 1.25, transformed.y);
          float ben = step(0.0, transformed.x);
          float pha = uBioPhase + ben * 3.1416;
          float goc = (sin(pha) * 0.5 * uBioMove + uBioStrike * 0.85 - uBioWind * 0.35) * tay;
          vec2 c = vec2(transformed.z - uChan.x, transformed.y - uChan.z);
          float cg = cos(goc);
          float sg = sin(goc);
          transformed.z = uChan.x + c.x * cg - c.y * sg;
          transformed.y = uChan.z + c.x * sg * 0.35 + c.y * cg + max(0.0, cos(pha)) * 0.14 * tay * uBioMove;
          float duoi = smoothstep(uChan.x, uChan.x - 2.2, transformed.z);
          transformed.x += duoi * sin(uBioPhase * 0.8 + transformed.z * 1.9) * (0.16 + 0.26 * uBioMove);
          float dau = smoothstep(uChan.x, uChan.y, transformed.z) * (1.0 - tay);
          transformed.y += dau * (uBioWind * 0.26 - uBioStrike * 0.12);
          transformed.x += dau * sin(uBioPhase * 0.4) * 0.05 * (1.0 - uBioMove);
        } else if (${modeInt} == 8) {
          // Càng lớn: uChan = [z gốc càng, z mũi càng, độ cao bụng, |x| gốc chân]
          float ben = sign(transformed.x + 0.001);
          float cang = smoothstep(uChan.x, mix(uChan.x, uChan.y, 0.55), transformed.z) * smoothstep(0.08, 0.3, abs(transformed.x));
          cang *= 1.0 - smoothstep(${(maxH * 0.72).toFixed(2)}, ${(maxH * 0.88).toFixed(2)}, transformed.y);
          float chan = (1.0 - smoothstep(uChan.z * 0.4, uChan.z * 1.1, transformed.y)) * smoothstep(uChan.w, uChan.w + 0.2, abs(transformed.x)) * (1.0 - cang);
          float pha = uBioPhase * 1.5 + floor(transformed.z * 3.2) * 2.1 + ben * 1.57;
          transformed.z += chan * sin(pha) * 0.13 * uBioMove;
          transformed.y += chan * max(0.0, cos(pha)) * 0.13 * uBioMove;
          float dua = sin(uBioPhase * 0.55 + ben * 0.9) * 0.05;
          transformed.y += cang * (dua + uBioWind * 0.55 - uBioStrike * 0.12);
          transformed.z += cang * (uBioStrike * 0.24 - uBioWind * 0.2);
          transformed.x -= cang * ben * uBioStrike * 0.16;
          if (${spec.rau ? 1 : 0} == 1) {
            float rau = smoothstep(${(maxH * 0.68).toFixed(2)}, ${maxH.toFixed(2)}, transformed.y);
            transformed.x += rau * sin(uBioPhase * 0.6 + transformed.z * 2.2) * 0.09;
            float duoi = smoothstep(-0.35, -1.2, transformed.z) * (1.0 - rau);
            transformed.y += duoi * (sin(uBioPhase * 0.7) * 0.05 + uBioWind * 0.16 + abs(sin(uBioPhase)) * 0.08 * uBioMove);
          }
        } else if (${modeInt} == 9) {
          // Rắn, giun ngóc đầu: uChan = [x gốc cổ, z gốc cổ, độ cao đỉnh khoanh, bán kính khoanh]
          float ngoc = smoothstep(uChan.z * 0.75, ${maxH.toFixed(2)}, transformed.y);
          float khoanh = 1.0 - smoothstep(uChan.z * 0.8, uChan.z * 1.35, transformed.y);
          float gocK = atan(transformed.z, transformed.x);
          float song = sin(gocK * 2.0 - uBioPhase * 1.1);
          float ria = smoothstep(uChan.w * 0.25, uChan.w, length(transformed.xz));
          transformed.y += khoanh * ria * (song + 1.0) * (0.012 + 0.035 * uBioMove);
          transformed.xz *= 1.0 + khoanh * ria * cos(gocK * 2.0 - uBioPhase * 1.1) * (0.02 + 0.06 * uBioMove);
          float goc = ngoc * (uBioStrike * 0.85 - uBioWind * 0.38 + sin(uBioPhase * 0.5) * 0.05);
          vec2 c = vec2(transformed.z - uChan.y, transformed.y - uChan.z);
          float cg = cos(goc);
          float sg = sin(goc);
          transformed.z = uChan.y + c.x * cg + c.y * sg + ngoc * uBioStrike * 0.3;
          transformed.y = uChan.z - c.x * sg + c.y * cg;
          transformed.x += ngoc * (sin(uBioPhase * 0.62 - ngoc * 1.6) * (0.13 + 0.05 * uBioMove)) * (1.0 - uBioStrike);
        } else if (${modeInt} == 10) {
          // Cóc: uChan = [z vai, z hông, độ cao bụng, |x| gốc chân]
          float nhay = max(0.0, sin(uBioPhase)) * uBioMove;
          float chan = (1.0 - smoothstep(uChan.z * 0.5, uChan.z * 1.3, transformed.y)) * smoothstep(uChan.w * 0.7, uChan.w * 1.3, abs(transformed.x));
          float sau = 1.0 - smoothstep(uChan.y, uChan.x, transformed.z);
          float duoiThang = max(nhay, uBioStrike);
          transformed.z += chan * duoiThang * mix(0.2, -0.42, sau);
          transformed.y -= chan * duoiThang * mix(0.02, 0.2, sau);
          float thup = uBioWind * 0.2 + uBioMove * max(0.0, -sin(uBioPhase)) * 0.12;
          transformed.y *= 1.0 - thup;
          transformed.x *= 1.0 + thup * 0.35;
          float hong = smoothstep(uChan.x - 0.1, uChan.x + 0.3, transformed.z) * (1.0 - smoothstep(uChan.z * 1.1, uChan.z * 1.9, transformed.y)) * (1.0 - chan);
          float phong = 0.5 + 0.5 * sin(uBioPhase * 1.3);
          transformed.xy *= 1.0 + hong * vec2(0.09, 0.05) * phong * (1.0 - uBioMove);
          float dau = smoothstep(uChan.x, uChan.x + 0.5, transformed.z) * (1.0 - chan);
          transformed.z += dau * (uBioStrike * 0.3 - uBioWind * 0.12);
          transformed.y += dau * uBioStrike * 0.1;
        } else if (${modeInt} == 11) {
          // Ong: uChan = [|x| gốc cánh, độ cao gốc cánh, z đầu bụng, độ cao khớp bụng]
          float canh = smoothstep(uChan.x, uChan.x + 0.25, abs(transformed.x)) * smoothstep(uChan.y - 0.06, uChan.y + 0.12, transformed.y);
          float xa = max(0.0, abs(transformed.x) - uChan.x);
          transformed.y += canh * xa * sin(uBioPhase * 4.6) * 0.5;
          transformed.z += canh * xa * cos(uBioPhase * 4.6) * 0.14;
          float bung = smoothstep(uChan.z + 0.05, uChan.z - 0.3, transformed.z) * (1.0 - canh);
          float goc = bung * (uBioStrike * 1.0 - uBioWind * 0.3 + sin(uBioPhase * 0.4) * 0.06);
          vec2 c = vec2(transformed.z - uChan.z, transformed.y - uChan.w);
          float cg = cos(goc);
          float sg = sin(goc);
          transformed.z = uChan.z + c.x * cg - c.y * sg;
          transformed.y = uChan.w + c.x * sg + c.y * cg;
          float chan = (1.0 - smoothstep(uChan.w * 0.3, uChan.w * 0.9, transformed.y)) * (1.0 - bung) * (1.0 - canh);
          transformed.z += chan * (sin(uBioPhase * 0.7 + transformed.x * 5.0) * 0.05 - uBioMove * 0.14 + uBioStrike * 0.18);
        } else if (${modeInt} == 7) {
          // Rết biển: uChan = [z cổ, z đầu, độ cao thân, x ngăn giữa cổ và đuôi]. Đầu luôn ngóc, sóng chạy từ đầu xuống đuôi
          float dau = smoothstep(uChan.x, uChan.y, transformed.z) * (1.0 - smoothstep(uChan.w - 0.35, uChan.w, transformed.x));
          float doc = transformed.z * 1.6 + transformed.x * 1.1;
          float than = 1.0 - dau;
          transformed.y += than * sin(doc - uBioPhase) * (0.035 + 0.07 * uBioMove) * smoothstep(0.02, 0.35, transformed.y);
          transformed.x += than * cos(doc - uBioPhase) * (0.03 + 0.06 * uBioMove);
          float chan = than * (1.0 - smoothstep(0.1, 0.35, transformed.y));
          transformed.z += chan * sin(uBioPhase * 2.4 + doc * 9.0) * 0.06 * (0.35 + uBioMove);
          transformed.y += dau * (0.8 + uBioWind * 0.4 - uBioStrike * 0.75 + sin(uBioPhase * 0.5) * 0.06);
          transformed.z += dau * (0.25 + uBioStrike * 0.75 - uBioWind * 0.4);
          transformed.x += dau * sin(uBioPhase * 0.35) * 0.12;
        } else {
          // Thủy Quỷ Giáp Sắt, Thạch Giáp Khôi Lỗi & Thiết Giáp Trấn Quan: sải chân trái/phải + vặn vai vung binh khí bổ mạnh!
          float legK = 1.0 - smoothstep(0.05, 0.48, hNorm);
          float sideS = sign(transformed.x + 0.001);
          float stride = sin(uBioPhase) * sideS * legK * 0.24 * uBioMove;
          transformed.z += stride;
          transformed.y += max(0.0, stride) * 0.28;
          float upperK = smoothstep(0.38, 0.88, hNorm);
          float twist = upperK * (sin(uBioPhase) * 0.14 * uBioMove - uBioWind * 0.46 + uBioStrike * 0.62);
          float ct = cos(twist);
          float st = sin(twist);
          vec2 uxz = vec2(transformed.x * ct - transformed.z * st, transformed.x * st + transformed.z * ct);
          transformed.x = uxz.x;
          transformed.z = uxz.y + upperK * (uBioStrike * 0.22 - uBioWind * 0.14);
        }`,
      );
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${selfL};` +
        (spec.sang
          ? `
          float dinhSang = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
          float giongMau = dot(normalize(diffuseColor.rgb + 0.001), normalize(uSang + 0.001));
          float vet = ${spec.sang.khe
            ? `(1.0 - smoothstep(0.025, 0.075, dinhSang)) * smoothstep(${spec.sang.khe[0].toFixed(2)}, ${(spec.sang.khe[0] + 0.12).toFixed(2)}, vGoc.y) * smoothstep(${spec.sang.khe[1].toFixed(2)}, ${(spec.sang.khe[1] + 0.1).toFixed(2)}, vGoc.z) * (1.0 - smoothstep(${(spec.sang.khe[2] - 0.08).toFixed(2)}, ${spec.sang.khe[2].toFixed(2)}, vGoc.z))`
            : `smoothstep(${spec.sang.giong ?? 0.95}, ${spec.sang.giong ? (spec.sang.giong + 1) / 2 : 0.99}, giongMau) * smoothstep(0.16, 0.5, dinhSang)`};
          totalEmissiveRadiance = mix(totalEmissiveRadiance, uSangRa * uSangK, vet);
          diffuseColor.rgb = mix(diffuseColor.rgb, uSangRa * 0.4, vet);`
          : ''),
    );
    // Viền mảnh tách quái khỏi nền (tachMau.js); màu đen = không viền
    sh.fragmentShader = 'uniform vec3 uVienQuai;\n' + sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight += uVienQuai * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);\n#include <opaque_fragment>',
    );
    if (spec.sang) sh.fragmentShader = `${spec.sang.khe ? 'varying vec3 vGoc;\n' : ''}uniform vec3 uSang;\nuniform vec3 uSangRa;\nuniform float uSangK;\nuniform float uDa;\n` + sh.fragmentShader;
    if (spec.sang) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))) * vec3(0.8, 0.84, 0.8), uDa);`);
  };

  const lua = spec.lua ? taoLuaThan(kind, spec.lua, { uBioPhase: uPhase, uBioMove: uMoveK, uBioWind: uWindupK, uChan }) : null;
  if (lua) motionRig.add(lua.mesh);

  let mesh = null;
  const attachProto = (proto) => {
    if (!proto || mesh) return;
    if (proto.map) {
      proto.map.colorSpace = THREE.SRGBColorSpace;
      mat.map = proto.map;
    }
    if (proto.normalMap) mat.normalMap = proto.normalMap;
    mat.needsUpdate = true;
    mesh = new THREE.Mesh(proto.geo, mat);
    if (spec.meshScale) mesh.scale.setScalar(spec.meshScale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    motionRig.add(mesh);
  };

  const cached = glbCache.get(kind);
  if (cached) attachProto(cached);
  else ensureMonsterGlb(kind).then(attachProto);

  let phase = Math.random() * 6.28;
  let strikeDecay = 0;

  function animate(dt, { speed = 0, windup = 0, lunge = 0, strike = false } = {}) {
    const isFlyer = modeInt === 1 || modeInt === 4 || modeInt === 11;
    const isHeavy = kind === 'm4_thach_giap' || kind === 'm2_giap_giai';
    const moveK = Math.min(1, speed / (isHeavy ? 2.5 : 3.6));
    phase += dt * (spec.nhip ?? 1) * (modeInt === 1 || modeInt === 11 ? 8.2 + moveK * 4.2 : modeInt === 5 ? 3.0 + moveK * 8.6 : modeInt === 4 ? 3.8 + moveK * 2.5 : 3.2 + moveK * 7.6);

    if (lunge > 0) strikeDecay = Math.sin(lunge * Math.PI);
    else if (strike) strikeDecay = Math.max(strikeDecay, 0.85);
    else strikeDecay = Math.max(0, strikeDecay - dt * 5.2);

    uPhase.value = phase;
    uMoveK.value = moveK;
    uWindupK.value = windup;
    uStrikeK.value = strikeDecay;

    let bobY = spec.hoverY;
    let pitchX = 0;
    let rollZ = 0;
    let surgeZ = 0;

    if (modeInt === 5) {
      bobY += moveK > 0.06 ? Math.abs(Math.sin(phase + 0.4)) * 0.08 * moveK : 0;
      rollZ = Math.sin(phase) * 0.02 * moveK;
    } else if (modeInt === 9) {
      surgeZ = 0; // trườn: khoanh nằm sát đất, chỉ cổ và khoanh chuyển động
    } else if (modeInt === 10) {
      bobY += Math.max(0, Math.sin(phase)) * 0.42 * moveK;
      pitchX = -Math.cos(phase) * 0.16 * moveK;
    } else if (isFlyer) {
      bobY += Math.sin(phase * 0.65) * 0.11;
      rollZ = Math.sin(phase * 0.45) * 0.06 * (0.4 + moveK);
      pitchX = moveK * 0.14;
    } else if (moveK > 0.06) {
      const stepBounce = Math.abs(Math.sin(phase));
      bobY += stepBounce * (isHeavy ? 0.055 : 0.09) * moveK;
      rollZ = Math.sin(phase) * (modeInt === 3 ? 0.065 : 0.035) * moveK;
      pitchX = moveK * (modeInt === 2 ? 0.03 : 0.08);
    } else {
      bobY += Math.sin(phase * 0.8) * 0.018;
    }

    if (modeInt === 5) {
      // Rình: lùi người ra sau. Vồ: ngóc thân trước, nhấc khỏi đất rồi lao tới
      surgeZ = windup > 0 ? -windup * 0.2 : strikeDecay * 0.3;
      if (windup <= 0) {
        pitchX -= strikeDecay * 0.3;
        bobY += strikeDecay * 0.2;
      }
    } else if (modeInt === 9) {
      surgeZ = windup > 0 ? -windup * 0.08 : strikeDecay * 0.3;
    } else if (modeInt === 10) {
      surgeZ = windup > 0 ? -windup * 0.12 : strikeDecay * 0.45;
      if (windup <= 0) {
        bobY += strikeDecay * 0.32;
        pitchX -= strikeDecay * 0.12;
      }
    } else if (modeInt === 11) {
      surgeZ = windup > 0 ? -windup * 0.25 : strikeDecay * 0.4;
      bobY += windup * 0.2 - (windup > 0 ? 0 : strikeDecay * 0.15);
      pitchX -= windup * 0.12 + (windup > 0 ? 0 : strikeDecay * 0.35);
    } else if (windup > 0) {
      pitchX -= windup * (modeInt === 1 ? 0.24 : 0.16);
      surgeZ = -windup * 0.14;
      bobY += modeInt === 1 ? windup * 0.14 : -windup * 0.05;
    } else if (strikeDecay > 0.01) {
      pitchX += strikeDecay * (modeInt === 1 ? 0.34 : 0.22);
      surgeZ = strikeDecay * 0.24;
      if (modeInt === 1) bobY -= strikeDecay * 0.18;
    }

    motionRig.position.set(0, bobY, surgeZ);
    motionRig.rotation.set(pitchX, 0, rollZ);
    if (lua) lua.update(dt, Math.max(windup, strikeDecay));

    const shadowScale = Math.max(0.65, 1 - (bobY - spec.hoverY) * 0.38);
    shadowMesh.scale.set(spec.shadowR * shadowScale, 1, spec.shadowR * (modeInt === 5 ? 1.35 : 0.85) * shadowScale);
  }

  return {
    root,
    animate,
    flashMats: [mat],
    height: (spec.height + spec.hoverY) * scale,
    uSangRa,
    uSangK,
    uDa,
  };
}
// Boss dựng từ GLB: cùng cách chuyển động với quái, thêm hóa đá lúc ngủ và đổi màu sáng khi sang pha 2 (giao diện Boss.look / Boss.pose)
function build3DGlbBoss(kind, scale) {
  const m = build3DGlbMonster(kind, scale);
  const spec = MONSTER_3D_SPECS[kind];
  const mauOf = (x) => new THREE.Color(x === 'hoa' ? spec.sang.pha2 ?? 0xff6a1a : spec.sang.toa ?? spec.sang.mau);
  return {
    ...m,
    eyes: new THREE.Group(), // mắt sáng nằm sẵn trong ảnh của model
    setPhaseLook(a, b = a, k = 1) {
      m.uDa.value = (a === 'stone' ? 1 - k : 0) + (b === 'stone' ? k : 0);
      m.uSangRa.value.lerpColors(mauOf(a), mauOf(b), k);
      m.uSangK.value = spec.sang.manh * (1 - m.uDa.value * 0.85);
    },
    // arm: lấy đà bằng thân trên, leg: nhấc mình dậm xuống
    animate(arm = 0, leg = 0, phase = 0, moveK = 0, info = {}) {
      const da = info.state === 'windup' || info.state === 'cast';
      const k = Math.max(arm, leg);
      m.animate(Math.min(info.dt ?? 0.016, 0.05), { speed: moveK * 3.6, windup: da ? k : 0, strike: !da && k > 0.3 });
    },
  };
}

const MONSTER_25D_SPECS = {
  // Map 2 — Khe suối Đá Bạc
  m2_giap_giai: { w: 2.1, h: 1.65, faceSign: -1, hoverY: 0, shadowR: 1.05, style: 'heavy' },
  m2_tinh_linh_suoi: { w: 1.85, h: 2.15, faceSign: 1, hoverY: 0.16, shadowR: 0.78, style: 'flyer' },
  // Map 3 — Bãi cọc ngầm Bạch Đằng
  m3_son_mieu: { w: 1.88, h: 2.05, faceSign: 1, hoverY: 0, shadowR: 0.84, style: 'warrior' },
  m3_truc_tien_hau: { w: 2.05, h: 2.15, faceSign: -1, hoverY: 0.05, shadowR: 0.94, style: 'serpent' },
  // Map 4 — Hang Con Moong
  m4_thach_giap: { w: 2.25, h: 2.28, faceSign: -1, hoverY: 0, shadowR: 1.12, style: 'heavy' },
  m4_doi_huyet: { w: 1.95, h: 1.62, faceSign: -1, hoverY: 0.52, shadowR: 0.76, style: 'flyer' },
  // Map 5 — Thủy động Hàm Rồng · Tràng An
  m5_ngac_ngu: { w: 2.35, h: 1.62, faceSign: 1, hoverY: 0, shadowR: 1.15, style: 'beast' },
  m5_ma_troi: { w: 1.75, h: 1.85, faceSign: -1, hoverY: 0.34, shadowR: 0.74, style: 'flyer' },
  // Map 6 — Đèo Hải Vân · Hải Vân Quan
  m6_cuong_phong: { w: 2.15, h: 2.22, faceSign: -1, hoverY: 0, shadowR: 0.96, style: 'warrior' },
  m6_ung_yeu: { w: 2.15, h: 1.82, faceSign: -1, hoverY: 0.58, shadowR: 0.82, style: 'flyer' },
  // Map 7 — Thung lũng Mai Châu
  m7_bu_nhin: { w: 1.95, h: 2.05, faceSign: 1, hoverY: 0, shadowR: 0.84, style: 'warrior' },
  m7_co_trung_su: { w: 1.88, h: 2.12, faceSign: -1, hoverY: 0, shadowR: 0.82, style: 'caster' },
  // Map 8 — Cổ địa đạo Đất Thép · Củ Chi
  m8_ho_phap_da: { w: 2.18, h: 2.22, faceSign: 1, hoverY: 0, shadowR: 1.04, style: 'heavy' },
  m8_linh_the_co_ngu: { w: 2.1, h: 1.85, faceSign: -1, hoverY: 0, shadowR: 0.96, style: 'serpent' },
  // Map 9 — Chân núi Tản Viên · Trận đồ Sơn Tinh
  m9_yeu_binh: { w: 2.05, h: 2.12, faceSign: 1, hoverY: 0, shadowR: 0.88, style: 'warrior' },
  m9_hac_phap_su: { w: 1.92, h: 2.15, faceSign: 1, hoverY: 0.14, shadowR: 0.82, style: 'caster' },
  // Map 10 — Đỉnh Đầu Rồng · Đại Phong Ấn Tản Viên
  m10_thien_loi_si: { w: 2.15, h: 2.22, faceSign: 1, hoverY: 0, shadowR: 0.94, style: 'warrior' },
  m10_van_loi_dieu: { w: 2.25, h: 1.98, faceSign: -1, hoverY: 0.62, shadowR: 0.88, style: 'flyer' },
  // === HỒI 2: SÔNG NƯỚC (MAP 11 -> MAP 20 · MẠCH MÁU SÔNG HỒNG · TỤ KHÍ / HOÀNG GIAI) ===
  // Map 11 — Ngã ba Bạch Hạc
  m11_thuy_giao: { w: 2.22, h: 2.12, faceSign: 1, hoverY: 0.04, shadowR: 1.06, style: 'serpent' },
  m11_phu_sa_linh: { w: 1.92, h: 2.25, faceSign: -1, hoverY: 0.24, shadowR: 0.84, style: 'flyer' },
  // Map 12 — Bãi bồi chôn làng
  m12_sa_giap_giai: { w: 2.28, h: 1.78, faceSign: -1, hoverY: 0, shadowR: 1.12, style: 'heavy' },
  m12_tuong_dat_phu_sa: { w: 1.96, h: 2.18, faceSign: -1, hoverY: 0, shadowR: 0.92, style: 'caster' },
  // Map 13 — Bãi dâu tơ trắng
  m13_thien_tam_yeu: { w: 2.25, h: 1.68, faceSign: -1, hoverY: 0, shadowR: 1.08, style: 'beast' },
  m13_bach_diep_nu: { w: 2.18, h: 2.16, faceSign: 1, hoverY: 0.36, shadowR: 0.86, style: 'flyer' },
  // Map 14 — Thành Cổ Loa
  m14_co_loa_giap_ve: { w: 2.02, h: 2.22, faceSign: -1, hoverY: 0, shadowR: 0.92, style: 'warrior' },
  m14_than_co_xa_thu: { w: 1.98, h: 2.14, faceSign: 1, hoverY: 0, shadowR: 0.88, style: 'caster' },
  // Map 15 — Làng gốm Bát Tràng
  m15_hoa_dao_khoi_loi: { w: 2.26, h: 2.25, faceSign: 1, hoverY: 0, shadowR: 1.1, style: 'heavy' },
  m15_huyet_men_linh: { w: 2.0, h: 2.18, faceSign: -1, hoverY: 0.28, shadowR: 0.84, style: 'flyer' },
  // Map 16 — Đê vỡ
  m16_thiet_nguu_ma: { w: 2.32, h: 2.28, faceSign: 1, hoverY: 0, shadowR: 1.14, style: 'heavy' },
  m16_xoay_lu_quai: { w: 2.18, h: 2.16, faceSign: -1, hoverY: 0.04, shadowR: 1.04, style: 'caster' },
  // Map 17 — Đầm Dạ Trạch
  m17_dam_trach_xa: { w: 2.16, h: 2.15, faceSign: 1, hoverY: 0, shadowR: 1.02, style: 'serpent' },
  m17_ho_diep_suong: { w: 1.98, h: 2.14, faceSign: 1, hoverY: 0.16, shadowR: 0.84, style: 'caster' },
  // Map 18 — Chợ đêm Phố Hiến
  m18_am_duong_khach: { w: 2.12, h: 2.18, faceSign: -1, hoverY: 0, shadowR: 0.92, style: 'warrior' },
  m18_linh_den_keo_quan: { w: 1.88, h: 2.16, faceSign: 1, hoverY: 0.38, shadowR: 0.82, style: 'flyer' },
  // Map 19 — Bến Bình Than · Lục Đầu Giang
  m19_thuy_quan_ta_hoa: { w: 2.16, h: 2.22, faceSign: 1, hoverY: 0, shadowR: 0.94, style: 'warrior' },
  m19_hoa_tien_xa: { w: 2.02, h: 2.14, faceSign: 1, hoverY: 0, shadowR: 0.88, style: 'caster' },
  // Map 20 — Cửa biển Ngư Tinh
  m20_ngu_tinh_chien_giap: { w: 2.24, h: 2.24, faceSign: 1, hoverY: 0, shadowR: 1.02, style: 'warrior' },
  m20_hai_yeu_cua_song: { w: 2.04, h: 2.22, faceSign: -1, hoverY: 0.14, shadowR: 0.88, style: 'caster' },
};

// Quái map 31–50: cỡ tấm do tools/cat_quai.py đo từ tranh
for (const [id, s] of Object.entries(QUAI_TAM)) if (s.style) MONSTER_25D_SPECS[id] = s;

// Boss tranh map 31–50: màu vòng trận dưới chân theo hành [vòng chính, vòng phụ, ánh hắt lên thân]
const MAU_BOSS = {
  kim: [0xe8c060, 0xf4f0e0, 0x241e12],
  moc: [0x5cc84a, 0xd8f07a, 0x14240e],
  thuy: [0x26c6ff, 0x9af0ff, 0x0c2434],
  hoa: [0xff6a24, 0xffd060, 0x30140a],
  tho: [0xd89a48, 0xffe0a0, 0x261a0c],
};
const HANH_BOSS = Object.fromEntries(BOSS_DS.map((b) => [b.model, b.element]));
// Tranh map 31–50 vẽ đậm, đèn trong game làm tối thêm: nhân sáng để giữ đúng màu tranh
const SANG_TRANH = new THREE.Color(1.45, 1.42, 1.38);
// Chỗ vẽ sáng trong tranh (mắt, khe lửa, đèn) tự phát sáng, phần tối còn lại hắt nhẹ để không chìm vào map đêm
function tuSang(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float sangTranh = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b));
      totalEmissiveRadiance += sampledDiffuseColor.rgb * (0.2 + 0.75 * smoothstep(0.35, 0.9, sangTranh));`,
    );
  };
  mat.customProgramCacheKey = () => 'tranh31';
}
const laBossTranh = (kind) => !!QUAI_TAM[kind]?.tiLe;

const CAM_YAW_RAD = THREE.MathUtils.degToRad(camCfg.yaw || 45);

function buildNanoBanana25DMonster(kind, scale = 1) {
  const spec = MONSTER_25D_SPECS[kind];
  if (!spec) return null;

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Chốt xoay bù góc root.rotation.y để tấm sprite 2.5D luôn hướng thẳng mặt vào ống kính 45° (không bao giờ bị dẹt nghiêng cạnh!)
  const billboardPivot = new THREE.Group();
  billboardPivot.rotation.y = CAM_YAW_RAD;
  root.add(billboardPivot);

  // Bóng đổ tiếp đất mềm dưới chân quái
  const shadowMat = g('mat_mob_shadow_25d', () =>
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.82,
    }),
  );
  const shadowGeo = g('geo_mob_shadow_disc', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI * 0.5));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.03;
  shadowMesh.scale.set(spec.shadowR, 1, spec.shadowR * 0.68);
  shadowMesh.renderOrder = 2;
  billboardPivot.add(shadowMesh);

  // Tấm nhân vật 2.5D tách nền sắc nét, dùng MeshLambertMaterial siêu nhẹ + bóng tiếp đất mềm dưới chân để khóa cứng 60 FPS khi quần chiến 15+ quái!
  const tex = getMonsterTexture(kind);
  const spriteMat = new THREE.MeshLambertMaterial({
    map: tex,
    color: kind in QUAI_TAM ? SANG_TRANH : 0xffffff,
    emissive: 0x181410,
    emissiveIntensity: 0.42,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
  });
  if (kind in QUAI_TAM) tuSang(spriteMat);

  const motionRig = new THREE.Group();
  motionRig.position.y = spec.hoverY;
  billboardPivot.add(motionRig);

  const cardMesh = new THREE.Mesh(getBillboardCardGeo(), spriteMat);
  cardMesh.scale.set(spec.w * spec.faceSign, spec.h, 1);
  cardMesh.castShadow = false;
  cardMesh.receiveShadow = false;
  motionRig.add(cardMesh);

  let t = Math.random() * 8;
  let flipCur = spec.faceSign;

  function animate(dt, { speed = 0, windup = 0, lunge = 0, strike = false } = {}) {
    // Giữ mặt phẳng 2.5D luôn vuông góc với trục nhìn camera 45°
    billboardPivot.rotation.y = CAM_YAW_RAD - root.rotation.y;

    // Tính hướng nhìn trái/phải trên màn hình từ góc xoay thế giới của quái
    const screenDir = Math.sin(root.rotation.y - CAM_YAW_RAD);
    const wantScreenSign = Math.abs(screenDir) < 0.06 ? Math.sign(flipCur * spec.faceSign) || 1 : screenDir >= 0 ? 1 : -1;
    const wantFlip = wantScreenSign * spec.faceSign;
    flipCur += (wantFlip - flipCur) * Math.min(1, dt * 20);
    if (Math.abs(flipCur) < 0.18) flipCur = 0.18 * Math.sign(wantFlip || 1);

    const isFlyer = spec.style === 'flyer';
    const isHeavy = spec.style === 'heavy';
    const moveK = Math.min(1, speed / (isHeavy ? 2.6 : 3.8));
    t += dt * (isFlyer ? 5.6 + moveK * 3.5 : 3.0 + moveK * 6.8);

    // Nhịp thở, bước dậm chạy, gồng lấy đà (windup) & lao vồ/chém (lunge / strike)
    let bobY = spec.hoverY;
    let squashY = 1.0;
    let stretchX = 1.0;
    let tiltZ = 0;

    if (isFlyer) {
      bobY += Math.sin(t) * 0.12;
      squashY = 1 + Math.sin(t * 1.3) * 0.035;
      stretchX = 1 - Math.sin(t * 1.3) * 0.03;
    } else if (moveK > 0.08) {
      const stride = Math.abs(Math.sin(t));
      bobY += stride * (isHeavy ? 0.065 : 0.12) * moveK;
      squashY = 1 + (stride - 0.45) * 0.07 * moveK;
      stretchX = 1 - (stride - 0.45) * 0.05 * moveK;
      tiltZ = -wantScreenSign * (0.08 * moveK + Math.sin(t) * 0.045 * moveK);
    } else {
      const breath = Math.sin(t * 0.9);
      squashY = 1 + breath * 0.026;
      stretchX = 1 - breath * 0.018;
    }

    if (windup > 0) {
      // Thu mình tụ lực về phía sau rõ nét trước khi tung đòn
      squashY *= 1 - windup * 0.11;
      stretchX *= 1 + windup * 0.09;
      tiltZ += wantScreenSign * windup * 0.18;
      motionRig.position.x = -wantScreenSign * windup * 0.14;
    } else if (lunge > 0 || strike) {
      const punch = lunge > 0 ? Math.sin(lunge * Math.PI) : 0.42;
      squashY *= 1 + punch * 0.08;
      stretchX *= 1 + punch * 0.06;
      tiltZ -= wantScreenSign * punch * 0.24;
      motionRig.position.x = wantScreenSign * punch * 0.18;
    } else {
      motionRig.position.x *= Math.max(0, 1 - dt * 14);
    }

    motionRig.position.y = bobY;
    motionRig.rotation.z = tiltZ;
    cardMesh.scale.set(spec.w * flipCur * stretchX, spec.h * squashY, 1);

    const shadowScale = Math.max(0.68, 1 - (bobY - spec.hoverY) * 0.45);
    shadowMesh.scale.set(spec.shadowR * shadowScale, 1, spec.shadowR * 0.68 * shadowScale);
  }

  return {
    root,
    animate,
    flashMats: [spriteMat],
    height: (spec.h + spec.hoverY) * scale,
  };
}

function matStd(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.58,
    metalness: 0.2,
    ...opts,
  });
}

function addPart(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, castShadow = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  m.castShadow = castShadow;
  parent.add(m);
  return m;
}

// Đại Boss Trấn Ải Đỉnh Đầu Rồng Tản Viên (Map 10): Cự Thần Lôi Ấn 3D cao ~5.5m + Pháp Luân Lôi Trống Đông Sơn 12 Tia
function buildStormColossusBoss(scale = 1.5, fallbackBossFn) {
  const base = bronzeBossReady() ? makeBronzeColossus(scale) : fallbackBossFn(scale);
  const thunderGold = matStd(0xffd25a, { emissive: 0xd97b10, emissiveIntensity: 1.4, roughness: 0.28, metalness: 0.65 });
  const boltCyan = matStd(0x82f6ff, { emissive: 0x1ea8ff, emissiveIntensity: 1.65, roughness: 0.18 });

  const halo = new THREE.Group();
  halo.position.set(0, 1.76, -0.44);
  halo.scale.setScalar(0.66);
  addPart(halo, g('boss10_ring_o', () => new THREE.TorusGeometry(1.24, 0.055, 8, 32)), thunderGold);
  addPart(halo, g('boss10_ring_i', () => new THREE.TorusGeometry(0.92, 0.038, 6, 28)), boltCyan);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    addPart(
      halo,
      g('boss10_fret', () => new THREE.BoxGeometry(0.12, 0.24, 0.045)),
      i % 2 === 0 ? thunderGold : boltCyan,
      Math.cos(a) * 1.08,
      Math.sin(a) * 1.08,
      0,
      0,
      0,
      a - Math.PI * 0.5,
    );
    addPart(
      halo,
      g('boss10_ray12', () => new THREE.ConeGeometry(0.075, 0.44, 4)),
      i % 2 === 0 ? thunderGold : boltCyan,
      Math.cos(a) * 1.46,
      Math.sin(a) * 1.46,
      0,
      0,
      0,
      a - Math.PI * 0.5,
    );
  }
  base.root.add(halo);
  base.flashMats.push(thunderGold, boltCyan);

  const origAnimate = base.animate;
  let spinT = 0;
  base.animate = (...args) => {
    const info = args[4];
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    spinT += dt * 1.15;
    halo.rotation.z = spinT;
    return origAnimate(...args);
  };
  return base;
}

// Đại Boss Hồi 2 (Hộ Thành Thần Cơ Cự Tượng Cổ Loa & Đại Boss Cự Quái Ngư Tinh Cửa Biển):
// Kết hợp mô hình PBR 2.5D cỡ lớn (~4.6m-5.2m) với vòng trận pháp 3D xoay dưới chân, mắt thần 3D rực lửa và chuyển động dậm/chém lực nặng!
function buildHoi2BossModel(kind, scale = 1.45) {
  const isLeviathan = kind === 'boss_ngu_tinh_tran_hai';
  const rieng = laBossTranh(kind) ? QUAI_TAM[kind] : null;
  const mau = rieng && (MAU_BOSS[HANH_BOSS[kind]] || MAU_BOSS.kim);
  const w = rieng ? Math.sqrt(12.5 * rieng.tiLe) : isLeviathan ? 3.45 : 3.25;
  const h = rieng ? w / rieng.tiLe : isLeviathan ? 3.55 : 3.35;
  const faceSign = rieng?.faceSign ?? -1;
  const sang = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  const emThan = mau ? new THREE.Color(mau[2]) : new THREE.Color(isLeviathan ? 0x0c2c3e : 0x2c200c);

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const billboardPivot = new THREE.Group();
  billboardPivot.rotation.y = CAM_YAW_RAD;
  root.add(billboardPivot);

  const shadowMat = g('mat_mob_shadow_25d', () =>
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    }),
  );
  const shadowGeo = g('geo_mob_shadow_disc', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI * 0.5));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.y = 0.035;
  shadowMesh.scale.set(1.65, 1, 1.15);
  shadowMesh.renderOrder = 2;
  billboardPivot.add(shadowMesh);

  // Đế trận pháp 3D xoay dưới chân Boss (Vòng bánh răng Nỏ Thần Cổ Loa hoặc Vòng Xoáy Nước Huyết Phù Sa Ngư Tinh)
  const ringGroup = new THREE.Group();
  ringGroup.position.y = 0.09;
  root.add(ringGroup);
  const ringMatPrimary = matStd(mau ? mau[0] : isLeviathan ? 0x26c6ff : 0xe6b44c, {
    emissive: mau ? sang(mau[0], 0.35) : isLeviathan ? 0x0a5a8a : 0x7c4a0a,
    emissiveIntensity: 1.15,
    metalness: 0.62,
    roughness: 0.3,
  });
  const ringMatAccent = matStd(mau ? mau[1] : isLeviathan ? 0xff4d28 : 0x7ce8ff, {
    emissive: mau ? sang(mau[1], 0.35) : isLeviathan ? 0x8a1806 : 0x1a789e,
    emissiveIntensity: 1.25,
    metalness: 0.48,
    roughness: 0.28,
  });
  addPart(ringGroup, g('h2boss_torus_o', () => new THREE.TorusGeometry(1.42, 0.048, 8, 32).rotateX(Math.PI * 0.5)), ringMatPrimary);
  addPart(ringGroup, g('h2boss_torus_i', () => new THREE.TorusGeometry(1.04, 0.034, 6, 24).rotateX(Math.PI * 0.5)), ringMatAccent);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    addPart(
      ringGroup,
      g('h2boss_fin', () => new THREE.ConeGeometry(0.085, 0.38, 4)),
      i % 2 === 0 ? ringMatPrimary : ringMatAccent,
      Math.cos(a) * 1.44,
      0.16,
      Math.sin(a) * 1.44,
      0.32 * Math.sin(a),
      -a,
      -0.32 * Math.cos(a),
    );
  }

  const tex = getMonsterTexture(kind);
  const spriteMat = new THREE.MeshLambertMaterial({
    map: tex,
    color: new THREE.Color(1.02, 1.04, 1.0),
    emissive: mau ? emThan.clone() : new THREE.Color(isLeviathan ? 0x163648 : 0x2a2012),
    emissiveIntensity: 0.62,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
  });
  if (rieng) tuSang(spriteMat);

  const motionRig = new THREE.Group();
  billboardPivot.add(motionRig);
  const cardMesh = new THREE.Mesh(getBillboardCardGeo(), spriteMat);
  cardMesh.scale.set(w * faceSign, h, 1);
  motionRig.add(cardMesh);

  // Cặp mắt thần 3D phát tia đỏ máu khi ngủ phong ấn và rực vàng/lửa khi thức tỉnh (tương thích 100% Boss.look)
  const eyes = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd92614 });
  const eyeGeo = g('h2boss_eye', () => new THREE.OctahedronGeometry(0.055, 0));
  // Tranh boss map 31–50 đã vẽ sẵn mắt phát sáng, không gắn thêm
  for (const sx of rieng ? [] : [-0.14, 0.06]) {
    const em = new THREE.Mesh(eyeGeo, eyeMat);
    em.position.set(sx, h * 0.78, 0.16);
    eyes.add(em);
  }
  motionRig.add(eyes);

  let spinT = 0;
  let flipCur = faceSign;
  const nhanSang = rieng ? 1.38 : 1;

  function setPhaseLook(modeA, modeB = modeA, k = 1) {
    // Boss tranh: nửa đầu đúng màu tranh, nửa sau ánh thêm màu của hành mới
    const hanhMoi = (m) => rieng && m !== HANH_BOSS[kind] && MAU_BOSS[m];
    const colOf = (m) =>
      m === 'stone'
        ? new THREE.Color(0.68, 0.7, 0.68)
        : rieng
          ? new THREE.Color(1.04, 1.03, 1.0).lerp(new THREE.Color(hanhMoi(m) ? hanhMoi(m)[1] : 0xffffff), hanhMoi(m) ? 0.4 : 0)
          : m === 'hoa'
          ? new THREE.Color(1.22, 0.88, 0.76)
          : new THREE.Color(1.06, 1.04, 1.0);
    const emOf = (m) =>
      m === 'stone'
        ? new THREE.Color(0x08090a)
        : rieng
          ? new THREE.Color(hanhMoi(m) ? hanhMoi(m)[2] : 0x0e0d0c)
          : m === 'hoa'
          ? new THREE.Color(0x4a1608)
          : emThan;
    spriteMat.color.lerpColors(colOf(modeA), colOf(modeB), k).multiplyScalar(nhanSang);
    spriteMat.emissive.lerpColors(emOf(modeA), emOf(modeB), k);
  }

  function animate(arm = 0, leg = 0, phase = 0, moveK = 0, info = {}) {
    const dt = Math.min(info?.dt ?? 0.016, 0.05);
    spinT += dt;
    ringGroup.rotation.y = spinT * (1.1 + arm * 2.2 + leg * 2.5);
    billboardPivot.rotation.y = CAM_YAW_RAD - root.rotation.y;

    const screenDir = Math.sin(root.rotation.y - CAM_YAW_RAD);
    const wantScreenSign = Math.abs(screenDir) < 0.08 ? Math.sign(flipCur * faceSign) || 1 : screenDir >= 0 ? 1 : -1;
    const wantFlip = wantScreenSign * faceSign;
    flipCur += (wantFlip - flipCur) * Math.min(1, dt * 14);
    const flipSign = flipCur >= 0 ? 1 : -1;
    const turnSquash = Math.max(0.76, Math.abs(flipCur));

    const breath = Math.sin(spinT * 2.6) * 0.022;
    const strideBob = Math.abs(Math.sin(phase)) * 0.11 * moveK;
    const slamJump = leg > 0 ? Math.sin(leg * Math.PI) * 0.34 : 0;
    const slashLean = arm > 0 ? Math.sin(arm * Math.PI) * 0.16 : 0;

    motionRig.position.y = strideBob + slamJump;
    motionRig.position.x = flipSign * slashLean * 0.45;
    cardMesh.scale.set(w * flipSign * turnSquash * (1 + arm * 0.08), h * (1 + breath + leg * 0.08 - strideBob * 0.04), 1);
    cardMesh.rotation.z = -flipSign * (slashLean - leg * 0.1);
    eyes.position.x = flipSign < 0 ? 0.08 : -0.04;
  }

  return {
    root,
    animate,
    setPhaseLook,
    eyes,
    tuNhuom: !!rieng,
    flashMats: [spriteMat, ringMatPrimary, ringMatAccent],
    height: h * scale * 0.92,
  };
}

export function makeRegionalMonsterModel(kind, scale = 1, color = null, fallbacks = {}) {
  if (kind === 'storm_colossus') {
    return buildStormColossusBoss(scale, fallbacks.makeBronzeMan);
  }
  if (kind.startsWith('boss_') && kind in MONSTER_3D_SPECS) return build3DGlbBoss(kind, scale);
  if (kind === 'boss_co_loa_cu_tuong' || kind === 'boss_ngu_tinh_tran_hai' || laBossTranh(kind)) {
    return buildHoi2BossModel(kind, scale);
  }
  if (kind in MONSTER_3D_SPECS) {
    return build3DGlbMonster(kind, scale, color);
  }
  const hoi3 = makeHoi3MonsterModel(kind, scale);
  if (hoi3) return hoi3;
  if (kind in MONSTER_25D_SPECS) {
    return buildNanoBanana25DMonster(kind, scale);
  }
  return null;
}

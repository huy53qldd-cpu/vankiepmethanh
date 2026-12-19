import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { camera as camCfg } from '../data/render.json';
import { bronzeBossReady, makeBronzeColossus } from './bronzeBoss.js';
import { makeHoi3MonsterModel } from './hoi3Monsters.js';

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

  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.color.setRGB(1.32, 1.26, 1.2);
  if (tint) mat.color.lerp(new THREE.Color(tint).multiplyScalar(3.4), 0.58);

  const modeInt = spec.animMode;
  const maxH = Math.max(0.5, spec.height);
  const selfL = spec.selfLight.toFixed(2);
  mat.customProgramCacheKey = () => `mob3d_bio_${modeInt}_${selfL}`;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBioPhase = uPhase;
    sh.uniforms.uBioMove = uMoveK;
    sh.uniforms.uBioWind = uWindupK;
    sh.uniforms.uBioStrike = uStrikeK;
    sh.vertexShader =
      `uniform float uBioPhase;\nuniform float uBioMove;\nuniform float uBioWind;\nuniform float uBioStrike;\n` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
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
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ${selfL};`,
    );
  };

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
    const isFlyer = modeInt === 1 || modeInt === 4;
    const isHeavy = kind === 'm4_thach_giap' || kind === 'm2_giap_giai';
    const moveK = Math.min(1, speed / (isHeavy ? 2.5 : 3.6));
    phase += dt * (modeInt === 1 ? 8.2 + moveK * 4.2 : modeInt === 4 ? 3.8 + moveK * 2.5 : 3.2 + moveK * 7.6);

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

    if (isFlyer) {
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

    if (windup > 0) {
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

    const shadowScale = Math.max(0.65, 1 - (bobY - spec.hoverY) * 0.38);
    shadowMesh.scale.set(spec.shadowR * shadowScale, 1, spec.shadowR * 0.85 * shadowScale);
  }

  return {
    root,
    animate,
    flashMats: [mat],
    height: (spec.height + spec.hoverY) * scale,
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
    color: 0xffffff,
    emissive: 0x181410,
    emissiveIntensity: 0.42,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
  });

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
  const w = isLeviathan ? 3.45 : 3.25;
  const h = isLeviathan ? 3.55 : 3.35;
  const faceSign = -1;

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
  const ringMatPrimary = matStd(isLeviathan ? 0x26c6ff : 0xe6b44c, {
    emissive: isLeviathan ? 0x0a5a8a : 0x7c4a0a,
    emissiveIntensity: 1.15,
    metalness: 0.62,
    roughness: 0.3,
  });
  const ringMatAccent = matStd(isLeviathan ? 0xff4d28 : 0x7ce8ff, {
    emissive: isLeviathan ? 0x8a1806 : 0x1a789e,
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
    emissive: new THREE.Color(isLeviathan ? 0x163648 : 0x2a2012),
    emissiveIntensity: 0.62,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
  });

  const motionRig = new THREE.Group();
  billboardPivot.add(motionRig);
  const cardMesh = new THREE.Mesh(getBillboardCardGeo(), spriteMat);
  cardMesh.scale.set(w * faceSign, h, 1);
  motionRig.add(cardMesh);

  // Cặp mắt thần 3D phát tia đỏ máu khi ngủ phong ấn và rực vàng/lửa khi thức tỉnh (tương thích 100% Boss.look)
  const eyes = new THREE.Group();
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd92614 });
  const eyeGeo = g('h2boss_eye', () => new THREE.OctahedronGeometry(0.055, 0));
  for (const sx of [-0.14, 0.06]) {
    const em = new THREE.Mesh(eyeGeo, eyeMat);
    em.position.set(sx, h * 0.78, 0.16);
    eyes.add(em);
  }
  motionRig.add(eyes);

  let spinT = 0;
  let flipCur = faceSign;

  function setPhaseLook(modeA, modeB = modeA, k = 1) {
    const colOf = (m) =>
      m === 'stone'
        ? new THREE.Color(0.68, 0.7, 0.68)
        : m === 'hoa'
          ? new THREE.Color(1.22, 0.88, 0.76)
          : new THREE.Color(1.06, 1.04, 1.0);
    const emOf = (m) =>
      m === 'stone'
        ? new THREE.Color(0x08090a)
        : m === 'hoa'
          ? new THREE.Color(0x4a1608)
          : new THREE.Color(isLeviathan ? 0x0c2c3e : 0x2c200c);
    spriteMat.color.lerpColors(colOf(modeA), colOf(modeB), k);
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
    flashMats: [spriteMat, ringMatPrimary, ringMatAccent],
    height: h * scale * 0.92,
  };
}

export function makeRegionalMonsterModel(kind, scale = 1, color = null, fallbacks = {}) {
  if (kind === 'storm_colossus') {
    return buildStormColossusBoss(scale, fallbacks.makeBronzeMan);
  }
  if (kind === 'boss_co_loa_cu_tuong' || kind === 'boss_ngu_tinh_tran_hai') {
    return buildHoi2BossModel(kind, scale);
  }
  const hoi3 = makeHoi3MonsterModel(kind, scale);
  if (hoi3) return hoi3;
  if (kind in MONSTER_3D_SPECS) {
    return build3DGlbMonster(kind, scale, color);
  }
  if (kind in MONSTER_25D_SPECS) {
    return buildNanoBanana25DMonster(kind, scale);
  }
  return null;
}

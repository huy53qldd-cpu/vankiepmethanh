import * as THREE from 'three';
import elements from '../data/elements.json';
import { monPhu } from './mon_phu.js';
import { getPhapSuGeos } from '../vfx/shaders/phap_su_shaders.js';
import { getXaTienGeos } from '../vfx/shaders/xa_tien_shaders.js';

// Vũ khí phụ trên người (HUY chốt 2026-12-20): đeo món nào là thấy món đó trên người.
// - Buộc thắt lưng (bảng BELT): dao găm, tù và, phi tiễn, lôi châu, quả bầu, bùa chú, hình nhân thế mạng, ngọc bội.
// - Khiên đồng đeo ngoài cẳng tay trái.
// - Áo tơi không hiện khi chỉ đeo; bấm dùng (tàng hình) mới hiện mờ mờ theo người.
// Khi tung chiêu, món đồ rời thắt lưng lên tay hoặc bay trước ngực rồi về chỗ cũ.

// span: cỡ món (m theo hệ xương); pos/rot: chỗ buộc theo xương hông (+X bên trái, +Z phía trước); sway: độ đung đưa khi chạy.
const BELT = {
  ds_dg: { span: 0.46, pos: [0.06, 0.06, -0.185], rot: [0.1, 0, 1.15], sway: 0.04 },
  ds_tv: { span: 0.46, pos: [0.07, 0.03, -0.215], rot: [0, 0, 0.25], sway: 0.05 },
  tt_nb: { span: 0.3, hang: 0.94, pos: [-0.12, 0.05, 0.185], rot: [0.05, -0.3, 0], sway: 0.1 },
  xt_pt: { span: 0.48, pos: [0, 0.05, -0.2], rot: [0.5, 1.57, 0], sway: 0.04 },
  xt_lc: { span: 0.25, hang: 0.9, pos: [0.15, 0.03, 0.2], rot: [0, 0.6, 0], sway: 0.1 },
  ps_qb: { span: 0.36, hang: 0.85, pos: [0.15, 0.04, 0.2], rot: [0.05, 0.5, 0.1], sway: 0.1 },
  ps_bu: { span: 0.34, hang: 0.95, pos: [0.12, 0.05, 0.19], rot: [0, 0.4, 0], sway: 0.12 },
  ps_mt: { span: 0.34, hang: 0.95, pos: [0.15, 0.06, 0.2], rot: [0, 0.5, 0], sway: 0.1 },
};

// Phi tiễn và hình nhân chưa có model .glb riêng (ảnh đã duyệt ở nguon-hinh/vu-khi-nghe): mượn hình 3D trong bộ VFX của Gemini.
// Thả xt_pt.glb, ps_mt.glb vào src/assets/vu-khi/ là tự thay.
function makeBorrowed(id) {
  const g = new THREE.Group();
  const add = (geo, color, emissive, metalness, fix) => {
    const m = new THREE.Mesh(geo.clone(), new THREE.MeshStandardMaterial({ color, emissive, metalness, roughness: metalness ? 0.4 : 0.85 }));
    fix?.(m);
    m.castShadow = true;
    g.add(m);
  };
  if (id === 'ps_mt') {
    const k = getPhapSuGeos();
    for (const part of [k.strawTorso, k.strawArms, k.strawHead]) add(part, 0xd9b25e, 0x4a3512, 0);
    for (const y of [0.3, 0.62]) add(k.strawTorso, 0xb3201c, 0x4a0806, 0, (m) => (m.scale.set(1.14, 0.09, 1.14), (m.position.y = y - 0.034)));
    add(k.talisman, 0xf3d154, 0x6a4a08, 0, (m) => (m.material.side = THREE.DoubleSide, m.scale.setScalar(0.45), m.position.set(0, 0.48, 0.17)));
  } else if (id === 'xt_pt') {
    const k = getXaTienGeos();
    for (const x of [-0.05, 0, 0.05]) {
      add(k.arrowShaft, 0x6a4526, 0x1c0e06, 0, (m) => (m.position.x = x));
      add(k.arrowHead, 0xd8a243, 0x4a3008, 0.6, (m) => (m.position.x = x));
    }
  } else return null;
  return g;
}

function makeBeltItem(id) {
  const spec = BELT[id];
  let item = makeNormalizedMesh(id, spec.span, spec.hang ?? 0.5, spec.hang === undefined);
  if (!item) {
    const raw = makeBorrowed(id);
    if (!raw) return null;
    const box = new THREE.Box3().setFromObject(raw);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    if (spec.hang !== undefined) c.y = box.min.y + size.y * spec.hang;
    raw.position.copy(c).negate();
    const k = spec.span / Math.max(size.x, size.y, size.z);
    const inner = new THREE.Group();
    inner.scale.setScalar(k);
    inner.add(raw);
    item = new THREE.Group();
    item.add(inner);
  }
  item.position.set(...spec.pos);
  item.rotation.set(...spec.rot);
  item.visible = false;
  return item;
}

export function makeThunderBombMesh(elementKey = 'kim') {
  const m = makeNormalizedMesh('xt_lc', 0.28, 0.5, true);
  if (!m) return null;
  const pal = elements.palettes[elementKey] || elements.palettes.kim;
  m.material.emissive.set(pal.primary).multiplyScalar(0.55);
  return m;
}

// Lá bùa đang bay ra (SubSkill: Bùa)
export function makeTalismanMesh(elementKey = 'kim') {
  const m = makeNormalizedMesh('ps_bu', 0.8, 0.5, true);
  if (!m) return null;
  const pal = elements.palettes[elementKey] || elements.palettes.kim;
  m.material.emissive.set(pal.primary).multiplyScalar(0.85);
  return m;
}

function makeNormalizedMesh(id, targetSpan, pivotRatioY = 0.2, centerAll = false) {
  const src = monPhu(id);
  if (!src) return null;
  const geo = src.geometry.clone();
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const dx = max.x - min.x;
  const dy = max.y - min.y;
  const dz = max.z - min.z;
  const span = Math.max(0.01, centerAll ? Math.max(dx, dy, dz) : dy);
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;
  const py = centerAll ? (min.y + max.y) * 0.5 : min.y + dy * pivotRatioY;
  const s = targetSpan / span;
  geo.translate(-cx, -py, -cz);
  geo.scale(s, s, s);
  geo.computeBoundingBox();
  const mat = new THREE.MeshStandardMaterial({
    map: src.map || null,
    normalMap: src.normalMap || null,
    emissiveMap: src.map || null,
    color: new THREE.Color(1.42, 1.35, 1.26),
    emissive: new THREE.Color(0.36, 0.32, 0.26),
    roughness: 0.54,
    metalness: 0.24,
    transparent: true,
    opacity: 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeBronzeBuckler() {
  const g = new THREE.Group();
  const glbShield = makeNormalizedMesh('ds_kh', 0.58, 0.5, true);
  if (glbShield) {
    // ds_kh.glb có mặt trống đồng chạm nổi 12 tia mặt trời & chim Lạc hướng về +Z
    g.add(glbShield);

    // Vòng linh quang viền khiên chỉ sáng lên khi kích hoạt kỹ năng Khiên Đồng (ds_kh_skill)
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.012, 8, 28), rimMat);
    rimRing.position.z = 0.015;
    g.add(rimRing);

    g.userData.mats = [glbShield.material];
    g.userData.pbrMat = glbShield.material;
    g.userData.rimMat = rimMat;
    g.userData.isRealGlb = true;
    return g;
  }

  // Fallback nếu ds_kh.glb đang tải
  const bronze = new THREE.MeshStandardMaterial({
    color: 0xd8a243,
    emissive: 0x3b2608,
    metalness: 0.58,
    roughness: 0.34,
    transparent: true,
    opacity: 1,
  });
  const rim = new THREE.MeshStandardMaterial({
    color: 0xffe298,
    emissive: 0xd9a441,
    emissiveIntensity: 0.65,
    metalness: 0.45,
    roughness: 0.3,
    transparent: true,
    opacity: 1,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.032, 20), bronze);
  disc.rotation.x = Math.PI * 0.5;
  disc.castShadow = true;
  g.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.014, 8, 22), rim);
  g.add(ring);
  g.userData.mats = [bronze, rim];
  return g;
}

export class SubWeaponVisual {
  constructor(player, getEquippedSub = null) {
    this.player = player;
    this.getEquippedSub = getEquippedSub;
    this.dagger = null;
    this.belt = {};
    this.cloak = null;
    this.talisman = null;
    this.buckler = null;
    this.handHorn = null;
    this.handBomb = null;
    this.castGourd = null;
    this.daggerT = 0;
    this.talismanT = 0;
    this.bucklerT = 0;
    this.hornT = 0;
    this.bombT = 0;
    this.gourdT = 0;
    this.idleT = 0;
    this.boundGender = '';
    this.loadedMask = '';
  }

  findBone(name) {
    const bones = this.player.model.bones || [];
    return bones.find((b) => b.name === `mixamorig${name}` || b.name === `mixamorig:${name}`);
  }

  currentMask() {
    return ['ds_kh', 'xt_at', ...Object.keys(BELT)].map((k) => (monPhu(k) ? '1' : '0')).join('');
  }

  ensureAttached() {
    const mask = this.currentMask();
    if (
      this.boundGender === this.player.gender &&
      this.loadedMask === mask &&
      this.buckler
    ) {
      return;
    }
    this.detachAll();
    this.boundGender = this.player.gender;
    this.loadedMask = mask;

    const lHand = this.findBone('LeftHand');
    const lFore = this.findBone('LeftForeArm');
    const lMid = this.findBone('LeftHandMiddle1');
    const hips = this.findBone('Hips');
    const spine2 = this.findBone('Spine2');

    if (lHand) {
      this.dagger = makeNormalizedMesh('ds_dg', 0.46, 0.22);
      if (this.dagger) {
        this.dagger.rotation.set(Math.PI * 0.5, 0, 0);
        if (lMid) {
          this.player.obj.updateMatrixWorld(true);
          const pW = lHand.getWorldPosition(new THREE.Vector3());
          const pM = lMid.getWorldPosition(new THREE.Vector3());
          const palmLocal = lHand.worldToLocal(pW.lerp(pM, 0.55));
          this.dagger.position.copy(palmLocal);
        }
        this.dagger.visible = false;
        lHand.add(this.dagger);
      }

      this.handHorn = makeNormalizedMesh('ds_tv', 0.46, 0.5, true);
      if (this.handHorn) {
        this.handHorn.rotation.set(0.25, Math.PI * 0.45, -0.35);
        this.handHorn.visible = false;
        lHand.add(this.handHorn);
      }

      this.handBomb = makeNormalizedMesh('xt_lc', 0.24, 0.5, true);
      if (this.handBomb) {
        this.handBomb.visible = false;
        lHand.add(this.handBomb);
      }
    }

    if (hips) {
      for (const id of Object.keys(BELT)) {
        const item = makeBeltItem(id);
        if (!item) continue;
        this.belt[id] = item;
        hips.add(item);
      }
    }

    if (lFore) {
      this.buckler = makeBronzeBuckler();
      // Gắn mặt lưng ngoài cẳng tay trái (-X của LeftForeArm): mặt trống đồng hướng hoàn toàn ra ngoài (0% xuyên ngực, 2 lòng bàn tay vẫn tự do cầm thương/rìu)
      this.buckler.position.set(-0.072, 0.145, 0.022);
      this.buckler.rotation.set(0.08, -Math.PI * 0.52, 0.15);
      this.buckler.visible = false;
      lFore.add(this.buckler);
    }

    if (spine2) {
      this.cloak = makeNormalizedMesh('xt_at', this.player.gender === 'nu' ? 0.74 : 0.78, 0.84);
      if (this.cloak) {
        // Xoay lưng áo tơi ra sau lưng (-Z của Spine2) và ôm gọn theo bề ngang vai (không phồng bè ra phía trước vai trái)
        this.cloak.position.set(0, 0.145, -0.092);
        this.cloak.rotation.set(0.11, Math.PI, 0);
        this.cloak.scale.set(0.56, 0.92, 0.72);
        this.cloak.visible = false;
        spine2.add(this.cloak);
      }
    }

    this.talisman = makeNormalizedMesh('ps_bu', 0.34, 0.5, true);
    if (this.talisman) {
      this.talisman.visible = false;
      this.player.obj.add(this.talisman);
    }

    this.castGourd = makeNormalizedMesh('ps_qb', 0.44, 0.5, true);
    if (this.castGourd) {
      this.castGourd.visible = false;
      this.player.obj.add(this.castGourd);
    }
  }

  activeSubId() {
    if (typeof this.getEquippedSub === 'function') {
      const s = this.getEquippedSub();
      if (s) return s;
    }
    return this.player?.equippedSubId || null;
  }

  triggerCast(subId) {
    this.ensureAttached();
    const p = this.player;
    const pal = elements.palettes[p.element] || elements.palettes.kim;

    if (subId === 'ds_dg') {
      this.daggerT = 0.64;
      if (this.dagger) {
        this.dagger.visible = true;
        this.dagger.material.emissive.set(pal.primary).multiplyScalar(0.75);
      }
      p.model.playSub('mx_spear_sweep2', { from: 0.46, to: 1.12, dur: 0.46, upperOnly: false, step: 0.16 });
    } else if (subId === 'ds_kh') {
      this.bucklerT = 0.95;
      if (this.buckler) {
        this.buckler.visible = true;
        if (this.buckler.userData.rimMat) {
          this.buckler.userData.rimMat.color.set(pal.primary);
        }
      }
      p.model.playSub('mx_shield_block', { from: 0.0, to: 0.55, dur: 0.52, upperOnly: true, step: 0.1 });
    } else if (subId === 'ds_tv') {
      this.hornT = 0.72;
      if (this.handHorn) {
        this.handHorn.visible = true;
        this.handHorn.material.emissive.set(pal.primary).multiplyScalar(0.75);
      }
      p.model.playSub('mx_battlecry', { from: 0.12, to: 1.15, dur: 0.58, upperOnly: true, step: 0.1 });
    } else if (subId === 'ps_qb') {
      this.gourdT = 0.78;
      if (this.castGourd) {
        this.castGourd.visible = true;
        this.castGourd.material.emissive.set(pal.primary).multiplyScalar(0.85);
      }
      p.model.playSub('mx_battlecry', { from: 0.12, to: 1.15, dur: 0.58, upperOnly: true, step: 0.1 });
    } else if (subId === 'xt_lc') {
      this.bombT = 0.34;
      if (this.handBomb) {
        this.handBomb.visible = true;
        this.handBomb.material.emissive.set(pal.primary).multiplyScalar(0.75);
      }
      p.model.playSub('mx_throw', { from: 0.18, to: 0.82, dur: 0.44, upperOnly: true, step: 0.14 });
    } else if (subId === 'xt_pt') {
      p.model.playSub('mx_throw', { from: 0.18, to: 0.82, dur: 0.44, upperOnly: true, step: 0.14 });
    } else if (subId === 'ps_bu') {
      this.talismanT = 0.68;
      if (this.talisman) {
        this.talisman.visible = true;
        this.talisman.material.emissive.set(pal.primary).multiplyScalar(0.85);
      }
      p.model.playSub('mx_mage_1h1', { from: 0.32, to: 0.96, dur: 0.42, upperOnly: true, step: 0.1 });
    } else {
      // xt_at (Áo tơi lá), ps_mt (Hình nhân thế mạng)
      p.model.playSub('mx_mage_1h1', { from: 0.3, to: 0.94, dur: 0.42, upperOnly: true, step: 0.1 });
    }
  }

  update(dt) {
    this.ensureAttached();
    this.idleT += dt;
    const p = this.player;
    const subId = p.dead ? null : this.activeSubId();
    const pal = elements.palettes[p.element] || elements.palettes.kim;

    // 1. Dao găm đồng (ds_dg.glb): khi chém cầm trên tay trái, bình thường giắt gọn bên đai hông trái
    if (this.dagger) {
      if (this.daggerT > 0) {
        this.daggerT = Math.max(0, this.daggerT - dt);
        this.dagger.visible = this.daggerT > 0 && !p.dead;
        this.dagger.material.opacity = Math.min(1, this.daggerT * 4.5);
      } else {
        this.dagger.visible = false;
      }
    }
    // 2. Khiên Tròn Trống Đồng Đông Sơn (ds_kh.glb): hiển thị 3D thật trên cẳng tay trái khi trang bị hoặc khi bật Khiên Đồng
    if (this.buckler) {
      const guardOn = !!p.guard && !p.dead;
      const passiveShield = subId === 'ds_kh' && !p.dead;
      if (guardOn) this.bucklerT = Math.max(this.bucklerT, 0.32);
      else if (this.bucklerT > 0) this.bucklerT = Math.max(0, this.bucklerT - dt);

      const activeGlow = guardOn || this.bucklerT > 0;
      if (passiveShield || activeGlow) {
        this.buckler.visible = true;
        const op = passiveShield ? 1 : Math.min(1, this.bucklerT * 4);
        for (const m of this.buckler.userData.mats) m.opacity = op;
        const scale = activeGlow ? 1.08 : 0.88;
        this.buckler.scale.setScalar(scale);
        if (this.buckler.userData.pbrMat) {
          if (activeGlow) {
            this.buckler.userData.pbrMat.emissive.set(pal.primary).multiplyScalar(0.52);
            this.buckler.userData.pbrMat.emissive.r += 0.24;
            this.buckler.userData.pbrMat.emissive.g += 0.21;
            this.buckler.userData.pbrMat.emissive.b += 0.17;
          } else {
            this.buckler.userData.pbrMat.emissive.setRGB(0.36, 0.32, 0.26);
          }
        }
        if (this.buckler.userData.rimMat) {
          this.buckler.userData.rimMat.color.set(pal.primary);
          this.buckler.userData.rimMat.opacity = activeGlow ? 0.55 + 0.2 * Math.sin(this.idleT * 10) : 0;
        }
      } else {
        this.buckler.visible = false;
      }
    }

    // 3. Áo tơi lá (xt_at.glb): chỉ hiện khi đang dùng (tàng hình), mờ theo người
    if (this.cloak) {
      this.cloak.visible = p.hidden > 0 && !p.dead;
      this.cloak.material.opacity = Math.min(0.5, p.fade ?? 0.35);
    }

    // 4. Bùa chú chu sa (ps_bu.glb): lơ lửng hộ thân bên vai trái khi trang bị, xoay lốc quanh thân khi tốc biến
    if (this.talisman) {
      if (this.talismanT > 0) {
        this.talismanT = Math.max(0, this.talismanT - dt);
        const k = 1 - this.talismanT / 0.68;
        const ang = k * Math.PI * 3.2;
        this.talisman.position.set(Math.sin(ang) * 0.32, 1.16 + k * 0.24, 0.42 + Math.cos(ang) * 0.14);
        this.talisman.rotation.set(-0.2, ang, Math.sin(k * 9) * 0.15);
        this.talisman.scale.setScalar(1.18);
        this.talisman.material.opacity = Math.min(1, this.talismanT * 3.8);
        this.talisman.visible = this.talismanT > 0 && !p.dead;
      } else {
        this.talisman.visible = false;
      }
    }

    // 6. Tù Và Sừng Trâu Bọc Đồng (ds_tv.glb): đeo hông & giương lên phát quang khi hú chiến giốc
    if (this.handHorn) {
      if (this.hornT > 0) {
        this.hornT = Math.max(0, this.hornT - dt);
        this.handHorn.visible = this.hornT > 0 && !p.dead;
        this.handHorn.material.opacity = Math.min(1, this.hornT * 4.2);
      } else {
        this.handHorn.visible = false;
      }
    }
    // 7. Lôi Châu Đất Nung Bọc Lưới Mây (xt_lc.glb): giắt đai lưng & cầm ném ra cầu 3D
    if (this.handBomb) {
      if (this.bombT > 0) {
        this.bombT = Math.max(0, this.bombT - dt);
        this.handBomb.visible = this.bombT > 0 && !p.dead;
      } else {
        this.handBomb.visible = false;
      }
    }
    // 8. Quả Bầu Hồ Lô Thu Yêu (ps_qb.glb): buộc bên eo Pháp Sư, bay xoay thu yêu trước ngực khi kích hoạt
    if (this.castGourd) {
      if (this.gourdT > 0) {
        this.gourdT = Math.max(0, this.gourdT - dt);
        const k = 1 - this.gourdT / 0.78;
        this.castGourd.visible = this.gourdT > 0 && !p.dead;
        this.castGourd.position.set(0, 1.32 + Math.sin(k * Math.PI) * 0.22, 0.54);
        this.castGourd.rotation.set(-0.62, k * Math.PI * 5.0, 0.18);
        this.castGourd.scale.setScalar(1.0 + Math.sin(k * Math.PI) * 0.24);
        this.castGourd.material.opacity = Math.min(1, this.gourdT * 4.0);
      } else {
        this.castGourd.visible = false;
      }
    }

    // 9. Món buộc thắt lưng: hiện món đang đeo, trừ lúc nó đang ở trên tay hoặc bay ra để tung chiêu
    const out = {
      ds_dg: this.dagger?.visible,
      ds_tv: this.handHorn?.visible,
      xt_lc: this.handBomb?.visible,
      ps_qb: this.castGourd?.visible,
      ps_bu: this.talisman?.visible,
    };
    for (const [id, item] of Object.entries(this.belt)) {
      item.visible = subId === id && !out[id];
      if (!item.visible) continue;
      const { rot, sway } = BELT[id];
      const pace = p.velocity ? Math.min(1, Math.hypot(p.velocity.x, p.velocity.z) / 4) : 0;
      const k = sway * (0.35 + pace);
      item.rotation.x = rot[0] + Math.cos(this.idleT * (2.2 + pace * 7)) * k;
      item.rotation.z = rot[2] + Math.sin(this.idleT * (2.6 + pace * 7)) * k;
      item.traverse((o) => {
        if (o.isMesh) {
          o.material.transparent = p.hidden > 0;
          o.material.opacity = p.hidden > 0 ? (p.fade ?? 0.35) : 1;
        }
      });
    }
  }

  detachAll() {
    for (const item of Object.values(this.belt)) {
      item.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        o.material.dispose();
      });
      item.removeFromParent();
    }
    this.belt = {};
    for (const m of [
      this.dagger,
      this.cloak,
      this.talisman,
      this.handHorn,
      this.handBomb,
      this.castGourd,
    ]) {
      if (!m) continue;
      m.geometry.dispose();
      m.material.dispose();
      m.removeFromParent();
    }
    if (this.buckler) {
      this.buckler.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      this.buckler.removeFromParent();
    }
    this.dagger =
      this.cloak =
      this.talisman =
      this.buckler =
      this.handHorn =
      this.handBomb =
      this.castGourd =
        null;
  }
}

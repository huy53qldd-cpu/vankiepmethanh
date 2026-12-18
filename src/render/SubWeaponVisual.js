import * as THREE from 'three';
import elements from '../data/elements.json';
import { monPhu } from './mon_phu.js';

// Hiển thị 3D thật & diễn hoạt trọn bộ Pháp bảo phụ (nút F):
// 1. ds_kh (Khiên Tròn Trống Đồng Đông Sơn — ds_kh.glb): đeo trực tiếp ngoài cẳng tay trái Đấu Sĩ khi trang bị & bừng hào quang đỡ đòn (mx_shield_block).
// 2. ds_dg (Dao găm đồng — ds_dg.glb): đeo bên hông trái khi trang bị, rút ra chém song đao phát quang khi tung chiêu (mx_spear_sweep2).
// 3. xt_at (Áo tơi lá — xt_at.glb): khoác sau lưng Xạ Tiễn khi trang bị, hóa tàng hình linh quang khi kích hoạt ẩn thân.
// 4. ps_bu (Bùa chú chu sa — ps_bu.glb): lơ lửng hộ thân bên vai Pháp Sư khi trang bị, xoay lốc phù văn khi tốc biến (mx_mage_1h1).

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
    this.hipDagger = null;
    this.cloak = null;
    this.talisman = null;
    this.buckler = null;
    this.daggerT = 0;
    this.talismanT = 0;
    this.bucklerT = 0;
    this.idleT = 0;
    this.boundGender = '';
    this.loadedMask = '';
  }

  findBone(name) {
    const bones = this.player.model.bones || [];
    return bones.find((b) => b.name === `mixamorig${name}` || b.name === `mixamorig:${name}`);
  }

  currentMask() {
    return ['ds_dg', 'ds_kh', 'xt_at', 'ps_bu'].map((k) => (monPhu(k) ? '1' : '0')).join('');
  }

  ensureAttached() {
    const mask = this.currentMask();
    if (this.boundGender === this.player.gender && this.loadedMask === mask && (this.dagger || this.cloak || this.talisman || this.buckler)) {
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
    }

    if (hips) {
      this.hipDagger = makeNormalizedMesh('ds_dg', 0.38, 0.5, true);
      if (this.hipDagger) {
        // Đeo gọn bên đai lưng hông trái khi trang bị Dao găm đồng
        this.hipDagger.position.set(0.165, 0.02, -0.045);
        this.hipDagger.rotation.set(0.95, 0.18, -0.22);
        this.hipDagger.visible = false;
        hips.add(this.hipDagger);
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
    } else if (subId === 'ds_tv' || subId === 'ps_qb') {
      p.model.playSub('mx_battlecry', { from: 0.12, to: 1.15, dur: 0.58, upperOnly: true, step: 0.1 });
    } else if (subId === 'xt_pt' || subId === 'xt_lc') {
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
    if (this.hipDagger) {
      this.hipDagger.visible = subId === 'ds_dg' && !(this.dagger && this.dagger.visible);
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

    // 3. Áo tơi lá (xt_at.glb): khoác sau lưng khi trang bị hoặc hóa bán trong suốt khi tàng hình
    if (this.cloak) {
      const stealthOn = p.hidden > 0 && !p.dead;
      const passiveCloak = subId === 'xt_at' && !p.dead;
      this.cloak.visible = stealthOn || passiveCloak;
      if (stealthOn) {
        this.cloak.material.opacity = Math.max(0.44, (p.fade ?? 0.35) * 1.35);
      } else if (passiveCloak) {
        this.cloak.material.opacity = 0.96;
      }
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
      } else if (subId === 'ps_bu' && !p.dead) {
        this.talisman.visible = true;
        this.talisman.scale.setScalar(0.86);
        this.talisman.material.opacity = 0.94;
        this.talisman.material.emissive.set(pal.secondary).multiplyScalar(0.35);
        this.talisman.material.emissive.r += 0.26;
        this.talisman.material.emissive.g += 0.22;
        this.talisman.material.emissive.b += 0.18;
        const bob = Math.sin(this.idleT * 2.6) * 0.045;
        this.talisman.position.set(0.34, 1.38 + bob, -0.08 + Math.cos(this.idleT * 1.9) * 0.03);
        this.talisman.rotation.set(0.12 * Math.sin(this.idleT * 2.1), this.idleT * 0.85, 0.14);
      } else {
        this.talisman.visible = false;
      }
    }
  }

  detachAll() {
    for (const m of [this.dagger, this.hipDagger, this.cloak, this.talisman]) {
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
    this.dagger = this.hipDagger = this.cloak = this.talisman = this.buckler = null;
  }
}

import * as THREE from 'three';
import elements from '../data/elements.json';
import { monPhu } from './mon_phu.js';

// Hiển thị & diễn hoạt trọn bộ 9 Pháp bảo phụ (nút F) bằng Mocap studio Mixamo thật (không còn mượn nhầm dáng quỳ bắn cung!):
// 1. ds_dg (Dao găm đồng): cầm tay trái, xoay chớp song đao (mx_spear_sweep2).
// 2. ds_kh (Khiên đồng): dựng Khiên Trống Đồng Đông Sơn 3D trên cẳng tay trái, gồng đỡ (mx_shield_block).
// 3. ds_tv (Tù và) & ps_qb (Quạt ba tiêu): ưỡn ngực gầm vang xung trận (mx_battlecry).
// 4. xt_pt (Phi tiêu) & xt_lc (Lôi châu): vung tay ném ám khí dứt khoát (mx_throw).
// 5. xt_at (Áo tơi lá), ps_bu (Bùa giấy dó), ps_mt (Mộc trượng): kết ấn pháp quyết tốc độ cao (mx_mage_1h1).

function makeNormalizedMesh(id, targetHeight, pivotRatioY = 0.2) {
  const src = monPhu(id);
  if (!src) return null;
  const geo = src.geometry.clone();
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const h = Math.max(0.01, max.y - min.y);
  const cx = (min.x + max.x) * 0.5;
  const cz = (min.z + max.z) * 0.5;
  const py = min.y + h * pivotRatioY;
  const s = targetHeight / h;
  geo.translate(-cx, -py, -cz);
  geo.scale(s, s, s);
  geo.computeBoundingBox();
  const mat = new THREE.MeshStandardMaterial({
    map: src.map || null,
    normalMap: src.normalMap || null,
    emissiveMap: src.map || null,
    color: new THREE.Color(1.4, 1.32, 1.22),
    emissive: new THREE.Color(0.42, 0.36, 0.28),
    roughness: 0.58,
    metalness: 0.2,
    transparent: true,
    opacity: 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeBronzeBuckler() {
  const g = new THREE.Group();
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
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.032, 20), bronze);
  disc.castShadow = true;
  g.add(disc);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), rim);
  boss.position.y = 0.015;
  g.add(boss);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.016, 8, 22), rim);
  ring.rotation.x = Math.PI * 0.5;
  g.add(ring);
  g.userData.mats = [bronze, rim];
  return g;
}

export class SubWeaponVisual {
  constructor(player) {
    this.player = player;
    this.dagger = null;
    this.cloak = null;
    this.talisman = null;
    this.buckler = null;
    this.daggerT = 0;
    this.talismanT = 0;
    this.bucklerT = 0;
    this.boundGender = '';
  }

  findBone(name) {
    const bones = this.player.model.bones || [];
    return bones.find((b) => b.name === `mixamorig${name}` || b.name === `mixamorig:${name}`);
  }

  ensureAttached() {
    if (this.boundGender === this.player.gender && (this.dagger || this.cloak || this.talisman || this.buckler)) return;
    this.detachAll();
    this.boundGender = this.player.gender;

    const lHand = this.findBone('LeftHand');
    const lFore = this.findBone('LeftForeArm');
    const lMid = this.findBone('LeftHandMiddle1');
    const spine2 = this.findBone('Spine2');

    if (lHand) {
      this.dagger = makeNormalizedMesh('ds_dg', 0.48, 0.22);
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

    if (lFore) {
      this.buckler = makeBronzeBuckler();
      this.buckler.position.set(0.06, 0.14, 0.04);
      this.buckler.rotation.set(0, 0, -Math.PI * 0.5);
      this.buckler.visible = false;
      lFore.add(this.buckler);
    }

    if (spine2) {
      this.cloak = makeNormalizedMesh('xt_at', this.player.gender === 'nu' ? 0.92 : 0.98, 0.82);
      if (this.cloak) {
        this.cloak.position.set(0, 0.14, -0.09);
        this.cloak.visible = false;
        spine2.add(this.cloak);
      }
    }

    this.talisman = makeNormalizedMesh('ps_bu', 0.42, 0.5);
    if (this.talisman) {
      this.talisman.visible = false;
      this.player.obj.add(this.talisman);
    }
  }

  triggerCast(subId) {
    this.ensureAttached();
    const p = this.player;
    const pal = elements.palettes[p.element] || elements.palettes.kim;

    if (subId === 'ds_dg') {
      this.daggerT = 0.62;
      if (this.dagger) {
        this.dagger.visible = true;
        this.dagger.material.emissive.set(pal.secondary).multiplyScalar(0.85);
      }
      p.model.playSub('mx_spear_sweep2', { from: 0.46, to: 1.12, dur: 0.46, upperOnly: false, step: 0.16 });
    } else if (subId === 'ds_kh') {
      this.bucklerT = 0.85;
      if (this.buckler) {
        this.buckler.visible = true;
        this.buckler.userData.mats[1].emissive.set(pal.secondary);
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
        this.talisman.material.emissive.set(pal.secondary).multiplyScalar(0.95);
      }
      p.model.playSub('mx_mage_1h1', { from: 0.32, to: 0.96, dur: 0.42, upperOnly: true, step: 0.1 });
    } else {
      // xt_at (Áo tơi lá), ps_mt (Mộc trượng)
      p.model.playSub('mx_mage_1h1', { from: 0.3, to: 0.94, dur: 0.42, upperOnly: true, step: 0.1 });
    }
  }

  update(dt) {
    this.ensureAttached();
    const p = this.player;

    if (this.dagger) {
      if (this.daggerT > 0) {
        this.daggerT = Math.max(0, this.daggerT - dt);
        this.dagger.visible = this.daggerT > 0;
        this.dagger.material.opacity = Math.min(1, this.daggerT * 4.5);
      } else {
        this.dagger.visible = false;
      }
    }

    if (this.buckler) {
      const guardOn = !!p.guard && !p.dead;
      if (guardOn) this.bucklerT = Math.max(this.bucklerT, 0.25);
      if (this.bucklerT > 0) {
        if (!guardOn) this.bucklerT = Math.max(0, this.bucklerT - dt);
        const op = Math.min(1, this.bucklerT * 4);
        for (const m of this.buckler.userData.mats) m.opacity = op;
        this.buckler.visible = this.bucklerT > 0;
      } else {
        this.buckler.visible = false;
      }
    }

    if (this.cloak) {
      const showCloak = p.hidden > 0 && !p.dead;
      this.cloak.visible = showCloak;
      if (showCloak) {
        this.cloak.material.opacity = Math.max(0.42, p.fade * 1.35);
      }
    }

    if (this.talisman) {
      if (this.talismanT > 0) {
        this.talismanT = Math.max(0, this.talismanT - dt);
        const k = 1 - this.talismanT / 0.68;
        const ang = k * Math.PI * 3.2;
        this.talisman.position.set(Math.sin(ang) * 0.28, 1.18 + k * 0.22, 0.44 + Math.cos(ang) * 0.12);
        this.talisman.rotation.set(-0.2, ang, Math.sin(k * 9) * 0.15);
        this.talisman.material.opacity = Math.min(1, this.talismanT * 3.5);
        this.talisman.visible = this.talismanT > 0;
      } else {
        this.talisman.visible = false;
      }
    }
  }

  detachAll() {
    for (const m of [this.dagger, this.cloak, this.talisman]) {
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
    this.dagger = this.cloak = this.talisman = this.buckler = null;
  }
}

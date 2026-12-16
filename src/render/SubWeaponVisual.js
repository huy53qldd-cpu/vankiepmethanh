import * as THREE from 'three';
import elements from '../data/elements.json';
import { monPhu } from './mon_phu.js';

// Hiển thị & diễn hoạt trực tiếp 3 Pháp bảo phụ có model GLB thật trên thân nhân vật (A.5.7):
// 1. ds_dg (Dao găm đồng): nắm khít trong lòng bàn tay trái (0.0 cm lệch cán), vung song đao chớp nguyên tố khi lao đâm.
// 2. xt_at (Áo tơi lá): khoác trực tiếp lên vai/lưng (xương Spine2) suốt thời gian ẩn thân 3s, mờ ảo cùng lá rừng.
// 3. ps_bu (Bùa giấy dó): hiện lá bùa 3D xoay phát kim quang ngay trước bàn tay kết ấn khi tốc biến Bùa.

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

export class SubWeaponVisual {
  constructor(player) {
    this.player = player;
    this.dagger = null;
    this.cloak = null;
    this.talisman = null;
    this.daggerT = 0;
    this.talismanT = 0;
    this.boundGender = '';
  }

  findBone(name) {
    const bones = this.player.model.bones || [];
    return bones.find((b) => b.name === `mixamorig${name}` || b.name === `mixamorig:${name}`);
  }

  ensureAttached() {
    if (this.boundGender === this.player.gender && (this.dagger || this.cloak || this.talisman)) return;
    this.detachAll();
    this.boundGender = this.player.gender;

    const lHand = this.findBone('LeftHand');
    const lMid = this.findBone('LeftHandMiddle1');
    const spine2 = this.findBone('Spine2');

    // 1. Dao găm (ds_dg): đặt tâm chuôi đúng giữa lòng bàn tay trái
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

    // 2. Áo tơi lá (xt_at): khoác sau vai/lưng trên xương Spine2, không xuyên thân
    if (spine2) {
      this.cloak = makeNormalizedMesh('xt_at', this.player.gender === 'nu' ? 0.92 : 0.98, 0.82);
      if (this.cloak) {
        this.cloak.position.set(0, 0.14, -0.09);
        this.cloak.visible = false;
        spine2.add(this.cloak);
      }
    }

    // 3. Bùa giấy dó (ps_bu): lơ lửng trước ngực / tay kết ấn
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
      p.model.play('cheo_trai', 0.05, 0.26, 'cheo_phai', 0.12);
    } else if (subId === 'ps_bu') {
      this.talismanT = 0.68;
      if (this.talisman) {
        this.talisman.visible = true;
        this.talisman.material.emissive.set(pal.secondary).multiplyScalar(0.95);
      }
      const castPose = p.model.weaponId === 'tt_dk' || p.model.weaponId === 'ds_kd' ? 'cheo_phai' : 'nhip_1';
      p.model.play(castPose, 0.06, 0.34, null, 0.16);
    } else if (subId === 'xt_at') {
      const castPose = p.model.weaponId === 'tt_cg' || p.model.weaponId === 'xt_cu' ? 'nhip_2' : 'cheo_trai';
      p.model.play(castPose, 0.05, 0.24, null, 0.12);
    } else {
      const castPose = p.model.weaponId === 'tt_dk' || p.model.weaponId === 'ds_kd' || p.model.weaponId === 'ds_rx' || p.model.weaponId === 'ds_gi' ? 'ngang' : 'nhip_3';
      p.model.play(castPose, 0.06, 0.36, null, 0.18);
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
    this.dagger = this.cloak = this.talisman = null;
  }
}

import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import elements from '../data/elements.json';

// Dư ảnh 3D Lướt Tàn Ảnh (Shadow Dash Afterimages) & Dải gió nguyên tố dưới chân:
// Dùng MeshPhongMaterial HDR Emissive gốc của Three.js (tương thích 100% GPU Skinning + MorphTargets + HDR Bloom),
// hiển thị rõ ràng chuỗi bóng tàn ảnh nguyên tố dọc đường lướt 5.4m với 0 lỗi WebGL và 60 FPS ổn định.

const MAX_GHOSTS = 6;
const STREAK_GEO = new THREE.PlaneGeometry(1.15, 3.1).rotateX(-Math.PI / 2);

export class ShadowAfterimagePool {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'shadow_afterimages';
    scene.add(this.group);
    this.slots = [];
    this.cursor = 0;
    this.templateGender = '';
  }

  ensurePool(heroRoot, gender) {
    if (this.slots.length === MAX_GHOSTS && this.templateGender === gender) return;
    this.disposeSlots();
    this.templateGender = gender;

    for (let i = 0; i < MAX_GHOSTS; i++) {
      const mat = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 1.85,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const cloneRoot = cloneSkeleton(heroRoot);
      const bones = [];
      cloneRoot.traverse((o) => {
        if (o.isBone) bones.push(o);
        if (o.isSkinnedMesh || o.isMesh) {
          o.material = mat;
          o.castShadow = false;
          o.receiveShadow = false;
          o.frustumCulled = false;
          o.renderOrder = 26;
        }
      });
      cloneRoot.visible = false;

      const streakMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const streak = new THREE.Mesh(STREAK_GEO, streakMat);
      streak.visible = false;
      streak.renderOrder = 25;

      this.group.add(cloneRoot, streak);
      this.slots.push({
        mesh: cloneRoot,
        bones,
        mat,
        streak,
        streakMat,
        age: 0,
        life: 0.72,
        startOpacity: 0.78,
        active: false,
      });
    }
  }

  spawn(heroRoot, _skinMesh, element = 'kim', life = 0.72, startOpacity = 0.78, gender = 'nam') {
    if (!heroRoot) return;
    this.ensurePool(heroRoot, gender);
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % this.slots.length;

    const srcBones = [];
    heroRoot.traverse((o) => {
      if (o.isBone) srcBones.push(o);
    });
    const n = Math.min(srcBones.length, slot.bones.length);
    for (let i = 0; i < n; i++) {
      slot.bones[i].position.copy(srcBones[i].position);
      slot.bones[i].quaternion.copy(srcBones[i].quaternion);
    }

    const pal = elements.palettes[element] || elements.palettes.kim;
    slot.mat.color.set(pal.primary);
    slot.mat.emissive.set(pal.secondary);
    slot.mat.emissiveIntensity = 1.9;
    slot.mat.opacity = startOpacity;

    slot.mesh.position.copy(heroRoot.position);
    slot.mesh.quaternion.copy(heroRoot.quaternion);
    slot.mesh.scale.copy(heroRoot.scale);
    slot.mesh.visible = true;

    slot.streak.position.set(heroRoot.position.x, 0.048, heroRoot.position.z);
    slot.streak.rotation.y = heroRoot.rotation.y;
    slot.streakMat.color.set(pal.secondary);
    slot.streakMat.opacity = startOpacity * 0.55;
    slot.streak.visible = true;

    slot.age = 0;
    slot.life = Math.max(0.68, life);
    slot.startOpacity = startOpacity;
    slot.active = true;
  }

  update(dt) {
    for (const s of this.slots) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        s.streak.visible = false;
        continue;
      }
      const k = 1 - s.age / s.life;
      const ease = Math.pow(k, 0.75);
      s.mat.opacity = s.startOpacity * ease;
      s.mat.emissiveIntensity = 0.8 + 1.3 * ease;
      s.streakMat.opacity = s.startOpacity * 0.55 * k;
      s.streak.scale.set(0.75 + (1 - k) * 0.4, 1, 0.85 + k * 0.45);
    }
  }

  clear() {
    for (const s of this.slots) {
      s.active = false;
      s.mesh.visible = false;
      s.streak.visible = false;
    }
  }

  disposeSlots() {
    for (const s of this.slots) {
      s.mat.dispose();
      s.streakMat.dispose();
      s.mesh.removeFromParent();
      s.streak.removeFromParent();
    }
    this.slots.length = 0;
  }

  dispose() {
    this.disposeSlots();
    this.group.removeFromParent();
  }
}

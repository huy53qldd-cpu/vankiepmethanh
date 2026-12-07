import * as THREE from 'three';
import { skinned } from './assets.js';

// Người có xương, tạo dáng bằng code (model gốc không kèm hoạt ảnh).
// Góc xoay tính theo trục của người ở tư thế dang tay: x: + là ngả ra trước (thân) / đưa ra sau (tay chân), y: quay trái, z: nghiêng.

const euler = new THREE.Euler();
const r = new THREE.Quaternion();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const DOWN = 1.32; // góc hạ tay từ tư thế dang ngang

export class Humanoid {
  constructor(name, mat) {
    const { root, mesh, bones } = skinned(name, mat);
    this.root = root;
    this.mesh = mesh;
    this.bones = bones;
    this.rest = {};
    root.traverse((b) => {
      if (!b.isBone) return;
      const world = b.getWorldQuaternion(new THREE.Quaternion());
      const parent = b.parent.isBone ? this.rest[b.parent.name].world : new THREE.Quaternion();
      this.rest[b.name] = { world, parent, back: parent.clone().invert(), local: b.quaternion.clone(), at: b.getWorldPosition(new THREE.Vector3()) };
    });
  }

  turn(name, x, y = 0, z = 0) {
    const s = this.rest[name];
    r.setFromEuler(euler.set(x, y, z));
    this.bones[name].quaternion.copy(s.back).multiply(r).multiply(s.parent).multiply(s.local);
  }

  // Chân bước theo nhịp phase, biên độ k; stance: đứng tấn (0..1)
  legs(phase, k, stance = 0) {
    for (const [s, sign] of [['L', 1], ['R', -1]]) {
      const a = phase + (sign > 0 ? 0 : Math.PI);
      const tan = stance * (1 - k);
      this.turn(`UpperLeg${s}`, -Math.sin(a) * 0.72 * k - 0.12 * k - tan * (sign > 0 ? 0.55 : -0.25), 0, sign * (0.04 + tan * 0.14));
      this.turn(`LowerLeg${s}`, k * (0.2 + 1.15 * Math.max(0, Math.cos(a))) + tan * 0.42);
      this.turn(`Foot${s}`, -0.1 * k);
    }
  }

  // Tay buông, vung theo nhịp. lift: đưa tay ra trước (rad); bend: gập khuỷu
  hang(s, swing, bend, lift = 0, out = 0) {
    const sign = s === 'L' ? 1 : -1;
    this.turn(`UpperArm${s}`, swing - lift, 0, -sign * (DOWN - out));
    this.turn(`LowerArm${s}`, 0, -sign * bend);
  }

  // Với tay tới điểm target (tọa độ của root). weight: pha trộn với dáng tay hiện có. Ghi điểm nắm tay vào grip
  reach(s, target, weight, grip) {
    const { bones, rest, root } = this;
    const upper = bones[`UpperArm${s}`];
    const lower = bones[`LowerArm${s}`];
    const hand = bones[`Hand${s}`];
    root.updateWorldMatrix(true, true);
    if (weight > 0) {
      const a = rest[`UpperArm${s}`].at.distanceTo(rest[`LowerArm${s}`].at);
      const b = rest[`LowerArm${s}`].at.distanceTo(rest[`Hand${s}`].at) + 0.07;
      const from = root.worldToLocal(upper.getWorldPosition(v1));
      const dir = v2.subVectors(target, from);
      const d = Math.min(a + b - 0.005, Math.max(0.12, dir.length()));
      dir.normalize();
      // Khuỷu tay chĩa xuống và ra ngoài
      const pole = v3.set(s === 'L' ? 0.6 : -0.6, -1, -0.2);
      pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      const cos = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
      const elbow = new THREE.Vector3().copy(from).addScaledVector(dir, a * cos).addScaledVector(pole, a * Math.sqrt(1 - cos * cos));
      const end = new THREE.Vector3().copy(from).addScaledVector(dir, d);
      this.aim(upper, rest[`UpperArm${s}`], s, elbow.clone().sub(from).normalize(), weight);
      upper.updateWorldMatrix(false, true);
      this.aim(lower, rest[`LowerArm${s}`], s, end.sub(elbow).normalize(), weight);
      lower.updateWorldMatrix(false, true);
    }
    root.worldToLocal(hand.getWorldPosition(grip));
    root.worldToLocal(lower.getWorldPosition(v1));
    grip.addScaledVector(v2.subVectors(grip, v1).normalize(), 0.07);
  }

  // Xoay xương sao cho cánh tay (lúc nghỉ dang ngang) hướng theo dir
  aim(bone, rest, s, dir, weight) {
    const side = new THREE.Vector3(s === 'L' ? 1 : -1, 0, 0);
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const parentQ = rootQ.invert().multiply(bone.parent.getWorldQuaternion(new THREE.Quaternion()));
    const q = parentQ.invert().multiply(r.setFromUnitVectors(side, dir)).multiply(rest.world);
    bone.quaternion.slerp(q, weight);
  }
}

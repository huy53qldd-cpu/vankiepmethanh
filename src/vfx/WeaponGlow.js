import * as THREE from 'three';
import { VfxManager } from './VfxManager.js';
import renderCfg from '../data/render.json';

// Nhích về phía camera để cánh tay không che mất linh khí chạy trong tay
const { yaw, pitch } = renderCfg.camera;
const [YAW, PITCH] = [yaw, pitch].map(THREE.MathUtils.degToRad);
const FRONT = new THREE.Vector3(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)).multiplyScalar(0.12);

// Hào quang của vũ khí cầm tay (hiệu ứng hao_quang_ngoc), hiện cả trong làng lẫn mê cung.
// Lúc vận chiêu (glow.cast): linh khí chạy dọc cánh tay (dan_khi), tới lòng bàn tay thì tay sáng (sang_tay), đạn rời tay là tắt.
// Có bộ quản lý riêng vì hiệu ứng của mê cung không chạy trong làng.
export class WeaponGlow {
  constructor(player, mainVfx = null) {
    this.player = player;
    this.mainVfx = mainVfx;
    this.pos = new THREE.Vector3();
    this.vfx = null;
    this.key = '';
    this.shots = 0;
    // Khung đi theo chỗ đứng của nhân vật (không xoay), để vệt linh khí dính theo người khi chạy
    this.body = new THREE.Group();
    this.arms = new VfxManager(this.body);
    this.hands = [0, 1].map(() => ({ flow: null, light: null, at: new THREE.Vector3(), palm: new THREE.Vector3(), dir: new THREE.Vector3(0, 1, 0) }));
    this.castId = 0;
  }

  cast(glow, element) {
    const c = glow?.cast;
    const { arms, body } = this;
    body.position.copy(this.player.obj.position);
    body.updateMatrixWorld(true);
    this.hands.forEach((h, i) => {
      if (c?.id !== this.castId || (i === 1 && !c?.both)) {
        arms.release(h.flow);
        arms.release(h.light);
        h.flow = h.light = null;
      }
      if (!c || (i === 1 && !c.both)) return;
      if (!glow.flow(i, h.at)) return;
      h.at.sub(body.position).add(FRONT);
      h.flow ||= arms.play('dan_khi', { element, origin: h.at, radius: 0.13 });
      glow.palm(i, h.palm, h.dir);
      const arrived = h.at.distanceTo(h.palm.sub(body.position).add(FRONT)) < 0.06;
      if (arrived) h.light ||= arms.play('sang_tay', { element, origin: h.palm, direction: h.dir, radius: 0.14, live: true });
    });
    this.castId = c?.id || 0;
  }

  update(dt) {
    const { player, pos } = this;
    const scene = player.obj.parent;
    const glow = player.dead ? null : player.model.glow;
    const element = player.attackElement;
    const key = glow ? element : '';
    const q = this.mainVfx?.quality || 'mid';
    this.arms.quality = q;
    if (scene !== this.vfx?.scene) {
      this.vfx?.clear();
      this.vfx = new VfxManager(scene, { quality: q });
      scene.add(this.body);
      this.key = '';
    } else if (this.vfx) {
      this.vfx.quality = q;
    }
    if (key !== this.key) {
      this.vfx.release(this.handle);
      this.handle = glow ? this.vfx.play('hao_quang_ngoc', { element, origin: pos, radius: glow.radius }) : null;
      this.key = key;
    }
    if (glow) {
      player.obj.updateMatrixWorld(true);
      glow.at(pos);
      if (glow.shots !== this.shots) this.vfx.retrigger(this.handle); // bùng sáng mỗi lần ra đòn
      this.shots = glow.shots;
    }
    this.cast(glow, element);
    this.arms.update(dt);
    this.vfx.update(dt);
  }
}

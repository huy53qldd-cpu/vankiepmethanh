import * as THREE from 'three';
import { updateOcclusionTargets } from './occlusionFade.js';

// Camera Hướng A (mặc định 15.1m phía sau lưng nhân vật, góc chúc ~29°, trục hướng nhìn Nam → Bắc ổn định).
// - Tuyệt đối không xoay văng yaw gây chóng mặt khi nhân vật lách ngang, lùi hay lướt.
// - Hỗ trợ chỉnh cự ly trong Cài đặt (11.0m – 19.0m, mặc định 15.1m), micro-FOV punch khi nổ Chí Mạng / Lướt,
//   cập nhật vùng làm mờ xuyên thấu vật cản xen giữa camera và nhân vật, và chuyển cảnh mượt từ Vòng xoay Vũ khí 3D.

export class CameraRig {
  constructor(cfg, shakeMaxOffset = 0.32) {
    this.cfg = cfg;
    this.shakeMaxOffset = shakeMaxOffset;
    this.baseFov = cfg.fov || 42;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 16 / 9, cfg.near, cfg.far);
    this.focus = new THREE.Vector3();
    this.lookPoint = new THREE.Vector3();
    this.lookAhead = new THREE.Vector3();
    this.wantAhead = new THREE.Vector3();
    this.offset = new THREE.Vector3();
    this.target = null;
    this.shake = 0;
    this.zoom = 1;
    this.zoomTo = 1;
    this.distance = cfg.distance ?? 14.8;
    this.villageMode = false;
    this.elevZoom = 1;
    this.slopeLookBias = 0;

    // Hiệu ứng giật zoom nhẹ màn hình khi nổ Crit / Lướt
    this.fovPunch = 0;
    this.fovPunchT = 0;
    this.fovPunchDur = 0.095;
    this.fovPunchAmp = 0;

    // Hook chuyển cảnh mượt (ví dụ bay từ sảnh chọn Vũ khí 3D ra đúng 15.1m sau lưng nhân vật)
    this.cinematic = null;

    this.recomputeOffset();
    this.snap();
  }

  recomputeOffset() {
    const minD = this.cfg.distanceMin ?? 11.0;
    const maxD = this.cfg.distanceMax ?? 19.0;
    this.distance = THREE.MathUtils.clamp(Number(this.distance) || 15.1, minD, maxD);
    const pitchDeg = this.villageMode ? 24.0 : this.cfg.pitch;
    const pitch = THREE.MathUtils.degToRad(pitchDeg);
    const yaw = THREE.MathUtils.degToRad(this.cfg.yaw);
    const horiz = Math.cos(pitch) * this.distance;
    this.offset.set(Math.sin(yaw) * horiz, Math.sin(pitch) * this.distance, Math.cos(yaw) * horiz);
  }

  setVillageMode(on) {
    const next = !!on;
    if (this.villageMode === next) return;
    this.villageMode = next;
    this.recomputeOffset();
  }

  setDistance(dist) {
    this.distance = dist;
    this.recomputeOffset();
  }

  // deltaDeg âm = zoom nhích gần tạo lực đòn Crit / Lướt mạnh mẽ
  punchFov(deltaDeg = -1.35, duration = 0.095) {
    this.fovPunchAmp = deltaDeg;
    this.fovPunchDur = Math.max(0.04, duration);
    this.fovPunchT = this.fovPunchDur;
  }

  startTransition(fromPos, fromLook, duration = 0.88, sideArc = 1.15) {
    this.cinematic = {
      fromPos: fromPos.clone(),
      fromLook: fromLook.clone(),
      t: 0,
      duration: Math.max(0.2, duration),
      sideArc,
    };
  }

  follow(object3d) {
    this.target = object3d;
    this.snap();
  }

  computeDesiredLook(out) {
    const baseUp = this.villageMode ? 2.05 : (this.cfg.lookUpY ?? 1.05);
    const upY = baseUp + this.slopeLookBias;
    return out.set(this.focus.x + this.lookAhead.x, this.focus.y + upY, this.focus.z + this.lookAhead.z);
  }

  snap() {
    if (this.target) {
      this.focus.copy(this.target.position);
      const yaw = this.target.rotation?.y ?? -Math.PI * 0.75;
      this.lookAhead.set(Math.sin(yaw) * 1.1, 0, Math.cos(yaw) * 1.1);
    }
    this.elevZoom = 1;
    this.slopeLookBias = 0;
    this.computeDesiredLook(this.lookPoint);
    this.camera.position.copy(this.focus).add(this.lookAhead).addScaledVector(this.offset, this.zoom);
    this.camera.lookAt(this.lookPoint);
    if (this.target) updateOcclusionTargets(this.camera.position, this.target.position, true);
  }

  setAspect(w, h) {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(dt, moveVel = null, bossPos = null) {
    if (!this.target) return;
    const kXZ = 1 - Math.exp(-this.cfg.followLerp * dt);
    // Tách quán tính trục dọc Y êm hơn trục ngang XZ (2.5/s thay vì 12/s) để nhân vật leo dốc dâng cao rõ rệt trong khung hình,
    // đổ dốc hạ thấp tự nhiên thay vì bị khóa cứng chính tâm màn hình!
    const kY = this.villageMode ? kXZ : 1 - Math.exp(-2.55 * dt);
    this.focus.x += (this.target.position.x - this.focus.x) * kXZ;
    this.focus.z += (this.target.position.z - this.focus.z) * kXZ;
    const dyGap = this.target.position.y - this.focus.y;
    this.focus.y = Math.abs(dyGap) > 5.5 ? this.target.position.y : this.focus.y + dyGap * kY;

    // Cảm ứng Cao Địa: đứng trên gò cao mở nhẹ tầm zoom (+10%) và chúc ống kính nhìn bao quát xuống bãi quái thung lũng bên dưới
    const relY = this.villageMode ? 0 : THREE.MathUtils.clamp(this.target.position.y, -2.5, 6.0);
    const wantElevZoom = relY > 0.45 ? 1 + Math.min(0.105, (relY - 0.45) * 0.03) : relY < -0.5 ? 1 - Math.min(0.04, (-relY - 0.5) * 0.018) : 1;
    this.elevZoom += (wantElevZoom - this.elevZoom) * (1 - Math.exp(-2.2 * dt));
    const climbRate = THREE.MathUtils.clamp(dyGap, -1.4, 1.4);
    const wantBias = this.villageMode ? 0 : climbRate * 0.24 - Math.max(0, relY - 0.8) * 0.09;
    this.slopeLookBias += (wantBias - this.slopeLookBias) * (1 - Math.exp(-3.0 * dt));

    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-2.8 * dt));

    // Dynamic Look-Ahead 360°: trượt tâm ống kính dẫn trước 3.4m theo hướng chạy để mở rộng tầm nhìn ở mọi ngả rẽ mê cung;
    // khi giao tranh với Cự Thần Boss thì kéo nhẹ khung hình ôm trọn cả nhân vật lẫn Boss khổng lồ.
    const maxAhead = this.cfg.lookAheadDist ?? 3.4;
    this.wantAhead.set(0, 0, 0);
    if (moveVel) {
      const spd = Math.hypot(moveVel.x, moveVel.z);
      if (spd > 0.35) {
        const lead = Math.min(1, spd / 5.5) * maxAhead;
        this.wantAhead.set((moveVel.x / spd) * lead, 0, (moveVel.z / spd) * lead);
      } else {
        const yaw = this.target.rotation?.y ?? -Math.PI * 0.75;
        this.wantAhead.set(Math.sin(yaw) * 1.1, 0, Math.cos(yaw) * 1.1);
      }
    }
    if (bossPos) {
      const bdx = bossPos.x - this.target.position.x;
      const bdz = bossPos.z - this.target.position.z;
      const bd = Math.hypot(bdx, bdz);
      if (bd > 0.5 && bd < 26) {
        const pull = Math.min(4.8, bd * 0.28);
        this.wantAhead.x = this.wantAhead.x * 0.45 + (bdx / bd) * pull;
        this.wantAhead.z = this.wantAhead.z * 0.45 + (bdz / bd) * pull;
      }
    }
    const ak = 1 - Math.exp(-(this.cfg.lookAheadLerp ?? 3.4) * dt);
    this.lookAhead.lerp(this.wantAhead, ak);

    this.computeDesiredLook(this.lookPoint);
    const effZoom = this.zoom * this.elevZoom;
    this.camera.position.copy(this.lookPoint).addScaledVector(this.offset, effZoom);
    this.camera.position.y -= (this.villageMode ? 2.05 : (this.cfg.lookUpY ?? 1.05)) + this.slopeLookBias;

    if (this.cinematic) {
      this.cinematic.t += dt;
      const u = Math.min(1, this.cinematic.t / this.cinematic.duration);
      // Đường cong S mượt (easeInOutCubic) kết hợp lượn vòng vai bay từ sảnh chọn Vũ khí 3D ra đúng 15.1m sau lưng
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      this.camera.position.lerpVectors(this.cinematic.fromPos, this.camera.position, e);
      if (this.cinematic.sideArc) {
        this.camera.position.x += Math.sin(u * Math.PI) * this.cinematic.sideArc * (1 - u * 0.35);
        this.camera.position.y += Math.sin(u * Math.PI) * 0.55;
      }
      const lk = _tmpLook.lerpVectors(this.cinematic.fromLook, this.lookPoint, e);
      this.camera.lookAt(lk);
      if (u >= 1) this.cinematic = null;
    } else {
      this.camera.lookAt(this.lookPoint);
    }

    // Cập nhật Micro-FOV Punch (Crit / Dash)
    let targetFov = this.baseFov;
    if (this.fovPunchT > 0) {
      this.fovPunchT = Math.max(0, this.fovPunchT - dt);
      const p = Math.sin((this.fovPunchT / this.fovPunchDur) * Math.PI);
      targetFov = this.baseFov + this.fovPunchAmp * p;
    }
    if (Math.abs(this.camera.fov - targetFov) > 0.005) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.shake > 0) {
      const s = this.shake * this.shake * this.shakeMaxOffset;
      this.camera.position.x += (Math.random() * 2 - 1) * s;
      this.camera.position.y += (Math.random() * 2 - 1) * s;
      this.camera.position.z += (Math.random() * 2 - 1) * s;
    }

    updateOcclusionTargets(this.camera.position, this.target.position, true);
  }
}

const _tmpLook = new THREE.Vector3();

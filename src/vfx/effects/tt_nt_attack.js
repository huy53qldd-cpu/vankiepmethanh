// src/vfx/effects/tt_nt_attack.js
import * as THREE from 'three';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import {
  createVienLinhKhiMaterial,
  createDuoiLinhKhiMaterial,
  createManhLinhKhiMaterial
} from '../shaders/linh_khi_shader.js';

const BUDGET = { low: 6, mid: 12, high: 20 };
const SHARD_COUNT = { low: 5, mid: 6, high: 8 };
const TAIL_SEGS = 14;
const MAX_PATH = 48;

// Huong tu diem the gioi ve camera co dinh (+X, +Z, yaw 45 do, pitch 55 do)
const CAM_DIR = new THREE.Vector3(
  Math.cos(CAMERA_PITCH) * Math.sin(CAMERA_YAW),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_PITCH) * Math.cos(CAMERA_YAW)
).normalize();

// Tai nguyen dung chung cap module (khong dispose khi huy tung vien)
let _orbGeo = null;
let _shardGeo = null;
let _baseOrbMat = null;
let _baseTailMat = null;
let _baseShardMat = null;

function ensureShared() {
  if (_orbGeo) return;
  _orbGeo = new THREE.PlaneGeometry(2, 2);

  // Hinh da dien 8 mat keo dai lam manh ngoc goc canh va hat linh khi
  const oct = new THREE.OctahedronGeometry(1, 0);
  oct.scale(0.62, 1.15, 0.45);
  _shardGeo = oct;

  _baseOrbMat = createVienLinhKhiMaterial();
  _baseTailMat = createDuoiLinhKhiMaterial();
  _baseShardMat = createManhLinhKhiMaterial();
}

function createTailGeometry() {
  const vertCount = (TAIL_SEGS + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint16Array(TAIL_SEGS * 6);

  for (let i = 0; i <= TAIL_SEGS; i++) {
    const u = i / TAIL_SEGS;
    uvs[i * 4 + 0] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
  }
  for (let i = 0; i < TAIL_SEGS; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const idx = i * 6;
    indices[idx + 0] = a;
    indices[idx + 1] = b;
    indices[idx + 2] = c;
    indices[idx + 3] = b;
    indices[idx + 4] = d;
    indices[idx + 5] = c;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  return geo;
}

// Bien tam dung chung (khong tao object moi trong update)
const _tmpPos = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _tmpSide = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
const _tmpUp = new THREE.Vector3(0, 1, 0);
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpScale = new THREE.Vector3();
const _tmpMat = new THREE.Matrix4();
const _tmpPrimary = new THREE.Color();

export default {
  id: 'tt_nt_attack',
  budget: BUDGET,

  create(ctx) {
    ensureShared();

    const quality = ctx.quality || 'mid';
    const maxParticles = BUDGET[quality] || BUDGET.mid;
    const shardNum = SHARD_COUNT[quality] || SHARD_COUNT.mid;
    const radius = ctx.radius > 0 ? ctx.radius : 0.15;
    const maxTailLen = radius * 7.2;

    const timing = ctx.timing || { charge: 200, burst: 400, fade: 250 };
    const chargeDur = Math.max(timing.charge || 200, 1);
    const fadeDur = Math.max(timing.fade || 250, 1);

    // Xu ly chung theo do sang linear: neu primary qua sang (> 0.6) thi keo ve phia secondary
    const pCol = ctx.palette.primary;
    const sCol = ctx.palette.secondary;
    const linearLum = 0.2126 * pCol.r + 0.7152 * pCol.g + 0.0722 * pCol.b;
    _tmpPrimary.copy(pCol);
    if (linearLum > 0.6) {
      const pull = Math.min((linearLum - 0.6) / 0.22, 0.82);
      _tmpPrimary.lerp(sCol, pull);
    }

    const group = new THREE.Group();
    group.frustumCulled = false;

    // 1. Vien linh khi (1 draw call)
    const orbMat = _baseOrbMat.clone();
    orbMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    orbMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    orbMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const orbMesh = new THREE.Mesh(_orbGeo, orbMat);
    orbMesh.frustumCulled = false;
    faceFixedCamera(orbMesh, 0);
    group.add(orbMesh);

    // 2. Duoi sang bam duong bay (1 draw call)
    const tailGeo = createTailGeometry();
    const tailMat = _baseTailMat.clone();
    tailMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    tailMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    tailMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const tailMesh = new THREE.Mesh(tailGeo, tailMat);
    tailMesh.frustumCulled = false;
    tailMesh.visible = false;
    group.add(tailMesh);

    // 3. Hat hut vao + Manh vo dung chung InstancedMesh (1 draw call)
    const shardMat = _baseShardMat.clone();
    shardMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    shardMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    shardMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const instMesh = new THREE.InstancedMesh(_shardGeo, shardMat, maxParticles);
    instMesh.frustumCulled = false;
    instMesh.count = 0;
    group.add(instMesh);

    ctx.scene.add(group);

    // Bo dem quy dao bay cho duoi (moi diem 4 float: x, y, z, cumDist)
    const pathBuf = new Float32Array(MAX_PATH * 4);
    let pathCount = 0;
    let totalDist = 0;
    let tailStarted = false;

    // Du lieu hat charge (khoi tao 1 lan)
    const chargeCount = maxParticles;
    const chAngle = new Float32Array(chargeCount);
    const chElev = new Float32Array(chargeCount);
    const chDist = new Float32Array(chargeCount);
    const chSwirl = new Float32Array(chargeCount);
    const chDelay = new Float32Array(chargeCount);
    const chSize = new Float32Array(chargeCount);

    for (let i = 0; i < chargeCount; i++) {
      chAngle[i] = (i / chargeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      chElev[i] = (Math.random() - 0.5) * 1.1;
      chDist[i] = radius * (3.0 + Math.random() * 1.1);
      chSwirl[i] = (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.9);
      chDelay[i] = Math.random() * 0.28;
      chSize[i] = radius * (0.14 + Math.random() * 0.1);
    }

    // Du lieu manh vo fade (khoi tao khi vao fade)
    const shVx = new Float32Array(shardNum);
    const shVy = new Float32Array(shardNum);
    const shVz = new Float32Array(shardNum);
    const shRx = new Float32Array(shardNum);
    const shRy = new Float32Array(shardNum);
    const shRz = new Float32Array(shardNum);
    const shRvx = new Float32Array(shardNum);
    const shRvy = new Float32Array(shardNum);
    const shRvz = new Float32Array(shardNum);
    const shSize = new Float32Array(shardNum);

    const fadeOrigin = new THREE.Vector3();
    const lastDir = new THREE.Vector3(0, 0, 1);

    let curPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let timeSec = 0;
    let disposed = false;

    function pushPathPoint(x, y, z) {
      if (pathCount === 0) {
        pathBuf[0] = x;
        pathBuf[1] = y;
        pathBuf[2] = z;
        pathBuf[3] = 0;
        pathCount = 1;
        totalDist = 0;
        return;
      }
      const prevIdx = (pathCount - 1) * 4;
      const dx = x - pathBuf[prevIdx];
      const dy = y - pathBuf[prevIdx + 1];
      const dz = z - pathBuf[prevIdx + 2];
      const segLen = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (segLen < 0.015) return;

      totalDist += segLen;
      if (pathCount >= MAX_PATH) {
        // Dich bo dem sang trai 1 buoc
        for (let i = 0; i < (MAX_PATH - 1) * 4; i++) {
          pathBuf[i] = pathBuf[i + 4];
        }
        pathCount = MAX_PATH - 1;
      }
      const idx = pathCount * 4;
      pathBuf[idx] = x;
      pathBuf[idx + 1] = y;
      pathBuf[idx + 2] = z;
      pathBuf[idx + 3] = totalDist;
      pathCount++;
    }

    function samplePathAtDist(targetDist, outVec) {
      if (pathCount <= 1) {
        outVec.set(pathBuf[0], pathBuf[1], pathBuf[2]);
        return;
      }
      const firstDist = pathBuf[3];
      if (targetDist <= firstDist) {
        outVec.set(pathBuf[0], pathBuf[1], pathBuf[2]);
        return;
      }
      for (let i = pathCount - 1; i >= 1; i--) {
        const d1 = pathBuf[i * 4 + 3];
        const d0 = pathBuf[(i - 1) * 4 + 3];
        if (targetDist >= d0) {
          const span = Math.max(d1 - d0, 0.0001);
          const t = Math.min(Math.max((targetDist - d0) / span, 0), 1);
          const i0 = (i - 1) * 4;
          const i1 = i * 4;
          outVec.set(
            pathBuf[i0] + (pathBuf[i1] - pathBuf[i0]) * t,
            pathBuf[i0 + 1] + (pathBuf[i1 + 1] - pathBuf[i0 + 1]) * t,
            pathBuf[i0 + 2] + (pathBuf[i1 + 2] - pathBuf[i0 + 2]) * t
          );
          return;
        }
      }
      outVec.set(pathBuf[0], pathBuf[1], pathBuf[2]);
    }

    function updateTailRibbon(tailLen, alpha) {
      if (pathCount < 2 || tailLen < 0.02 || alpha <= 0.01) {
        tailMesh.visible = false;
        return;
      }
      tailMesh.visible = true;
      tailMat.uniforms.uTime.value = timeSec;
      tailMat.uniforms.uAlpha.value = alpha;

      const posAttr = tailGeo.attributes.position;
      const arr = posAttr.array;
      const headDist = pathBuf[(pathCount - 1) * 4 + 3];
      const baseHalfW = radius * 0.88;

      for (let i = 0; i <= TAIL_SEGS; i++) {
        const u = i / TAIL_SEGS;
        const d = headDist - u * tailLen;
        samplePathAtDist(d, _tmpPos);

        // Tinh tiep tuyen tai diem i
        const dAhead = Math.min(headDist, d + 0.04);
        const dBehind = Math.max(pathBuf[3], d - 0.04);
        samplePathAtDist(dAhead, _tmpTan);
        samplePathAtDist(dBehind, _tmpSide);
        _tmpTan.sub(_tmpSide);
        if (_tmpTan.lengthSq() < 0.000001) {
          _tmpTan.copy(lastDir);
        } else {
          _tmpTan.normalize();
        }

        // Luon quay be rong duoi vuong goc voi tia nhin camera co dinh
        _tmpSide.crossVectors(_tmpTan, CAM_DIR);
        if (_tmpSide.lengthSq() < 0.000001) {
          _tmpSide.set(1, 0, 0);
        } else {
          _tmpSide.normalize();
        }

        // Thuon nhon mem ve chot duoi
        const taper = Math.pow(Math.max(1.0 - u, 0.0), 0.72);
        const halfW = baseHalfW * taper;

        const vIdx = i * 6;
        arr[vIdx + 0] = _tmpPos.x - _tmpSide.x * halfW;
        arr[vIdx + 1] = _tmpPos.y - _tmpSide.y * halfW;
        arr[vIdx + 2] = _tmpPos.z - _tmpSide.z * halfW;
        arr[vIdx + 3] = _tmpPos.x + _tmpSide.x * halfW;
        arr[vIdx + 4] = _tmpPos.y + _tmpSide.y * halfW;
        arr[vIdx + 5] = _tmpPos.z + _tmpSide.z * halfW;
      }
      posAttr.needsUpdate = true;
    }

    function initShards() {
      fadeOrigin.copy(ctx.origin);
      if (ctx.direction && ctx.direction.lengthSq() > 0.0001) {
        lastDir.copy(ctx.direction).normalize();
      }
      _tmpRight.crossVectors(_tmpUp, lastDir);
      if (_tmpRight.lengthSq() < 0.0001) {
        _tmpRight.set(1, 0, 0);
      } else {
        _tmpRight.normalize();
      }

      for (let i = 0; i < shardNum; i++) {
        // Vang theo huong bay va tan ra hai ben
        const spread = (i / Math.max(shardNum - 1, 1) - 0.5) * 2.0;
        const fwdSpeed = radius * (10.0 + Math.random() * 10.0);
        const sideSpeed = radius * (spread * 11.0 + (Math.random() - 0.5) * 4.0);
        const upSpeed = radius * (3.5 + Math.random() * 5.5);

        shVx[i] = lastDir.x * fwdSpeed + _tmpRight.x * sideSpeed;
        shVy[i] = upSpeed;
        shVz[i] = lastDir.z * fwdSpeed + _tmpRight.z * sideSpeed;

        shRx[i] = Math.random() * Math.PI * 2;
        shRy[i] = Math.random() * Math.PI * 2;
        shRz[i] = Math.random() * Math.PI * 2;
        shRvx[i] = (Math.random() - 0.5) * 16.0;
        shRvy[i] = (Math.random() - 0.5) * 16.0;
        shRvz[i] = (Math.random() - 0.5) * 16.0;
        shSize[i] = radius * (0.28 + Math.random() * 0.22);
      }
    }

    return {
      onPhase(phase) {
        if (disposed) return;
        if (phase === 'charge') {
          curPhase = 'charge';
          chargeElapsed = 0;
          tailMesh.visible = false;
          instMesh.visible = true;
          shardMat.uniforms.uMode.value = 0;
        } else if (phase === 'burst') {
          // Bo qua neu da o burst hoac fade
          if (curPhase === 'burst' || curPhase === 'fade') return;
          curPhase = 'burst';
          tailStarted = false;
          pathCount = 0;
          totalDist = 0;
          instMesh.visible = false;
          instMesh.count = 0;
        } else if (phase === 'fade') {
          if (curPhase === 'fade') return;
          curPhase = 'fade';
          fadeElapsed = 0;
          // Ghi diem trung vao quy dao truoc khi thu duoi (ke ca khi burst chua update lan nao)
          pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          initShards();
          instMesh.visible = true;
          instMesh.count = shardNum;
          shardMat.uniforms.uMode.value = 1;
        }
      },

      update(dt, phase) {
        if (disposed) return;
        const safeDt = Math.min(Math.max(dt, 0), 0.1);
        timeSec += safeDt;

        if (ctx.direction && ctx.direction.lengthSq() > 0.0001) {
          lastDir.copy(ctx.direction).normalize();
        }

        const activePhase = curPhase || phase;
        orbMat.uniforms.uTime.value = timeSec;

        if (activePhase === 'charge') {
          chargeElapsed += safeDt * 1000;
          const p = Math.min(chargeElapsed / chargeDur, 1.0);
          const easeOut = 1.0 - (1.0 - p) * (1.0 - p);

          // Dom sang nho lon dan toi ~70% co
          const orbScale = radius * (0.25 + 0.47 * easeOut) * 1.38;
          orbMesh.visible = true;
          orbMesh.position.copy(ctx.origin);
          orbMesh.scale.set(orbScale, orbScale, 1);
          orbMat.uniforms.uAlpha.value = 0.25 + 0.75 * easeOut;
          orbMat.uniforms.uCharge.value = easeOut;

          // Vai hat linh khi cong vao tam
          instMesh.visible = true;
          instMesh.count = chargeCount;
          shardMat.uniforms.uMode.value = 0;
          shardMat.uniforms.uAlpha.value = 0.85 * Math.min(p * 3.0, 1.0);

          for (let i = 0; i < chargeCount; i++) {
            const lp = Math.max((p - chDelay[i]) / Math.max(1.0 - chDelay[i], 0.01), 0.0);
            const clamped = Math.min(lp, 1.0);
            const inv = 1.0 - clamped;
            const dist = chDist[i] * inv * inv;
            const ang = chAngle[i] + chSwirl[i] * clamped;
            const elev = chElev[i] * inv;

            _tmpPos.set(
              ctx.origin.x + Math.cos(ang) * dist,
              ctx.origin.y + elev * dist * 0.55,
              ctx.origin.z + Math.sin(ang) * dist
            );
            const s = chSize[i] * Math.sin(clamped * Math.PI);
            _tmpScale.set(s, s, s);
            _tmpEuler.set(ang, timeSec * 4.0 + i, 0);
            _tmpQuat.setFromEuler(_tmpEuler);
            _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
            instMesh.setMatrixAt(i, _tmpMat);
          }
          instMesh.instanceMatrix.needsUpdate = true;
          tailMesh.visible = false;
        } else if (activePhase === 'burst') {
          // Bat dau tinh duoi tu vi tri dau tien cua burst
          if (!tailStarted) {
            tailStarted = true;
            pathCount = 0;
            totalDist = 0;
            pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          } else {
            pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          }

          // Vien linh khi tron gon, nhip tho nhe rat tinh te
          const pulse = 1.0 + Math.sin(timeSec * 22.0) * 0.03;
          const orbScale = radius * 1.38 * pulse;
          orbMesh.visible = true;
          orbMesh.position.copy(ctx.origin);
          orbMesh.scale.set(orbScale, orbScale, 1);
          orbMat.uniforms.uAlpha.value = 1.0;
          orbMat.uniforms.uCharge.value = 1.0;

          const curTailLen = Math.min(maxTailLen, totalDist);
          updateTailRibbon(curTailLen, 1.0);
          instMesh.visible = false;
        } else if (activePhase === 'fade') {
          fadeElapsed += safeDt * 1000;
          const p = Math.min(fadeElapsed / fadeDur, 1.0);

          // Loi tat rat nhanh (~60 ms, co gian theo fadeDur)
          const coreOffMs = Math.min(60, fadeDur * 0.25);
          if (fadeElapsed < coreOffMs) {
            const cp = fadeElapsed / Math.max(coreOffMs, 1);
            const orbScale = radius * 1.38 * (1.0 + cp * 0.18);
            orbMesh.visible = true;
            orbMesh.position.copy(fadeOrigin);
            orbMesh.scale.set(orbScale, orbScale, 1);
            orbMat.uniforms.uAlpha.value = 1.0 - cp;
          } else {
            orbMesh.visible = false;
          }

          // Duoi thu nhanh ve diem trung, xong trong 45% nhip fade
          const tailFadeP = Math.min(p / 0.45, 1.0);
          const shrinkLen = Math.min(maxTailLen, totalDist) * (1.0 - tailFadeP);
          updateTailRibbon(shrinkLen, 1.0 - tailFadeP);

          // Manh ngoc vang ra, roi nhe, xoay va nho dan
          const t = fadeElapsed * 0.001;
          const gravity = radius * 28.0;
          const invP = 1.0 - p;
          shardMat.uniforms.uMode.value = 1;
          shardMat.uniforms.uAlpha.value = invP * invP;

          instMesh.visible = true;
          instMesh.count = shardNum;
          for (let i = 0; i < shardNum; i++) {
            const drag = 1.0 - 0.35 * p;
            _tmpPos.set(
              fadeOrigin.x + shVx[i] * t * drag,
              fadeOrigin.y + shVy[i] * t - 0.5 * gravity * t * t,
              fadeOrigin.z + shVz[i] * t * drag
            );
            _tmpEuler.set(
              shRx[i] + shRvx[i] * t,
              shRy[i] + shRvy[i] * t,
              shRz[i] + shRvz[i] * t
            );
            _tmpQuat.setFromEuler(_tmpEuler);
            const s = shSize[i] * (0.25 + 0.75 * invP);
            _tmpScale.set(s, s, s);
            _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
            instMesh.setMatrixAt(i, _tmpMat);
          }
          instMesh.instanceMatrix.needsUpdate = true;
        }
      },

      isDone() {
        return curPhase === 'fade' && fadeElapsed >= fadeDur;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(group);
        orbMat.dispose();
        tailMat.dispose();
        shardMat.dispose();
        tailGeo.dispose();
        instMesh.dispose();
      }
    };
  }
};

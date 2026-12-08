// src/vfx/effects/tt_nt_attack.js
import * as THREE from 'three';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import {
  createVienLinhKhiMaterial,
  createDuoiLinhKhiMaterial,
  createManhLinhKhiMaterial
} from '../shaders/linh_khi_shader.js';

const BUDGET = { low: 8, mid: 16, high: 28 };
const FADE_SHARD_COUNT = { low: 4, mid: 5, high: 6 };
const TAIL_SEGS = 16;
const MAX_PATH = 56;

const CAM_DIR = new THREE.Vector3(
  Math.cos(CAMERA_PITCH) * Math.sin(CAMERA_YAW),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_PITCH) * Math.cos(CAMERA_YAW)
).normalize();

let _orbGeo = null;
let _shardGeo = null;
let _baseOrbMat = null;
let _baseTailMat = null;
let _baseShardMat = null;

function ensureShared() {
  if (_orbGeo) return;
  _orbGeo = new THREE.PlaneGeometry(2, 2);

  const oct = new THREE.OctahedronGeometry(1, 0);
  oct.scale(0.65, 1.1, 0.48);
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

  create(ctx, opts) {
    ensureShared();

    const cfg = opts || {};
    const tailMul = cfg.tailMul || 14.0;
    const orbBoost = cfg.orbBoost || 0.0;
    const tailBoost = cfg.tailBoost || 0.0;
    const chargeGlowPeak = cfg.chargeGlowPeak || 0.25;
    const dustRateMul = cfg.dustRateMul || 1.0;

    const quality = ctx.quality || 'mid';
    const maxParticles = BUDGET[quality] || BUDGET.mid;
    const shardNum = Math.min(FADE_SHARD_COUNT[quality] || FADE_SHARD_COUNT.mid, maxParticles);
    const radius = ctx.radius > 0 ? ctx.radius : 0.15;
    const maxTailLen = radius * tailMul;

    const timing = ctx.timing || { charge: 80, burst: 400, fade: 220 };
    const chargeDur = Math.max(timing.charge || 80, 1);
    const fadeDur = Math.max(timing.fade || 220, 1);

    // Xu ly chung theo do sang linear: primary qua sang (> 0.6) keo ve secondary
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

    // 1. Qua cau sao choi (1 draw call)
    const orbMat = _baseOrbMat.clone();
    orbMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    orbMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    orbMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    orbMat.uniforms.uBoost.value = orbBoost;
    const orbMesh = new THREE.Mesh(_orbGeo, orbMat);
    orbMesh.frustumCulled = false;
    faceFixedCamera(orbMesh, 0);
    group.add(orbMesh);

    // 2. Duoi sao choi (1 draw call)
    const tailGeo = createTailGeometry();
    const tailMat = _baseTailMat.clone();
    tailMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    tailMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    tailMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    tailMat.uniforms.uBoost.value = tailBoost;
    const tailMesh = new THREE.Mesh(tailGeo, tailMat);
    tailMesh.frustumCulled = false;
    tailMesh.visible = false;
    group.add(tailMesh);

    // 3. Bui sang sao choi (burst) + manh vo gon (fade) (1 draw call)
    const shardMat = _baseShardMat.clone();
    shardMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    shardMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    shardMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const instMesh = new THREE.InstancedMesh(_shardGeo, shardMat, maxParticles);
    instMesh.frustumCulled = false;
    instMesh.count = 0;
    instMesh.visible = false;
    group.add(instMesh);

    ctx.scene.add(group);

    // Bo dem quy dao bay cho duoi
    const pathBuf = new Float32Array(MAX_PATH * 4);
    let pathCount = 0;
    let totalDist = 0;
    let tailStarted = false;

    // Kho bui sang sao choi (song 120-180 ms, gan nhu dung yen tai cho)
    const dPx = new Float32Array(maxParticles);
    const dPy = new Float32Array(maxParticles);
    const dPz = new Float32Array(maxParticles);
    const dVx = new Float32Array(maxParticles);
    const dVy = new Float32Array(maxParticles);
    const dVz = new Float32Array(maxParticles);
    const dAge = new Float32Array(maxParticles);
    const dLife = new Float32Array(maxParticles);
    const dSize = new Float32Array(maxParticles);
    const dRot = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) {
      dLife[i] = 0;
    }
    let dustCursor = 0;
    let dustEmitAcc = 0;

    // Manh vo fade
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
      const baseHalfW = radius * 1.02;

      for (let i = 0; i <= TAIL_SEGS; i++) {
        const u = i / TAIL_SEGS;
        const d = headDist - u * tailLen;
        samplePathAtDist(d, _tmpPos);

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

        _tmpSide.crossVectors(_tmpTan, CAM_DIR);
        if (_tmpSide.lengthSq() < 0.000001) {
          _tmpSide.set(1, 0, 0);
        } else {
          _tmpSide.normalize();
        }

        const taper = Math.pow(Math.max(1.0 - u, 0.0), 0.78);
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

    function spawnDust(ox, oy, oz) {
      const i = dustCursor;
      dustCursor = (dustCursor + 1) % maxParticles;
      const spread = radius * 0.72;
      dPx[i] = ox + (Math.random() - 0.5) * spread;
      dPy[i] = oy + (Math.random() - 0.5) * spread;
      dPz[i] = oz + (Math.random() - 0.5) * spread;
      dVx[i] = (Math.random() - 0.5) * radius * 1.1;
      dVy[i] = (Math.random() - 0.35) * radius * 1.1;
      dVz[i] = (Math.random() - 0.5) * radius * 1.1;
      dAge[i] = 0;
      dLife[i] = 0.12 + Math.random() * 0.06;
      // Bui sang to hon ~1.6 lan so voi truoc
      dSize[i] = radius * (0.18 + Math.random() * 0.17);
      dRot[i] = Math.random() * Math.PI * 2;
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
        const spread = (i / Math.max(shardNum - 1, 1) - 0.5) * 2.0;
        const fwdSpeed = radius * (9.0 + Math.random() * 8.5);
        const sideSpeed = radius * (spread * 10.0 + (Math.random() - 0.5) * 3.5);
        const upSpeed = radius * (3.0 + Math.random() * 5.0);

        shVx[i] = lastDir.x * fwdSpeed + _tmpRight.x * sideSpeed;
        shVy[i] = upSpeed;
        shVz[i] = lastDir.z * fwdSpeed + _tmpRight.z * sideSpeed;

        shRx[i] = Math.random() * Math.PI * 2;
        shRy[i] = Math.random() * Math.PI * 2;
        shRz[i] = Math.random() * Math.PI * 2;
        shRvx[i] = (Math.random() - 0.5) * 16.0;
        shRvy[i] = (Math.random() - 0.5) * 16.0;
        shRvz[i] = (Math.random() - 0.5) * 16.0;
        shSize[i] = radius * (0.24 + Math.random() * 0.2);
      }
    }

    return {
      onPhase(phase) {
        if (disposed) return;
        if (phase === 'charge') {
          curPhase = 'charge';
          chargeElapsed = 0;
          tailMesh.visible = false;
          instMesh.visible = false;
          instMesh.count = 0;
        } else if (phase === 'burst') {
          if (curPhase === 'burst' || curPhase === 'fade') return;
          curPhase = 'burst';
          tailStarted = false;
          pathCount = 0;
          totalDist = 0;
          dustEmitAcc = 0;
          for (let i = 0; i < maxParticles; i++) {
            dLife[i] = 0;
          }
          shardMat.uniforms.uMode.value = 0;
        } else if (phase === 'fade') {
          if (curPhase === 'fade') return;
          curPhase = 'fade';
          fadeElapsed = 0;
          pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          initShards();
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

          const orbScale = radius * (0.28 + 0.72 * easeOut) * 1.38;
          orbMesh.visible = true;
          orbMesh.position.copy(ctx.origin);
          orbMesh.scale.set(orbScale, orbScale, 1);
          orbMat.uniforms.uAlpha.value = 0.25 + 0.75 * easeOut;
          orbMat.uniforms.uCharge.value = easeOut;
          orbMat.uniforms.uBoost.value = orbBoost * 0.4 + chargeGlowPeak * (p * p);

          tailMesh.visible = false;
          instMesh.visible = false;
        } else if (activePhase === 'burst') {
          if (!tailStarted) {
            tailStarted = true;
            pathCount = 0;
            totalDist = 0;
            pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          } else {
            pushPathPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          }

          const pulse = 1.0 + Math.sin(timeSec * 24.0) * 0.03;
          const orbScale = radius * 1.38 * pulse;
          orbMesh.visible = true;
          orbMesh.position.copy(ctx.origin);
          orbMesh.scale.set(orbScale, orbScale, 1);
          orbMat.uniforms.uAlpha.value = 1.0;
          orbMat.uniforms.uCharge.value = 1.0;
          orbMat.uniforms.uBoost.value = orbBoost;

          const curTailLen = Math.min(maxTailLen, totalDist);
          updateTailRibbon(curTailLen, 1.0);

          // Phat bui sang min doc duong bay
          const emitRate = (maxParticles / 0.16) * dustRateMul;
          dustEmitAcc += safeDt * emitRate;
          let toEmit = Math.floor(dustEmitAcc);
          if (toEmit > 3) toEmit = 3;
          dustEmitAcc -= toEmit;
          for (let e = 0; e < toEmit; e++) {
            spawnDust(ctx.origin.x, ctx.origin.y, ctx.origin.z);
          }

          let alive = 0;
          for (let i = 0; i < maxParticles; i++) {
            if (dLife[i] <= 0) continue;
            dAge[i] += safeDt;
            if (dAge[i] >= dLife[i]) {
              dLife[i] = 0;
              continue;
            }
            const lp = dAge[i] / dLife[i];
            const inv = 1.0 - lp;
            dPx[i] += dVx[i] * safeDt;
            dPy[i] += dVy[i] * safeDt;
            dPz[i] += dVz[i] * safeDt;

            _tmpPos.set(dPx[i], dPy[i], dPz[i]);
            _tmpEuler.set(dRot[i], dRot[i] + timeSec * 3.0, 0);
            _tmpQuat.setFromEuler(_tmpEuler);
            const s = dSize[i] * inv;
            _tmpScale.set(s, s, s);
            _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
            instMesh.setMatrixAt(alive, _tmpMat);
            alive++;
          }
          shardMat.uniforms.uMode.value = 0;
          shardMat.uniforms.uAlpha.value = 0.94;
          instMesh.count = alive;
          instMesh.visible = alive > 0;
          if (alive > 0) {
            instMesh.instanceMatrix.needsUpdate = true;
          }
        } else if (activePhase === 'fade') {
          fadeElapsed += safeDt * 1000;
          const p = Math.min(fadeElapsed / fadeDur, 1.0);

          const coreOffMs = Math.min(55, fadeDur * 0.25);
          if (fadeElapsed < coreOffMs) {
            const cp = fadeElapsed / Math.max(coreOffMs, 1);
            const orbScale = radius * 1.38 * (1.0 + cp * 0.16);
            orbMesh.visible = true;
            orbMesh.position.copy(fadeOrigin);
            orbMesh.scale.set(orbScale, orbScale, 1);
            orbMat.uniforms.uAlpha.value = 1.0 - cp;
          } else {
            orbMesh.visible = false;
          }

          // Duoi thu nhanh ve diem trung trong 45% nhip fade
          const tailFadeP = Math.min(p / 0.45, 1.0);
          const shrinkLen = Math.min(maxTailLen, totalDist) * (1.0 - tailFadeP);
          updateTailRibbon(shrinkLen, 1.0 - tailFadeP);

          const t = fadeElapsed * 0.001;
          const gravity = radius * 26.0;
          const invP = 1.0 - p;
          shardMat.uniforms.uMode.value = 1;
          shardMat.uniforms.uAlpha.value = invP * invP;

          let count = 0;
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
            const s = shSize[i] * (0.2 + 0.8 * invP);
            _tmpScale.set(s, s, s);
            _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
            instMesh.setMatrixAt(count, _tmpMat);
            count++;
          }

          // Bui con sot lai tat not trong fade
          for (let i = 0; i < maxParticles && count < maxParticles; i++) {
            if (dLife[i] <= 0) continue;
            dAge[i] += safeDt;
            if (dAge[i] >= dLife[i]) {
              dLife[i] = 0;
              continue;
            }
            const inv = 1.0 - dAge[i] / dLife[i];
            _tmpPos.set(dPx[i], dPy[i], dPz[i]);
            _tmpEuler.set(dRot[i], dRot[i], 0);
            _tmpQuat.setFromEuler(_tmpEuler);
            const s = dSize[i] * inv;
            _tmpScale.set(s, s, s);
            _tmpMat.compose(_tmpPos, _tmpQuat, _tmpScale);
            instMesh.setMatrixAt(count, _tmpMat);
            count++;
          }

          instMesh.count = count;
          instMesh.visible = count > 0;
          if (count > 0) {
            instMesh.instanceMatrix.needsUpdate = true;
          }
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

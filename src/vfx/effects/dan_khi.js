// src/vfx/effects/dan_khi.js
import * as THREE from 'three';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import {
  createDanKhiHeadMaterial,
  createDanKhiTrailMaterial
} from '../shaders/linh_khi_shader.js';

const BUDGET = { low: 0, mid: 0, high: 0 };
const TRAIL_SEGS = 18;
const MAX_PATH = 32;
const MAX_TRAIL_LEN = 0.6;
const RETRACT_TIME = 0.08;

const CAM_DIR = new THREE.Vector3(
  Math.cos(CAMERA_PITCH) * Math.sin(CAMERA_YAW),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_PITCH) * Math.cos(CAMERA_YAW)
).normalize();

let _headGeo = null;
let _baseHeadMat = null;
let _baseTrailMat = null;

function ensureShared() {
  if (_headGeo) return;
  _headGeo = new THREE.PlaneGeometry(2, 2);
  _baseHeadMat = createDanKhiHeadMaterial();
  _baseTrailMat = createDanKhiTrailMaterial();
}

function createTrailGeometry() {
  const vertCount = (TRAIL_SEGS + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint16Array(TRAIL_SEGS * 6);

  for (let i = 0; i <= TRAIL_SEGS; i++) {
    const u = i / TRAIL_SEGS;
    uvs[i * 4 + 0] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
  }
  for (let i = 0; i < TRAIL_SEGS; i++) {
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

const _tmpP0 = new THREE.Vector3();
const _tmpP1 = new THREE.Vector3();
const _tmpP2 = new THREE.Vector3();
const _tmpP3 = new THREE.Vector3();
const _tmpPos = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _tmpSide = new THREE.Vector3();
const _tmpPrimary = new THREE.Color();

export default {
  id: 'dan_khi',
  budget: BUDGET,

  create(ctx) {
    ensureShared();

    const radius = ctx.radius > 0 ? ctx.radius : 0.07;
    const timing = ctx.timing || { charge: 20, burst: 400, fade: 60 };
    const chargeDur = Math.max(timing.charge || 20, 1);
    const fadeDur = Math.max(timing.fade || 60, 1);

    // Chinh mau primary neu qua sang de khong chay trang duoi bloom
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

    // 1. Dom sang o dau (1 draw call)
    const headMat = _baseHeadMat.clone();
    headMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    headMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    headMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const headMesh = new THREE.Mesh(_headGeo, headMat);
    headMesh.frustumCulled = false;
    faceFixedCamera(headMesh, 0);
    group.add(headMesh);

    // 2. Dai sang mem bo muot qua cac diem origin (1 draw call)
    const trailGeo = createTrailGeometry();
    const trailMat = _baseTrailMat.clone();
    trailMat.uniforms.uPrimary.value.copy(_tmpPrimary);
    trailMat.uniforms.uSecondary.value.copy(ctx.palette.secondary);
    trailMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    group.add(trailMesh);

    ctx.scene.add(group);

    // Quy dao: moi diem 4 float (x, y, z, cumDist)
    const pathBuf = new Float32Array(MAX_PATH * 4);
    let pathCount = 0;
    let totalDist = 0;
    let activeTrailLen = 0;

    let curPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let timeSec = 0;
    let disposed = false;

    function pushPoint(x, y, z) {
      if (pathCount === 0) {
        pathBuf[0] = x;
        pathBuf[1] = y;
        pathBuf[2] = z;
        pathBuf[3] = 0;
        pathCount = 1;
        totalDist = 0;
        return 0;
      }
      const prevIdx = (pathCount - 1) * 4;
      const dx = x - pathBuf[prevIdx];
      const dy = y - pathBuf[prevIdx + 1];
      const dz = z - pathBuf[prevIdx + 2];
      const segLen = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (segLen < 0.004) return 0;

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
      return segLen;
    }

    // Lay mau Catmull-Rom de bo muot cho gap khuc o khuyu tay
    function sampleSmoothAtDist(targetDist, outVec) {
      if (pathCount <= 1) {
        outVec.set(pathBuf[0], pathBuf[1], pathBuf[2]);
        return;
      }
      if (targetDist <= pathBuf[3]) {
        outVec.set(pathBuf[0], pathBuf[1], pathBuf[2]);
        return;
      }
      let seg = pathCount - 1;
      for (let i = pathCount - 1; i >= 1; i--) {
        if (targetDist >= pathBuf[(i - 1) * 4 + 3]) {
          seg = i;
          break;
        }
      }
      const i1 = seg - 1;
      const i2 = seg;
      const i0 = Math.max(0, i1 - 1);
      const i3 = Math.min(pathCount - 1, i2 + 1);

      const d1 = pathBuf[i1 * 4 + 3];
      const d2 = pathBuf[i2 * 4 + 3];
      const span = Math.max(d2 - d1, 0.0001);
      const t = Math.min(Math.max((targetDist - d1) / span, 0), 1);
      const t2 = t * t;
      const t3 = t2 * t;

      _tmpP0.set(pathBuf[i0 * 4], pathBuf[i0 * 4 + 1], pathBuf[i0 * 4 + 2]);
      _tmpP1.set(pathBuf[i1 * 4], pathBuf[i1 * 4 + 1], pathBuf[i1 * 4 + 2]);
      _tmpP2.set(pathBuf[i2 * 4], pathBuf[i2 * 4 + 1], pathBuf[i2 * 4 + 2]);
      _tmpP3.set(pathBuf[i3 * 4], pathBuf[i3 * 4 + 1], pathBuf[i3 * 4 + 2]);

      const x = 0.5 * (
        (2 * _tmpP1.x) +
        (-_tmpP0.x + _tmpP2.x) * t +
        (2 * _tmpP0.x - 5 * _tmpP1.x + 4 * _tmpP2.x - _tmpP3.x) * t2 +
        (-_tmpP0.x + 3 * _tmpP1.x - 3 * _tmpP2.x + _tmpP3.x) * t3
      );
      const y = 0.5 * (
        (2 * _tmpP1.y) +
        (-_tmpP0.y + _tmpP2.y) * t +
        (2 * _tmpP0.y - 5 * _tmpP1.y + 4 * _tmpP2.y - _tmpP3.y) * t2 +
        (-_tmpP0.y + 3 * _tmpP1.y - 3 * _tmpP2.y + _tmpP3.y) * t3
      );
      const z = 0.5 * (
        (2 * _tmpP1.z) +
        (-_tmpP0.z + _tmpP2.z) * t +
        (2 * _tmpP0.z - 5 * _tmpP1.z + 4 * _tmpP2.z - _tmpP3.z) * t2 +
        (-_tmpP0.z + 3 * _tmpP1.z - 3 * _tmpP2.z + _tmpP3.z) * t3
      );
      outVec.set(x, y, z);
    }

    function updateTrail(len, alpha) {
      if (pathCount < 2 || len < 0.01 || alpha <= 0.01) {
        trailMesh.visible = false;
        return;
      }
      trailMesh.visible = true;
      trailMat.uniforms.uTime.value = timeSec;
      trailMat.uniforms.uAlpha.value = alpha;

      const posAttr = trailGeo.attributes.position;
      const arr = posAttr.array;
      const headDist = pathBuf[(pathCount - 1) * 4 + 3];
      const baseHalfW = radius * 0.52;

      for (let i = 0; i <= TRAIL_SEGS; i++) {
        const u = i / TRAIL_SEGS;
        const d = headDist - u * len;
        sampleSmoothAtDist(d, _tmpPos);

        const dAhead = Math.min(headDist, d + 0.02);
        const dBehind = Math.max(pathBuf[3], d - 0.02);
        sampleSmoothAtDist(dAhead, _tmpTan);
        sampleSmoothAtDist(dBehind, _tmpSide);
        _tmpTan.sub(_tmpSide);
        if (_tmpTan.lengthSq() < 0.000001) {
          _tmpTan.set(0, 1, 0);
        } else {
          _tmpTan.normalize();
        }

        _tmpSide.crossVectors(_tmpTan, CAM_DIR);
        if (_tmpSide.lengthSq() < 0.000001) {
          _tmpSide.set(1, 0, 0);
        } else {
          _tmpSide.normalize();
        }

        const taper = Math.pow(Math.max(1.0 - u, 0.0), 0.8);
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

    return {
      onPhase(phase) {
        if (disposed) return;
        if (phase === 'charge') {
          curPhase = 'charge';
          chargeElapsed = 0;
          pathCount = 0;
          totalDist = 0;
          activeTrailLen = 0;
          pushPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
        } else if (phase === 'burst') {
          if (curPhase === 'burst' || curPhase === 'fade') return;
          curPhase = 'burst';
        } else if (phase === 'fade') {
          if (curPhase === 'fade') return;
          curPhase = 'fade';
          fadeElapsed = 0;
          pushPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
        }
      },

      update(dt, phase) {
        if (disposed) return;
        const safeDt = Math.min(Math.max(dt, 0), 0.1);
        timeSec += safeDt;

        const activePhase = curPhase || phase;
        headMat.uniforms.uTime.value = timeSec;

        const moved = pushPoint(ctx.origin.x, ctx.origin.y, ctx.origin.z);
        if (moved > 0.004) {
          activeTrailLen = Math.min(MAX_TRAIL_LEN, activeTrailLen + moved, totalDist);
        } else {
          // Origin dung yen: duoi tu thu ve dau trong ~80 ms
          activeTrailLen = Math.max(0, activeTrailLen - (MAX_TRAIL_LEN / RETRACT_TIME) * safeDt);
        }

        let alpha = 1.0;
        if (activePhase === 'charge') {
          chargeElapsed += safeDt * 1000;
          alpha = Math.min(chargeElapsed / chargeDur, 1.0);
        } else if (activePhase === 'fade') {
          fadeElapsed += safeDt * 1000;
          const p = Math.min(fadeElapsed / fadeDur, 1.0);
          alpha = 1.0 - p;
          activeTrailLen = activeTrailLen * (1.0 - p);
        }

        const headScale = radius * (1.15 + 0.12 * Math.sin(timeSec * 20.0));
        headMesh.visible = alpha > 0.01;
        headMesh.position.copy(ctx.origin);
        headMesh.scale.set(headScale, headScale, 1);
        headMat.uniforms.uAlpha.value = alpha;

        updateTrail(activeTrailLen, alpha);
      },

      isDone() {
        return curPhase === 'fade' && fadeElapsed >= fadeDur;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(group);
        headMat.dispose();
        trailMat.dispose();
        trailGeo.dispose();
      }
    };
  }
};

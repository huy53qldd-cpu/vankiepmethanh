// src/vfx/effects/tt_cg_attack.js
// Hieu ung mui ten cung go (danh thuong, duy tri va bam muc tieu)

import * as THREE from 'three';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import {
  MUI_TEN_THAN_VERT,
  MUI_TEN_THAN_FRAG,
  MUI_TEN_QUANG_VERT,
  MUI_TEN_QUANG_FRAG,
  MUI_TEN_VET_VERT,
  MUI_TEN_VET_FRAG,
  MUI_TEN_HAT_VERT,
  MUI_TEN_HAT_FRAG
} from '../shaders/mui_ten_shader.js';

// Huong tu diem trong the gioi ve phia camera co dinh
const CAM_DIR = new THREE.Vector3(
  Math.sin(CAMERA_YAW) * Math.cos(CAMERA_PITCH),
  Math.sin(CAMERA_PITCH),
  Math.cos(CAMERA_YAW) * Math.cos(CAMERA_PITCH)
).normalize();

const AXIS_Z = new THREE.Vector3(0, 0, 1);
const FALLBACK_SIDE = new THREE.Vector3(1, 0, 0);

// Bien tam cap module (chi dung trong cung mot lan goi, khong luu trang thai giua cac khung)
const _dir = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3();
const _back = new THREE.Vector3();
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();

// Tai nguyen dung chung tao 1 lan o cap module
let _sharedInit = false;
let _arrowGeo = null;
let _haloGeo = null;
let _trailGeo = null;
let _bodyMatBase = null;
let _haloMatBase = null;
let _trailMatBase = null;
let _particleMatBase = null;

function pushTri(pos, col, glow, a, b, c, colorA, colorB, colorC, glowVal) {
  pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  col.push(
    colorA[0], colorA[1], colorA[2],
    colorB[0], colorB[1], colorB[2],
    colorC[0], colorC[1], colorC[2]
  );
  glow.push(glowVal, glowVal, glowVal);
}

// Gop than tre, dau ten hinh la va 3 canh long vu vao 1 BufferGeometry
// Quy uoc cuc bo: dau ten tai z = 0, huong bay +Z, than keo ve z = -6.0 (don vi radius = 1)
function buildArrowGeometry() {
  const pos = [];
  const col = [];
  const glow = [];

  // Mau linear tu nhien (tranh vuot nguong bloom 0.8)
  const bambooFront = [0.46, 0.30, 0.12];
  const bambooBack = [0.30, 0.19, 0.08];
  const tipBase = [0.78, 0.72, 0.58];
  const featherOuter = [0.68, 0.64, 0.54];
  const featherInner = [0.48, 0.44, 0.36];

  // 1. Than tre 6 canh: z = -1.15 den z = -5.85, ban kinh 0.15 (duong kinh 0.3 * radius)
  const sides = 6;
  const shaftR = 0.15;
  const zFront = -1.15;
  const zBack = -5.85;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const x0 = Math.cos(a0) * shaftR;
    const y0 = Math.sin(a0) * shaftR;
    const x1 = Math.cos(a1) * shaftR;
    const y1 = Math.sin(a1) * shaftR;

    const p0 = [x0, y0, zFront];
    const p1 = [x1, y1, zFront];
    const p2 = [x1, y1, zBack];
    const p3 = [x0, y0, zBack];

    pushTri(pos, col, glow, p0, p1, p2, bambooFront, bambooFront, bambooBack, 0.0);
    pushTri(pos, col, glow, p0, p2, p3, bambooFront, bambooBack, bambooBack, 0.0);
  }

  // Nap duoi than
  const tailCenter = [0, 0, zBack];
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const p0 = [Math.cos(a0) * shaftR, Math.sin(a0) * shaftR, zBack];
    const p1 = [Math.cos(a1) * shaftR, Math.sin(a1) * shaftR, zBack];
    pushTri(pos, col, glow, tailCenter, p1, p0, bambooBack, bambooBack, bambooBack, 0.0);
  }

  // 2. Dau ten hinh la: nhon tai z = 0, rong nhat tai z = -0.80, thu ve co tai z = -1.30
  const tipPt = [0, 0, 0];
  const neckPt = [0, 0, -1.30];
  const w = 0.38;
  const h = 0.18;
  const zMid = -0.80;
  const leftPt = [-w, 0, zMid];
  const rightPt = [w, 0, zMid];
  const topPt = [0, h, zMid];
  const botPt = [0, -h, zMid];

  // 4 mat truoc
  pushTri(pos, col, glow, tipPt, topPt, rightPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, tipPt, rightPt, botPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, tipPt, botPt, leftPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, tipPt, leftPt, topPt, tipBase, tipBase, tipBase, 1.0);

  // 4 mat sau
  pushTri(pos, col, glow, neckPt, rightPt, topPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, neckPt, botPt, rightPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, neckPt, leftPt, botPt, tipBase, tipBase, tipBase, 1.0);
  pushTri(pos, col, glow, neckPt, topPt, leftPt, tipBase, tipBase, tipBase, 1.0);

  // 3. 3 canh long vu trang nga cach nhau 120 do quanh duoi
  const fZFront = -4.25;
  const fZMid = -5.15;
  const fZBack = -5.95;
  const fInnerR = shaftR * 0.85;
  const fOuterR = 0.68;

  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(ang);
    const cy = Math.sin(ang);

    const a = [cx * fInnerR, cy * fInnerR, fZFront];
    const b = [cx * fOuterR, cy * fOuterR, fZMid];
    const c = [cx * (fOuterR * 0.85), cy * (fOuterR * 0.85), fZBack];
    const d = [cx * fInnerR, cy * fInnerR, fZBack];

    // 2 mat de nhin ro tu moi goc
    pushTri(pos, col, glow, a, b, c, featherInner, featherOuter, featherOuter, 0.0);
    pushTri(pos, col, glow, a, c, d, featherInner, featherOuter, featherInner, 0.0);
    pushTri(pos, col, glow, a, c, b, featherInner, featherOuter, featherOuter, 0.0);
    pushTri(pos, col, glow, a, d, c, featherInner, featherInner, featherOuter, 0.0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  geo.computeVertexNormals();
  return geo;
}

// Dai vet phang: z tu 0 (dau) den 1 (duoi), x tu -0.5 den +0.5
// UV: u = 0..1 theo chieu dai (z), v = 0..1 theo chieu rong (x)
function buildTrailGeometry() {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array([
    -0.5, 0, 0,
     0.5, 0, 0,
    -0.5, 0, 1,
     0.5, 0, 1
  ]);
  const uvs = new Float32Array([
    0, 0,
    0, 1,
    1, 0,
    1, 1
  ]);
  const indices = [0, 1, 2, 2, 1, 3];
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function initShared() {
  if (_sharedInit) return;
  _sharedInit = true;

  _arrowGeo = buildArrowGeometry();
  _haloGeo = new THREE.PlaneGeometry(1, 1);
  _trailGeo = buildTrailGeometry();

  _bodyMatBase = new THREE.ShaderMaterial({
    vertexShader: MUI_TEN_THAN_VERT,
    fragmentShader: MUI_TEN_THAN_FRAG,
    vertexColors: true,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uTipCharge: { value: 0.0 },
      uAlpha: { value: 1.0 }
    }
  });

  _haloMatBase = new THREE.ShaderMaterial({
    vertexShader: MUI_TEN_QUANG_VERT,
    fragmentShader: MUI_TEN_QUANG_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uOpacity: { value: 0.0 }
    }
  });

  _trailMatBase = new THREE.ShaderMaterial({
    vertexShader: MUI_TEN_VET_VERT,
    fragmentShader: MUI_TEN_VET_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uDark: { value: new THREE.Color(0.08, 0.05, 0.03) },
      uElement: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
      uTailRatio: { value: 0.27 }
    }
  });

  _particleMatBase = new THREE.ShaderMaterial({
    vertexShader: MUI_TEN_HAT_VERT,
    fragmentShader: MUI_TEN_HAT_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPrimary: { value: new THREE.Color(1, 1, 1) },
      uGlow: { value: new THREE.Color(1, 1, 1) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    }
  });
}

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

const BUDGET = { low: 8, mid: 16, high: 28 };

export default {
  id: 'tt_cg_attack',
  budget: BUDGET,

  create(ctx, opts = {}) {
    initShared();

    const quality = ctx.quality || 'mid';
    const maxParticles = BUDGET[quality] || BUDGET.mid;
    const useHalo = quality !== 'low';
    const r = ctx.radius || 0.15;

    const chargeFallback = opts.chargeFallback || 150;
    const timing = ctx.timing || { charge: chargeFallback, burst: 400, fade: 250 };
    const chargeDur = Math.max(20, timing.charge || chargeFallback);
    const fadeDur = Math.max(50, timing.fade || 250);

    // Trang thai vi tri khung truoc rieng cho tung mui ten
    const prevOrigin = new THREE.Vector3();
    prevOrigin.copy(ctx.origin);

    const group = new THREE.Group();
    group.frustumCulled = false;

    // 1. Than ten (gop than tre + dau la + 3 canh long vu)
    const bodyMat = _bodyMatBase.clone();
    bodyMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    bodyMat.uniforms.uGlow.value.copy(ctx.palette.glow);

    const arrowMesh = new THREE.Mesh(_arrowGeo, bodyMat);
    arrowMesh.frustumCulled = false;
    arrowMesh.scale.setScalar(r);
    group.add(arrowMesh);

    // 2. Quang sang dau ten (chi mid/high de muc low toi da 3 draw call)
    let haloMat = null;
    let haloMesh = null;
    if (useHalo) {
      haloMat = _haloMatBase.clone();
      haloMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
      haloMat.uniforms.uGlow.value.copy(ctx.palette.glow);
      haloMesh = new THREE.Mesh(_haloGeo, haloMat);
      haloMesh.frustumCulled = false;
      haloMesh.scale.setScalar(r * 1.9);
      faceFixedCamera(haloMesh, 0);
      group.add(haloMesh);
    }

    // 3. Vet sang duoi (xoay mat phang ve phia camera co dinh)
    const trailMat = _trailMatBase.clone();
    trailMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    trailMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    if (ctx.palette.dark) trailMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const elemMap = { kim: 0, moc: 1, thuy: 2, hoa: 3, tho: 4 };
    trailMat.uniforms.uElement.value = elemMap[ctx.element] !== undefined ? elemMap[ctx.element] : 0;

    const trailMesh = new THREE.Mesh(_trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    group.add(trailMesh);

    // 4. Hat sang (roi doc duong bay khi burst, bung nhe roi xuong dat khi fade)
    const pPositions = new Float32Array(maxParticles * 3);
    const pSizes = new Float32Array(maxParticles);
    const pAlphas = new Float32Array(maxParticles);

    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(pPositions, 3);
    const sizeAttr = new THREE.BufferAttribute(pSizes, 1);
    const alphaAttr = new THREE.BufferAttribute(pAlphas, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    pGeo.setAttribute('position', posAttr);
    pGeo.setAttribute('aSize', sizeAttr);
    pGeo.setAttribute('aAlpha', alphaAttr);

    const pMat = _particleMatBase.clone();
    pMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    pMat.uniforms.uGlow.value.copy(ctx.palette.glow);

    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    group.add(points);

    // Trang thai tung hat
    const pVx = new Float32Array(maxParticles);
    const pVy = new Float32Array(maxParticles);
    const pVz = new Float32Array(maxParticles);
    const pAge = new Float32Array(maxParticles);
    const pLife = new Float32Array(maxParticles);
    const pBaseSize = new Float32Array(maxParticles);
    const pGravity = new Float32Array(maxParticles);
    const pActive = new Uint8Array(maxParticles);
    let pCursor = 0;

    // Trang thai nhip
    let curPhase = 'charge';
    let chargeMs = 0;
    let burstStarted = false;
    let fadeStarted = false;
    let fadeMs = 0;
    let flownDist = 0;
    let spawnDistAccum = 0;
    let trailLenAtFade = 0;
    let totalTimeSec = 0;
    let disposed = false;

    const arrowLen = 6.0 * r;
    const maxTrailLen = (opts.maxTrailMult || 22.0) * r;
    const trailWidth = (opts.trailWidthMult || 1.1) * r;
    const trailOpacity = opts.trailOpacity || 0.78;
    const trailFadeRatio = opts.trailFadeRatio || 0.55;
    const chargeHaloMax = opts.chargeHaloMax || 0.55;
    const chargeHaloScaleMin = opts.chargeHaloScaleMin || 1.2;
    const chargeHaloScaleSpan = opts.chargeHaloScaleSpan || 0.8;
    const chargeTipBoost = opts.chargeTipBoost || 1.0;
    const burstHaloOpacity = opts.burstHaloOpacity || 0.52;
    const spawnDistStep = quality === 'low' ? 1.5 : (quality === 'mid' ? 0.95 : 0.6);

    ctx.scene.add(group);

    function spawnParticle(x, y, z, vx, vy, vz, lifeSec, cssSize, gravity) {
      const idx = pCursor;
      pCursor = (pCursor + 1) % maxParticles;
      const i3 = idx * 3;
      pPositions[i3] = x;
      pPositions[i3 + 1] = y;
      pPositions[i3 + 2] = z;
      pVx[idx] = vx;
      pVy[idx] = vy;
      pVz[idx] = vz;
      pAge[idx] = 0;
      pLife[idx] = lifeSec;
      pBaseSize[idx] = cssSize;
      pGravity[idx] = gravity;
      pActive[idx] = 1;
      pSizes[idx] = cssSize;
      pAlphas[idx] = 0.88;
    }

    function computeDir() {
      _dir.copy(ctx.direction);
      if (_dir.lengthSq() < 0.0001) {
        _dir.set(0, 0, 1);
      } else {
        _dir.normalize();
      }
    }

    function updateArrowTransform() {
      computeDir();

      // Xoay than ten sao cho +Z trung _dir
      _q.setFromUnitVectors(AXIS_Z, _dir);
      arrowMesh.position.copy(ctx.origin);
      arrowMesh.quaternion.copy(_q);

      if (haloMesh) {
        haloMesh.position.set(
          ctx.origin.x - _dir.x * (0.45 * r),
          ctx.origin.y - _dir.y * (0.45 * r),
          ctx.origin.z - _dir.z * (0.45 * r)
        );
      }
    }

    function updateTrailTransform(length, tailRatio) {
      if (length <= 0.01) {
        trailMesh.visible = false;
        return;
      }
      trailMesh.visible = true;

      // _back huong ve sau mui ten (-_dir)
      _back.copy(_dir).negate();
      // _side vuong goc voi _back va CAM_DIR de mat phang luon huong ve camera
      _side.crossVectors(CAM_DIR, _back);
      if (_side.lengthSq() < 0.0001) {
        _side.copy(FALLBACK_SIDE);
      } else {
        _side.normalize();
      }
      _up.crossVectors(_back, _side).normalize();

      // Gan ma tran xoay: X = _side, Y = _up, Z = _back
      _m4.makeBasis(_side, _up, _back);
      trailMesh.quaternion.setFromRotationMatrix(_m4);
      trailMesh.position.copy(ctx.origin);
      trailMesh.scale.set(trailWidth, 1, length);
      trailMat.uniforms.uTailRatio.value = tailRatio;
    }

    function updateParticles(dt) {
      let anyUpdated = false;
      for (let i = 0; i < maxParticles; i++) {
        if (!pActive[i]) continue;
        anyUpdated = true;
        pAge[i] += dt;
        const life = pLife[i];
        if (pAge[i] >= life) {
          pActive[i] = 0;
          pAlphas[i] = 0;
          pSizes[i] = 0;
          continue;
        }
        const i3 = i * 3;
        pVy[i] -= pGravity[i] * dt;
        pPositions[i3] += pVx[i] * dt;
        pPositions[i3 + 1] += pVy[i] * dt;
        pPositions[i3 + 2] += pVz[i] * dt;

        // Cham dat y = 0.04
        if (pPositions[i3 + 1] < 0.04) {
          pPositions[i3 + 1] = 0.04;
          pVy[i] = 0;
          pVx[i] *= 0.82;
          pVz[i] *= 0.82;
        }

        const t = pAge[i] / life;
        pAlphas[i] = (1.0 - t) * (1.0 - t) * 0.88;
        pSizes[i] = pBaseSize[i] * (1.0 - t * 0.65);
      }
      if (anyUpdated) {
        posAttr.needsUpdate = true;
        sizeAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;
      }
    }

    function triggerFadeBurstParticles() {
      // Tinh lai _dir cho chinh mui ten nay truoc khi sinh hat
      computeDir();
      const count = quality === 'low' ? 5 : (quality === 'mid' ? 7 : 10);
      const fadeSec = fadeDur * 0.001;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const spd = (0.7 + Math.random() * 1.1) * (r / 0.15);
        const vx = Math.cos(ang) * spd - _dir.x * 0.6;
        const vz = Math.sin(ang) * spd - _dir.z * 0.6;
        const vy = 0.6 + Math.random() * 1.2;
        const backOff = Math.random() * (2.5 * r);
        const px = ctx.origin.x - _dir.x * backOff;
        const py = Math.max(0.08, ctx.origin.y - _dir.y * backOff);
        const pz = ctx.origin.z - _dir.z * backOff;
        // Roi nhanh xuong dat (y = 0.04) va tat truoc khi het nhip fade
        const lifeSec = fadeSec * (0.68 + Math.random() * 0.24);
        // Kich thuoc 3.4..5.0 diem CSS luc moi sinh
        const cssSize = 3.4 + Math.random() * 1.6;
        spawnParticle(px, py, pz, vx, vy, vz, lifeSec, cssSize, 18.0);
      }
      posAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    }

    return {
      onPhase(phase) {
        if (disposed) return;
        if (phase === 'charge') {
          curPhase = 'charge';
          chargeMs = 0;
          prevOrigin.copy(ctx.origin);
          return;
        }
        if (phase === 'burst') {
          // Bo qua neu onPhase('burst') bi goi lai
          if (burstStarted || fadeStarted) return;
          burstStarted = true;
          curPhase = 'burst';
          flownDist = 0;
          spawnDistAccum = 0;
          prevOrigin.copy(ctx.origin);
          return;
        }
        if (phase === 'fade') {
          if (fadeStarted) return;
          fadeStarted = true;
          curPhase = 'fade';
          fadeMs = 0;
          trailLenAtFade = Math.min(maxTrailLen, flownDist + arrowLen);
          bodyMat.depthWrite = false;
          updateArrowTransform();
          triggerFadeBurstParticles();
        }
      },

      update(dt) {
        if (disposed) return;
        const safeDt = dt > 0.1 ? 0.1 : (dt < 0 ? 0 : dt);
        totalTimeSec += safeDt;
        trailMat.uniforms.uTime.value = totalTimeSec;

        updateArrowTransform();

        if (curPhase === 'charge') {
          chargeMs += safeDt * 1000;
          const p = clamp01(chargeMs / chargeDur);
          const pGlow = opts.chargeEaseIn ? (p * p) : p;
          bodyMat.uniforms.uTipCharge.value = p * chargeTipBoost;
          bodyMat.uniforms.uAlpha.value = 1.0;
          if (haloMat) {
            haloMat.uniforms.uOpacity.value = pGlow * chargeHaloMax;
            haloMesh.scale.setScalar(r * (chargeHaloScaleMin + pGlow * chargeHaloScaleSpan));
          }
          trailMesh.visible = false;
          prevOrigin.copy(ctx.origin);
        } else if (curPhase === 'burst') {
          const stepDist = ctx.origin.distanceTo(prevOrigin);
          flownDist += stepDist;
          spawnDistAccum += stepDist;
          prevOrigin.copy(ctx.origin);

          bodyMat.uniforms.uTipCharge.value = chargeTipBoost;
          bodyMat.uniforms.uAlpha.value = 1.0;
          if (haloMat) {
            haloMat.uniforms.uOpacity.value = burstHaloOpacity;
            haloMesh.scale.setScalar(r * 1.9);
          }

          // Vet dai toi da maxTrailLen, khong dai hon quang duong da bay + chieu dai than ten
          const curTrailLen = Math.min(maxTrailLen, flownDist + arrowLen);
          const tailRatio = clamp01(arrowLen / Math.max(curTrailLen, 0.001));
          trailMat.uniforms.uOpacity.value = trailOpacity;
          updateTrailTransform(curTrailLen, tailRatio);

          // Vai hat sang nho roi lai doc duong bay (3.0..4.4 diem CSS luc moi sinh)
          if (spawnDistAccum >= spawnDistStep) {
            spawnDistAccum = 0;
            const spread = 0.35 * r;
            const px = ctx.origin.x - _dir.x * (5.6 * r) + (Math.random() - 0.5) * spread;
            const py = ctx.origin.y - _dir.y * (5.6 * r) + (Math.random() - 0.5) * spread;
            const pz = ctx.origin.z - _dir.z * (5.6 * r) + (Math.random() - 0.5) * spread;
            spawnParticle(
              px, py, pz,
              (Math.random() - 0.5) * 0.4,
              -0.15 - Math.random() * 0.25,
              (Math.random() - 0.5) * 0.4,
              0.24 + Math.random() * 0.14,
              3.0 + Math.random() * 1.4,
              2.2
            );
          }
        } else if (curPhase === 'fade') {
          fadeMs += safeDt * 1000;
          const pFade = clamp01(fadeMs / fadeDur);

          // Than ten tan nhanh trong 80 ms dau (tuong ung ~32% cua 250 ms)
          const bodyFadeDur = Math.min(80, fadeDur * 0.35);
          const pBody = clamp01(fadeMs / bodyFadeDur);
          const bodyAlpha = 1.0 - pBody;
          bodyMat.uniforms.uAlpha.value = bodyAlpha;
          bodyMat.uniforms.uTipCharge.value = bodyAlpha;
          arrowMesh.visible = bodyAlpha > 0.01;

          if (haloMat) {
            haloMat.uniforms.uOpacity.value = burstHaloOpacity * bodyAlpha;
            haloMesh.visible = bodyAlpha > 0.01;
          }

          // Vet co ve dau ten va tan muot trong nhip fade
          const pTrail = clamp01(fadeMs / (fadeDur * trailFadeRatio));
          const remainLen = trailLenAtFade * (1.0 - pTrail);
          const fadeTailRatio = clamp01((arrowLen * (1.0 - pTrail)) / Math.max(remainLen, 0.001));
          const trailFadeAlpha = (1.0 - pTrail) * (1.0 - pTrail * 0.35);
          trailMat.uniforms.uOpacity.value = trailOpacity * (opts.trailSmoothFade ? trailFadeAlpha : (1.0 - pTrail));
          updateTrailTransform(remainLen, fadeTailRatio);

          if (pFade >= 1.0) {
            arrowMesh.visible = false;
            trailMesh.visible = false;
            if (haloMesh) haloMesh.visible = false;
          }
        }

        updateParticles(safeDt);
      },

      isDone() {
        return fadeStarted && fadeMs >= fadeDur;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        ctx.scene.remove(group);
        bodyMat.dispose();
        if (haloMat) haloMat.dispose();
        trailMat.dispose();
        pMat.dispose();
        pGeo.dispose();
      }
    };
  }
};

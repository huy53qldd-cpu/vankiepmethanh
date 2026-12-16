// src/vfx/effects/quai_xuat_hien.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const COLOR_SMOKE_CORE = new THREE.Color(0x0d1b1e);
const COLOR_SMOKE_EDGE = new THREE.Color(0x25474a);
const COLOR_SMOKE_TOP = new THREE.Color(0x4fc9a8);
const COLOR_GHOST_GREEN = new THREE.Color(0x7affb2);
const COLOR_GHOST_CORE = new THREE.Color(0xd8ffe8);

const BUDGET = { low: 15, mid: 40, high: 100 };

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _rollQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);

let _shared = null;

function initShared() {
  if (_shared) return _shared;

  // Dia khoi xoan 3 nhanh tren mat dat (NormalBlending)
  const groundGeo = new THREE.PlaneGeometry(2, 2);
  groundGeo.rotateX(-Math.PI * 0.5);

  const groundSwirlMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uDarkColor: { value: COLOR_SMOKE_CORE.clone() },
      uMidColor: { value: COLOR_SMOKE_EDGE.clone() },
      uGhostColor: { value: COLOR_SMOKE_TOP.clone() },
      uTime: { value: 0 },
      uDensity: { value: 0 },
      uGreenGlow: { value: 0 },
      uOpacity: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uDarkColor;',
      'uniform vec3 uMidColor;',
      'uniform vec3 uGhostColor;',
      'uniform float uTime;',
      'uniform float uDensity;',
      'uniform float uGreenGlow;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'float hash(vec2 p) {',
      '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
      '}',
      'float noise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
      '}',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  if (r > 1.0) discard;',
      '  float ang = atan(p.y, p.x);',
      '  float spiralPhase = ang * 3.0 + r * 6.5 - uTime * 5.2;',
      '  float arms = 0.5 + 0.5 * sin(spiralPhase);',
      '  arms = smoothstep(0.15, 0.85, arms);',
      '  vec2 nCoord = vec2(cos(ang - r * 2.2 - uTime * 1.2), sin(ang - r * 2.2 - uTime * 1.2)) * (r * 3.2);',
      '  float n = noise(nCoord) * 0.65 + noise(nCoord * 2.2 + uTime * 0.7) * 0.35;',
      '  float outerFade = 1.0 - smoothstep(0.35, 0.96, r);',
      '  float coreDisk = 1.0 - smoothstep(0.0, 0.55, r);',
      '  float body = clamp(coreDisk * 0.75 + arms * outerFade * 0.85 + n * outerFade * 0.4, 0.0, 1.0);',
      '  vec3 col = mix(uDarkColor, uMidColor, clamp(r * 0.7 + n * 0.3, 0.0, 1.0));',
      '  float thinCore = (1.0 - smoothstep(0.0, 0.28, r)) * uGreenGlow;',
      '  col = mix(col, uGhostColor, thinCore * 0.7);',
      '  float a = body * (0.45 + 0.55 * uDensity) * uOpacity * 0.85;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // Loi loe luc nhat rat ngan o tam (AdditiveBlending)
  const coreGeo = new THREE.PlaneGeometry(1, 1);
  const coreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_GHOST_CORE.clone() },
      uGhostColor: { value: COLOR_GHOST_GREEN.clone() },
      uOpacity: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uGhostColor;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  vec2 q = vec2(p.x * 1.4, p.y * 0.85);',
      '  float r = length(q);',
      '  float outer = 1.0 - smoothstep(0.05, 0.92, r);',
      '  float inner = 1.0 - smoothstep(0.0, 0.42, r);',
      '  vec3 col = mix(uGhostColor, uCoreColor, inner * 0.9);',
      '  float a = (outer * outer * 0.7 + inner * 0.5) * uOpacity;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // Cum khoi mem quad: falloff tron nhan value-noise 3 tang, KHONG dung atan
  const puffGeo = new THREE.PlaneGeometry(1, 1);
  const puffMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uCoreColor: { value: COLOR_SMOKE_CORE.clone() },
      uEdgeColor: { value: COLOR_SMOKE_EDGE.clone() },
      uTopColor: { value: COLOR_SMOKE_TOP.clone() },
      uTime: { value: 0 }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'attribute float aSeed;',
      'attribute float aHeightMix;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying float vSeed;',
      'varying float vHeightMix;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aAlpha;',
      '  vSeed = aSeed;',
      '  vHeightMix = aHeightMix;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uEdgeColor;',
      'uniform vec3 uTopColor;',
      'uniform float uTime;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying float vSeed;',
      'varying float vHeightMix;',
      'float hash(vec2 p) {',
      '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
      '}',
      'float vnoise(vec2 p) {',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
      '}',
      'float fbm3(vec2 p) {',
      '  float v = 0.0;',
      '  v += vnoise(p) * 0.55;',
      '  v += vnoise(p * 2.03 + vec2(13.7, 7.3)) * 0.30;',
      '  v += vnoise(p * 4.07 + vec2(5.1, 19.2)) * 0.15;',
      '  return v;',
      '}',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float radial = 1.0 - smoothstep(0.0, 0.94, r);',
      '  if (radial <= 0.001) discard;',
      '  vec2 seedOff = vec2(vSeed * 17.3, fract(vSeed * 31.7) * 23.1);',
      '  vec2 nUv = vUv * 2.6 + seedOff + vec2(uTime * 0.25, -uTime * 0.45);',
      '  float n = fbm3(nUv);',
      '  float cloud = radial * smoothstep(0.18, 0.88, n * 0.85 + radial * 0.35);',
      '  vec3 col = mix(uCoreColor, uEdgeColor, smoothstep(0.15, 0.85, r));',
      '  float topMask = smoothstep(0.35, 0.95, vUv.y) * vHeightMix;',
      '  col = mix(col, uTopColor, topMask * 0.48);',
      '  float a = cloud * vAlpha;',
      '  if (a < 0.005) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // Hai dom mat xanh + dom luc nhat ma mi (InstancedMesh, AdditiveBlending)
  const sparkGeo = new THREE.PlaneGeometry(1, 1);
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_GHOST_CORE.clone() },
      uGhostColor: { value: COLOR_GHOST_GREEN.clone() }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aAlpha;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uGhostColor;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float mask = 1.0 - smoothstep(0.05, 0.95, r);',
      '  float core = 1.0 - smoothstep(0.0, 0.45, r);',
      '  vec3 col = mix(uGhostColor, uCoreColor, core * 0.88);',
      '  float a = mask * mask * vAlpha;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  const tempObj = new THREE.Object3D();
  faceFixedCamera(tempObj, 0);
  _camQuat.copy(tempObj.quaternion);

  _shared = {
    groundGeo,
    groundSwirlMat,
    coreGeo,
    coreMat,
    puffGeo,
    puffMat,
    sparkGeo,
    sparkMat
  };
  return _shared;
}

export default {
  id: 'quai_xuat_hien',
  budget: BUDGET,

  create(ctx) {
    const shared = initShared();
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const totalBudget = BUDGET[quality] || BUDGET.mid;

    const sparkCount = Math.max(2, Math.floor(totalBudget * 0.14));
    const puffCount = Math.max(12, totalBudget - sparkCount);

    const radius = ctx.radius > 0 ? ctx.radius : 1.0;
    const timing = ctx.timing || { charge: 400, burst: 200, fade: 300 };
    const chargeSec = Math.max(0.05, timing.charge / 1000);
    const burstSec = Math.max(0.05, timing.burst / 1000);
    const fadeSec = Math.max(0.05, timing.fade / 1000);
    const totalSec = chargeSec + burstSec + fadeSec;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Dia khoi xoan mat dat
    const groundMat = shared.groundSwirlMat.clone();
    const groundMesh = new THREE.Mesh(shared.groundGeo, groundMat);
    groundMesh.position.y = 0.035;
    groundMesh.scale.set(radius * 1.5, 1, radius * 1.5);
    groundMesh.renderOrder = 22;
    root.add(groundMesh);

    // 2. Loi loe luc nhat
    const coreMat = shared.coreMat.clone();
    const coreMesh = new THREE.Mesh(shared.coreGeo, coreMat);
    coreMesh.position.set(0, 0.9, 0);
    faceFixedCamera(coreMesh, 0);
    coreMesh.scale.set(radius * 0.72, 1.3, 1);
    coreMesh.renderOrder = 27;
    coreMesh.visible = false;
    root.add(coreMesh);

    // 3. Cum khoi mem chong lop (InstancedMesh, NormalBlending)
    const puffGeo = shared.puffGeo.clone();
    const puffAlpha = new Float32Array(puffCount);
    const puffSeed = new Float32Array(puffCount);
    const puffHeightMix = new Float32Array(puffCount);
    puffGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(puffAlpha, 1));
    puffGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(puffSeed, 1));
    puffGeo.setAttribute('aHeightMix', new THREE.InstancedBufferAttribute(puffHeightMix, 1));

    const puffMat = shared.puffMat.clone();
    const puffMesh = new THREE.InstancedMesh(puffGeo, puffMat, puffCount);
    puffMesh.frustumCulled = false;
    puffMesh.renderOrder = 25;
    root.add(puffMesh);

    const sAng = new Float32Array(puffCount);
    const sStartR = new Float32Array(puffCount);
    const sColR = new Float32Array(puffCount);
    const sColY = new Float32Array(puffCount);
    const sBurstX = new Float32Array(puffCount);
    const sBurstZ = new Float32Array(puffCount);
    const sSize = new Float32Array(puffCount);
    const sBaseAlpha = new Float32Array(puffCount);
    const sRoll = new Float32Array(puffCount);
    const sRollSpd = new Float32Array(puffCount);
    const sx = new Float32Array(puffCount);
    const sy = new Float32Array(puffCount);
    const sz = new Float32Array(puffCount);

    const swirlTotal = 2.1;
    const camSideCount = Math.ceil(puffCount * 0.38);

    for (let i = 0; i < puffCount; i++) {
      let ang = 0;
      let radialFrac = 0;
      let colY = 0;

      if (i < camSideCount) {
        // It nhat 1/3 so cum nam o do cao 0.8 - 1.6 m va phia camera (+X +Z) luc cuoi charge
        const camDirAng = Math.PI * 0.25 + (Math.random() - 0.5) * 1.45;
        ang = camDirAng - swirlTotal;
        radialFrac = Math.random();
        sColR[i] = radius * (0.22 + radialFrac * 0.98);
        colY = 0.8 + Math.random() * 0.85;
      } else {
        const idx = i - camSideCount;
        const rest = Math.max(1, puffCount - camSideCount);
        ang = (idx / rest) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        radialFrac = Math.pow(Math.random(), 0.78);
        sColR[i] = radius * (0.08 + radialFrac * 1.12);
        const hFrac = Math.pow(Math.random(), 0.95);
        colY = 0.24 + hFrac * 1.56;
      }

      sAng[i] = ang;
      sStartR[i] = radius * (1.25 + Math.random() * 0.65);
      sColY[i] = colY;
      puffHeightMix[i] = Math.min(1, Math.max(0, (colY - 0.35) / 1.35));

      const outSpd = radius * (2.6 + Math.random() * 2.2);
      sBurstX[i] = Math.cos(ang + swirlTotal) * outSpd;
      sBurstZ[i] = Math.sin(ang + swirlTotal) * outSpd;

      // Co cum tang 1.3 lan
      sSize[i] = (0.5 + (1 - radialFrac * 0.45) * (0.4 + Math.random() * 0.6)) * 1.3;

      // Alpha moi cum 0.5 - 0.65
      const centerWeight = (1 - radialFrac * 0.35) * (1 - Math.min(1, colY / 1.8) * 0.2);
      sBaseAlpha[i] = 0.5 + 0.15 * Math.max(0, Math.min(1, centerWeight));

      puffSeed[i] = Math.random();
      sRoll[i] = Math.random() * Math.PI * 2;
      sRollSpd[i] = (Math.random() - 0.5) * 1.6;

      sx[i] = Math.cos(ang) * sStartR[i];
      sy[i] = 0.15;
      sz[i] = Math.sin(ang) * sStartR[i];
      puffAlpha[i] = 0;

      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      puffMesh.setMatrixAt(i, _dummy.matrix);
    }
    puffMesh.instanceMatrix.needsUpdate = true;
    puffGeo.attributes.aSeed.needsUpdate = true;
    puffGeo.attributes.aHeightMix.needsUpdate = true;

    // 4. Hai dom mat xanh + dom luc nhat
    const sparkGeo = shared.sparkGeo.clone();
    const sparkAlpha = new Float32Array(sparkCount);
    sparkGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(sparkAlpha, 1));

    const sparkMat = shared.sparkMat.clone();
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparkMesh.frustumCulled = false;
    sparkMesh.renderOrder = 28;
    root.add(sparkMesh);

    const kx = new Float32Array(sparkCount);
    const ky = new Float32Array(sparkCount);
    const kz = new Float32Array(sparkCount);
    const kvx = new Float32Array(sparkCount);
    const kvy = new Float32Array(sparkCount);
    const kvz = new Float32Array(sparkCount);
    const kSize = new Float32Array(sparkCount);
    const kAge = new Float32Array(sparkCount);
    const kLife = new Float32Array(sparkCount);

    // Dat san vi tri hai dom mat xanh (to gap 1.5 lan = 0.27 m)
    for (let i = 0; i < 2 && i < sparkCount; i++) {
      const side = i === 0 ? -1 : 1;
      kx[i] = 0.34 + side * 0.17;
      kz[i] = 0.34 - side * 0.17;
      ky[i] = 1.12;
      kSize[i] = 0.27;
    }

    for (let i = 0; i < sparkCount; i++) {
      sparkAlpha[i] = 0;
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    const eyeStartSec = Math.min(0.25, chargeSec * 0.625);

    let elapsed = 0;
    let burstStarted = false;
    let burstAge = 0;
    let fadeStarted = false;
    let fadeAge = 0;
    let done = false;

    function spawnBurstSparks() {
      const sparkAvail = burstSec + fadeSec * 0.7;
      for (let i = 2; i < sparkCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = radius * (0.08 + Math.random() * 0.35);
        kx[i] = Math.cos(ang) * r;
        kz[i] = Math.sin(ang) * r;
        ky[i] = 0.35 + Math.random() * 0.75;

        const outSpd = radius * (0.4 + Math.random() * 0.8);
        kvx[i] = Math.cos(ang) * outSpd;
        kvz[i] = Math.sin(ang) * outSpd;
        kvy[i] = 1.2 + Math.random() * 1.4;

        kSize[i] = 0.10 + Math.random() * 0.08;
        kAge[i] = 0;
        kLife[i] = Math.max(0.15, sparkAvail * (0.5 + Math.random() * 0.45));
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          burstStarted = true;
          burstAge = 0;
          coreMesh.visible = true;
          spawnBurstSparks();
        } else if (phase === 'fade') {
          fadeStarted = true;
          fadeAge = 0;
        }
      },

      update(dt, phase, tMs) {
        elapsed += dt;
        const tSec = tMs / 1000;

        // 1. Dia khoi mat dat
        groundMat.uniforms.uTime.value = elapsed;
        if (phase === 'charge') {
          const p = Math.min(1, tSec / chargeSec);
          const sc = radius * (1.55 - p * 0.15);
          groundMesh.scale.set(sc, 1, sc);
          groundMat.uniforms.uDensity.value = p;
          groundMat.uniforms.uGreenGlow.value = 0.25 + p * 0.6;
          groundMat.uniforms.uOpacity.value = Math.min(1, 0.35 + p * 0.65);
        } else if (phase === 'burst') {
          const p = Math.min(1, Math.max(0, (tSec - chargeSec) / burstSec));
          const sc = radius * (1.4 + p * 0.35);
          groundMesh.scale.set(sc, 1, sc);
          groundMat.uniforms.uDensity.value = 1.0 - p * 0.2;
          groundMat.uniforms.uGreenGlow.value = (1 - p) * 0.85;
          groundMat.uniforms.uOpacity.value = 0.92 * (1 - p * 0.15);
        } else {
          const p = Math.min(1, Math.max(0, (tSec - chargeSec - burstSec) / fadeSec));
          const sc = radius * (1.75 + p * 0.6);
          groundMesh.scale.set(sc, 1, sc);
          groundMat.uniforms.uDensity.value = 0.8 * (1 - p);
          groundMat.uniforms.uGreenGlow.value = 0;
          groundMat.uniforms.uOpacity.value = 0.78 * Math.pow(1 - p, 1.4);
        }

        // 2. Cum khoi mem chong lop (chay suot charge -> burst -> fade)
        puffMat.uniforms.uTime.value = elapsed;
        if (phase === 'charge') {
          const p = Math.min(1, tSec / chargeSec);
          const easeIn = 1 - Math.pow(1 - p, 2.0);
          const swirlAngle = p * swirlTotal;

          for (let i = 0; i < puffCount; i++) {
            const ang = sAng[i] + swirlAngle;
            const curR = sStartR[i] + (sColR[i] - sStartR[i]) * easeIn;
            sx[i] = Math.cos(ang) * curR;
            sz[i] = Math.sin(ang) * curR;
            sy[i] = 0.14 + (sColY[i] - 0.14) * easeIn;
            sRoll[i] += sRollSpd[i] * dt;

            const outSpd = radius * (2.4 + (i % 5) * 0.45);
            sBurstX[i] = Math.cos(ang) * outSpd;
            sBurstZ[i] = Math.sin(ang) * outSpd;

            const fadeIn = Math.min(1, p * 2.2);
            puffAlpha[i] = sBaseAlpha[i] * fadeIn;

            const sc = sSize[i] * (0.58 + easeIn * 0.42);
            _dummy.position.set(sx[i], sy[i], sz[i]);
            _rollQuat.setFromAxisAngle(_zAxis, sRoll[i]);
            _dummy.quaternion.copy(_camQuat).multiply(_rollQuat);
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            puffMesh.setMatrixAt(i, _dummy.matrix);
          }
          puffMesh.instanceMatrix.needsUpdate = true;
          puffGeo.attributes.aAlpha.needsUpdate = true;
        } else {
          if (fadeStarted) {
            fadeAge += dt;
          }
          const fP = fadeStarted ? Math.min(1, fadeAge / fadeSec) : 0;
          const outDrag = fadeStarted ? Math.exp(-dt * 2.6) : Math.exp(-dt * 1.2);

          for (let i = 0; i < puffCount; i++) {
            sBurstX[i] *= outDrag;
            sBurstZ[i] *= outDrag;
            sx[i] += sBurstX[i] * dt;
            sz[i] += sBurstZ[i] * dt;
            sy[i] += (0.26 - sy[i]) * Math.min(1, dt * 5.2);
            sRoll[i] += sRollSpd[i] * dt;

            let a = sBaseAlpha[i];
            if (fadeStarted) {
              a *= Math.pow(Math.max(0, 1 - fP), 1.65);
            }
            puffAlpha[i] = a;

            const grow = fadeStarted ? (1.12 + fP * 0.38) : (1.0 + Math.min(1, burstAge / burstSec) * 0.12);
            const sc = sSize[i] * grow;
            _dummy.position.set(sx[i], sy[i], sz[i]);
            _rollQuat.setFromAxisAngle(_zAxis, sRoll[i]);
            _dummy.quaternion.copy(_camQuat).multiply(_rollQuat);
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            puffMesh.setMatrixAt(i, _dummy.matrix);
          }
          puffMesh.instanceMatrix.needsUpdate = true;
          puffGeo.attributes.aAlpha.needsUpdate = true;
        }

        // 3. Hai dom mat xanh: sang len trong khoi tu 250 ms, tat khi khoi bung
        let sparkDirty = false;
        const eyeCount = Math.min(2, sparkCount);
        for (let i = 0; i < eyeCount; i++) {
          let eyeA = 0;
          if (!burstStarted) {
            if (tSec >= eyeStartSec) {
              eyeA = Math.min(1, (tSec - eyeStartSec) / 0.09) * 0.98;
            }
          } else {
            // Tat nhanh khi khoi bung
            eyeA = Math.max(0, 1 - burstAge / 0.06) * 0.98;
          }
          sparkAlpha[i] = eyeA;
          if (eyeA > 0.005) {
            _dummy.position.set(kx[i], ky[i], kz[i]);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(kSize[i], kSize[i], kSize[i]);
            _dummy.updateMatrix();
            sparkMesh.setMatrixAt(i, _dummy.matrix);
          } else {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.set(0.001, 0.001, 0.001);
            _dummy.updateMatrix();
            sparkMesh.setMatrixAt(i, _dummy.matrix);
          }
          sparkDirty = true;
        }

        // 4. Loi loe luc + dom luc phu khi burst
        if (burstStarted) {
          burstAge += dt;
          const bP = Math.min(1, burstAge / burstSec);

          if (bP < 0.85) {
            const flash = Math.sin((bP / 0.85) * Math.PI);
            coreMat.uniforms.uOpacity.value = flash * 0.85;
            const cScale = 0.75 + flash * 0.4;
            coreMesh.scale.set(radius * 0.7 * cScale, 1.3 * cScale, 1);
          } else {
            coreMesh.visible = false;
          }

          for (let i = 2; i < sparkCount; i++) {
            kAge[i] += dt;
            const u = kAge[i] / kLife[i];
            if (u >= 1) {
              sparkAlpha[i] = 0;
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
              _dummy.updateMatrix();
              sparkMesh.setMatrixAt(i, _dummy.matrix);
              sparkDirty = true;
              continue;
            }
            kx[i] += kvx[i] * dt;
            ky[i] += kvy[i] * dt;
            kz[i] += kvz[i] * dt;
            kvy[i] *= Math.exp(-dt * 2.2);

            sparkAlpha[i] = Math.pow(1 - u, 1.4) * 0.95;
            const sc = kSize[i] * (1 - u * 0.45);
            _dummy.position.set(kx[i], ky[i], kz[i]);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            sparkMesh.setMatrixAt(i, _dummy.matrix);
            sparkDirty = true;
          }
        }

        if (sparkDirty) {
          sparkMesh.instanceMatrix.needsUpdate = true;
          sparkGeo.attributes.aAlpha.needsUpdate = true;
        }

        if (tSec >= totalSec) {
          done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(root); if (sparkMesh) sparkMesh.dispose(); if (puffMesh) puffMesh.dispose();
        groundMat.dispose();
        coreMat.dispose();
        puffMat.dispose();
        puffGeo.dispose();
        sparkMat.dispose();
        sparkGeo.dispose();
      }
    };
  }
};

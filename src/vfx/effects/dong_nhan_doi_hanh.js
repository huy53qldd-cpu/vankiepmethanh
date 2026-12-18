// src/vfx/effects/dong_nhan_doi_hanh.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createVongNo } from './_khoi/vong_no.js';

const SHELL_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vViewDir;',
  'varying float vHeight;',
  'void main() {',
  '  vUv = uv;',
  '  vHeight = clamp(position.y + 0.5, 0.0, 1.0);',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vViewDir = normalize(-mvPos.xyz);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const SHELL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uRise;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'varying vec3 vViewDir;',
  'varying float vHeight;',
  'float crackPattern(vec2 uv, float t) {',
  '  float a = sin(uv.x * 22.0 + sin(uv.y * 14.0 - t * 2.2) * 1.6);',
  '  float b = sin(uv.y * 18.0 - uv.x * 11.0 + t * 1.4);',
  '  float ridge = 1.0 - abs(a * 0.55 + b * 0.45);',
  '  return pow(clamp(ridge, 0.0, 1.0), 4.5);',
  '}',
  'void main() {',
  '  float wave = sin(vUv.x * 18.8495 + uTime * 3.0) * 0.032;',
  '  float limit = uRise + wave;',
  '  if (vHeight > limit + 0.08) discard;',
  '  float bodyMask = 1.0 - smoothstep(limit - 0.05, limit + 0.04, vHeight);',
  '  float edgeBand = 1.0 - smoothstep(0.0, 0.07, abs(vHeight - limit));',
  '  float cracks = crackPattern(vUv, uTime);',
  '  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.3);',
  '  // Vỏ đá hắc diện thạch đen sẫm rạn gân nham thạch (tương phản tối sắc nét, không vàng đục toàn khối)',
  '  vec3 darkCrust = vec3(0.035, 0.015, 0.01);',
  '  float veinMask = clamp(cracks * 1.15 + edgeBand * 0.95 + fresnel * 0.38, 0.0, 1.0);',
  '  vec3 magmaCol = mix(uSecondary, uPrimary, clamp(cracks * 0.9 + 0.25, 0.0, 1.0));',
  '  magmaCol = mix(magmaCol, uGlow, clamp(edgeBand * 0.9 + cracks * 0.35, 0.0, 1.0));',
  '  vec3 col = mix(darkCrust, magmaCol, veinMask);',
  '  float alpha = clamp((bodyMask * 0.68 + veinMask * 0.32) * uOpacity, 0.0, 0.94);',
  '  gl_FragColor = vec4(col * alpha, alpha * 0.82);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const HAZE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const HAZE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float yFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));',
  '  float w1 = sin(vUv.x * 25.1327 + vUv.y * 6.0 - uTime * 4.5);',
  '  float w2 = sin(vUv.x * 12.5663 - vUv.y * 9.0 - uTime * 3.2);',
  '  float ripple = smoothstep(0.15, 0.95, (w1 * 0.5 + w2 * 0.5) * 0.5 + 0.5);',
  '  float alpha = yFade * ripple * 0.42 * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow, ripple * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const EMBER_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0);',
  '  #endif',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const EMBER_FRAG = [
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 9.0);',
  '  float soft = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0);',
  '  float alpha = clamp(core * 0.62 + soft * 0.52, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.02) discard;',
  '  vec3 col = mix(vColor, vec3(1.0, 0.96, 0.85), core * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const HOOP_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const HOOP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float rune = step(0.32, fract(vUv.x * 14.0 - uTime * 1.6));',
  '  float streak = 0.55 + 0.45 * sin(vUv.x * 25.1327 + uTime * 8.0);',
  '  vec3 darkBronze = vec3(0.08, 0.03, 0.01);',
  '  vec3 col = mix(darkBronze, mix(uPrimary, uGlow, streak * 0.7), 0.38 + rune * 0.62);',
  '  float a = clamp((0.5 + rune * 0.5) * uOpacity, 0.0, 1.0);',
  '  gl_FragColor = vec4(col * a, a * 0.68);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedShellGeo = null;
let sharedHazeGeo = null;
let sharedQuadGeo = null;
let sharedHoopGeo = null;
let sharedShellMat = null;
let sharedHazeMat = null;
let sharedEmberMat = null;
let sharedHoopMat = null;

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _burstOrigin = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function ensureShared() {
  if (sharedShellGeo) return;

  // Sleek body-hugging unit capsule (radius 1.0, total height normalized to 1.0)
  sharedShellGeo = new THREE.CapsuleGeometry(1.0, 2.2, 8, 16);
  sharedShellGeo.scale(1.0, 1.0 / 4.2, 1.0);

  sharedHazeGeo = new THREE.CylinderGeometry(1.0, 0.85, 1.0, 16, 1, true);
  sharedQuadGeo = new THREE.PlaneGeometry(1, 1);

  sharedShellMat = new THREE.ShaderMaterial({
    vertexShader: SHELL_VERT,
    fragmentShader: SHELL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uSecondary: { value: new THREE.Color(0xd6311b) },
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uRise: { value: 0.0 },
      uTime: { value: 0.0 },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    side: THREE.DoubleSide
  });

  sharedHoopGeo = new THREE.TorusGeometry(1.16, 0.052, 8, 36);
  sharedHoopMat = new THREE.ShaderMaterial({
    vertexShader: HOOP_VERT,
    fragmentShader: HOOP_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uTime: { value: 0.0 },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedHazeMat = new THREE.ShaderMaterial({
    vertexShader: HAZE_VERT,
    fragmentShader: HAZE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uTime: { value: 0.0 },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedEmberMat = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERT,
    fragmentShader: EMBER_FRAG,
    uniforms: {
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  faceFixedCamera(_dummy, 0);
  _camQuat.copy(_dummy.quaternion);
}

const BUDGET = { low: 24, mid: 48, high: 84 };

export default {
  id: 'dong_nhan_doi_hanh',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 1.0;
    const range = ctx.range || 3.0;
    const palette = ctx.palette;
    const timing = ctx.timing || { charge: 1200, burst: 400, fade: 800 };

    const totalBudget = BUDGET[quality] || BUDGET.mid;
    const emberCount = Math.floor(totalBudget * 0.5);
    const burstParticles = totalBudget - emberCount;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Tight Molten Shell hugging boss torso (horizontal radius ~ 0.95 * radius)
    const shellMat = sharedShellMat.clone();
    shellMat.uniforms.uPrimary.value.copy(palette.primary);
    shellMat.uniforms.uSecondary.value.copy(palette.secondary);
    shellMat.uniforms.uGlow.value.copy(palette.glow);
    const shellMesh = new THREE.Mesh(sharedShellGeo, shellMat);
    shellMesh.position.set(0, range * 0.51, 0);
    shellMesh.scale.set(radius * 0.95, range * 1.02, radius * 0.95);
    shellMesh.renderOrder = 28;
    root.add(shellMesh);

    // 2. Rising Heat Haze
    const hazeMat = sharedHazeMat.clone();
    hazeMat.uniforms.uPrimary.value.copy(palette.primary);
    hazeMat.uniforms.uGlow.value.copy(palette.glow);
    const hazeMesh = new THREE.Mesh(sharedHazeGeo, hazeMat);
    hazeMesh.position.set(0, range * 0.58, 0);
    hazeMesh.scale.set(radius * 1.25, range * 1.15, radius * 1.25);
    hazeMesh.renderOrder = 27;
    root.add(hazeMesh);

    // 2b. Hai vong Phu Van Ngu Hanh 3D xoay nguoc chieu nhau quanh nguc Boss
    const hoopMat = sharedHoopMat.clone();
    hoopMat.uniforms.uPrimary.value.copy(palette.primary);
    hoopMat.uniforms.uGlow.value.copy(palette.glow);
    const hoopA = new THREE.Mesh(sharedHoopGeo, hoopMat);
    const hoopB = new THREE.Mesh(sharedHoopGeo, hoopMat);
    hoopA.renderOrder = 30;
    hoopB.renderOrder = 30;
    root.add(hoopA);
    root.add(hoopB);

    // 3. Inward-pulling (charge) -> Upward-rising (fade) Embers
    const emberMat = sharedEmberMat.clone();
    const emberMesh = new THREE.InstancedMesh(sharedQuadGeo, emberMat, emberCount);
    emberMesh.frustumCulled = false;
    emberMesh.renderOrder = 29;

    const eAngle = new Float32Array(emberCount);
    const eDist = new Float32Array(emberCount);
    const eHeight = new Float32Array(emberCount);
    const eSpeed = new Float32Array(emberCount);
    const eSize = new Float32Array(emberCount);
    const ePhase = new Float32Array(emberCount);

    for (let i = 0; i < emberCount; i++) {
      eAngle[i] = Math.random() * Math.PI * 2.0;
      eDist[i] = radius * (1.8 + Math.random() * 2.6);
      eHeight[i] = 0.15 + Math.random() * range * 0.95;
      eSpeed[i] = 0.7 + Math.random() * 0.8;
      eSize[i] = Math.max(0.07, radius * (0.07 + Math.random() * 0.08));
      ePhase[i] = Math.random();

      _tmpColor.copy(palette.primary).lerp(palette.glow, Math.random() * 0.6);
      emberMesh.setColorAt(i, _tmpColor);
    }
    if (emberMesh.instanceColor) {
      emberMesh.instanceColor.needsUpdate = true;
    }
    root.add(emberMesh);

    let vongNo = null;
    let curPhase = 'charge';
    let elapsed = 0;
    let burstElapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    const chargeSec = Math.max(0.05, timing.charge * 0.001);
    const burstSec = Math.max(0.05, timing.burst * 0.001);
    const fadeSec = Math.max(0.05, timing.fade * 0.001);

    return {
      onPhase(phase) {
        curPhase = phase;
        if (phase === 'burst') {
          burstElapsed = 0;
          _burstOrigin.set(ctx.origin.x, ctx.origin.y + range * 0.5, ctx.origin.z);
          vongNo = createVongNo(scene, {
            origin: _burstOrigin,
            radius: radius * 2.2,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 8,
            flashSize: radius * 0.92,
            ground: true,
            maxParticles: burstParticles,
            particleLife: (burstSec + fadeSec * 0.65),
            gravity: 4.5,
            quality: quality
          });
          return { shake: 0.5 };
        }
        if (phase === 'fade') {
          fadeElapsed = 0;
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (disposed) return;
        curPhase = phase;
        elapsed += dt;

        root.position.copy(ctx.origin);

        shellMat.uniforms.uTime.value = elapsed;
        hazeMat.uniforms.uTime.value = elapsed;
        hoopMat.uniforms.uTime.value = elapsed;

        if (curPhase === 'charge') {
          const p = Math.min(1.0, (tMs * 0.001) / chargeSec);
          shellMat.uniforms.uRise.value = p;
          shellMat.uniforms.uOpacity.value = Math.min(1.0, p * 4.0);
          hazeMat.uniforms.uOpacity.value = p * 0.72;
          emberMat.uniforms.uOpacity.value = Math.min(1.0, p * 3.0);

          hoopMat.uniforms.uOpacity.value = Math.min(1.0, p * 2.8);
          hoopA.position.set(0, range * (0.18 + 0.42 * p), 0);
          hoopA.rotation.set(1.16, elapsed * 2.8, 0.44);
          hoopA.scale.setScalar(radius * (1.28 - 0.16 * p));
          hoopB.position.set(0, range * (0.82 - 0.22 * p), 0);
          hoopB.rotation.set(1.98, -elapsed * 3.1, -0.44);
          hoopB.scale.setScalar(radius * (1.24 - 0.12 * p));

          for (let i = 0; i < emberCount; i++) {
            const cycle = (ePhase[i] + elapsed * eSpeed[i] / chargeSec) % 1.0;
            const r = eDist[i] * (1.0 - cycle * 0.78);
            const ang = eAngle[i] + cycle * 2.2;
            const y = eHeight[i] + cycle * 0.35;
            const sc = eSize[i] * Math.sin(cycle * Math.PI);

            _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc, 1);
            _dummy.updateMatrix();
            emberMesh.setMatrixAt(i, _dummy.matrix);
          }
          emberMesh.instanceMatrix.needsUpdate = true;
        } else if (curPhase === 'burst') {
          burstElapsed += dt;
          const bp = Math.min(1.0, burstElapsed / burstSec);
          shellMat.uniforms.uRise.value = 1.05;
          shellMat.uniforms.uOpacity.value = 1.0 - bp * 0.15;
          hazeMat.uniforms.uOpacity.value = 0.8 - bp * 0.3;

          const hoopExpand = 1.12 + bp * 1.45;
          hoopMat.uniforms.uOpacity.value = 1.0 - bp * 0.25;
          hoopA.position.set(0, range * 0.58, 0);
          hoopA.rotation.set(1.22, elapsed * 5.2, 0.46);
          hoopA.scale.setScalar(radius * hoopExpand);
          hoopB.position.set(0, range * 0.56, 0);
          hoopB.rotation.set(1.92, -elapsed * 5.6, -0.46);
          hoopB.scale.setScalar(radius * (hoopExpand * 0.96));

          for (let i = 0; i < emberCount; i++) {
            const r = radius * (0.8 + bp * 1.4) + (eDist[i] - radius * 1.8) * 0.25;
            const ang = eAngle[i] + elapsed * 1.2;
            const y = eHeight[i] + burstElapsed * (1.2 + eSpeed[i]);
            const sc = eSize[i];

            _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc, 1);
            _dummy.updateMatrix();
            emberMesh.setMatrixAt(i, _dummy.matrix);
          }
          emberMesh.instanceMatrix.needsUpdate = true;
        } else if (curPhase === 'fade') {
          fadeElapsed += dt;
          const fp = Math.min(1.0, fadeElapsed / fadeSec);
          const inv = 1.0 - fp;
          shellMat.uniforms.uOpacity.value = inv * inv;
          hazeMat.uniforms.uOpacity.value = inv * 0.55;
          emberMat.uniforms.uOpacity.value = inv;
          hoopMat.uniforms.uOpacity.value = Math.max(0, 0.75 * (1.0 - fp * 1.8));
          hoopA.scale.setScalar(radius * (2.57 + fp * 0.6));
          hoopB.scale.setScalar(radius * (2.48 + fp * 0.6));

          for (let i = 0; i < emberCount; i++) {
            const r = radius * (1.2 + fp * 0.8) + (eDist[i] - radius * 1.8) * 0.25;
            const ang = eAngle[i] + elapsed * 0.9;
            const y = eHeight[i] + (burstSec + fadeElapsed) * (1.4 + eSpeed[i]);
            const sc = eSize[i] * inv;

            _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc, 1);
            _dummy.updateMatrix();
            emberMesh.setMatrixAt(i, _dummy.matrix);
          }
          emberMesh.instanceMatrix.needsUpdate = true;

          if (fp >= 1.0) {
            done = true;
          }
        }

        if (vongNo) {
          // Punchy explosion: 0..0.85 during burst, 0.85..1.0 in first 30% of fade
          let vp = 0;
          let vOp = 1.0;
          if (curPhase === 'burst') {
            vp = Math.min(1.0, burstElapsed / burstSec) * 0.85;
          } else if (curPhase === 'fade') {
            const fp = Math.min(1.0, fadeElapsed / fadeSec);
            vp = 0.85 + Math.min(1.0, fp / 0.3) * 0.15;
            vOp = 1.0 - Math.min(1.0, fp / 0.65);
          }
          vongNo.setProgress(vp);
          vongNo.setOpacity(vOp);
          vongNo.update(dt);
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root); if (emberMesh) emberMesh.dispose();
        shellMat.dispose();
        hazeMat.dispose();
        emberMat.dispose();
        hoopMat.dispose();
        if (vongNo) {
          vongNo.dispose();
          vongNo = null;
        }
      }
    };
  }
};

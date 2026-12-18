// src/vfx/effects/dong_nhan_mua_dong.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createVongNo } from './_khoi/vong_no.js';

const DROP_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const DROP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float x = abs(vUv.x - 0.5) * 2.0;',
  '  float y = vUv.y;',
  '  // Wide bright molten head near bottom (y = 0.1), long glowing streak upward',
  '  vec2 headP = vec2((vUv.x - 0.5) * 1.9, (y - 0.1) * 6.0);',
  '  float head = exp(-dot(headP, headP) * 2.1);',
  '  float tailWidth = mix(0.82, 0.1, smoothstep(0.08, 1.0, y));',
  '  float tailX = 1.0 - smoothstep(0.0, tailWidth, x);',
  '  float tailY = smoothstep(0.02, 0.14, y) * (1.0 - smoothstep(0.35, 1.0, y));',
  '  float tail = tailX * tailY;',
  '  float coreLine = (1.0 - smoothstep(0.0, tailWidth * 0.45, x)) * tailY;',
  '  float alpha = clamp(head * 1.15 + tail * 0.95, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(head + coreLine * 0.75, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const PUDDLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const PUDDLE_FRAG = [
  'uniform vec3 uGlow;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uCool;',
  'uniform float uOpacity;',
  'uniform float uSeed;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float ang = atan(p.y, p.x) + uSeed;',
  '  // Organic irregular puddle edge',
  '  float lobe = 0.8 + 0.1 * sin(ang * 3.0 + uSeed) + 0.06 * sin(ang * 5.0 - uSeed * 1.7) + 0.04 * cos(ang * 7.0 + uSeed * 0.6);',
  '  float edgeMask = 1.0 - smoothstep(lobe - 0.12, lobe, r);',
  '  if (edgeMask < 0.01) discard;',
  '  float ripple = sin(r * 16.0 - ang * 2.0 + uSeed) * 0.5 + 0.5;',
  '  float rimFactor = smoothstep(lobe * 0.45, lobe, r);',
  '  float localCool = clamp(uCool * 1.08 + rimFactor * 0.3 - ripple * 0.1, 0.0, 1.0);',
  '  vec3 cHot = uGlow;',
  '  vec3 cOrange = uPrimary;',
  '  vec3 cDeepRed = uSecondary;',
  '  vec3 cCrust = vec3(0.14, 0.12, 0.11);',
  '  vec3 col = mix(cHot, cOrange, smoothstep(0.0, 0.32, localCool));',
  '  col = mix(col, cDeepRed, smoothstep(0.32, 0.66, localCool));',
  '  col = mix(col, cCrust, smoothstep(0.66, 0.96, localCool));',
  '  float sheen = pow(ripple, 5.0) * (1.0 - localCool * 0.65) * 0.4;',
  '  col += vec3(1.0, 0.88, 0.65) * sheen;',
  '  float alpha = edgeMask * uOpacity;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SPLASH_VERT = [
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

const SPLASH_FRAG = [
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 8.0);',
  '  float alpha = clamp(core + (1.0 - smoothstep(0.0, 1.0, r)) * 0.5, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(vColor, vec3(1.0, 0.95, 0.8), core * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SPEAR_CORE_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'void main() {',
  '  vUv = uv;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SPEAR_CORE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float hotTip = 1.0 - smoothstep(0.0, 0.65, vUv.y);',
  '  float flute = 0.55 + 0.45 * sin(vUv.x * 37.699);',
  '  vec3 darkSlag = vec3(0.11, 0.06, 0.03);',
  '  vec3 body = mix(darkSlag, uSecondary, flute * 0.75);',
  '  vec3 col = mix(body, mix(uPrimary, uGlow, hotTip), clamp(hotTip * 1.15 + 0.25, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SMOKE_SHROUD_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float yMask = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));',
  '  float wisp = 0.55 + 0.45 * sin(vUv.x * 25.1327 + vUv.y * 9.0);',
  '  float a = clamp(yMask * wisp * 0.62 * uOpacity, 0.0, 1.0);',
  '  if (a <= 0.008) discard;',
  '  vec3 soot = mix(vec3(0.07, 0.04, 0.03), uPrimary * 0.45, 1.0 - vUv.y);',
  '  gl_FragColor = vec4(soot, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const CRATER_RIM_FRAG = [
  'uniform vec3 uGlow;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uCool;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormal;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float topGlow = clamp(vNormal.y * 0.6 + 0.4, 0.0, 1.0);',
  '  float crack = step(0.45, fract(vUv.x * 12.0 + sin(vUv.y * 9.0) * 0.2));',
  '  vec3 crust = vec3(0.11, 0.08, 0.07);',
  '  vec3 molten = mix(uSecondary, mix(uPrimary, uGlow, topGlow * 0.7), 1.0 - uCool * 0.85);',
  '  vec3 col = mix(crust, molten, clamp((1.0 - uCool) * 0.75 + crack * (1.0 - uCool * 0.8), 0.0, 1.0));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedDropGeo = null;
let sharedSpearConeGeo = null;
let sharedShroudGeo = null;
let sharedCraterRimGeo = null;
let sharedPuddleGeo = null;
let sharedQuadGeo = null;
let sharedDropMat = null;
let sharedSpearMat = null;
let sharedShroudMat = null;
let sharedCraterRimMat = null;
let sharedPuddleMat = null;
let sharedSplashMat = null;

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _impactOrigin = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function ensureShared() {
  if (sharedDropGeo) return;

  sharedDropGeo = new THREE.PlaneGeometry(1, 1);
  sharedDropGeo.translate(0, 0.5, 0);

  // 3D Molten Bronze Meteor Spearhead pointing straight down (-Y)
  sharedSpearConeGeo = new THREE.ConeGeometry(0.42, 2.25, 8);
  sharedSpearConeGeo.rotateX(Math.PI);
  sharedSpearConeGeo.translate(0, 1.05, 0);

  sharedShroudGeo = new THREE.CylinderGeometry(0.56, 0.22, 3.4, 10, 1, true);
  sharedShroudGeo.translate(0, 1.85, 0);

  sharedCraterRimGeo = new THREE.TorusGeometry(0.92, 0.21, 8, 28);
  sharedCraterRimGeo.rotateX(Math.PI * 0.5);

  sharedPuddleGeo = new THREE.PlaneGeometry(2, 2);
  sharedQuadGeo = new THREE.PlaneGeometry(1, 1);

  sharedDropMat = new THREE.ShaderMaterial({
    vertexShader: DROP_VERT,
    fragmentShader: DROP_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });

  sharedSpearMat = new THREE.ShaderMaterial({
    vertexShader: SPEAR_CORE_VERT,
    fragmentShader: SPEAR_CORE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uSecondary: { value: new THREE.Color(0xb83314) },
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: true,
    blending: THREE.NormalBlending
  });

  sharedShroudMat = new THREE.ShaderMaterial({
    vertexShader: DROP_VERT,
    fragmentShader: SMOKE_SHROUD_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending
  });

  sharedCraterRimMat = new THREE.ShaderMaterial({
    vertexShader: SPEAR_CORE_VERT,
    fragmentShader: CRATER_RIM_FRAG,
    uniforms: {
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uSecondary: { value: new THREE.Color(0xd6311b) },
      uCool: { value: 0.0 },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  sharedPuddleMat = new THREE.ShaderMaterial({
    vertexShader: PUDDLE_VERT,
    fragmentShader: PUDDLE_FRAG,
    uniforms: {
      uGlow: { value: new THREE.Color(0xfff0c8) },
      uPrimary: { value: new THREE.Color(0xff7a2e) },
      uSecondary: { value: new THREE.Color(0xd6311b) },
      uCool: { value: 0.0 },
      uOpacity: { value: 0.0 },
      uSeed: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });

  sharedSplashMat = new THREE.ShaderMaterial({
    vertexShader: SPLASH_VERT,
    fragmentShader: SPLASH_FRAG,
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

const BUDGET = { low: 15, mid: 40, high: 100 };

export default {
  id: 'dong_nhan_mua_dong',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 1.5;
    const palette = ctx.palette;
    const timing = ctx.timing || { charge: 100, burst: 250, fade: 600 };
    const target = ctx.targetPoint ? ctx.targetPoint.clone() : ctx.origin.clone();

    const totalBudget = BUDGET[quality] || BUDGET.mid;
    const splashCount = Math.floor(totalBudget * 0.45);
    const burstParticles = totalBudget - splashCount;

    const baseY = target.y || 0;
    const root = new THREE.Group();
    root.position.set(target.x, baseY, target.z);
    scene.add(root);

    // 1. True 3D Molten Bronze Meteor Spear (3D Cone + Crossed 3D Wake Fins + Dark Soot Shroud, depthTest: true)
    const meteorGroup = new THREE.Group();
    meteorGroup.position.set(0, 8.2, 0);
    root.add(meteorGroup);

    const spearMat = sharedSpearMat.clone();
    spearMat.uniforms.uPrimary.value.copy(palette.primary);
    spearMat.uniforms.uSecondary.value.copy(palette.secondary);
    spearMat.uniforms.uGlow.value.copy(palette.glow);
    const spearMesh = new THREE.Mesh(sharedSpearConeGeo, spearMat);
    spearMesh.renderOrder = 32;
    meteorGroup.add(spearMesh);

    const dropMat = sharedDropMat.clone();
    dropMat.uniforms.uPrimary.value.copy(palette.primary);
    dropMat.uniforms.uGlow.value.copy(palette.glow);
    const finA = new THREE.Mesh(sharedDropGeo, dropMat);
    finA.scale.set(0.95, 4.4, 1);
    finA.renderOrder = 31;
    const finB = new THREE.Mesh(sharedDropGeo, dropMat);
    finB.rotation.y = Math.PI * 0.5;
    finB.scale.set(0.95, 4.4, 1);
    finB.renderOrder = 31;
    meteorGroup.add(finA);
    meteorGroup.add(finB);

    const shroudMat = sharedShroudMat.clone();
    shroudMat.uniforms.uPrimary.value.copy(palette.primary);
    const shroudMesh = new THREE.Mesh(sharedShroudGeo, shroudMat);
    shroudMesh.renderOrder = 30;
    meteorGroup.add(shroudMesh);

    // 2. Cooling Molten Puddle + 3D Raised Molten Crater Lip
    const puddleMat = sharedPuddleMat.clone();
    puddleMat.uniforms.uGlow.value.copy(palette.glow);
    puddleMat.uniforms.uPrimary.value.copy(palette.primary);
    puddleMat.uniforms.uSecondary.value.copy(palette.secondary);
    puddleMat.uniforms.uSeed.value = Math.random() * 6.283;
    const puddleMesh = new THREE.Mesh(sharedPuddleGeo, puddleMat);
    puddleMesh.rotation.x = -Math.PI * 0.5;
    puddleMesh.position.set(0, 0.045, 0);
    const puddleRadius = radius * 0.68;
    puddleMesh.scale.set(puddleRadius, puddleRadius, 1);
    puddleMesh.visible = false;
    puddleMesh.renderOrder = 22;
    root.add(puddleMesh);

    const craterRimMat = sharedCraterRimMat.clone();
    craterRimMat.uniforms.uGlow.value.copy(palette.glow);
    craterRimMat.uniforms.uPrimary.value.copy(palette.primary);
    craterRimMat.uniforms.uSecondary.value.copy(palette.secondary);
    const craterRimMesh = new THREE.Mesh(sharedCraterRimGeo, craterRimMat);
    craterRimMesh.position.set(0, 0.055, 0);
    craterRimMesh.scale.set(puddleRadius, 0.72, puddleRadius);
    craterRimMesh.visible = false;
    craterRimMesh.renderOrder = 23;
    root.add(craterRimMesh);

    // 3. Arcing Molten Splash Droplets
    const splashMat = sharedSplashMat.clone();
    const splashMesh = new THREE.InstancedMesh(sharedQuadGeo, splashMat, splashCount);
    splashMesh.frustumCulled = false;
    splashMesh.visible = false;
    splashMesh.renderOrder = 31;

    const sPos = new Float32Array(splashCount * 3);
    const sVel = new Float32Array(splashCount * 3);
    const sSize = new Float32Array(splashCount);
    const sLife = new Float32Array(splashCount);
    const sAge = new Float32Array(splashCount);

    const chargeSec = Math.max(0.03, timing.charge * 0.001);
    const burstSec = Math.max(0.05, timing.burst * 0.001);
    const fadeSec = Math.max(0.05, timing.fade * 0.001);
    const maxSplashLife = (burstSec + fadeSec * 0.65);

    for (let i = 0; i < splashCount; i++) {
      const i3 = i * 3;
      const ang = Math.random() * Math.PI * 2.0;
      const hSpd = radius * (0.9 + Math.random() * 1.4);
      const vSpd = 3.2 + Math.random() * 3.8;
      sPos[i3] = 0;
      sPos[i3 + 1] = 0.08;
      sPos[i3 + 2] = 0;
      sVel[i3] = Math.cos(ang) * hSpd;
      sVel[i3 + 1] = vSpd;
      sVel[i3 + 2] = Math.sin(ang) * hSpd;
      sSize[i] = 0.1 + Math.random() * 0.1;
      sLife[i] = maxSplashLife * (0.55 + Math.random() * 0.45);
      sAge[i] = 0;

      _tmpColor.copy(palette.primary).lerp(palette.glow, Math.random() * 0.6);
      splashMesh.setColorAt(i, _tmpColor);
    }
    if (splashMesh.instanceColor) {
      splashMesh.instanceColor.needsUpdate = true;
    }
    root.add(splashMesh);

    let vongNo = null;
    let curPhase = 'charge';
    let burstElapsed = 0;
    let fadeElapsed = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase(phase) {
        curPhase = phase;
        if (phase === 'burst') {
          burstElapsed = 0;
          // Giữ Mũi Thiên Thạch Đồng Nóng Chảy 3D cắm ngập xuống hố nham thạch suốt nhịp burst rồi mới tan chảy ở nhịp fade!
          meteorGroup.visible = true;
          meteorGroup.position.set(0, -0.22, 0);
          finA.visible = true;
          finB.visible = true;
          puddleMesh.visible = true;
          craterRimMesh.visible = true;
          splashMesh.visible = true;

          _impactOrigin.set(target.x, baseY + 0.08, target.z);
          vongNo = createVongNo(scene, {
            origin: _impactOrigin,
            radius: radius,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : (quality === 'mid' ? 10 : 14),
            flashSize: radius * 0.9,
            ground: true,
            maxParticles: burstParticles,
            particleLife: (burstSec + fadeSec * 0.7),
            gravity: 12.0,
            quality: quality
          });
          return { shake: 0.12 };
        }
        if (phase === 'fade') {
          fadeElapsed = 0;
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (disposed) return;
        curPhase = phase;

        if (curPhase === 'charge') {
          const p = Math.min(1.0, (tMs * 0.001) / chargeSec);
          meteorGroup.visible = true;
          finA.visible = true;
          finB.visible = true;
          shroudMesh.visible = true;
          meteorGroup.position.set(0, 7.8 * (1.0 - p), 0);
          meteorGroup.rotation.y = p * 4.2;
          const op = Math.min(1.0, p * 2.5 + 0.78);
          dropMat.uniforms.uOpacity.value = op;
          spearMat.uniforms.uOpacity.value = op;
          shroudMat.uniforms.uOpacity.value = op;
          return;
        }

        if (curPhase === 'burst') {
          burstElapsed += dt;
          const bp = Math.min(1.0, burstElapsed / burstSec);
          // Mũi giáo đồng nóng chảy ghim sâu vào tâm hố, vệt đuôi thu ngắn dần khi năng lượng truyền xuống miệng hố 3D
          meteorGroup.position.set(0, -0.22 - bp * 0.35, 0);
          const wakeK = Math.max(0.01, 1.0 - bp * 1.15);
          finA.scale.set(0.95 * wakeK, 4.4 * wakeK, 1);
          finB.scale.set(0.95 * wakeK, 4.4 * wakeK, 1);
          dropMat.uniforms.uOpacity.value = Math.max(0, 1.0 - bp * 1.15);
          shroudMat.uniforms.uOpacity.value = Math.max(0, 0.85 * (1.0 - bp));
          spearMat.uniforms.uOpacity.value = 1.0;

          const pScale = puddleRadius * (0.48 + 0.52 * Math.min(1.0, bp * 2.4));
          puddleMesh.scale.set(pScale, pScale, 1);
          puddleMat.uniforms.uCool.value = bp * 0.08;
          puddleMat.uniforms.uOpacity.value = Math.min(1.0, bp * 4.5);
          craterRimMesh.scale.set(pScale * 1.04, 1.15, pScale * 1.04);
          craterRimMat.uniforms.uCool.value = bp * 0.1;
          craterRimMat.uniforms.uOpacity.value = Math.min(1.0, bp * 4.5);
        } else if (curPhase === 'fade') {
          fadeElapsed += dt;
          const fp = Math.min(1.0, fadeElapsed / fadeSec);
          finA.visible = false;
          finB.visible = false;
          shroudMesh.visible = false;
          if (fp < 0.62) {
            const melt = fp / 0.62;
            meteorGroup.visible = true;
            meteorGroup.position.set(0, -0.57 - melt * 0.75, 0);
            spearMat.uniforms.uOpacity.value = 1.0 - melt;
          } else {
            meteorGroup.visible = false;
          }
          puddleMesh.scale.set(puddleRadius, puddleRadius, 1);
          craterRimMesh.scale.set(puddleRadius * 1.04, 1.15 * (1.0 - fp * 0.3), puddleRadius * 1.04);
          // Stay white-orange hot through first 30% of fade, then cool to dark crust
          if (fp < 0.3) {
            puddleMat.uniforms.uCool.value = 0.08 + (fp / 0.3) * 0.16;
          } else {
            puddleMat.uniforms.uCool.value = 0.24 + ((fp - 0.3) / 0.7) * 0.76;
          }
          const fadeOut = 1.0 - Math.min(1.0, Math.max(0.0, (fp - 0.68) / 0.32));
          puddleMat.uniforms.uOpacity.value = fadeOut;
          craterRimMat.uniforms.uCool.value = puddleMat.uniforms.uCool.value;
          craterRimMat.uniforms.uOpacity.value = fadeOut;

          if (fp >= 1.0) {
            done = true;
          }
        }

        if (splashMesh.visible) {
          const gravity = 15.0;
          for (let i = 0; i < splashCount; i++) {
            const i3 = i * 3;
            sAge[i] += dt;
            const lr = sAge[i] / sLife[i];
            if (lr >= 1.0) {
              _dummy.scale.set(0, 0, 0);
              _dummy.updateMatrix();
              splashMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            sVel[i3 + 1] -= gravity * dt;
            sPos[i3] += sVel[i3] * dt;
            sPos[i3 + 1] += sVel[i3 + 1] * dt;
            sPos[i3 + 2] += sVel[i3 + 2] * dt;
            if (sPos[i3 + 1] < 0.04) {
              sPos[i3 + 1] = 0.04;
              sVel[i3] *= 0.4;
              sVel[i3 + 1] = 0;
              sVel[i3 + 2] *= 0.4;
            }
            const sc = sSize[i] * (1.0 - lr * 0.8);
            _dummy.position.set(sPos[i3], sPos[i3 + 1], sPos[i3 + 2]);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc * 1.35, 1);
            _dummy.updateMatrix();
            splashMesh.setMatrixAt(i, _dummy.matrix);
          }
          splashMesh.instanceMatrix.needsUpdate = true;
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
            vOp = 1.0 - Math.min(1.0, fp / 0.55);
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
        scene.remove(root); if (splashMesh) splashMesh.dispose();
        dropMat.dispose();
        spearMat.dispose();
        shroudMat.dispose();
        craterRimMat.dispose();
        puddleMat.dispose();
        splashMat.dispose();
        if (vongNo) {
          vongNo.dispose();
          vongNo = null;
        }
      }
    };
  }
};

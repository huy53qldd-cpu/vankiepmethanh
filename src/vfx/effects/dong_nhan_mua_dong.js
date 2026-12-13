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

let sharedDropGeo = null;
let sharedPuddleGeo = null;
let sharedQuadGeo = null;
let sharedDropMat = null;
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
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending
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

    const root = new THREE.Group();
    root.position.set(target.x, 0, target.z);
    scene.add(root);

    // 1. Falling Molten Drop + Tail (head width ~ 0.9m, tail length ~ 4.6m)
    const dropMat = sharedDropMat.clone();
    dropMat.uniforms.uPrimary.value.copy(palette.primary);
    dropMat.uniforms.uGlow.value.copy(palette.glow);
    const dropMesh = new THREE.Mesh(sharedDropGeo, dropMat);
    faceFixedCamera(dropMesh, 0);
    dropMesh.scale.set(1.05, 4.6, 1);
    dropMesh.position.set(0, 7.0, 0);
    dropMesh.renderOrder = 32;
    root.add(dropMesh);

    // 2. Cooling Molten Puddle (radius ~ 1.0m when ctx.radius = 1.5)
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
          dropMesh.visible = false;
          puddleMesh.visible = true;
          splashMesh.visible = true;

          _impactOrigin.set(target.x, 0.08, target.z);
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
          dropMesh.position.set(0, 7.0 * (1.0 - p), 0);
          dropMat.uniforms.uOpacity.value = Math.min(1.0, p * 2.5 + 0.65);
          return;
        }

        if (curPhase === 'burst') {
          burstElapsed += dt;
          const bp = Math.min(1.0, burstElapsed / burstSec);
          const pScale = puddleRadius * (0.45 + 0.55 * Math.min(1.0, bp * 2.4));
          puddleMesh.scale.set(pScale, pScale, 1);
          puddleMat.uniforms.uCool.value = bp * 0.08;
          puddleMat.uniforms.uOpacity.value = Math.min(1.0, bp * 4.5);
        } else if (curPhase === 'fade') {
          fadeElapsed += dt;
          const fp = Math.min(1.0, fadeElapsed / fadeSec);
          puddleMesh.scale.set(puddleRadius, puddleRadius, 1);
          // Stay white-orange hot through first 30% of fade, then cool to dark crust
          if (fp < 0.3) {
            puddleMat.uniforms.uCool.value = 0.08 + (fp / 0.3) * 0.16;
          } else {
            puddleMat.uniforms.uCool.value = 0.24 + ((fp - 0.3) / 0.7) * 0.76;
          }
          const fadeOut = 1.0 - Math.min(1.0, Math.max(0.0, (fp - 0.68) / 0.32));
          puddleMat.uniforms.uOpacity.value = fadeOut;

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

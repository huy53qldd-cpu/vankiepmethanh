// src/vfx/effects/ds_kd_attack3.js
// Dai Kiem Dong nhip 3 Ket Lieu (1A - Dong Son Lac Dieu Nhat Luan Tram 330 do):
// - An Trong Dong Dong Son duoi chan khac 12 tia Mat Troi + Vanh rang cua + 4 Chim Lac bay nguoc chieu kim dong ho sac net!
// - Hai tang trong kiem khi 3D xoan cheo + Vong song kiem khi no rong 1.25x.

import * as THREE from 'three';
import { createChemRongMesh, resolveElementIndex } from './_khoi/chem_rong.js';
import { createToeHat } from './_khoi/toe_hat.js';

const DEG2RAD = Math.PI / 180;
const SPARK_COUNTS = { low: 26, mid: 60, high: 118 };
const EMBER_COUNTS = { low: 12, mid: 28, high: 58 };

let sharedSunGeo = null;
let sharedSunMat = null;

const SUN_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// Hinh khac mat Trong Dong Dong Son co Chim Lac duc xuyen ro net (Quy tac cot loi Anh Man!)
const SUN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'varying vec2 vUv;',
  '',
  '// Ham ve hinh Chim Lac bay (u: doc than mo -> duoi, v: sai canh)',
  'float lacBirdMask(vec2 uv) {',
  '  // Than manh dai + mo nhon dai phia truoc (uv.x > 0) + mao chim + duoi thuot tha (uv.x < 0)',
  '  float bodyW = 0.042 * (1.0 - smoothstep(0.18, 0.52, abs(uv.x)));',
  '  float body = 1.0 - smoothstep(bodyW * 0.5, bodyW + 0.015, abs(uv.y - 0.015 * sin(uv.x * 7.0)));',
  '  // Mo dai nhon Dong Son (uv.x: 0.20..0.48) + mao chim vuot nguoc',
  '  float beak = (1.0 - smoothstep(0.004, 0.018, abs(uv.y - 0.01))) * smoothstep(0.18, 0.24, uv.x) * (1.0 - smoothstep(0.44, 0.50, uv.x));',
  '  float crest = (1.0 - smoothstep(0.004, 0.016, abs(uv.y - (0.045 + (0.22 - uv.x) * 0.35)))) * smoothstep(0.06, 0.14, uv.x) * (1.0 - smoothstep(0.22, 0.26, uv.x));',
  '  // Sai canh vuon cong ve phia sau',
  '  float ay = abs(uv.y);',
  '  float wingSweep = 0.12 - ay * 0.65;',
  '  float wingW = mix(0.085, 0.018, clamp(ay / 0.28, 0.0, 1.0));',
  '  float wings = (1.0 - smoothstep(wingW * 0.5, wingW, abs(uv.x - wingSweep))) * smoothstep(0.02, 0.05, ay) * (1.0 - smoothstep(0.24, 0.29, ay));',
  '  // Long duoi dai xoe nhe (uv.x: -0.46..-0.16)',
  '  float tailW = 0.015 + max(0.0, -uv.x - 0.16) * 0.11;',
  '  float tail = (1.0 - smoothstep(tailW * 0.55, tailW, abs(uv.y))) * smoothstep(-0.48, -0.42, uv.x) * (1.0 - smoothstep(-0.18, -0.14, uv.x));',
  '  return clamp(body + beak + crest + wings + tail, 0.0, 1.0);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '',
  '  // Xoay nguoc chieu kim dong ho dung chuan Trong Dong Dong Son',
  '  float a = atan(p.y, p.x) - uProgress * 1.15;',
  '',
  '  // 1. Ngoi sao Mat Troi 12 canh o tam (r: 0.0..0.32)',
  '  float coreDisc = 1.0 - smoothstep(0.09, 0.12, r);',
  '  float star12 = pow(abs(cos(a * 6.0)), 9.0) * smoothstep(0.10, 0.14, r) * (1.0 - smoothstep(0.30, 0.35, r));',
  '  float innerRing = smoothstep(0.34, 0.365, r) * (1.0 - smoothstep(0.385, 0.41, r));',
  '',
  '  // 2. Vanh 4 Chim Lac bay quanh Mat Troi (r: 0.43..0.74)',
  '  float sector = 6.2831853 / 4.0;',
  '  float localA = mod(a + sector * 0.5, sector) - sector * 0.5;',
  '  vec2 birdUv = vec2(localA * 0.58 * 1.65, (r - 0.58) * 1.35);',
  '  float birds = lacBirdMask(birdUv) * smoothstep(0.39, 0.43, r) * (1.0 - smoothstep(0.73, 0.77, r));',
  '',
  '  // 3. Vanh rang cua hinh hoc & Vong ngoai cung',
  '  float teeth = step(0.1, sin(a * 28.0)) * smoothstep(0.78, 0.805, r) * (1.0 - smoothstep(0.845, 0.87, r));',
  '  float outerRing = smoothstep(0.89, 0.92, r) * (1.0 - smoothstep(0.955, 0.985, r));',
  '',
  '  float pattern = clamp(coreDisc + star12 * 0.95 + innerRing * 0.85 + birds * 1.15 + teeth * 0.75 + outerRing * 0.95, 0.0, 1.0);',
  '  float darkPlate = (1.0 - smoothstep(0.88, 0.99, r)) * 0.46;',
  '',
  '  float hotA = pattern * uOpacity;',
  '  float darkA = darkPlate * uOpacity;',
  '  if (hotA < 0.008 && darkA < 0.008) discard;',
  '',
  '  vec3 plateCol = uDark * 0.28;',
  '  vec3 glyphCol = mix(uSecondary, uPrimary * 1.30, clamp(pattern, 0.0, 1.0));',
  '  glyphCol = mix(glyphCol, uGlow * 1.22, clamp(birds * 0.55 + coreDisc * 0.65 + outerRing * 0.4, 0.0, 1.0));',
  '',
  '  // Nen dia dong sam lam Chim Lac sang ruc sac net tren moi loai dat da!',
  '  vec3 premul = plateCol * darkA + glyphCol * (hotA * 0.85);',
  '  float outA = clamp(darkA * 0.82 + hotA * 0.24, 0.0, 0.88);',
  '  gl_FragColor = vec4(premul, outA);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getSunResources() {
  if (!sharedSunGeo) {
    sharedSunGeo = new THREE.PlaneGeometry(2, 2);
    sharedSunGeo.rotateX(-Math.PI / 2);
    sharedSunMat = new THREE.ShaderMaterial({
      vertexShader: SUN_VERT,
      fragmentShader: SUN_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uSecondary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uDark: { value: new THREE.Color() },
        uOpacity: { value: 0 },
        uProgress: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  }
}

export default {
  id: 'ds_kd_attack3',
  budget: { low: 55, mid: 130, high: 280 },

  create: function (ctx) {
    getSunResources();
    const scene = ctx.scene;
    const palette = ctx.palette;
    const element = ctx.element || 'kim';
    const elIdx = resolveElementIndex(ctx);
    const quality = ctx.quality || 'mid';
    const swing = ctx.swing === 1 ? 1 : -1;
    const range = ctx.range || ctx.radius || 2.9;
    const baseAngle = Math.max(270, ctx.angle || 300);
    const arcRad = Math.min(340, baseAngle + 18) * DEG2RAD;
    const yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    const slopePitch = ctx.slopePitch || 0;

    const ox = ctx.origin.x;
    const oy = ctx.origin.y;
    const oz = ctx.origin.z;

    const mainSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: arcRad,
      radius: range * 1.05,
      width: Math.max(1.5, range * 0.62),
      swing: swing,
      taper: 0.50,
      crown: 0.24,
      palette: palette,
      edgeBoost: 1.45,
      streakFreq: 11.0,
      additive: false,
      renderOrder: 14
    });
    mainSlash.mesh.position.set(ox, oy + 1.02, oz);
    mainSlash.mesh.rotation.order = 'YXZ';
    mainSlash.mesh.rotation.set(-slopePitch, yaw, -0.16 * swing);

    const echoSlash = createChemRongMesh(scene, {
      element: element,
      angleRad: arcRad * 0.94,
      radius: range * 1.12,
      width: Math.max(0.75, range * 0.28),
      swing: swing,
      taper: 0.72,
      crown: -0.14,
      palette: palette,
      edgeBoost: 1.18,
      streakFreq: 15.0,
      additive: true,
      renderOrder: 12
    });
    echoSlash.mesh.position.set(ox, oy + 0.96, oz);
    echoSlash.mesh.rotation.order = 'YXZ';
    echoSlash.mesh.rotation.set(-slopePitch, yaw, 0.12 * swing);

    const sunMat = sharedSunMat.clone();
    sunMat.uniforms.uPrimary.value.copy(palette.primary);
    sunMat.uniforms.uSecondary.value.copy(palette.secondary);
    sunMat.uniforms.uGlow.value.copy(palette.glow);
    sunMat.uniforms.uDark.value.copy(palette.dark);
    const sunMesh = new THREE.Mesh(sharedSunGeo, sunMat);
    sunMesh.position.set(ox, oy + 0.045, oz);
    sunMesh.rotation.order = 'YXZ';
    sunMesh.rotation.set(-slopePitch, yaw, 0);
    sunMesh.scale.setScalar(range * 0.52);
    sunMesh.renderOrder = 7;
    scene.add(sunMesh);

    const tCharge = Math.max(0.01, (ctx.timing.charge || 75) * 0.001);
    const tBurst = Math.max(0.01, (ctx.timing.burst || 225) * 0.001);
    const tFade = Math.max(0.01, (ctx.timing.fade || 280) * 0.001);

    let sparks = null;
    let embers = null;
    let phaseTime = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase: function (phase) {
        phaseTime = 0;
        if (phase === 'burst') {
          mainSlash.mesh.visible = true;
          echoSlash.mesh.visible = true;
          const grav = elIdx === 3 ? -2.2 : (elIdx === 1 ? 1.2 : (elIdx === 4 ? 14.5 : 7.2));
          sparks = createToeHat(scene, {
            origin: new THREE.Vector3(ox, oy + 0.95, oz),
            direction: new THREE.Vector3(ctx.direction.x, 0.18, ctx.direction.z).normalize(),
            count: SPARK_COUNTS[quality] || SPARK_COUNTS.mid,
            spreadAngle: 330,
            verticalSpread: 28,
            speedMin: range * 1.8,
            speedMax: range * 3.6,
            gravity: grav,
            drag: 2.6,
            sizeMin: 0.065,
            sizeMax: 0.15,
            stretch: elIdx === 0 ? 4.2 : 3.4,
            lifeMin: (tBurst + tFade) * 0.55,
            lifeMax: (tBurst + tFade) * 1.02,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: range * 0.48
          });
          return { shake: 0.22 };
        } else if (phase === 'fade') {
          embers = createToeHat(scene, {
            origin: new THREE.Vector3(ox, oy + 0.85, oz),
            direction: new THREE.Vector3(0, 1, 0),
            count: EMBER_COUNTS[quality] || EMBER_COUNTS.mid,
            spreadAngle: 180,
            verticalSpread: 48,
            speedMin: 0.9,
            speedMax: 2.7,
            gravity: elIdx === 4 ? 4.5 : -0.9,
            drag: 2.2,
            sizeMin: 0.05,
            sizeMax: 0.105,
            stretch: 1.4,
            lifeMin: tFade * 0.58,
            lifeMax: tFade * 1.1,
            coreColor: palette.primary,
            color: palette.secondary,
            spawnRadius: range * 0.68
          });
        }
        return null;
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          const p = Math.min(1, phaseTime / tCharge);
          sunMesh.scale.setScalar(range * (0.48 + p * 0.42));
          sunMat.uniforms.uProgress.value = p * 0.35;
          sunMat.uniforms.uOpacity.value = p * 0.85;
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseTime / tBurst);
          const ease = 1.0 - Math.pow(1.0 - p, 2.5);
          const pairs = [[mainSlash, 1.0, 0], [echoSlash, 0.76, 0.07]];
          for (let idx = 0; idx < pairs.length; idx++) {
            const sl = pairs[idx][0];
            const op = pairs[idx][1];
            const lag = pairs[idx][2];
            const sp = Math.max(0, Math.min(1, (p - lag) / (1 - lag)));
            const se = 1.0 - Math.pow(1.0 - sp, 2.4);
            sl.uniforms.uTime.value = totalTime + idx * 1.6;
            sl.uniforms.uHead.value = se * 1.15;
            sl.uniforms.uTail.value = Math.max(0, (sp - 0.6) * 0.35);
            sl.uniforms.uErode.value = 0;
            sl.uniforms.uOpacity.value = op * Math.min(1, sp * 4.8);
          }
          // Phinh echoSlash ra xa o nua sau cu xoay
          echoSlash.uniforms.uRadius.value = range * (1.08 + ease * 0.16);
          sunMesh.scale.setScalar(range * (0.90 + ease * 0.22));
          sunMat.uniforms.uProgress.value = 0.35 + p * 0.75;
          sunMat.uniforms.uOpacity.value = 0.94 * (1.0 - p * 0.12);
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseTime / tFade);
          const dis = Math.max(0, (p - 0.20) / 0.80);
          const pairsF = [[mainSlash, 1.0], [echoSlash, 0.76]];
          for (let idx = 0; idx < pairsF.length; idx++) {
            const sl = pairsF[idx][0];
            const op = pairsF[idx][1];
            sl.uniforms.uTime.value = totalTime + idx * 1.6;
            sl.uniforms.uHead.value = 1.16;
            sl.uniforms.uTail.value = 0.14 + dis * 1.04;
            sl.uniforms.uErode.value = dis * 1.08;
            sl.uniforms.uOpacity.value = op * Math.max(0, 1.0 - dis);
          }
          sunMat.uniforms.uProgress.value = 1.10 + p * 0.35;
          sunMat.uniforms.uOpacity.value = 0.82 * (1.0 - p) * (1.0 - p);
          if (p >= 1 && (!sparks || sparks.isFinished()) && (!embers || embers.isFinished())) done = true;
        }

        if (sparks) sparks.update(dt);
        if (embers) embers.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        mainSlash.dispose();
        echoSlash.dispose();
        scene.remove(sunMesh);
        sunMat.dispose();
        if (sparks) sparks.dispose();
        if (embers) embers.dispose();
      }
    };
  }
};

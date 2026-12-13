// src/vfx/effects/ket_gioi_phong_boss.js
// Ket gioi chan cua phong boss (DUY TRI): man hoa van trong dong + 3 o an

import * as THREE from 'three';
import { TRONG_DONG_GLSL } from '../shaders/trong_dong_shader.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var _curtainGeo = null;
var _slotGeo = null;
var _partGeo = null;

var _curtainDarkMatBase = null;
var _curtainMatBase = null;
var _slotMatBase = null;
var _partMatBase = null;

var _dummy = new THREE.Object3D();

var VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var CURTAIN_DARK_FRAG = [
  'uniform float uOpacity;',
  'uniform float uSplit;',
  'varying vec2 vUv;',
  'void main() {',
  '  float dx = abs(vUv.x - 0.5) * 2.0;',
  '  float splitMask = smoothstep(max(0.0, uSplit - 0.08), uSplit + 0.04, dx);',
  '  float sideFade = (1.0 - smoothstep(0.86, 1.0, dx)) * (1.0 - smoothstep(0.86, 1.0, vUv.y));',
  '  float a = sideFade * splitMask * 0.34 * uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(0.10, 0.06, 0.02, a);',
  '}'
].join('\n');

var CURTAIN_FRAG = [
  'uniform float uTime;',
  'uniform float uAspect;',
  'uniform float uOpacity;',
  'uniform float uRipple;',
  'uniform float uSplit;',
  'uniform float uFlash;',
  'uniform float uSlotYNorm;',
  'uniform float uSlotSpanX;',
  'varying vec2 vUv;',
  TRONG_DONG_GLSL,
  'void main() {',
  '  float dx = abs(vUv.x - 0.5) * 2.0;',
  '  float splitMask = smoothstep(max(0.0, uSplit - 0.08), uSplit + 0.04, dx);',
  '  float splitEdge = (1.0 - smoothstep(0.0, 0.12, abs(dx - uSplit))) * smoothstep(0.01, 0.08, uSplit) * (1.0 - smoothstep(0.95, 1.0, uSplit));',
  '  // Toa do tron giua man de ve mat trong dong duong kinh gan bang chieu cao man',
  '  vec2 p = vec2((vUv.x - 0.5) * 2.0 * uAspect, (vUv.y - 0.5) * 2.0) / 0.92;',
  '  float drum = trongDong(p, uTime * 0.28);',
  '  // Giam do sang hoa van trong dong khoang mot nua quanh 3 o an',
  '  float nearSlotY = 1.0 - smoothstep(0.14, 0.26, abs(vUv.y - uSlotYNorm));',
  '  float nearSlotX = 1.0 - smoothstep(uSlotSpanX * 0.85, uSlotSpanX * 1.15, abs(vUv.x - 0.5));',
  '  float slotDim = mix(1.0, 0.45, nearSlotY * nearSlotX);',
  '  drum *= slotDim;',
  '  // Dai sang ro sat mat dat',
  '  float botStrip = (1.0 - smoothstep(0.0, 0.085, vUv.y)) * (1.0 - smoothstep(0.88, 1.0, dx));',
  '  // Nen man ban trong suot + van nhe',
  '  float topFade = 1.0 - smoothstep(0.82, 1.0, vUv.y);',
  '  float sideFade = 1.0 - smoothstep(0.86, 1.0, dx);',
  '  float baseCurtain = (0.16 + 0.06 * sin(vUv.y * 14.0 - uTime * 1.8)) * topFade * sideFade * slotDim;',
  '  // Gon sang lan ra man khi lap 1 o an (400ms)',
  '  float ripActive = smoothstep(0.0, 0.05, uRipple) * (1.0 - smoothstep(0.75, 1.0, uRipple));',
  '  float ripDist = length(vec2((vUv.x - 0.5) * uAspect, vUv.y - uSlotYNorm));',
  '  float ripWave = (1.0 - smoothstep(0.0, 0.14, abs(ripDist - uRipple * 1.35))) * ripActive;',
  '  float lum = (baseCurtain + drum * 0.95 + botStrip * 0.92 + ripWave * 0.85) * splitMask + splitEdge * 0.9;',
  '  float a = clamp(lum + uFlash * drum * 0.6, 0.0, 1.0) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  vec3 gold = vec3(1.0, 0.82, 0.36);',
  '  vec3 hot = vec3(1.0, 0.98, 0.86);',
  '  vec3 col = mix(gold, hot, clamp(drum * 0.55 + botStrip * 0.5 + ripWave * 0.65 + splitEdge * 0.7 + uFlash * 0.75, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SLOT_FRAG = [
  'uniform float uFilled;',
  'uniform float uFlash;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 q = vUv * 2.0 - 1.0;',
  '  vec2 p = abs(q);',
  '  float box = max(p.x, p.y);',
  '  // Vien vang day sac net',
  '  float border = smoothstep(0.70, 0.78, box) * (1.0 - smoothstep(0.96, 1.0, box));',
  '  float inner = 1.0 - smoothstep(0.68, 0.74, box);',
  '  // Chu trien vuong cach dieu mau vang ben trong o da lap',
  '  float frameIn = (1.0 - smoothstep(0.04, 0.09, abs(box - 0.50))) * (1.0 - smoothstep(0.54, 0.60, box));',
  '  float midBarV = (1.0 - smoothstep(0.06, 0.11, p.x)) * (1.0 - smoothstep(0.46, 0.52, p.y));',
  '  float midBarH = (1.0 - smoothstep(0.06, 0.11, p.y)) * (1.0 - smoothstep(0.46, 0.52, p.x));',
  '  float subBox = (1.0 - smoothstep(0.04, 0.09, abs(max(abs(p.x - 0.25), abs(p.y - 0.25)) - 0.13))) * (1.0 - smoothstep(0.44, 0.50, box));',
  '  float glyph = clamp(max(max(frameIn, subBox), max(midBarV, midBarH)), 0.0, 1.0) * inner;',
  '  vec3 emptyCol = vec3(0.11, 0.06, 0.03);',
  '  vec3 crimson = vec3(0.92, 0.13, 0.10);',
  '  vec3 gold = vec3(1.0, 0.85, 0.28);',
  '  vec3 filledCol = mix(crimson, gold, glyph * 0.95);',
  '  vec3 innerCol = mix(emptyCol, filledCol, uFilled);',
  '  vec3 col = mix(innerCol, gold, border);',
  '  col = mix(col, vec3(1.0, 0.97, 0.84), uFlash * 0.75);',
  '  // Ruot trong nau den dac ~0.85, o da lap ~0.96, vien vang 1.0',
  '  float a = clamp(inner * mix(0.85, 0.96, uFilled) + border, 0.0, 1.0) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var PART_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var PART_FRAG = [
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float a = 1.0 - smoothstep(0.0, 1.0, r);',
  '  a = a * a * vAlpha;',
  '  if (a < 0.005) discard;',
  '  vec3 col = mix(vec3(1.0, 0.80, 0.30), vec3(1.0, 0.98, 0.86), 1.0 - r);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function ensureShared() {
  if (_curtainGeo) return;
  _curtainGeo = new THREE.PlaneGeometry(1, 1);
  _slotGeo = new THREE.PlaneGeometry(0.75, 0.75);
  _partGeo = new THREE.PlaneGeometry(0.15, 0.15);

  _curtainDarkMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: CURTAIN_DARK_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uOpacity: { value: 1.0 },
      uSplit: { value: 0.0 }
    }
  });

  _curtainMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: CURTAIN_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0.0 },
      uAspect: { value: 1.43 },
      uOpacity: { value: 1.0 },
      uRipple: { value: 0.0 },
      uSplit: { value: 0.0 },
      uFlash: { value: 0.0 },
      uSlotYNorm: { value: 0.558 },
      uSlotSpanX: { value: 0.38 }
    }
  });

  _slotMatBase = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: SLOT_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uFilled: { value: 0.0 },
      uFlash: { value: 0.0 },
      uOpacity: { value: 1.0 }
    }
  });

  _partMatBase = new THREE.ShaderMaterial({
    vertexShader: PART_VERT,
    fragmentShader: PART_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
}

export default {
  id: 'ket_gioi_phong_boss',
  budget: { low: 20, mid: 50, high: 120 },
  create: function (ctx) {
    ensureShared();

    var quality = ctx.quality || 'mid';
    var partCount = quality === 'low' ? 20 : (quality === 'mid' ? 50 : 120);

    var halfW = ctx.radius || 2.0;
    var fullW = halfW * 2.0;
    var height = ctx.range || 2.8;
    var aspect = fullW / height;
    // Cao ~1.45m khi man cao 2.6m (ty le 1.45 / 2.6)
    var slotYNorm = 1.45 / 2.6;
    var slotY = height * slotYNorm;
    var spacing = Math.min(1.12, halfW * 0.56);

    var ox = ctx.origin.x;
    var oy = ctx.origin.y;
    var oz = ctx.origin.z;
    var yaw = Math.atan2(ctx.direction.x, ctx.direction.z);

    var root = new THREE.Group();
    root.position.set(ox, oy, oz);
    root.rotation.y = yaw;
    ctx.scene.add(root);

    // Lop toi ban trong suot lot duoi buc man
    var darkMat = _curtainDarkMatBase.clone();
    var darkMesh = new THREE.Mesh(_curtainGeo, darkMat);
    darkMesh.scale.set(fullW, height, 1);
    darkMesh.position.set(0, height * 0.5, 0);
    darkMesh.renderOrder = 20;
    darkMesh.frustumCulled = false;
    root.add(darkMesh);

    // Buc man ket gioi chinh
    var curtainMat = _curtainMatBase.clone();
    curtainMat.uniforms.uAspect.value = aspect;
    curtainMat.uniforms.uSlotYNorm.value = slotYNorm;
    curtainMat.uniforms.uSlotSpanX.value = (spacing + 0.45) / fullW;
    var curtainMesh = new THREE.Mesh(_curtainGeo, curtainMat);
    curtainMesh.scale.set(fullW, height, 1);
    curtainMesh.position.set(0, height * 0.5, 0);
    curtainMesh.renderOrder = 21;
    curtainMesh.frustumCulled = false;
    root.add(curtainMesh);

    // 3 o an vuong 0.75m, dat trung mat phang z=0 va renderOrder cao hon man de 2 mat deu thay ro
    var slotMats = [];
    var slotFlashAge = [-1, -1, -1];
    var slotFilled = [0, 0, 0];

    for (var si = 0; si < 3; si++) {
      var sm = _slotMatBase.clone();
      var sx = (si - 1) * spacing;
      var meshF = new THREE.Mesh(_slotGeo, sm);
      meshF.position.set(sx, slotY, 0);
      meshF.renderOrder = 25;
      meshF.frustumCulled = false;
      root.add(meshF);
      slotMats.push(sm);
    }

    // Hat sang troi len trong luc duy tri va vo tung khi tan bien
    var partGeo = _partGeo.clone();
    var partAlphas = new Float32Array(partCount);
    var partAlphaAttr = new THREE.InstancedBufferAttribute(partAlphas, 1);
    partGeo.setAttribute('aAlpha', partAlphaAttr);
    var partMesh = new THREE.InstancedMesh(partGeo, _partMatBase, partCount);
    partMesh.renderOrder = 24;
    partMesh.frustumCulled = false;
    ctx.scene.add(partMesh);

    var pLocalX = new Float32Array(partCount);
    var pLocalY = new Float32Array(partCount);
    var pSpd = new Float32Array(partCount);
    var pPos = new Float32Array(partCount * 3);
    var pVel = new Float32Array(partCount * 3);
    for (var pi = 0; pi < partCount; pi++) {
      pLocalX[pi] = (Math.random() - 0.5) * fullW * 0.94;
      pLocalY[pi] = Math.random() * height;
      pSpd[pi] = 0.45 + Math.random() * 0.65;
    }

    var curPhase = 'charge';
    var burstCount = 0;
    var filledCount = 0;
    var loopTime = 0;
    var rippleAge = -1;
    var fadeElapsed = 0;
    var burstTriggered = false;
    var done = false;

    var cosY = Math.cos(yaw);
    var sinY = Math.sin(yaw);

    function triggerShatterParticles() {
      burstTriggered = true;
      for (var i = 0; i < partCount; i++) {
        var lx = (Math.random() - 0.5) * fullW * 0.85;
        var ly = 0.2 + Math.random() * (height - 0.4);
        var i3 = i * 3;
        pPos[i3] = ox + lx * cosY;
        pPos[i3 + 1] = oy + ly;
        pPos[i3 + 2] = oz - lx * sinY;
        var outSide = lx >= 0 ? 1 : -1;
        var spdX = outSide * (1.2 + Math.random() * 2.4);
        var spdZ = (Math.random() - 0.5) * 2.8;
        pVel[i3] = spdX * cosY + spdZ * sinY;
        pVel[i3 + 1] = 0.6 + Math.random() * 2.2;
        pVel[i3 + 2] = -spdX * sinY + spdZ * cosY;
      }
    }

    return {
      onPhase: function (phase) {
        if (phase === 'burst') {
          burstCount++;
          if (burstCount >= 2 && filledCount < 3) {
            slotFilled[filledCount] = 1;
            slotFlashAge[filledCount] = 0;
            slotMats[filledCount].uniforms.uFilled.value = 1.0;
            filledCount++;
            rippleAge = 0;
          }
          curPhase = 'burst';
        } else if (phase === 'fade') {
          curPhase = 'fade';
          fadeElapsed = 0;
          for (var k = 0; k < 3; k++) {
            slotFilled[k] = 1;
            slotMats[k].uniforms.uFilled.value = 1.0;
          }
          return { shake: 0.2 };
        } else {
          curPhase = phase;
        }
      },
      update: function (dt, phase, tMs) {
        if (done) return;
        loopTime += dt;
        curtainMat.uniforms.uTime.value = loopTime;

        var chargeMs = Math.max(1, ctx.timing.charge || 300);
        var fadeMs = Math.max(1, ctx.timing.fade || 1000);
        var curOp = 1.0;

        if (curPhase === 'charge') {
          var cp = Math.min(1, tMs / chargeMs);
          curOp = 1 - Math.pow(1 - cp, 3);
        } else if (curPhase === 'burst') {
          curOp = 1.0;
          if (rippleAge >= 0) {
            rippleAge += dt;
            var rp = rippleAge / 0.4;
            if (rp >= 1.0) {
              rippleAge = -1;
              curtainMat.uniforms.uRipple.value = 0.0;
            } else {
              curtainMat.uniforms.uRipple.value = rp;
            }
          }
        } else if (curPhase === 'fade') {
          fadeElapsed += dt * 1000;
          var fp = Math.min(1, fadeElapsed / fadeMs);
          if (fp < 0.22) {
            var lp = fp / 0.22;
            curtainMat.uniforms.uFlash.value = Math.sin(lp * Math.PI);
            for (var s0 = 0; s0 < 3; s0++) {
              slotMats[s0].uniforms.uFlash.value = lp;
            }
          } else {
            if (!burstTriggered) {
              triggerShatterParticles();
            }
            var sp = (fp - 0.22) / 0.78;
            curtainMat.uniforms.uFlash.value = Math.max(0, 1.0 - sp * 2.0);
            curtainMat.uniforms.uSplit.value = sp * 1.08;
            darkMat.uniforms.uSplit.value = sp * 1.08;
            curOp = 1.0 - sp * sp;
            for (var s1 = 0; s1 < 3; s1++) {
              var slotFade = Math.max(0, 1.0 - sp * 2.2);
              slotMats[s1].uniforms.uOpacity.value = slotFade;
              slotMats[s1].uniforms.uFlash.value = slotFade;
            }
          }
          if (fadeElapsed >= fadeMs) {
            done = true;
          }
        }

        curtainMat.uniforms.uOpacity.value = curOp;
        darkMat.uniforms.uOpacity.value = curOp;

        if (curPhase !== 'fade') {
          for (var j = 0; j < 3; j++) {
            slotMats[j].uniforms.uOpacity.value = curOp;
            if (slotFlashAge[j] >= 0) {
              slotFlashAge[j] += dt;
              var sf = slotFlashAge[j] / 0.4;
              if (sf >= 1.0) {
                slotFlashAge[j] = -1;
                slotMats[j].uniforms.uFlash.value = 0.0;
              } else {
                slotMats[j].uniforms.uFlash.value = Math.sin(sf * Math.PI);
              }
            }
          }
        }

        // Cap nhat hat sang
        for (var pi = 0; pi < partCount; pi++) {
          if (curPhase === 'fade' && burstTriggered) {
            var i3 = pi * 3;
            pVel[i3 + 1] -= 3.2 * dt;
            pPos[i3] += pVel[i3] * dt;
            pPos[i3 + 1] = Math.max(0.05, pPos[i3 + 1] + pVel[i3 + 1] * dt);
            pPos[i3 + 2] += pVel[i3 + 2] * dt;
            _dummy.position.set(pPos[i3], pPos[i3 + 1], pPos[i3 + 2]);
            partAlphas[pi] = curOp;
          } else {
            pLocalY[pi] += pSpd[pi] * dt;
            if (pLocalY[pi] > height) {
              pLocalY[pi] = 0;
              pLocalX[pi] = (Math.random() - 0.5) * fullW * 0.94;
            }
            var lx = pLocalX[pi];
            var ly = pLocalY[pi];
            _dummy.position.set(ox + lx * cosY, oy + ly, oz - lx * sinY);
            var hEnv = Math.sin((ly / height) * Math.PI);
            partAlphas[pi] = hEnv * 0.8 * curOp;
          }
          faceFixedCamera(_dummy, 0);
          var ps = 0.65 + 0.45 * Math.sin(loopTime * 3.2 + pi);
          _dummy.scale.set(ps, ps, ps);
          _dummy.updateMatrix();
          partMesh.setMatrixAt(pi, _dummy.matrix);
        }
        partMesh.instanceMatrix.needsUpdate = true;
        partAlphaAttr.needsUpdate = true;
      },
      isDone: function () {
        return done;
      },
      dispose: function () {
        ctx.scene.remove(root);
        ctx.scene.remove(partMesh); partMesh.dispose();
        darkMat.dispose();
        curtainMat.dispose();
        for (var i = 0; i < slotMats.length; i++) {
          slotMats[i].dispose();
        }
        partGeo.dispose();
      }
    };
  }
};

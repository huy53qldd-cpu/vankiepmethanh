// src/vfx/effects/an_trien_roi.js
// An trien roi tu tinh anh (DUY TRI), nhat vao nguc nguoi choi o nhip tan bien

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var _baseGeo = null;
var _bottomGeo = null;
var _knobShellGeo = null;
var _knobHeadGeo = null;
var _backingGeo = null;
var _pillarGeo = null;
var _ringGeo = null;
var _partGeo = null;

var _bronzeMatBase = null;
var _crimsonMatBase = null;
var _backingMatBase = null;
var _pillarMatBase = null;
var _ringMatBase = null;
var _partMatBase = null;

var _dummy = new THREE.Object3D();

var METAL_VERT = [
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'void main() {',
  '  vec4 wp = modelMatrix * vec4(position, 1.0);',
  '  vNormalW = normalize(mat3(modelMatrix) * normal);',
  '  vViewDirW = normalize(cameraPosition - wp.xyz);',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}'
].join('\n');

var METAL_FRAG = [
  'uniform vec3 uBaseColor;',
  'uniform vec3 uSpecColor;',
  'uniform float uOpacity;',
  'uniform float uFlash;',
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'void main() {',
  '  vec3 n = normalize(vNormalW);',
  '  vec3 v = normalize(vViewDirW);',
  '  vec3 l = normalize(vec3(0.55, 0.82, 0.45));',
  '  float diff = max(dot(n, l), 0.0);',
  '  vec3 h = normalize(l + v);',
  '  float spec = pow(max(dot(n, h), 0.0), 20.0);',
  '  float ndv = max(dot(n, v), 0.0);',
  '  float rim = pow(1.0 - ndv, 2.2);',
  '  // Vien toi manh o goc nhin liec giup than vang va de do tach ro khoi nen',
  '  float darkEdge = smoothstep(0.0, 0.28, ndv);',
  '  vec3 col = uBaseColor * (0.45 + 0.65 * diff) + uSpecColor * (spec * 0.85 + rim * 0.35);',
  '  col *= mix(0.45, 1.0, darkEdge);',
  '  col = mix(col, vec3(1.0, 0.98, 0.88), uFlash * 0.65);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var BACKING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var BACKING_FRAG = [
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float a = (1.0 - smoothstep(0.15, 0.95, r)) * 0.52 * uOpacity;',
  '  if (a < 0.005) discard;',
  '  gl_FragColor = vec4(0.06, 0.03, 0.01, a);',
  '}'
].join('\n');

var PILLAR_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'varying float vLocalY;',
  'void main() {',
  '  vUv = uv;',
  '  vLocalY = position.y;',
  '  vec4 wp = modelMatrix * vec4(position, 1.0);',
  '  vNormalW = normalize(mat3(modelMatrix) * normal);',
  '  vViewDirW = normalize(cameraPosition - wp.xyz);',
  '  gl_Position = projectionMatrix * viewMatrix * wp;',
  '}'
].join('\n');

var PILLAR_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormalW;',
  'varying vec3 vViewDirW;',
  'varying float vLocalY;',
  'void main() {',
  '  float ndv = abs(dot(normalize(vNormalW), normalize(vViewDirW)));',
  '  float edgeSoft = smoothstep(0.05, 0.55, ndv);',
  '  float hFade = 1.0 - smoothstep(0.05, 0.98, vUv.y);',
  '  hFade = hFade * hFade;',
  '  float botFade = smoothstep(0.0, 0.05, vUv.y);',
  '  // Doan quanh an (y: 0.5 .. 1.7) gan nhu trong suot de khong che an',
  '  float lowCut = 1.0 - smoothstep(0.35, 0.65, vLocalY);',
  '  float highCut = smoothstep(1.55, 1.95, vLocalY);',
  '  float sealGap = clamp(max(lowCut, highCut) + 0.08, 0.0, 1.0);',
  '  float streak = 0.75 + 0.25 * sin(vUv.x * 18.8495 + uTime * 2.4) * sin(vUv.y * 8.0 - uTime * 3.5);',
  '  float a = edgeSoft * hFade * botFade * sealGap * streak * 0.65 * uOpacity;',
  '  if (a < 0.005) discard;',
  '  vec3 col = mix(vec3(1.0, 0.76, 0.24), vec3(1.0, 0.96, 0.78), edgeSoft * 0.6 + (1.0 - vUv.y) * 0.3);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var RING_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float pulse = 0.85 + 0.15 * sin(uTime * 3.6);',
  '  float outer = 1.0 - smoothstep(0.05, 0.14, abs(r - 0.82));',
  '  float inner = 1.0 - smoothstep(0.04, 0.10, abs(r - 0.52));',
  '  float glow = (1.0 - smoothstep(0.0, 0.95, r)) * 0.30;',
  '  float a = clamp((outer * 0.9 + inner * 0.55 + glow) * pulse, 0.0, 1.0) * uOpacity;',
  '  if (a < 0.005) discard;',
  '  vec3 col = mix(vec3(1.0, 0.72, 0.18), vec3(1.0, 0.97, 0.80), outer * 0.65);',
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
  '  vec3 col = mix(vec3(1.0, 0.78, 0.25), vec3(1.0, 0.98, 0.85), 1.0 - r);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function ensureShared() {
  if (_baseGeo) return;
  // Phong an len 1.7 lan (~0.55m): than dong vang + de do son day ro + num rua/lan
  _baseGeo = new THREE.BoxGeometry(0.55, 0.28, 0.55);
  _bottomGeo = new THREE.BoxGeometry(0.52, 0.10, 0.52);
  _knobShellGeo = new THREE.OctahedronGeometry(0.19, 1);
  _knobHeadGeo = new THREE.BoxGeometry(0.14, 0.14, 0.17);
  _backingGeo = new THREE.PlaneGeometry(1.15, 1.15);

  _pillarGeo = new THREE.CylinderGeometry(0.18, 0.25, 5.0, 16, 1, true);
  _pillarGeo.translate(0, 2.5, 0);

  _ringGeo = new THREE.PlaneGeometry(1.2, 1.2);
  _ringGeo.rotateX(-Math.PI * 0.5);

  _partGeo = new THREE.PlaneGeometry(0.14, 0.14);

  _bronzeMatBase = new THREE.ShaderMaterial({
    vertexShader: METAL_VERT,
    fragmentShader: METAL_FRAG,
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uBaseColor: { value: new THREE.Color(0xe5ae30) },
      uSpecColor: { value: new THREE.Color(0xfff5c8) },
      uOpacity: { value: 1.0 },
      uFlash: { value: 0.0 }
    }
  });

  _crimsonMatBase = new THREE.ShaderMaterial({
    vertexShader: METAL_VERT,
    fragmentShader: METAL_FRAG,
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending,
    uniforms: {
      uBaseColor: { value: new THREE.Color(0xd92018) },
      uSpecColor: { value: new THREE.Color(0xff9e7c) },
      uOpacity: { value: 1.0 },
      uFlash: { value: 0.0 }
    }
  });

  _backingMatBase = new THREE.ShaderMaterial({
    vertexShader: BACKING_VERT,
    fragmentShader: BACKING_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uOpacity: { value: 1.0 }
    }
  });

  _pillarMatBase = new THREE.ShaderMaterial({
    vertexShader: PILLAR_VERT,
    fragmentShader: PILLAR_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0.0 },
      uOpacity: { value: 1.0 }
    }
  });

  _ringMatBase = new THREE.ShaderMaterial({
    vertexShader: BACKING_VERT,
    fragmentShader: RING_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0.0 },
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
  id: 'an_trien_roi',
  budget: { low: 10, mid: 30, high: 80 },
  create: function (ctx) {
    ensureShared();

    var quality = ctx.quality || 'mid';
    var partCount = quality === 'low' ? 10 : (quality === 'mid' ? 30 : 80);
    var scaleMul = ctx.radius || 1.0;

    var ox = ctx.origin.x;
    var oy = ctx.origin.y;
    var oz = ctx.origin.z;

    var root = new THREE.Group();
    root.position.set(ox, oy, oz);
    ctx.scene.add(root);

    // Quang toi nhe sau an (quay ve camera, ve truoc an)
    var backingMat = _backingMatBase.clone();
    var backingMesh = new THREE.Mesh(_backingGeo, backingMat);
    backingMesh.renderOrder = 23;
    backingMesh.frustumCulled = false;
    ctx.scene.add(backingMesh);

    // Chiec an 3D (ve SAU cot sang: renderOrder 25)
    var bronzeMat = _bronzeMatBase.clone();
    var crimsonMat = _crimsonMatBase.clone();
    var sealGroup = new THREE.Group();
    var sealSpin = new THREE.Group();
    sealGroup.add(sealSpin);

    var baseMesh = new THREE.Mesh(_baseGeo, bronzeMat);
    baseMesh.position.y = 0.05;
    baseMesh.renderOrder = 25;
    sealSpin.add(baseMesh);

    var botMesh = new THREE.Mesh(_bottomGeo, crimsonMat);
    botMesh.position.y = -0.14;
    botMesh.renderOrder = 25;
    sealSpin.add(botMesh);

    var shellKnob = new THREE.Mesh(_knobShellGeo, bronzeMat);
    shellKnob.scale.set(1.0, 0.72, 1.15);
    shellKnob.position.set(0, 0.28, -0.02);
    shellKnob.renderOrder = 25;
    sealSpin.add(shellKnob);

    var headKnob = new THREE.Mesh(_knobHeadGeo, bronzeMat);
    headKnob.position.set(0, 0.33, 0.18);
    headKnob.renderOrder = 25;
    sealSpin.add(headKnob);

    // Nghieng an ~18 do de thay ro mat ben va de do son
    sealGroup.rotation.x = 0.31;
    sealGroup.scale.set(scaleMul, scaleMul, scaleMul);
    root.add(sealGroup);

    // Cot sang vang kim cao 5m, day rong 0.5m (ve TRUOC an: renderOrder 21)
    var pillarMat = _pillarMatBase.clone();
    var pillarMesh = new THREE.Mesh(_pillarGeo, pillarMat);
    pillarMesh.scale.set(scaleMul, 1.0, scaleMul);
    pillarMesh.renderOrder = 21;
    pillarMesh.frustumCulled = false;
    root.add(pillarMesh);

    // Vong sang duoi dat ban kinh 0.6m
    var ringMat = _ringMatBase.clone();
    var ringMesh = new THREE.Mesh(_ringGeo, ringMat);
    ringMesh.position.y = 0.03;
    ringMesh.scale.set(scaleMul, 1.0, scaleMul);
    ringMesh.renderOrder = 19;
    ringMesh.frustumCulled = false;
    root.add(ringMesh);

    // Hat vang bay len
    var partGeo = _partGeo.clone();
    var partAlphas = new Float32Array(partCount);
    var partAlphaAttr = new THREE.InstancedBufferAttribute(partAlphas, 1);
    partGeo.setAttribute('aAlpha', partAlphaAttr);
    var partMesh = new THREE.InstancedMesh(partGeo, _partMatBase, partCount);
    partMesh.renderOrder = 22;
    partMesh.frustumCulled = false;
    ctx.scene.add(partMesh);

    var pPos = new Float32Array(partCount * 3);
    var pSpd = new Float32Array(partCount);
    var pAng = new Float32Array(partCount);
    var pRad = new Float32Array(partCount);
    var pLife = new Float32Array(partCount);
    for (var i = 0; i < partCount; i++) {
      pAng[i] = Math.random() * Math.PI * 2;
      pRad[i] = (0.18 + Math.random() * 0.45) * scaleMul;
      pSpd[i] = 0.55 + Math.random() * 0.85;
      pLife[i] = Math.random();
      var i3 = i * 3;
      pPos[i3] = ox + Math.cos(pAng[i]) * pRad[i];
      pPos[i3 + 1] = oy + 0.1 + pLife[i] * 2.2;
      pPos[i3 + 2] = oz + Math.sin(pAng[i]) * pRad[i];
    }

    var curPhase = 'charge';
    var loopTime = 0;
    var fadeElapsed = 0;
    var fadeStartPos = new THREE.Vector3(ox, oy + 1.0, oz);
    var done = false;

    function updateBacking(wx, wy, wz, sc, op) {
      // Dich nhe ve phia -X -Z (ra sau an so voi camera +X +Z)
      backingMesh.position.set(wx - 0.18, wy - 0.12, wz - 0.18);
      faceFixedCamera(backingMesh, 0);
      backingMesh.scale.set(sc, sc, sc);
      backingMat.uniforms.uOpacity.value = op;
    }

    return {
      onPhase: function (phase) {
        curPhase = phase;
        if (phase === 'fade') {
          fadeElapsed = 0;
          fadeStartPos.set(
            ox + sealGroup.position.x,
            oy + sealGroup.position.y,
            oz + sealGroup.position.z
          );
        }
      },
      update: function (dt, phase, tMs) {
        if (done) return;
        loopTime += dt;
        pillarMat.uniforms.uTime.value = loopTime;
        ringMat.uniforms.uTime.value = loopTime;

        var chargeMs = Math.max(1, ctx.timing.charge || 400);
        var fadeMs = Math.max(1, ctx.timing.fade || 300);

        if (curPhase === 'charge') {
          var p = Math.min(1, tMs / chargeMs);
          var ease = 1 - Math.pow(1 - p, 3);
          var arcY = ease * 1.0 + Math.sin(p * Math.PI) * 0.35;
          var arcX = Math.sin(p * Math.PI) * 0.22;
          sealGroup.position.set(arcX, arcY, 0);
          sealSpin.rotation.y = p * Math.PI * 1.5;
          var sc = scaleMul * (0.45 + 0.55 * ease);
          sealGroup.scale.set(sc, sc, sc);

          bronzeMat.uniforms.uOpacity.value = ease;
          crimsonMat.uniforms.uOpacity.value = ease;
          bronzeMat.uniforms.uFlash.value = (1 - ease) * 0.65;
          pillarMat.uniforms.uOpacity.value = ease;
          ringMat.uniforms.uOpacity.value = ease;
          updateBacking(ox + arcX, oy + arcY, oz, sc, ease);
        } else if (curPhase === 'burst') {
          var bobY = 1.0 + Math.sin(loopTime * 2.8) * 0.11;
          sealGroup.position.set(0, bobY, 0);
          sealSpin.rotation.y = loopTime * 1.1;
          sealGroup.scale.set(scaleMul, scaleMul, scaleMul);

          bronzeMat.uniforms.uOpacity.value = 1.0;
          crimsonMat.uniforms.uOpacity.value = 1.0;
          bronzeMat.uniforms.uFlash.value = 0.08 + 0.08 * Math.sin(loopTime * 4.0);
          pillarMat.uniforms.uOpacity.value = 1.0;
          ringMat.uniforms.uOpacity.value = 1.0;
          updateBacking(ox, oy + bobY, oz, scaleMul, 1.0);
        } else if (curPhase === 'fade') {
          fadeElapsed += dt * 1000;
          var fp = Math.min(1, fadeElapsed / fadeMs);
          var fe = fp * fp;

          var tx = ctx.targetPoint ? ctx.targetPoint.x : ox;
          var ty = (ctx.targetPoint ? ctx.targetPoint.y : oy) + 1.0;
          var tz = ctx.targetPoint ? ctx.targetPoint.z : oz;

          var curX = fadeStartPos.x + (tx - fadeStartPos.x) * fe;
          var curY = fadeStartPos.y + (ty - fadeStartPos.y) * fe + Math.sin(fp * Math.PI) * 0.25;
          var curZ = fadeStartPos.z + (tz - fadeStartPos.z) * fe;
          sealGroup.position.set(curX - ox, curY - oy, curZ - oz);
          sealSpin.rotation.y += dt * 10.0;
          var fsc = scaleMul * Math.max(0.05, 1.0 - fp * 0.85);
          sealGroup.scale.set(fsc, fsc, fsc);

          var fOp = 1.0 - fp;
          bronzeMat.uniforms.uOpacity.value = fOp;
          crimsonMat.uniforms.uOpacity.value = fOp;
          bronzeMat.uniforms.uFlash.value = fp;
          updateBacking(curX, curY, curZ, fsc, fOp * fOp);

          pillarMesh.scale.set(scaleMul * (1.0 - fp * 0.8), 1.0 - fp * 0.65, scaleMul * (1.0 - fp * 0.8));
          pillarMat.uniforms.uOpacity.value = fOp * fOp;
          ringMat.uniforms.uOpacity.value = fOp * fOp;

          if (fadeElapsed >= fadeMs) {
            done = true;
          }
        }

        // Cap nhat hat vang
        var tPx = ctx.targetPoint ? ctx.targetPoint.x : ox;
        var tPy = (ctx.targetPoint ? ctx.targetPoint.y : oy) + 1.0;
        var tPz = ctx.targetPoint ? ctx.targetPoint.z : oz;

        for (var pi = 0; pi < partCount; pi++) {
          var j3 = pi * 3;
          if (curPhase === 'fade') {
            var pull = Math.min(1, dt * 11.0);
            pPos[j3] += (tPx - pPos[j3]) * pull;
            pPos[j3 + 1] += (tPy - pPos[j3 + 1]) * pull;
            pPos[j3 + 2] += (tPz - pPos[j3 + 2]) * pull;
            partAlphas[pi] = Math.max(0, 1 - fadeElapsed / fadeMs);
          } else {
            pLife[pi] = (pLife[pi] + dt * pSpd[pi] * 0.45) % 1.0;
            var l = pLife[pi];
            var ang = pAng[pi] + loopTime * 0.9;
            var rr = pRad[pi] * (1.0 - l * 0.4);
            pPos[j3] = ox + Math.cos(ang) * rr;
            pPos[j3 + 1] = oy + 0.12 + l * 2.5;
            pPos[j3 + 2] = oz + Math.sin(ang) * rr;
            var env = Math.sin(l * Math.PI);
            var phaseOp = curPhase === 'charge' ? Math.min(1, tMs / chargeMs) : 1.0;
            partAlphas[pi] = env * 0.85 * phaseOp;
          }
          _dummy.position.set(pPos[j3], pPos[j3 + 1], pPos[j3 + 2]);
          faceFixedCamera(_dummy, 0);
          var ps = 0.7 + 0.45 * Math.sin(loopTime * 4.0 + pi);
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
        ctx.scene.remove(backingMesh);
        ctx.scene.remove(partMesh); partMesh.dispose();
        bronzeMat.dispose();
        crimsonMat.dispose();
        backingMat.dispose();
        pillarMat.dispose();
        ringMat.dispose();
        partGeo.dispose();
      }
    };
  }
};

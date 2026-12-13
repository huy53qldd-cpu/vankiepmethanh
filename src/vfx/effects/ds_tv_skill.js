// src/vfx/effects/ds_tv_skill.js
// Tù và Đấu sĩ: hồi kèn trận Đại Việt vang 1 nhịp ra chu vi 9m rồi CO XOÁY HÚT NGƯỢC 3 đợt sóng âm trống đồng
// và dải gió uốn cong cuốn quái con về sát chân Đấu sĩ, kết thúc bằng ấn hộ thể dưới chân.

import * as THREE from 'three';

var sharedRingGeo = null;
var sharedRingMat = null;
var sharedStreakGeo = null;
var sharedStreakMat = null;
var sharedSwirlGeo = null;
var sharedSwirlMat = null;

var RING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uRot;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0 || r < 0.52) discard;',
  '  float ang = atan(p.y, p.x) + uRot;',
  '  // Sóng âm đứt nhịp khắc răng cưa trống đồng Đông Sơn (không phải vòng tròn vector liền nét)',
  '  float arcBreak = smoothstep(-0.35, 0.25, sin(ang * 6.0));',
  '  float outerBand = smoothstep(0.89, 0.94, r) * (1.0 - smoothstep(0.96, 1.0, r));',
  '  float innerTeeth = step(0.1, sin(ang * 32.0)) * smoothstep(0.80, 0.83, r) * (1.0 - smoothstep(0.86, 0.885, r));',
  '  float pullTail = smoothstep(0.56, 0.92, r) * (1.0 - smoothstep(0.94, 0.98, r)) * (0.45 + 0.55 * sin(ang * 12.0 - r * 14.0)) * 0.26;',
  '  float mask = (outerBand * (0.45 + 0.55 * arcBreak) + innerTeeth * 0.65 * arcBreak + pullTail);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(outerBand + innerTeeth * 0.6, 0.0, 1.0));',
  '  col = mix(col, uGlow, outerBand * arcBreak * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var STREAK_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  // Uốn cong nhẹ dải gió theo chiều xoáy hút tâm (không cứng thẳng như vạch thước kẻ)',
  '  vec3 pos = position;',
  '  float bend = (uv.y - 0.5);',
  '  pos.x += (bend * bend - 0.25) * 0.42;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

var STREAK_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float head = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));',
  '  float across = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5));',
  '  float alpha = head * across * across * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.35 + 0.65 * (1.0 - vUv.y));',
  '  col = mix(col, uGlow, across * (1.0 - smoothstep(0.0, 0.35, vUv.y)) * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SWIRL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float spiral = sin(ang * 4.0 + r * 11.0 + uProgress * 14.0);',
  '  float mask = smoothstep(0.14, 0.32, r) * (1.0 - smoothstep(0.72, 0.99, r));',
  '  float sun = pow(abs(cos((ang - uProgress * 2.0) * 6.0)), 6.0) * smoothstep(0.2, 0.5, r) * (1.0 - smoothstep(0.5, 0.85, r));',
  '  float band = smoothstep(0.15, 0.88, spiral) * 0.7 + sun * 0.55;',
  '  float alpha = band * mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(band, 0.0, 1.0));',
  '  col = mix(col, uGlow, sun * 0.5);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  var geo = new THREE.PlaneGeometry(2.0, 2.0);
  geo.rotateX(-Math.PI / 2);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getStreakGeometry() {
  if (sharedStreakGeo) return sharedStreakGeo;
  var geo = new THREE.PlaneGeometry(0.22, 1.85, 1, 8);
  geo.rotateX(-Math.PI / 2);
  sharedStreakGeo = geo;
  return sharedStreakGeo;
}

function getSwirlGeometry() {
  if (sharedSwirlGeo) return sharedSwirlGeo;
  var geo = new THREE.PlaneGeometry(3.1, 3.1);
  geo.rotateX(-Math.PI / 2);
  sharedSwirlGeo = geo;
  return sharedSwirlGeo;
}

function getRingBaseMaterial() {
  if (sharedRingMat) return sharedRingMat;
  sharedRingMat = new THREE.ShaderMaterial({
    vertexShader: RING_VERT,
    fragmentShader: RING_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uRot: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedRingMat;
}

function getStreakBaseMaterial() {
  if (sharedStreakMat) return sharedStreakMat;
  sharedStreakMat = new THREE.ShaderMaterial({
    vertexShader: STREAK_VERT,
    fragmentShader: STREAK_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedStreakMat;
}

function getSwirlBaseMaterial() {
  if (sharedSwirlMat) return sharedSwirlMat;
  sharedSwirlMat = new THREE.ShaderMaterial({
    vertexShader: RING_VERT,
    fragmentShader: SWIRL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedSwirlMat;
}

export default {
  id: 'ds_tv_skill',
  budget: { low: 20, mid: 60, high: 140 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var maxRadius = ctx.radius || 9.0;
    var timing = ctx.timing || { charge: 300, burst: 900, fade: 400 };

    var root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    var swirlMat = getSwirlBaseMaterial().clone();
    swirlMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    };
    var swirlMesh = new THREE.Mesh(getSwirlGeometry(), swirlMat);
    swirlMesh.position.y = 0.06;
    swirlMesh.visible = true;
    root.add(swirlMesh);

    // Vòng 0: tiếng kèn lan nhanh mở biên 9m; Vòng 1 & 2: sóng âm CO NGƯỢC từ 9m hút mạnh về tâm
    var rings = [];
    var ringMats = [];
    for (var r = 0; r < 3; r++) {
      var rMat = getRingBaseMaterial().clone();
      rMat.uniforms = {
        uPrimary: { value: palette.primary.clone() },
        uSecondary: { value: palette.secondary.clone() },
        uGlow: { value: palette.glow.clone() },
        uOpacity: { value: 0 },
        uRot: { value: r * 1.1 }
      };
      var rMesh = new THREE.Mesh(getRingGeometry(), rMat);
      rMesh.position.y = 0.045 + r * 0.008;
      rMesh.visible = false;
      root.add(rMesh);
      rings.push(rMesh);
      ringMats.push(rMat);
    }

    var streakCounts = { low: 18, mid: 44, high: 88 };
    var streakCount = streakCounts[quality] || 44;
    var streakMat = getStreakBaseMaterial().clone();
    streakMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var streakMesh = new THREE.InstancedMesh(getStreakGeometry(), streakMat, streakCount);
    streakMesh.frustumCulled = false;
    streakMesh.visible = false;
    root.add(streakMesh);

    var dummy = new THREE.Object3D();
    var streakData = [];
    for (var i = 0; i < streakCount; i++) {
      streakData.push({
        angle: (i / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35,
        phase: Math.random(),
        speed: 1.15 + Math.random() * 0.75,
        height: 0.08 + Math.random() * 0.55,
        scaleW: 0.75 + Math.random() * 0.65
      });
    }

    var phaseElapsed = 0;
    var burstTime = 0;
    var totalTime = 0;
    var done = false;

    function updateStreaks(dtSec, opacity) {
      streakMat.uniforms.uOpacity.value = opacity;
      for (var i = 0; i < streakCount; i++) {
        var d = streakData[i];
        d.phase += dtSec * d.speed;
        if (d.phase > 1.0) d.phase -= 1.0;

        var t = d.phase;
        // Hút gia tốc càng gần nhân vật càng xoáy nhanh
        var pull = Math.pow(t, 1.55);
        var curR = maxRadius * (1.0 - pull * 0.91);
        var curAng = d.angle + pull * 0.85;

        dummy.position.set(Math.sin(curAng) * curR, d.height * (1.0 - pull * 0.5), Math.cos(curAng) * curR);
        dummy.rotation.set(0, curAng + 0.28, 0);
        var env = Math.sin(t * Math.PI);
        var lenScale = (0.55 + pull * 0.95) * (0.45 + 0.55 * env);
        dummy.scale.set(d.scaleW * (0.5 + 0.5 * env), 1, lenScale);
        dummy.updateMatrix();
        streakMesh.setMatrixAt(i, dummy.matrix);
      }
      streakMesh.instanceMatrix.needsUpdate = true;
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          swirlMesh.visible = true;
        } else if (phase === 'burst') {
          burstTime = 0;
          streakMesh.visible = true;
          for (var i = 0; i < 3; i++) rings[i].visible = true;
          return { shake: 0.16 };
        }
        return null;
      },

      update: function (dt, phase) {
        if (done) return;
        root.position.copy(ctx.origin);
        phaseElapsed += dt * 1000;
        totalTime += dt;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          swirlMat.uniforms.uProgress.value = totalTime;
          swirlMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI * 0.85) * 0.82;
          var s = 1.45 - ct * 0.65;
          swirlMesh.scale.set(s, 1, s);
        } else if (phase === 'burst') {
          var bDurSec = Math.max(0.1, timing.burst / 1000);
          burstTime += dt;
          var bp = Math.min(1, burstTime / bDurSec);

          // Xoáy hộ thể dưới chân Đấu sĩ (+20% thủ)
          swirlMat.uniforms.uProgress.value = totalTime * 1.4;
          swirlMat.uniforms.uOpacity.value = 0.58 * (1.0 - bp * 0.25);
          swirlMesh.scale.set(0.88, 1, 0.88);

          // Vòng 0: tiếng tù và phóng nhanh ra biên 9m trong 0.28s đầu để báo tầm chiêu
          var outT = Math.min(1, burstTime / (bDurSec * 0.3));
          var outEase = 1.0 - Math.pow(1.0 - outT, 2.4);
          var r0 = 0.8 + (maxRadius - 0.8) * outEase;
          rings[0].scale.set(r0, 1, r0);
          ringMats[0].uniforms.uRot.value = totalTime * 0.6;
          ringMats[0].uniforms.uOpacity.value = (1.0 - Math.pow(outT, 2.2)) * 0.65;

          // Vòng 1 & 2: CO XOÁY NGƯỢC từ biên 9m hút vào tâm nhân vật
          var pullDelays = [0.1, 0.36];
          for (var k = 0; k < 2; k++) {
            var idx = k + 1;
            var pt = (burstTime - pullDelays[k] * bDurSec) / (bDurSec * 0.64);
            if (pt <= 0 || pt >= 1.05) {
              ringMats[idx].uniforms.uOpacity.value = 0;
            } else {
              var pc = Math.min(1, pt);
              var pullIn = Math.pow(pc, 1.5);
              var curR = maxRadius * (1.0 - pullIn * 0.91);
              rings[idx].scale.set(curR, 1, curR);
              ringMats[idx].uniforms.uRot.value = -totalTime * (1.2 + k * 0.5);
              var bell = Math.sin(pc * Math.PI);
              ringMats[idx].uniforms.uOpacity.value = bell * 0.76;
            }
          }

          updateStreaks(dt, 0.72);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var op = 1.0 - ft;
          swirlMat.uniforms.uProgress.value = totalTime * 1.4;
          swirlMat.uniforms.uOpacity.value = 0.45 * op * op;
          for (var j = 0; j < 3; j++) {
            ringMats[j].uniforms.uOpacity.value *= op;
          }
          updateStreaks(dt, op * 0.55);
          if (ft >= 1.0) done = true;
        }
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(root);
        if (streakMesh) streakMesh.dispose();
        swirlMat.dispose();
        streakMat.dispose();
        for (var i = 0; i < 3; i++) ringMats[i].dispose();
      }
    };
  }
};

// src/vfx/effects/ds_tv_skill.js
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
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  // Vong song am manh, khong phai dia dac',
  '  float ring = smoothstep(0.86, 0.93, r) * (1.0 - smoothstep(0.95, 1.0, r));',
  '  float core = smoothstep(0.91, 0.94, r) * (1.0 - smoothstep(0.94, 0.97, r));',
  '  float alpha = ring * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.55);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var STREAK_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var STREAK_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  // Vet gio manh nhon hai dau',
  '  float along = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));',
  '  float across = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5));',
  '  float alpha = along * across * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, across * 0.45);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SWIRL_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var SWIRL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float ang = atan(p.y, p.x);',
  '  // Luong khi cuon vao trong nhu hit hoi',
  '  float spiral = sin(ang * 3.0 + r * 10.0 - uProgress * 12.0);',
  '  float mask = smoothstep(0.15, 0.35, r) * (1.0 - smoothstep(0.65, 0.98, r));',
  '  float band = smoothstep(0.2, 0.85, spiral);',
  '  float alpha = band * mask * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, band * 0.4);',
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
  // Dai gio nam ngang theo truc Z, dai 1.4m, rong 0.16m
  var geo = new THREE.PlaneGeometry(0.16, 1.4);
  geo.rotateX(-Math.PI / 2);
  sharedStreakGeo = geo;
  return sharedStreakGeo;
}

function getSwirlGeometry() {
  if (sharedSwirlGeo) return sharedSwirlGeo;
  var geo = new THREE.PlaneGeometry(2.8, 2.8);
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
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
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
    vertexShader: SWIRL_VERT,
    fragmentShader: SWIRL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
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
    var origin = ctx.origin.clone();
    var maxRadius = ctx.radius || 9.0;
    var timing = ctx.timing || { charge: 300, burst: 900, fade: 400 };

    var root = new THREE.Group();
    root.position.copy(origin);
    scene.add(root);

    // 1. Tu luc: luong khi cuon quanh nhan vat
    var swirlMat = getSwirlBaseMaterial().clone();
    swirlMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uProgress: { value: 0 },
      uOpacity: { value: 0 }
    };
    var swirlMesh = new THREE.Mesh(getSwirlGeometry(), swirlMat);
    swirlMesh.position.y = 0.6;
    swirlMesh.visible = false;
    root.add(swirlMesh);

    // 2. 3 vong song am manh lan ra toi 9m tren mat dat
    var rings = [];
    var ringMats = [];
    var ringDelays = [0, 0.24, 0.48];
    for (var r = 0; r < 3; r++) {
      var rMat = getRingBaseMaterial().clone();
      rMat.uniforms = {
        uPrimary: { value: palette.primary.clone() },
        uGlow: { value: palette.glow.clone() },
        uOpacity: { value: 0 }
      };
      var rMesh = new THREE.Mesh(getRingGeometry(), rMat);
      rMesh.position.y = 0.04 + r * 0.01;
      rMesh.visible = false;
      root.add(rMesh);
      rings.push(rMesh);
      ringMats.push(rMat);
    }

    // 3. Cac vet gio chay nguoc tu mep vong vao tam (luc hut)
    var streakCounts = { low: 18, mid: 48, high: 100 };
    var streakCount = streakCounts[quality] || 48;
    var streakMat = getStreakBaseMaterial().clone();
    streakMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var streakMesh = new THREE.InstancedMesh(getStreakGeometry(), streakMat, streakCount);
    streakMesh.visible = false;
    root.add(streakMesh);

    var dummy = new THREE.Object3D();
    var streakData = [];
    for (var i = 0; i < streakCount; i++) {
      streakData.push({
        angle: (i / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
        phase: Math.random(),
        speed: 0.9 + Math.random() * 0.5,
        height: 0.2 + Math.random() * 0.75
      });
    }

    var phaseElapsed = 0;
    var burstTime = 0;
    var done = false;

    function updateStreaks(dtSec, opacity) {
      streakMat.uniforms.uOpacity.value = opacity;
      for (var i = 0; i < streakCount; i++) {
        var d = streakData[i];
        d.phase += dtSec * d.speed;
        if (d.phase > 1.0) d.phase -= 1.0;

        // Chay nguoc tu mep (maxRadius) vao tam (0.6m), hoi xoan nhe
        var t = d.phase;
        var eased = t * t;
        var curR = maxRadius * (1.0 - eased * 0.92);
        var curAng = d.angle + t * 0.45;

        dummy.position.set(Math.sin(curAng) * curR, d.height, Math.cos(curAng) * curR);
        // Huong dau vet gio vao tam
        dummy.rotation.set(0, curAng, 0);
        var lenScale = 0.6 + (1.0 - t) * 1.1;
        dummy.scale.set(1, 1, lenScale);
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
          swirlMesh.visible = false;
          burstTime = 0;
          streakMesh.visible = true;
          for (var i = 0; i < 3; i++) {
            rings[i].visible = true;
          }
          return { shake: 0.15 };
        } else if (phase === 'fade') {
          swirlMesh.visible = false;
        }
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          swirlMat.uniforms.uProgress.value = ct;
          swirlMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI) * 0.85;
          var s = 1.25 - ct * 0.55;
          swirlMesh.scale.set(s, 1, s);
        } else if (phase === 'burst') {
          var bDurSec = Math.max(0.1, timing.burst / 1000);
          burstTime += dt;

          for (var i = 0; i < 3; i++) {
            var localT = (burstTime - ringDelays[i]) / (bDurSec * 0.72);
            if (localT < 0) {
              ringMats[i].uniforms.uOpacity.value = 0;
            } else {
              var clamped = Math.min(1, localT);
              var curRadius = 0.6 + (maxRadius - 0.6) * clamped;
              rings[i].scale.set(curRadius, 1, curRadius);
              var fadeOut = 1.0 - Math.pow(clamped, 1.8);
              ringMats[i].uniforms.uOpacity.value = fadeOut * 0.85;
            }
          }

          updateStreaks(dt, 0.85);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var op = 1.0 - ft;
          for (var j = 0; j < 3; j++) {
            ringMats[j].uniforms.uOpacity.value = ringMats[j].uniforms.uOpacity.value * op;
          }
          updateStreaks(dt, op * 0.8);
          if (ft >= 1.0) {
            done = true;
          }
        }
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(root);
        swirlMat.dispose();
        streakMat.dispose();
        for (var i = 0; i < 3; i++) {
          ringMats[i].dispose();
        }
      }
    };
  }
};

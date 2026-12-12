// src/vfx/effects/ds_gi_attack.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var sharedLanceGeo = null;
var sharedLanceMat = null;
var sharedSpiralGeo = null;
var sharedSpiralMat = null;
var sharedGlintGeo = null;
var sharedGlintMat = null;

var LANCE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var LANCE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float streak = 0.65 + 0.35 * sin(vUv.x * 18.0 - uTime * 22.0);',
  '  float tipBright = smoothstep(0.55, 0.98, vUv.y);',
  '  float tailFade = smoothstep(0.0, 0.22, vUv.y);',
  '  float alpha = tailFade * streak * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.55 + 0.45 * vUv.y);',
  '  col = mix(col, uGlow, tipBright * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SPIRAL_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var SPIRAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float helix = fract(vUv.x * 2.0 + vUv.y * 2.5 - uTime * 4.5);',
  '  float band = 1.0 - smoothstep(0.0, 0.22, abs(helix - 0.5));',
  '  float ends = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.85, 1.0, vUv.y));',
  '  float alpha = band * ends * uOpacity * 0.85;',
  '  vec3 col = mix(uPrimary, uGlow, band * 0.4);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var GLINT_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var GLINT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float d = length(p);',
  '  float crossX = (1.0 - smoothstep(0.0, 0.08, abs(p.y))) * (1.0 - smoothstep(0.0, 0.48, abs(p.x)));',
  '  float crossY = (1.0 - smoothstep(0.0, 0.08, abs(p.x))) * (1.0 - smoothstep(0.0, 0.48, abs(p.y)));',
  '  float core = 1.0 - smoothstep(0.0, 0.22, d);',
  '  float alpha = clamp(core + max(crossX, crossY) * 0.85, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getLanceGeometry() {
  if (sharedLanceGeo) return sharedLanceGeo;
  var geo = new THREE.ConeGeometry(0.28, 1.0, 12, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedLanceGeo = geo;
  return sharedLanceGeo;
}

function getSpiralGeometry() {
  if (sharedSpiralGeo) return sharedSpiralGeo;
  var geo = new THREE.CylinderGeometry(0.14, 0.45, 1.0, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedSpiralGeo = geo;
  return sharedSpiralGeo;
}

function getGlintGeometry() {
  if (sharedGlintGeo) return sharedGlintGeo;
  sharedGlintGeo = new THREE.PlaneGeometry(0.9, 0.9);
  return sharedGlintGeo;
}

function getLanceBaseMaterial() {
  if (sharedLanceMat) return sharedLanceMat;
  sharedLanceMat = new THREE.ShaderMaterial({
    vertexShader: LANCE_VERT,
    fragmentShader: LANCE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedLanceMat;
}

function getSpiralBaseMaterial() {
  if (sharedSpiralMat) return sharedSpiralMat;
  sharedSpiralMat = new THREE.ShaderMaterial({
    vertexShader: SPIRAL_VERT,
    fragmentShader: SPIRAL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedSpiralMat;
}

function getGlintBaseMaterial() {
  if (sharedGlintMat) return sharedGlintMat;
  sharedGlintMat = new THREE.ShaderMaterial({
    vertexShader: GLINT_VERT,
    fragmentShader: GLINT_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedGlintMat;
}

export default {
  id: 'ds_gi_attack',
  budget: { low: 20, mid: 50, high: 120 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var origin = ctx.origin.clone();
    var direction = ctx.direction.clone().normalize();
    var range = ctx.range || ctx.radius || 4.0;
    var timing = ctx.timing || { charge: 60, burst: 120, fade: 200 };

    var yaw = Math.atan2(direction.x, direction.z);
    var thrustY = 1.1;

    var root = new THREE.Group();
    root.position.set(origin.x, origin.y + thrustY, origin.z);
    root.rotation.y = yaw;
    scene.add(root);

    var chargeGlintMat = getGlintBaseMaterial().clone();
    chargeGlintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var chargeGlint = new THREE.Mesh(getGlintGeometry(), chargeGlintMat);
    chargeGlint.position.copy(origin).addScaledVector(direction, 0.6);
    chargeGlint.position.y += thrustY;
    faceFixedCamera(chargeGlint, 0);
    chargeGlint.visible = false;
    scene.add(chargeGlint);

    var lanceMat = getLanceBaseMaterial().clone();
    lanceMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    };
    var lanceMesh = new THREE.Mesh(getLanceGeometry(), lanceMat);
    lanceMesh.visible = false;
    root.add(lanceMesh);

    var spiralMat = getSpiralBaseMaterial().clone();
    spiralMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    };
    var spiralMesh = new THREE.Mesh(getSpiralGeometry(), spiralMat);
    spiralMesh.visible = false;
    root.add(spiralMesh);

    var endGlintMat = getGlintBaseMaterial().clone();
    endGlintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var endGlint = new THREE.Mesh(getGlintGeometry(), endGlintMat);
    endGlint.position.copy(origin).addScaledVector(direction, range);
    endGlint.position.y += thrustY;
    faceFixedCamera(endGlint, 0.785);
    endGlint.visible = false;
    scene.add(endGlint);

    var sparks = null;
    var sparkCounts = { low: 10, mid: 28, high: 65 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      var spOrigin = origin.clone().addScaledVector(direction, 1.0);
      spOrigin.y += thrustY;
      sparks = createToeHat(scene, {
        origin: spOrigin,
        direction: direction,
        count: sparkCounts[quality] || 28,
        spreadAngle: 16,
        verticalSpread: 12,
        speedMin: 6.0,
        speedMax: 13.0,
        gravity: 2.0,
        drag: 2.8,
        sizeMin: 0.03,
        sizeMax: 0.08,
        stretch: 3.2,
        lifeMin: 0.12,
        lifeMax: 0.26,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.22
      });
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          chargeGlint.visible = true;
        } else if (phase === 'burst') {
          chargeGlint.visible = false;
          lanceMesh.visible = true;
          spiralMesh.visible = true;
          endGlint.visible = true;
          spawnSparks();
        } else if (phase === 'fade') {
          chargeGlint.visible = false;
        }
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        lanceMat.uniforms.uTime.value = totalTime;
        spiralMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          chargeGlintMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI) * 0.95;
          var cs = 0.5 + ct * 0.6;
          chargeGlint.scale.set(cs, cs, 1);
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);
          var reach = 1.0 - Math.pow(1.0 - bt, 3.0);
          var len = Math.max(0.2, range * reach);
          lanceMesh.position.z = 0;
          lanceMesh.scale.set(1, 1, len);
          lanceMat.uniforms.uOpacity.value = 0.95;

          spiralMesh.position.z = 0;
          spiralMesh.scale.set(1, 1, len);
          spiralMesh.rotation.z = totalTime * 14.0;
          spiralMat.uniforms.uOpacity.value = 0.8;

          var endT = Math.max(0, (bt - 0.5) * 2.0);
          endGlintMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.9;
          var es = 0.4 + endT * 0.8;
          endGlint.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var remain = Math.max(0.05, 1.0 - ft * 0.75);
          var offsetZ = range * (1.0 - remain);
          lanceMesh.position.z = offsetZ;
          lanceMesh.scale.set(1.0 - ft * 0.4, 1.0 - ft * 0.4, range * remain);
          lanceMat.uniforms.uOpacity.value = (1.0 - ft) * 0.95;

          spiralMesh.position.z = offsetZ;
          spiralMesh.scale.set(1.0 - ft * 0.3, 1.0 - ft * 0.3, range * remain);
          spiralMesh.rotation.z = totalTime * 14.0;
          spiralMat.uniforms.uOpacity.value = (1.0 - ft) * 0.75;

          endGlintMat.uniforms.uOpacity.value = (1.0 - ft) * 0.5;
          if (ft >= 1.0) {
            done = true;
          }
        }

        if (sparks && sparks.update) sparks.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(root);
        scene.remove(chargeGlint);
        scene.remove(endGlint);
        chargeGlintMat.dispose();
        lanceMat.dispose();
        spiralMat.dispose();
        endGlintMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      }
    };
  }
};

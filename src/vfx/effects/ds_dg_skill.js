// src/vfx/effects/ds_dg_skill.js
import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';

var DEG2RAD = Math.PI / 180;
var PER_SLASH_SPARKS = { low: 8, mid: 20, high: 42 };
var tmpPos = new THREE.Vector3();
var tmpDir = new THREE.Vector3();

var sharedGlintGeo = null;
var sharedGlintMat = null;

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
  '  float diag1 = 1.0 - smoothstep(0.0, 0.06, abs(p.x - p.y));',
  '  float diag2 = 1.0 - smoothstep(0.0, 0.06, abs(p.x + p.y));',
  '  float cut = 1.0 - smoothstep(0.1, 0.48, d);',
  '  float core = 1.0 - smoothstep(0.0, 0.18, d);',
  '  float alpha = clamp(core + max(diag1, diag2) * cut * 0.9, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uPrimary, uGlow, core * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getGlintGeometry() {
  if (sharedGlintGeo) return sharedGlintGeo;
  sharedGlintGeo = new THREE.PlaneGeometry(0.95, 0.95);
  return sharedGlintGeo;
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
  id: 'ds_dg_skill',
  budget: { low: 20, mid: 50, high: 100 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var origin = ctx.origin.clone();
    var direction = ctx.direction.clone().normalize();
    var radius = ctx.radius || 1.2;
    var yaw = Math.atan2(direction.x, direction.z);

    var hitY = 0.85;
    // Lui tam cung ve phia nguoi choi de phan giua cung cat dung than quai
    var slashX = origin.x - direction.x * (radius * 0.42);
    var slashY = origin.y + hitY;
    var slashZ = origin.z - direction.z * (radius * 0.42);

    var slashAngleRad = 110 * DEG2RAD;
    var slashWidth = Math.max(0.46, radius * 0.44);
    // Hai vet nghieng lech nhau ~70 do (+35 va -35) tao chu X ro tu camera tren cao
    var tiltRad = 35 * DEG2RAD;

    var slash1 = createChemRongMesh(scene, {
      angleRad: slashAngleRad,
      radius: radius,
      width: slashWidth,
      swing: 1,
      taper: 0.72,
      palette: palette,
      edgeBoost: 1.25,
      streakFreq: 16.0,
      additive: false,
      renderOrder: 13
    });
    slash1.mesh.position.set(slashX, slashY, slashZ);
    slash1.mesh.rotation.set(0, yaw, tiltRad);

    var slash2 = createChemRongMesh(scene, {
      angleRad: slashAngleRad,
      radius: radius,
      width: slashWidth,
      swing: -1,
      taper: 0.72,
      palette: palette,
      edgeBoost: 1.25,
      streakFreq: 16.0,
      additive: false,
      renderOrder: 14
    });
    slash2.mesh.position.set(slashX, slashY, slashZ);
    slash2.mesh.rotation.set(0, yaw, -tiltRad);

    var glintMat = getGlintBaseMaterial().clone();
    glintMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var glintMesh = new THREE.Mesh(getGlintGeometry(), glintMat);
    glintMesh.position.set(origin.x, slashY, origin.z);
    faceFixedCamera(glintMesh, 0);
    glintMesh.visible = false;
    scene.add(glintMesh);

    var sparks1 = null;
    var sparks2 = null;
    var slash2Started = false;
    var slash1Time = 0;
    var slash2Time = 0;
    var phaseTime = 0;
    var totalTime = 0;
    var done = false;
    var disposed = false;

    var tCharge = Math.max(0.01, (ctx.timing.charge || 40) * 0.001);
    var tFade = Math.max(0.01, (ctx.timing.fade || 250) * 0.001);
    var slashAnimDur = 0.11;
    var secondDelay = 0.18;

    function spawnSparks(swing) {
      var count = PER_SLASH_SPARKS[quality] || PER_SLASH_SPARKS.mid;
      tmpPos.set(origin.x, slashY, origin.z);
      tmpDir.set(
        direction.z * swing * 0.85 + direction.x * 0.35,
        swing * 0.35,
        -direction.x * swing * 0.85 + direction.z * 0.35
      ).normalize();

      return createToeHat(scene, {
        origin: tmpPos,
        direction: tmpDir,
        count: count,
        spreadAngle: 40,
        verticalSpread: 25,
        speedMin: 3.8,
        speedMax: 8.5,
        gravity: 7.5,
        drag: 2.6,
        sizeMin: 0.04,
        sizeMax: 0.09,
        stretch: 2.8,
        lifeMin: 0.1,
        lifeMax: 0.24,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.24
      });
    }

    function updateSlashUniforms(slashObj, ageSec) {
      var p = Math.min(1, ageSec / slashAnimDur);
      var easeOut = 1.0 - Math.pow(1.0 - p, 2.6);
      var u = slashObj.uniforms;
      u.uTime.value = totalTime;
      u.uHead.value = easeOut * 1.14;
      if (ageSec <= slashAnimDur) {
        u.uTail.value = Math.max(0, (p - 0.65) * 0.32);
        u.uErode.value = 0.0;
        u.uOpacity.value = Math.min(1.0, p * 5.0);
      } else {
        var fadeT = Math.min(1, (ageSec - slashAnimDur) / 0.18);
        u.uTail.value = 0.11 + fadeT * 1.05;
        u.uErode.value = fadeT * 1.05;
        u.uOpacity.value = Math.max(0, 1.0 - fadeT * 0.95);
      }
    }

    return {
      onPhase: function (phase) {
        phaseTime = 0;
        if (phase === 'charge') {
          glintMesh.visible = true;
        } else if (phase === 'burst') {
          glintMesh.visible = false;
          slash1.mesh.visible = true;
          slash1Time = 0;
          sparks1 = spawnSparks(1);
        } else if (phase === 'fade') {
          glintMesh.visible = false;
        }
      },

      update: function (dt, phase) {
        if (disposed) return;
        phaseTime += dt;
        totalTime += dt;

        if (phase === 'charge') {
          var cp = Math.min(1, phaseTime / tCharge);
          glintMat.uniforms.uOpacity.value = Math.sin(cp * Math.PI) * 0.95;
          var s = 0.45 + cp * 0.55;
          glintMesh.scale.set(s, s, 1);
        } else if (phase === 'burst') {
          slash1Time += dt;
          updateSlashUniforms(slash1, slash1Time);

          if (!slash2Started && phaseTime >= secondDelay) {
            slash2Started = true;
            slash2.mesh.visible = true;
            slash2Time = 0;
            sparks2 = spawnSparks(-1);
            glintMesh.visible = true;
            glintMesh.scale.set(0.85, 0.85, 1);
            glintMat.uniforms.uOpacity.value = 0.85;
          }

          if (slash2Started) {
            slash2Time += dt;
            updateSlashUniforms(slash2, slash2Time);
            var gt = Math.min(1, slash2Time / 0.09);
            glintMat.uniforms.uOpacity.value = (1.0 - gt) * 0.85;
          }
        } else if (phase === 'fade') {
          var fp = Math.min(1, phaseTime / tFade);
          var op = Math.max(0, 1.0 - fp);

          slash1Time += dt;
          updateSlashUniforms(slash1, slash1Time);
          slash1.uniforms.uOpacity.value *= op;

          if (slash2Started) {
            slash2Time += dt;
            updateSlashUniforms(slash2, slash2Time);
            slash2.uniforms.uOpacity.value *= op;
          }

          if (fp >= 1 && (!sparks1 || sparks1.isFinished()) && (!sparks2 || sparks2.isFinished())) {
            done = true;
          }
        }

        if (sparks1) sparks1.update(dt);
        if (sparks2) sparks2.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        slash1.dispose();
        slash2.dispose();
        scene.remove(glintMesh);
        glintMat.dispose();
        if (sparks1) {
          sparks1.dispose();
          sparks1 = null;
        }
        if (sparks2) {
          sparks2.dispose();
          sparks2 = null;
        }
      }
    };
  }
};

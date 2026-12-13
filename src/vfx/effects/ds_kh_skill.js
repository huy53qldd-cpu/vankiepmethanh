// src/vfx/effects/ds_kh_skill.js
import * as THREE from 'three';

// Toi da 3 draw call: 1 tru khien trong mo, 1 vong hoa van dat, 1 InstancedMesh manh dong
var sharedCylinderGeo = null;
var sharedCylinderMat = null;
var sharedGroundGeo = null;
var sharedGroundMat = null;
var sharedShardGeo = null;
var sharedShardMat = null;

var SHIELD_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vWorldNormal;',
  'void main() {',
  '  vUv = uv;',
  '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var SHIELD_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uHitPulse;',
  'varying vec2 vUv;',
  'varying vec3 vWorldNormal;',
  'void main() {',
  '  vec3 camDir = normalize(vec3(0.5736, 0.8192, 0.5736));',
  '  float facing = max(0.0, dot(normalize(vWorldNormal), camDir));',
  '  float rim = pow(1.0 - facing, 2.2);',
  '  float frontClear = mix(0.92, 0.07, smoothstep(0.12, 0.82, facing));',
  '  float ang = vUv.x * 6.2831853 + uTime * 0.28;',
  '  // Hoa van luc giac va van trong dong Dong Son an hien tren suon khien',
  '  float hexA = abs(sin(ang * 6.0 + vUv.y * 10.0));',
  '  float hexB = abs(sin(ang * 6.0 - vUv.y * 10.0));',
  '  float lattice = smoothstep(0.84, 0.98, max(hexA, hexB));',
  '  float sunTeeth = step(0.15, sin(ang * 18.0)) * smoothstep(0.16, 0.22, vUv.y) * (1.0 - smoothstep(0.26, 0.32, vUv.y));',
  '  float rowMask = smoothstep(0.10, 0.22, vUv.y) * (1.0 - smoothstep(0.76, 0.92, vUv.y));',
  '  float ringTop = smoothstep(0.84, 0.94, vUv.y) * (1.0 - smoothstep(0.95, 1.0, vUv.y));',
  '  float ringBot = smoothstep(0.02, 0.09, vUv.y) * (1.0 - smoothstep(0.10, 0.18, vUv.y));',
  '  float rippleWave = 0.0;',
  '  if (uHitPulse > 0.01) {',
  '    float waveY = 1.0 - uHitPulse;',
  '    rippleWave = (1.0 - smoothstep(0.0, 0.16, abs(vUv.y - waveY))) * uHitPulse;',
  '  }',
  '  float pattern = (lattice * 0.34 + sunTeeth * 0.42) * rowMask + (ringTop + ringBot) * 0.72 + rippleWave * 1.15;',
  '  float breathe = 0.88 + 0.12 * sin(uTime * 2.4);',
  '  float groundSoft = smoothstep(0.0, 0.08, vUv.y);',
  '  float alpha = (rim * 0.48 + pattern * 0.52) * mix(frontClear, 0.75, rippleWave * 0.6) * breathe * groundSoft * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.45 + rim * 0.45 + lattice * 0.25);',
  '  col = mix(col, uGlow, clamp((ringTop + ringBot) * 0.38 + rippleWave * 0.85, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var GROUND_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var GROUND_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float ang = atan(p.y, p.x) - uTime * 0.35;',
  '  float outerRing = smoothstep(0.82, 0.90, r) * (1.0 - smoothstep(0.92, 0.99, r));',
  '  float innerRing = smoothstep(0.58, 0.63, r) * (1.0 - smoothstep(0.65, 0.70, r));',
  '  float rays = 0.5 + 0.5 * sin(ang * 12.0);',
  '  float band = smoothstep(0.68, 0.72, r) * (1.0 - smoothstep(0.80, 0.84, r)) * rays;',
  '  float alpha = (outerRing * 0.8 + innerRing * 0.5 + band * 0.45) * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, outerRing + band * 0.5);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var SHARD_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var SHARD_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  // Hinh manh dong hoi tron/manh vo, cat bo 4 goc vuong',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float shapeDist = length(vec2(p.x * 1.08, p.y * 0.94)) + 0.12 * abs(p.x * p.y);',
  '  float mask = 1.0 - smoothstep(0.82, 0.96, shapeDist);',
  '  if (mask < 0.02) discard;',
  '  // Nen dong xanh ri pha tu dark va secondary (khong chay trang)',
  '  vec3 baseBronze = mix(uDark, uSecondary, 0.48);',
  '  vec3 patina = mix(baseBronze, vec3(0.14, 0.34, 0.28), 0.38);',
  '  // Vien ngoai mau primary vua phai',
  '  float rim = smoothstep(0.62, 0.84, shapeDist);',
  '  // Net khac sang mau hanh o giua (hinh canh chim Lac / tia nang)',
  '  float wing = 1.0 - smoothstep(0.05, 0.14, abs(p.y - abs(p.x) * 0.65 + 0.1));',
  '  float wingSpan = 1.0 - smoothstep(0.45, 0.68, abs(p.x));',
  '  float spine = (1.0 - smoothstep(0.04, 0.11, abs(p.x))) * (1.0 - smoothstep(0.35, 0.55, abs(p.y)));',
  '  float glyph = clamp(wing * wingSpan + spine * 0.75, 0.0, 1.0);',
  '  vec3 col = mix(patina, uPrimary * 0.82, rim * 0.72);',
  '  col = mix(col, uPrimary, glyph * 0.9);',
  '  gl_FragColor = vec4(col, mask * uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getCylinderGeometry() {
  if (sharedCylinderGeo) return sharedCylinderGeo;
  var geo = new THREE.CylinderGeometry(1.0, 1.0, 1.6, 28, 1, true);
  geo.translate(0, 0.8, 0);
  sharedCylinderGeo = geo;
  return sharedCylinderGeo;
}

function getGroundGeometry() {
  if (sharedGroundGeo) return sharedGroundGeo;
  var geo = new THREE.PlaneGeometry(2.0, 2.0);
  geo.rotateX(-Math.PI / 2);
  sharedGroundGeo = geo;
  return sharedGroundGeo;
}

function getShardGeometry() {
  if (sharedShardGeo) return sharedShardGeo;
  sharedShardGeo = new THREE.PlaneGeometry(0.32, 0.4);
  return sharedShardGeo;
}

function getCylinderBaseMaterial() {
  if (sharedCylinderMat) return sharedCylinderMat;
  sharedCylinderMat = new THREE.ShaderMaterial({
    vertexShader: SHIELD_VERT,
    fragmentShader: SHIELD_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHitPulse: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedCylinderMat;
}

function getGroundBaseMaterial() {
  if (sharedGroundMat) return sharedGroundMat;
  sharedGroundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedGroundMat;
}

function getShardBaseMaterial() {
  if (sharedShardMat) return sharedShardMat;
  sharedShardMat = new THREE.ShaderMaterial({
    vertexShader: SHARD_VERT,
    fragmentShader: SHARD_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  return sharedShardMat;
}

export default {
  id: 'ds_kh_skill',
  budget: { low: 10, mid: 24, high: 48 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var radius = ctx.radius || 1.2;
    var timing = ctx.timing || { charge: 100, burst: 5000, fade: 200 };

    var shardCounts = { low: 8, mid: 14, high: 20 };
    var shardCount = shardCounts[quality] || 14;

    var root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // Draw call 1: Tru khien trong mo
    var cylMat = getCylinderBaseMaterial().clone();
    cylMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uHitPulse: { value: 0 }
    };
    var cylMesh = new THREE.Mesh(getCylinderGeometry(), cylMat);
    cylMesh.scale.set(radius, 1, radius);
    cylMesh.renderOrder = 8;
    root.add(cylMesh);

    // Draw call 2: Vong hoa van duoi chan
    var gndMat = getGroundBaseMaterial().clone();
    gndMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    };
    var gndMesh = new THREE.Mesh(getGroundGeometry(), gndMat);
    gndMesh.position.y = 0.03;
    gndMesh.scale.set(radius * 1.1, 1, radius * 1.1);
    gndMesh.renderOrder = 3;
    root.add(gndMesh);

    // Draw call 3: Cac manh dong xanh ri khac hoa van
    var shardMat = getShardBaseMaterial().clone();
    shardMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uDark: { value: palette.dark.clone() },
      uOpacity: { value: 1 }
    };
    var shardMesh = new THREE.InstancedMesh(getShardGeometry(), shardMat, shardCount);
    shardMesh.renderOrder = 9;
    root.add(shardMesh);

    var dummy = new THREE.Object3D();
    var shardAngles = [];
    var shardHeights = [];
    for (var i = 0; i < shardCount; i++) {
      shardAngles.push((i / shardCount) * Math.PI * 2);
      shardHeights.push(0.45 + (i % 3) * 0.42);
    }

    var totalTime = 0;
    var phaseElapsed = 0;
    var hitPulse = 0;
    var burstEntered = false;
    var done = false;

    function updateShards(phase, tNorm) {
      for (var i = 0; i < shardCount; i++) {
        var baseAng = shardAngles[i] + totalTime * (0.65 + hitPulse * 1.4);
        var r = radius * (1.03 + hitPulse * 0.14);
        var y = shardHeights[i] + Math.sin(totalTime * 2.2 + i) * 0.06;
        var rotX = 0;
        var rotZ = 0;

        if (phase === 'charge') {
          var ease = 1.0 - Math.pow(1.0 - tNorm, 2.0);
          r = radius * (2.1 - 1.07 * ease);
          y = shardHeights[i] + (1.0 - ease) * 0.5;
          rotX = (1.0 - ease) * 1.2;
        } else if (phase === 'fade') {
          r = radius * (1.03 + tNorm * 0.85);
          y = Math.max(0.05, shardHeights[i] - tNorm * tNorm * 1.2);
          rotX = tNorm * 2.2;
          rotZ = tNorm * 1.4;
        }

        dummy.position.set(Math.sin(baseAng) * r, y, Math.cos(baseAng) * r);
        dummy.rotation.set(rotX, baseAng, rotZ);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        shardMesh.setMatrixAt(i, dummy.matrix);
      }
      shardMesh.instanceMatrix.needsUpdate = true;
    }

    return {
      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          done = false;
          if (burstEntered) {
            hitPulse = 1.0;
            return { shake: 0.08 };
          }
          burstEntered = true;
        }
        return null;
      },

      update: function (dt, phase) {
        if (done) return;
        root.position.copy(ctx.origin);

        totalTime += dt;
        phaseElapsed += dt * 1000;
        hitPulse = Math.max(0, hitPulse - dt * 2.8);
        cylMat.uniforms.uTime.value = totalTime;
        cylMat.uniforms.uHitPulse.value = hitPulse;
        gndMat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          cylMat.uniforms.uOpacity.value = ct * 0.85;
          gndMat.uniforms.uOpacity.value = ct * 0.55;
          shardMat.uniforms.uOpacity.value = ct;
          updateShards('charge', ct);
        } else if (phase === 'burst') {
          cylMat.uniforms.uOpacity.value = 0.85;
          gndMat.uniforms.uOpacity.value = 0.55;
          shardMat.uniforms.uOpacity.value = 0.92;
          updateShards('burst', 0);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var op = 1.0 - ft;
          cylMat.uniforms.uOpacity.value = op * 0.85;
          gndMat.uniforms.uOpacity.value = op * 0.55;
          shardMat.uniforms.uOpacity.value = op;
          updateShards('fade', ft);
          if (ft >= 1.0) {
            done = true;
          }
        }
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(root); if (shardMesh) shardMesh.dispose();
        cylMat.dispose();
        gndMat.dispose();
        shardMat.dispose();
      }
    };
  }
};

// src/vfx/effects/ds_gi_attack3.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';

var Z_AXIS = new THREE.Vector3(0, 0, 1);

var sharedTipGeo = null;
var sharedTipMat = null;
var sharedChargeDotGeo = null;
var sharedChargeDotMat = null;
var sharedWindGeo = null;
var sharedWindMat = null;
var sharedRingGeo = null;
var sharedRingMat = null;
var sharedEndBurstGeo = null;
var sharedEndBurstMat = null;

var SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var INSTANCED_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var TIP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uHot;',
  'varying vec2 vUv;',
  'void main() {',
  '  float baseFade = smoothstep(0.0, 0.28, vUv.y);',
  '  float tipCore = smoothstep(0.35, 0.95, vUv.y);',
  '  float streak = 0.75 + 0.25 * sin(vUv.x * 25.1327);',
  '  float alpha = baseFade * streak * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.5 + 0.5 * vUv.y);',
  '  col = mix(col, uGlow, tipCore * (0.55 + 0.35 * uHot));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var CHARGE_DOT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float d = length(vUv - 0.5);',
  '  float a = 1.0 - smoothstep(0.08, 0.5, d);',
  '  vec3 col = mix(uPrimary, uGlow, 1.0 - smoothstep(0.0, 0.26, d));',
  '  gl_FragColor = vec4(col, a * uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var WIND_HEAVY_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uElement;',
  'varying vec2 vUv;',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),',
  '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'void main() {',
  '  float tailFade = smoothstep(0.0, 0.14, vUv.y);',
  '  float headFade = 1.0 - smoothstep(0.86, 1.0, vUv.y);',
  '  float env = tailFade * headFade;',
  '  if (env < 0.008) discard;',
  '  float n = vnoise(vec2(vUv.x * 10.0, vUv.y * 12.0 - uTime * 22.0));',
  '  float s1 = sin(vUv.x * 25.1327 + vUv.y * 6.5 - uTime * 36.0);',
  '  float s2 = sin(vUv.x * 43.9823 - vUv.y * 8.5 - uTime * 46.0);',
  '  float ribbon = smoothstep(0.06, 0.88, s1 * 0.6 + s2 * 0.4);',
  '  float darkShadow = 0.30;',
  '  if (uElement > 2.5 && uElement < 3.5) {',
  '    ribbon = smoothstep(0.14, 0.86, s1 * 0.45 + n * 0.78);',
  '    darkShadow = 0.56;',
  '  } else if (uElement > 3.5) {',
  '    float crack = pow(1.0 - abs(n * 2.0 - 1.0), 3.0);',
  '    ribbon = clamp(crack * 1.1 + ribbon * 0.55, 0.0, 1.0);',
  '    darkShadow = 0.62;',
  '  } else if (uElement > 1.5 && uElement < 2.5) {',
  '    float crystal = pow(1.0 - abs(n * 2.0 - 1.0), 2.5);',
  '    ribbon = clamp(ribbon * 0.65 + crystal * 0.65, 0.0, 1.0);',
  '  }',
  '  float axialCore = smoothstep(0.15, 0.94, vUv.y) * (0.45 + 0.55 * ribbon);',
  '  float darkA = clamp(env * darkShadow * uOpacity, 0.0, 0.74);',
  '  float hotA = clamp((0.24 + 0.88 * ribbon) * env * uOpacity, 0.0, 1.35);',
  '  vec3 baseDark = uDark * 0.36;',
  '  vec3 col = mix(uSecondary, uPrimary * 1.32, 0.4 + 0.6 * ribbon);',
  '  col = mix(col, uGlow * 1.30, axialCore * 0.72);',
  '  vec3 premul = baseDark * darkA + col * (hotA * 0.80);',
  '  float outA = clamp(darkA * 0.8 + hotA * 0.22, 0.0, 0.88);',
  '  gl_FragColor = vec4(premul, outA);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var RING_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float band = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));',
  '  float rim = smoothstep(0.16, 0.4, vUv.y) * (1.0 - smoothstep(0.4, 0.72, vUv.y));',
  '  float alpha = band * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, 0.35 + 0.65 * band);',
  '  col = mix(col, uGlow, rim * 0.6);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

var END_BURST_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float d = length(p);',
  '  float ang = atan(p.y, p.x);',
  '  float rays = pow(max(0.0, cos(ang * 4.0)), 4.0) * (1.0 - smoothstep(0.05, 0.49, d));',
  '  float ringR = 0.14 + uProgress * 0.32;',
  '  float ring = 1.0 - smoothstep(0.0, 0.065, abs(d - ringR));',
  '  float core = 1.0 - smoothstep(0.0, 0.22, d);',
  '  float alpha = clamp(core + rays * 0.8 + ring * 0.75, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(ring + rays, 0.0, 1.0));',
  '  col = mix(col, uGlow, core * 0.7);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function getTipGeometry() {
  if (sharedTipGeo) return sharedTipGeo;
  // Boc luoi giao 19b * 0.8
  var geo = new THREE.CylinderGeometry(0.0144, 0.1, 0.288, 12, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, -0.144);
  sharedTipGeo = geo;
  return sharedTipGeo;
}

function getChargeDotGeometry() {
  if (sharedChargeDotGeo) return sharedChargeDotGeo;
  // Co hat gom luc 19b * 0.8
  sharedChargeDotGeo = new THREE.PlaneGeometry(0.088, 0.088);
  return sharedChargeDotGeo;
}

function getWindGeometry() {
  if (sharedWindGeo) return sharedWindGeo;
  // Ban kinh vet xe gio 19b * 0.8
  var geo = new THREE.CylinderGeometry(0.056, 0.496, 1.0, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.5);
  sharedWindGeo = geo;
  return sharedWindGeo;
}

function getRingGeometry() {
  if (sharedRingGeo) return sharedRingGeo;
  // Vong song khi 19b * 0.8
  var geo = new THREE.CylinderGeometry(0.16, 0.464, 0.24, 18, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, 0.12);
  sharedRingGeo = geo;
  return sharedRingGeo;
}

function getEndBurstGeometry() {
  if (sharedEndBurstGeo) return sharedEndBurstGeo;
  // Chop cuoi 19b * 0.8
  sharedEndBurstGeo = new THREE.PlaneGeometry(1.68, 1.68);
  return sharedEndBurstGeo;
}

function getTipBaseMaterial() {
  if (sharedTipMat) return sharedTipMat;
  sharedTipMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: TIP_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uHot: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  return sharedTipMat;
}

function getChargeDotBaseMaterial() {
  if (sharedChargeDotMat) return sharedChargeDotMat;
  sharedChargeDotMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_VERT,
    fragmentShader: CHARGE_DOT_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedChargeDotMat;
}

function getWindBaseMaterial() {
  if (sharedWindMat) return sharedWindMat;
  sharedWindMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: WIND_HEAVY_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uElement: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
  return sharedWindMat;
}

function getRingBaseMaterial() {
  if (sharedRingMat) return sharedRingMat;
  sharedRingMat = new THREE.ShaderMaterial({
    vertexShader: INSTANCED_VERT,
    fragmentShader: RING_FRAG,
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
  return sharedRingMat;
}

function getEndBurstBaseMaterial() {
  if (sharedEndBurstMat) return sharedEndBurstMat;
  sharedEndBurstMat = new THREE.ShaderMaterial({
    vertexShader: SIMPLE_VERT,
    fragmentShader: END_BURST_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uOpacity: { value: 0 },
      uProgress: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  return sharedEndBurstMat;
}

export default {
  id: 'ds_gi_attack3',
  budget: { low: 30, mid: 70, high: 160 },

  create: function (ctx) {
    var scene = ctx.scene;
    var quality = ctx.quality || 'mid';
    var palette = ctx.palette;
    var liveOrigin = ctx.origin;
    var direction = ctx.direction.clone().normalize();
    var targetPoint = ctx.targetPoint || null;
    var timing = ctx.timing || { charge: 60, burst: 160, fade: 200 };

    var alignQuat = new THREE.Quaternion().setFromUnitVectors(Z_AXIS, direction);
    var burstOrigin = liveOrigin.clone();
    var endPos = new THREE.Vector3();
    var streakLen = 1.2;
    var tmpObj = new THREE.Object3D();

    // Lop 1: Diem sang boc luoi giao ruc hon, bam ctx.origin song
    var tipMat = getTipBaseMaterial().clone();
    tipMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
      uHot: { value: 0 }
    };
    var tipMesh = new THREE.Mesh(getTipGeometry(), tipMat);
    tipMesh.position.copy(liveOrigin);
    tipMesh.quaternion.copy(alignQuat);
    tipMesh.visible = false;
    scene.add(tipMesh);

    // Lop 2 (chi hien luc charge): Hat sang bi hut vao mui giao (quy dao * 0.8)
    var chargeCounts = { low: 6, mid: 12, high: 20 };
    var chargeCount = chargeCounts[quality] || 12;
    var chargeDotMat = getChargeDotBaseMaterial().clone();
    chargeDotMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var chargeDots = new THREE.InstancedMesh(getChargeDotGeometry(), chargeDotMat, chargeCount);
    chargeDots.visible = false;
    chargeDots.frustumCulled = false;
    scene.add(chargeDots);

    var chargeSeeds = [];
    for (var i = 0; i < chargeCount; i++) {
      var a = (i / chargeCount) * Math.PI * 2.0 + Math.random() * 0.5;
      var r = 0.44 + Math.random() * 0.4;
      var zOff = (Math.random() - 0.5) * 0.4;
      chargeSeeds.push({
        dx: Math.cos(a) * r,
        dy: Math.sin(a) * r,
        dz: zOff,
        scale: 0.65 + Math.random() * 0.6
      });
    }

    var camQuatHelper = new THREE.Object3D();
    faceFixedCamera(camQuatHelper, 0);
    var camQuat = camQuatHelper.quaternion.clone();

    // Goc cho vet xe gio va 3 vong song khi (neo tai vi tri bung no)
    var thrustRoot = new THREE.Group();
    thrustRoot.position.copy(liveOrigin);
    thrustRoot.quaternion.copy(alignQuat);
    scene.add(thrustRoot);

    // Lop 3: Vet xe gio xoắn ốc kép (ngoài + lõi ngược chiều) xuyên thẳng 5.2m
    var windMat = getWindBaseMaterial().clone();
    windMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uDark: { value: palette.dark.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uElement: { value: resolveElementIndex(ctx) }
    };
    var windMesh = new THREE.Mesh(getWindGeometry(), windMat);
    windMesh.visible = false;
    thrustRoot.add(windMesh);

    var coreWindMat = getWindBaseMaterial().clone();
    coreWindMat.uniforms = {
      uPrimary: { value: palette.glow.clone() },
      uSecondary: { value: palette.primary.clone() },
      uGlow: { value: palette.glow.clone() },
      uDark: { value: palette.primary.clone() },
      uTime: { value: 1.7 },
      uOpacity: { value: 0 },
      uElement: { value: resolveElementIndex(ctx) }
    };
    var coreWindMesh = new THREE.Mesh(getWindGeometry(), coreWindMat);
    coreWindMesh.visible = false;
    thrustRoot.add(coreWindMesh);

    // Lop 4: 4 vong song khi hinh non phong doc suot chieu dai 5.2m (1 draw call)
    var ringCount = 4;
    var ringMat = getRingBaseMaterial().clone();
    ringMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 }
    };
    var ringsInstanced = new THREE.InstancedMesh(getRingGeometry(), ringMat, ringCount);
    ringsInstanced.visible = false;
    ringsInstanced.frustumCulled = false;
    thrustRoot.add(ringsInstanced);

    var ringConfigs = [
      { zFrac: 0.04, zTravelFrac: 0.28, baseScale: 0.92, delay: 0.0 },
      { zFrac: 0.24, zTravelFrac: 0.34, baseScale: 1.24, delay: 0.09 },
      { zFrac: 0.46, zTravelFrac: 0.36, baseScale: 1.56, delay: 0.18 },
      { zFrac: 0.68, zTravelFrac: 0.32, baseScale: 1.85, delay: 0.27 }
    ];

    // Lop 5: Chop no ro cuoi duong dam (dat tai ctx.targetPoint)
    var endBurstMat = getEndBurstBaseMaterial().clone();
    endBurstMat.uniforms = {
      uPrimary: { value: palette.primary.clone() },
      uSecondary: { value: palette.secondary.clone() },
      uGlow: { value: palette.glow.clone() },
      uOpacity: { value: 0 },
      uProgress: { value: 0 }
    };
    var endBurstMesh = new THREE.Mesh(getEndBurstGeometry(), endBurstMat);
    faceFixedCamera(endBurstMesh, 0.39);
    endBurstMesh.visible = false;
    scene.add(endBurstMesh);

    // Lop 6: Tia toe & hat sang troi theo huong dam (dat tai ctx.targetPoint)
    var sparks = null;
    var sparkCounts = { low: 14, mid: 30, high: 80 };
    var phaseElapsed = 0;
    var totalTime = 0;
    var done = false;

    function spawnSparks() {
      sparks = createToeHat(scene, {
        origin: endPos.clone(),
        direction: direction,
        count: sparkCounts[quality] || 52,
        spreadAngle: 22,
        verticalSpread: 16,
        speedMin: 3.6,
        speedMax: 10.8,
        gravity: 1.4,
        drag: 2.4,
        sizeMin: 0.028,
        sizeMax: 0.076,
        stretch: 3.4,
        lifeMin: 0.16,
        lifeMax: 0.32,
        coreColor: palette.glow,
        color: palette.primary,
        spawnRadius: 0.304
      });
    }

    function updateRings(bt) {
      for (var k = 0; k < ringCount; k++) {
        var cfg = ringConfigs[k];
        var localT = (bt - cfg.delay) / (1.0 - cfg.delay);
        var zStart = cfg.zFrac * streakLen;
        if (localT <= 0) {
          tmpObj.position.set(0, 0, zStart);
          tmpObj.rotation.set(0, 0, 0);
          tmpObj.scale.set(0.001, 0.001, 0.001);
        } else {
          var cl = Math.min(1, localT);
          var ease = 1.0 - Math.pow(1.0 - cl, 2.0);
          var s = cfg.baseScale * (0.45 + ease * 0.95);
          tmpObj.position.set(0, 0, zStart + ease * cfg.zTravelFrac * streakLen);
          tmpObj.rotation.set(0, 0, 0);
          tmpObj.scale.set(s, s, 1.0 - ease * 0.28);
        }
        tmpObj.updateMatrix();
        ringsInstanced.setMatrixAt(k, tmpObj.matrix);
      }
      ringsInstanced.instanceMatrix.needsUpdate = true;
    }

    return {
      getHeadWorldPosition: function (out) {
        return out.copy(tipMesh.position);
      },

      onPhase: function (phase) {
        phaseElapsed = 0;
        if (phase === 'charge') {
          tipMesh.visible = true;
          tipMesh.position.copy(liveOrigin);
          chargeDots.visible = true;
        } else if (phase === 'burst') {
          chargeDots.visible = false;
          burstOrigin.copy(liveOrigin);
          if (ctx.direction) {
            direction.copy(ctx.direction).normalize();
            alignQuat.setFromUnitVectors(Z_AXIS, direction);
            thrustRoot.quaternion.copy(alignQuat);
            tipMesh.quaternion.copy(alignQuat);
          }
          if (targetPoint) {
            var dist = burstOrigin.distanceTo(targetPoint);
            streakLen = Math.max(1.2, dist);
            endPos.copy(targetPoint);
          } else {
            streakLen = ctx.range ? Math.max(2.4, ctx.range * 0.78) : 3.8;
            endPos.copy(burstOrigin).addScaledVector(direction, streakLen);
          }

          thrustRoot.position.copy(burstOrigin);
          endBurstMesh.position.copy(endPos);

          tipMesh.visible = true;
          windMesh.visible = true;
          coreWindMesh.visible = true;
          ringsInstanced.visible = true;
          endBurstMesh.visible = true;
          spawnSparks();
          return { shake: 0.22 };
        } else if (phase === 'fade') {
          chargeDots.visible = false;
        }
      },

      update: function (dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        tipMesh.position.copy(liveOrigin);
        windMat.uniforms.uTime.value = totalTime;
        coreWindMat.uniforms.uTime.value = totalTime * 1.35 + 1.7;

        if (phase === 'charge') {
          var cDur = Math.max(1, timing.charge);
          var ct = Math.min(1, phaseElapsed / cDur);
          tipMat.uniforms.uOpacity.value = 0.4 + ct * 0.6;
          tipMat.uniforms.uHot.value = 0.3 + ct * 0.7;
          var ts = 0.9 + ct * 0.55;
          tipMesh.scale.set(ts, ts, 1.0 + ct * 0.35);

          // Hat sang bi hut vao mui giao song
          var pull = 1.0 - Math.pow(ct, 1.6);
          chargeDotMat.uniforms.uOpacity.value = Math.sin(ct * Math.PI) * 0.95;
          for (var j = 0; j < chargeCount; j++) {
            var sd = chargeSeeds[j];
            tmpObj.position.set(
              liveOrigin.x + sd.dx * pull,
              liveOrigin.y + sd.dy * pull,
              liveOrigin.z + sd.dz * pull
            );
            tmpObj.quaternion.copy(camQuat);
            var ds = sd.scale * (0.5 + 0.5 * pull);
            tmpObj.scale.set(ds, ds, 1);
            tmpObj.updateMatrix();
            chargeDots.setMatrixAt(j, tmpObj.matrix);
          }
          chargeDots.instanceMatrix.needsUpdate = true;
        } else if (phase === 'burst') {
          var bDur = Math.max(1, timing.burst);
          var bt = Math.min(1, phaseElapsed / bDur);

          var tipFlare = 1.0 - bt * 0.3;
          tipMat.uniforms.uOpacity.value = 1.0 * tipFlare;
          tipMat.uniforms.uHot.value = 1.0 - bt * 0.25;
          var tScale = 1.65 - bt * 0.3;
          tipMesh.scale.set(tScale, tScale, 1.35);

          // Luong Dai Thuong Khi xoan oc kep phong thang xuyen toac 5.2m
          var reach = 1.0 - Math.pow(1.0 - bt, 3.2);
          var len = Math.max(0.35, streakLen * reach);
          windMesh.position.z = 0;
          windMesh.scale.set(1.22, 1.22, len);
          windMesh.rotation.z = totalTime * 16.0;
          windMat.uniforms.uOpacity.value = 0.98;

          coreWindMesh.position.z = 0;
          coreWindMesh.scale.set(0.62, 0.62, len * 1.02);
          coreWindMesh.rotation.z = -totalTime * 24.0;
          coreWindMat.uniforms.uOpacity.value = 0.95;

          // 3 vong song khi noi tiep doc duong dam
          updateRings(bt);
          ringMat.uniforms.uOpacity.value = (1.0 - bt * 0.55) * 0.92;

          // Chop no ro cuoi duong dam
          var endT = Math.max(0, (bt - 0.35) / 0.65);
          endBurstMat.uniforms.uProgress.value = endT;
          endBurstMat.uniforms.uOpacity.value = Math.sin(endT * Math.PI) * 0.95;
          var es = 0.5 + endT * 0.85;
          endBurstMesh.scale.set(es, es, 1);
        } else if (phase === 'fade') {
          var fDur = Math.max(1, timing.fade);
          var ft = Math.min(1, phaseElapsed / fDur);
          var inv = 1.0 - ft;

          tipMat.uniforms.uOpacity.value = inv * 0.65;
          tipMat.uniforms.uHot.value = inv * 0.4;
          tipMesh.scale.set(1.2 - ft * 0.4, 1.2 - ft * 0.4, 1.1);

          // Vet gio co nhe ve phia truoc (streakLen) va tan dan
          var remain = Math.max(0.08, 1.0 - ft * 0.72);
          var offsetZ = streakLen * (1.0 - remain);
          windMesh.position.z = offsetZ;
          windMesh.scale.set((1.0 - ft * 0.4) * 1.22, (1.0 - ft * 0.4) * 1.22, streakLen * remain);
          windMesh.rotation.z = totalTime * 16.0;
          windMat.uniforms.uOpacity.value = inv * 0.9;

          coreWindMesh.position.z = offsetZ;
          coreWindMesh.scale.set((1.0 - ft * 0.5) * 0.62, (1.0 - ft * 0.5) * 0.62, streakLen * remain);
          coreWindMesh.rotation.z = -totalTime * 24.0;
          coreWindMat.uniforms.uOpacity.value = inv * 0.82;

          ringMat.uniforms.uOpacity.value = inv * 0.4;
          endBurstMat.uniforms.uProgress.value = 1.0;
          endBurstMat.uniforms.uOpacity.value = inv * 0.45;

          if (ft >= 1.0) {
            tipMesh.visible = false;
            windMesh.visible = false;
            coreWindMesh.visible = false;
            ringsInstanced.visible = false;
            endBurstMesh.visible = false;
            done = true;
          }
        }

        if (sparks && sparks.update) sparks.update(dt);
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        scene.remove(tipMesh);
        scene.remove(chargeDots);
        scene.remove(thrustRoot);
        scene.remove(endBurstMesh);
        chargeDots.dispose();
        ringsInstanced.dispose();
        tipMat.dispose();
        chargeDotMat.dispose();
        windMat.dispose();
        coreWindMat.dispose();
        ringMat.dispose();
        endBurstMat.dispose();
        if (sparks && sparks.dispose) sparks.dispose();
      }
    };
  }
};

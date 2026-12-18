// src/vfx/effects/boss_cuong_no.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createKhiThan } from './_khoi/khi_than.js';

// Fixed deep-red blood-abyss enrage palette (ignores ctx.palette — zero salmon-pink washout)
const COLOR_AURA_CORE = new THREE.Color(0x8c0a08);
const COLOR_AURA_EDGE = new THREE.Color(0x280205);
const COLOR_RING = new THREE.Color(0xb80e0a);
const COLOR_RING_CORE = new THREE.Color(0xff3a18);
const COLOR_EYE = new THREE.Color(0xff1e14);
const COLOR_EYE_CORE = new THREE.Color(0xffd8b8);

const GROUND_GLOW_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const GROUND_GLOW_FRAG = [
  'uniform vec3 uCoreColor;',
  'uniform vec3 uEdgeColor;',
  'uniform float uOpacity;',
  'uniform float uPulse;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.0, 1.0, r), 2.1);',
  '  float inner = exp(-r * r * 4.5);',
  '  float pulseBoost = 0.85 + 0.15 * uPulse;',
  '  float alpha = clamp((soft * 0.62 + inner * 0.32) * pulseBoost, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 abyss = vec3(0.03, 0.002, 0.004);',
  '  float vein = smoothstep(0.45, 0.88, r) * (1.0 - smoothstep(0.88, 0.99, r));',
  '  vec3 bloodCol = mix(uEdgeColor, uCoreColor, clamp(inner * 0.55 + vein * 0.85, 0.0, 1.0));',
  '  vec3 col = mix(abyss, bloodCol, clamp(inner * 0.48 + vein * 0.72 + 0.18, 0.0, 1.0));',
  '  gl_FragColor = vec4(col * alpha, alpha * 0.84);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const BURST_RING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const BURST_RING_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'uniform float uThickness;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float edgePos = 0.92;',
  '  float outer = 1.0 - smoothstep(edgePos, edgePos + 0.03, r);',
  '  float rim = smoothstep(edgePos - uThickness, edgePos, r) * outer;',
  '  float tail = smoothstep(edgePos - uThickness * 3.0, edgePos - uThickness * 0.3, r) * outer;',
  '  float alpha = clamp(rim * 0.95 + tail * 0.25, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(rim * 0.85, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const EYE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const EYE_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 10.0);',
  '  float glow = pow(1.0 - smoothstep(0.0, 1.0, r), 2.1);',
  '  float alpha = clamp(core * 0.8 + glow * 0.65, 0.0, 1.0) * uOpacity;',
  '  vec3 col = mix(uColor, uCoreColor, core * 0.75);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const WAR_RING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const WAR_RING_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float bolt = pow(0.5 + 0.5 * sin(vUv.x * 37.699 + uTime * 11.0 + sin(vUv.x * 18.849 - uTime * 7.0) * 1.4), 3.0);',
  '  float rune = step(0.42, fract(vUv.x * 12.0 - uTime * 1.2));',
  '  vec3 darkBlood = vec3(0.09, 0.008, 0.012);',
  '  vec3 col = mix(darkBlood, mix(uColor, uCoreColor, bolt * 0.85), clamp(0.35 + bolt * 0.65 + rune * 0.25, 0.0, 1.0));',
  '  float a = clamp((0.48 + bolt * 0.52) * uOpacity, 0.0, 1.0);',
  '  gl_FragColor = vec4(col * a, a * 0.72);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedQuadGeo = null;
let sharedGroundGeo = null;
let sharedWarRingGeo = null;
let sharedGroundGlowMat = null;
let sharedBurstRingMat = null;
let sharedEyeMat = null;
let sharedWarRingMat = null;

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _dir = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function ensureShared() {
  if (sharedQuadGeo) return;

  sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  sharedGroundGeo = new THREE.PlaneGeometry(2, 2);

  sharedGroundGlowMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_GLOW_VERT,
    fragmentShader: GROUND_GLOW_FRAG,
    uniforms: {
      uCoreColor: { value: COLOR_AURA_CORE.clone() },
      uEdgeColor: { value: COLOR_AURA_EDGE.clone() },
      uOpacity: { value: 0.0 },
      uPulse: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedWarRingGeo = new THREE.TorusGeometry(1.18, 0.046, 8, 36);
  sharedWarRingMat = new THREE.ShaderMaterial({
    vertexShader: WAR_RING_VERT,
    fragmentShader: WAR_RING_FRAG,
    uniforms: {
      uColor: { value: COLOR_RING.clone() },
      uCoreColor: { value: COLOR_RING_CORE.clone() },
      uTime: { value: 0.0 },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedBurstRingMat = new THREE.ShaderMaterial({
    vertexShader: BURST_RING_VERT,
    fragmentShader: BURST_RING_FRAG,
    uniforms: {
      uColor: { value: COLOR_RING.clone() },
      uCoreColor: { value: COLOR_RING_CORE.clone() },
      uOpacity: { value: 0.0 },
      uThickness: { value: 0.08 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedWarRingGeo = new THREE.TorusGeometry(1.18, 0.046, 8, 36);
  sharedWarRingMat = new THREE.ShaderMaterial({
    vertexShader: WAR_RING_VERT,
    fragmentShader: WAR_RING_FRAG,
    uniforms: {
      uColor: { value: COLOR_RING.clone() },
      uCoreColor: { value: COLOR_RING_CORE.clone() },
      uTime: { value: 0.0 },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });

  sharedEyeMat = new THREE.ShaderMaterial({
    vertexShader: EYE_VERT,
    fragmentShader: EYE_FRAG,
    uniforms: {
      uColor: { value: COLOR_EYE.clone() },
      uCoreColor: { value: COLOR_EYE_CORE.clone() },
      uOpacity: { value: 0.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  faceFixedCamera(_dummy, 0);
  _camQuat.copy(_dummy.quaternion);
}

const BUDGET = { low: 30, mid: 80, high: 200 };
const LAYER_COUNTS = {
  low: [12, 8, 5, 5],
  mid: [30, 20, 12, 13],
  high: [52, 34, 22, 22]
};

export default {
  id: 'boss_cuong_no',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const R = ctx.radius || 1.0;
    const H = ctx.range || 3.0;
    const timing = ctx.timing || { charge: 600, burst: 1000, fade: 500 };

    const counts = LAYER_COUNTS[quality] || LAYER_COUNTS.mid;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Dark red smoke wrapping boss body (most particles)
    const khiBody = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: R,
      height: H,
      lengthBack: 1.15 * R,
      lengthFront: 1.15 * R,
      halfWidth: 1.15 * R,
      yStartMin: 0.1 * H,
      yStartMax: 0.75 * H,
      color: 0x5a080c,
      coreColor: 0xb01a14,
      maxParticles: counts[0],
      mode: 'smoke',
      riseSpeed: 1.5,
      particleSize: 1.1,
      opacity: 0.6,
      minLife: 0.7,
      maxLife: 1.2
    });

    // 2. Brighter fiery aura
    const khiFlame = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: R,
      height: H,
      lengthBack: 0.95 * R,
      lengthFront: 0.95 * R,
      halfWidth: 0.95 * R,
      yStartMin: 0.3 * H,
      yStartMax: 0.95 * H,
      color: 0xc41c12,
      coreColor: 0xff5a2a,
      maxParticles: counts[1],
      mode: 'smoke',
      riseSpeed: 2.2,
      particleSize: 0.75,
      opacity: 0.55,
      minLife: 0.6,
      maxLife: 1.05
    });

    // 3. Dark red mist rising off head and shoulders
    const khiHead = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: R,
      height: H,
      lengthBack: 0.6 * R,
      lengthFront: 0.6 * R,
      halfWidth: 0.6 * R,
      yStartMin: 0.85 * H,
      yStartMax: 1.05 * H,
      color: 0x3a0508,
      coreColor: 0x8c1210,
      maxParticles: counts[2],
      mode: 'smoke',
      riseSpeed: 1.8,
      particleSize: 0.9,
      opacity: 0.55,
      minLife: 0.6,
      maxLife: 1.1
    });

    // 4. Rising glowing embers
    const khiEmbers = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: R,
      height: H,
      lengthBack: 1.3 * R,
      lengthFront: 1.3 * R,
      halfWidth: 1.3 * R,
      yStartMin: 0.0,
      yStartMax: 0.9 * H,
      color: 0xff3a14,
      coreColor: 0xffc07a,
      maxParticles: counts[3],
      mode: 'glow',
      riseSpeed: 2.6,
      particleSize: 0.12,
      opacity: 0.9,
      minLife: 0.6,
      maxLife: 1.1
    });

    khiBody.setIntensity(0);
    khiFlame.setIntensity(0);
    khiHead.setIntensity(0);
    khiEmbers.setIntensity(0);

    // 5. Soft red ground glow under feet (radius 1.8 * R, pulsing every ~0.8s)
    const groundGlowMat = sharedGroundGlowMat.clone();
    const groundGlowMesh = new THREE.Mesh(sharedGroundGeo, groundGlowMat);
    groundGlowMesh.rotation.x = -Math.PI * 0.5;
    groundGlowMesh.position.set(0, 0.04, 0);
    groundGlowMesh.scale.set(1.8 * R, 1.8 * R, 1);
    groundGlowMesh.renderOrder = 21;
    root.add(groundGlowMesh);

    // 6. Thin red ground ring triggered on burst
    const burstRingMat = sharedBurstRingMat.clone();
    const burstRingMesh = new THREE.Mesh(sharedGroundGeo, burstRingMat);
    burstRingMesh.rotation.x = -Math.PI * 0.5;
    burstRingMesh.position.set(0, 0.05, 0);
    burstRingMesh.visible = false;
    burstRingMesh.renderOrder = 25;
    root.add(burstRingMesh);

    // 7. Two glowing red eyes (depthTest: true, at 0.92 * H, front along live ctx.direction)
    const eyeMat = sharedEyeMat.clone();
    const eyeMesh = new THREE.InstancedMesh(sharedQuadGeo, eyeMat, 2);
    eyeMesh.frustumCulled = false;
    eyeMesh.renderOrder = 30;
    root.add(eyeMesh);

    // 8. Two 3D tilted Crimson Blood-Lightning War-Rings orbiting Boss chest
    const warRingMat = sharedWarRingMat.clone();
    const warRingA = new THREE.Mesh(sharedWarRingGeo, warRingMat);
    const warRingB = new THREE.Mesh(sharedWarRingGeo, warRingMat);
    warRingA.position.set(0, H * 0.54, 0);
    warRingB.position.set(0, H * 0.54, 0);
    warRingA.scale.setScalar(R * 1.12);
    warRingB.scale.setScalar(R * 1.08);
    warRingA.renderOrder = 29;
    warRingB.renderOrder = 29;
    root.add(warRingA);
    root.add(warRingB);

    const chargeSec = Math.max(0.05, timing.charge * 0.001);
    const fadeSec = Math.max(0.05, timing.fade * 0.001);

    let curPhase = 'charge';
    let loopTime = 0;
    let pulseTimer = 0;
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let ringActive = false;
    let ringElapsed = 0;
    const ringDuration = 0.45;
    let done = false;
    let disposed = false;

    function updateEyes(intensity) {
      if (ctx.direction && ctx.direction.lengthSq() > 0.0001) {
        _dir.copy(ctx.direction).normalize();
      } else {
        _dir.set(0, 0, 1);
      }
      _right.crossVectors(_up, _dir);
      if (_right.lengthSq() < 0.0001) {
        _right.set(1, 0, 0);
      } else {
        _right.normalize();
      }

      const eyeY = H * 0.92;
      const forwardOffset = R * 0.52;
      const halfSpacing = R * 0.18;
      const eyeSize = Math.max(0.11, R * 0.16) * (0.9 + 0.12 * Math.sin(loopTime * 7.5));

      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? -1 : 1;
        _dummy.position.set(
          _dir.x * forwardOffset + _right.x * halfSpacing * side,
          eyeY,
          _dir.z * forwardOffset + _right.z * halfSpacing * side
        );
        _dummy.quaternion.copy(_camQuat);
        _dummy.scale.set(eyeSize, eyeSize, 1);
        _dummy.updateMatrix();
        eyeMesh.setMatrixAt(i, _dummy.matrix);
      }
      eyeMesh.instanceMatrix.needsUpdate = true;
      eyeMat.uniforms.uOpacity.value = intensity;
    }

    return {
      onPhase(phase) {
        curPhase = phase;
        if (phase === 'charge') {
          chargeElapsed = 0;
        } else if (phase === 'burst') {
          ringActive = true;
          ringElapsed = 0;
          burstRingMesh.visible = true;
          khiBody.pulse();
          khiFlame.pulse();
          pulseTimer = 0;
        } else if (phase === 'fade') {
          fadeElapsed = 0;
        }
        return null;
      },

      update(dt, phase) {
        if (disposed) return;
        curPhase = phase;
        loopTime += dt;

        root.position.copy(ctx.origin);

        let intensity = 1.0;

        if (curPhase === 'charge') {
          chargeElapsed += dt;
          intensity = Math.min(1.0, chargeElapsed / chargeSec);
        } else if (curPhase === 'burst') {
          intensity = 1.0;
          pulseTimer += dt;
          if (pulseTimer >= 0.8) {
            pulseTimer -= 0.8;
            khiBody.pulse();
            khiFlame.pulse();
          }
        } else if (curPhase === 'fade') {
          fadeElapsed += dt;
          const fp = Math.min(1.0, fadeElapsed / fadeSec);
          intensity = 1.0 - fp;
          if (fp >= 1.0) {
            done = true;
          }
        }

        khiBody.setIntensity(intensity);
        khiFlame.setIntensity(intensity);
        khiHead.setIntensity(intensity);
        khiEmbers.setIntensity(intensity);

        khiBody.update(dt);
        khiFlame.update(dt);
        khiHead.update(dt);
        khiEmbers.update(dt);

        // Soft pulsing ground glow (~0.8s cycle)
        const pulseWave = 0.5 + 0.5 * Math.sin((loopTime / 0.8) * Math.PI * 2.0);
        const glowScale = 1.8 * R * (0.96 + 0.06 * pulseWave);
        groundGlowMesh.scale.set(glowScale, glowScale, 1);
        groundGlowMat.uniforms.uPulse.value = pulseWave;
        groundGlowMat.uniforms.uOpacity.value = intensity * 0.75;

        // Thin red burst ring on ground
        if (ringActive) {
          ringElapsed += dt;
          const rp = ringElapsed / ringDuration;
          if (rp >= 1.0) {
            ringActive = false;
            burstRingMesh.visible = false;
          } else {
            const easeOut = 1.0 - Math.pow(1.0 - rp, 3.0);
            const curRadius = R * (0.6 + 2.1 * easeOut);
            burstRingMesh.scale.set(curRadius, curRadius, 1);
            burstRingMat.uniforms.uThickness.value = Math.max(0.02, 0.09 * (1.0 - rp * 0.75));
            burstRingMat.uniforms.uOpacity.value = (1.0 - rp) * intensity;
          }
        }

        updateEyes(intensity);

        warRingMat.uniforms.uTime.value = loopTime;
        warRingMat.uniforms.uOpacity.value = intensity * 0.92;
        const ringPulse = 1.0 + 0.04 * pulseWave;
        warRingA.scale.setScalar(R * 1.14 * ringPulse);
        warRingB.scale.setScalar(R * 1.08 * ringPulse);
        warRingA.rotation.set(1.12, loopTime * 2.4, 0.48);
        warRingB.rotation.set(2.02, -loopTime * 2.7, -0.48);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root); if (eyeMesh) eyeMesh.dispose();
        khiBody.dispose();
        khiFlame.dispose();
        khiHead.dispose();
        khiEmbers.dispose();
        groundGlowMat.dispose();
        burstRingMat.dispose();
        eyeMat.dispose();
        warRingMat.dispose();
      }
    };
  }
};

// src/vfx/effects/hieu_ung_moc.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const BUDGET = { low: 10, mid: 22, high: 45 };

const BUBBLE_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vUv = uv;',
  '  #ifdef USE_INSTANCING_COLOR',
  '    vColor = instanceColor;',
  '  #else',
  '    vColor = vec3(1.0);',
  '  #endif',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const BUBBLE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float rot = (vColor.b - 0.5) * 3.14159;',
  '  float ca = cos(rot);',
  '  float sa = sin(rot);',
  '  vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);',
  '  q.x += q.y * q.y * 0.28;',
  '  float yNorm = clamp(q.y * 0.5 + 0.5, 0.0, 1.0);',
  '  float bladeHalfW = sin(yNorm * 3.14159265) * 0.44 + 0.015;',
  '  float dEdge = abs(q.x) / max(bladeHalfW, 0.01);',
  '  if (dEdge > 1.05 || abs(q.y) > 0.98) discard;',
  '  float leafMask = 1.0 - smoothstep(0.68, 1.0, dEdge);',
  '  float cuttingRim = smoothstep(0.45, 0.82, dEdge) * leafMask;',
  '  float midVein = (1.0 - smoothstep(0.0, 0.22, dEdge)) * smoothstep(0.05, 0.92, yNorm);',
  '  float sideHalf = smoothstep(-0.08, 0.12, q.x);',
  '  float env = uOpacity * vColor.r;',
  '  float darkCover = leafMask * 0.72 * env;',
  '  float hotAmt = clamp(midVein * 1.15 + cuttingRim * 0.85 + sideHalf * leafMask * 0.45, 0.0, 1.25) * env;',
  '  float outAlpha = clamp(max(darkCover, min(1.0, hotAmt * 0.78)), 0.0, 0.96);',
  '  if (outAlpha < 0.008) discard;',
  '  vec3 darkCol = uDark * 0.55;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(midVein * 0.85 + cuttingRim * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(darkCol * darkCover + hotCol * hotAmt, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const WISP_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float arcY = p.y + (p.x * p.x) * 0.48 - 0.16;',
  '  float vineBand = 1.0 - smoothstep(0.04, 0.34, abs(arcY));',
  '  float thorn = pow(max(0.0, sin(p.x * 11.0)), 8.0) * (1.0 - smoothstep(0.0, 0.52, abs(arcY)));',
  '  float endFade = 1.0 - smoothstep(0.55, 0.98, abs(p.x));',
  '  float mist = (1.0 - smoothstep(0.15, 0.96, length(vec2(p.x * 0.85, p.y * 1.25))));',
  '  float vine = clamp((vineBand + thorn * 0.75) * endFade, 0.0, 1.0);',
  '  float coreLine = (1.0 - smoothstep(0.0, 0.11, abs(arcY))) * endFade;',
  '  float env = uOpacity * vColor.r;',
  '  float darkCover = clamp(mist * 0.42 + vine * 0.65, 0.0, 0.88) * env;',
  '  float hotAmt = clamp(vine * 0.75 + coreLine * 0.95 + thorn * 0.65, 0.0, 1.2) * env;',
  '  float outAlpha = clamp(max(darkCover, min(1.0, hotAmt * 0.72)), 0.0, 0.94);',
  '  if (outAlpha < 0.006) discard;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(coreLine * 0.8 + thorn * 0.5, 0.0, 1.0));',
  '  gl_FragColor = vec4(uDark * 0.52 * darkCover + hotCol * hotAmt, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedQuad = null;
let sharedBubbleMat = null;
let sharedWispMat = null;
const _camQuat = new THREE.Quaternion();
const _tmpObj = new THREE.Object3D();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();

function ensureShared() {
  if (sharedQuad) return;
  faceFixedCamera(_tmpObj, 0);
  _camQuat.copy(_tmpObj.quaternion);
  sharedQuad = new THREE.PlaneGeometry(1, 1);
  sharedBubbleMat = new THREE.ShaderMaterial({
    vertexShader: BUBBLE_VERT,
    fragmentShader: BUBBLE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0x18e082) },
      uGlow: { value: new THREE.Color(0xc4ffe0) },
      uDark: { value: new THREE.Color(0x052b1a) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
  sharedWispMat = new THREE.ShaderMaterial({
    vertexShader: BUBBLE_VERT,
    fragmentShader: WISP_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0x18e082) },
      uGlow: { value: new THREE.Color(0xc4ffe0) },
      uDark: { value: new THREE.Color(0x052b1a) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
}

export default {
  id: 'hieu_ung_moc',
  budget: BUDGET,
  create(ctx) {
    ensureShared();
    const q = ctx.quality || 'mid';
    const bCount = q === 'low' ? 7 : (q === 'mid' ? 16 : 34);
    const wCount = q === 'low' ? 3 : (q === 'mid' ? 6 : 11);
    const rad = Math.max(0.45, ctx.radius || 0.55);
    const rng = Math.max(0.9, ctx.range || 1.4);
    const chargeMs = (ctx.timing && ctx.timing.charge) || 150;
    const fadeMs = (ctx.timing && ctx.timing.fade) || 250;

    const bMat = sharedBubbleMat.clone();
    bMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    bMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    bMat.uniforms.uDark.value.copy(ctx.palette.dark);

    const wMat = sharedWispMat.clone();
    wMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    wMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    wMat.uniforms.uDark.value.copy(ctx.palette.dark);

    const bMesh = new THREE.InstancedMesh(sharedQuad, bMat, bCount);
    const wMesh = new THREE.InstancedMesh(sharedQuad, wMat, wCount);
    bMesh.frustumCulled = false;
    wMesh.frustumCulled = false;

    const bubbles = [];
    for (let i = 0; i < bCount; i++) {
      bubbles.push({
        ang: (i / bCount) * Math.PI * 2 + Math.random() * 0.5,
        dist: rad * (0.45 + Math.random() * 0.65),
        size: (0.14 + Math.random() * 0.16) * (0.85 + rad * 0.25),
        speed: 0.7 + Math.random() * 0.55,
        wobble: 2.5 + Math.random() * 2.5,
        phase: Math.random() * 6.28,
        age: Math.random(),
        life: 0.85 + Math.random() * 0.65
      });
      _col.setRGB(1, 1, 1);
      bMesh.setColorAt(i, _col);
    }

    const wisps = [];
    for (let i = 0; i < wCount; i++) {
      wisps.push({
        ang: (i / wCount) * Math.PI * 2,
        dist: rad * (0.35 + Math.random() * 0.55),
        size: rad * (0.65 + Math.random() * 0.45),
        age: Math.random(),
        life: 0.9 + Math.random() * 0.5
      });
      _col.setRGB(1, 1, 1);
      wMesh.setColorAt(i, _col);
    }
    bMesh.instanceColor.needsUpdate = true;
    wMesh.instanceColor.needsUpdate = true;

    ctx.scene.add(wMesh);
    ctx.scene.add(bMesh);

    let phase = 'charge';
    let elapsed = 0;
    let fadeElapsed = 0;
    let done = false;

    return {
      onPhase(next) {
        phase = next;
        if (next === 'fade') fadeElapsed = 0;
      },
      update(dt) {
        if (done) return;
        elapsed += dt;
        const ox = ctx.origin.x;
        const oy = ctx.origin.y;
        const oz = ctx.origin.z;

        let globalAlpha = 1;
        let popBoost = 0;
        if (phase === 'charge') {
          globalAlpha = Math.min(1, (elapsed * 1000) / chargeMs);
        } else if (phase === 'fade') {
          fadeElapsed += dt;
          const ft = Math.min(1, (fadeElapsed * 1000) / fadeMs);
          globalAlpha = 1 - ft;
          popBoost = ft;
          if (ft >= 1) done = true;
        }
        bMat.uniforms.uOpacity.value = globalAlpha;
        wMat.uniforms.uOpacity.value = globalAlpha;

        for (let i = 0; i < bCount; i++) {
          const b = bubbles[i];
          b.age += dt / b.life;
          if (b.age >= 1) b.age -= 1;
          const u = b.age;
          const pop = u > 0.86 ? (u - 0.86) / 0.14 : 0;
          const grow = Math.min(1, u / 0.15);
          const s = b.size * 1.45 * grow * (1 + pop * 0.35 + popBoost * 0.45);
          const h = u * (rng + 0.45);
          const wob = Math.sin(elapsed * b.wobble + b.phase) * 0.18;
          const a = b.ang + elapsed * 1.6 + wob;
          _pos.set(ox + Math.cos(a) * b.dist, oy + 0.12 + h, oz + Math.sin(a) * b.dist);
          _scale.set(s, s * 1.25, 1);
          _mat.compose(_pos, _camQuat, _scale);
          bMesh.setMatrixAt(i, _mat);
          const alpha = (1 - pop) * grow;
          const rotNorm = 0.5 + 0.42 * Math.sin(b.phase + elapsed * 2.4);
          _col.setRGB(alpha, 1, rotNorm);
          bMesh.setColorAt(i, _col);
        }
        bMesh.instanceMatrix.needsUpdate = true;
        bMesh.instanceColor.needsUpdate = true;

        for (let i = 0; i < wCount; i++) {
          const w = wisps[i];
          w.age += dt / w.life;
          if (w.age >= 1) w.age -= 1;
          const u = w.age;
          const burstMul = phase === 'charge' ? 1.25 : 1.0;
          const s = w.size * (0.65 + u * 0.65) * burstMul;
          const a = w.ang + elapsed * 0.7;
          _pos.set(ox + Math.cos(a) * w.dist, oy + 0.2 + u * rng * 0.9, oz + Math.sin(a) * w.dist);
          _scale.set(s, s * 1.35, 1);
          _mat.compose(_pos, _camQuat, _scale);
          wMesh.setMatrixAt(i, _mat);
          const alpha = Math.sin(u * Math.PI);
          _col.setRGB(alpha, 1, 1);
          wMesh.setColorAt(i, _col);
        }
        wMesh.instanceMatrix.needsUpdate = true;
        wMesh.instanceColor.needsUpdate = true;
      },
      isDone() { return done; },
      dispose() {
        ctx.scene.remove(bMesh);
        ctx.scene.remove(wMesh);
        bMesh.dispose();
        wMesh.dispose();
        bMat.dispose();
        wMat.dispose();
      }
    };
  }
};

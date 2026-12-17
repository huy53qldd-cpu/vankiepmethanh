// src/vfx/effects/hoa_an_no.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createVongNo } from './_khoi/vong_no.js';

const BUDGET = { low: 20, mid: 50, high: 110 };

const GROUND_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const GROUND_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uProg;',
  'uniform float uFade;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float tongue = sin(ang * 14.0 + uTime * 9.0) * 0.048 + cos(ang * 9.0 - uTime * 6.0) * 0.032;',
  '  float edge = uProg * 0.94 + tongue * uProg;',
  '  float ring = smoothstep(max(0.0, edge - 0.15), max(0.01, edge - 0.03), r) * (1.0 - smoothstep(edge, min(1.0, edge + 0.055), r));',
  '  float rays12 = pow(abs(cos(ang * 6.0)), 6.0);',
  '  float fissures = pow(abs(sin(ang * 9.0 + sin(r * 11.0) * 0.45)), 16.0) * (1.0 - smoothstep(0.10, max(0.15, edge), r));',
  '  float sun = (1.0 - smoothstep(0.16, 0.56 + rays12 * 0.26, r)) * smoothstep(0.10, 0.22, r) * uProg;',
  '  float scorch = (1.0 - smoothstep(0.18, 0.94, r)) * 0.68 * (1.0 - uFade * 0.88);',
  '  float fire = clamp(ring * 1.25 + sun * 0.95 + fissures * 0.95, 0.0, 1.35) * (1.0 - uFade);',
  '  float outAlpha = clamp(max(scorch, min(1.0, fire * 0.85)), 0.0, 0.96) * (1.0 - uFade * 0.95);',
  '  if (outAlpha < 0.005) discard;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(ring * 0.78 + sun * 0.72 + fissures * 0.55, 0.0, 1.0));',
  '  gl_FragColor = vec4(uDark * 0.38 * scorch + hotCol * fire, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const PUFF_VERT = [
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

const PUFF_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float billow = r + sin(ang * 5.0 + vColor.b * 6.28) * 0.08;',
  '  float m = 1.0 - smoothstep(0.14, 0.98, billow);',
  '  float hotCore = 1.0 - smoothstep(0.0, 0.52, billow);',
  '  float env = uOpacity * vColor.r;',
  '  float darkCover = m * 0.76 * env;',
  '  float hotAmt = (m * 0.55 + hotCore * 0.88 * vColor.g) * env;',
  '  float outAlpha = clamp(max(darkCover, min(1.0, hotAmt * 0.75)), 0.0, 0.94);',
  '  if (outAlpha < 0.005) discard;',
  '  vec3 hotCol = mix(uPrimary, uGlow, clamp(hotCore * vColor.g, 0.0, 1.0));',
  '  gl_FragColor = vec4(uDark * 0.42 * darkCover + hotCol * hotAmt, outAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedQuad = null;
let sharedGroundMat = null;
let sharedPuffMat = null;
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
  sharedGroundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff521b) },
      uGlow: { value: new THREE.Color(0xfff1a8) },
      uDark: { value: new THREE.Color(0x2a0c04) },
      uProg: { value: 0 },
      uFade: { value: 0 },
      uTime: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor
  });
  sharedPuffMat = new THREE.ShaderMaterial({
    vertexShader: PUFF_VERT,
    fragmentShader: PUFF_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff420a) },
      uGlow: { value: new THREE.Color(0xfff1a8) },
      uDark: { value: new THREE.Color(0x1f0402) },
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
  id: 'hoa_an_no',
  budget: BUDGET,
  create(ctx) {
    ensureShared();
    const q = ctx.quality || 'mid';
    const pCount = q === 'low' ? 12 : (q === 'mid' ? 30 : 65);
    const vnMax = q === 'low' ? 8 : (q === 'mid' ? 20 : 45);
    const rad = Math.max(1.0, ctx.radius || 2.5);
    const chargeMs = (ctx.timing && ctx.timing.charge) || 60;
    const burstMs = (ctx.timing && ctx.timing.burst) || 220;
    const fadeMs = (ctx.timing && ctx.timing.fade) || 350;
    const ox = ctx.origin.x;
    const oy = ctx.origin.y;
    const oz = ctx.origin.z;

    const gMat = sharedGroundMat.clone();
    gMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    gMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    gMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const ground = new THREE.Mesh(sharedQuad, gMat);
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(ox, oy + 0.04, oz);
    ground.scale.set(rad * 2, rad * 2, 1);
    ground.visible = false;

    const pMat = sharedPuffMat.clone();
    pMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    pMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    pMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const pMesh = new THREE.InstancedMesh(sharedQuad, pMat, pCount);
    pMesh.frustumCulled = false;

    const puffs = [];
    for (let i = 0; i < pCount; i++) {
      const isEmber = i >= Math.floor(pCount * 0.55);
      puffs.push({
        isEmber,
        ang: (i / pCount) * Math.PI * 2 + Math.random() * 0.5,
        dist: rad * (isEmber ? (0.3 + Math.random() * 0.7) : (0.35 + Math.random() * 0.55)),
        maxH: isEmber ? (1.4 + Math.random() * 1.1) : (0.9 + Math.random() * 0.75),
        size: isEmber ? (0.12 + Math.random() * 0.1) : (0.55 + Math.random() * 0.45)
      });
      _col.setRGB(1, 1, 1);
      pMesh.setColorAt(i, _col);
    }
    pMesh.instanceColor.needsUpdate = true;

    ctx.scene.add(ground);
    ctx.scene.add(pMesh);

    let vongNo = null;
    let phase = 'charge';
    let elapsed = 0;
    let phaseElapsed = 0;
    let done = false;

    return {
      onPhase(next) {
        phase = next;
        phaseElapsed = 0;
        if (next === 'burst') {
          ground.visible = true;
          vongNo = createVongNo(ctx.scene, {
            origin: ctx.origin,
            radius: rad,
            color: ctx.palette.primary,
            coreColor: ctx.palette.glow,
            rayCount: q === 'low' ? 6 : (q === 'mid' ? 10 : 14),
            flashSize: rad * 0.75,
            ground: true,
            maxParticles: vnMax,
            particleLife: 0.45,
            gravity: -2.2,
            quality: q
          });
          return { shake: 0.15 };
        }
      },
      update(dt) {
        if (done) return;
        elapsed += dt;
        phaseElapsed += dt;
        gMat.uniforms.uTime.value = elapsed;

        if (phase === 'charge') {
          const t = Math.min(1, (phaseElapsed * 1000) / chargeMs);
          for (let i = 0; i < pCount; i++) {
            const p = puffs[i];
            const d = p.dist * 0.75 * (1 - t);
            const sz = p.size * (0.45 + t * 0.35);
            _pos.set(ox + Math.cos(p.ang) * d, oy + 0.55, oz + Math.sin(p.ang) * d);
            _scale.set(sz, sz, 1);
            _mat.compose(_pos, _camQuat, _scale);
            pMesh.setMatrixAt(i, _mat);
            _col.setRGB(t, 1, 1);
            pMesh.setColorAt(i, _col);
          }
        } else if (phase === 'burst') {
          const t = Math.min(1, (phaseElapsed * 1000) / burstMs);
          const ease = 1 - Math.pow(1 - t, 3);
          gMat.uniforms.uProg.value = ease;
          gMat.uniforms.uFade.value = 0;
          if (vongNo) {
            vongNo.setProgress(ease * 0.85);
            vongNo.setOpacity(1);
            vongNo.update(dt);
          }
          for (let i = 0; i < pCount; i++) {
            const p = puffs[i];
            const d = p.dist * ease;
            const y = oy + 0.2 + p.maxH * ease;
            const sz = p.size * (0.5 + ease * 0.7);
            _pos.set(ox + Math.cos(p.ang) * d, y, oz + Math.sin(p.ang) * d);
            _scale.set(sz, sz, 1);
            _mat.compose(_pos, _camQuat, _scale);
            pMesh.setMatrixAt(i, _mat);
            _col.setRGB(p.isEmber ? 1 : 0.72, 1, 1);
            pMesh.setColorAt(i, _col);
          }
        } else if (phase === 'fade') {
          const t = Math.min(1, (phaseElapsed * 1000) / fadeMs);
          gMat.uniforms.uProg.value = 1;
          gMat.uniforms.uFade.value = t;
          if (vongNo) {
            vongNo.setProgress(0.85 + t * 0.15);
            vongNo.setOpacity(1 - t);
            vongNo.update(dt);
          }
          for (let i = 0; i < pCount; i++) {
            const p = puffs[i];
            const d = p.dist * (p.isEmber ? (1 + t * 0.25) : (1 - t * 0.3));
            const y = oy + 0.2 + p.maxH + (p.isEmber ? t * 1.1 : -t * 0.35);
            const sz = p.size * (p.isEmber ? (1 - t * 0.6) : (1.2 - t * 0.75));
            _pos.set(ox + Math.cos(p.ang) * d, y, oz + Math.sin(p.ang) * d);
            _scale.set(sz, sz, 1);
            _mat.compose(_pos, _camQuat, _scale);
            pMesh.setMatrixAt(i, _mat);
            _col.setRGB((1 - t) * (p.isEmber ? 1 : 0.65), 1 - t * 0.6, 1);
            pMesh.setColorAt(i, _col);
          }
          if (t >= 1) done = true;
        }
        pMesh.instanceMatrix.needsUpdate = true;
        pMesh.instanceColor.needsUpdate = true;
      },
      isDone() { return done; },
      dispose() {
        ctx.scene.remove(ground);
        ctx.scene.remove(pMesh);
        pMesh.dispose();
        gMat.dispose();
        pMat.dispose();
        if (vongNo) vongNo.dispose();
      }
    };
  }
};

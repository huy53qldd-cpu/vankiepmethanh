// src/vfx/effects/hieu_ung_hoa.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const BUDGET = { low: 8, mid: 18, high: 36 };

const QUAD_VERT = [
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

const SEAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float rays = pow(abs(cos(ang * 6.0 + uTime * 1.4)), 3.0);',
  '  float core = 1.0 - smoothstep(0.18, 0.36, r);',
  '  float sunRay = (1.0 - smoothstep(0.32, 0.62 + rays * 0.22, r)) * smoothstep(0.22, 0.34, r);',
  '  float ring = smoothstep(0.66, 0.76, r) * (1.0 - smoothstep(0.84, 0.96, r));',
  '  float flame = smoothstep(0.72, 0.92, r + sin(ang * 10.0 - uTime * 7.0) * 0.06) * (1.0 - smoothstep(0.9, 1.0, r));',
  '  float back = 1.0 - smoothstep(0.76, 0.98, r);',
  '  vec3 col = mix(uDark * 0.85, uPrimary, clamp(ring + flame * 1.2 + sunRay * 0.7, 0.0, 1.0));',
  '  col = mix(col, uGlow, clamp(core + sunRay * 0.85 + vColor.g, 0.0, 1.0));',
  '  float a = clamp(back * 0.82 + flame * 0.9 + core, 0.0, 1.0) * uOpacity * vColor.r;',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const EMBER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  float r = length(vUv * 2.0 - 1.0);',
  '  if (r > 1.0) discard;',
  '  float m = 1.0 - smoothstep(0.05, 1.0, r);',
  '  vec3 col = mix(uPrimary, uGlow, m);',
  '  gl_FragColor = vec4(col, m * m * uOpacity * vColor.r);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedQuad = null;
let sharedSealMat = null;
let sharedEmberMat = null;
const _camQuat = new THREE.Quaternion();
const _tmpObj = new THREE.Object3D();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();
const RIGHT_X = 0.70710678;
const RIGHT_Z = -0.70710678;

function ensureShared() {
  if (sharedQuad) return;
  faceFixedCamera(_tmpObj, 0);
  _camQuat.copy(_tmpObj.quaternion);
  sharedQuad = new THREE.PlaneGeometry(1, 1);
  sharedSealMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: SEAL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff5a1f) },
      uGlow: { value: new THREE.Color(0xfff0a0) },
      uDark: { value: new THREE.Color(0x3a0f04) },
      uTime: { value: 0 },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  sharedEmberMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: EMBER_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xff5a1f) },
      uGlow: { value: new THREE.Color(0xffe885) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

export default {
  id: 'hieu_ung_hoa',
  budget: BUDGET,
  create(ctx) {
    ensureShared();
    const q = ctx.quality || 'mid';
    const maxSeals = 3;
    const eCount = q === 'low' ? 5 : (q === 'mid' ? 15 : 33);
    const rad = Math.max(0.45, ctx.radius || 0.55);
    const rng = Math.max(0.9, ctx.range || 1.4);
    const fadeMs = (ctx.timing && ctx.timing.fade) || 200;

    const sMat = sharedSealMat.clone();
    sMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    sMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    sMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const eMat = sharedEmberMat.clone();
    eMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    eMat.uniforms.uGlow.value.copy(ctx.palette.glow);

    const sMesh = new THREE.InstancedMesh(sharedQuad, sMat, maxSeals);
    const eMesh = new THREE.InstancedMesh(sharedQuad, eMat, eCount);
    sMesh.frustumCulled = false;
    eMesh.frustumCulled = false;

    const seals = [];
    for (let i = 0; i < maxSeals; i++) {
      seals.push({ xOff: 0, slam: 1 });
      _col.setRGB(0, 0, 1);
      sMesh.setColorAt(i, _col);
    }
    const embers = [];
    for (let i = 0; i < eCount; i++) {
      embers.push({
        ang: Math.random() * Math.PI * 2,
        dist: rad * (0.25 + Math.random() * 0.7),
        size: 0.08 + Math.random() * 0.08,
        age: Math.random(),
        life: 0.65 + Math.random() * 0.55
      });
      _col.setRGB(1, 1, 1);
      eMesh.setColorAt(i, _col);
    }
    sMesh.instanceColor.needsUpdate = true;
    eMesh.instanceColor.needsUpdate = true;

    ctx.scene.add(eMesh);
    ctx.scene.add(sMesh);

    let phase = 'charge';
    let stacks = 0;
    let elapsed = 0;
    let fadeElapsed = 0;
    let done = false;

    return {
      onPhase(next) {
        phase = next;
        if (next === 'burst') {
          if (stacks < maxSeals) {
            stacks += 1;
            const idx = stacks - 1;
            seals[idx].slam = 0;
            seals[idx].xOff = (idx - (stacks - 1) * 0.5) * 0.48;
          } else {
            seals[maxSeals - 1].slam = 0;
          }
        } else if (next === 'fade') {
          fadeElapsed = 0;
        }
      },
      update(dt) {
        if (done) return;
        elapsed += dt;
        const ox = ctx.origin.x;
        const oy = ctx.origin.y;
        const oz = ctx.origin.z;

        let alpha = 1;
        let flare = 0;
        if (phase === 'fade') {
          fadeElapsed += dt;
          const ft = Math.min(1, (fadeElapsed * 1000) / fadeMs);
          flare = ft;
          alpha = 1 - ft;
          if (ft >= 1) done = true;
        }
        sMat.uniforms.uTime.value = elapsed;
        sMat.uniforms.uOpacity.value = alpha;
        eMat.uniforms.uOpacity.value = alpha;

        const baseY = oy + rng + 0.45;
        const spacing = 0.48;
        for (let i = 0; i < maxSeals; i++) {
          const s = seals[i];
          if (i >= stacks) {
            _scale.set(0.001, 0.001, 0.001);
            _pos.set(ox, baseY, oz);
            _mat.compose(_pos, _camQuat, _scale);
            sMesh.setMatrixAt(i, _mat);
            _col.setRGB(0, 0, 1);
            sMesh.setColorAt(i, _col);
            continue;
          }
          s.slam = Math.min(1, s.slam + dt * 5.5);
          const targetX = (i - (stacks - 1) * 0.5) * spacing;
          s.xOff += (targetX - s.xOff) * Math.min(1, dt * 12);
          const slamScale = 1 + Math.pow(1 - s.slam, 2) * 0.85;
          const bob = Math.sin(elapsed * 3.5 + i * 1.4) * 0.05;
          const sz = 0.4 * slamScale * (1 + flare * 0.45);
          _pos.set(ox + RIGHT_X * s.xOff, baseY + bob + flare * 0.2, oz + RIGHT_Z * s.xOff);
          _scale.set(sz, sz, 1);
          _mat.compose(_pos, _camQuat, _scale);
          sMesh.setMatrixAt(i, _mat);
          const flash = (1 - s.slam) * 0.9 + flare * 0.8;
          _col.setRGB(1, flash, 1);
          sMesh.setColorAt(i, _col);
        }
        sMesh.instanceMatrix.needsUpdate = true;
        sMesh.instanceColor.needsUpdate = true;

        for (let i = 0; i < eCount; i++) {
          const e = embers[i];
          e.age += dt / e.life;
          if (e.age >= 1) e.age -= 1;
          const u = e.age;
          const a = e.ang + elapsed * 1.2;
          const sz = e.size * (1 - u * 0.5);
          _pos.set(ox + Math.cos(a) * e.dist, oy + 0.15 + u * (rng + 0.35), oz + Math.sin(a) * e.dist);
          _scale.set(sz, sz * 1.3, 1);
          _mat.compose(_pos, _camQuat, _scale);
          eMesh.setMatrixAt(i, _mat);
          _col.setRGB(Math.sin(u * Math.PI), 1, 1);
          eMesh.setColorAt(i, _col);
        }
        eMesh.instanceMatrix.needsUpdate = true;
        eMesh.instanceColor.needsUpdate = true;
      },
      isDone() { return done; },
      dispose() {
        ctx.scene.remove(sMesh);
        ctx.scene.remove(eMesh);
        sMesh.dispose();
        eMesh.dispose();
        sMat.dispose();
        eMat.dispose();
      }
    };
  }
};

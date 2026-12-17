// src/vfx/effects/hieu_ung_thuy.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const BUDGET = { low: 10, mid: 22, high: 45 };

const CRYSTAL_VERT = [
  'varying vec3 vNorm;',
  'varying vec3 vViewDir;',
  'varying float vY;',
  'void main() {',
  '  vNorm = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  vY = position.y + 0.5;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  vViewDir = normalize(-mvPos.xyz);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const CRYSTAL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec3 vNorm;',
  'varying vec3 vViewDir;',
  'varying float vY;',
  'void main() {',
  '  vec3 n = normalize(vNorm);',
  '  vec3 v = normalize(vViewDir);',
  '  float ndl = dot(n, normalize(vec3(0.45, 0.82, 0.38))) * 0.5 + 0.5;',
  '  float fresnel = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 2.3);',
  '  float spec = pow(clamp(ndl, 0.0, 1.0), 10.0);',
  '  vec3 deepAbyss = mix(uDark * 0.55, vec3(0.02, 0.11, 0.28), 0.5);',
  '  vec3 bright = mix(uGlow, vec3(0.94, 0.99, 1.0), 0.6);',
  '  vec3 col = mix(deepAbyss, uPrimary, smoothstep(0.22, 0.68, ndl) * 0.85 + vY * 0.25);',
  '  col = mix(col, bright, clamp(fresnel * 0.85 + spec * 0.82 + smoothstep(0.75, 1.0, vY) * 0.45, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, 0.94 * uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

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

const MIST_FRAG = [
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
  '  float dendrite = pow(abs(cos(ang * 6.0 + sin(r * 10.0) * 0.35)), 8.0) * (1.0 - smoothstep(0.15, 0.95, r));',
  '  float frostRing = smoothstep(0.58, 0.76, r) * (1.0 - smoothstep(0.80, 0.96, r));',
  '  float chill = 1.0 - smoothstep(0.12, 0.98, r);',
  '  float iceLine = clamp(dendrite * 0.85 + frostRing * 0.72, 0.0, 1.0);',
  '  vec3 col = mix(uDark * 0.55, uPrimary, clamp(chill * 0.55 + iceLine, 0.0, 1.0));',
  '  col = mix(col, uGlow, iceLine * 0.75);',
  '  float alpha = clamp(chill * chill * 0.38 + iceLine * 0.52, 0.0, 0.85) * uOpacity * vColor.r;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const FLAKE_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float star6 = pow(abs(cos(a * 3.0)), 10.0) * (1.0 - smoothstep(0.08, 0.96, r));',
  '  float hex = smoothstep(0.32, 0.42, r) * (1.0 - smoothstep(0.46, 0.56, r)) * (0.5 + 0.5 * abs(cos(a * 3.0)));',
  '  float core = 1.0 - smoothstep(0.0, 0.32, r);',
  '  float alpha = clamp(star6 * 0.95 + hex * 0.75 + core * 0.85, 0.0, 1.0) * uOpacity * vColor.r;',
  '  if (alpha < 0.006) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(core + star6 * 0.65, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedCrystalGeo = null;
let sharedQuad = null;
let sharedCrystalMat = null;
let sharedMistMat = null;
let sharedFlakeMat = null;
const _camQuat = new THREE.Quaternion();
const _flatQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI * 0.5);
const _tmpObj = new THREE.Object3D();
const _pos = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();

function ensureShared() {
  if (sharedCrystalGeo) return;
  faceFixedCamera(_tmpObj, 0);
  _camQuat.copy(_tmpObj.quaternion);
  sharedCrystalGeo = new THREE.OctahedronGeometry(0.5, 0);
  sharedQuad = new THREE.PlaneGeometry(1, 1);
  sharedCrystalMat = new THREE.ShaderMaterial({
    vertexShader: CRYSTAL_VERT,
    fragmentShader: CRYSTAL_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0x5fd4ff) },
      uGlow: { value: new THREE.Color(0xe6fbff) },
      uDark: { value: new THREE.Color(0x164a6e) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending
  });
  sharedMistMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: MIST_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0x22a4ff) },
      uGlow: { value: new THREE.Color(0xdcf6ff) },
      uDark: { value: new THREE.Color(0x061b42) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  sharedFlakeMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: FLAKE_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0x22a4ff) },
      uGlow: { value: new THREE.Color(0xe6fbff) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

export default {
  id: 'hieu_ung_thuy',
  budget: BUDGET,
  create(ctx) {
    ensureShared();
    const q = ctx.quality || 'mid';
    const cCount = q === 'low' ? 6 : (q === 'mid' ? 6 : 7);
    const mCount = q === 'low' ? 2 : (q === 'mid' ? 10 : 16);
    const fCount = q === 'low' ? 2 : (q === 'mid' ? 6 : 12);
    const rad = Math.max(0.45, ctx.radius || 0.55);
    const rng = Math.max(0.8, ctx.range || 1.1);
    const isQuad = rng < rad * 3;
    const semiLong = isQuad ? rad * 1.9 : rad * 1.35;
    const semiShort = isQuad ? rad * 1.25 : rad * 1.35;
    const sizeMul = Math.max(0.85, 1 + (rad - 0.55) * 1.08);
    const chargeMs = (ctx.timing && ctx.timing.charge) || 150;
    const fadeMs = (ctx.timing && ctx.timing.fade) || 250;

    const cMat = sharedCrystalMat.clone();
    cMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    cMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    cMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const mMat = sharedMistMat.clone();
    mMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    mMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    mMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const fMat = sharedFlakeMat.clone();
    fMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    fMat.uniforms.uGlow.value.copy(ctx.palette.glow);

    const cMesh = new THREE.InstancedMesh(sharedCrystalGeo, cMat, cCount);
    const mMesh = new THREE.InstancedMesh(sharedQuad, mMat, mCount);
    const fMesh = new THREE.InstancedMesh(sharedQuad, fMat, fCount);
    cMesh.frustumCulled = false;
    mMesh.frustumCulled = false;
    fMesh.frustumCulled = false;

    const crystals = [];
    for (let i = 0; i < cCount; i++) {
      const ang = (i / cCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      crystals.push({
        ang,
        h: (0.7 + Math.random() * 0.4) * sizeMul,
        w: (0.24 + Math.random() * 0.1) * sizeMul,
        tilt: 0.26 + Math.random() * 0.2
      });
    }
    const mists = [];
    for (let i = 0; i < mCount; i++) {
      mists.push({
        ang: (i / mCount) * Math.PI * 2,
        size: rad * (1.0 + Math.random() * 0.55),
        age: Math.random(),
        life: 1.4 + Math.random() * 0.6
      });
      _col.setRGB(1, 1, 1);
      mMesh.setColorAt(i, _col);
    }
    const flakes = [];
    for (let i = 0; i < fCount; i++) {
      flakes.push({
        ang: Math.random() * Math.PI * 2,
        distMul: 0.45 + Math.random() * 0.65,
        size: (0.14 + Math.random() * 0.1) * Math.min(1.4, sizeMul),
        age: Math.random(),
        life: 1.15 + Math.random() * 0.7
      });
      _col.setRGB(1, 1, 1);
      fMesh.setColorAt(i, _col);
    }
    mMesh.instanceColor.needsUpdate = true;
    fMesh.instanceColor.needsUpdate = true;

    ctx.scene.add(mMesh);
    ctx.scene.add(cMesh);
    ctx.scene.add(fMesh);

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
        const dirA = ctx.direction ? Math.atan2(ctx.direction.z, ctx.direction.x) : 0;
        const cosD = Math.cos(dirA);
        const sinD = Math.sin(dirA);

        let grow = 1;
        let alpha = 1;
        let shatter = 0;
        if (phase === 'charge') {
          grow = Math.min(1, (elapsed * 1000) / chargeMs);
          grow = 1 - Math.pow(1 - grow, 3);
        } else if (phase === 'fade') {
          fadeElapsed += dt;
          shatter = Math.min(1, (fadeElapsed * 1000) / fadeMs);
          alpha = 1 - shatter;
          if (shatter >= 1) done = true;
        }
        cMat.uniforms.uOpacity.value = alpha;
        mMat.uniforms.uOpacity.value = alpha;
        fMat.uniforms.uOpacity.value = alpha;

        for (let i = 0; i < cCount; i++) {
          const c = crystals[i];
          const lf = Math.cos(c.ang) * semiLong;
          const lr = Math.sin(c.ang) * semiShort;
          const wx = lf * cosD - lr * sinD;
          const wz = lf * sinD + lr * cosD;
          const len = Math.hypot(wx, wz) || 1;
          const ux = wx / len;
          const uz = wz / len;
          const camSide = Math.max(0, Math.min(1, (ux + uz) * 0.707));
          const hCam = c.h * (1 - camSide * 0.25);
          const curH = hCam * grow * (1 - shatter * 0.45);
          const curW = c.w * grow * (1 - shatter * 0.35);
          const push = shatter * 0.32;
          _pos.set(ox + wx + ux * push, oy + curH * 0.38 - shatter * 0.25, oz + wz + uz * push);
          _axis.set(-uz, 0, ux);
          _quat.setFromAxisAngle(_axis, -(c.tilt + shatter * 0.75));
          _scale.set(curW, curH, curW);
          _mat.compose(_pos, _quat, _scale);
          cMesh.setMatrixAt(i, _mat);
        }
        cMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < mCount; i++) {
          const m = mists[i];
          m.age += dt / m.life;
          if (m.age >= 1) m.age -= 1;
          const a = m.ang + elapsed * 0.3;
          const lf = Math.cos(a) * semiLong * 0.9;
          const lr = Math.sin(a) * semiShort * 0.9;
          const wx = lf * cosD - lr * sinD;
          const wz = lf * sinD + lr * cosD;
          const s = m.size * (0.8 + m.age * 0.45);
          _pos.set(ox + wx, oy + 0.08 + m.age * 0.08, oz + wz);
          _scale.set(s, s, 1);
          _mat.compose(_pos, _flatQuat, _scale);
          mMesh.setMatrixAt(i, _mat);
          _col.setRGB(Math.sin(m.age * Math.PI), 1, 1);
          mMesh.setColorAt(i, _col);
        }
        mMesh.instanceMatrix.needsUpdate = true;
        mMesh.instanceColor.needsUpdate = true;

        for (let i = 0; i < fCount; i++) {
          const f = flakes[i];
          f.age += dt / f.life;
          if (f.age >= 1) f.age -= 1;
          const a = f.ang + Math.sin(elapsed * 2 + i) * 0.2;
          const lf = Math.cos(a) * semiLong * f.distMul;
          const lr = Math.sin(a) * semiShort * f.distMul;
          const wx = lf * cosD - lr * sinD;
          const wz = lf * sinD + lr * cosD;
          const y = (1 - f.age) * (rng + 0.45) + 0.12;
          _pos.set(ox + wx, oy + y, oz + wz);
          _scale.set(f.size, f.size, 1);
          _mat.compose(_pos, _camQuat, _scale);
          fMesh.setMatrixAt(i, _mat);
          _col.setRGB(Math.sin(f.age * Math.PI), 1, 1);
          fMesh.setColorAt(i, _col);
        }
        fMesh.instanceMatrix.needsUpdate = true;
        fMesh.instanceColor.needsUpdate = true;
      },
      isDone() { return done; },
      dispose() {
        ctx.scene.remove(cMesh);
        ctx.scene.remove(mMesh);
        ctx.scene.remove(fMesh);
        cMesh.dispose();
        mMesh.dispose();
        fMesh.dispose();
        cMat.dispose();
        mMat.dispose();
        fMat.dispose();
      }
    };
  }
};

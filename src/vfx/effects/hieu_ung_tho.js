// src/vfx/effects/hieu_ung_tho.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const BUDGET = { low: 12, mid: 24, high: 45 };

const ROCK_VERT = [
  'varying vec3 vNorm;',
  'varying vec3 vLocal;',
  'varying float vY;',
  'void main() {',
  '  vNorm = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  vLocal = position;',
  '  vY = position.y + 0.5;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const ROCK_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uCrack;',
  'uniform float uOpacity;',
  'varying vec3 vNorm;',
  'varying vec3 vLocal;',
  'varying float vY;',
  'void main() {',
  '  vec3 n = normalize(vNorm);',
  '  float lit = clamp(dot(n, normalize(vec3(0.50, 0.78, 0.42))) * 0.5 + 0.5, 0.0, 1.0);',
  '  vec3 basalt = mix(uDark * 0.36, uDark * 1.35, pow(lit, 1.35));',
  '  float pat1 = abs(sin(vLocal.x * 16.0 + vLocal.y * 11.0 - vLocal.z * 14.0));',
  '  float pat2 = abs(cos(vLocal.z * 19.0 - vLocal.y * 13.0));',
  '  float magmaVein = (1.0 - smoothstep(0.0, 0.16, pat1 * pat2)) * (1.0 - smoothstep(0.35, 0.96, vY));',
  '  float baseCrevice = (1.0 - smoothstep(0.04, 0.34, vY));',
  '  float magma = clamp((magmaVein * 0.95 + baseCrevice * 0.85) * uCrack, 0.0, 1.0);',
  '  vec3 col = mix(basalt, uPrimary * 1.15, magma);',
  '  col = mix(col, uGlow, magma * magma * 0.78);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const DUST_VERT = [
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

const DUST_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'void main() {',
  '  float r = length(vUv * 2.0 - 1.0);',
  '  if (r > 1.0) discard;',
  '  float m = 1.0 - smoothstep(0.12, 1.0, r);',
  '  float ember = 1.0 - smoothstep(0.0, 0.42, r);',
  '  vec3 col = mix(uDark * 0.65, uPrimary, smoothstep(0.22, 0.85, m) * 0.72);',
  '  col = mix(col, uGlow, ember * 0.48);',
  '  gl_FragColor = vec4(col, m * m * 0.68 * uOpacity * vColor.r);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedRockGeo = null;
let sharedQuad = null;
let sharedRockMat = null;
let sharedDustMat = null;
const _camQuat = new THREE.Quaternion();
const _tmpObj = new THREE.Object3D();
const _pos = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _spin = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _scale = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _col = new THREE.Color();

function ensureShared() {
  if (sharedRockGeo) return;
  faceFixedCamera(_tmpObj, 0);
  _camQuat.copy(_tmpObj.quaternion);
  sharedRockGeo = new THREE.DodecahedronGeometry(0.5, 0);
  sharedQuad = new THREE.PlaneGeometry(1, 1);
  sharedRockMat = new THREE.ShaderMaterial({
    vertexShader: ROCK_VERT,
    fragmentShader: ROCK_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xc49547) },
      uGlow: { value: new THREE.Color(0xffe07a) },
      uDark: { value: new THREE.Color(0x3b2814) },
      uCrack: { value: 0.9 },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: true,
    blending: THREE.NormalBlending
  });
  sharedDustMat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color(0xc95b14) },
      uGlow: { value: new THREE.Color(0xffd280) },
      uDark: { value: new THREE.Color(0x170e08) },
      uOpacity: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
}

export default {
  id: 'hieu_ung_tho',
  budget: BUDGET,
  create(ctx) {
    ensureShared();
    const q = ctx.quality || 'mid';
    const rCount = q === 'low' ? 6 : (q === 'mid' ? 6 : 7);
    const dCount = q === 'low' ? 6 : (q === 'mid' ? 18 : 38);
    const rad = Math.max(0.45, ctx.radius || 0.55);
    const rng = Math.max(0.8, ctx.range || 1.1);
    const isQuad = rng < rad * 3;
    const semiLong = isQuad ? rad * 1.9 : rad * 1.35;
    const semiShort = isQuad ? rad * 1.25 : rad * 1.35;
    const sizeMul = Math.max(0.85, 1 + (rad - 0.55) * 1.08);
    const chargeMs = (ctx.timing && ctx.timing.charge) || 100;
    const fadeMs = (ctx.timing && ctx.timing.fade) || 200;

    const rMat = sharedRockMat.clone();
    rMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    rMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    rMat.uniforms.uDark.value.copy(ctx.palette.dark);
    const dMat = sharedDustMat.clone();
    dMat.uniforms.uPrimary.value.copy(ctx.palette.primary);
    dMat.uniforms.uGlow.value.copy(ctx.palette.glow);
    dMat.uniforms.uDark.value.copy(ctx.palette.dark);

    const rMesh = new THREE.InstancedMesh(sharedRockGeo, rMat, rCount);
    const dMesh = new THREE.InstancedMesh(sharedQuad, dMat, dCount);
    rMesh.frustumCulled = false;
    dMesh.frustumCulled = false;

    const rocks = [];
    for (let i = 0; i < rCount; i++) {
      const ang = (i / rCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
      rocks.push({
        ang,
        h: (0.7 + Math.random() * 0.3) * sizeMul,
        w: (0.42 + Math.random() * 0.18) * sizeMul,
        tilt: 0.24 + Math.random() * 0.14,
        yaw: Math.random() * 6.28
      });
    }

    const dusts = [];
    for (let i = 0; i < dCount; i++) {
      dusts.push({
        ang: (i / dCount) * Math.PI * 2 + Math.random() * 0.35,
        size: (0.3 + Math.random() * 0.32) * sizeMul,
        age: Math.random(),
        life: 0.65 + Math.random() * 0.5
      });
      _col.setRGB(1, 1, 1);
      dMesh.setColorAt(i, _col);
    }
    dMesh.instanceColor.needsUpdate = true;

    ctx.scene.add(rMesh);
    ctx.scene.add(dMesh);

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

        let rise = 1;
        let sink = 0;
        let alpha = 1;
        if (phase === 'charge') {
          const t = Math.min(1, (elapsed * 1000) / chargeMs);
          rise = 1 - Math.pow(1 - t, 3);
        } else if (phase === 'fade') {
          fadeElapsed += dt;
          sink = Math.min(1, (fadeElapsed * 1000) / fadeMs);
          alpha = 1 - sink;
          if (sink >= 1) done = true;
        }
        rMat.uniforms.uOpacity.value = alpha;
        rMat.uniforms.uCrack.value = 0.78 + 0.22 * Math.sin(elapsed * 8.0);
        dMat.uniforms.uOpacity.value = alpha;

        const vib = phase === 'burst' ? Math.sin(elapsed * 38.0) * 0.015 : 0;
        for (let i = 0; i < rCount; i++) {
          const r = rocks[i];
          const lf = Math.cos(r.ang) * semiLong;
          const lr = Math.sin(r.ang) * semiShort;
          const wx = lf * cosD - lr * sinD;
          const wz = lf * sinD + lr * cosD;
          const len = Math.hypot(wx, wz) || 1;
          const ux = wx / len;
          const uz = wz / len;
          const camSide = Math.max(0, Math.min(1, (ux + uz) * 0.707));
          const hCam = r.h * (1 - camSide * 0.25);
          const curH = hCam * rise * (1 - sink * 0.35);
          const curW = r.w * (1 - sink * 0.3);
          const outPush = sink * 0.22;
          _pos.set(ox + wx + ux * outPush + vib, oy + curH * 0.36 - sink * curH * 0.7, oz + wz + uz * outPush - vib);
          _axis.set(-uz, 0, ux);
          _quat.setFromAxisAngle(_axis, r.tilt * (1 - sink * 1.4));
          _spin.setFromAxisAngle(_up, r.yaw);
          _quat.multiply(_spin);
          _scale.set(curW, curH, curW * 0.88);
          _mat.compose(_pos, _quat, _scale);
          rMesh.setMatrixAt(i, _mat);
        }
        rMesh.instanceMatrix.needsUpdate = true;

        for (let i = 0; i < dCount; i++) {
          const d = dusts[i];
          d.age += dt / d.life;
          if (d.age >= 1) d.age -= 1;
          const u = d.age;
          const spread = phase === 'charge' ? 1.25 : (phase === 'fade' ? 1.4 : 1.0);
          const lf = Math.cos(d.ang) * semiLong * (0.85 + u * 0.35 * spread);
          const lr = Math.sin(d.ang) * semiShort * (0.85 + u * 0.35 * spread);
          const wx = lf * cosD - lr * sinD;
          const wz = lf * sinD + lr * cosD;
          const s = d.size * (0.65 + u * 0.75);
          _pos.set(ox + wx, oy + 0.14 + u * 0.55, oz + wz);
          _scale.set(s, s, 1);
          _mat.compose(_pos, _camQuat, _scale);
          dMesh.setMatrixAt(i, _mat);
          _col.setRGB(Math.sin(u * Math.PI) * (phase === 'charge' ? 1.25 : 0.85), 1, 1);
          dMesh.setColorAt(i, _col);
        }
        dMesh.instanceMatrix.needsUpdate = true;
        dMesh.instanceColor.needsUpdate = true;
      },
      isDone() { return done; },
      dispose() {
        ctx.scene.remove(rMesh);
        ctx.scene.remove(dMesh);
        rMesh.dispose();
        dMesh.dispose();
        rMat.dispose();
        dMat.dispose();
      }
    };
  }
};

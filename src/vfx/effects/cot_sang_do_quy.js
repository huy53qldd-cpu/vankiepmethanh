// src/vfx/effects/cot_sang_do_quy.js
// Cột sáng chiến lợi phẩm 5 Phẩm Giai (Hoàng Thượng Phẩm / Huyền / Địa / Thiên):
// - Trụ quang 3D hai mặt cắt chữ thập + Mandala Trống Đồng 12 tia xoay dưới đất + Hạt tinh tú bay lên.
// - Riêng Thiên Giai (prismatic / giaiRank >= 4 / '#ffd95e'): Lõi Ánh Kim Hoàng Gia quấn dải Cực Quang Lưu Ly Thất Sắc (7-Color Prismatic Iridescence)!

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const BEAM_FRAG = [
  'uniform vec3 uColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uPrismatic;',
  'varying vec2 vUv;',
  'vec3 prismatic7(float h) {',
  '  return 0.56 + 0.44 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  'void main() {',
  '  float x = abs(vUv.x - 0.5) * 2.0;',
  '  float y = vUv.y;',
  '  float core = exp(-x * x * 24.0) * 0.62;',
  '  float sheen = exp(-x * x * 4.2) * 0.52;',
  '  float helix = pow(0.5 + 0.5 * sin(y * 16.0 - uTime * 5.0 + (vUv.x - 0.5) * 8.0), 2.4) * exp(-x * x * 5.2) * 0.68;',
  '  float topFade = 1.0 - smoothstep(0.32, 1.0, y);',
  '  float mask = (core + sheen + helix * (0.45 + 0.65 * uPrismatic)) * smoothstep(0.0, 0.06, y) * topFade;',
  '  float alpha = clamp(mask * 0.86, 0.0, 0.88) * uOpacity;',
  '  if (alpha < 0.006) discard;',
  '  vec3 baseCol = uPrismatic > 0.5 ? mix(prismatic7(y * 1.85 - uTime * 0.52 + (vUv.x - 0.5) * 0.75) * 1.12, vec3(1.0, 0.84, 0.36), core * 0.38) : uColor;',
  '  vec3 col = mix(baseCol, vec3(1.0, 0.96, 0.84), core * 0.26);',
  '  gl_FragColor = vec4(col * alpha, alpha * 0.42);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const BASE_FRAG = [
  'uniform vec3 uColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uPrismatic;',
  'varying vec2 vUv;',
  'vec3 prismatic7(float h) {',
  '  return 0.56 + 0.44 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uTime * 1.4;',
  '  float ring = smoothstep(0.74, 0.81, r) * (1.0 - smoothstep(0.86, 0.94, r));',
  '  float innerRing = smoothstep(0.46, 0.50, r) * (1.0 - smoothstep(0.53, 0.58, r)) * 0.7;',
  '  float sun12 = pow(abs(cos(a * 6.0)), 10.0) * smoothstep(0.20, 0.38, r) * (1.0 - smoothstep(0.75, 0.90, r));',
  '  float core = (1.0 - smoothstep(0.0, 0.26, r)) * 0.42;',
  '  float darkPlate = (1.0 - smoothstep(0.55, 0.96, r)) * 0.58;',
  '  float hotMask = clamp(ring * 0.92 + innerRing + sun12 * 0.78 + core, 0.0, 1.0);',
  '  float alpha = clamp(max(darkPlate, hotMask), 0.0, 0.94) * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 baseCol = uPrismatic > 0.5 ? mix(prismatic7(a / 6.2831853 - uTime * 0.35) * 1.08, vec3(1.0, 0.84, 0.36), sun12 * 0.48) : uColor;',
  '  vec3 col = mix(vec3(0.06, 0.04, 0.09), mix(baseCol, vec3(1.0, 0.95, 0.82), core * 0.35), hotMask);',
  '  gl_FragColor = vec4(col * alpha, alpha * 0.68);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

const MOTE_VERT = [
  'attribute float aAlpha;',
  'attribute float aHue;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vHue;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  vHue = aHue;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

const MOTE_FRAG = [
  'uniform vec3 uColor;',
  'uniform float uPrismatic;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vHue;',
  'vec3 prismatic7(float h) {',
  '  return 0.58 + 0.42 * cos(6.2831853 * (h + vec3(0.0, 0.333, 0.667)));',
  '}',
  'void main() {',
  '  if (vAlpha <= 0.005) discard;',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float core = exp(-r * r * 10.0);',
  '  float crossRay = exp(-abs(p.x) * 9.0) * exp(-abs(p.y) * 2.2) + exp(-abs(p.y) * 9.0) * exp(-abs(p.x) * 2.2);',
  '  float a = clamp(core * 0.9 + crossRay * 0.65, 0.0, 1.0) * vAlpha;',
  '  if (a < 0.008) discard;',
  '  vec3 baseCol = uPrismatic > 0.5 ? prismatic7(vHue + uTime * 0.5) : uColor;',
  '  vec3 col = mix(baseCol, vec3(1.0), core * 0.72);',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

let _beamGeo = null;
let _groundGeo = null;
let _moteQuad = null;
let _baseBeamMat = null;
let _baseGroundMat = null;
let _baseMoteMat = null;

function ensureShared() {
  if (_beamGeo) return;
  // Hai tấm chữ thập vuông góc dựng thẳng đứng cho trụ sáng có khối 3D thật ở mọi góc nhìn
  const p1 = new THREE.PlaneGeometry(0.68, 3.8);
  p1.translate(0, 1.9, 0);
  const pos1 = p1.attributes.position.array;
  const uv1 = p1.attributes.uv.array;
  const positions = new Float32Array(24);
  const uvs = new Float32Array(16);
  positions.set(pos1, 0);
  uvs.set(uv1, 0);
  for (let i = 0; i < 4; i++) {
    positions[12 + i * 3] = 0;
    positions[12 + i * 3 + 1] = pos1[i * 3 + 1];
    positions[12 + i * 3 + 2] = pos1[i * 3];
    uvs[8 + i * 2] = uv1[i * 2];
    uvs[8 + i * 2 + 1] = uv1[i * 2 + 1];
  }
  _beamGeo = new THREE.BufferGeometry();
  _beamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  _beamGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  _beamGeo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);

  _groundGeo = new THREE.PlaneGeometry(1.38, 1.38);
  _groundGeo.rotateX(-Math.PI / 2);
  _moteQuad = new THREE.PlaneGeometry(0.13, 0.13);

  _baseBeamMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BEAM_FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(0xa864ff) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPrismatic: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  _baseGroundMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BASE_FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(0xa864ff) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPrismatic: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

  _baseMoteMat = new THREE.ShaderMaterial({
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(0xa864ff) },
      uPrismatic: { value: 0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

const _dummy = new THREE.Object3D();

export default {
  id: 'cot_sang_do_quy',
  budget: { low: 4, mid: 10, high: 16 },

  create(ctx) {
    ensureShared();
    const { scene, palette, timing, kind, quality = 'mid' } = ctx;
    const isPrismatic =
      !!ctx.prismatic ||
      (ctx.giaiRank ?? 0) >= 4 ||
      kind === 'thien' ||
      (typeof kind === 'string' && kind.toLowerCase() === '#ffd95e');
    const beamColor =
      typeof kind === 'string' && kind.startsWith('#')
        ? new THREE.Color(kind)
        : isPrismatic
          ? new THREE.Color('#ffd95e')
          : palette.primary;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    const beamMat = _baseBeamMat.clone();
    beamMat.uniforms.uColor.value.copy(beamColor);
    beamMat.uniforms.uPrismatic.value = isPrismatic ? 1.0 : 0.0;
    const beamMesh = new THREE.Mesh(_beamGeo, beamMat);
    beamMesh.rotation.y = Math.PI * 0.25;
    beamMesh.renderOrder = 18;
    if (isPrismatic) beamMesh.scale.set(1.25, 1.18, 1.25);
    root.add(beamMesh);

    const groundMat = _baseGroundMat.clone();
    groundMat.uniforms.uColor.value.copy(beamColor);
    groundMat.uniforms.uPrismatic.value = isPrismatic ? 1.0 : 0.0;
    const groundMesh = new THREE.Mesh(_groundGeo, groundMat);
    groundMesh.position.y = 0.04;
    if (isPrismatic) groundMesh.scale.setScalar(1.48);
    groundMesh.renderOrder = 17;
    root.add(groundMesh);

    const moteCount = quality === 'low' ? 6 : quality === 'mid' ? 10 : 16;
    const moteGeo = _moteQuad.clone();
    const moteAlphas = new Float32Array(moteCount);
    const moteHues = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) moteHues[i] = i / moteCount;
    moteGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(moteAlphas, 1));
    moteGeo.setAttribute('aHue', new THREE.InstancedBufferAttribute(moteHues, 1));

    const moteMat = _baseMoteMat.clone();
    moteMat.uniforms.uColor.value.copy(beamColor);
    moteMat.uniforms.uPrismatic.value = isPrismatic ? 1.0 : 0.0;
    const moteMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    moteMesh.frustumCulled = false;
    moteMesh.renderOrder = 19;
    root.add(moteMesh);

    const chargeMs = Math.max(20, timing?.charge ?? 220);
    const fadeMs = Math.max(60, timing?.fade ?? 220);

    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    return {
      onPhase() {
        phaseElapsed = 0;
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;
        beamMat.uniforms.uTime.value = totalTime;
        groundMat.uniforms.uTime.value = totalTime;
        moteMat.uniforms.uTime.value = totalTime;

        const wScale = isPrismatic ? 1.42 : 1.0;
        let masterOp = 1.0;
        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          beamMesh.scale.set(wScale * (0.5 + 0.5 * p), p * (isPrismatic ? 1.18 : 1.0), wScale * (0.5 + 0.5 * p));
          beamMat.uniforms.uOpacity.value = p * 0.92;
          groundMat.uniforms.uOpacity.value = p * 0.88;
          masterOp = p;
        } else if (phase === 'burst') {
          beamMesh.scale.set(wScale, isPrismatic ? 1.18 : 1.0, wScale);
          beamMat.uniforms.uOpacity.value = 0.9;
          groundMat.uniforms.uOpacity.value = 0.85;
          masterOp = 1.0;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          beamMesh.scale.set(inv * 0.6 * wScale, 1 + p * 0.35, inv * 0.6 * wScale);
          beamMat.uniforms.uOpacity.value = inv * inv * 0.95;
          groundMat.uniforms.uOpacity.value = inv * inv * 0.85;
          masterOp = inv;
          if (p >= 1) done = true;
        }

        for (let i = 0; i < moteCount; i++) {
          const cycle = (totalTime * (0.45 + (i % 3) * 0.14) + i / moteCount) % 1.0;
          const ang = totalTime * 2.1 + i * 2.3;
          const rad = (0.14 + 0.24 * (1.0 - cycle * 0.5)) * wScale;
          const y = 0.1 + cycle * (isPrismatic ? 3.1 : 2.4);
          _dummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
          faceFixedCamera(_dummy, 0);
          const sc = (isPrismatic ? 1.25 : 0.9) * Math.sin(cycle * Math.PI);
          _dummy.scale.setScalar(Math.max(0.001, sc));
          _dummy.updateMatrix();
          moteMesh.setMatrixAt(i, _dummy.matrix);
          moteAlphas[i] = Math.sin(cycle * Math.PI) * 0.9 * masterOp;
        }
        moteGeo.getAttribute('aAlpha').needsUpdate = true;
        moteMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        moteMesh.dispose();
        moteGeo.dispose();
        beamMat.dispose();
        groundMat.dispose();
        moteMat.dispose();
      },
    };
  },
};

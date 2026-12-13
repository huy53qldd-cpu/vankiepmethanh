// src/vfx/effects/cot_sang_do_quy.js
// Cột sáng trang bị phẩm cao (Huyền / Địa / Thiên / Tiên) rơi dưới đất kiểu Diablo ARPG:
// tia sáng thẳng đứng thanh mảnh đúng màu phẩm cấp + vòng sao nhỏ xoay dưới đất, tự tắt khi ở xa qua NearVfx.

import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const BEAM_FRAG = [
  'uniform vec3 uColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float x = abs(vUv.x - 0.5) * 2.0;',
  '  float y = vUv.y;',
  '  float core = exp(-x * x * 28.0);',
  '  float sheen = exp(-x * x * 4.5) * 0.45;',
  '  float shimmer = 0.85 + 0.15 * sin(y * 14.0 - uTime * 5.0);',
  '  float vFade = smoothstep(0.0, 0.08, y) * Math.pow_approx;',
  '  float topFade = (1.0 - smoothstep(0.18, 1.0, y));',
  '  float mask = (core + sheen) * smoothstep(0.0, 0.06, y) * topFade * topFade * shimmer;',
  '  float alpha = clamp(mask, 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.006) discard;',
  '  vec3 col = mix(uColor, vec3(1.0), core * (1.0 - y * 0.65) * 0.72);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n').replace('  float vFade = smoothstep(0.0, 0.08, y) * Math.pow_approx;\n', '');

const BASE_FRAG = [
  'uniform vec3 uColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uTime * 1.5;',
  '  float ring = smoothstep(0.74, 0.82, r) * (1.0 - smoothstep(0.86, 0.95, r));',
  '  float star = pow(abs(cos(a * 2.0)), 8.0) * (1.0 - smoothstep(0.05, 0.88, r));',
  '  float core = 1.0 - smoothstep(0.0, 0.35, r);',
  '  float mask = clamp(ring * 0.85 + star * 0.65 + core * 0.6, 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 col = mix(uColor, vec3(1.0), core * 0.65);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _beamGeo = null;
let _groundGeo = null;
let _baseBeamMat = null;
let _baseGroundMat = null;

function ensureShared() {
  if (_beamGeo) return;
  _beamGeo = new THREE.PlaneGeometry(0.62, 3.4);
  _beamGeo.translate(0, 1.7, 0);

  _groundGeo = new THREE.PlaneGeometry(1.15, 1.15);
  _groundGeo.rotateX(-Math.PI / 2);

  _baseBeamMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BEAM_FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(0xa864ff) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  _baseGroundMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: BASE_FRAG,
    uniforms: {
      uColor: { value: new THREE.Color(0xa864ff) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'cot_sang_do_quy',
  budget: { low: 2, mid: 4, high: 6 },

  create(ctx) {
    ensureShared();
    const { scene, palette, timing, kind } = ctx;
    // kind có thể truyền mã màu hex của phẩm cấp (ví dụ '#b56bff', '#ff9a2e', '#ff4444')
    const beamColor = kind && kind.startsWith('#') ? new THREE.Color(kind) : palette.primary;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    const beamMat = _baseBeamMat.clone();
    beamMat.uniforms.uColor.value.copy(beamColor);
    const beamMesh = new THREE.Mesh(_beamGeo, beamMat);
    faceFixedCamera(beamMesh, 0);
    // Chỉ xoay quanh trục Y về camera để cột sáng luôn dựng thẳng đứng vuông góc mặt đất
    beamMesh.rotation.set(0, Math.atan2(0.5736, 0.5736), 0);
    beamMesh.renderOrder = 18;
    root.add(beamMesh);

    const groundMat = _baseGroundMat.clone();
    groundMat.uniforms.uColor.value.copy(beamColor);
    const groundMesh = new THREE.Mesh(_groundGeo, groundMat);
    groundMesh.position.y = 0.04;
    groundMesh.renderOrder = 17;
    root.add(groundMesh);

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

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          beamMesh.scale.set(0.5 + 0.5 * p, p, 1);
          beamMat.uniforms.uOpacity.value = p * 0.92;
          groundMat.uniforms.uOpacity.value = p * 0.85;
        } else if (phase === 'burst') {
          beamMesh.scale.set(1, 1, 1);
          beamMat.uniforms.uOpacity.value = 0.9;
          groundMat.uniforms.uOpacity.value = 0.82;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          beamMesh.scale.set(inv * 0.6, 1 + p * 0.35, 1);
          beamMat.uniforms.uOpacity.value = inv * inv * 0.95;
          groundMat.uniforms.uOpacity.value = inv * inv * 0.85;
          if (p >= 1) done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        beamMat.dispose();
        groundMat.dispose();
      },
    };
  },
};

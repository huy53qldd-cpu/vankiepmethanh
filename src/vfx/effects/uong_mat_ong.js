// src/vfx/effects/uong_mat_ong.js
// Đan dược Mật ong rừng (+20% tốc đánh trong 15s): hào quang hổ phách mật ong bung nhẹ khi uống,
// duy trì 2 dải gió xoắn tốc chiến mảnh quanh eo/tay nhân vật suốt thời gian còn hiệu lực.

import * as THREE from 'three';

const VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const RIBBON_FRAG = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float ang = vUv.x * 6.2831853;',
  '  float y = vUv.y;',
  '  // 2 dải lụa gió màu mật ong vàng hổ phách chạy nhanh quanh người',
  '  float band1 = exp(-abs(y - (0.32 + 0.18 * sin(ang * 2.0 - uTime * 11.0))) * 14.0);',
  '  float band2 = exp(-abs(y - (0.68 + 0.16 * cos(ang * 2.0 - uTime * 13.0))) * 16.0);',
  '  float headMask = smoothstep(-0.2, 0.65, sin(ang * 2.0 - uTime * 11.0));',
  '  float mask = clamp((band1 * headMask + band2 * 0.75), 0.0, 1.0);',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.008) discard;',
  '  vec3 honey = vec3(0.92, 0.58, 0.10);',
  '  vec3 hot = vec3(1.0, 0.92, 0.55);',
  '  vec3 col = mix(honey, hot, clamp(band1 * 0.65, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _cylGeo = null;
let _baseMat = null;

function ensureShared() {
  if (_cylGeo) return;
  _cylGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.15, 22, 1, true);
  _cylGeo.translate(0, 0.75, 0);

  _baseMat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: RIBBON_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export default {
  id: 'uong_mat_ong',
  budget: { low: 2, mid: 4, high: 8 },

  create(ctx) {
    ensureShared();
    const { scene, timing } = ctx;
    const mat = _baseMat.clone();
    const mesh = new THREE.Mesh(_cylGeo, mat);
    mesh.position.copy(ctx.origin);
    mesh.renderOrder = 14;
    scene.add(mesh);

    const chargeMs = Math.max(20, timing?.charge ?? 120);
    const fadeMs = Math.max(80, timing?.fade ?? 260);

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
        mesh.position.copy(ctx.origin);
        phaseElapsed += dt * 1000;
        totalTime += dt;
        mat.uniforms.uTime.value = totalTime;

        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          mesh.scale.setScalar(1.3 - 0.3 * p);
          mat.uniforms.uOpacity.value = p * 0.85;
        } else if (phase === 'burst') {
          mesh.scale.setScalar(1.0);
          mat.uniforms.uOpacity.value = 0.56;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          mat.uniforms.uOpacity.value = (1 - p) * 0.56;
          mesh.scale.setScalar(1.0 + p * 0.25);
          if (p >= 1) done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(mesh);
        mat.dispose();
      },
    };
  },
};

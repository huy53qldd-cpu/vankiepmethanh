// src/vfx/effects/xt_at_skill.js
// Áo tơi lá Xạ tiễn (tàng hình 3s): lốc lá cọ/lá rừng xào xạc cuốn quanh người,
// thân phủ màn sương ngọc ẩn thân bám theo bước chạy, khi lộ diện/ra đòn đầu lá bay tán loạn.

import * as THREE from 'three';
import { getXaTienGeos } from '../shaders/xa_tien_shaders.js';

const CLOAK_VERT = [
  'varying vec2 vUv;',
  'varying vec3 vNormalView;',
  'void main() {',
  '  vUv = uv;',
  '  float taper = mix(1.15, 0.42, uv.y);',
  '  vec3 pos = vec3(position.x * taper, position.y, position.z * taper);',
  '  vNormalView = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);',
  '}'
].join('\n');

const CLOAK_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying vec3 vNormalView;',
  'void main() {',
  '  float rim = 1.0 - abs(normalize(vNormalView).z);',
  '  float edge = smoothstep(0.15, 0.88, rim);',
  '  float ang = vUv.x * 6.2831853;',
  '  // Sợi lá cọ áo tơi đan dọc rủ xuống',
  '  float strands = 0.55 + 0.45 * sin(ang * 22.0 + sin(vUv.y * 12.0 + uTime * 4.0) * 1.2);',
  '  float mist = 0.5 + 0.5 * sin(ang * 4.0 - vUv.y * 7.0 + uTime * 3.2);',
  '  float vMask = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));',
  '  float alpha = edge * vMask * (0.35 + 0.65 * strands * mist) * uOpacity;',
  '  if (alpha < 0.006) discard;',
  '  vec3 forest = mix(vec3(0.05, 0.24, 0.14), uSecondary, 0.35);',
  '  vec3 col = mix(forest, mix(vec3(0.26, 0.78, 0.52), uPrimary, 0.4), mist * 0.75);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const LEAF_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const LEAF_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float vein = 1.0 - smoothstep(0.0, 0.08, abs(vUv.x - 0.5));',
  '  vec3 leafBase = mix(vec3(0.11, 0.38, 0.18), vec3(0.32, 0.75, 0.38), vUv.y);',
  '  vec3 col = mix(leafBase, mix(vec3(0.65, 0.95, 0.62), uPrimary, 0.45), vein * 0.65);',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _sharedCloakGeo = null;
let _baseCloakMat = null;
let _baseLeafMat = null;

function ensureShared() {
  if (_sharedCloakGeo) return;
  _sharedCloakGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.55, 22, 1, true);
  _sharedCloakGeo.translate(0, 0.78, 0);

  _baseCloakMat = new THREE.ShaderMaterial({
    vertexShader: CLOAK_VERT,
    fragmentShader: CLOAK_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  _baseLeafMat = new THREE.ShaderMaterial({
    vertexShader: LEAF_VERT,
    fragmentShader: LEAF_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uOpacity: { value: 0.9 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export default {
  id: 'xt_at_skill',
  budget: { low: 10, mid: 22, high: 40 },

  create(ctx) {
    ensureShared();
    const geos = getXaTienGeos();
    const { scene, palette, quality = 'mid', timing } = ctx;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    const cloakMat = _baseCloakMat.clone();
    cloakMat.uniforms.uPrimary.value.copy(palette.primary);
    cloakMat.uniforms.uSecondary.value.copy(palette.secondary);
    const cloakMesh = new THREE.Mesh(_sharedCloakGeo, cloakMat);
    cloakMesh.renderOrder = 10;
    root.add(cloakMesh);

    const leafCount = quality === 'low' ? 10 : quality === 'mid' ? 20 : 34;
    const leafMat = _baseLeafMat.clone();
    leafMat.uniforms.uPrimary.value.copy(palette.primary);
    const leafMesh = new THREE.InstancedMesh(geos.leaf, leafMat, leafCount);
    leafMesh.frustumCulled = false;
    leafMesh.renderOrder = 11;
    root.add(leafMesh);

    const dummy = new THREE.Object3D();
    const leaves = [];
    for (let i = 0; i < leafCount; i++) {
      leaves.push({
        ang: (i / leafCount) * Math.PI * 2,
        r: 0.55 + (i % 3) * 0.18,
        y: 0.2 + Math.random() * 1.25,
        spd: 2.2 + Math.random() * 1.8,
        tumble: Math.random() * Math.PI * 2,
        scale: 0.65 + Math.random() * 0.45,
      });
    }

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
        root.position.copy(ctx.origin);
        phaseElapsed += dt * 1000;
        totalTime += dt;
        cloakMat.uniforms.uTime.value = totalTime;

        let spread = 1.0;
        let dropY = 0.0;
        if (phase === 'charge') {
          const p = Math.min(1, phaseElapsed / chargeMs);
          cloakMat.uniforms.uOpacity.value = p * 0.62;
          leafMat.uniforms.uOpacity.value = p * 0.92;
          spread = 1.65 - p * 0.65;
        } else if (phase === 'burst') {
          cloakMat.uniforms.uOpacity.value = 0.55;
          leafMat.uniforms.uOpacity.value = 0.78;
          spread = 1.0;
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          cloakMat.uniforms.uOpacity.value = inv * inv * 0.55;
          leafMat.uniforms.uOpacity.value = inv * 0.85;
          spread = 1.0 + p * 1.45;
          dropY = p * 0.55;
          if (p >= 1) done = true;
        }

        for (let i = 0; i < leafCount; i++) {
          const lf = leaves[i];
          const a = lf.ang + totalTime * lf.spd;
          const r = lf.r * spread;
          const y = Math.max(0.05, ((lf.y + totalTime * 0.45) % 1.45) + 0.12 - dropY);
          dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
          dummy.rotation.set(
            Math.sin(totalTime * 4.0 + lf.tumble) * 0.7,
            -a + Math.PI / 2,
            Math.cos(totalTime * 3.2 + lf.tumble) * 0.6,
          );
          dummy.scale.setScalar(lf.scale);
          dummy.updateMatrix();
          leafMesh.setMatrixAt(i, dummy.matrix);
        }
        leafMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(root);
        leafMesh.dispose();
        cloakMat.dispose();
        leafMat.dispose();
      },
    };
  },
};

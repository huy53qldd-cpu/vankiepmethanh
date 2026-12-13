// src/vfx/effects/tia_trung_don.js
// Hiệu ứng trúng đòn phân hóa theo chất liệu vũ khí (slash: vết rạch chéo sắc; pierce: tia xuyên nhọn;
// blunt: vòng nén xung chấn nặng; magic: sao linh quang 4 cánh), kèm Pool Mesh/Material giảm GC trên điện thoại.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';

const HIT_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// uMode: 0 = slash (vết chém sắc), 1 = pierce (mũi đâm xuyên), 2 = blunt (vòng nén đập nặng), 3 = magic (sao linh lực)
const HIT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'uniform float uMode;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  float core = exp(-r * r * 14.0);',
  '  float mask = 0.0;',
  '  if (uMode < 0.5) {',
  '    float slashMain = exp(-abs(p.y) * 18.0) * (1.0 - smoothstep(0.08, 0.98, abs(p.x)));',
  '    float slashCross = exp(-abs(p.x * 0.82 + p.y * 0.57) * 24.0) * (1.0 - smoothstep(0.05, 0.58, r)) * 0.65;',
  '    float ring = smoothstep(0.45, 0.56, r / max(0.25, uProgress)) * (1.0 - smoothstep(0.56, 0.66, r / max(0.25, uProgress))) * 0.35;',
  '    mask = clamp(core * 0.85 + slashMain * 1.15 + slashCross + ring, 0.0, 1.0);',
  '  } else if (uMode < 1.5) {',
  '    float spear = exp(-abs(p.y) * 24.0) * smoothstep(-0.35, 0.15, p.x) * (1.0 - smoothstep(0.2, 1.0, p.x));',
  '    float backJet = exp(-abs(p.y) * 14.0) * smoothstep(-0.85, -0.05, p.x) * (1.0 - smoothstep(-0.05, 0.25, p.x)) * 0.55;',
  '    float shock = exp(-abs(length(vec2(p.x * 1.7 + 0.18, p.y)) - 0.36 * (0.4 + 0.7 * uProgress)) * 22.0) * 0.65;',
  '    mask = clamp(core * 0.75 + spear * 1.2 + backJet + shock, 0.0, 1.0);',
  '  } else if (uMode < 2.5) {',
  '    float rad1 = mix(0.22, 0.82, uProgress);',
  '    float rad2 = mix(0.10, 0.54, uProgress);',
  '    float ring1 = exp(-abs(r - rad1) * 18.0) * (1.0 - smoothstep(0.85, 1.0, r));',
  '    float ring2 = exp(-abs(r - rad2) * 22.0) * 0.65;',
  '    float rays = pow(abs(cos(atan(p.y, p.x) * 4.0)), 6.0) * (1.0 - smoothstep(0.15, 0.9, r)) * 0.45;',
  '    mask = clamp(core * 0.9 + ring1 * 1.05 + ring2 + rays, 0.0, 1.0);',
  '  } else {',
  '    float ang = atan(p.y, p.x) + uProgress * 0.8;',
  '    float star4 = pow(abs(cos(ang * 2.0)), 9.0) * (1.0 - smoothstep(0.05, 0.94, r));',
  '    float starDiag = pow(abs(sin(ang * 2.0)), 14.0) * (1.0 - smoothstep(0.05, 0.62, r)) * 0.55;',
  '    float halo = exp(-abs(r - mix(0.18, 0.68, uProgress)) * 20.0) * 0.6;',
  '    mask = clamp(core * 0.9 + star4 + starDiag + halo, 0.0, 1.0);',
  '  }',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uPrimary, uGlow, clamp(core * 0.85 + mask * 0.35, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);
const baseHitMat = new THREE.ShaderMaterial({
  vertexShader: HIT_VERT,
  fragmentShader: HIT_FRAG,
  uniforms: {
    uPrimary: { value: new THREE.Color(1, 1, 1) },
    uGlow: { value: new THREE.Color(1, 1, 1) },
    uOpacity: { value: 0 },
    uProgress: { value: 0 },
    uMode: { value: 0 }
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending
});

const _camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ'));
const _camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(_camQuat);
const _camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(_camQuat);

const _meshPool = [];
const MAX_MESH_POOL = 16;

function acquireHitMesh() {
  if (_meshPool.length > 0) return _meshPool.pop();
  const mat = baseHitMat.clone();
  const mesh = new THREE.Mesh(sharedPlaneGeo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 25;
  return mesh;
}

function releaseHitMesh(mesh) {
  mesh.removeFromParent();
  if (_meshPool.length < MAX_MESH_POOL) _meshPool.push(mesh);
  else mesh.material.dispose();
}

function modeOf(kind) {
  if (kind === 'pierce') return 1.0;
  if (kind === 'blunt') return 2.0;
  if (kind === 'magic') return 3.0;
  return 0.0;
}

const SPARK_COUNT = { low: 8, mid: 18, high: 40 };

export default {
  id: 'tia_trung_don',
  budget: { low: 10, mid: 25, high: 60 },

  create(ctx) {
    const {
      scene,
      quality = 'mid',
      palette,
      origin,
      direction,
      timing,
      kind,
    } = ctx;

    // Nếu nơi gọi đã đặt độ cao va chạm thực tế (origin.y > 0.15) thì dùng ngay; mặc định 0.78 m
    const hitY = origin.y > 0.15 ? origin.y : origin.y + 0.78;
    const hitPos = new THREE.Vector3(origin.x, hitY, origin.z);
    const mode = modeOf(kind);

    const flashMesh = acquireHitMesh();
    const u = flashMesh.material.uniforms;
    u.uPrimary.value.copy(palette.primary);
    u.uGlow.value.copy(palette.glow);
    u.uMode.value = mode;
    u.uOpacity.value = 0;
    u.uProgress.value = 0;
    flashMesh.position.copy(hitPos);

    // Xoay vết chém / vết đâm khớp hướng văng trên mặt phẳng màn hình
    const sx = direction.dot(_camRight);
    const sy = direction.dot(_camUp);
    const baseRoll = Math.atan2(sy, sx);
    const jitter = mode < 0.5 ? (Math.random() - 0.5) * 0.75 : 0;
    faceFixedCamera(flashMesh, baseRoll + jitter);

    const baseSize = mode === 1.0 ? 1.25 : mode === 2.0 ? 1.35 : 1.15;
    flashMesh.scale.setScalar(baseSize * 0.35);
    scene.add(flashMesh);

    let sparks = null;
    let currentPhase = 'charge';
    let elapsedMs = 0;
    let disposed = false;

    return {
      update(dt, phase, tMs) {
        if (disposed) return;
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 20);
        const burstMs = Math.max(1, timing.burst || 80);
        const fadeMs = Math.max(1, timing.fade || 150);

        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const k = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          u.uOpacity.value = 0.65 + k * 0.35;
          u.uProgress.value = k * 0.18;
          flashMesh.scale.setScalar(baseSize * (0.42 + k * 0.45));
        } else if (p === 'burst') {
          const k = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const ease = 1 - Math.pow(1 - k, 3);
          u.uOpacity.value = 1.0 - k * 0.22;
          u.uProgress.value = 0.18 + ease * 0.62;
          flashMesh.scale.setScalar(baseSize * (0.88 + ease * 0.46));
        } else {
          const k = THREE.MathUtils.clamp((elapsedMs - chargeMs - burstMs) / fadeMs, 0, 1);
          const inv = 1 - k;
          u.uOpacity.value = 0.78 * inv * inv;
          u.uProgress.value = 0.8 + k * 0.2;
          flashMesh.scale.setScalar(baseSize * (1.34 + k * 0.18));
        }
      },

      onPhase(phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          const count = SPARK_COUNT[quality] ?? SPARK_COUNT.mid;
          const totalSec = ((timing.burst || 80) + (timing.fade || 150)) / 1000;
          const isPierce = mode === 1.0;
          const isBlunt = mode === 2.0;
          const isMagic = mode === 3.0;

          sparks = createToeHat(scene, {
            origin: hitPos,
            direction,
            count,
            spreadAngle: isPierce ? 36 : isBlunt ? 130 : isMagic ? 110 : 64,
            verticalSpread: isBlunt ? 55 : 42,
            speedMin: isPierce ? 4.8 : 3.2,
            speedMax: isPierce ? 9.5 : isBlunt ? 6.8 : 7.8,
            gravity: isMagic ? 1.8 : 11.5,
            drag: isMagic ? 3.4 : 2.6,
            sizeMin: 0.065,
            sizeMax: isBlunt ? 0.16 : 0.14,
            stretch: isPierce ? 3.8 : isMagic ? 1.5 : 2.8,
            lifeMin: totalSec * 0.52,
            lifeMax: totalSec * 0.96,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.06,
          });
        }
        return null;
      },

      isDone() {
        return false;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        releaseHitMesh(flashMesh);
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      },
    };
  },
};

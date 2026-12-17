// src/vfx/effects/tia_trung_don.js
// Hieu ung trung don The He Moi (1A): ket hop Chat Lieu Sat Thuong (slash / pierce / blunt / magic)
// voi Vat Chat 5 Hanh (Kim / Moc / Thuy / Hoa / Tho) + Pool Mesh giam GC tuyet doi tren dien thoai.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera, CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';
import { resolveElementIndex } from './_khoi/chem_rong.js';

const HIT_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// uMode: 0 = slash, 1 = pierce, 2 = blunt, 3 = magic
// uElement: 0 = kim, 1 = moc, 2 = thuy, 3 = hoa, 4 = tho
const HIT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'uniform float uProgress;',
  'uniform float uMode;',
  'uniform float uElement;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.23);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float ang = atan(p.y, p.x);',
  '  float core = exp(-r * r * 18.0);',
  '',
  '  // 1. Hinh thai vet sat thuong theo vu khi',
  '  float wMask = 0.0;',
  '  if (uMode < 0.5) {',
  '    // SLASH: Vet rach sac ben vuot nhon 2 dau + tia cat phu lech goc',
  '    float taperX = 1.0 - smoothstep(0.05, 0.98, abs(p.x));',
  '    float mainCut = exp(-abs(p.y) * (22.0 + 10.0 * uProgress)) * pow(max(0.0, taperX), 0.65);',
  '    float crossCut = exp(-abs(p.x * 0.78 + p.y * 0.62) * 28.0) * (1.0 - smoothstep(0.04, 0.64, r)) * 0.72;',
  '    wMask = mainCut * 1.25 + crossCut;',
  '  } else if (uMode < 1.5) {',
  '    // PIERCE: Mui xuyen tao sieu thanh + phan luc non khi phia sau',
  '    float needle = exp(-abs(p.y) * 28.0) * smoothstep(-0.45, 0.12, p.x) * (1.0 - smoothstep(0.18, 1.0, p.x));',
  '    float coneA = exp(-abs(p.y - (p.x + 0.15) * 0.48) * 20.0) * smoothstep(-0.1, 0.72, p.x) * (1.0 - smoothstep(0.45, 0.92, r));',
  '    float coneB = exp(-abs(p.y + (p.x + 0.15) * 0.48) * 20.0) * smoothstep(-0.1, 0.72, p.x) * (1.0 - smoothstep(0.45, 0.92, r));',
  '    wMask = needle * 1.3 + (coneA + coneB) * 0.62;',
  '  } else if (uMode < 2.5) {',
  '    // BLUNT: Vong nen xung chan nang + tia ran nut',
  '    float rad1 = mix(0.20, 0.86, uProgress);',
  '    float ring1 = exp(-abs(r - rad1) * 20.0) * (1.0 - smoothstep(0.84, 1.0, r));',
  '    float rays = pow(abs(cos(ang * 5.0 + 0.4)), 8.0) * (1.0 - smoothstep(0.12, 0.92, r));',
  '    wMask = ring1 * 1.15 + rays * 0.65;',
  '  } else {',
  '    // MAGIC: Sao linh quang 6 canh xoan',
  '    float rotA = ang + uProgress * 0.9;',
  '    float star = pow(abs(cos(rotA * 3.0)), 10.0) * (1.0 - smoothstep(0.05, 0.94, r));',
  '    wMask = star * 1.15;',
  '  }',
  '',
  '  // 2. Dau an vat chat 5 Hanh bung ra quanh tam va cham',
  '  float elRingR = mix(0.18, 0.76, uProgress);',
  '  float elMask = 0.0;',
  '  float shadowBack = exp(-r * r * 5.2) * (1.0 - uProgress * 0.5);',
  '  if (uElement < 0.5) {',
  '    // KIM: Vong song kim khi sac manh + 4 tia kim loai',
  '    float sonic = exp(-abs(r - elRingR) * 28.0);',
  '    float cross4 = pow(abs(cos(ang * 2.0 + 0.785)), 18.0) * (1.0 - smoothstep(0.1, 0.88, r));',
  '    elMask = sonic * 0.85 + cross4 * 0.75;',
  '  } else if (uElement < 1.5) {',
  '    // MOC: Loc gio xoan 3 canh sac',
  '    float spiral = sin(ang * 3.0 - r * 9.0 + uProgress * 7.0);',
  '    float windArc = smoothstep(0.45, 0.96, spiral) * exp(-abs(r - elRingR * 0.88) * 9.5);',
  '    elMask = windArc * 0.95;',
  '  } else if (uElement < 2.5) {',
  '    // THUY: Gai bang tinh the 8 dinh + vong song nuoc',
  '    float crystal = pow(abs(cos(ang * 4.0)), 6.0) * (1.0 - smoothstep(0.1, 0.78 * (0.4 + 0.6 * uProgress), r));',
  '    float ripple = exp(-abs(r - elRingR) * 22.0);',
  '    elMask = crystal * 0.78 + ripple * 0.72;',
  '  } else if (uElement < 3.5) {',
  '    // HOA: Quang lua bung no răng cua + khoi xem den lam nen',
  '    float fireJag = 0.5 + 0.5 * sin(ang * 9.0 - uProgress * 12.0) * cos(ang * 5.0 + uProgress * 8.0);',
  '    float fireLim = mix(0.24, 0.62, uProgress) + fireJag * 0.24;',
  '    elMask = (1.0 - smoothstep(fireLim * 0.45, fireLim, r)) * 0.92;',
  '    shadowBack *= 1.35;',
  '  } else {',
  '    // THO: Vet ran dia chan goc canh + nen da toi',
  '    float frac = pow(abs(cos(ang * 3.5 + sin(r * 12.0) * 0.8)), 10.0) * (1.0 - smoothstep(0.08, 0.86, r));',
  '    float quake = exp(-abs(r - elRingR * 0.9) * 16.0) * 0.65;',
  '    elMask = frac * 0.95 + quake;',
  '    shadowBack *= 1.4;',
  '  }',
  '',
  '  float hotTotal = clamp(core * 1.1 + wMask + elMask * 0.82, 0.0, 1.5);',
  '  float darkAlpha = clamp(shadowBack * 0.62 * uOpacity, 0.0, 0.75);',
  '  float hotAlpha = clamp(hotTotal * uOpacity, 0.0, 1.35);',
  '  if (darkAlpha < 0.01 && hotAlpha < 0.01) discard;',
  '',
  '  vec3 baseDark = uDark * 0.35;',
  '  vec3 hotCol = mix(uSecondary, uPrimary * 1.32, clamp(hotTotal * 0.85, 0.0, 1.0));',
  '  hotCol = mix(hotCol, uGlow * 1.28, clamp(core * 0.85 + wMask * 0.42, 0.0, 1.0));',
  '',
  '  // Premultiplied Alpha: nen toi ton tia chop sang ruc, khong bi nhat nhoa tren nen sang',
  '  vec3 premul = baseDark * darkAlpha + hotCol * (hotAlpha * 0.78);',
  '  float outA = clamp(darkAlpha * 0.8 + hotAlpha * 0.22, 0.0, 0.88);',
  '  gl_FragColor = vec4(premul, outA);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);
const baseHitMat = new THREE.ShaderMaterial({
  vertexShader: HIT_VERT,
  fragmentShader: HIT_FRAG,
  uniforms: {
    uPrimary: { value: new THREE.Color(1, 1, 1) },
    uSecondary: { value: new THREE.Color(1, 0.5, 0.2) },
    uGlow: { value: new THREE.Color(1, 1, 1) },
    uDark: { value: new THREE.Color(0.1, 0.05, 0.02) },
    uOpacity: { value: 0 },
    uProgress: { value: 0 },
    uMode: { value: 0 },
    uElement: { value: 0 }
  },
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor
});

const _camQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ'));
const _camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(_camQuat);
const _camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(_camQuat);

const _meshPool = [];
const MAX_MESH_POOL = 18;

function acquireHitMesh() {
  if (_meshPool.length > 0) return _meshPool.pop();
  const mat = baseHitMat.clone();
  const mesh = new THREE.Mesh(sharedPlaneGeo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 26;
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

const SPARK_COUNT = { low: 10, mid: 22, high: 46 };

export default {
  id: 'tia_trung_don',
  budget: { low: 10, mid: 25, high: 60 },

  create: function (ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const palette = ctx.palette;
    const origin = ctx.origin;
    const direction = ctx.direction;
    const timing = ctx.timing;
    const kind = ctx.kind;
    const elIdx = resolveElementIndex(ctx);

    const hitY = origin.y > 0.15 ? origin.y : origin.y + 0.82;
    const hitPos = new THREE.Vector3(origin.x, hitY, origin.z);
    const mode = modeOf(kind);

    const flashMesh = acquireHitMesh();
    const u = flashMesh.material.uniforms;
    u.uPrimary.value.copy(palette.primary);
    u.uSecondary.value.copy(palette.secondary);
    u.uGlow.value.copy(palette.glow);
    u.uDark.value.copy(palette.dark);
    u.uMode.value = mode;
    u.uElement.value = elIdx;
    u.uOpacity.value = 0;
    u.uProgress.value = 0;
    flashMesh.position.copy(hitPos);

    const sx = direction.dot(_camRight);
    const sy = direction.dot(_camUp);
    const baseRoll = Math.atan2(sy, sx);
    const jitter = mode < 0.5 ? (Math.random() - 0.5) * 0.65 : 0;
    faceFixedCamera(flashMesh, baseRoll + jitter);

    const baseSize = mode === 1.0 ? 1.42 : mode === 2.0 ? 1.52 : 1.32;
    flashMesh.scale.setScalar(baseSize * 0.38);
    scene.add(flashMesh);

    let sparks = null;
    let currentPhase = 'charge';
    let elapsedMs = 0;
    let disposed = false;

    return {
      update: function (dt, phase, tMs) {
        if (disposed) return;
        elapsedMs = typeof tMs === 'number' ? tMs : elapsedMs + dt * 1000;
        const p = phase || currentPhase;
        const chargeMs = Math.max(1, timing.charge || 20);
        const burstMs = Math.max(1, timing.burst || 85);
        const fadeMs = Math.max(1, timing.fade || 165);

        if (sparks) sparks.update(dt);

        if (p === 'charge') {
          const k = THREE.MathUtils.clamp(elapsedMs / chargeMs, 0, 1);
          u.uOpacity.value = 0.72 + k * 0.28;
          u.uProgress.value = k * 0.16;
          flashMesh.scale.setScalar(baseSize * (0.45 + k * 0.45));
        } else if (p === 'burst') {
          const k = THREE.MathUtils.clamp((elapsedMs - chargeMs) / burstMs, 0, 1);
          const ease = 1.0 - Math.pow(1.0 - k, 3.0);
          u.uOpacity.value = 1.0 - k * 0.18;
          u.uProgress.value = 0.16 + ease * 0.64;
          flashMesh.scale.setScalar(baseSize * (0.90 + ease * 0.52));
        } else {
          const k = THREE.MathUtils.clamp((elapsedMs - chargeMs - burstMs) / fadeMs, 0, 1);
          const inv = 1.0 - k;
          u.uOpacity.value = 0.82 * inv * inv;
          u.uProgress.value = 0.80 + k * 0.20;
          flashMesh.scale.setScalar(baseSize * (1.42 + k * 0.20));
        }
      },

      onPhase: function (phase) {
        currentPhase = phase;
        if (phase === 'burst') {
          const count = SPARK_COUNT[quality] !== undefined ? SPARK_COUNT[quality] : SPARK_COUNT.mid;
          const totalSec = ((timing.burst || 85) + (timing.fade || 165)) / 1000;
          const isPierce = mode === 1.0;
          const isBlunt = mode === 2.0;

          // Vat ly hat trung don phan hoa ro theo 5 hanh
          const grav = elIdx === 3 ? -2.2 : (elIdx === 1 ? 1.5 : (elIdx === 4 ? 15.0 : (elIdx === 2 ? 7.5 : 10.5)));
          const drg = elIdx === 1 ? 3.6 : (elIdx === 3 ? 3.0 : (elIdx === 4 ? 1.9 : 2.5));
          const str = elIdx === 0 ? 4.2 : (isPierce ? 3.8 : (elIdx === 4 ? 1.7 : 2.8));

          sparks = createToeHat(scene, {
            origin: hitPos,
            direction: direction,
            count: count,
            spreadAngle: isPierce ? 38 : (isBlunt ? 135 : 72),
            verticalSpread: isBlunt ? 58 : 44,
            speedMin: elIdx === 0 ? 4.6 : 3.4,
            speedMax: elIdx === 0 ? 11.2 : (isPierce ? 9.8 : 8.2),
            gravity: grav,
            drag: drg,
            sizeMin: 0.055,
            sizeMax: elIdx === 4 ? 0.16 : 0.13,
            stretch: str,
            lifeMin: totalSec * 0.55,
            lifeMax: totalSec * 1.05,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.08
          });
        }
        return null;
      },

      isDone: function () {
        return false;
      },

      dispose: function () {
        if (disposed) return;
        disposed = true;
        releaseHitMesh(flashMesh);
        if (sparks) {
          sparks.dispose();
          sparks = null;
        }
      }
    };
  }
};

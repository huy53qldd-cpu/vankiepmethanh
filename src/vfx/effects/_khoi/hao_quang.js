// src/vfx/effects/_khoi/hao_quang.js
import * as THREE from 'three';
import { faceFixedCamera } from './camera_facing.js';
import {
  HAO_QUANG_SHELL_VERT,
  HAO_QUANG_SHELL_FRAG,
  HAO_QUANG_RING_VERT,
  HAO_QUANG_RING_FRAG,
  HAO_QUANG_PARTICLE_VERT,
  HAO_QUANG_PARTICLE_FRAG,
} from '../../shaders/hao_quang_shader.js';

const STYLE_MAP = {
  boc_len: 0.0,
  xoay: 1.0,
  chop: 2.0,
};

const DEFAULT_COUNTS = {
  low: 8,
  mid: 20,
  high: 40,
};

// Tai nguyen dung chung cap module (tao 1 lan, khong dispose trong instance)
let _sharedShellGeo = null;
let _sharedRingGeo = null;
let _sharedQuadGeo = null;
let _baseShellMat = null;
let _baseRingMat = null;
let _baseParticleMat = null;

function ensureSharedResources() {
  if (!_sharedShellGeo) {
    _sharedShellGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
  }
  if (!_sharedRingGeo) {
    _sharedRingGeo = new THREE.PlaneGeometry(2, 2);
    _sharedRingGeo.rotateX(-Math.PI / 2);
  }
  if (!_sharedQuadGeo) {
    _sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  if (!_baseShellMat) {
    _baseShellMat = new THREE.ShaderMaterial({
      vertexShader: HAO_QUANG_SHELL_VERT,
      fragmentShader: HAO_QUANG_SHELL_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1 },
        uPulse: { value: 0 },
        uStyle: { value: 0 },
        uColor: { value: new THREE.Color(0xffd266) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
  if (!_baseRingMat) {
    _baseRingMat = new THREE.ShaderMaterial({
      vertexShader: HAO_QUANG_RING_VERT,
      fragmentShader: HAO_QUANG_RING_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1 },
        uPulse: { value: 0 },
        uStyle: { value: 0 },
        uColor: { value: new THREE.Color(0xffd266) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      blending: THREE.AdditiveBlending,
    });
  }
  if (!_baseParticleMat) {
    _baseParticleMat = new THREE.ShaderMaterial({
      vertexShader: HAO_QUANG_PARTICLE_VERT,
      fragmentShader: HAO_QUANG_PARTICLE_FRAG,
      uniforms: {
        uOpacity: { value: 1.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
}

function resolveColor(input, fallbackHex) {
  if (!input) return new THREE.Color(fallbackHex);
  return input.isColor ? input.clone() : new THREE.Color(input);
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

// Khoi hao quang dung chung quanh than nhan vat / quai / boss.
// opts: {
//   origin (Vector3 song, doc lai moi khung hinh, khong clone),
//   radius (ban kinh than, mac dinh 0.55),
//   height (chieu cao than tinh tu chan, mac dinh 1.4),
//   color, coreColor, palette ({ primary, secondary, glow }),
//   style ('boc_len' | 'xoay' | 'chop', mac dinh 'boc_len'),
//   intensity (0..1, mac dinh 1),
//   quality ('low' | 'mid' | 'high', mac dinh 'mid'),
//   maxParticles (so hat toi da duoc phep dung)
// }
export function createHaoQuang(scene, opts = {}) {
  ensureSharedResources();

  const origin = opts.origin;
  const radius = Math.max(0.15, opts.radius ?? 0.55);
  const height = Math.max(0.3, opts.height ?? 1.4);
  const quality = opts.quality ?? 'mid';

  const palette = opts.palette ?? null;
  const mainColor = resolveColor(
    opts.color ?? palette?.primary ?? palette?.glow,
    0xffcf5c
  );
  const coreColor = resolveColor(
    opts.coreColor ?? palette?.secondary,
    0xfff8e6
  );

  let currentStyle = opts.style && opts.style in STYLE_MAP ? opts.style : 'boc_len';
  let intensity = THREE.MathUtils.clamp(opts.intensity ?? 1.0, 0, 1);
  let elapsed = 0;
  let pulseValue = 0;
  let disposed = false;

  const fallbackCount = DEFAULT_COUNTS[quality] ?? DEFAULT_COUNTS.mid;
  const particleCount = Math.max(
    0,
    Math.floor(opts.maxParticles !== undefined ? opts.maxParticles : fallbackCount)
  );

  // Clone material rieng de chinh uniform doc lap nhung dung chung chuong trinh shader & geometry
  const shellMat = _baseShellMat.clone();
  shellMat.uniforms.uColor.value.copy(mainColor);
  shellMat.uniforms.uCoreColor.value.copy(coreColor);
  shellMat.uniforms.uStyle.value = STYLE_MAP[currentStyle];
  shellMat.uniforms.uIntensity.value = intensity;

  const shellMesh = new THREE.Mesh(_sharedShellGeo, shellMat);
  shellMesh.scale.set(radius * 1.18, height * 0.9, radius * 1.18);
  shellMesh.renderOrder = 25;
  shellMesh.frustumCulled = false;

  const ringMat = _baseRingMat.clone();
  ringMat.uniforms.uColor.value.copy(mainColor);
  ringMat.uniforms.uCoreColor.value.copy(coreColor);
  ringMat.uniforms.uStyle.value = STYLE_MAP[currentStyle];
  ringMat.uniforms.uIntensity.value = intensity;

  const ringMesh = new THREE.Mesh(_sharedRingGeo, ringMat);
  ringMesh.scale.set(radius * 1.42, 1, radius * 1.42);
  ringMesh.renderOrder = 24;
  ringMesh.frustumCulled = false;

  if (origin) {
    shellMesh.position.set(origin.x, origin.y + height * 0.48, origin.z);
    ringMesh.position.set(origin.x, origin.y + 0.065, origin.z);
  }

  scene.add(shellMesh);
  scene.add(ringMesh);

  // Lop hat hao quang InstancedMesh (dung chung geometry & material, setColorAt truoc lan ve dau)
  let particleMesh = null;
  let particleSeeds = null;

  if (particleCount > 0) {
    particleMesh = new THREE.InstancedMesh(_sharedQuadGeo, _baseParticleMat, particleCount);
    particleMesh.renderOrder = 26;
    particleMesh.frustumCulled = false;

    particleSeeds = new Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      particleSeeds[i] = {
        phase: i / particleCount + Math.random() * 0.12,
        angle: (i / particleCount) * Math.PI * 2 + Math.random() * 0.6,
        radialFactor: 0.96 + Math.random() * 0.34,
        heightFactor: 0.12 + Math.random() * 0.78,
        speed: 0.55 + Math.random() * 0.55,
        size: (0.065 + Math.random() * 0.065) * Math.max(0.85, radius * 1.45),
        hotMix: 0.25 + Math.random() * 0.65,
      };
      particleMesh.setColorAt(i, mainColor);
    }
    if (particleMesh.instanceColor) {
      particleMesh.instanceColor.needsUpdate = true;
    }
    scene.add(particleMesh);
  }

  function updateParticles() {
    if (!particleMesh || !origin) return;

    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;
    const beatGlobal =
      currentStyle === 'chop' ? 0.55 + 0.45 * Math.sin(elapsed * 7.5) : 1.0;

    for (let i = 0; i < particleCount; i++) {
      const s = particleSeeds[i];
      const lifeT = (s.phase + elapsed * s.speed) % 1.0;
      const env = Math.sin(lifeT * Math.PI);

      let px = ox;
      let py = oy;
      let pz = oz;
      let sx = s.size;
      let sy = s.size;
      let roll = 0;

      if (currentStyle === 'boc_len') {
        const theta = s.angle + elapsed * 1.1 + Math.sin(lifeT * 4.0) * 0.25;
        const r = radius * (s.radialFactor + lifeT * 0.14);
        px = ox + Math.cos(theta) * r;
        py = oy + height * (0.06 + lifeT * 1.04);
        pz = oz + Math.sin(theta) * r;
        sx = s.size * (0.75 + 0.35 * env);
        sy = s.size * (1.55 + 0.7 * env);
      } else if (currentStyle === 'xoay') {
        const theta = s.angle + elapsed * (3.2 + s.speed * 1.4);
        const r = radius * (s.radialFactor + 0.12 + 0.08 * Math.sin(lifeT * Math.PI * 2));
        px = ox + Math.cos(theta) * r;
        py = oy + height * s.heightFactor + Math.sin(elapsed * 2.5 + s.angle) * 0.08;
        pz = oz + Math.sin(theta) * r;
        sx = s.size * (1.25 + 0.35 * env);
        sy = s.size * (0.7 + 0.25 * env);
        roll = theta;
      } else {
        // chop: hat toa nhip quanh vien than
        const expand = 1.0 + 0.22 * beatGlobal + pulseValue * 0.28;
        const theta = s.angle + elapsed * 0.9;
        const r = radius * s.radialFactor * expand;
        px = ox + Math.cos(theta) * r;
        py = oy + height * s.heightFactor;
        pz = oz + Math.sin(theta) * r;
        const popScale = (0.65 + 0.65 * beatGlobal + pulseValue * 0.5) * env;
        sx = s.size * popScale;
        sy = s.size * popScale;
        roll = s.angle;
      }

      _dummy.position.set(px, py, pz);
      faceFixedCamera(_dummy, roll);
      _dummy.scale.set(sx, sy, 1);
      _dummy.updateMatrix();
      particleMesh.setMatrixAt(i, _dummy.matrix);

      const bright = Math.min(1.35, env * intensity * (0.85 + pulseValue * 0.75) * beatGlobal);
      _tmpColor.copy(mainColor).lerp(coreColor, Math.min(1, s.hotMix + pulseValue * 0.4));
      _tmpColor.multiplyScalar(bright);
      particleMesh.setColorAt(i, _tmpColor);
    }

    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) {
      particleMesh.instanceColor.needsUpdate = true;
    }
  }

  function update(dt) {
    if (disposed) return;

    const safeDt = Math.min(0.1, Math.max(0, dt));
    elapsed += safeDt;

    if (pulseValue > 0) {
      pulseValue = Math.max(0, pulseValue - safeDt * 3.2);
    }

    if (origin) {
      shellMesh.position.set(origin.x, origin.y + height * 0.48, origin.z);
      ringMesh.position.set(origin.x, origin.y + 0.065, origin.z);
    }

    const pulseScale = 1.0 + pulseValue * 0.1;
    shellMesh.scale.set(
      radius * 1.18 * pulseScale,
      height * 0.9,
      radius * 1.18 * pulseScale
    );
    ringMesh.scale.set(
      radius * 1.42 * (1.0 + pulseValue * 0.14),
      1,
      radius * 1.42 * (1.0 + pulseValue * 0.14)
    );

    shellMat.uniforms.uTime.value = elapsed;
    shellMat.uniforms.uIntensity.value = intensity;
    shellMat.uniforms.uPulse.value = pulseValue;

    ringMat.uniforms.uTime.value = elapsed;
    ringMat.uniforms.uIntensity.value = intensity;
    ringMat.uniforms.uPulse.value = pulseValue;

    const visible = intensity > 0.005;
    shellMesh.visible = visible;
    ringMesh.visible = visible;
    if (particleMesh) {
      particleMesh.visible = visible;
      if (visible) updateParticles();
    }
  }

  function pulse(strength = 1.0) {
    pulseValue = Math.min(1.5, Math.max(pulseValue, strength));
  }

  function setIntensity(val) {
    intensity = THREE.MathUtils.clamp(val, 0, 1);
  }

  function setStyle(style) {
    if (style in STYLE_MAP) {
      currentStyle = style;
      const val = STYLE_MAP[style];
      shellMat.uniforms.uStyle.value = val;
      ringMat.uniforms.uStyle.value = val;
    }
  }

  function setColors(nextColors = {}) {
    if (nextColors.color || nextColors.primary || nextColors.glow) {
      mainColor.copy(
        resolveColor(nextColors.color ?? nextColors.primary ?? nextColors.glow, 0xffcf5c)
      );
      shellMat.uniforms.uColor.value.copy(mainColor);
      ringMat.uniforms.uColor.value.copy(mainColor);
    }
    if (nextColors.coreColor || nextColors.secondary) {
      coreColor.copy(
        resolveColor(nextColors.coreColor ?? nextColors.secondary, 0xfff8e6)
      );
      shellMat.uniforms.uCoreColor.value.copy(coreColor);
      ringMat.uniforms.uCoreColor.value.copy(coreColor);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    scene.remove(shellMesh);
    scene.remove(ringMesh);
    shellMat.dispose();
    ringMat.dispose();

    if (particleMesh) {
      scene.remove(particleMesh);
      particleMesh.dispose();
      particleMesh = null;
    }
    particleSeeds = null;
  }

  // Cap nhat khung hinh khoi tao ngay lap tuc
  update(0);

  return {
    update,
    pulse,
    setIntensity,
    setStyle,
    setColors,
    dispose,
  };
}

export default { createHaoQuang };

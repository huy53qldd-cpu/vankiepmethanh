// src/vfx/effects/_khoi/vong_canh_bao.js
import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH } from './camera_facing.js';
import {
  CANH_BAO_VERT,
  CANH_BAO_FRAG,
  HAT_CANH_BAO_VERT,
  HAT_CANH_BAO_FRAG,
} from '../../shaders/canh_bao.js';

const GROUND_Y_OFFSET = 0.035;
const RENDER_ORDER_GROUND = 20;
const RENDER_ORDER_PARTICLES = 21;

const BUDGET_BY_QUALITY = {
  low: 0,
  mid: 10,
  high: 20,
};

// Geometry & Material dung chung cap module (khong dispose theo tung lan phat)
const GEO_CENTERED_QUAD = (() => {
  const geo = new THREE.PlaneGeometry(2, 2);
  geo.rotateX(-Math.PI / 2);
  return geo;
})();

const GEO_FORWARD_QUAD = (() => {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 0.5);
  return geo;
})();

const BASE_WARNING_MAT = new THREE.ShaderMaterial({
  vertexShader: CANH_BAO_VERT,
  fragmentShader: CANH_BAO_FRAG,
  uniforms: {
    uShape: { value: 0 },
    uColor: { value: new THREE.Color(0xb04cff) },
    uDim1: { value: 2.0 },
    uDim2: { value: 4.0 },
    uAngleRad: { value: Math.PI * 0.5 },
    uProgress: { value: 0.0 },
    uUrgency: { value: 0.0 },
    uFlash: { value: 0.0 },
    uOpacity: { value: 1.0 },
    uTime: { value: 0.0 },
  },
  transparent: true,
  depthWrite: false,
  depthTest: true,
  blending: THREE.NormalBlending,
  side: THREE.DoubleSide,
});

const GEO_PARTICLE_BASE = new THREE.PlaneGeometry(1, 1);

const BASE_PARTICLE_MAT = new THREE.ShaderMaterial({
  vertexShader: HAT_CANH_BAO_VERT,
  fragmentShader: HAT_CANH_BAO_FRAG,
  transparent: true,
  depthWrite: false,
  depthTest: true,
  blending: THREE.NormalBlending,
  side: THREE.DoubleSide,
});

// Quaternion co dinh huong mat phang hat ve camera (+X +Z, yaw 45 deg, pitch 55 deg)
const BILLBOARD_QUAT = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ')
);

const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _tmpMatrix = new THREE.Matrix4();
const _tmpColor = new THREE.Color();

function computeYaw(direction) {
  if (!direction) return 0;
  const dx = direction.x ?? 0;
  const dz = direction.z ?? 0;
  if (dx * dx + dz * dz < 1e-8) return 0;
  return Math.atan2(dx, dz);
}

function samplePerimeterPoint(shape, dim1, dim2, angleRad, yaw, originX, originZ, out) {
  let lx = 0;
  let lz = 0;

  if (shape === 'circle') {
    const a = Math.random() * Math.PI * 2;
    lx = Math.cos(a) * dim1;
    lz = Math.sin(a) * dim1;
  } else if (shape === 'line') {
    const halfW = dim1;
    const range = dim2;
    const perim = 4 * halfW + 2 * range;
    let d = Math.random() * perim;
    if (d < 2 * halfW) {
      lx = -halfW + d;
      lz = 0;
    } else if (d < 2 * halfW + range) {
      lx = halfW;
      lz = d - 2 * halfW;
    } else if (d < 4 * halfW + range) {
      lx = halfW - (d - (2 * halfW + range));
      lz = range;
    } else {
      lx = -halfW;
      lz = range - (d - (4 * halfW + range));
    }
  } else {
    // 'cone'
    const halfA = angleRad * 0.5;
    const arcLen = dim1 * angleRad;
    const total = 2 * dim1 + arcLen;
    const d = Math.random() * total;
    if (d < dim1) {
      const r = d;
      lx = -Math.sin(halfA) * r;
      lz = Math.cos(halfA) * r;
    } else if (d < dim1 + arcLen) {
      const a = -halfA + ((d - dim1) / Math.max(arcLen, 0.001)) * angleRad;
      lx = Math.sin(a) * dim1;
      lz = Math.cos(a) * dim1;
    } else {
      const r = d - (dim1 + arcLen);
      lx = Math.sin(halfA) * r;
      lz = Math.cos(halfA) * r;
    }
  }

  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  out.x = originX + lx * cosY + lz * sinY;
  out.z = originZ - lx * sinY + lz * cosY;
}

export function createVongCanhBao(ctx, config) {
  const { scene, quality = 'mid', warningColor, timing = {} } = ctx;
  const shape = config.shape; // 'circle' | 'line' | 'cone'

  const chargeMs = Math.max(1, timing.charge ?? 1000);
  const burstMs = Math.max(1, timing.burst ?? 100);
  const fadeMs = Math.max(1, timing.fade ?? 150);

  const color = new THREE.Color(warningColor ?? 0xb04cff);
  const mat = BASE_WARNING_MAT.clone();
  mat.uniforms.uColor.value.copy(color);

  let geometry = GEO_CENTERED_QUAD;
  let shapeId = 0;
  let dim1 = 2.0;
  let dim2 = 4.0;
  let angleRad = Math.PI * 0.5;
  let baseScaleX = 1;
  let baseScaleZ = 1;
  let anchorX = 0;
  let anchorY = GROUND_Y_OFFSET;
  let anchorZ = 0;
  let yaw = 0;

  if (shape === 'circle') {
    shapeId = 0;
    dim1 = Math.max(0.2, ctx.radius ?? 2.5);
    baseScaleX = dim1;
    baseScaleZ = dim1;
    anchorX = ctx.targetPoint?.x ?? 0;
    anchorY = (ctx.targetPoint?.y ?? 0) + GROUND_Y_OFFSET;
    anchorZ = ctx.targetPoint?.z ?? 0;
    geometry = GEO_CENTERED_QUAD;
  } else if (shape === 'line') {
    shapeId = 1;
    dim1 = Math.max(0.1, ctx.radius ?? 0.6); // Nua be rong
    dim2 = Math.max(0.2, ctx.range ?? 4.5);  // Chieu dai
    baseScaleX = dim1 * 2.0;
    baseScaleZ = dim2;
    anchorX = ctx.origin?.x ?? 0;
    anchorY = (ctx.origin?.y ?? 0) + GROUND_Y_OFFSET;
    anchorZ = ctx.origin?.z ?? 0;
    yaw = computeYaw(ctx.direction);
    geometry = GEO_FORWARD_QUAD;
  } else {
    shapeId = 2;
    dim1 = Math.max(0.2, ctx.radius ?? 3.5);
    const angleDeg = THREE.MathUtils.clamp(ctx.angle ?? 90, 5, 355);
    angleRad = THREE.MathUtils.degToRad(angleDeg);
    baseScaleX = dim1;
    baseScaleZ = dim1;
    anchorX = ctx.origin?.x ?? 0;
    anchorY = (ctx.origin?.y ?? 0) + GROUND_Y_OFFSET;
    anchorZ = ctx.origin?.z ?? 0;
    yaw = computeYaw(ctx.direction);
    geometry = GEO_CENTERED_QUAD;
  }

  mat.uniforms.uShape.value = shapeId;
  mat.uniforms.uDim1.value = dim1;
  mat.uniforms.uDim2.value = dim2;
  mat.uniforms.uAngleRad.value = angleRad;

  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(anchorX, anchorY, anchorZ);
  mesh.rotation.y = yaw;
  mesh.scale.set(baseScaleX, 1, baseScaleZ);
  mesh.renderOrder = RENDER_ORDER_GROUND;
  mesh.frustumCulled = false;
  scene.add(mesh);

  // He thong hat tia mep nhe (0 / 10 / 20 hat theo quality)
  const maxParticles = BUDGET_BY_QUALITY[quality] ?? 0;
  let particleMesh = null;
  let particleGeo = null;
  let alphaAttr = null;
  let particles = null;
  let spawnCursor = 0;

  if (maxParticles > 0) {
    particleGeo = new THREE.InstancedBufferGeometry();
    particleGeo.setIndex(GEO_PARTICLE_BASE.getIndex());
    particleGeo.setAttribute('position', GEO_PARTICLE_BASE.getAttribute('position'));
    particleGeo.setAttribute('uv', GEO_PARTICLE_BASE.getAttribute('uv'));

    const alphaArray = new Float32Array(maxParticles);
    alphaAttr = new THREE.InstancedBufferAttribute(alphaArray, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    particleGeo.setAttribute('aAlpha', alphaAttr);

    particleMesh = new THREE.InstancedMesh(particleGeo, BASE_PARTICLE_MAT, maxParticles);
    particleMesh.renderOrder = RENDER_ORDER_PARTICLES;
    particleMesh.frustumCulled = false;

    particles = new Array(maxParticles);
    _tmpMatrix.makeScale(0, 0, 0);
    for (let i = 0; i < maxParticles; i++) {
      particles[i] = {
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.14,
        age: 0,
        life: 0.25,
        alpha: 0,
      };
      particleMesh.setMatrixAt(i, _tmpMatrix);
      particleMesh.setColorAt(i, color);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    scene.add(particleMesh);
  }

  function spawnSpark(burstMode) {
    if (!particles) return;
    const p = particles[spawnCursor];
    spawnCursor = (spawnCursor + 1) % maxParticles;

    samplePerimeterPoint(shape, dim1, dim2, angleRad, yaw, anchorX, anchorZ, _tmpPos);
    p.active = true;
    p.x = _tmpPos.x;
    p.y = anchorY + 0.03;
    p.z = _tmpPos.z;
    p.age = 0;

    if (burstMode) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.4;
      p.vx = Math.cos(a) * spd;
      p.vy = 1.6 + Math.random() * 1.6;
      p.vz = Math.sin(a) * spd;
      p.size = 0.16 + Math.random() * 0.08;
      p.life = 0.18 + Math.random() * 0.08;
      _tmpColor.copy(color).lerp(new THREE.Color(0xf7e8ff), 0.65);
    } else {
      p.vx = (Math.random() - 0.5) * 0.25;
      p.vy = 0.7 + Math.random() * 0.7;
      p.vz = (Math.random() - 0.5) * 0.25;
      p.size = 0.12 + Math.random() * 0.06;
      p.life = 0.22 + Math.random() * 0.10;
      _tmpColor.copy(color).lerp(new THREE.Color(0xe5c4ff), 0.35);
    }

    const idx = (spawnCursor + maxParticles - 1) % maxParticles;
    particleMesh.setColorAt(idx, _tmpColor);
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  }

  function updateParticles(dt, masterOpacity) {
    if (!particles || !particleMesh || !alphaAttr) return;
    let dirtyMatrix = false;

    for (let i = 0; i < maxParticles; i++) {
      const p = particles[i];
      if (!p.active) {
        if (alphaAttr.array[i] !== 0) {
          alphaAttr.array[i] = 0;
          alphaAttr.needsUpdate = true;
        }
        continue;
      }

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        alphaAttr.array[i] = 0;
        alphaAttr.needsUpdate = true;
        _tmpMatrix.makeScale(0, 0, 0);
        particleMesh.setMatrixAt(i, _tmpMatrix);
        dirtyMatrix = true;
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy *= Math.max(0, 1 - 2.5 * dt);

      const t = p.age / p.life;
      const a = Math.sin(Math.min(1, t * 4) * (Math.PI * 0.5)) * (1 - t) * masterOpacity;
      alphaAttr.array[i] = a;
      alphaAttr.needsUpdate = true;

      const s = p.size * (1 - t * 0.35);
      _tmpPos.set(p.x, p.y, p.z);
      _tmpScale.set(s, s * 1.4, s);
      _tmpMatrix.compose(_tmpPos, BILLBOARD_QUAT, _tmpScale);
      particleMesh.setMatrixAt(i, _tmpMatrix);
      dirtyMatrix = true;
    }

    if (dirtyMatrix) {
      particleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  let currentPhase = 'charge';
  let phaseElapsedMs = 0;
  let totalTimeSec = 0;
  let progress = 0;
  let urgency = 0;
  let flash = 0;
  let opacity = 1;
  let spawnAccum = 0;
  let done = false;
  let disposed = false;

  function enterPhase(nextPhase) {
    currentPhase = nextPhase;
    phaseElapsedMs = 0;

    if (nextPhase === 'charge') {
      progress = 0;
      urgency = 0;
      flash = 0;
      opacity = 1;
      mesh.scale.set(baseScaleX, 1, baseScaleZ);
    } else if (nextPhase === 'burst') {
      progress = 1;
      urgency = 1;
      flash = 1;
      opacity = 1;
      mesh.scale.set(baseScaleX * 1.03, 1, baseScaleZ * 1.03);
      if (maxParticles > 0) {
        const burstCount = Math.min(maxParticles, quality === 'high' ? 12 : 6);
        for (let i = 0; i < burstCount; i++) {
          spawnSpark(true);
        }
      }
    } else if (nextPhase === 'fade') {
      // Giu nguyen progress hien tai (neu bi ngat giua charge), TUYET DOI khong chop sang
      flash = 0;
    }
  }

  function syncUniforms() {
    mat.uniforms.uProgress.value = progress;
    mat.uniforms.uUrgency.value = urgency;
    mat.uniforms.uFlash.value = flash;
    mat.uniforms.uOpacity.value = opacity;
    mat.uniforms.uTime.value = totalTimeSec;
  }

  syncUniforms();

  return {
    update(dt, phase) {
      if (disposed || done) return;
      const safeDt = Math.max(0, dt || 0);
      if (phase && phase !== currentPhase) {
        enterPhase(phase);
      }

      phaseElapsedMs += safeDt * 1000;
      totalTimeSec += safeDt;

      if (currentPhase === 'charge') {
        progress = THREE.MathUtils.clamp(phaseElapsedMs / chargeMs, 0, 1);
        urgency = THREE.MathUtils.clamp((progress - 0.8) / 0.2, 0, 1);
        flash = 0;
        opacity = 1;

        // Tao vai hat mep nhe trong 25% cuoi cua pha tu luc
        if (maxParticles > 0 && progress >= 0.75) {
          const rate = maxParticles * 2.2;
          spawnAccum += safeDt * rate;
          while (spawnAccum >= 1) {
            spawnAccum -= 1;
            spawnSpark(false);
          }
        }
      } else if (currentPhase === 'burst') {
        const bt = THREE.MathUtils.clamp(phaseElapsedMs / burstMs, 0, 1);
        progress = 1;
        urgency = 1;
        flash = Math.pow(1 - bt, 1.6);
        opacity = 1;
        const punch = 1 + 0.03 * (1 - bt);
        mesh.scale.set(baseScaleX * punch, 1, baseScaleZ * punch);
      } else if (currentPhase === 'fade') {
        const ft = THREE.MathUtils.clamp(phaseElapsedMs / fadeMs, 0, 1);
        flash = 0;
        opacity = 1 - ft;
        if (ft >= 1) {
          done = true;
        }
      }

      syncUniforms();
      updateParticles(safeDt, opacity);
    },

    onPhase(phase) {
      if (disposed) return undefined;
      enterPhase(phase);
      syncUniforms();
      return undefined;
    },

    isDone() {
      return done;
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(mesh);
      mat.dispose();

      if (particleMesh) {
        scene.remove(particleMesh);
        particleMesh.dispose();
      }
      if (particleGeo) {
        particleGeo.dispose();
      }
    },
  };
}

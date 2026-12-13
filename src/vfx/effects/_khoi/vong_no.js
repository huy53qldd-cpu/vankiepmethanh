// src/vfx/effects/_khoi/vong_no.js
import * as THREE from 'three';
import { faceFixedCamera } from './camera_facing.js';
import {
  VONG_NO_FLASH_VERT,
  VONG_NO_FLASH_FRAG,
  VONG_NO_RING_VERT,
  VONG_NO_RING_FRAG,
  VONG_NO_RAY_VERT,
  VONG_NO_RAY_FRAG,
  VONG_NO_PARTICLE_VERT,
  VONG_NO_PARTICLE_FRAG
} from '../../shaders/vong_no_shaders.js';

let sharedQuadGeo = null;
let sharedRingGeo = null;
let sharedRayGeo = null;
let sharedFlashMat = null;
let sharedAirRingMat = null;
let sharedGroundRingMat = null;
let sharedRayMat = null;
let sharedParticleMat = null;

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _rollQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _tmpColor = new THREE.Color();

function ensureShared() {
  if (sharedQuadGeo) return;

  sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  sharedRingGeo = new THREE.PlaneGeometry(2, 2);

  // Ray geometry anchored at y = 0, extending along +Y to 1
  sharedRayGeo = new THREE.PlaneGeometry(1, 1);
  sharedRayGeo.translate(0, 0.5, 0);

  sharedFlashMat = new THREE.ShaderMaterial({
    vertexShader: VONG_NO_FLASH_VERT,
    fragmentShader: VONG_NO_FLASH_FRAG,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0xffffff) },
      uColor: { value: new THREE.Color(0xff9933) },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  sharedAirRingMat = new THREE.ShaderMaterial({
    vertexShader: VONG_NO_RING_VERT,
    fragmentShader: VONG_NO_RING_FRAG,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0xffffff) },
      uColor: { value: new THREE.Color(0xff9933) },
      uOpacity: { value: 1.0 },
      uThickness: { value: 0.14 },
      uIsGround: { value: 0.0 }
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedGroundRingMat = new THREE.ShaderMaterial({
    vertexShader: VONG_NO_RING_VERT,
    fragmentShader: VONG_NO_RING_FRAG,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0xffffff) },
      uColor: { value: new THREE.Color(0xff9933) },
      uOpacity: { value: 1.0 },
      uThickness: { value: 0.14 },
      uIsGround: { value: 1.0 }
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedRayMat = new THREE.ShaderMaterial({
    vertexShader: VONG_NO_RAY_VERT,
    fragmentShader: VONG_NO_RAY_FRAG,
    uniforms: {
      uCoreColor: { value: new THREE.Color(0xffffff) },
      uColor: { value: new THREE.Color(0xff9933) },
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  sharedParticleMat = new THREE.ShaderMaterial({
    vertexShader: VONG_NO_PARTICLE_VERT,
    fragmentShader: VONG_NO_PARTICLE_FRAG,
    uniforms: {
      uOpacity: { value: 1.0 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  faceFixedCamera(_dummy, 0);
  _camQuat.copy(_dummy.quaternion);
}

export function createVongNo(scene, opts) {
  ensureShared();

  const origin = opts.origin ? opts.origin.clone() : new THREE.Vector3();
  const radius = opts.radius !== undefined ? opts.radius : 2.0;
  const color = new THREE.Color(opts.color !== undefined ? opts.color : 0xff8833);
  const coreColor = new THREE.Color(opts.coreColor !== undefined ? opts.coreColor : 0xfff8e0);
  const rayCount = opts.rayCount !== undefined ? opts.rayCount : 10;
  const flashSize = opts.flashSize !== undefined ? opts.flashSize : radius * 0.75;
  const ground = Boolean(opts.ground);
  const maxParticles = opts.maxParticles !== undefined ? Math.max(0, Math.floor(opts.maxParticles)) : 0;
  const particleLife = opts.particleLife !== undefined ? Math.max(0.05, opts.particleLife) : 0.6;
  const gravity = opts.gravity !== undefined ? opts.gravity : 6.0;
  const quality = opts.quality || 'mid';

  const root = new THREE.Group();
  root.position.copy(origin);
  scene.add(root);

  // 1. Center Flash (depthTest: false so ground never clips it)
  const flashMat = sharedFlashMat.clone();
  flashMat.uniforms.uCoreColor.value.copy(coreColor);
  flashMat.uniforms.uColor.value.copy(color);
  const flashMesh = new THREE.Mesh(sharedQuadGeo, flashMat);
  faceFixedCamera(flashMesh, 0);
  flashMesh.renderOrder = 32;
  root.add(flashMesh);

  // 2. Shockwave Ring: ground ring ONLY when ground = true; air ring (depthTest: false) ONLY when ground = false
  let airRingMat = null;
  let airRingMesh = null;
  let groundRingMat = null;
  let groundRingMesh = null;

  const baseThick = quality === 'low' ? 0.16 : 0.12;
  if (ground) {
    groundRingMat = sharedGroundRingMat.clone();
    groundRingMat.uniforms.uCoreColor.value.copy(coreColor);
    groundRingMat.uniforms.uColor.value.copy(color);
    groundRingMat.uniforms.uThickness.value = baseThick;
    groundRingMesh = new THREE.Mesh(sharedRingGeo, groundRingMat);
    groundRingMesh.rotation.x = -Math.PI * 0.5;
    groundRingMesh.position.set(0, 0.05 - origin.y, 0);
    groundRingMesh.renderOrder = 25;
    root.add(groundRingMesh);
  } else {
    airRingMat = sharedAirRingMat.clone();
    airRingMat.uniforms.uCoreColor.value.copy(coreColor);
    airRingMat.uniforms.uColor.value.copy(color);
    airRingMat.uniforms.uThickness.value = baseThick;
    airRingMesh = new THREE.Mesh(sharedRingGeo, airRingMat);
    faceFixedCamera(airRingMesh, 0);
    airRingMesh.renderOrder = 30;
    root.add(airRingMesh);
  }

  // 3. Radiating Rays (depthTest: false so ground never clips them)
  let raysMat = null;
  let raysMesh = null;
  const rayData = [];
  if (rayCount > 0) {
    raysMat = sharedRayMat.clone();
    raysMat.uniforms.uCoreColor.value.copy(coreColor);
    raysMat.uniforms.uColor.value.copy(color);
    raysMesh = new THREE.InstancedMesh(sharedRayGeo, raysMat, rayCount);
    raysMesh.frustumCulled = false;
    raysMesh.renderOrder = 31;
    for (let i = 0; i < rayCount; i++) {
      const baseAngle = (i / rayCount) * Math.PI * 2.0;
      const jitter = (Math.random() - 0.5) * (Math.PI / Math.max(rayCount, 4));
      rayData.push({
        angle: baseAngle + jitter,
        lenScale: 0.72 + Math.random() * 0.45,
        widthScale: 0.09 + Math.random() * 0.08,
        speedMul: 0.85 + Math.random() * 0.3
      });
    }
    root.add(raysMesh);
  }

  // 4. Soft Glowing Particles
  let particlesMat = null;
  let particlesMesh = null;
  const pPos = new Float32Array(maxParticles * 3);
  const pVel = new Float32Array(maxParticles * 3);
  const pSize = new Float32Array(maxParticles);
  const pAge = new Float32Array(maxParticles);
  const pMaxLife = new Float32Array(maxParticles);

  if (maxParticles > 0) {
    particlesMat = sharedParticleMat.clone();
    particlesMesh = new THREE.InstancedMesh(sharedQuadGeo, particlesMat, maxParticles);
    particlesMesh.frustumCulled = false;
    particlesMesh.renderOrder = 31;

    const baseSpeed = radius / Math.max(0.2, particleLife * 0.65);
    for (let i = 0; i < maxParticles; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2.0;
      const phi = Math.acos(2.0 * Math.random() - 1.0);
      const spd = baseSpeed * (0.45 + Math.random() * 0.85);

      pPos[i3] = 0;
      pPos[i3 + 1] = 0;
      pPos[i3 + 2] = 0;

      pVel[i3] = Math.sin(phi) * Math.cos(theta) * spd;
      pVel[i3 + 1] = Math.abs(Math.cos(phi)) * spd * 0.9 + (ground ? spd * 0.35 : 0);
      pVel[i3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;

      pSize[i] = Math.max(0.08, radius * (0.06 + Math.random() * 0.09));
      pAge[i] = 0;
      pMaxLife[i] = particleLife * (0.6 + Math.random() * 0.4);

      _tmpColor.copy(color).lerp(coreColor, Math.random() * 0.55);
      particlesMesh.setColorAt(i, _tmpColor);
    }
    if (particlesMesh.instanceColor) {
      particlesMesh.instanceColor.needsUpdate = true;
    }
    root.add(particlesMesh);
  }

  let progress = 0;
  let opacity = 1;
  let disposed = false;

  function applyVisuals() {
    const p = Math.min(1, Math.max(0, progress));
    const easeOut = 1.0 - Math.pow(1.0 - p, 3.0);

    // Flash: fast pop, quick fade
    const flashP = Math.min(1.0, p / 0.22);
    const flashFade = 1.0 - Math.min(1.0, Math.max(0.0, (p - 0.14) / 0.52));
    const curFlashSize = flashSize * (0.35 + 0.85 * Math.sin(flashP * Math.PI * 0.5));
    flashMesh.scale.set(curFlashSize, curFlashSize, 1);
    flashMat.uniforms.uOpacity.value = flashFade * flashFade * opacity;

    // Ring expands and thins out smoothly
    const ringRadius = Math.max(0.05, radius * easeOut);
    const ringAlpha = (1.0 - Math.pow(p, 1.35)) * opacity;
    const dynamicThick = baseThick * (1.2 - 0.82 * p);

    if (airRingMesh && airRingMat) {
      airRingMesh.scale.set(ringRadius, ringRadius, 1);
      airRingMat.uniforms.uThickness.value = Math.max(0.025, dynamicThick);
      airRingMat.uniforms.uOpacity.value = ringAlpha;
    }

    if (groundRingMesh && groundRingMat) {
      groundRingMesh.scale.set(ringRadius, ringRadius, 1);
      groundRingMat.uniforms.uThickness.value = Math.max(0.025, dynamicThick);
      groundRingMat.uniforms.uOpacity.value = ringAlpha * 0.95;
    }

    // Rays
    if (raysMesh && raysMat) {
      const rayAlpha = (1.0 - Math.min(1.0, Math.max(0.0, (p - 0.08) / 0.72))) * opacity;
      raysMat.uniforms.uOpacity.value = rayAlpha;
      for (let i = 0; i < rayCount; i++) {
        const rd = rayData[i];
        const rp = Math.min(1.0, p * rd.speedMul);
        const rEase = 1.0 - Math.pow(1.0 - rp, 2.5);
        const startDist = radius * 0.12 * rEase;
        const rayLen = Math.max(0.05, radius * 0.85 * rd.lenScale * (0.2 + 0.8 * rEase));
        const rayW = Math.max(0.04, radius * rd.widthScale * (1.0 - rp * 0.55));

        _rollQuat.setFromAxisAngle(_zAxis, rd.angle);
        _dummy.quaternion.copy(_camQuat).multiply(_rollQuat);
        _dummy.position.set(0, 0, 0);
        _dummy.translateY(startDist);
        _dummy.scale.set(rayW, rayLen, 1);
        _dummy.updateMatrix();
        raysMesh.setMatrixAt(i, _dummy.matrix);
      }
      raysMesh.instanceMatrix.needsUpdate = true;
    }
  }

  function updateParticles(dt) {
    if (!particlesMesh || maxParticles === 0) return;
    const drag = Math.exp(-2.4 * dt);
    const floorLocalY = 0.04 - origin.y;

    for (let i = 0; i < maxParticles; i++) {
      const i3 = i * 3;
      pAge[i] += dt;
      const lifeRatio = pAge[i] / pMaxLife[i];

      if (lifeRatio >= 1.0) {
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        particlesMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      pVel[i3] *= drag;
      pVel[i3 + 1] = pVel[i3 + 1] * drag - gravity * dt;
      pVel[i3 + 2] *= drag;

      pPos[i3] += pVel[i3] * dt;
      pPos[i3 + 1] += pVel[i3 + 1] * dt;
      pPos[i3 + 2] += pVel[i3 + 2] * dt;

      if (pPos[i3 + 1] < floorLocalY) {
        pPos[i3 + 1] = floorLocalY;
        pVel[i3 + 1] *= -0.35;
        pVel[i3] *= 0.65;
        pVel[i3 + 2] *= 0.65;
      }

      const scale = pSize[i] * (1.0 - lifeRatio * 0.85);
      _dummy.position.set(pPos[i3], pPos[i3 + 1], pPos[i3 + 2]);
      _dummy.quaternion.copy(_camQuat);
      _dummy.scale.set(scale, scale, 1);
      _dummy.updateMatrix();
      particlesMesh.setMatrixAt(i, _dummy.matrix);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    particlesMat.uniforms.uOpacity.value = opacity;
  }

  applyVisuals();
  updateParticles(0);

  return {
    setProgress(p) {
      if (disposed) return;
      progress = p;
      applyVisuals();
    },
    setOpacity(o) {
      if (disposed) return;
      opacity = Math.min(1, Math.max(0, o));
      applyVisuals();
      if (particlesMat) {
        particlesMat.uniforms.uOpacity.value = opacity;
      }
    },
    update(dt) {
      if (disposed) return;
      updateParticles(dt);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(root); if (particlesMesh) particlesMesh.dispose(); if (raysMesh) raysMesh.dispose();
      flashMat.dispose();
      if (airRingMat) airRingMat.dispose();
      if (groundRingMat) groundRingMat.dispose();
      if (raysMat) raysMat.dispose();
      if (particlesMat) particlesMat.dispose();
    }
  };
}

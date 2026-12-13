// src/vfx/effects/_khoi/khi_than.js
// Khoi dung chung: khi / hat boc quanh than thu nam ngang, lap vo han khong giat

import * as THREE from 'three';
import {
  KHI_THAN_VERT,
  KHI_THAN_SMOKE_FRAG,
  KHI_THAN_GLOW_FRAG
} from '../../shaders/tinh_anh_shaders.js';

let sharedQuadGeo = null;
let sharedSmokeMat = null;
let sharedGlowMat = null;

function getSharedQuadGeo() {
  if (!sharedQuadGeo) {
    sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedQuadGeo;
}

function getSharedSmokeMat() {
  if (!sharedSmokeMat) {
    sharedSmokeMat = new THREE.ShaderMaterial({
      vertexShader: KHI_THAN_VERT,
      fragmentShader: KHI_THAN_SMOKE_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x551111) },
        uCoreColor: { value: new THREE.Color(0x991f1f) },
        uOpacity: { value: 0.65 },
        uTime: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedSmokeMat;
}

function getSharedGlowMat() {
  if (!sharedGlowMat) {
    sharedGlowMat = new THREE.ShaderMaterial({
      vertexShader: KHI_THAN_VERT,
      fragmentShader: KHI_THAN_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0xff3311) },
        uCoreColor: { value: new THREE.Color(0xffcc88) },
        uOpacity: { value: 0.85 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedGlowMat;
}

export function createKhiThan(scene, opts) {
  const origin = opts.origin;
  const direction = opts.direction;
  const radius = opts.radius !== undefined ? opts.radius : 0.9;
  const height = opts.height !== undefined ? opts.height : 1.3;
  const scale = radius / 0.9;
  const lengthBack = opts.lengthBack !== undefined ? opts.lengthBack : 1.05 * scale;
  const lengthFront = opts.lengthFront !== undefined ? opts.lengthFront : 1.55 * scale;
  const halfWidth = opts.halfWidth !== undefined ? opts.halfWidth : 0.52 * scale;
  const maxParticles = Math.max(1, Math.floor(opts.maxParticles || 16));
  const mode = opts.mode === 'glow' ? 'glow' : 'smoke';
  const riseSpeed = opts.riseSpeed !== undefined ? opts.riseSpeed : 1.15;
  const particleSize = opts.particleSize !== undefined ? opts.particleSize : 0.48;
  const baseOpacity = opts.opacity !== undefined ? opts.opacity : 0.7;
  const minLife = opts.minLife !== undefined ? opts.minLife : 0.65;
  const maxLife = opts.maxLife !== undefined ? opts.maxLife : 1.25;
  const yStartMin = opts.yStartMin !== undefined ? opts.yStartMin : height * 0.42;
  const yStartMax = opts.yStartMax !== undefined ? opts.yStartMax : height * 0.95;

  const mat = (mode === 'glow' ? getSharedGlowMat() : getSharedSmokeMat()).clone();
  mat.uniforms.uColor.value.set(opts.color !== undefined ? opts.color : 0x661111);
  mat.uniforms.uCoreColor.value.set(opts.coreColor !== undefined ? opts.coreColor : 0xff4422);
  mat.uniforms.uOpacity.value = baseOpacity;

  const geo = getSharedQuadGeo().clone();
  const aAlpha = new Float32Array(maxParticles);
  const aSeed = new Float32Array(maxParticles);
  const alphaAttr = new THREE.InstancedBufferAttribute(aAlpha, 1);
  const seedAttr = new THREE.InstancedBufferAttribute(aSeed, 1);
  geo.setAttribute('aAlpha', alphaAttr);
  geo.setAttribute('aSeed', seedAttr);

  const mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
  mesh.frustumCulled = false;
  mesh.renderOrder = mode === 'glow' ? 28 : 24;
  scene.add(mesh);

  const px = new Float32Array(maxParticles);
  const py = new Float32Array(maxParticles);
  const pz = new Float32Array(maxParticles);
  const vx = new Float32Array(maxParticles);
  const vy = new Float32Array(maxParticles);
  const vz = new Float32Array(maxParticles);
  const age = new Float32Array(maxParticles);
  const life = new Float32Array(maxParticles);
  const sizeArr = new Float32Array(maxParticles);

  const tmpFwd = new THREE.Vector3(0, 0, 1);
  const tmpRight = new THREE.Vector3(1, 0, 0);
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  let intensity = 0;
  let pulseBoost = 0;
  let elapsed = 0;
  let disposed = false;

  const halfLen = (lengthFront + lengthBack) * 0.5;
  const centerFwd = (lengthFront - lengthBack) * 0.5;
  const yCenter = (yStartMin + yStartMax) * 0.5;
  const yHalf = Math.max(0.1, (yStartMax - yStartMin) * 0.5);

  function readAxes() {
    if (direction) {
      tmpFwd.set(direction.x, 0, direction.z);
      if (tmpFwd.lengthSq() > 0.0001) {
        tmpFwd.normalize();
      } else {
        tmpFwd.set(0, 0, 1);
      }
    }
    tmpRight.set(-tmpFwd.z, 0, tmpFwd.x);
  }

  function spawnParticle(i, prewarm) {
    readAxes();
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const radial = Math.sqrt(Math.max(0, 1 - u * u));
    const localF = centerFwd + u * halfLen;
    const localR = Math.cos(theta) * radial * halfWidth;
    const localY = yCenter + Math.abs(Math.sin(theta)) * radial * yHalf;

    const ox = origin ? origin.x : 0;
    const oy = origin ? origin.y : 0;
    const oz = origin ? origin.z : 0;

    px[i] = ox + tmpFwd.x * localF + tmpRight.x * localR;
    py[i] = oy + localY;
    pz[i] = oz + tmpFwd.z * localF + tmpRight.z * localR;

    const drift = (Math.random() - 0.5) * 0.35;
    const driftR = (Math.random() - 0.5) * 0.35;
    vx[i] = tmpFwd.x * drift + tmpRight.x * driftR;
    vz[i] = tmpFwd.z * drift + tmpRight.z * driftR;
    vy[i] = riseSpeed * (0.75 + Math.random() * 0.55);

    life[i] = minLife + Math.random() * (maxLife - minLife);
    age[i] = prewarm ? Math.random() * life[i] : 0;
    sizeArr[i] = particleSize * (0.75 + Math.random() * 0.55);
    aSeed[i] = Math.random();

    if (prewarm) {
      px[i] += vx[i] * age[i];
      py[i] += vy[i] * age[i];
      pz[i] += vz[i] * age[i];
    }
  }

  for (let i = 0; i < maxParticles; i++) {
    spawnParticle(i, true);
  }
  seedAttr.needsUpdate = true;

  function setIntensity(val) {
    intensity = Math.max(0, Math.min(1, val));
  }

  function pulse() {
    pulseBoost = 1.0;
  }

  function update(dt) {
    if (disposed) return;
    const safeDt = Math.min(dt, 0.1);
    elapsed = (elapsed + safeDt) % 628.318;
    if (pulseBoost > 0) {
      pulseBoost = Math.max(0, pulseBoost - safeDt * 3.5);
    }

    if (mat.uniforms.uTime) {
      mat.uniforms.uTime.value = elapsed;
    }

    const boostMult = 1.0 + pulseBoost * 0.45;
    mat.uniforms.uOpacity.value = baseOpacity * (0.95 + pulseBoost * 0.25);

    for (let i = 0; i < maxParticles; i++) {
      age[i] += safeDt;
      if (age[i] >= life[i]) {
        spawnParticle(i, false);
      }

      px[i] += vx[i] * safeDt * boostMult;
      py[i] += vy[i] * safeDt * boostMult;
      pz[i] += vz[i] * safeDt * boostMult;

      const t = age[i] / life[i];
      const fadeIn = Math.min(1, t / 0.22);
      const fadeOut = 1 - Math.max(0, (t - 0.35) / 0.65);
      const alpha = fadeIn * fadeOut * intensity;

      const grow = mode === 'smoke' ? (0.7 + t * 0.85) : (1.0 - t * 0.55);
      const s = sizeArr[i] * grow * (0.65 + 0.35 * intensity);

      aAlpha[i] = alpha;
      tmpPos.set(px[i], py[i], pz[i]);
      tmpScale.set(s, s, 1);
      tmpMat.compose(tmpPos, tmpQuat, tmpScale);
      mesh.setMatrixAt(i, tmpMat);
    }

    alphaAttr.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(mesh); mesh.dispose();
    geo.dispose();
    mat.dispose();
  }

  return {
    setIntensity,
    pulse,
    update,
    dispose
  };
}

// src/vfx/effects/_khoi/song_chan.js
import * as THREE from 'three';
import { createSongChanMaterial } from '../../shaders/song_chan_shader.js';

let sharedDiscGeo = null;
let sharedDebrisRockGeo = null;
let sharedDebrisLeafGeo = null;
let sharedRockMat = null;
let sharedLeafMat = null;

function getDiscGeo() {
  if (!sharedDiscGeo) {
    const geo = new THREE.RingGeometry(0.01, 1.0, 32, 12);
    geo.rotateX(-Math.PI * 0.5);
    sharedDiscGeo = geo;
  }
  return sharedDiscGeo;
}

function getDebrisGeo(shape) {
  if (shape === 'leaf') {
    if (!sharedDebrisLeafGeo) {
      sharedDebrisLeafGeo = new THREE.PlaneGeometry(0.15, 0.075);
    }
    return sharedDebrisLeafGeo;
  }
  if (!sharedDebrisRockGeo) {
    sharedDebrisRockGeo = new THREE.DodecahedronGeometry(0.045, 0);
  }
  return sharedDebrisRockGeo;
}

function getDebrisMat(shape) {
  if (shape === 'leaf') {
    if (!sharedLeafMat) {
      sharedLeafMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.NormalBlending
      });
    }
    return sharedLeafMat;
  }
  if (!sharedRockMat) {
    sharedRockMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: true,
      blending: THREE.NormalBlending
    });
  }
  return sharedRockMat;
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export function createSongChan(scene, opts) {
  const origin = opts.origin ? opts.origin.clone() : new THREE.Vector3();
  const dir = opts.direction ? opts.direction.clone() : new THREE.Vector3(0, 0, 1);
  dir.y = 0;
  if (dir.lengthSq() < 0.0001) {
    dir.set(0, 0, 1);
  } else {
    dir.normalize();
  }

  const angle = opts.angle !== undefined ? opts.angle : 360;
  const maxRadius = opts.maxRadius !== undefined ? opts.maxRadius : 3.0;
  const waveHeight = opts.waveHeight !== undefined ? opts.waveHeight : 0.15;
  const waveCount = opts.waveCount !== undefined ? opts.waveCount : 2;
  const quality = opts.quality || 'mid';
  const yOffset = opts.yOffset !== undefined ? opts.yOffset : 0.06;
  const debrisMode = opts.debrisMode || 'up';
  const debrisShape = opts.debrisShape || 'rock';
  const edgeLine = opts.edgeLine !== undefined ? opts.edgeLine : 1.0;
  const baseLife = opts.particleLife !== undefined ? opts.particleLife : 0.55;

  const group = new THREE.Group();
  group.position.copy(origin);
  group.position.y += yOffset;

  const yaw = Math.atan2(dir.x, dir.z);
  group.rotation.y = yaw;

  const waveMat = createSongChanMaterial({
    maxRadius: 1.0,
    waveHeight: waveHeight / Math.max(maxRadius, 0.001),
    waveCount: quality === 'low' ? Math.min(2, waveCount) : waveCount,
    angle: angle,
    edgeLine: edgeLine,
    waveColor: opts.waveColor !== undefined ? opts.waveColor : 0xd8d0c0,
    additive: Boolean(opts.additive)
  });

  const waveMesh = new THREE.Mesh(getDiscGeo(), waveMat);
  waveMesh.scale.set(maxRadius, maxRadius, maxRadius);
  waveMesh.renderOrder = 25;
  group.add(waveMesh);

  // Dung dung maxParticles duoc truyen vao, khong giam them theo quality
  const particleCount = opts.maxParticles !== undefined ? Math.max(0, Math.floor(opts.maxParticles)) : 24;

  let debrisMesh = null;
  let debrisMat = null;
  const particles = [];

  if (particleCount > 0) {
    debrisMat = getDebrisMat(debrisShape).clone();
    debrisMesh = new THREE.InstancedMesh(getDebrisGeo(debrisShape), debrisMat, particleCount);
    debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    debrisMesh.frustumCulled = false;
    debrisMesh.renderOrder = 26;

    const baseDebrisColor = opts.debrisColor instanceof THREE.Color
      ? opts.debrisColor.clone()
      : new THREE.Color(opts.debrisColor !== undefined ? opts.debrisColor : 0x8a7a64);

    const halfAng = THREE.MathUtils.degToRad(angle * 0.5);
    const isFull = angle >= 359;

    for (let i = 0; i < particleCount; i++) {
      const a = isFull
        ? (Math.random() * Math.PI * 2)
        : ((Math.random() * 2 - 1) * halfAng * 0.92);
      const distFrac = 0.1 + Math.random() * 0.75;
      const sx = Math.sin(a);
      const sz = Math.cos(a);

      const px = sx * maxRadius * distFrac * (debrisMode === 'forward' ? 0.25 : 0.85);
      const py = debrisMode === 'forward' ? (0.1 + Math.random() * 0.6) : (0.04 + Math.random() * 0.1);
      const pz = sz * maxRadius * distFrac * (debrisMode === 'forward' ? 0.25 : 0.85);

      let vx = 0;
      let vy = 0;
      let vz = 0;

      if (debrisMode === 'forward') {
        const spd = (maxRadius / Math.max(0.25, baseLife * 0.6)) * (0.55 + Math.random() * 0.65);
        vx = sx * spd;
        vy = (Math.random() - 0.35) * 1.6;
        vz = sz * spd;
      } else {
        const outSpd = 0.8 + Math.random() * 1.8;
        vx = sx * outSpd;
        vy = 2.2 + Math.random() * 2.4;
        vz = sz * outSpd;
      }

      const life = baseLife * (0.65 + Math.random() * 0.45);
      particles.push({
        x: px,
        y: py,
        z: pz,
        vx: vx,
        vy: vy,
        vz: vz,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 9.0,
        vry: (Math.random() - 0.5) * 9.0,
        vrz: (Math.random() - 0.5) * 9.0,
        scale: 0.7 + Math.random() * 0.65,
        age: 0,
        life: life,
        delay: distFrac * Math.min(0.08, baseLife * 0.12)
      });

      const shade = 0.8 + Math.random() * 0.35;
      _tmpColor.copy(baseDebrisColor).multiplyScalar(shade);
      debrisMesh.setColorAt(i, _tmpColor);

      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      debrisMesh.setMatrixAt(i, _dummy.matrix);
    }

    if (debrisMesh.instanceColor) {
      debrisMesh.instanceColor.needsUpdate = true;
    }
    debrisMesh.instanceMatrix.needsUpdate = true;
    group.add(debrisMesh);
  }

  scene.add(group);

  let currentOpacity = 1.0;

  return {
    setProgress(p) {
      waveMat.uniforms.uProgress.value = THREE.MathUtils.clamp(p, 0, 1);
    },
    setOpacity(a) {
      currentOpacity = THREE.MathUtils.clamp(a, 0, 1);
      waveMat.uniforms.uOpacity.value = currentOpacity;
      if (debrisMat) {
        debrisMat.opacity = currentOpacity * 0.9;
      }
    },
    update(dt) {
      if (!debrisMesh || particleCount === 0) return;
      const gravity = debrisMode === 'forward' ? 2.4 : 9.5;
      const drag = debrisMode === 'forward' ? 2.2 : 0.8;
      const damp = Math.exp(-drag * dt);

      for (let i = 0; i < particleCount; i++) {
        const pt = particles[i];
        if (pt.delay > 0) {
          pt.delay -= dt;
          continue;
        }
        pt.age += dt;
        const t = pt.age / pt.life;
        if (t >= 1.0) {
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          debrisMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        pt.vx *= damp;
        pt.vz *= damp;
        pt.vy -= gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.z += pt.vz * dt;

        if (pt.y < 0.02) {
          pt.y = 0.02;
          pt.vy *= -0.25;
          pt.vx *= 0.6;
          pt.vz *= 0.6;
        }

        const rSq = pt.x * pt.x + pt.z * pt.z;
        const maxR = maxRadius * 0.98;
        if (rSq > maxR * maxR) {
          const inv = maxR / Math.sqrt(rSq);
          pt.x *= inv;
          pt.z *= inv;
          pt.vx *= 0.2;
          pt.vz *= 0.2;
        }

        pt.rx += pt.vrx * dt;
        pt.ry += pt.vry * dt;
        pt.rz += pt.vrz * dt;

        const s = pt.scale * (1.0 - THREE.MathUtils.smoothstep(t, 0.65, 1.0));
        _dummy.position.set(pt.x, pt.y, pt.z);
        _dummy.rotation.set(pt.rx, pt.ry, pt.rz);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        debrisMesh.setMatrixAt(i, _dummy.matrix);
      }
      debrisMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(group);
      waveMat.dispose();
      if (debrisMat) debrisMat.dispose();
      if (debrisMesh) debrisMesh.dispose();
    }
  };
}

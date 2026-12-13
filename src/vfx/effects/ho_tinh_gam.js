// src/vfx/effects/ho_tinh_gam.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createSongChan } from './_khoi/song_chan.js';

// Mau rieng cua Ho thanh tinh gam (trang gio / vang bui + co la xanh, khong dung mau tim)
const COLOR_WAVE_MAIN = 0xe8e4d5;
const COLOR_WAVE_UPPER = 0xf2f7f4;
const COLOR_INHALE_RING = 0xdfe8e4;
const COLOR_INHALE_DUST = 0xb5a88f;
const COLOR_LEAF_DEBRIS = 0x627d3c;

const SOFT_RING_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SOFT_RING_FRAG = [
  'varying vec2 vUv;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float band = 1.0 - smoothstep(0.0, 0.24, abs(r - 0.74));',
  '  float soft = band * band;',
  '  float alpha = soft * uOpacity;',
  '  if (alpha < 0.005) discard;',
  '  gl_FragColor = vec4(uColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const INHALE_DUST_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const INHALE_DUST_FRAG = [
  'varying vec2 vUv;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.15, 1.0, r), 1.5);',
  '  float alpha = soft * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(uColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedRingGeo = null;
let sharedInhaleMat = null;
let sharedDustGeo = null;
let sharedDustMat = null;

function getRingGeo() {
  if (!sharedRingGeo) {
    sharedRingGeo = new THREE.PlaneGeometry(2.0, 2.0);
  }
  return sharedRingGeo;
}

function getInhaleMat() {
  if (!sharedInhaleMat) {
    sharedInhaleMat = new THREE.ShaderMaterial({
      vertexShader: SOFT_RING_VERT,
      fragmentShader: SOFT_RING_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_INHALE_RING) },
        uOpacity: { value: 0.35 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
  }
  return sharedInhaleMat;
}

function getDustGeo() {
  if (!sharedDustGeo) {
    sharedDustGeo = new THREE.PlaneGeometry(0.18, 0.18);
  }
  return sharedDustGeo;
}

function getDustMat() {
  if (!sharedDustMat) {
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: INHALE_DUST_VERT,
      fragmentShader: INHALE_DUST_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_INHALE_DUST) },
        uOpacity: { value: 0.36 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }
  return sharedDustMat;
}

const _dummy = new THREE.Object3D();

export default {
  id: 'ho_tinh_gam',
  budget: { low: 20, mid: 60, high: 150 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const angle = ctx.angle !== undefined ? ctx.angle : 90;
    const range = ctx.range !== undefined ? ctx.range : (ctx.radius !== undefined ? ctx.radius : 5.0);

    const timing = ctx.timing || { charge: 150, burst: 300, fade: 300 };
    const tCharge = Math.max(20, timing.charge || 150) * 0.001;
    const tBurst = Math.max(40, timing.burst || 300) * 0.001;
    const tFade = Math.max(40, timing.fade || 300) * 0.001;

    const origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();
    origin.y = 0;

    const dir = ctx.direction ? ctx.direction.clone() : new THREE.Vector3(0, 0, 1);
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }

    const mouthPos = origin.clone().addScaledVector(dir, 1.1);
    mouthPos.y = 1.2;

    // 1. Tu luc: 2 vanh gon khong khi mem (mo dan 2 phia, alpha toi da ~0.35)
    const inhaleGroup = new THREE.Group();
    inhaleGroup.position.copy(mouthPos);
    faceFixedCamera(inhaleGroup, 0);

    const ringMat1 = getInhaleMat().clone();
    const ringMesh1 = new THREE.Mesh(getRingGeo(), ringMat1);
    ringMesh1.renderOrder = 27;
    inhaleGroup.add(ringMesh1);

    const ringMat2 = getInhaleMat().clone();
    const ringMesh2 = new THREE.Mesh(getRingGeo(), ringMat2);
    ringMesh2.renderOrder = 27;
    inhaleGroup.add(ringMesh2);

    scene.add(inhaleGroup);

    // 2. Hat bui mem hut ve truoc mieng
    const inhaleCount = quality === 'low' ? 6 : (quality === 'mid' ? 18 : 40);
    const debrisBudget = quality === 'low' ? 14 : (quality === 'mid' ? 42 : 110);

    const inhaleDustMat = getDustMat().clone();
    const inhaleDustMesh = new THREE.InstancedMesh(getDustGeo(), inhaleDustMat, inhaleCount);
    inhaleDustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    inhaleDustMesh.frustumCulled = false;
    inhaleDustMesh.renderOrder = 26;

    const inhaleParticles = [];
    for (let i = 0; i < inhaleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.7;
      const dist = 0.8 + Math.random() * 1.1;
      inhaleParticles.push({
        ox: Math.cos(theta) * Math.cos(phi) * dist,
        oy: Math.sin(phi) * dist * 0.75,
        oz: Math.sin(theta) * Math.cos(phi) * dist,
        scale: 0.6 + Math.random() * 0.8
      });
    }
    scene.add(inhaleDustMesh);

    // 3. Bung no: lop song am chinh sat mat dat khop chinh xac goc 90 do va tam 5 m
    const waveGround = createSongChan(scene, {
      origin: origin,
      direction: dir,
      angle: angle,
      maxRadius: range,
      waveHeight: 0.35,
      waveCount: quality === 'low' ? 2 : 3,
      waveColor: COLOR_WAVE_MAIN,
      debrisColor: COLOR_LEAF_DEBRIS,
      maxParticles: debrisBudget,
      particleLife: tBurst + tFade,
      quality: quality,
      yOffset: 0.08,
      edgeLine: 1.0,
      debrisMode: 'forward',
      debrisShape: 'leaf',
      additive: false
    });
    waveGround.setProgress(0);
    waveGround.setOpacity(0);

    // Lop song tren cao nho hon (goc 65 do, tam 0.8 * range, edgeLine 0, mo hon)
    let waveUpper = null;
    if (quality !== 'low') {
      waveUpper = createSongChan(scene, {
        origin: origin,
        direction: dir,
        angle: Math.min(angle, 65),
        maxRadius: range * 0.8,
        waveHeight: 0.22,
        waveCount: 2,
        waveColor: COLOR_WAVE_UPPER,
        debrisColor: COLOR_LEAF_DEBRIS,
        maxParticles: 0,
        quality: quality,
        yOffset: 0.95,
        edgeLine: 0.0,
        additive: true
      });
      waveUpper.setProgress(0);
      waveUpper.setOpacity(0);
    }

    let elapsed = 0;

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          return { shake: 0.2 };
        }
      },

      update(dt) {
        elapsed += dt;

        const burstStart = tCharge;
        const burstEnd = tCharge + tBurst;

        if (elapsed < burstStart) {
          const p = THREE.MathUtils.clamp(elapsed / tCharge, 0, 1);
          const s1 = THREE.MathUtils.lerp(1.2, 0.16, p);
          ringMesh1.scale.set(s1, s1, 1);
          ringMat1.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.35;

          const p2 = THREE.MathUtils.clamp((p - 0.25) / 0.75, 0, 1);
          const s2 = THREE.MathUtils.lerp(0.95, 0.12, p2);
          ringMesh2.scale.set(s2, s2, 1);
          ringMat2.uniforms.uOpacity.value = Math.sin(p2 * Math.PI) * 0.28;

          const pull = 1.0 - p * p;
          inhaleDustMat.uniforms.uOpacity.value = Math.sin(p * Math.PI) * 0.36;
          for (let i = 0; i < inhaleCount; i++) {
            const pt = inhaleParticles[i];
            const s = pt.scale * (0.4 + 0.6 * pull);
            _dummy.position.set(
              mouthPos.x + pt.ox * pull,
              mouthPos.y + pt.oy * pull,
              mouthPos.z + pt.oz * pull
            );
            faceFixedCamera(_dummy, elapsed * 4.0 + i);
            _dummy.scale.set(s, s, s);
            _dummy.updateMatrix();
            inhaleDustMesh.setMatrixAt(i, _dummy.matrix);
          }
          inhaleDustMesh.instanceMatrix.needsUpdate = true;
        } else {
          inhaleGroup.visible = false;
          inhaleDustMesh.visible = false;
        }

        if (elapsed >= burstStart) {
          const pBurst = THREE.MathUtils.clamp((elapsed - burstStart) / tBurst, 0, 1);
          const pFade = elapsed > burstEnd
            ? THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1)
            : 0;

          const waveProg = THREE.MathUtils.clamp(pBurst, 0, 1);
          const opacity = 1.0 - THREE.MathUtils.smoothstep(pFade, 0.0, 1.0);

          waveGround.setProgress(waveProg);
          waveGround.setOpacity(opacity * 0.9);
          waveGround.update(dt);

          if (waveUpper) {
            waveUpper.setProgress(waveProg);
            waveUpper.setOpacity(opacity * 0.32);
          }
        }
      },

      isDone() {
        return false;
      },

      dispose() {
        scene.remove(inhaleGroup);
        ringMat1.dispose();
        ringMat2.dispose();
        scene.remove(inhaleDustMesh);
        inhaleDustMat.dispose();
        inhaleDustMesh.dispose();
        waveGround.dispose();
        if (waveUpper) {
          waveUpper.dispose();
        }
      }
    };
  }
};

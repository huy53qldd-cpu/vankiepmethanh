// src/vfx/effects/dong_nhan_dam_dat.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createSongChan } from './_khoi/song_chan.js';
import { createDauDat } from './_khoi/dau_dat.js';
import { createVongNo } from './_khoi/vong_no.js';
import { NUT_DAT_VERT, NUT_DAT_FRAG } from '../shaders/nut_dong_nhan_shader.js';

const BUDGET = { low: 40, mid: 120, high: 300 };

const CHARGE_DUST_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const CHARGE_DUST_FRAG = [
  'uniform vec3 uColor;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  float d = length(vUv * 2.0 - 1.0);',
  '  if (d > 1.0) discard;',
  '  float a = (1.0 - smoothstep(0.15, 1.0, d)) * vAlpha;',
  '  if (a <= 0.005) discard;',
  '  gl_FragColor = vec4(uColor, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedCrackGeo = null;
let sharedCrackMat = null;
let sharedDustGeo = null;
let sharedDustMat = null;

function ensureShared() {
  if (!sharedCrackGeo) {
    sharedCrackGeo = new THREE.PlaneGeometry(2, 2);
    sharedCrackGeo.rotateX(-Math.PI * 0.5);
    sharedCrackMat = new THREE.ShaderMaterial({
      vertexShader: NUT_DAT_VERT,
      fragmentShader: NUT_DAT_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uHeat: { value: 1 },
        uOpacity: { value: 0 },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uDark: { value: new THREE.Color(0x6b5320) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
  }
  if (!sharedDustGeo) {
    sharedDustGeo = new THREE.PlaneGeometry(1, 1);
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: CHARGE_DUST_VERT,
      fragmentShader: CHARGE_DUST_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(0x968262) }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending
    });
  }
}

function getCounts(quality) {
  if (quality === 'low') {
    return { dust: 6, wave: 26, burst: 8 };
  }
  if (quality === 'mid') {
    return { dust: 14, wave: 86, burst: 20 };
  }
  return { dust: 30, wave: 225, burst: 45 };
}

const _dummy = new THREE.Object3D();
const _dirDefault = new THREE.Vector3(1, 0, 0);

export default {
  id: 'dong_nhan_dam_dat',
  budget: BUDGET,
  create(ctx) {
    ensureShared();

    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const counts = getCounts(quality);
    const origin = ctx.origin.clone();
    const radius = ctx.radius || 4.0;

    const timing = ctx.timing || { charge: 50, burst: 300, fade: 500 };
    const chargeMs = Math.max(20, timing.charge || 50);
    const burstMs = Math.max(80, timing.burst || 300);
    const fadeMs = Math.max(120, timing.fade || 500);
    const totalMs = chargeMs + burstMs + fadeMs;
    const dauDatFlashMs = Math.min(150, burstMs * 0.65);

    const palette = ctx.palette || {};
    const primaryCol = palette.primary || new THREE.Color(0xf4e3a8);
    const secondaryCol = palette.secondary || new THREE.Color(0xd9a441);
    const glowCol = palette.glow || new THREE.Color(0xfffbe6);
    const darkCol = palette.dark || new THREE.Color(0x6b5320);

    // 1. Bui tu ve chan trong nhip tu luc
    const dustGeo = sharedDustGeo.clone();
    const dustAlphaArr = new Float32Array(counts.dust);
    dustGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(dustAlphaArr, 1));
    const dustMat = sharedDustMat.clone();
    const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, counts.dust);
    dustMesh.frustumCulled = false;
    dustMesh.renderOrder = 17;
    scene.add(dustMesh);

    const dustItems = [];
    for (let i = 0; i < counts.dust; i++) {
      const ang = (i / counts.dust) * Math.PI * 2 + Math.random() * 0.4;
      dustItems.push({
        ang: ang,
        startR: radius * (0.45 + Math.random() * 0.45),
        y: origin.y + 0.08 + Math.random() * 0.25,
        size: 0.28 + Math.random() * 0.24,
        roll: Math.random() * Math.PI * 2
      });
    }

    // 2. Vet nut dat la chinh: 8 nhanh gay khuc to toa ra 85% ban kinh
    const crackMat = sharedCrackMat.clone();
    crackMat.uniforms.uPrimary.value.copy(primaryCol);
    crackMat.uniforms.uGlowColor.value.copy(glowCol);
    crackMat.uniforms.uDark.value.copy(darkCol);
    const crackMesh = new THREE.Mesh(sharedCrackGeo, crackMat);
    crackMesh.position.set(origin.x, origin.y + 0.032, origin.z);
    crackMesh.scale.set(radius, 1, radius);
    crackMesh.renderOrder = 14;
    scene.add(crackMesh);

    // 3. Cac khoi bung no tao khi vao nhip burst
    let songChan = null;
    let dauDat = null;
    let vongNo = null;
    let done = false;

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          const burstFadeSec = (burstMs + fadeMs) * 0.001;
          if (!songChan) {
            songChan = createSongChan(scene, {
              origin: origin,
              direction: _dirDefault,
              angle: 360,
              maxRadius: radius,
              waveHeight: 0.85,
              waveCount: quality === 'low' ? 2 : 3,
              waveColor: secondaryCol,
              debrisColor: darkCol,
              maxParticles: counts.wave,
              particleLife: burstFadeSec * 0.85,
              quality: quality,
              yOffset: 0.04,
              edgeLine: 0.85,
              debrisMode: 'up',
              debrisShape: 'rock',
              additive: false
            });
          }
          if (!dauDat) {
            dauDat = createDauDat(scene, {
              origin: origin,
              radius: radius * 0.78,
              color: primaryCol,
              coreColor: glowCol,
              opacity: 0,
              additive: true,
              darkUnder: 0.2,
              rotSpeed: 0.12,
              yOffset: 0.036
            });
            dauDat.setProgress(1.0);
            dauDat.setHeat(0.9);
          }
          if (!vongNo) {
            const flashOrigin = origin.clone();
            flashOrigin.y += 0.14;
            vongNo = createVongNo(scene, {
              origin: flashOrigin,
              radius: radius * 0.5,
              color: primaryCol,
              coreColor: glowCol,
              rayCount: quality === 'low' ? 5 : 8,
              flashSize: 1.5,
              ground: true,
              maxParticles: counts.burst,
              particleLife: burstFadeSec * 0.65,
              gravity: 9.0,
              quality: quality
            });
          }
          return { shake: 0.6 };
        }
        return null;
      },

      update(dt, phase, tMs) {
        if (done) return;
        const safeDt = Math.min(dt, 0.05);

        const dustAttr = dustGeo.getAttribute('aAlpha');
        if (phase === 'charge') {
          const cp = Math.min(1, Math.max(0, tMs / chargeMs));
          crackMat.uniforms.uOpacity.value = 0;
          for (let i = 0; i < counts.dust; i++) {
            const d = dustItems[i];
            const curR = d.startR * (1.0 - cp * 0.72);
            dustAlphaArr[i] = Math.sin(cp * Math.PI) * 0.55;
            _dummy.position.set(
              origin.x + Math.cos(d.ang) * curR,
              d.y,
              origin.z + Math.sin(d.ang) * curR
            );
            faceFixedCamera(_dummy, d.roll);
            _dummy.scale.setScalar(d.size * (1.0 - cp * 0.35));
            _dummy.updateMatrix();
            dustMesh.setMatrixAt(i, _dummy.matrix);
          }
          dustAttr.needsUpdate = true;
          dustMesh.instanceMatrix.needsUpdate = true;
        } else {
          if (dustMesh.visible) {
            dustMesh.visible = false;
          }
        }

        if (phase === 'burst') {
          const burstElapsed = Math.max(0, tMs - chargeMs);
          const bp = Math.min(1, burstElapsed / burstMs);

          if (songChan) {
            songChan.setProgress(bp);
            songChan.setOpacity(1.0 - bp * 0.15);
          }
          if (dauDat) {
            const flashP = Math.min(1, burstElapsed / dauDatFlashMs);
            const flashOp = flashP < 1 ? Math.sin(flashP * Math.PI) * 0.55 : 0;
            dauDat.setOpacity(flashOp);
            dauDat.setHeat(1.0 - flashP * 0.7);
          }
          if (vongNo) {
            vongNo.setProgress(bp * 0.85);
            vongNo.setOpacity(1.0 - bp * 0.35);
          }

          crackMat.uniforms.uProgress.value = bp;
          crackMat.uniforms.uHeat.value = 1.0 - bp * 0.25;
          crackMat.uniforms.uOpacity.value = Math.min(1, bp * 4.5);
        } else if (phase === 'fade') {
          const fp = Math.min(1, Math.max(0, (tMs - chargeMs - burstMs) / fadeMs));
          const inv = 1.0 - fp;
          if (songChan) {
            songChan.setProgress(1.0);
            songChan.setOpacity(0.85 * inv);
          }
          if (dauDat) {
            dauDat.setOpacity(0);
          }
          if (vongNo) {
            vongNo.setProgress(0.85 + Math.min(0.15, fp * 0.35));
            vongNo.setOpacity(Math.max(0, 0.65 * (1.0 - fp * 2.2)));
          }
          crackMat.uniforms.uProgress.value = 1.0;
          crackMat.uniforms.uHeat.value = 0.75 * inv * inv;
          crackMat.uniforms.uOpacity.value = inv;

          if (tMs >= totalMs) {
            done = true;
          }
        }

        if (songChan) songChan.update(safeDt);
        if (dauDat) dauDat.update(safeDt);
        if (vongNo) vongNo.update(safeDt);
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(dustMesh); dustMesh.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        scene.remove(crackMesh);
        crackMat.dispose();
        if (songChan) {
          songChan.dispose();
          songChan = null;
        }
        if (dauDat) {
          dauDat.dispose();
          dauDat = null;
        }
        if (vongNo) {
          vongNo.dispose();
          vongNo = null;
        }
      }
    };
  }
};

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

const SPIKE_VERT = [
  'varying vec3 vNormal;',
  'varying vec3 vLocal;',
  'varying float vH;',
  'void main() {',
  '  vLocal = position;',
  '  vH = clamp(position.y, 0.0, 1.0);',
  '  vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SPIKE_FRAG = [
  'uniform vec3 uDark;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform float uHeat;',
  'uniform float uOpacity;',
  'varying vec3 vNormal;',
  'varying vec3 vLocal;',
  'varying float vH;',
  'void main() {',
  '  if (uOpacity <= 0.005) discard;',
  '  float lit = clamp(dot(normalize(vNormal), normalize(vec3(0.4, 0.86, 0.32))) * 0.5 + 0.5, 0.0, 1.0);',
  '  // Đá Bazan Đồng Đen cổ đại (không xám nhạt) tương phản mạnh với mạch đồng nóng chảy cam-vàng',
  '  vec3 basalt = mix(vec3(0.04, 0.025, 0.015), vec3(0.16, 0.10, 0.05), lit);',
  '  float ridge = pow(abs(sin(atan(vLocal.z, vLocal.x) * 2.5 + vH * 3.5)), 5.0);',
  '  float vein = clamp((1.0 - smoothstep(0.0, 0.48, vH)) * 0.95 + ridge * 0.85 + smoothstep(0.68, 0.99, vH) * 0.72, 0.0, 1.0);',
  '  vec3 molten = mix(vec3(0.95, 0.36, 0.05), mix(vec3(1.0, 0.78, 0.24), uPrimary, 0.45), smoothstep(0.25, 0.95, vH));',
  '  vec3 col = mix(basalt, molten, clamp(vein * uHeat, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, uOpacity);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const SHOCK_WALL_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const SHOCK_WALL_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlowColor;',
  'uniform vec3 uDark;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  if (uOpacity <= 0.008 || vUv.y > 0.92) discard;',
  '  float crown = (1.0 - smoothstep(0.22, 0.92, vUv.y)) * smoothstep(0.0, 0.14, vUv.y);',
  '  float jag = step(0.28, 0.5 + 0.5 * sin(vUv.x * 50.265));',
  '  float a = clamp(crown * (0.55 + 0.45 * jag) * uOpacity, 0.0, 0.92);',
  '  if (a <= 0.012) discard;',
  '  vec3 darkRim = vec3(0.07, 0.04, 0.02);',
  '  vec3 hotRim = mix(vec3(0.95, 0.44, 0.08), uPrimary, 1.0 - vUv.y);',
  '  vec3 col = mix(darkRim, hotRim, 0.38 + jag * 0.62);',
  '  gl_FragColor = vec4(col * a, a * 0.76);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedCrackGeo = null;
let sharedCrackMat = null;
let sharedDustGeo = null;
let sharedDustMat = null;
let sharedSpikeGeo = null;
let sharedSpikeMat = null;
let sharedWallGeo = null;
let sharedWallMat = null;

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
  if (!sharedSpikeGeo) {
    sharedSpikeGeo = new THREE.ConeGeometry(0.28, 1.05, 5);
    sharedSpikeGeo.translate(0, 0.48, 0);
    sharedSpikeMat = new THREE.ShaderMaterial({
      vertexShader: SPIKE_VERT,
      fragmentShader: SPIKE_FRAG,
      uniforms: {
        uDark: { value: new THREE.Color(0x4a3518) },
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uHeat: { value: 1 },
        uOpacity: { value: 1 }
      },
      transparent: false,
      depthWrite: true
    });
  }
  if (!sharedWallGeo) {
    sharedWallGeo = new THREE.CylinderGeometry(1.0, 0.9, 1.0, 28, 1, true);
    sharedWallGeo.translate(0, 0.5, 0);
    sharedWallMat = new THREE.ShaderMaterial({
      vertexShader: SHOCK_WALL_VERT,
      fragmentShader: SHOCK_WALL_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color(0xf4e3a8) },
        uGlowColor: { value: new THREE.Color(0xfffbe6) },
        uDark: { value: new THREE.Color(0x3b2810) },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor
    });
  }
}

function getCounts(quality) {
  if (quality === 'low') {
    return { dust: 6, wave: 18, burst: 8 };
  }
  if (quality === 'mid') {
    return { dust: 12, wave: 38, burst: 14 };
  }
  return { dust: 20, wave: 68, burst: 24 };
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
    const dauDatFlashMs = Math.min(260, burstMs * 0.95);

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

    // 2b. Gai da bazan-dong 3D troi 2 vong dong tam + Vanh song chan 3D
    const spikeCount = quality === 'low' ? 12 : (quality === 'mid' ? 18 : 24);
    const spikeMat = sharedSpikeMat.clone();
    spikeMat.uniforms.uDark.value.copy(darkCol);
    spikeMat.uniforms.uPrimary.value.copy(primaryCol);
    spikeMat.uniforms.uGlowColor.value.copy(glowCol);
    const spikeMesh = new THREE.InstancedMesh(sharedSpikeGeo, spikeMat, spikeCount);
    spikeMesh.frustumCulled = false;
    spikeMesh.visible = false;
    spikeMesh.renderOrder = 16;
    scene.add(spikeMesh);
    const spikeItems = [];
    for (let i = 0; i < spikeCount; i++) {
      const outer = i >= Math.floor(spikeCount * 0.42);
      const ringFrac = outer ? (0.68 + (i % 3) * 0.08) : (0.36 + (i % 2) * 0.09);
      const ang = (i / spikeCount) * Math.PI * 2 + (outer ? 0.19 : 0);
      const r = radius * ringFrac;
      spikeItems.push({
        x: origin.x + Math.cos(ang) * r,
        z: origin.z + Math.sin(ang) * r,
        ang: ang,
        delay: outer ? 0.16 : 0.0,
        tilt: outer ? 0.42 : 0.26,
        h: (outer ? 1.28 : 0.96) + (i % 3) * 0.22,
        w: 0.98 + (i % 3) * 0.22
      });
    }

    const wallMat = sharedWallMat.clone();
    wallMat.uniforms.uPrimary.value.copy(secondaryCol);
    wallMat.uniforms.uGlowColor.value.copy(glowCol);
    wallMat.uniforms.uDark.value.copy(darkCol);
    const wallMesh = new THREE.Mesh(sharedWallGeo, wallMat);
    wallMesh.position.set(origin.x, origin.y + 0.02, origin.z);
    wallMesh.visible = false;
    wallMesh.renderOrder = 20;
    scene.add(wallMesh);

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
              waveHeight: 0.75,
              waveCount: quality === 'low' ? 1 : 2,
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
              radius: radius * 0.84,
              color: primaryCol,
              coreColor: glowCol,
              opacity: 0,
              additive: true,
              darkUnder: 0.68,
              rotSpeed: 0.16,
              yOffset: 0.036
            });
            dauDat.setProgress(1.0);
            dauDat.setHeat(0.95);
          }
          spikeMesh.visible = true;
          wallMesh.visible = true;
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

          const wallEase = 1.0 - Math.pow(1.0 - bp, 2.6);
          const wallR = radius * (0.28 + 0.74 * wallEase);
          wallMesh.scale.set(wallR, 0.75 + 0.45 * (1.0 - bp), wallR);
          wallMat.uniforms.uOpacity.value = (1.0 - bp * 0.45) * 0.92;

          spikeMat.uniforms.uHeat.value = 1.0 - bp * 0.15;
          spikeMat.uniforms.uOpacity.value = 1.0;
          for (let i = 0; i < spikeCount; i++) {
            const sp = spikeItems[i];
            const lp = Math.min(1, Math.max(0, (bp - sp.delay) / 0.35));
            const pop = lp <= 0 ? 0.0001 : Math.sin(lp * Math.PI * 0.5);
            _dummy.position.set(sp.x, origin.y - 0.04, sp.z);
            _dummy.rotation.set(Math.sin(sp.ang) * sp.tilt, -sp.ang, -Math.cos(sp.ang) * sp.tilt);
            _dummy.scale.set(sp.w * pop, Math.max(0.0001, sp.h * pop), sp.w * pop);
            _dummy.updateMatrix();
            spikeMesh.setMatrixAt(i, _dummy.matrix);
          }
          spikeMesh.instanceMatrix.needsUpdate = true;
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

          wallMat.uniforms.uOpacity.value = Math.max(0, 0.5 * (1.0 - fp * 2.4));
          wallMesh.scale.set(radius * (1.02 + fp * 0.12), Math.max(0.1, 0.75 * inv), radius * (1.02 + fp * 0.12));

          spikeMat.uniforms.uHeat.value = 0.45 + 0.55 * inv;
          spikeMat.uniforms.uOpacity.value = 1.0;
          for (let i = 0; i < spikeCount; i++) {
            const sp = spikeItems[i];
            const sink = Math.max(0, 1.0 - Math.max(0, (fp - 0.12) / 0.82));
            if (sink <= 0.02) {
              _dummy.position.set(0, -50, 0);
              _dummy.scale.setScalar(0.0001);
            } else {
              _dummy.position.set(sp.x, origin.y - 0.04 - (1.0 - sink) * 0.55, sp.z);
              _dummy.rotation.set(Math.sin(sp.ang) * sp.tilt, -sp.ang, -Math.cos(sp.ang) * sp.tilt);
              _dummy.scale.set(sp.w * (0.7 + 0.3 * sink), sp.h * sink, sp.w * (0.7 + 0.3 * sink));
            }
            _dummy.updateMatrix();
            spikeMesh.setMatrixAt(i, _dummy.matrix);
          }
          spikeMesh.instanceMatrix.needsUpdate = true;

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
        scene.remove(spikeMesh); spikeMesh.dispose();
        spikeMat.dispose();
        scene.remove(wallMesh);
        wallMat.dispose();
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

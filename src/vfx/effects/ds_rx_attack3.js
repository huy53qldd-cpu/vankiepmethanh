// src/vfx/effects/ds_rx_attack3.js
// Rìu xéo / Côn nhịp 3 (Đấu sĩ): bổ chấn địa 150°, 2 lớp cung lực siêu dày + sóng chấn kép đẩy đá hộc + rạn nứt trống đồng rực sáng.

import * as THREE from 'three';
import { createChemRongMesh } from './_khoi/chem_rong.js';
import { createSongChan } from './_khoi/song_chan.js';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';

let sharedCraterGeo = null;
let sharedCraterMat = null;

const CRATER_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const CRATER_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'uniform float uGrow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float r = vUv.y;',
  '  float a = vUv.x;',
  '  float radialMask = 1.0 - smoothstep(uGrow - 0.14, uGrow, r);',
  '  float innerMask = smoothstep(0.03, 0.10, r);',
  '  float sideMask = smoothstep(0.0, 0.08, a) * (1.0 - smoothstep(0.92, 1.0, a));',
  '  float zig = sin(r * 28.0 + floor(a * 7.0) * 2.3) * 0.03;',
  '  float distLine = abs(fract(a * 7.0 + zig) - 0.5) * 2.0;',
  '  float crackCore = 1.0 - smoothstep(0.0, 0.16, distLine);',
  '  float crackEdge = 1.0 - smoothstep(0.10, 0.36, distLine);',
  '  float rimArc = smoothstep(0.84, 0.90, r) * (1.0 - smoothstep(0.92, 0.98, r)) * (0.6 + 0.4 * sin(a * 36.0));',
  '  float mask = clamp(crackEdge + rimArc * 0.85, 0.0, 1.0) * radialMask * innerMask * sideMask;',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uDark, uSecondary, 0.35);',
  '  col = mix(col, uPrimary, clamp(crackCore + rimArc * 0.7, 0.0, 1.0));',
  '  col = mix(col, uGlow, crackCore * crackCore * 0.6);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function ensureCraterResources() {
  if (sharedCraterGeo) return;
  const segsA = 26;
  const segsR = 8;
  const halfAngle = (150 * Math.PI) / 360;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let ir = 0; ir <= segsR; ir++) {
    const r = ir / segsR;
    for (let ia = 0; ia <= segsA; ia++) {
      const u = ia / segsA;
      const ang = -halfAngle + u * halfAngle * 2;
      positions.push(Math.sin(ang) * r, 0, Math.cos(ang) * r);
      uvs.push(u, r);
    }
  }
  const row = segsA + 1;
  for (let j = 0; j < segsR; j++) {
    for (let i = 0; i < segsA; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  sharedCraterGeo = new THREE.BufferGeometry();
  sharedCraterGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sharedCraterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sharedCraterGeo.setIndex(indices);

  sharedCraterMat = new THREE.ShaderMaterial({
    vertexShader: CRATER_VERT,
    fragmentShader: CRATER_FRAG,
    uniforms: {
      uPrimary: { value: new THREE.Color() },
      uSecondary: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uDark: { value: new THREE.Color() },
      uGrow: { value: 0 },
      uOpacity: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

export default {
  id: 'ds_rx_attack3',
  budget: { low: 55, mid: 130, high: 280 },

  create(ctx) {
    ensureCraterResources();
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const palette = ctx.palette;
    const origin = ctx.origin.clone();
    const dir = ctx.direction.clone().normalize();
    const range = ctx.range || ctx.radius || 4.2;
    const angleDeg = Math.max(135, ctx.angle || 150);
    const swing = ctx.swing === -1 ? -1 : 1;
    const timing = ctx.timing || { charge: 110, burst: 200, fade: 550 };
    const yaw = Math.atan2(dir.x, dir.z);

    const arcRad = ((angleDeg + 16) * Math.PI) / 180;
    const mainCleave = createChemRongMesh(scene, {
      angleRad: arcRad,
      radius: range,
      width: Math.max(1.75, range * 0.58),
      swing,
      taper: 0.46,
      palette,
      edgeBoost: 1.42,
      streakFreq: 7.5,
      additive: false,
      renderOrder: 14
    });
    mainCleave.mesh.position.set(origin.x, origin.y + 0.78, origin.z);
    mainCleave.mesh.rotation.set(0, yaw, -0.38 * swing);

    const hotCleave = createChemRongMesh(scene, {
      angleRad: arcRad * 0.94,
      radius: range * 1.03,
      width: Math.max(1.0, range * 0.34),
      swing,
      taper: 0.65,
      palette,
      edgeBoost: 1.25,
      streakFreq: 12.0,
      additive: true,
      renderOrder: 15
    });
    hotCleave.mesh.position.set(origin.x, origin.y + 0.22, origin.z);
    hotCleave.mesh.rotation.set(0, yaw, 0);

    const craterMat = sharedCraterMat.clone();
    craterMat.uniforms.uPrimary.value.copy(palette.primary);
    craterMat.uniforms.uSecondary.value.copy(palette.secondary);
    craterMat.uniforms.uGlow.value.copy(palette.glow);
    craterMat.uniforms.uDark.value.copy(palette.dark);
    const craterMesh = new THREE.Mesh(sharedCraterGeo, craterMat);
    craterMesh.position.set(origin.x, origin.y + 0.035, origin.z);
    craterMesh.rotation.y = yaw;
    craterMesh.scale.set(range * 1.04, 1, range * 1.04);
    craterMesh.renderOrder = 5;
    craterMesh.visible = false;
    scene.add(craterMesh);

    let songChan = null;
    let slamBurst = null;
    let sparks = null;
    let phaseElapsed = 0;
    let done = false;

    const sparkCounts = { low: 20, mid: 46, high: 96 };

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          craterMesh.visible = true;
          mainCleave.mesh.visible = true;
          hotCleave.mesh.visible = true;

          songChan = createSongChan(scene, {
            origin,
            direction: dir,
            angle: angleDeg,
            maxRadius: range * 1.05,
            waveHeight: 0.78,
            waveCount: quality === 'low' ? 2 : 3,
            quality,
            yOffset: 0.045,
            debrisMode: 'up',
            debrisShape: 'rock',
            edgeLine: true,
            particleLife: Math.max(0.45, timing.fade / 1000),
            waveColor: palette.primary,
            additive: true
          });

          const hitCenter = origin.clone().addScaledVector(dir, range * 0.46);
          slamBurst = createVongNo(scene, {
            origin: hitCenter,
            radius: range * 0.55,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 10,
            flashSize: 1.7,
            ground: true,
            maxParticles: quality === 'low' ? 8 : quality === 'mid' ? 18 : 36,
            particleLife: Math.max(0.35, (timing.fade / 1000) * 0.8),
            gravity: 11,
            quality
          });

          hitCenter.y += 0.2;
          sparks = createToeHat(scene, {
            origin: hitCenter,
            direction: new THREE.Vector3(dir.x * 0.55, 0.85, dir.z * 0.55).normalize(),
            count: sparkCounts[quality] || 46,
            spreadAngle: 110,
            verticalSpread: 45,
            speedMin: 3.8,
            speedMax: 9.2,
            gravity: 14.0,
            drag: 1.7,
            sizeMin: 0.07,
            sizeMax: 0.17,
            stretch: 2.5,
            lifeMin: 0.26,
            lifeMax: 0.56,
            coreColor: palette.glow,
            color: palette.primary,
            spawnRadius: 0.7
          });

          return { shake: 0.36 };
        }
        return null;
      },

      update(dt, phase) {
        if (done) return;
        phaseElapsed += dt * 1000;

        if (phase === 'burst') {
          const bt = Math.min(1, phaseElapsed / Math.max(1, timing.burst));
          const ease = 1.0 - Math.pow(1.0 - bt, 2.6);
          craterMat.uniforms.uGrow.value = ease;
          craterMat.uniforms.uOpacity.value = 0.96;

          for (const [sl, op] of [[mainCleave, 1.0], [hotCleave, 0.78]]) {
            sl.uniforms.uTime.value = phaseElapsed * 0.001;
            sl.uniforms.uHead.value = ease * 1.16;
            sl.uniforms.uTail.value = Math.max(0, (bt - 0.52) * 0.44);
            sl.uniforms.uErode.value = 0;
            sl.uniforms.uOpacity.value = op * Math.min(1, bt * 5.0);
          }
        } else if (phase === 'fade') {
          const ft = Math.min(1, phaseElapsed / Math.max(1, timing.fade));
          craterMat.uniforms.uGrow.value = 1.0;
          craterMat.uniforms.uOpacity.value = (1.0 - ft * ft) * 0.96;

          const dis = Math.min(1.0, ft * 1.9);
          for (const [sl, op] of [[mainCleave, 1.0], [hotCleave, 0.78]]) {
            sl.uniforms.uTime.value = (timing.burst + phaseElapsed) * 0.001;
            sl.uniforms.uHead.value = 1.16;
            sl.uniforms.uTail.value = 0.16 + dis * 1.04;
            sl.uniforms.uErode.value = dis * 1.08;
            sl.uniforms.uOpacity.value = op * Math.max(0, 1.0 - dis);
          }
          if (ft >= 1.0) done = true;
        }

        if (songChan) songChan.update(dt);
        if (slamBurst) slamBurst.update(dt);
        if (sparks) sparks.update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        mainCleave.dispose();
        hotCleave.dispose();
        scene.remove(craterMesh);
        craterMat.dispose();
        if (songChan) songChan.dispose();
        if (slamBurst) slamBurst.dispose();
        if (sparks) sparks.dispose();
      }
    };
  }
};

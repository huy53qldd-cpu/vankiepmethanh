// src/vfx/effects/xt_lc_skill.js
// Lôi châu Xạ tiễn: viên linh châu tích điện NẢY 2 LẦN từ người chơi tới mục tiêu (tóe tia lửa mỗi lần chạm đất),
// rồi bùng nổ thành vòm cầu sét tròn + 8 nhánh hồ quang gấp khúc + vòng chấn địa.

import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';
import {
  getXaTienGeos,
  XT_SIMPLE_VERT,
  XT_SEAL_RING_FRAG,
  XT_BOLT_VERT,
  XT_BOLT_FRAG,
} from '../shaders/xa_tien_shaders.js';

const DOME_VERT = [
  'varying vec3 vNormal;',
  'varying vec3 vPos;',
  'varying vec3 vView;',
  'void main() {',
  '  vPos = position;',
  '  vNormal = normalize(normalMatrix * normal);',
  '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
  '  vView = normalize(-mv.xyz);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');

const DOME_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'varying vec3 vNormal;',
  'varying vec3 vPos;',
  'varying vec3 vView;',
  'void main() {',
  '  if (vPos.y < -0.05) discard;',
  '  float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 1.8);',
  '  float arc1 = abs(sin(vPos.x * 9.0 + vPos.y * 7.0 - uTime * 26.0));',
  '  float arc2 = abs(cos(vPos.z * 11.0 - vPos.y * 8.0 + uTime * 31.0));',
  '  float lightning = smoothstep(0.86, 0.99, max(arc1, arc2));',
  '  float groundSoft = smoothstep(-0.02, 0.16, vPos.y);',
  '  float mask = clamp(fresnel * 0.65 + lightning * 0.95, 0.0, 1.0) * groundSoft;',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  vec3 col = mix(uSecondary, uPrimary, clamp(fresnel + lightning * 0.5, 0.0, 1.0));',
  '  col = mix(col, uGlow, lightning * 0.85);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let _mats = null;
function getMats() {
  if (_mats) return _mats;
  _mats = {
    pearl: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }),
    dome: new THREE.ShaderMaterial({
      vertexShader: DOME_VERT,
      fragmentShader: DOME_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uSecondary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    seal: new THREE.ShaderMaterial({
      vertexShader: XT_SIMPLE_VERT,
      fragmentShader: XT_SEAL_RING_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uSecondary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    bolt: new THREE.ShaderMaterial({
      vertexShader: XT_BOLT_VERT,
      fragmentShader: XT_BOLT_FRAG,
      uniforms: {
        uPrimary: { value: new THREE.Color() },
        uGlow: { value: new THREE.Color() },
        uSeed: { value: 1 },
        uJag: { value: 0.28 },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  };
  return _mats;
}

export default {
  id: 'xt_lc_skill',
  budget: { low: 20, mid: 52, high: 120 },

  create(ctx) {
    const geos = getXaTienGeos();
    const base = getMats();
    const { scene, palette, quality = 'mid', timing } = ctx;
    const radius = ctx.radius || 3.0;

    // Điểm nổ là targetPoint; điểm ném là origin (nếu trùng nhau trên lab thì lùi điểm ném 3.8m để thấy rõ 2 cú nảy)
    const endPos = (ctx.targetPoint || ctx.origin).clone();
    endPos.y = 0;
    const startPos = ctx.origin.clone();
    if (startPos.distanceToSquared(endPos) < 0.25) {
      startPos.copy(endPos).addScaledVector(ctx.direction || new THREE.Vector3(0, 0, 1), -3.8);
    }
    startPos.y = 0.9;

    // Viên Lôi châu nảy 2 lần trong nhịp charge (450ms)
    const pearlMat = base.pearl.clone();
    pearlMat.color.copy(palette.glow);
    const pearlMesh = new THREE.Mesh(geos.sphere, pearlMat);
    pearlMesh.scale.setScalar(0.18);
    scene.add(pearlMesh);

    const pearlHaloMat = base.pearl.clone();
    pearlHaloMat.color.copy(palette.primary);
    pearlHaloMat.opacity = 0.45;
    const pearlHalo = new THREE.Mesh(geos.sphere, pearlHaloMat);
    pearlHalo.scale.setScalar(0.34);
    scene.add(pearlHalo);

    // Khối nổ tại endPos
    const blastGroup = new THREE.Group();
    blastGroup.position.copy(endPos);
    blastGroup.visible = false;
    scene.add(blastGroup);

    const domeMat = base.dome.clone();
    domeMat.uniforms.uPrimary.value.copy(palette.primary);
    domeMat.uniforms.uSecondary.value.copy(palette.secondary);
    domeMat.uniforms.uGlow.value.copy(palette.glow);
    const domeMesh = new THREE.Mesh(geos.sphere, domeMat);
    blastGroup.add(domeMesh);

    const sealMat = base.seal.clone();
    sealMat.uniforms.uPrimary.value.copy(palette.primary);
    sealMat.uniforms.uSecondary.value.copy(palette.secondary);
    sealMat.uniforms.uGlow.value.copy(palette.glow);
    const sealMesh = new THREE.Mesh(geos.groundPlane, sealMat);
    sealMesh.position.y = 0.04;
    blastGroup.add(sealMesh);

    const boltCount = quality === 'low' ? 4 : quality === 'mid' ? 8 : 12;
    const boltMat = base.bolt.clone();
    boltMat.uniforms.uPrimary.value.copy(palette.primary);
    boltMat.uniforms.uGlow.value.copy(palette.glow);
    const boltMesh = new THREE.InstancedMesh(geos.boltStrip, boltMat, boltCount);
    boltMesh.frustumCulled = false;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < boltCount; i++) {
      const a = (i / boltCount) * Math.PI * 2 + (i % 2) * 0.2;
      const tilt = i < boltCount / 2 ? 0.55 : 1.38; // Nửa dựng vòm sét, nửa bò lan sát mặt đất
      dummy.position.set(Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2);
      dummy.rotation.set(tilt, a, 0);
      dummy.scale.set(1.0, radius * (i < boltCount / 2 ? 0.85 : 1.02), 1.0);
      dummy.updateMatrix();
      boltMesh.setMatrixAt(i, dummy.matrix);
    }
    boltMesh.instanceMatrix.needsUpdate = true;
    blastGroup.add(boltMesh);

    const chargeMs = Math.max(40, timing?.charge ?? 450);
    const burstMs = Math.max(100, timing?.burst ?? 280);
    const fadeMs = Math.max(120, timing?.fade ?? 420);

    const subEffects = [];
    let blastVong = null;
    let bounce1Done = false;
    let bounce2Done = false;
    let phaseElapsed = 0;
    let totalTime = 0;
    let done = false;
    let disposed = false;

    function spawnBounceSparks(pos) {
      subEffects.push(
        createToeHat(scene, {
          origin: new THREE.Vector3(pos.x, 0.08, pos.z),
          direction: new THREE.Vector3(0, 1, 0),
          count: quality === 'low' ? 4 : 9,
          spreadAngle: 140,
          verticalSpread: 45,
          speedMin: 2.0,
          speedMax: 4.8,
          gravity: 11,
          drag: 2.5,
          sizeMin: 0.04,
          sizeMax: 0.09,
          stretch: 2.4,
          lifeMin: 0.12,
          lifeMax: 0.24,
          coreColor: palette.glow,
          color: palette.primary,
          spawnRadius: 0.06,
        }),
      );
    }

    return {
      onPhase(phase) {
        phaseElapsed = 0;
        if (phase === 'burst') {
          if (ctx.targetPoint) {
            endPos.set(ctx.targetPoint.x, 0, ctx.targetPoint.z);
            blastGroup.position.copy(endPos);
          }
          pearlMesh.visible = false;
          pearlHalo.visible = false;
          blastGroup.visible = true;
          blastVong = createVongNo(scene, {
            origin: endPos,
            radius: radius,
            color: palette.primary,
            coreColor: palette.glow,
            rayCount: quality === 'low' ? 6 : 10,
            flashSize: 1.8,
            ground: true,
            maxParticles: quality === 'low' ? 10 : quality === 'mid' ? 24 : 48,
            particleLife: (burstMs + fadeMs) * 0.00085,
            gravity: 9,
            quality,
          });
          subEffects.push(blastVong);
          return { shake: 0.24 };
        }
        return null;
      },

      update(dt, phase) {
        if (disposed || done) return;
        phaseElapsed += dt * 1000;
        totalTime += dt;

        if (phase === 'charge') {
          // Chia hành trình thành 3 nhịp parabol = 2 lần chạm đất nảy lên rồi đập vào điểm nổ
          const p = Math.min(1, phaseElapsed / chargeMs);
          const x = THREE.MathUtils.lerp(startPos.x, endPos.x, p);
          const z = THREE.MathUtils.lerp(startPos.z, endPos.z, p);
          let y = 0.16;
          if (p < 0.42) {
            const u = p / 0.42;
            y = THREE.MathUtils.lerp(startPos.y, 0.12, u) + Math.sin(u * Math.PI) * 0.95;
          } else if (p < 0.76) {
            if (!bounce1Done) {
              bounce1Done = true;
              spawnBounceSparks({ x, z });
            }
            const u = (p - 0.42) / 0.34;
            y = 0.12 + Math.sin(u * Math.PI) * 0.72;
          } else {
            if (!bounce2Done) {
              bounce2Done = true;
              spawnBounceSparks({ x, z });
            }
            const u = (p - 0.76) / 0.24;
            y = 0.12 + Math.sin(u * Math.PI) * 0.46;
          }
          pearlMesh.position.set(x, y, z);
          pearlHalo.position.set(x, y, z);
          const pulse = 1 + 0.25 * Math.sin(totalTime * 38.0);
          pearlHalo.scale.setScalar(0.34 * pulse);
        } else if (phase === 'burst') {
          const p = Math.min(1, phaseElapsed / burstMs);
          const ease = 1 - Math.pow(1 - p, 2.8);
          domeMesh.scale.setScalar(radius * (0.28 + 0.75 * ease));
          domeMat.uniforms.uTime.value = totalTime;
          domeMat.uniforms.uOpacity.value = 0.95 * (1 - p * 0.18);

          sealMesh.scale.setScalar(radius * (0.35 + 0.7 * ease));
          sealMat.uniforms.uTime.value = totalTime * 2.0;
          sealMat.uniforms.uOpacity.value = 0.9;

          boltMat.uniforms.uSeed.value = Math.floor(totalTime * 28.0);
          boltMat.uniforms.uOpacity.value = 0.95;
          if (blastVong) {
            blastVong.setProgress(p * 0.65);
            blastVong.setOpacity(1.0);
          }
        } else if (phase === 'fade') {
          const p = Math.min(1, phaseElapsed / fadeMs);
          const inv = 1 - p;
          domeMesh.scale.setScalar(radius * (1.03 + p * 0.12));
          domeMat.uniforms.uTime.value = totalTime;
          domeMat.uniforms.uOpacity.value = inv * inv * 0.78;
          sealMat.uniforms.uOpacity.value = inv * inv * 0.85;
          boltMat.uniforms.uSeed.value = Math.floor(totalTime * 24.0);
          boltMat.uniforms.uOpacity.value = inv * inv * 0.9;
          if (blastVong) {
            blastVong.setProgress(Math.min(1, 0.65 + p * 0.35));
            blastVong.setOpacity(inv);
          }
          if (p >= 1 && subEffects.every((e) => !e.isFinished || e.isFinished())) done = true;
        }

        for (let i = 0; i < subEffects.length; i++) subEffects[i].update(dt);
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(pearlMesh);
        scene.remove(pearlHalo);
        scene.remove(blastGroup);
        boltMesh.dispose();
        pearlMat.dispose();
        pearlHaloMat.dispose();
        domeMat.dispose();
        sealMat.dispose();
        boltMat.dispose();
        for (let i = 0; i < subEffects.length; i++) subEffects[i].dispose();
      },
    };
  },
};

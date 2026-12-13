// src/vfx/effects/ho_xam_vo.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createChemRongMesh } from './_khoi/chem_rong.js';

// Mau rieng cua Ho xam vo (trang xam + bui dat, khong dung mau tim hay palette nguoi choi)
const COLOR_CLAW_CORE = 0xf2f5f7;
const COLOR_CLAW_EDGE = 0xb8c4cc;
const COLOR_CLAW_TRAIL = 0x5a646e;
const COLOR_DUST = 0x9c8e7a;

const DUST_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const DUST_FRAG = [
  'varying vec2 vUv;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.15, 1.0, r), 1.6);',
  '  float alpha = soft * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(uColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedDustGeo = null;
let sharedDustMat = null;

function getDustGeo() {
  if (!sharedDustGeo) {
    sharedDustGeo = new THREE.PlaneGeometry(0.45, 0.45);
  }
  return sharedDustGeo;
}

function getDustMat() {
  if (!sharedDustMat) {
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_DUST) },
        uOpacity: { value: 0.34 }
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
  id: 'ho_xam_vo',
  budget: { low: 15, mid: 40, high: 80 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const scale = ctx.radius !== undefined ? ctx.radius : 1.0;
    const clawAngle = ctx.angle !== undefined ? ctx.angle : 90;
    const rangeRatio = (ctx.range !== undefined ? ctx.range : 1.2) / 1.2;

    const timing = ctx.timing || { charge: 50, burst: 150, fade: 200 };
    const tCharge = Math.max(10, timing.charge || 50) * 0.001;
    const tBurst = Math.max(20, timing.burst || 150) * 0.001;
    const tFade = Math.max(20, timing.fade || 200) * 0.001;
    const totalDur = tCharge + tBurst + tFade;

    const origin = ctx.origin ? ctx.origin.clone() : new THREE.Vector3();
    origin.y = 0;

    const dir = ctx.direction ? ctx.direction.clone() : new THREE.Vector3(0, 0, 1);
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }

    const right = new THREE.Vector3(-dir.z, 0, dir.x);
    const swing = ctx.swing === -1 ? -1 : 1;

    // Doi tam cung ve phia truoc 0.5 * scale, tach 3 vet theo ban kinh 0.85 / 1.15 / 1.45
    const clawCenter = origin.clone().addScaledVector(dir, 0.5 * scale);
    const clawHeight = 0.6 * scale;
    const clawSpecs = [
      { r: 0.85 * scale * rangeRatio, thick: 0.21 * scale },
      { r: 1.15 * scale * rangeRatio, thick: 0.24 * scale },
      { r: 1.45 * scale * rangeRatio, thick: 0.21 * scale }
    ];

    const clawPalette = {
      primary: new THREE.Color(COLOR_CLAW_EDGE),
      secondary: new THREE.Color(COLOR_CLAW_TRAIL),
      glow: new THREE.Color(COLOR_CLAW_CORE),
      dark: new THREE.Color(0x23282e),
    };
    const clawAngleRad = THREE.MathUtils.degToRad(clawAngle);
    const clawYaw = Math.atan2(dir.x, dir.z);
    const claws = [];
    for (let i = 0; i < clawSpecs.length; i++) {
      const cfg = clawSpecs[i];
      const cm = createChemRongMesh(scene, {
        angleRad: clawAngleRad,
        radius: cfg.r,
        width: cfg.thick * 1.15,
        swing: swing,
        taper: 0.62,
        palette: clawPalette,
        edgeBoost: 1.25,
        streakFreq: 16.0,
        additive: i === 1,
        renderOrder: 16 + i,
      });
      cm.mesh.position.set(clawCenter.x, clawCenter.y + clawHeight + (i - 1) * 0.05 * scale, clawCenter.z);
      cm.mesh.rotation.set(0, clawYaw, -0.14 * swing);
      cm.mesh.visible = true;
      claws.push(cm);
    }

    // He hat bui mem quay ve camera (NormalBlending, alpha 0.25..0.38, no to dan roi tan)
    const dustCount = quality === 'low' ? 15 : (quality === 'mid' ? 40 : 80);
    const dustMat = getDustMat().clone();
    const dustMesh = new THREE.InstancedMesh(getDustGeo(), dustMat, dustCount);
    dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    dustMesh.frustumCulled = false;
    dustMesh.renderOrder = 24;

    const dustParticles = [];
    const rearCenter = origin.clone().addScaledVector(dir, -1.1 * scale);

    for (let i = 0; i < dustCount; i++) {
      const isBurstDust = i >= Math.floor(dustCount * 0.55);
      const sideJitter = (Math.random() - 0.5) * 0.95 * scale;
      const backJitter = (Math.random() - 0.5) * 0.7 * scale;

      const startPos = isBurstDust
        ? origin.clone().addScaledVector(dir, (0.3 + Math.random() * 0.7) * scale).addScaledVector(right, sideJitter)
        : rearCenter.clone().addScaledVector(dir, backJitter).addScaledVector(right, sideJitter);

      const backSpeed = (1.2 + Math.random() * 1.9) * scale;
      const sideSpeed = (Math.random() - 0.5) * 1.2 * scale;
      const upSpeed = (0.45 + Math.random() * 0.95) * scale;

      const life = isBurstDust
        ? (tBurst + tFade) * (0.6 + Math.random() * 0.4)
        : totalDur * (0.55 + Math.random() * 0.4);

      dustParticles.push({
        x: startPos.x,
        y: 0.14 + Math.random() * 0.16 * scale,
        z: startPos.z,
        vx: -dir.x * backSpeed + right.x * sideSpeed,
        vy: upSpeed,
        vz: -dir.z * backSpeed + right.z * sideSpeed,
        roll: Math.random() * Math.PI * 2,
        vroll: (Math.random() - 0.5) * 2.2,
        baseScale: (0.7 + Math.random() * 0.85) * scale,
        age: 0,
        life: Math.max(0.08, life),
        active: !isBurstDust,
        isBurst: isBurstDust
      });

      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
    scene.add(dustMesh);

    let elapsed = 0;
    let burstTriggered = false;

    function activateBurstDust() {
      if (burstTriggered) return;
      burstTriggered = true;
      for (let i = 0; i < dustCount; i++) {
        if (dustParticles[i].isBurst) {
          dustParticles[i].active = true;
        }
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          activateBurstDust();
        }
      },

      update(dt) {
        elapsed += dt;

        const burstStart = tCharge;
        const burstEnd = tCharge + tBurst;
        const totalEnd = burstEnd + tFade;

        if (elapsed >= burstStart) {
          activateBurstDust();
          const pBurst = THREE.MathUtils.clamp((elapsed - burstStart) / tBurst, 0, 1);
          const pFade = elapsed > burstEnd
            ? THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1)
            : 0;

          const eased = 1.0 - Math.pow(1.0 - pBurst, 2.0);
          const inAlpha = THREE.MathUtils.smoothstep(pBurst, 0.0, 0.18);
          const fadeAlpha = 1.0 - THREE.MathUtils.smoothstep(pFade, 0.0, 1.0);
          const alpha = inAlpha * fadeAlpha;

          for (let i = 0; i < claws.length; i++) {
            const u = claws[i].uniforms;
            u.uTime.value = elapsed;
            u.uHead.value = eased * 1.14;
            u.uTail.value = pFade > 0 ? 0.15 + pFade * 1.05 : Math.max(0, (pBurst - 0.55) * 0.35);
            u.uErode.value = pFade * 1.08;
            u.uOpacity.value = alpha;
          }
        }

        const damp = Math.exp(-3.4 * dt);
        const globalFade = elapsed > burstEnd
          ? (1.0 - THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1))
          : 1.0;
        dustMat.uniforms.uOpacity.value = 0.34 * globalFade;

        for (let i = 0; i < dustCount; i++) {
          const pt = dustParticles[i];
          if (!pt.active) continue;
          pt.age += dt;
          const t = pt.age / pt.life;
          if (t >= 1.0) {
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            dustMesh.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          pt.vx *= damp;
          pt.vz *= damp;
          pt.vy -= 1.4 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.z += pt.vz * dt;
          if (pt.y < 0.08) {
            pt.y = 0.08;
            pt.vy = 0;
          }
          pt.roll += pt.vroll * dt;

          // Bui no to dan roi thu/tan o cuoi doi
          const expand = 0.45 + 1.15 * THREE.MathUtils.smoothstep(t, 0.0, 0.75);
          const shrinkOut = 1.0 - THREE.MathUtils.smoothstep(t, 0.75, 1.0);
          const s = pt.baseScale * expand * shrinkOut;

          _dummy.position.set(pt.x, pt.y, pt.z);
          faceFixedCamera(_dummy, pt.roll);
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          dustMesh.setMatrixAt(i, _dummy.matrix);
        }
        dustMesh.instanceMatrix.needsUpdate = true;

        if (elapsed >= totalEnd) {
          for (let i = 0; i < claws.length; i++) {
            claws[i].uniforms.uOpacity.value = 0;
          }
        }
      },

      isDone() {
        return false;
      },

      dispose() {
        for (let i = 0; i < claws.length; i++) {
          claws[i].dispose();
        }
        scene.remove(dustMesh);
        dustMat.dispose();
        dustMesh.dispose();
      }
    };
  }
};

// src/vfx/effects/ps_gt_t_attack.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  getPsGtGeos,
  SIMPLE_VERT,
  TIP_GLOW_FRAG,
  GROUND_DECAL_FRAG,
  METEOR_VERT,
  SPIKE_FRAG
} from '../shaders/ps_gt_shaders.js';

var UP_DIR = new THREE.Vector3(0, 1, 0);

export default {
  id: 'ps_gt_t_attack',
  budget: { low: 30, mid: 70, high: 150 },

  create: function (ctx) {
    var scene = ctx.scene;
    var pal = ctx.palette;
    var timing = ctx.timing;
    var sz = ctx.size || 1;
    var quality = ctx.quality || 'mid';
    var geos = getPsGtGeos();

    var chargeS = Math.max(0.05, (timing.charge || 230) * 0.001);
    var burstS = Math.max(0.05, (timing.burst || 250) * 0.001);
    var fadeS = Math.max(0.05, (timing.fade || 350) * 0.001);

    var root = new THREE.Group();
    scene.add(root);

    var disposables = [];
    var subEffects = [];

    // 1. Lo sang dau gay mau dat
    var tipMat = null;
    var tipMesh = null;
    if (ctx.tip) {
      tipMat = new THREE.ShaderMaterial({
        vertexShader: SIMPLE_VERT,
        fragmentShader: TIP_GLOW_FRAG,
        uniforms: {
          uPrimary: { value: pal.primary },
          uGlow: { value: pal.glow },
          uAlpha: { value: 0 },
          uTime: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      disposables.push(tipMat);
      tipMesh = new THREE.Mesh(geos.plane1, tipMat);
      tipMesh.scale.setScalar(0.75 * sz);
      tipMesh.position.copy(ctx.tip);
      faceFixedCamera(tipMesh, 0);
      root.add(tipMesh);
    }

    // 2. Vet nut tron duoi chan muc tieu
    var crackMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: GROUND_DECAL_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uDark: { value: pal.dark },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uMode: { value: 2.0 }
      },
      transparent: true,
      depthWrite: false
    });
    disposables.push(crackMat);
    var crackMesh = new THREE.Mesh(geos.plane1, crackMat);
    crackMesh.rotation.x = -Math.PI * 0.5;
    crackMesh.position.set(ctx.origin.x, 0.04, ctx.origin.z);
    crackMesh.scale.setScalar(0.1);
    crackMesh.renderOrder = 5;
    root.add(crackMesh);

    // 3. Gai da nhon troi cao (~1.95m), chan to de vuot han khoi lung quai
    var spikeH = 1.95 * sz;
    var spikeMat = new THREE.ShaderMaterial({
      vertexShader: METEOR_VERT,
      fragmentShader: SPIKE_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uDark: { value: pal.dark },
        uAlpha: { value: 1.0 }
      },
      transparent: true
    });
    disposables.push(spikeMat);
    var spikeMesh = new THREE.Mesh(geos.spikeGeo, spikeMat);
    var yaw = Math.atan2(ctx.direction.x, ctx.direction.z);
    spikeMesh.rotation.set(0.16, yaw, 0.07);
    spikeMesh.position.set(ctx.origin.x, -spikeH, ctx.origin.z);
    spikeMesh.scale.set(1.45 * sz, spikeH, 1.45 * sz);
    spikeMesh.visible = false;
    root.add(spikeMesh);

    // 4. Lo sang ngan o chan gai luc troi
    var flashMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: TIP_GLOW_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uTime: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    });
    disposables.push(flashMat);
    var flashMesh = new THREE.Mesh(geos.plane1, flashMat);
    flashMesh.renderOrder = 20;
    flashMesh.visible = false;
    root.add(flashMesh);

    var currentPhase = 'charge';
    var phaseTime = 0;
    var elapsed = 0;
    var done = false;
    var lockedPos = new THREE.Vector3().copy(ctx.origin);

    var chargeDustCount = quality === 'low' ? 8 : (quality === 'mid' ? 16 : 30);
    var chargeDust = createToeHat(scene, {
      origin: new THREE.Vector3(ctx.origin.x, 0.08, ctx.origin.z),
      direction: UP_DIR,
      count: chargeDustCount,
      spreadAngle: 55,
      verticalSpread: 25,
      speedMin: 0.6,
      speedMax: 1.6,
      gravity: 5,
      drag: 2.0,
      sizeMin: 0.05,
      sizeMax: 0.11,
      stretch: 1.0,
      lifeMin: chargeS * 0.6,
      lifeMax: chargeS * 1.1,
      coreColor: pal.primary,
      color: pal.secondary,
      spawnRadius: 0.35
    });
    subEffects.push(chargeDust);

    return {
      onPhase: function (phase) {
        currentPhase = phase;
        phaseTime = 0;
        if (phase === 'burst') {
          lockedPos.copy(ctx.origin);
          spikeMesh.visible = true;
          spikeMesh.position.set(lockedPos.x, -spikeH, lockedPos.z);
          crackMesh.position.set(lockedPos.x, 0.04, lockedPos.z);

          flashMesh.position.set(lockedPos.x, 0.4, lockedPos.z);
          flashMesh.scale.setScalar(1.9 * sz);
          faceFixedCamera(flashMesh, 0);
          flashMesh.visible = true;

          var burstRockCount = quality === 'low' ? 14 : (quality === 'mid' ? 34 : 80);
          var rocks = createToeHat(scene, {
            origin: new THREE.Vector3(lockedPos.x, 0.12, lockedPos.z),
            direction: UP_DIR,
            count: burstRockCount,
            spreadAngle: 60,
            verticalSpread: 32,
            speedMin: 2.6,
            speedMax: 5.6,
            gravity: 14,
            drag: 1.5,
            sizeMin: 0.07,
            sizeMax: 0.16,
            stretch: 1.2,
            lifeMin: burstS * 0.7,
            lifeMax: (burstS + fadeS) * 0.8,
            coreColor: pal.glow,
            color: pal.primary,
            spawnRadius: 0.3
          });
          subEffects.push(rocks);
        } else if (phase === 'fade') {
          if (tipMesh) tipMesh.visible = false;
          flashMesh.visible = false;
          var crumbleCount = quality === 'low' ? 8 : (quality === 'mid' ? 20 : 40);
          var crumble = createToeHat(scene, {
            origin: new THREE.Vector3(lockedPos.x, 0.8 * sz, lockedPos.z),
            direction: UP_DIR,
            count: crumbleCount,
            spreadAngle: 80,
            verticalSpread: 35,
            speedMin: 1.0,
            speedMax: 2.8,
            gravity: 11,
            drag: 2.0,
            sizeMin: 0.06,
            sizeMax: 0.13,
            stretch: 1.0,
            lifeMin: fadeS * 0.45,
            lifeMax: fadeS * 0.95,
            coreColor: pal.primary,
            color: pal.dark,
            spawnRadius: 0.25
          });
          subEffects.push(crumble);
        }
      },

      update: function (dt, phase) {
        if (done) return;
        elapsed += dt;
        phaseTime += dt;

        if (tipMesh && ctx.tip) {
          tipMesh.position.copy(ctx.tip);
          faceFixedCamera(tipMesh, elapsed * 1.5);
          tipMat.uniforms.uTime.value = elapsed;
        }

        if (currentPhase === 'charge') {
          var p = Math.min(1, phaseTime / chargeS);
          var ease = 1 - Math.pow(1 - p, 2);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.sin(p * Math.PI * 0.85) * 0.9;

          crackMesh.position.set(ctx.origin.x, 0.04, ctx.origin.z);
          crackMesh.scale.setScalar((0.45 + 0.95 * ease) * sz);
          crackMat.uniforms.uAlpha.value = ease * 0.82;
          crackMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'burst') {
          var bp = Math.min(1, phaseTime / burstS);
          var pop = Math.min(1, bp * 3.8);
          var easeOut = 1 - Math.pow(1 - pop, 3);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 3.5) * 0.7;

          spikeMesh.position.set(lockedPos.x, -spikeH * (1 - easeOut) - 0.05, lockedPos.z);

          flashMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 2.5) * 0.9;
          flashMesh.scale.setScalar((1.9 + bp * 0.8) * sz);
          flashMat.uniforms.uTime.value = elapsed;

          crackMesh.scale.setScalar((1.4 + 0.2 * easeOut) * sz);
          crackMat.uniforms.uAlpha.value = 0.88;
        } else if (currentPhase === 'fade') {
          var fp = Math.min(1, phaseTime / fadeS);
          var inv = 1 - fp;

          spikeMesh.position.set(lockedPos.x, -0.05 - fp * spikeH * 0.95, lockedPos.z);
          spikeMat.uniforms.uAlpha.value = inv;
          crackMat.uniforms.uAlpha.value = inv * inv * 0.8;

          if (fp >= 1) done = true;
        }

        for (var i = 0; i < subEffects.length; i++) {
          subEffects[i].update(dt);
        }
      },

      isDone: function () {
        return done;
      },

      dispose: function () {
        for (var i = 0; i < subEffects.length; i++) {
          subEffects[i].dispose();
        }
        subEffects.length = 0;
        for (var j = 0; j < disposables.length; j++) {
          disposables[j].dispose();
        }
        disposables.length = 0;
        scene.remove(root);
      }
    };
  }
};

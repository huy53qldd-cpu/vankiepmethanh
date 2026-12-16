// src/vfx/effects/ps_gt_t_attack3.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createSongChan } from './_khoi/song_chan.js';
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
var ZERO_DIR = new THREE.Vector3(0, 0, 1);

export default {
  id: 'ps_gt_t_attack3',
  budget: { low: 50, mid: 120, high: 260 },

  create: function (ctx) {
    var scene = ctx.scene;
    var pal = ctx.palette;
    var timing = ctx.timing;
    var sz = ctx.size || 1.25;
    var quality = ctx.quality || 'mid';
    var geos = getPsGtGeos();

    var chargeS = Math.max(0.05, (timing.charge || 370) * 0.001);
    var burstS = Math.max(0.05, (timing.burst || 250) * 0.001);
    var fadeS = Math.max(0.05, (timing.fade || 500) * 0.001);

    var root = new THREE.Group();
    scene.add(root);

    var disposables = [];
    var subEffects = [];

    // 1. Lo sang dau gay manh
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
      tipMesh.scale.setScalar(1.1 * sz);
      tipMesh.position.copy(ctx.tip);
      faceFixedCamera(tipMesh, 0);
      root.add(tipMesh);
    }

    // 2. Vet nut lon duoi chan muc tieu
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

    // 3. Cum gai: 1 gai lon giua (~2.0m) + 4-5 gai nho quanh vong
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

    var spikeGroup = new THREE.Group();
    spikeGroup.visible = false;
    root.add(spikeGroup);

    var spikes = [];

    // Gai lon o giua
    var mainSpike = new THREE.Mesh(geos.spikeGeo, spikeMat);
    mainSpike.scale.set(1.45, 2.0, 1.45);
    mainSpike.rotation.set(0.1, 0.4, -0.06);
    spikeGroup.add(mainSpike);
    spikes.push({ mesh: mainSpike, ox: 0, oz: 0, h: 2.0, delay: 0.0 });

    // 4-5 gai nho thanh vong quanh muc tieu
    var ringCount = quality === 'low' ? 4 : 5;
    for (var s = 0; s < ringCount; s++) {
      var ang = (s / ringCount) * Math.PI * 2 + 0.3;
      var dist = 0.65;
      var h = 0.95 + (s % 2) * 0.25;
      var sub = new THREE.Mesh(geos.spikeGeo, spikeMat);
      sub.scale.set(0.85, h, 0.85);
      sub.rotation.set(Math.cos(ang) * 0.32, ang, -Math.sin(ang) * 0.32);
      spikeGroup.add(sub);
      spikes.push({
        mesh: sub,
        ox: Math.sin(ang) * dist,
        oz: Math.cos(ang) * dist,
        h: h,
        delay: 0.08 + s * 0.03
      });
    }

    var currentPhase = 'charge';
    var phaseTime = 0;
    var elapsed = 0;
    var done = false;
    var lockedPos = new THREE.Vector3().copy(ctx.origin);
    var burstSong = null;

    // Tong hat: low 48/50, mid 116/120, high 254/260
    var chargeDustCount = quality === 'low' ? 8 : (quality === 'mid' ? 16 : 34);
    var chargeDust = createToeHat(scene, {
      origin: new THREE.Vector3(ctx.origin.x, 0.08, ctx.origin.z),
      direction: UP_DIR,
      count: chargeDustCount,
      spreadAngle: 65,
      verticalSpread: 28,
      speedMin: 0.8,
      speedMax: 2.0,
      gravity: 5,
      drag: 1.8,
      sizeMin: 0.06,
      sizeMax: 0.13,
      stretch: 1.0,
      lifeMin: chargeS * 0.6,
      lifeMax: chargeS * 1.1,
      coreColor: pal.primary,
      color: pal.secondary,
      spawnRadius: 0.55
    });
    subEffects.push(chargeDust);

    return {
      onPhase: function (phase) {
        currentPhase = phase;
        phaseTime = 0;
        if (phase === 'burst') {
          lockedPos.copy(ctx.origin);
          spikeGroup.position.set(lockedPos.x, 0, lockedPos.z);
          spikeGroup.visible = true;
          crackMesh.position.set(lockedPos.x, 0.04, lockedPos.z);

          var songCount = quality === 'low' ? 10 : (quality === 'mid' ? 20 : 40);
          burstSong = createSongChan(scene, {
            origin: new THREE.Vector3(lockedPos.x, 0.05, lockedPos.z),
            direction: ZERO_DIR,
            angle: 360,
            maxRadius: 1.8,
            waveHeight: 0.38,
            waveCount: quality === 'low' ? 1 : 2,
            maxParticles: songCount,
            quality: quality,
            yOffset: 0.05,
            debrisMode: 'up',
            debrisShape: 'rock',
            edgeLine: 1.0,
            particleLife: (burstS + fadeS) * 0.75,
            waveColor: pal.primary,
            additive: false
          });
          subEffects.push(burstSong);

          var burstRockCount = quality === 'low' ? 20 : (quality === 'mid' ? 52 : 120);
          var rocks = createToeHat(scene, {
            origin: new THREE.Vector3(lockedPos.x, 0.12, lockedPos.z),
            direction: UP_DIR,
            count: burstRockCount,
            spreadAngle: 70,
            verticalSpread: 35,
            speedMin: 2.8,
            speedMax: 6.4,
            gravity: 14,
            drag: 1.5,
            sizeMin: 0.07,
            sizeMax: 0.17,
            stretch: 1.25,
            lifeMin: burstS * 0.7,
            lifeMax: (burstS + fadeS) * 0.85,
            coreColor: pal.primary,
            color: pal.secondary,
            spawnRadius: 0.5
          });
          subEffects.push(rocks);

          return { shake: 0.2 };
        } else if (phase === 'fade') {
          if (tipMesh) tipMesh.visible = false;
          var crumbleCount = quality === 'low' ? 10 : (quality === 'mid' ? 28 : 60);
          var crumble = createToeHat(scene, {
            origin: new THREE.Vector3(lockedPos.x, 0.75, lockedPos.z),
            direction: UP_DIR,
            count: crumbleCount,
            spreadAngle: 85,
            verticalSpread: 35,
            speedMin: 1.2,
            speedMax: 3.2,
            gravity: 11,
            drag: 1.9,
            sizeMin: 0.06,
            sizeMax: 0.14,
            stretch: 1.0,
            lifeMin: fadeS * 0.45,
            lifeMax: fadeS * 0.95,
            coreColor: pal.primary,
            color: pal.dark,
            spawnRadius: 0.55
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
          faceFixedCamera(tipMesh, elapsed * 1.8);
          tipMat.uniforms.uTime.value = elapsed;
        }

        if (currentPhase === 'charge') {
          var p = Math.min(1, phaseTime / chargeS);
          var ease = 1 - Math.pow(1 - p, 2);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.sin(p * Math.PI * 0.85) * 1.0;

          crackMesh.position.set(ctx.origin.x, 0.04, ctx.origin.z);
          crackMesh.scale.setScalar((0.5 + 1.5 * ease) * sz);
          crackMat.uniforms.uAlpha.value = ease * 0.82;
          crackMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'burst') {
          var bp = Math.min(1, phaseTime / burstS);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 3.0) * 0.8;

          for (var i = 0; i < spikes.length; i++) {
            var sp = spikes[i];
            var localP = Math.max(0, Math.min(1, (bp - sp.delay) * 4.0));
            var easeOut = 1 - Math.pow(1 - localP, 3);
            sp.mesh.position.set(sp.ox, -sp.h * (1 - easeOut) - 0.08, sp.oz);
          }

          crackMesh.scale.setScalar((2.0 + 0.2 * bp) * sz);
          crackMat.uniforms.uAlpha.value = 0.9;
          if (burstSong) {
            burstSong.setProgress(bp * 0.65);
            burstSong.setOpacity(0.95);
          }
        } else if (currentPhase === 'fade') {
          var fp = Math.min(1, phaseTime / fadeS);
          var inv = 1 - fp;

          for (var j = 0; j < spikes.length; j++) {
            var sp2 = spikes[j];
            sp2.mesh.position.set(sp2.ox, -0.08 - fp * sp2.h * 0.95, sp2.oz);
          }
          spikeMat.uniforms.uAlpha.value = inv;
          crackMat.uniforms.uAlpha.value = inv * inv * 0.8;
          if (burstSong) {
            burstSong.setProgress(Math.min(1, 0.65 + fp * 0.35));
            burstSong.setOpacity(inv * 0.9);
          }

          if (fp >= 1) done = true;
        }

        for (var k = 0; k < subEffects.length; k++) {
          subEffects[k].update(dt);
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

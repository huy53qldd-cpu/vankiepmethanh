// src/vfx/effects/ps_gt_attack3.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';
import { createSongChan } from './_khoi/song_chan.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  getPsGtGeos,
  elementToIndex,
  SIMPLE_VERT,
  TIP_GLOW_FRAG,
  IMPACT_RING_FRAG,
  PORTAL_FRAG,
  GROUND_DECAL_FRAG,
  METEOR_VERT,
  METEOR_FRAG,
  TRAIL_FRAG
} from '../shaders/ps_gt_shaders.js';

var UP_VEC = new THREE.Vector3(0, 1, 0);
var BACK_DIR = new THREE.Vector3();
var IMPACT_DIR = new THREE.Vector3(0, 1, 0);
var ZERO_DIR = new THREE.Vector3(0, 0, 1);

export default {
  id: 'ps_gt_attack3',
  budget: { low: 50, mid: 120, high: 260 },

  create: function (ctx) {
    var scene = ctx.scene;
    var pal = ctx.palette;
    var timing = ctx.timing;
    var sz = ctx.size || 1.25;
    var quality = ctx.quality || 'mid';
    var elIdx = elementToIndex(ctx.element);
    var geos = getPsGtGeos();

    var chargeS = Math.max(0.05, (timing.charge || 370) * 0.001);
    var burstS = Math.max(0.05, (timing.burst || 300) * 0.001);
    var fadeS = Math.max(0.05, (timing.fade || 500) * 0.001);

    var root = new THREE.Group();
    scene.add(root);

    var disposables = [];
    var subEffects = [];

    // 1. Lo sang dau gay manh hon nhip 1-2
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
      tipMesh.scale.setScalar(1.15 * sz);
      tipMesh.position.copy(ctx.tip);
      faceFixedCamera(tipMesh, 0);
      root.add(tipMesh);
    }

    // 2. Vong hoa van trong dong Dong Son lon tren troi
    var portalMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: PORTAL_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uPattern: { value: 1.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    disposables.push(portalMat);
    var portalMesh = new THREE.Mesh(geos.plane1, portalMat);
    portalMesh.position.copy(ctx.origin);
    portalMesh.lookAt(
      ctx.origin.x + ctx.direction.x,
      ctx.origin.y + ctx.direction.y,
      ctx.origin.z + ctx.direction.z
    );
    portalMesh.scale.setScalar(0.01);
    root.add(portalMesh);

    // 3. Thien thach lon (~1.6x) + duoi day va dai
    var meteorGroup = new THREE.Group();
    meteorGroup.position.copy(ctx.origin);
    root.add(meteorGroup);

    var meteorMat = new THREE.ShaderMaterial({
      vertexShader: METEOR_VERT,
      fragmentShader: METEOR_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uDark: { value: pal.dark },
        uElement: { value: elIdx },
        uAlpha: { value: 1.0 },
        uTime: { value: 0 }
      },
      transparent: true
    });
    disposables.push(meteorMat);
    var meteorMesh = new THREE.Mesh(geos.meteorGeo, meteorMat);
    meteorMesh.scale.setScalar(0.01);
    meteorGroup.add(meteorMesh);

    var trailMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: TRAIL_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uElement: { value: elIdx }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    disposables.push(trailMat);
    var trailMesh = new THREE.Mesh(geos.trailConeGeo, trailMat);
    BACK_DIR.copy(ctx.direction).negate().normalize();
    trailMesh.quaternion.setFromUnitVectors(UP_VEC, BACK_DIR);
    trailMesh.scale.set(1.65 * sz, 3.6 * sz, 1.65 * sz);
    trailMesh.visible = false;
    meteorGroup.add(trailMesh);

    // 4. Vong ngam & vet no co vien sang tren dat
    var groundMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: GROUND_DECAL_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uDark: { value: pal.dark },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uMode: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false
    });
    disposables.push(groundMat);
    var groundMesh = new THREE.Mesh(geos.plane1, groundMat);
    groundMesh.rotation.x = -Math.PI * 0.5;
    groundMesh.position.set(ctx.targetPoint.x, 0.04, ctx.targetPoint.z);
    groundMesh.scale.setScalar(2.0 * sz);
    groundMesh.renderOrder = 5;
    root.add(groundMesh);

    // 5. Vong song chan kep toa rong ~2m tren mat dat
    var ringMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: IMPACT_RING_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uProgress: { value: 0 },
        uDouble: { value: 1.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    disposables.push(ringMat);
    var ringMesh = new THREE.Mesh(geos.plane1, ringMat);
    ringMesh.rotation.x = -Math.PI * 0.5;
    ringMesh.renderOrder = 10;
    ringMesh.visible = false;
    root.add(ringMesh);

    // 6. Chop sang lon khi cham dat (khong bi than quai che)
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
    var impactSpawned = false;
    var impactVong = null;
    var impactSong = null;

    function spawnImpact() {
      if (impactSpawned) return;
      impactSpawned = true;

      var impactPos = new THREE.Vector3(ctx.targetPoint.x, 0.06, ctx.targetPoint.z);
      // Tong hat: low 48/50, mid 116/120, high 250/260
      var vongCount = quality === 'low' ? 16 : (quality === 'mid' ? 40 : 85);
      var songCount = quality === 'low' ? 10 : (quality === 'mid' ? 20 : 40);
      var debrisCount = quality === 'low' ? 22 : (quality === 'mid' ? 56 : 125);

      impactVong = createVongNo(scene, {
        origin: impactPos,
        radius: 2.1,
        color: pal.primary,
        coreColor: pal.glow,
        rayCount: quality === 'low' ? 6 : 12,
        flashSize: 2.0,
        ground: true,
        maxParticles: vongCount,
        particleLife: fadeS * 0.85,
        gravity: 9,
        quality: quality
      });
      subEffects.push(impactVong);

      impactSong = createSongChan(scene, {
        origin: impactPos,
        direction: ZERO_DIR,
        angle: 360,
        maxRadius: 2.2,
        waveHeight: 0.55,
        waveCount: quality === 'low' ? 1 : 2,
        maxParticles: songCount,
        quality: quality,
        yOffset: 0.08,
        debrisMode: 'up',
        debrisShape: 'rock',
        edgeLine: 1.0,
        particleLife: fadeS * 0.8,
        waveColor: pal.primary,
        additive: true
      });
      subEffects.push(impactSong);

      var debris = createToeHat(scene, {
        origin: new THREE.Vector3(impactPos.x, 0.35, impactPos.z),
        direction: IMPACT_DIR,
        count: debrisCount,
        spreadAngle: 75,
        verticalSpread: 42,
        speedMin: 3.0,
        speedMax: 7.4,
        gravity: 13,
        drag: 1.6,
        sizeMin: 0.09,
        sizeMax: 0.2,
        stretch: ctx.element === 'kim' ? 2.6 : (ctx.element === 'thuy' ? 2.0 : 1.45),
        lifeMin: fadeS * 0.45,
        lifeMax: fadeS * 0.95,
        coreColor: pal.glow,
        color: pal.primary,
        spawnRadius: 0.45
      });
      subEffects.push(debris);

      flashMesh.position.set(impactPos.x, 0.95, impactPos.z);
      flashMesh.scale.setScalar(3.6);
      faceFixedCamera(flashMesh, 0);
      flashMesh.visible = true;

      ringMesh.position.set(impactPos.x, 0.09, impactPos.z);
      ringMesh.scale.setScalar(4.4);
      ringMesh.visible = true;

      groundMat.uniforms.uMode.value = 1.0;
      groundMesh.position.set(impactPos.x, 0.04, impactPos.z);
      groundMesh.scale.setScalar(3.4);
    }

    return {
      onPhase: function (phase) {
        currentPhase = phase;
        phaseTime = 0;
        if (phase === 'burst') {
          trailMesh.visible = true;
        } else if (phase === 'fade') {
          meteorGroup.visible = false;
          portalMesh.visible = false;
          if (tipMesh) tipMesh.visible = false;
          spawnImpact();
          return { shake: 0.25 };
        }
      },

      update: function (dt, phase) {
        if (done) return;
        elapsed += dt;
        phaseTime += dt;

        if (tipMesh && ctx.tip) {
          tipMesh.position.copy(ctx.tip);
          faceFixedCamera(tipMesh, elapsed * 2.0);
          tipMat.uniforms.uTime.value = elapsed;
        }

        if (currentPhase === 'charge') {
          var p = Math.min(1, phaseTime / chargeS);
          var ease = 1 - Math.pow(1 - p, 2);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.sin(p * Math.PI * 0.85) * 1.0;

          portalMesh.position.copy(ctx.origin);
          portalMesh.scale.setScalar((0.5 + 1.9 * ease) * sz);
          portalMat.uniforms.uAlpha.value = ease * 0.92;
          portalMat.uniforms.uTime.value = elapsed;

          meteorGroup.position.copy(ctx.origin);
          meteorMesh.scale.setScalar((0.15 + 1.45 * ease) * sz);
          meteorMesh.rotation.y += dt * 3.2;
          meteorMat.uniforms.uTime.value = elapsed;

          groundMesh.position.set(ctx.targetPoint.x, 0.04, ctx.targetPoint.z);
          groundMesh.scale.setScalar((2.3 - 0.35 * ease) * sz);
          groundMat.uniforms.uAlpha.value = ease * 0.58;
          groundMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'burst') {
          var bp = Math.min(1, phaseTime / burstS);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 3.0) * 0.8;

          portalMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 2.2) * 0.8;
          portalMat.uniforms.uTime.value = elapsed;

          meteorGroup.position.copy(ctx.origin);
          meteorMesh.scale.setScalar(1.6 * sz);
          meteorMesh.rotation.x += dt * 8.0;
          meteorMesh.rotation.y += dt * 6.0;
          meteorMat.uniforms.uTime.value = elapsed;

          trailMat.uniforms.uAlpha.value = 0.92;
          trailMat.uniforms.uTime.value = elapsed;

          groundMesh.position.set(ctx.targetPoint.x, 0.04, ctx.targetPoint.z);
          groundMesh.scale.setScalar((1.95 - 0.25 * bp) * sz);
          groundMat.uniforms.uAlpha.value = 0.62 * (1 - bp * 0.25);
          groundMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'fade') {
          var fp = Math.min(1, phaseTime / fadeS);
          var inv = 1 - fp;

          flashMat.uniforms.uAlpha.value = Math.max(0, 1 - fp * 2.4) * 1.0;
          flashMesh.scale.setScalar(3.6 + fp * 2.0);
          flashMat.uniforms.uTime.value = elapsed;

          var ringP = Math.min(1, fp * 1.25);
          ringMat.uniforms.uProgress.value = 1 - Math.pow(1 - ringP, 2);
          ringMat.uniforms.uAlpha.value = Math.max(0, 1 - ringP) * 1.0;

          groundMat.uniforms.uAlpha.value = inv * 0.9;
          if (impactVong) {
            impactVong.setProgress(fp);
            impactVong.setOpacity(inv);
          }
          if (impactSong) {
            impactSong.setProgress(fp);
            impactSong.setOpacity(inv);
          }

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

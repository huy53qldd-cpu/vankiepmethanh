// src/vfx/effects/ps_gt_attack.js
import * as THREE from 'three';
import { createToeHat } from './_khoi/toe_hat.js';
import { createVongNo } from './_khoi/vong_no.js';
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

export default {
  id: 'ps_gt_attack',
  budget: { low: 30, mid: 70, high: 160 },

  create: function (ctx) {
    var scene = ctx.scene;
    var pal = ctx.palette;
    var timing = ctx.timing;
    var sz = ctx.size || 1;
    var quality = ctx.quality || 'mid';
    var elIdx = elementToIndex(ctx.element);
    var geos = getPsGtGeos();

    var chargeS = Math.max(0.05, (timing.charge || 230) * 0.001);
    var burstS = Math.max(0.05, (timing.burst || 300) * 0.001);
    var fadeS = Math.max(0.05, (timing.fade || 350) * 0.001);

    var root = new THREE.Group();
    scene.add(root);

    var disposables = [];
    var subEffects = [];

    // 1. Lo sang dau gay (bo neu ctx.tip == null)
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

    // 2. Vang xoan tren troi tai ctx.origin
    var portalMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: PORTAL_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
        uPattern: { value: 0.0 }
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

    // 3. Dau thien thach + duoi vet sang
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
    trailMesh.scale.set(sz, 2.5 * sz, sz);
    trailMesh.visible = false;
    meteorGroup.add(trailMesh);

    // 4. Vong ngam & vet chay/nut co vien sang tren dat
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
    groundMesh.scale.setScalar(1.35 * sz);
    groundMesh.renderOrder = 5;
    root.add(groundMesh);

    // 5. Vong sang toa rong tren dat khi cham (vuot ra ngoai than quai)
    var ringMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: IMPACT_RING_FRAG,
      uniforms: {
        uPrimary: { value: pal.primary },
        uSecondary: { value: pal.secondary },
        uGlow: { value: pal.glow },
        uAlpha: { value: 0 },
        uProgress: { value: 0 },
        uDouble: { value: 0.0 }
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

    // 6. Chop sang khi cham dat (khong bi than quai che)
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

    function spawnImpact() {
      if (impactSpawned) return;
      impactSpawned = true;

      var impactPos = new THREE.Vector3(ctx.targetPoint.x, 0.06, ctx.targetPoint.z);
      var vongCount = quality === 'low' ? 14 : (quality === 'mid' ? 30 : 65);
      var debrisCount = quality === 'low' ? 16 : (quality === 'mid' ? 40 : 95);

      impactVong = createVongNo(scene, {
        origin: impactPos,
        radius: 1.3 * sz,
        color: pal.primary,
        coreColor: pal.glow,
        rayCount: quality === 'low' ? 6 : 8,
        flashSize: 1.4 * sz,
        ground: true,
        maxParticles: vongCount,
        particleLife: fadeS * 0.85,
        gravity: 8,
        quality: quality
      });
      subEffects.push(impactVong);

      var debris = createToeHat(scene, {
        origin: new THREE.Vector3(impactPos.x, 0.3, impactPos.z),
        direction: IMPACT_DIR,
        count: debrisCount,
        spreadAngle: 72,
        verticalSpread: 38,
        speedMin: 2.6,
        speedMax: 6.0,
        gravity: 12,
        drag: 1.7,
        sizeMin: 0.07,
        sizeMax: 0.16,
        stretch: ctx.element === 'kim' ? 2.4 : (ctx.element === 'thuy' ? 1.8 : 1.35),
        lifeMin: fadeS * 0.45,
        lifeMax: fadeS * 0.95,
        coreColor: pal.glow,
        color: pal.primary,
        spawnRadius: 0.3
      });
      subEffects.push(debris);

      flashMesh.position.set(impactPos.x, 0.75, impactPos.z);
      flashMesh.scale.setScalar(2.4 * sz);
      faceFixedCamera(flashMesh, 0);
      flashMesh.visible = true;

      ringMesh.position.set(impactPos.x, 0.08, impactPos.z);
      ringMesh.scale.setScalar(2.6 * sz);
      ringMesh.visible = true;

      groundMat.uniforms.uMode.value = 1.0;
      groundMesh.position.set(impactPos.x, 0.04, impactPos.z);
      groundMesh.scale.setScalar(2.2 * sz);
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
          return { shake: 0.1 };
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

          portalMesh.position.copy(ctx.origin);
          portalMesh.scale.setScalar((0.3 + 0.95 * ease) * sz);
          portalMat.uniforms.uAlpha.value = ease * 0.85;
          portalMat.uniforms.uTime.value = elapsed;

          meteorGroup.position.copy(ctx.origin);
          meteorMesh.scale.setScalar((0.1 + 0.9 * ease) * sz);
          meteorMesh.rotation.y += dt * 4.0;
          meteorMat.uniforms.uTime.value = elapsed;

          groundMesh.position.set(ctx.targetPoint.x, 0.04, ctx.targetPoint.z);
          groundMesh.scale.setScalar((1.5 - 0.25 * ease) * sz);
          groundMat.uniforms.uAlpha.value = ease * 0.5;
          groundMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'burst') {
          var bp = Math.min(1, phaseTime / burstS);

          if (tipMat) tipMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 3.5) * 0.7;

          portalMat.uniforms.uAlpha.value = Math.max(0, 1 - bp * 2.5) * 0.7;
          portalMat.uniforms.uTime.value = elapsed;

          meteorGroup.position.copy(ctx.origin);
          meteorMesh.scale.setScalar(1.0 * sz);
          meteorMesh.rotation.x += dt * 9.0;
          meteorMesh.rotation.y += dt * 7.0;
          meteorMat.uniforms.uTime.value = elapsed;

          trailMat.uniforms.uAlpha.value = 0.85;
          trailMat.uniforms.uTime.value = elapsed;

          groundMesh.position.set(ctx.targetPoint.x, 0.04, ctx.targetPoint.z);
          groundMesh.scale.setScalar((1.25 - 0.2 * bp) * sz);
          groundMat.uniforms.uAlpha.value = 0.55 * (1 - bp * 0.3);
          groundMat.uniforms.uTime.value = elapsed;
        } else if (currentPhase === 'fade') {
          var fp = Math.min(1, phaseTime / fadeS);
          var inv = 1 - fp;

          flashMat.uniforms.uAlpha.value = Math.max(0, 1 - fp * 2.6) * 0.95;
          flashMesh.scale.setScalar((2.4 + fp * 1.4) * sz);
          flashMat.uniforms.uTime.value = elapsed;

          var ringP = Math.min(1, fp * 1.35);
          ringMat.uniforms.uProgress.value = 1 - Math.pow(1 - ringP, 2);
          ringMat.uniforms.uAlpha.value = Math.max(0, 1 - ringP) * 0.95;

          groundMat.uniforms.uAlpha.value = inv * 0.85;
          if (impactVong) {
            impactVong.setProgress(fp);
            impactVong.setOpacity(inv);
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

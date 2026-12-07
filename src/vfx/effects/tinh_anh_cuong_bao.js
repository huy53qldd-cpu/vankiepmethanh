// src/vfx/effects/tinh_anh_cuong_bao.js
// Hao quang tinh anh Cuong bao: khoi do sam tren lung/hong + luoi lua khi do lien mach + 2 mat do

import * as THREE from 'three';
import { createKhiThan } from './_khoi/khi_than.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  AURA_FLAME_VERT,
  AURA_FLAME_FRAG,
  EYE_GLOW_VERT,
  EYE_GLOW_FRAG
} from '../shaders/tinh_anh_shaders.js';

const COLOR_SMOKE_DARK = 0x8a0f14;
const COLOR_SMOKE_CORE = 0xd42a1e;
const COLOR_FLAME_OUTER = 0xa81016;
const COLOR_FLAME_CORE = 0xff4526;
const COLOR_SPARK_MAIN = 0xff3b1f;
const COLOR_SPARK_CORE = 0xffd296;
const COLOR_EYE_MAIN = 0xff1e1e;
const COLOR_EYE_CORE = 0xfff0d4;

let sharedFlameGeo = null;
let sharedFlameMat = null;
let sharedEyeGeo = null;
let sharedEyeMat = null;

function getSharedFlameGeo() {
  if (!sharedFlameGeo) {
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.translate(0, 0.5, 0);
    sharedFlameGeo = geo;
  }
  return sharedFlameGeo;
}

function getSharedFlameMat() {
  if (!sharedFlameMat) {
    sharedFlameMat = new THREE.ShaderMaterial({
      vertexShader: AURA_FLAME_VERT,
      fragmentShader: AURA_FLAME_FRAG,
      uniforms: {
        uOuterColor: { value: new THREE.Color(COLOR_FLAME_OUTER) },
        uCoreColor: { value: new THREE.Color(COLOR_FLAME_CORE) },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uSeed: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedFlameMat;
}

function getSharedEyeGeo() {
  if (!sharedEyeGeo) {
    sharedEyeGeo = new THREE.PlaneGeometry(0.48, 0.3);
  }
  return sharedEyeGeo;
}

function getSharedEyeMat() {
  if (!sharedEyeMat) {
    sharedEyeMat = new THREE.ShaderMaterial({
      vertexShader: EYE_GLOW_VERT,
      fragmentShader: EYE_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_EYE_MAIN) },
        uCoreColor: { value: new THREE.Color(COLOR_EYE_CORE) },
        uOpacity: { value: 0 },
        uPulse: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedEyeMat;
}

export default {
  id: 'tinh_anh_cuong_bao',
  budget: { low: 15, mid: 40, high: 100 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 0.9;
    const height = ctx.range || 1.65;
    const scale = radius / 0.9;
    const timing = ctx.timing || { charge: 300, burst: 1000, fade: 400 };

    const smokeCount = quality === 'low' ? 9 : (quality === 'mid' ? 24 : 60);
    const sparkCount = quality === 'low' ? 4 : (quality === 'mid' ? 14 : 38);
    const flameCount = quality === 'low' ? 1 : 2;

    const smoke = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: radius,
      height: height,
      lengthBack: 1.05 * scale,
      lengthFront: 1.48 * scale,
      halfWidth: 0.62 * scale,
      yStartMin: 1.4 * scale,
      yStartMax: 1.62 * scale,
      color: COLOR_SMOKE_DARK,
      coreColor: COLOR_SMOKE_CORE,
      maxParticles: smokeCount,
      mode: 'smoke',
      riseSpeed: 1.35 * scale,
      particleSize: 0.68 * scale,
      opacity: 0.78,
      minLife: 0.7,
      maxLife: 1.1
    });

    const sparks = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: radius,
      height: height,
      lengthBack: 1.0 * scale,
      lengthFront: 1.45 * scale,
      halfWidth: 0.6 * scale,
      yStartMin: 1.35 * scale,
      yStartMax: 1.6 * scale,
      color: COLOR_SPARK_MAIN,
      coreColor: COLOR_SPARK_CORE,
      maxParticles: sparkCount,
      mode: 'glow',
      riseSpeed: 1.85 * scale,
      particleSize: 0.24 * scale,
      opacity: 0.95,
      minLife: 0.55,
      maxLife: 0.9
    });

    const flameGeo = getSharedFlameGeo();
    const flames = [];
    for (let i = 0; i < flameCount; i++) {
      const fMat = getSharedFlameMat().clone();
      fMat.uniforms.uSeed.value = i * 0.47 + 0.13;
      const fMesh = new THREE.Mesh(flameGeo, fMat);
      const w = (i === 0 ? 1.75 : 1.45) * scale;
      const h = (i === 0 ? 0.9 : 0.78) * scale;
      fMesh.scale.set(w, h, 1);
      fMesh.renderOrder = 27;
      faceFixedCamera(fMesh, 0);
      scene.add(fMesh);
      flames.push({
        mesh: fMesh,
        mat: fMat,
        fwdOffset: (flameCount === 1 ? 0.15 : (i === 0 ? 0.42 : -0.36)) * scale,
        yOffset: (i === 0 ? 1.38 : 1.35) * scale
      });
    }

    const eyeMat = getSharedEyeMat().clone();
    const eyeGeo = getSharedEyeGeo();
    const eyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeRight = new THREE.Mesh(eyeGeo, eyeMat);
    eyeLeft.scale.setScalar(scale);
    eyeRight.scale.setScalar(scale);
    eyeLeft.renderOrder = 30;
    eyeRight.renderOrder = 30;
    faceFixedCamera(eyeLeft, 0);
    faceFixedCamera(eyeRight, 0);
    scene.add(eyeLeft);
    scene.add(eyeRight);

    const tmpFwd = new THREE.Vector3(0, 0, 1);
    const tmpRight = new THREE.Vector3(1, 0, 0);

    let currentPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let loopClock = 0;
    let burstCount = 0;
    let pulseBoost = 0;
    let done = false;
    let disposed = false;

    function readAxes() {
      if (ctx.direction) {
        tmpFwd.set(ctx.direction.x, 0, ctx.direction.z);
        if (tmpFwd.lengthSq() > 0.0001) {
          tmpFwd.normalize();
        } else {
          tmpFwd.set(0, 0, 1);
        }
      }
      tmpRight.set(-tmpFwd.z, 0, tmpFwd.x);
    }

    function updateFlamesAndEyes(env, breath) {
      readAxes();
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;

      const flameOpacity = env * (0.68 + 0.2 * breath + pulseBoost * 0.25);
      for (let i = 0; i < flames.length; i++) {
        const fl = flames[i];
        fl.mesh.position.set(
          ox + tmpFwd.x * fl.fwdOffset,
          oy + fl.yOffset,
          oz + tmpFwd.z * fl.fwdOffset
        );
        fl.mat.uniforms.uTime.value = loopClock;
        fl.mat.uniforms.uOpacity.value = Math.min(1, flameOpacity);
      }

      const eyeFwd = 1.68 * scale;
      const eyeY = 1.43 * scale;
      const eyeHalfSep = 0.2 * scale;

      eyeLeft.position.set(
        ox + tmpFwd.x * eyeFwd - tmpRight.x * eyeHalfSep,
        oy + eyeY,
        oz + tmpFwd.z * eyeFwd - tmpRight.z * eyeHalfSep
      );
      eyeRight.position.set(
        ox + tmpFwd.x * eyeFwd + tmpRight.x * eyeHalfSep,
        oy + eyeY,
        oz + tmpFwd.z * eyeFwd + tmpRight.z * eyeHalfSep
      );

      eyeMat.uniforms.uOpacity.value = env * 0.98;
      eyeMat.uniforms.uPulse.value = breath;
    }

    function onPhase(phase) {
      if (phase === 'charge') {
        currentPhase = 'charge';
        chargeElapsed = 0;
      } else if (phase === 'burst') {
        currentPhase = 'burst';
        burstCount += 1;
        if (burstCount >= 2) {
          smoke.pulse();
          sparks.pulse();
          pulseBoost = 1.0;
        }
      } else if (phase === 'fade') {
        currentPhase = 'fade';
        fadeElapsed = 0;
      }
      return undefined;
    }

    function update(dt) {
      if (disposed || done) return;
      const safeDt = Math.min(dt, 0.1);
      loopClock = (loopClock + safeDt) % 628.318;
      if (pulseBoost > 0) {
        pulseBoost = Math.max(0, pulseBoost - safeDt * 3.0);
      }

      const chargeSec = Math.max(0.05, (timing.charge || 300) / 1000);
      const fadeSec = Math.max(0.05, (timing.fade || 400) / 1000);

      let env = 1;
      if (currentPhase === 'charge') {
        chargeElapsed += safeDt;
        env = Math.min(1, chargeElapsed / chargeSec);
      } else if (currentPhase === 'fade') {
        fadeElapsed += safeDt;
        env = Math.max(0, 1 - fadeElapsed / fadeSec);
        if (fadeElapsed >= fadeSec) {
          done = true;
        }
      }

      const breath = 0.5 + 0.5 * Math.sin(loopClock * 2.1);
      const intensity = env * (0.85 + 0.15 * breath);

      smoke.setIntensity(intensity);
      sparks.setIntensity(intensity);
      smoke.update(safeDt);
      sparks.update(safeDt);
      updateFlamesAndEyes(env, breath);
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      smoke.dispose();
      sparks.dispose();
      for (let i = 0; i < flames.length; i++) {
        scene.remove(flames[i].mesh);
        flames[i].mat.dispose();
      }
      scene.remove(eyeLeft);
      scene.remove(eyeRight);
      eyeMat.dispose();
    }

    return {
      update,
      onPhase,
      isDone,
      dispose
    };
  }
};

// src/vfx/effects/tinh_anh_tach_doi.js
// Hao quang tinh anh Tach doi: 2 bong ho xanh ngoc co vien manh + mat ngoc + khoi khi_than + tach tan khi release

import * as THREE from 'three';
import { createKhiThan } from './_khoi/khi_than.js';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import {
  BOX_CLONE_VERT,
  BOX_CLONE_DEPTH_FRAG,
  BOX_CLONE_FRAG,
  EYE_GLOW_VERT,
  EYE_GLOW_FRAG,
  SPLIT_SLASH_VERT,
  SPLIT_SLASH_FRAG,
  KHI_THAN_VERT,
  KHI_THAN_GLOW_FRAG
} from '../shaders/tinh_anh_shaders.js';

const COLOR_CLONE_BASE = 0x2fbfae;
const COLOR_CLONE_TOP = 0x9ff5e0;
const COLOR_CLONE_EDGE = 0xc8fff0;
const COLOR_SMOKE_MAIN = 0x1f7f74;
const COLOR_SMOKE_CORE = 0x7fe8d4;
const COLOR_EYE_MAIN = 0x4ef5d6;
const COLOR_EYE_CORE = 0xeafffb;
const COLOR_SLASH_MAIN = 0xa6fff9;
const COLOR_SLASH_CORE = 0xffffff;

let sharedTigerBoxGeo = null;
let sharedDepthMat = null;
let sharedBoxCloneMat = null;
let sharedEyeGeo = null;
let sharedEyeMat = null;
let sharedSlashGeo = null;
let sharedSlashMat = null;
let sharedQuadGeo = null;
let sharedSparkMat = null;

function mergeBoxGeos(geos) {
  let totalVerts = 0;
  const nonIndexed = [];
  for (let i = 0; i < geos.length; i++) {
    const g = geos[i].index ? geos[i].toNonIndexed() : geos[i];
    totalVerts += g.attributes.position.count;
    nonIndexed.push(g);
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  let pOff = 0;
  let uOff = 0;

  for (let i = 0; i < nonIndexed.length; i++) {
    const g = nonIndexed[i];
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv.array;
    pos.set(p, pOff);
    norm.set(n, pOff);
    uvs.set(u, uOff);
    pOff += p.length;
    uOff += u.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return merged;
}

function getSharedTigerBoxGeo() {
  if (!sharedTigerBoxGeo) {
    // 2 Huyễn Ảnh Song Linh Đông Sơn thanh thoát (vòng trận pháp ngọc bích + tháp linh hồn 6 cạnh mở rỗng, tuyệt đối không dùng hộp vuông!)
    const parts = [];

    const baseRing = new THREE.TorusGeometry(0.42, 0.038, 6, 18);
    baseRing.rotateX(Math.PI * 0.5);
    baseRing.translate(0, 0.12, 0);
    parts.push(baseRing);

    const midRing = new THREE.TorusGeometry(0.32, 0.028, 6, 16);
    midRing.rotateX(Math.PI * 0.5);
    midRing.rotateZ(0.28);
    midRing.translate(0, 0.72, 0);
    parts.push(midRing);

    const mantle = new THREE.CylinderGeometry(0.11, 0.34, 1.18, 6, 1, true);
    mantle.translate(0, 0.68, 0);
    parts.push(mantle);

    const spire = new THREE.ConeGeometry(0.16, 0.46, 6);
    spire.translate(0, 1.42, 0);
    parts.push(spire);

    sharedTigerBoxGeo = mergeBoxGeos(parts);
  }
  return sharedTigerBoxGeo;
}

function getSharedDepthMat() {
  if (!sharedDepthMat) {
    sharedDepthMat = new THREE.ShaderMaterial({
      vertexShader: BOX_CLONE_VERT,
      fragmentShader: BOX_CLONE_DEPTH_FRAG,
      colorWrite: false,
      depthWrite: true,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
      side: THREE.FrontSide
    });
  }
  return sharedDepthMat;
}

function getSharedBoxCloneMat() {
  if (!sharedBoxCloneMat) {
    sharedBoxCloneMat = new THREE.ShaderMaterial({
      vertexShader: BOX_CLONE_VERT,
      fragmentShader: BOX_CLONE_FRAG,
      uniforms: {
        uBaseColor: { value: new THREE.Color(COLOR_CLONE_BASE) },
        uTopColor: { value: new THREE.Color(COLOR_CLONE_TOP) },
        uEdgeColor: { value: new THREE.Color(COLOR_CLONE_EDGE) },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uFlash: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      depthFunc: THREE.LessEqualDepth,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide
    });
  }
  return sharedBoxCloneMat;
}

function getSharedEyeGeo() {
  if (!sharedEyeGeo) {
    sharedEyeGeo = new THREE.PlaneGeometry(0.36, 0.22);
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
        uPulse: { value: 0.5 }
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

function getSharedSlashGeo() {
  if (!sharedSlashGeo) {
    sharedSlashGeo = new THREE.PlaneGeometry(4.2, 2.8);
  }
  return sharedSlashGeo;
}

function getSharedSlashMat() {
  if (!sharedSlashMat) {
    sharedSlashMat = new THREE.ShaderMaterial({
      vertexShader: SPLIT_SLASH_VERT,
      fragmentShader: SPLIT_SLASH_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_SLASH_MAIN) },
        uCoreColor: { value: new THREE.Color(COLOR_SLASH_CORE) },
        uProgress: { value: 0 },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedSlashMat;
}

function getSharedQuadGeo() {
  if (!sharedQuadGeo) {
    sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedQuadGeo;
}

function getSharedSparkMat() {
  if (!sharedSparkMat) {
    sharedSparkMat = new THREE.ShaderMaterial({
      vertexShader: KHI_THAN_VERT,
      fragmentShader: KHI_THAN_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_CLONE_TOP) },
        uCoreColor: { value: new THREE.Color(COLOR_SLASH_CORE) },
        uOpacity: { value: 0.92 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedSparkMat;
}

export default {
  id: 'tinh_anh_tach_doi',
  budget: { low: 15, mid: 40, high: 100 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 0.9;
    const height = ctx.range || 1.65;
    const scale = radius / 0.9;
    const cloneScale = 0.97 * scale;
    const timing = ctx.timing || { charge: 300, burst: 1000, fade: 400 };

    const smokeCount = quality === 'low' ? 6 : (quality === 'mid' ? 14 : 30);
    const sparkCount = quality === 'low' ? 9 : (quality === 'mid' ? 26 : 70);

    const smoke = createKhiThan(scene, {
      origin: ctx.origin,
      direction: ctx.direction,
      radius: radius,
      height: height,
      lengthBack: 1.05 * scale,
      lengthFront: 1.5 * scale,
      halfWidth: 0.95 * radius,
      yStartMin: 0.8 * scale,
      yStartMax: 1.45 * scale,
      color: COLOR_SMOKE_MAIN,
      coreColor: COLOR_SMOKE_CORE,
      maxParticles: smokeCount,
      mode: 'smoke',
      riseSpeed: 1.0 * scale,
      particleSize: 0.8 * scale,
      opacity: 0.22,
      minLife: 0.7,
      maxLife: 1.15
    });

    const tigerGeo = getSharedTigerBoxGeo();
    const depthMat = getSharedDepthMat();
    const cloneMatL = getSharedBoxCloneMat().clone();
    const cloneMatR = getSharedBoxCloneMat().clone();

    const cloneL = new THREE.Group();
    const depthL = new THREE.Mesh(tigerGeo, depthMat);
    const bodyL = new THREE.Mesh(tigerGeo, cloneMatL);
    depthL.renderOrder = 22;
    bodyL.renderOrder = 23;
    cloneL.add(depthL);
    cloneL.add(bodyL);
    cloneL.scale.setScalar(cloneScale);
    scene.add(cloneL);

    const cloneR = new THREE.Group();
    const depthR = new THREE.Mesh(tigerGeo, depthMat);
    const bodyR = new THREE.Mesh(tigerGeo, cloneMatR);
    depthR.renderOrder = 22;
    bodyR.renderOrder = 23;
    cloneR.add(depthR);
    cloneR.add(bodyR);
    cloneR.scale.setScalar(cloneScale);
    scene.add(cloneR);

    const eyeGeo = getSharedEyeGeo();
    const eyeMatL = getSharedEyeMat().clone();
    const eyeMatR = getSharedEyeMat().clone();
    const eyesL = [new THREE.Mesh(eyeGeo, eyeMatL), new THREE.Mesh(eyeGeo, eyeMatL)];
    const eyesR = [new THREE.Mesh(eyeGeo, eyeMatR), new THREE.Mesh(eyeGeo, eyeMatR)];
    for (let i = 0; i < 2; i++) {
      eyesL[i].scale.setScalar(cloneScale);
      eyesL[i].renderOrder = 27;
      faceFixedCamera(eyesL[i], 0);
      scene.add(eyesL[i]);

      eyesR[i].scale.setScalar(cloneScale);
      eyesR[i].renderOrder = 27;
      faceFixedCamera(eyesR[i], 0);
      scene.add(eyesR[i]);
    }

    const slashMat = getSharedSlashMat().clone();
    const slashMesh = new THREE.Mesh(getSharedSlashGeo(), slashMat);
    slashMesh.scale.setScalar(scale);
    slashMesh.visible = false;
    slashMesh.renderOrder = 30;
    scene.add(slashMesh);

    const sparkGeo = getSharedQuadGeo().clone();
    const sparkAlpha = new Float32Array(sparkCount);
    const sparkSeed = new Float32Array(sparkCount);
    const sparkAlphaAttr = new THREE.InstancedBufferAttribute(sparkAlpha, 1);
    const sparkSeedAttr = new THREE.InstancedBufferAttribute(sparkSeed, 1);
    sparkGeo.setAttribute('aAlpha', sparkAlphaAttr);
    sparkGeo.setAttribute('aSeed', sparkSeedAttr);

    const sparkMat = getSharedSparkMat().clone();
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparkMesh.frustumCulled = false;
    sparkMesh.visible = false;
    sparkMesh.renderOrder = 29;
    scene.add(sparkMesh);

    const spx = new Float32Array(sparkCount);
    const spy = new Float32Array(sparkCount);
    const spz = new Float32Array(sparkCount);
    const svx = new Float32Array(sparkCount);
    const svy = new Float32Array(sparkCount);
    const svz = new Float32Array(sparkCount);
    const sSize = new Float32Array(sparkCount);

    for (let i = 0; i < sparkCount; i++) {
      sparkAlpha[i] = 0;
      sparkSeed[i] = Math.random();
    }
    sparkAlphaAttr.needsUpdate = true;
    sparkSeedAttr.needsUpdate = true;

    const tmpFwd = new THREE.Vector3(0, 0, 1);
    const tmpRight = new THREE.Vector3(1, 0, 0);
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();
    const tmpMat = new THREE.Matrix4();
    const idQuat = new THREE.Quaternion();

    let currentPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let loopClock = 0;
    let burstCount = 0;
    let splitActive = false;
    let splitWithSlash = false;
    let splitElapsed = 0;
    let splitDuration = 0.5;
    let lastOffsetL = 0.75 * radius;
    let lastOffsetR = 0.75 * radius;
    let splitStartL = 0.75 * radius;
    let splitStartR = 0.75 * radius;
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

    function triggerDissolveSplit(withSlash) {
      splitActive = true;
      splitWithSlash = withSlash;
      splitElapsed = 0;
      const fadeSec = Math.max(0.05, (timing.fade || 400) / 1000);
      splitDuration = Math.max(0.5, fadeSec);
      splitStartL = lastOffsetL;
      splitStartR = lastOffsetR;
      smoke.pulse();
      readAxes();

      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;

      for (let i = 0; i < sparkCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const baseOff = side < 0 ? splitStartL : splitStartR;
        const along = (Math.random() * 2.2 - 0.85) * scale;
        const h = (0.4 + Math.random() * 1.2) * scale;
        spx[i] = ox + tmpFwd.x * along + tmpRight.x * (side * baseOff);
        spy[i] = oy + h;
        spz[i] = oz + tmpFwd.z * along + tmpRight.z * (side * baseOff);

        const outSpd = (1.6 + Math.random() * 2.2) * radius * side;
        svx[i] = tmpRight.x * outSpd + (Math.random() - 0.5) * 0.5;
        svy[i] = (0.55 + Math.random() * 1.35) * scale;
        svz[i] = tmpRight.z * outSpd + (Math.random() - 0.5) * 0.5;
        sSize[i] = (0.28 + Math.random() * 0.32) * scale;
      }
    }

    function onPhase(phase) {
      if (phase === 'charge') {
        currentPhase = 'charge';
        chargeElapsed = 0;
      } else if (phase === 'burst') {
        currentPhase = 'burst';
        burstCount += 1;
        if (burstCount >= 2) {
          triggerDissolveSplit(true);
          return { shake: 0.15 };
        }
      } else if (phase === 'fade') {
        currentPhase = 'fade';
        fadeElapsed = 0;
        if (!splitActive) {
          triggerDissolveSplit(false);
        }
      }
      return undefined;
    }

    function updateCloneEyes(ox, oy, oz, offL, offR, alphaL, alphaR, pulse) {
      const eyeFwd = 0.14 * cloneScale;
      const eyeY = 1.18 * cloneScale;
      const eyeHalfSep = 0.11 * cloneScale;

      const lx = ox - tmpRight.x * offL + tmpFwd.x * eyeFwd;
      const lz = oz - tmpRight.z * offL + tmpFwd.z * eyeFwd;
      eyesL[0].position.set(lx - tmpRight.x * eyeHalfSep, oy + eyeY, lz - tmpRight.z * eyeHalfSep);
      eyesL[1].position.set(lx + tmpRight.x * eyeHalfSep, oy + eyeY, lz + tmpRight.z * eyeHalfSep);
      const showL = alphaL > 0.01;
      eyesL[0].visible = showL;
      eyesL[1].visible = showL;
      eyeMatL.uniforms.uOpacity.value = alphaL * 0.9;
      eyeMatL.uniforms.uPulse.value = pulse;

      const rx = ox + tmpRight.x * offR + tmpFwd.x * eyeFwd;
      const rz = oz + tmpRight.z * offR + tmpFwd.z * eyeFwd;
      eyesR[0].position.set(rx - tmpRight.x * eyeHalfSep, oy + eyeY, rz - tmpRight.z * eyeHalfSep);
      eyesR[1].position.set(rx + tmpRight.x * eyeHalfSep, oy + eyeY, rz + tmpRight.z * eyeHalfSep);
      const showR = alphaR > 0.01;
      eyesR[0].visible = showR;
      eyesR[1].visible = showR;
      eyeMatR.uniforms.uOpacity.value = alphaR * 0.9;
      eyeMatR.uniforms.uPulse.value = pulse;
    }

    function update(dt) {
      if (disposed || done) return;
      const safeDt = Math.min(dt, 0.1);
      loopClock = (loopClock + safeDt) % 628.318;

      const chargeSec = Math.max(0.05, (timing.charge || 300) / 1000);
      const fadeSec = Math.max(0.05, (timing.fade || 400) / 1000);

      let env = 1;
      if (currentPhase === 'charge') {
        chargeElapsed += safeDt;
        env = Math.min(1, chargeElapsed / chargeSec);
      } else if (currentPhase === 'fade') {
        fadeElapsed += safeDt;
        env = Math.max(0, 1 - fadeElapsed / fadeSec);
        if (fadeElapsed >= fadeSec && (!splitActive || splitElapsed >= splitDuration)) {
          done = true;
        }
      }

      readAxes();
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;
      const yaw = Math.atan2(tmpFwd.x, tmpFwd.z);

      const omega = (Math.PI * 2) / 1.2;
      let offsetL = (0.75 + 0.2 * Math.sin(loopClock * omega)) * radius;
      let offsetR = (0.75 + 0.2 * Math.sin(loopClock * omega + Math.PI)) * radius;
      let alphaL = env;
      let alphaR = env;
      let flash = 0;

      if (splitActive) {
        splitElapsed += safeDt;
        const p = Math.min(1, splitElapsed / splitDuration);
        const easeOut = 1 - (1 - p) * (1 - p);
        const targetOff = 1.2 * radius;
        offsetL = splitStartL + (targetOff - splitStartL) * easeOut;
        offsetR = splitStartR + (targetOff - splitStartR) * easeOut;

        const fadeP = currentPhase === 'fade' ? Math.min(1, fadeElapsed / fadeSec) : p;
        const dissolveAlpha = 0.7 * (1 - fadeP);
        alphaL = dissolveAlpha;
        alphaR = dissolveAlpha;
        flash = (1 - p) * 0.8;

        if (splitWithSlash && p < 0.85) {
          slashMesh.visible = true;
          slashMesh.position.set(
            ox + tmpFwd.x * 0.2 * scale,
            oy + 1.15 * scale,
            oz + tmpFwd.z * 0.2 * scale
          );
          slashMesh.rotation.set(0, yaw + Math.PI * 0.5, 0);
          slashMat.uniforms.uProgress.value = Math.min(1, p * 1.6);
          slashMat.uniforms.uOpacity.value = Math.sin((p / 0.85) * Math.PI) * 0.95;
        } else {
          slashMesh.visible = false;
        }

        sparkMesh.visible = true;
        const sa = 1 - p;
        for (let i = 0; i < sparkCount; i++) {
          spx[i] += svx[i] * safeDt;
          spy[i] += svy[i] * safeDt;
          spz[i] += svz[i] * safeDt;
          sparkAlpha[i] = sa;
          tmpPos.set(spx[i], spy[i], spz[i]);
          const sz = sSize[i] * (0.85 + p * 0.55);
          tmpScale.set(sz, sz, 1);
          tmpMat.compose(tmpPos, idQuat, tmpScale);
          sparkMesh.setMatrixAt(i, tmpMat);
        }
        sparkAlphaAttr.needsUpdate = true;
        sparkMesh.instanceMatrix.needsUpdate = true;

        if (splitElapsed >= splitDuration) {
          splitActive = false;
          slashMesh.visible = false;
          sparkMesh.visible = false;
          if (currentPhase === 'fade' && fadeElapsed >= fadeSec) {
            done = true;
          }
        }
      } else {
        slashMesh.visible = false;
        sparkMesh.visible = false;
      }

      lastOffsetL = offsetL;
      lastOffsetR = offsetR;

      const showL = alphaL > 0.01;
      const showR = alphaR > 0.01;
      cloneL.visible = showL;
      cloneR.visible = showR;

      cloneL.position.set(ox - tmpRight.x * offsetL, oy, oz - tmpRight.z * offsetL);
      cloneL.rotation.set(0, yaw, 0);
      cloneMatL.uniforms.uTime.value = loopClock;
      cloneMatL.uniforms.uOpacity.value = alphaL;
      cloneMatL.uniforms.uFlash.value = flash;

      cloneR.position.set(ox + tmpRight.x * offsetR, oy, oz + tmpRight.z * offsetR);
      cloneR.rotation.set(0, yaw, 0);
      cloneMatR.uniforms.uTime.value = loopClock + 1.7;
      cloneMatR.uniforms.uOpacity.value = alphaR;
      cloneMatR.uniforms.uFlash.value = flash;

      const pulse = 0.5 + 0.5 * Math.sin(loopClock * 3.0);
      updateCloneEyes(ox, oy, oz, offsetL, offsetR, alphaL, alphaR, pulse);

      smoke.setIntensity(splitActive ? Math.max(alphaL, alphaR) : env);
      smoke.update(safeDt);
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      smoke.dispose();
      scene.remove(cloneL);
      scene.remove(cloneR);
      for (let i = 0; i < 2; i++) {
        scene.remove(eyesL[i]);
        scene.remove(eyesR[i]);
      }
      scene.remove(slashMesh);
      scene.remove(sparkMesh); sparkMesh.dispose();
      cloneMatL.dispose();
      cloneMatR.dispose();
      eyeMatL.dispose();
      eyeMatR.dispose();
      slashMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
    }

    return {
      update,
      onPhase,
      isDone,
      dispose
    };
  }
};

// src/vfx/effects/tinh_anh_phan_don.js
// Hao quang tinh anh Phan don: gai thep bac moc tren mat hop lung/hong + vo bac nhe + chop bat tia

import * as THREE from 'three';
import {
  SPIKE_VERT,
  SPIKE_FRAG,
  SHELL_GLOW_VERT,
  SHELL_GLOW_FRAG,
  KHI_THAN_VERT,
  KHI_THAN_GLOW_FRAG
} from '../shaders/tinh_anh_shaders.js';

const COLOR_STEEL_DARK = 0x566474;
const COLOR_STEEL_MID = 0xa8bacb;
const COLOR_STEEL_LIGHT = 0xf0f8ff;
const COLOR_FLASH_WHITE = 0xffffff;
const COLOR_SHELL_MAIN = 0xbcd4eb;
const COLOR_SHELL_RIM = 0xeef7ff;
const COLOR_SPARK_MAIN = 0xcce4ff;
const COLOR_SPARK_CORE = 0xffffff;

let sharedSpikeGeo = null;
let sharedSpikeMat = null;
let sharedShellGeo = null;
let sharedShellMat = null;
let sharedSparkGeo = null;
let sharedSparkMat = null;

function getSharedSpikeGeo() {
  if (!sharedSpikeGeo) {
    const geo = new THREE.ConeGeometry(0.092, 1.0, 5, 1, false);
    geo.translate(0, 0.5, 0);
    sharedSpikeGeo = geo;
  }
  return sharedSpikeGeo;
}

function getSharedSpikeMat() {
  if (!sharedSpikeMat) {
    sharedSpikeMat = new THREE.ShaderMaterial({
      vertexShader: SPIKE_VERT,
      fragmentShader: SPIKE_FRAG,
      uniforms: {
        uDarkColor: { value: new THREE.Color(COLOR_STEEL_DARK) },
        uMidColor: { value: new THREE.Color(COLOR_STEEL_MID) },
        uLightColor: { value: new THREE.Color(COLOR_STEEL_LIGHT) },
        uFlashColor: { value: new THREE.Color(COLOR_FLASH_WHITE) },
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uFlash: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedSpikeMat;
}

function getSharedShellGeo() {
  if (!sharedShellGeo) {
    const geo = new THREE.BoxGeometry(1.14, 0.96, 2.2);
    geo.translate(0, 0.975, 0);
    sharedShellGeo = geo;
  }
  return sharedShellGeo;
}

function getSharedShellMat() {
  if (!sharedShellMat) {
    sharedShellMat = new THREE.ShaderMaterial({
      vertexShader: SHELL_GLOW_VERT,
      fragmentShader: SHELL_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_SHELL_MAIN) },
        uRimColor: { value: new THREE.Color(COLOR_SHELL_RIM) },
        uOpacity: { value: 0 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide
    });
  }
  return sharedShellMat;
}

function getSharedSparkGeo() {
  if (!sharedSparkGeo) {
    sharedSparkGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedSparkGeo;
}

function getSharedSparkMat() {
  if (!sharedSparkMat) {
    sharedSparkMat = new THREE.ShaderMaterial({
      vertexShader: KHI_THAN_VERT,
      fragmentShader: KHI_THAN_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_SPARK_MAIN) },
        uCoreColor: { value: new THREE.Color(COLOR_SPARK_CORE) },
        uOpacity: { value: 0.95 }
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

function buildSpikeLayout(count, scale) {
  const list = [];
  const spineCount = Math.max(4, Math.round(count * 0.28));
  const edgePairCount = Math.max(3, Math.round(count * 0.22));
  const flankTotal = Math.max(2, count - spineCount - edgePairCount * 2);
  const flankPerSide = Math.max(1, Math.floor(flankTotal / 2));

  for (let i = 0; i < spineCount; i++) {
    const t = spineCount === 1 ? 0.5 : i / (spineCount - 1);
    const z = (-0.92 + t * 1.84) * scale;
    const len = (0.56 + (i % 2) * 0.12) * scale;
    list.push({
      localF: z,
      localR: 0,
      localY: 1.4 * scale,
      outF: (t - 0.5) * 0.22,
      outR: 0,
      outY: 1.0,
      len: len,
      thick: (0.95 + (i % 3) * 0.08) * scale
    });
  }

  for (let i = 0; i < edgePairCount; i++) {
    const t = edgePairCount === 1 ? 0.5 : i / (edgePairCount - 1);
    const z = (-0.88 + t * 1.76) * scale;
    const len = (0.48 + ((i + 1) % 2) * 0.14) * scale;
    for (let s = -1; s <= 1; s += 2) {
      list.push({
        localF: z,
        localR: s * 0.48 * scale,
        localY: 1.38 * scale,
        outF: (t - 0.5) * 0.18,
        outR: s * 0.52,
        outY: 0.85,
        len: len,
        thick: (0.92 + (i % 2) * 0.1) * scale
      });
    }
  }

  for (let i = 0; i < flankPerSide; i++) {
    const t = flankPerSide === 1 ? 0.5 : i / (flankPerSide - 1);
    const z = (-0.85 + t * 1.7) * scale;
    const y = (0.76 + (i % 2) * 0.36) * scale;
    const len = (0.46 + (i % 3) * 0.08) * scale;
    for (let s = -1; s <= 1; s += 2) {
      list.push({
        localF: z,
        localR: s * 0.52 * scale,
        localY: y,
        outF: (t - 0.5) * 0.15,
        outR: s * 0.86,
        outY: 0.52,
        len: len,
        thick: (0.88 + (i % 2) * 0.12) * scale
      });
    }
  }

  while (list.length > count) {
    list.pop();
  }
  while (list.length < count) {
    const idx = list.length;
    const s = idx % 2 === 0 ? 1 : -1;
    list.push({
      localF: 0,
      localR: s * 0.52 * scale,
      localY: 1.05 * scale,
      outF: 0,
      outR: s * 0.85,
      outY: 0.55,
      len: 0.54 * scale,
      thick: 0.95 * scale
    });
  }
  return list;
}

export default {
  id: 'tinh_anh_phan_don',
  budget: { low: 15, mid: 40, high: 100 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 0.9;
    const scale = radius / 0.9;
    const timing = ctx.timing || { charge: 300, burst: 1000, fade: 400 };

    const spikeCount = quality === 'low' ? 14 : (quality === 'mid' ? 22 : 32);
    const sparkCount = quality === 'low' ? 10 : (quality === 'mid' ? 24 : 50);

    const spikeData = buildSpikeLayout(spikeCount, scale);
    const spikeGeo = getSharedSpikeGeo().clone();
    const aPhase = new Float32Array(spikeCount);
    for (let i = 0; i < spikeCount; i++) {
      aPhase[i] = i / spikeCount;
    }
    spikeGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 1));

    const spikeMat = getSharedSpikeMat().clone();
    const spikeMesh = new THREE.InstancedMesh(spikeGeo, spikeMat, spikeCount);
    spikeMesh.frustumCulled = false;
    spikeMesh.renderOrder = 26;
    scene.add(spikeMesh);

    const shellMat = getSharedShellMat().clone();
    const shellMesh = new THREE.Mesh(getSharedShellGeo(), shellMat);
    shellMesh.scale.setScalar(scale);
    shellMesh.renderOrder = 24;
    scene.add(shellMesh);

    const sparkGeo = getSharedSparkGeo().clone();
    const sparkAlpha = new Float32Array(sparkCount);
    const sparkSeed = new Float32Array(sparkCount);
    const sparkAlphaAttr = new THREE.InstancedBufferAttribute(sparkAlpha, 1);
    const sparkSeedAttr = new THREE.InstancedBufferAttribute(sparkSeed, 1);
    sparkGeo.setAttribute('aAlpha', sparkAlphaAttr);
    sparkGeo.setAttribute('aSeed', sparkSeedAttr);

    const sparkMat = getSharedSparkMat().clone();
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparkMesh.frustumCulled = false;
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
    const tmpUp = new THREE.Vector3(0, 1, 0);
    const tmpDir = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpMat = new THREE.Matrix4();
    const idQuat = new THREE.Quaternion();

    let currentPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let loopClock = 0;
    let burstCount = 0;
    let eventTimer = 0;
    const eventDuration = 0.25;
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

    function triggerReflectEvent() {
      eventTimer = eventDuration;
      readAxes();
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;

      for (let i = 0; i < sparkCount; i++) {
        const sp = spikeData[i % spikeCount];
        tmpDir.set(
          tmpFwd.x * sp.outF + tmpRight.x * sp.outR,
          sp.outY,
          tmpFwd.z * sp.outF + tmpRight.z * sp.outR
        ).normalize();

        spx[i] = ox + tmpFwd.x * sp.localF + tmpRight.x * sp.localR + tmpDir.x * sp.len;
        spy[i] = oy + sp.localY + tmpDir.y * sp.len;
        spz[i] = oz + tmpFwd.z * sp.localF + tmpRight.z * sp.localR + tmpDir.z * sp.len;

        const spd = (4.2 + Math.random() * 3.5) * scale;
        svx[i] = (tmpDir.x + (Math.random() - 0.5) * 0.45) * spd;
        svy[i] = (tmpDir.y + Math.random() * 0.35) * spd;
        svz[i] = (tmpDir.z + (Math.random() - 0.5) * 0.45) * spd;
        sSize[i] = (0.16 + Math.random() * 0.14) * scale;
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
          triggerReflectEvent();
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

      let eventNorm = 0;
      if (eventTimer > 0) {
        eventTimer = Math.max(0, eventTimer - safeDt);
        const p = 1 - eventTimer / eventDuration;
        eventNorm = p < 0.25 ? (p / 0.25) : (1 - (p - 0.25) / 0.75);
      }

      const lenMult = (0.35 + 0.65 * env) * (1.0 + 0.3 * eventNorm);
      readAxes();
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;
      const yaw = Math.atan2(tmpFwd.x, tmpFwd.z);

      shellMesh.position.set(ox, oy, oz);
      shellMesh.rotation.set(0, yaw, 0);
      shellMat.uniforms.uOpacity.value = env * (0.22 + eventNorm * 0.38);

      for (let i = 0; i < spikeCount; i++) {
        const sp = spikeData[i];
        tmpPos.set(
          ox + tmpFwd.x * sp.localF + tmpRight.x * sp.localR,
          oy + sp.localY,
          oz + tmpFwd.z * sp.localF + tmpRight.z * sp.localR
        );
        tmpDir.set(
          tmpFwd.x * sp.outF + tmpRight.x * sp.outR,
          sp.outY,
          tmpFwd.z * sp.outF + tmpRight.z * sp.outR
        ).normalize();
        tmpQuat.setFromUnitVectors(tmpUp, tmpDir);
        tmpScale.set(sp.thick, sp.len * lenMult, sp.thick);
        tmpMat.compose(tmpPos, tmpQuat, tmpScale);
        spikeMesh.setMatrixAt(i, tmpMat);
      }
      spikeMesh.instanceMatrix.needsUpdate = true;

      spikeMat.uniforms.uTime.value = loopClock;
      spikeMat.uniforms.uOpacity.value = env * 0.92;
      spikeMat.uniforms.uFlash.value = eventNorm;

      if (eventTimer > 0) {
        const p = 1 - eventTimer / eventDuration;
        const a = (1 - p) * env;
        for (let i = 0; i < sparkCount; i++) {
          spx[i] += svx[i] * safeDt;
          spy[i] += svy[i] * safeDt;
          spz[i] += svz[i] * safeDt;
          svy[i] -= 5.5 * safeDt;
          sparkAlpha[i] = a;
          tmpPos.set(spx[i], spy[i], spz[i]);
          const sz = sSize[i] * (1 - p * 0.45);
          tmpScale.set(sz, sz, 1);
          tmpMat.compose(tmpPos, idQuat, tmpScale);
          sparkMesh.setMatrixAt(i, tmpMat);
        }
        sparkAlphaAttr.needsUpdate = true;
        sparkMesh.instanceMatrix.needsUpdate = true;
        sparkMesh.visible = true;
      } else {
        sparkMesh.visible = false;
      }
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(spikeMesh); spikeMesh.dispose();
      scene.remove(shellMesh);
      scene.remove(sparkMesh); sparkMesh.dispose();
      spikeGeo.dispose();
      spikeMat.dispose();
      shellMat.dispose();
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

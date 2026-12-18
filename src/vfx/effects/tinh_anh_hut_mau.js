// src/vfx/effects/tinh_anh_hut_mau.js
// Hao quang tinh anh Hut mau: dai lua do hong quay ve camera + quang hong om than + soi hut cong

import * as THREE from 'three';
import {
  RIBBON_VERT,
  RIBBON_FRAG,
  SHELL_GLOW_VERT,
  SHELL_GLOW_FRAG,
  KHI_THAN_VERT,
  KHI_THAN_GLOW_FRAG
} from '../shaders/tinh_anh_shaders.js';

const COLOR_CRIMSON_PINK = 0xe81c55;
const COLOR_PINK_CORE = 0xffbfd4;
const COLOR_SHELL_PINK = 0xd9265a;
const COLOR_SHELL_RIM = 0xff9eb8;
const COLOR_ORB_CORE = 0xffeef4;

// Huong tu muc tieu ve camera co dinh (yaw 45 do, pitch 55 do)
const CAM_TO_DIR = new THREE.Vector3(0.4056, 0.8192, 0.4056);

let sharedRibbonMat = null;
let sharedShellGeo = null;
let sharedShellMat = null;
let sharedOrbGeo = null;
let sharedOrbMat = null;

function getSharedRibbonMat() {
  if (!sharedRibbonMat) {
    sharedRibbonMat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERT,
      fragmentShader: RIBBON_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_CRIMSON_PINK) },
        uCoreColor: { value: new THREE.Color(COLOR_PINK_CORE) },
        uOpacity: { value: 0 },
        uTime: { value: 0 },
        uHeadBoost: { value: 0.65 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedRibbonMat;
}

function getSharedShellGeo() {
  if (!sharedShellGeo) {
    const geo = new THREE.CylinderGeometry(0.84, 0.96, 0.72, 20, 1, true);
    geo.translate(0, 0.48, 0);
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
        uColor: { value: new THREE.Color(COLOR_SHELL_PINK) },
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

function getSharedOrbGeo() {
  if (!sharedOrbGeo) {
    sharedOrbGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedOrbGeo;
}

function getSharedOrbMat() {
  if (!sharedOrbMat) {
    sharedOrbMat = new THREE.ShaderMaterial({
      vertexShader: KHI_THAN_VERT,
      fragmentShader: KHI_THAN_GLOW_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_CRIMSON_PINK) },
        uCoreColor: { value: new THREE.Color(COLOR_ORB_CORE) },
        uOpacity: { value: 0.95 }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }
  return sharedOrbMat;
}

function createRibbonGeometry(segments) {
  const vertCount = (segments + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export default {
  id: 'tinh_anh_hut_mau',
  budget: { low: 15, mid: 40, high: 100 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius || 0.9;
    const scale = radius / 0.9;
    const timing = ctx.timing || { charge: 300, burst: 1000, fade: 400 };

    const orbitCount = quality === 'high' ? 4 : 3;
    const orbitSegs = quality === 'low' ? 16 : 22;
    const tendrilCount = quality === 'low' ? 3 : (quality === 'mid' ? 4 : 5);
    const tendrilSegs = quality === 'low' ? 14 : 20;
    const orbCount = quality === 'low' ? 12 : (quality === 'mid' ? 28 : 60);

    const shellMat = getSharedShellMat().clone();
    const shellMesh = new THREE.Mesh(getSharedShellGeo(), shellMat);
    shellMesh.scale.setScalar(scale);
    shellMesh.renderOrder = 24;
    scene.add(shellMesh);

    const orbitMat = getSharedRibbonMat().clone();
    const orbitRibbons = [];
    for (let i = 0; i < orbitCount; i++) {
      const geo = createRibbonGeometry(orbitSegs);
      const mesh = new THREE.Mesh(geo, orbitMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 27;
      scene.add(mesh);
      const isHighArch = i < 2;
      orbitRibbons.push({
        mesh: mesh,
        geo: geo,
        phase: (i / orbitCount) * Math.PI * 2,
        speed: isHighArch ? (1.3 + i * 0.25) : (1.55 + i * 0.18),
        yBase: (isHighArch ? (1.62 + i * 0.14) : (0.95 + (i - 2) * 0.28)) * scale,
        yAmp: (isHighArch ? 0.24 : 0.32) * scale,
        width: (0.15 + (i % 2) * 0.025) * scale,
        radR: (isHighArch ? 0.88 : 1.02) * scale,
        radF: (isHighArch ? 0.88 : 1.02) * scale
      });
    }

    const tendrilMat = getSharedRibbonMat().clone();
    tendrilMat.uniforms.uHeadBoost.value = 0.9;
    const tendrils = [];
    for (let i = 0; i < tendrilCount; i++) {
      const geo = createRibbonGeometry(tendrilSegs);
      const mesh = new THREE.Mesh(geo, tendrilMat);
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.renderOrder = 28;
      scene.add(mesh);
      const spread = (i - (tendrilCount - 1) * 0.5) / Math.max(1, tendrilCount - 1);
      tendrils.push({
        mesh: mesh,
        geo: geo,
        sideOffset: spread * 1.25 + (i % 2 === 0 ? 0.18 : -0.18),
        arcHeight: 0.55 + (1 - Math.abs(spread)) * 0.65 + (i % 2) * 0.2,
        width: (0.11 + (i % 3) * 0.015) * scale
      });
    }

    const orbGeo = getSharedOrbGeo().clone();
    const orbAlpha = new Float32Array(orbCount);
    const orbSeed = new Float32Array(orbCount);
    const orbAlphaAttr = new THREE.InstancedBufferAttribute(orbAlpha, 1);
    const orbSeedAttr = new THREE.InstancedBufferAttribute(orbSeed, 1);
    orbGeo.setAttribute('aAlpha', orbAlphaAttr);
    orbGeo.setAttribute('aSeed', orbSeedAttr);

    const orbMat = getSharedOrbMat().clone();
    const orbMesh = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
    orbMesh.frustumCulled = false;
    orbMesh.visible = false;
    orbMesh.renderOrder = 29;
    scene.add(orbMesh);

    const orbTendril = new Uint8Array(orbCount);
    const orbDelay = new Float32Array(orbCount);
    const orbSpeed = new Float32Array(orbCount);
    const orbSize = new Float32Array(orbCount);
    const orbJitterX = new Float32Array(orbCount);
    const orbJitterY = new Float32Array(orbCount);

    for (let i = 0; i < orbCount; i++) {
      orbAlpha[i] = 0;
      orbSeed[i] = Math.random();
      orbTendril[i] = Math.floor(Math.random() * tendrilCount);
      orbDelay[i] = Math.random() * 0.48;
      orbSpeed[i] = 0.8 + Math.random() * 0.55;
      orbSize[i] = (0.12 + Math.random() * 0.16) * scale;
      orbJitterX[i] = (Math.random() - 0.5) * 0.22 * scale;
      orbJitterY[i] = (Math.random() - 0.5) * 0.18 * scale;
    }
    orbAlphaAttr.needsUpdate = true;
    orbSeedAttr.needsUpdate = true;

    const tmpFwd = new THREE.Vector3(0, 0, 1);
    const tmpRight = new THREE.Vector3(1, 0, 0);
    const tmpStart = new THREE.Vector3();
    const tmpEnd = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tmpSide = new THREE.Vector3();
    const tmpPt = new THREE.Vector3();
    const tmpPrev = new THREE.Vector3();
    const tmpNext = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const tmpBinorm = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();
    const tmpMat = new THREE.Matrix4();
    const idQuat = new THREE.Quaternion();

    let currentPhase = 'charge';
    let chargeElapsed = 0;
    let fadeElapsed = 0;
    let loopClock = 0;
    let burstCount = 0;
    let drainTimer = 0;
    const drainDuration = 0.45;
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

    function evalBezier(out, p0, p1, p2, t) {
      const mt = 1 - t;
      out.x = mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x;
      out.y = mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y;
      out.z = mt * mt * p0.z + 2 * mt * t * p1.z + t * t * p2.z;
    }

    function evalOrbitPoint(out, rb, ang, ox, oy, oz, centerF) {
      const lf = centerF + Math.cos(ang) * rb.radF;
      const lr = Math.sin(ang) * rb.radR;
      const ly = rb.yBase + Math.sin(ang * 2.0 + rb.phase) * rb.yAmp;
      out.set(
        ox + tmpFwd.x * lf + tmpRight.x * lr,
        oy + ly,
        oz + tmpFwd.z * lf + tmpRight.z * lr
      );
    }

    function writeCamFacingSegment(arr, idx, pt, tan, halfW) {
      tmpBinorm.crossVectors(tan, CAM_TO_DIR);
      if (tmpBinorm.lengthSq() < 0.0001) {
        tmpBinorm.set(0, 1, 0);
      } else {
        tmpBinorm.normalize();
      }
      arr[idx] = pt.x - tmpBinorm.x * halfW;
      arr[idx + 1] = pt.y - tmpBinorm.y * halfW;
      arr[idx + 2] = pt.z - tmpBinorm.z * halfW;
      arr[idx + 3] = pt.x + tmpBinorm.x * halfW;
      arr[idx + 4] = pt.y + tmpBinorm.y * halfW;
      arr[idx + 5] = pt.z + tmpBinorm.z * halfW;
    }

    function updateOrbitRibbons(env, flashBoost) {
      readAxes();
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;
      const yaw = Math.atan2(tmpFwd.x, tmpFwd.z);

      shellMesh.position.set(ox, oy, oz);
      shellMesh.rotation.set(0, yaw, 0);
      shellMat.uniforms.uOpacity.value = env * (0.28 + flashBoost * 0.45);

      const centerF = 0.3 * scale;
      const arcLen = 2.85;
      const stepAng = arcLen / orbitSegs;

      for (let r = 0; r < orbitRibbons.length; r++) {
        const rb = orbitRibbons[r];
        const posAttr = rb.geo.attributes.position;
        const arr = posAttr.array;
        const headAng = rb.phase + loopClock * rb.speed;
        const halfW = rb.width * 0.5;

        for (let i = 0; i <= orbitSegs; i++) {
          const u = i / orbitSegs;
          const ang = headAng - (1 - u) * arcLen;
          evalOrbitPoint(tmpPt, rb, ang, ox, oy, oz, centerF);
          evalOrbitPoint(tmpPrev, rb, ang - stepAng * 0.5, ox, oy, oz, centerF);
          evalOrbitPoint(tmpNext, rb, ang + stepAng * 0.5, ox, oy, oz, centerF);
          tmpTan.subVectors(tmpNext, tmpPrev);
          writeCamFacingSegment(arr, i * 6, tmpPt, tmpTan, halfW);
        }
        posAttr.needsUpdate = true;
      }

      orbitMat.uniforms.uTime.value = loopClock;
      orbitMat.uniforms.uOpacity.value = Math.min(1, env * (0.95 + flashBoost * 0.3));
    }

    function updateDrainEvent(env) {
      if (drainTimer <= 0) {
        for (let i = 0; i < tendrils.length; i++) {
          tendrils[i].mesh.visible = false;
        }
        orbMesh.visible = false;
        return 0;
      }

      const p = 1 - drainTimer / drainDuration;
      const ox = ctx.origin ? ctx.origin.x : 0;
      const oy = ctx.origin ? ctx.origin.y : 0;
      const oz = ctx.origin ? ctx.origin.z : 0;

      tmpEnd.set(
        ox + tmpFwd.x * 0.65 * scale,
        oy + 1.05 * scale,
        oz + tmpFwd.z * 0.65 * scale
      );

      if (ctx.targetPoint) {
        tmpStart.set(ctx.targetPoint.x, ctx.targetPoint.y + 1.0, ctx.targetPoint.z);
      } else {
        tmpStart.set(
          ox + tmpFwd.x * 3.0 * scale,
          oy + 1.0,
          oz + tmpFwd.z * 3.0 * scale
        );
      }

      tmpSide.subVectors(tmpEnd, tmpStart);
      tmpSide.y = 0;
      if (tmpSide.lengthSq() > 0.0001) {
        tmpSide.normalize();
        const sx = tmpSide.x;
        tmpSide.x = -tmpSide.z;
        tmpSide.z = sx;
      } else {
        tmpSide.set(1, 0, 0);
      }

      const tendrilAlpha = Math.sin(p * Math.PI) * env;
      tendrilMat.uniforms.uTime.value = loopClock * 2.4;
      tendrilMat.uniforms.uOpacity.value = tendrilAlpha * 0.96;

      for (let tIdx = 0; tIdx < tendrils.length; tIdx++) {
        const td = tendrils[tIdx];
        td.mesh.visible = true;
        tmpMid.addVectors(tmpStart, tmpEnd).multiplyScalar(0.5);
        tmpMid.x += tmpSide.x * td.sideOffset;
        tmpMid.z += tmpSide.z * td.sideOffset;
        tmpMid.y += td.arcHeight;

        const posAttr = td.geo.attributes.position;
        const arr = posAttr.array;
        const halfW = td.width * 0.5;

        for (let i = 0; i <= tendrilSegs; i++) {
          const u = i / tendrilSegs;
          evalBezier(tmpPt, tmpStart, tmpMid, tmpEnd, u);
          evalBezier(tmpPrev, tmpStart, tmpMid, tmpEnd, Math.max(0, u - 0.03));
          evalBezier(tmpNext, tmpStart, tmpMid, tmpEnd, Math.min(1, u + 0.03));
          tmpTan.subVectors(tmpNext, tmpPrev);
          writeCamFacingSegment(arr, i * 6, tmpPt, tmpTan, halfW);
        }
        posAttr.needsUpdate = true;
      }

      orbMesh.visible = true;
      for (let i = 0; i < orbCount; i++) {
        const td = tendrils[orbTendril[i]];
        tmpMid.addVectors(tmpStart, tmpEnd).multiplyScalar(0.5);
        tmpMid.x += tmpSide.x * td.sideOffset;
        tmpMid.z += tmpSide.z * td.sideOffset;
        tmpMid.y += td.arcHeight;

        const localP = ((p - orbDelay[i]) / Math.max(0.2, 1 - orbDelay[i])) * orbSpeed[i];
        if (localP > 0 && localP < 1) {
          evalBezier(tmpPt, tmpStart, tmpMid, tmpEnd, localP);
          orbAlpha[i] = Math.sin(localP * Math.PI) * env;
          const sz = orbSize[i] * (0.7 + 0.45 * Math.sin(localP * Math.PI));
          tmpPos.set(
            tmpPt.x + tmpSide.x * orbJitterX[i],
            tmpPt.y + orbJitterY[i],
            tmpPt.z + tmpSide.z * orbJitterX[i]
          );
          tmpScale.set(sz, sz, 1);
          tmpMat.compose(tmpPos, idQuat, tmpScale);
          orbMesh.setMatrixAt(i, tmpMat);
        } else {
          orbAlpha[i] = 0;
        }
      }
      orbAlphaAttr.needsUpdate = true;
      orbMesh.instanceMatrix.needsUpdate = true;

      return p > 0.62 ? Math.sin(((p - 0.62) / 0.38) * Math.PI) : 0;
    }

    function onPhase(phase) {
      if (phase === 'charge') {
        currentPhase = 'charge';
        chargeElapsed = 0;
      } else if (phase === 'burst') {
        currentPhase = 'burst';
        burstCount += 1;
        if (burstCount >= 2) {
          drainTimer = drainDuration;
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

      if (drainTimer > 0) {
        drainTimer = Math.max(0, drainTimer - safeDt);
      }

      const flashBoost = updateDrainEvent(env);
      updateOrbitRibbons(env, flashBoost);
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(shellMesh);
      shellMat.dispose();
      for (let i = 0; i < orbitRibbons.length; i++) {
        scene.remove(orbitRibbons[i].mesh);
        orbitRibbons[i].geo.dispose();
      }
      orbitMat.dispose();
      for (let i = 0; i < tendrils.length; i++) {
        scene.remove(tendrils[i].mesh);
        tendrils[i].geo.dispose();
      }
      tendrilMat.dispose();
      scene.remove(orbMesh); orbMesh.dispose();
      orbGeo.dispose();
      orbMat.dispose();
    }

    return {
      update,
      onPhase,
      isDone,
      dispose
    };
  }
};

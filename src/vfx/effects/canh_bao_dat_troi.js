// src/vfx/effects/canh_bao_dat_troi.js
// Canh bao chieu troi tu duoi long dat len (Tinh linh cay goi re, Mua dong nong chay):
// - TUYET DOI KHONG CO VONG TRON HAY VIEN DUT NET BAO QUANH.
// - Mang dat da 3D tai cho phong rop len, rung ban bat (38-52 Hz), khe nut toi toac dan khong doi xung,
//   soi da li ti nay lan tan va bui dat rung ra nhu mat dat sap bi re cay dam toac.
import * as THREE from 'three';
import { CAMERA_YAW, CAMERA_PITCH } from './_khoi/camera_facing.js';

const FISSURE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const FISSURE_FRAG = [
  'precision highp float;',
  'varying vec2 vUv;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'uniform float uSeed;',
  'uniform vec3 uCreviceColor;',
  'uniform vec3 uLipColor;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 0.96) discard;',
  '  float ang = atan(p.y, p.x) + uSeed;',
  '  // Do dai moi nhanh nut khac nhau de mang nut meo tu nhien, KHONG tao hinh tron',
  '  float asymReach = 0.56 + 0.24 * sin(ang * 3.0 + uSeed * 1.7) + 0.14 * cos(ang * 5.0 - uSeed);',
  '  float reach = clamp(uProgress * 1.06, 0.06, 1.0) * asymReach;',
  '  if (r > reach + 0.08) discard;',
  '  float warp = sin(r * 16.0 + ang * 3.0) * 0.17 + cos(r * 27.0 - ang * 2.0) * 0.08;',
  '  float sec5 = abs(fract((ang + warp) * 5.0 / 6.2831853 + 0.5) - 0.5) * 2.0;',
  '  float sec9 = abs(fract((ang - warp * 1.35) * 9.0 / 6.2831853 + 0.5) - 0.5) * 2.0;',
  '  float grow = 1.0 - smoothstep(max(0.0, reach - 0.16), reach, r);',
  '  float wMain = mix(0.14, 0.014, pow(clamp(r / max(asymReach, 0.2), 0.0, 1.0), 0.8));',
  '  float mainCrack = (1.0 - smoothstep(wMain * 0.32, wMain, sec5)) * grow;',
  '  float forkCrack = (1.0 - smoothstep(0.012, 0.046, sec9)) * smoothstep(0.16, 0.36, r) * grow * 0.72;',
  '  float crack = max(mainCrack, forkCrack);',
  '  float lip = (1.0 - smoothstep(wMain, wMain * 2.15, sec5)) * grow * 0.48;',
  '  float centerDark = (1.0 - smoothstep(0.0, 0.28, r)) * smoothstep(0.05, 0.45, uProgress) * 0.38;',
  '  float alpha = clamp(max(crack * 0.94, max(lip, centerDark)), 0.0, 1.0) * uOpacity;',
  '  if (alpha < 0.015) discard;',
  '  vec3 col = mix(uLipColor, uCreviceColor, clamp(crack * 1.15 + centerDark, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const DUST_VERT = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vColor = instanceColor;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

const DUST_FRAG = [
  'precision highp float;',
  'varying vec2 vUv;',
  'varying vec3 vColor;',
  'varying float vAlpha;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.1, 1.0, r), 1.7);',
  '  float alpha = soft * vAlpha;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(vColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

const BILLBOARD_QUAT = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-CAMERA_PITCH, CAMERA_YAW, 0, 'YXZ')
);

let sharedPlaneGeo = null;
let sharedSlabGeo = null;
let sharedSlabMat = null;
let sharedPebbleGeo = null;
let sharedPebbleMat = null;
let sharedQuadGeo = null;
let sharedDustMat = null;

function getPlaneGeo() {
  if (!sharedPlaneGeo) {
    const g = new THREE.PlaneGeometry(2, 2);
    g.rotateX(-Math.PI * 0.5);
    sharedPlaneGeo = g;
  }
  return sharedPlaneGeo;
}

function getSlabGeo() {
  if (!sharedSlabGeo) {
    // Khoi mang dat da vo meo 7 canh, day 8 cm, mep go ghe tu nhien
    const g = new THREE.CylinderGeometry(0.24, 0.30, 0.085, 7, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const jag = 0.84 + 0.24 * Math.sin(a * 3.0 + 0.7) + 0.14 * Math.cos(a * 5.0 - 1.1);
      pos.setXYZ(i, x * jag, y + (y > 0 ? 0.012 * Math.sin(a * 2.0) : 0), z * jag);
    }
    g.computeVertexNormals();
    sharedSlabGeo = g;
  }
  return sharedSlabGeo;
}

function getSlabMat() {
  if (!sharedSlabMat) {
    sharedSlabMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: false,
      depthWrite: true
    });
  }
  return sharedSlabMat;
}

function getPebbleGeo() {
  if (!sharedPebbleGeo) {
    sharedPebbleGeo = new THREE.DodecahedronGeometry(0.036, 0);
  }
  return sharedPebbleGeo;
}

function getPebbleMat() {
  if (!sharedPebbleMat) {
    sharedPebbleMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: false,
      depthWrite: true
    });
  }
  return sharedPebbleMat;
}

function getQuadGeo() {
  if (!sharedQuadGeo) {
    sharedQuadGeo = new THREE.PlaneGeometry(1, 1);
  }
  return sharedQuadGeo;
}

function getDustMat() {
  if (!sharedDustMat) {
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }
  return sharedDustMat;
}

const _pos = new THREE.Vector3();
const _scl = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _col = new THREE.Color();
const _dummy = new THREE.Object3D();

export default {
  id: 'canh_bao_dat_troi',
  budget: { low: 12, mid: 26, high: 46 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = Math.max(0.5, ctx.radius || 1.5);
    const isMolten = ctx.element === 'hoa';

    const timing = ctx.timing || { charge: 1000, burst: 100, fade: 180 };
    const chargeMs = Math.max(50, timing.charge || 1000);
    const burstMs = Math.max(20, timing.burst || 100);
    const fadeMs = Math.max(30, timing.fade || 180);

    const center = ctx.targetPoint
      ? ctx.targetPoint.clone()
      : (ctx.origin ? ctx.origin.clone() : new THREE.Vector3());
    center.y = 0;

    const group = new THREE.Group();
    group.position.copy(center);
    scene.add(group);

    // 1. Khe nut dat toi khong doi xung (KHONG co vien tron bao quanh)
    const fissureMat = new THREE.ShaderMaterial({
      vertexShader: FISSURE_VERT,
      fragmentShader: FISSURE_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uOpacity: { value: 1 },
        uSeed: { value: Math.random() * 6.283 },
        uCreviceColor: { value: new THREE.Color(isMolten ? 0xff5a18 : 0x160d07) },
        uLipColor: { value: new THREE.Color(isMolten ? 0x3b1206 : 0x7b5f43) }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending
    });
    const fissureMesh = new THREE.Mesh(getPlaneGeo(), fissureMat);
    fissureMesh.position.y = 0.028;
    fissureMesh.scale.set(radius, 1, radius);
    fissureMesh.renderOrder = 20;
    group.add(fissureMesh);

    // 2. Mang dat da 3D doi phong len va rung ban bat tai cho (khong xep thanh vong tron)
    const slabCount = quality === 'low' ? 7 : (quality === 'mid' ? 11 : 14);
    const slabMesh = new THREE.InstancedMesh(getSlabGeo(), getSlabMat(), slabCount);
    slabMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    slabMesh.frustumCulled = false;
    slabMesh.renderOrder = 21;

    const palette = isMolten
      ? [0x5c2e1a, 0x472212, 0x7a3a1c, 0x662d16]
      : [0x7c6043, 0x674f37, 0x8c6d4d, 0x5c4731];
    const slabs = new Array(slabCount);
    const seedAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < slabCount; i++) {
      // Phan bo cum bat quy tac tu tam ra ~0.78*radius (khong xep vien tron)
      const ringT = i < 3 ? (0.08 + Math.random() * 0.16) : (0.26 + Math.random() * 0.52);
      const ang = seedAngle + i * 2.39996 + (Math.random() - 0.5) * 0.45;
      const dist = radius * ringT;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const outX = dist > 0.01 ? bx / dist : 0;
      const outZ = dist > 0.01 ? bz / dist : 1;
      const weightCenter = 1.0 - THREE.MathUtils.clamp(ringT / 0.85, 0, 1);

      slabs[i] = {
        bx,
        bz,
        outX,
        outZ,
        yaw: Math.random() * Math.PI * 2,
        sx: (0.78 + Math.random() * 0.65) * (0.75 + 0.35 * weightCenter) * (radius / 1.5),
        sy: 0.75 + Math.random() * 0.55,
        sz: (0.72 + Math.random() * 0.62) * (0.75 + 0.35 * weightCenter) * (radius / 1.5),
        liftMax: (0.045 + 0.095 * weightCenter) * (0.85 + Math.random() * 0.3),
        tiltMax: (0.14 + 0.24 * (1 - weightCenter * 0.4)) * (0.8 + Math.random() * 0.4),
        delay: ringT * 0.34,
        phase: Math.random() * 6.283
      };

      _col.setHex(palette[i % palette.length]).multiplyScalar(0.84 + Math.random() * 0.3);
      slabMesh.setColorAt(i, _col);
      _mat4.makeScale(0, 0, 0);
      slabMesh.setMatrixAt(i, _mat4);
    }
    slabMesh.instanceMatrix.needsUpdate = true;
    if (slabMesh.instanceColor) slabMesh.instanceColor.needsUpdate = true;
    group.add(slabMesh);

    // 3. Soi da 3D nay lan tan tren mat dat dang rung + bui dat thap
    const totalBudget = quality === 'low' ? 12 : (quality === 'mid' ? 26 : 46);
    const pebbleCount = Math.floor(totalBudget * 0.58);
    const dustCount = totalBudget - pebbleCount;

    const pebbleMesh = new THREE.InstancedMesh(getPebbleGeo(), getPebbleMat(), pebbleCount);
    pebbleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pebbleMesh.frustumCulled = false;
    pebbleMesh.renderOrder = 22;

    const pebbles = new Array(pebbleCount);
    const cRockA = new THREE.Color(isMolten ? 0x8c3a19 : 0x6b5239);
    const cRockB = new THREE.Color(isMolten ? 0xd96524 : 0x886b4c);
    _mat4.makeScale(0, 0, 0);
    for (let i = 0; i < pebbleCount; i++) {
      pebbles[i] = {
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0,
        scale: 0.8,
        age: 0,
        life: 0.45
      };
      pebbleMesh.setMatrixAt(i, _mat4);
      _col.copy(i % 2 === 0 ? cRockA : cRockB).multiplyScalar(0.8 + Math.random() * 0.36);
      pebbleMesh.setColorAt(i, _col);
    }
    pebbleMesh.instanceMatrix.needsUpdate = true;
    if (pebbleMesh.instanceColor) pebbleMesh.instanceColor.needsUpdate = true;
    group.add(pebbleMesh);

    const dGeo = new THREE.InstancedBufferGeometry();
    const baseG = getQuadGeo();
    dGeo.setIndex(baseG.getIndex());
    dGeo.setAttribute('position', baseG.getAttribute('position'));
    dGeo.setAttribute('uv', baseG.getAttribute('uv'));

    const alphaArr = new Float32Array(dustCount);
    const alphaAttr = new THREE.InstancedBufferAttribute(alphaArr, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    dGeo.setAttribute('aAlpha', alphaAttr);

    const dustMesh = new THREE.InstancedMesh(dGeo, getDustMat(), dustCount);
    dustMesh.renderOrder = 23;
    dustMesh.frustumCulled = false;

    const cDust = new THREE.Color(isMolten ? 0xd86224 : 0x8f795c);
    const cSpark = new THREE.Color(0xffcf70);
    const dusts = new Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      const falling = isMolten && i % 3 === 0;
      dusts[i] = {
        active: false,
        x: 0, y: 0, z: 0,
        vx: 0, vy: 0, vz: 0,
        size: 0.2,
        age: 0,
        life: 0.35,
        falling
      };
      dustMesh.setMatrixAt(i, _mat4);
      _col.copy(falling ? cSpark : cDust).multiplyScalar(0.82 + Math.random() * 0.32);
      dustMesh.setColorAt(i, _col);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
    if (dustMesh.instanceColor) dustMesh.instanceColor.needsUpdate = true;
    scene.add(dustMesh);

    let pebbleCursor = 0;
    let dustCursor = 0;
    let pebbleAcc = 0;
    let dustAcc = 0;
    let phase = 'charge';
    let phaseMs = 0;
    let timeSec = 0;
    let done = false;
    let disposed = false;

    function spawnPebble(progress) {
      const p = pebbles[pebbleCursor];
      pebbleCursor = (pebbleCursor + 1) % pebbleCount;
      const a = Math.random() * Math.PI * 2;
      const spreadR = radius * Math.pow(Math.random(), 0.65) * (0.35 + 0.52 * progress);

      p.active = true;
      p.age = 0;
      p.x = Math.cos(a) * spreadR;
      p.z = Math.sin(a) * spreadR;
      p.y = 0.03;
      p.vx = (Math.random() - 0.5) * 0.75;
      p.vz = (Math.random() - 0.5) * 0.75;
      // Soi da nay tung len do mat dat rung du doi
      p.vy = (1.35 + Math.random() * 1.85) * (0.65 + 0.55 * progress);
      p.rx = Math.random() * 6.28;
      p.ry = Math.random() * 6.28;
      p.rz = Math.random() * 6.28;
      p.vrx = (Math.random() - 0.5) * 14;
      p.vry = (Math.random() - 0.5) * 14;
      p.scale = 0.68 + Math.random() * 0.72;
      p.life = 0.34 + Math.random() * 0.20;
    }

    function spawnDust(progress) {
      const d = dusts[dustCursor];
      dustCursor = (dustCursor + 1) % dustCount;
      const a = Math.random() * Math.PI * 2;
      const spreadR = radius * Math.sqrt(Math.random()) * (0.32 + 0.52 * progress);

      d.active = true;
      d.age = 0;
      if (d.falling) {
        d.x = center.x + Math.cos(a) * spreadR * 0.5;
        d.z = center.z + Math.sin(a) * spreadR * 0.5;
        d.y = 3.2 + Math.random() * 1.3;
        d.vx = (Math.random() - 0.5) * 0.2;
        d.vz = (Math.random() - 0.5) * 0.2;
        d.vy = -(7.5 + Math.random() * 2.8);
        d.size = 0.13 + Math.random() * 0.07;
        d.life = 0.38;
      } else {
        d.x = center.x + Math.cos(a) * spreadR;
        d.z = center.z + Math.sin(a) * spreadR;
        d.y = 0.05 + Math.random() * 0.05;
        d.vx = (Math.random() - 0.5) * 0.55;
        d.vz = (Math.random() - 0.5) * 0.55;
        d.vy = 0.38 + Math.random() * 0.55 * (0.5 + progress);
        d.size = 0.24 + Math.random() * 0.20;
        d.life = 0.28 + Math.random() * 0.16;
      }
    }

    function enterPhase(next) {
      phase = next;
      phaseMs = 0;
    }

    return {
      onPhase(next) {
        if (!disposed) enterPhase(next);
        return undefined;
      },

      update(dt, nextPhase) {
        if (disposed || done) return;
        const safeDt = Math.max(0, dt || 0);
        if (nextPhase && nextPhase !== phase) enterPhase(nextPhase);

        phaseMs += safeDt * 1000;
        timeSec += safeDt;

        let progress = 1;
        let masterAlpha = 1;
        let collapse = 1;
        if (phase === 'charge') {
          progress = THREE.MathUtils.clamp(phaseMs / chargeMs, 0, 1);
          masterAlpha = 1;
          collapse = 1;

          pebbleAcc += safeDt * pebbleCount * (1.2 + 2.0 * progress);
          while (pebbleAcc >= 1) {
            pebbleAcc -= 1;
            spawnPebble(progress);
          }
          dustAcc += safeDt * dustCount * (0.95 + 1.6 * progress);
          while (dustAcc >= 1) {
            dustAcc -= 1;
            spawnDust(progress);
          }
        } else if (phase === 'burst') {
          const bt = THREE.MathUtils.clamp(phaseMs / burstMs, 0, 1);
          progress = 1;
          masterAlpha = 1 - bt * 0.25;
          collapse = 1 - bt * 0.35;
        } else {
          const ft = THREE.MathUtils.clamp(phaseMs / fadeMs, 0, 1);
          progress = 1;
          masterAlpha = 0.75 * (1 - ft);
          collapse = 0.65 * (1 - ft);
          if (ft >= 1) done = true;
        }

        // Rung chan dong toan cum khe nut + mang dat da (rung manh dan khi sap toac)
        const quakeAmp = (0.012 + 0.032 * progress * progress) * collapse;
        const jolt = 0.65 + 0.35 * Math.sin(timeSec * 19.0);
        fissureMesh.position.x = Math.sin(timeSec * 47.0) * quakeAmp * 0.7 * jolt;
        fissureMesh.position.z = Math.cos(timeSec * 43.0) * quakeAmp * 0.7 * jolt;
        fissureMat.uniforms.uProgress.value = progress;
        fissureMat.uniforms.uOpacity.value = masterAlpha;

        for (let i = 0; i < slabCount; i++) {
          const sl = slabs[i];
          const localP = THREE.MathUtils.smoothstep(progress, sl.delay, Math.min(1.0, sl.delay + 0.52));
          const chatterX = Math.sin(timeSec * 51.0 + sl.phase) * quakeAmp * jolt;
          const chatterZ = Math.cos(timeSec * 46.0 + sl.phase * 1.3) * quakeAmp * jolt;
          const chatterY = Math.abs(Math.sin(timeSec * 39.0 + sl.phase)) * quakeAmp * 0.65;

          const lift = (-0.042 + sl.liftMax * localP + chatterY) * collapse - (1 - collapse) * 0.05;
          const tilt = sl.tiltMax * localP * collapse;

          _dummy.position.set(sl.bx + chatterX, lift, sl.bz + chatterZ);
          _dummy.rotation.set(sl.outZ * tilt, sl.yaw, -sl.outX * tilt);
          const scGrow = THREE.MathUtils.smoothstep(progress, sl.delay * 0.7, sl.delay * 0.7 + 0.22) * collapse;
          _dummy.scale.set(sl.sx * scGrow, sl.sy * Math.max(0.2, scGrow), sl.sz * scGrow);
          _dummy.updateMatrix();
          slabMesh.setMatrixAt(i, _dummy.matrix);
        }
        slabMesh.instanceMatrix.needsUpdate = true;

        // Cap nhat soi da nay lan tan tren mat san
        let pDirty = false;
        for (let i = 0; i < pebbleCount; i++) {
          const p = pebbles[i];
          if (!p.active) continue;
          p.age += safeDt;
          if (p.age >= p.life) {
            p.active = false;
            _mat4.makeScale(0, 0, 0);
            pebbleMesh.setMatrixAt(i, _mat4);
            pDirty = true;
            continue;
          }
          p.vy -= 12.5 * safeDt;
          p.x += p.vx * safeDt;
          p.y += p.vy * safeDt;
          p.z += p.vz * safeDt;
          if (p.y < 0.022) {
            p.y = 0.022;
            p.vy = Math.abs(p.vy) * 0.42;
            p.vx *= 0.65;
            p.vz *= 0.65;
          }
          p.rx += p.vrx * safeDt;
          p.ry += p.vry * safeDt;

          const shrink = 1.0 - THREE.MathUtils.smoothstep(p.age / p.life, 0.72, 1.0);
          const s = p.scale * shrink * Math.min(1, masterAlpha * 1.25);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(p.rx, p.ry, p.rz);
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          pebbleMesh.setMatrixAt(i, _dummy.matrix);
          pDirty = true;
        }
        if (pDirty) pebbleMesh.instanceMatrix.needsUpdate = true;

        // Cap nhat bui dat / giot dong nong
        let dDirty = false;
        const damp = Math.exp(-3.0 * safeDt);
        for (let i = 0; i < dustCount; i++) {
          const d = dusts[i];
          if (!d.active) {
            if (alphaArr[i] !== 0) {
              alphaArr[i] = 0;
              alphaAttr.needsUpdate = true;
            }
            continue;
          }
          d.age += safeDt;
          if (d.age >= d.life || (d.falling && d.y <= 0.03)) {
            d.active = false;
            alphaArr[i] = 0;
            alphaAttr.needsUpdate = true;
            _mat4.makeScale(0, 0, 0);
            dustMesh.setMatrixAt(i, _mat4);
            dDirty = true;
            continue;
          }
          if (!d.falling) {
            d.vx *= damp;
            d.vz *= damp;
            d.vy -= 0.9 * safeDt;
          }
          d.x += d.vx * safeDt;
          d.y = Math.max(0.03, d.y + d.vy * safeDt);
          d.z += d.vz * safeDt;

          const t = d.age / d.life;
          alphaArr[i] = (d.falling ? 0.88 : (Math.sin(Math.min(1, t * 3.5) * Math.PI * 0.5) * (1 - t) * 0.34)) * masterAlpha;
          alphaAttr.needsUpdate = true;

          const s = d.size * (d.falling ? 1 : (0.68 + 0.75 * t));
          _pos.set(d.x, d.y, d.z);
          _scl.set(s, d.falling ? s * 2.3 : s, s);
          _mat4.compose(_pos, BILLBOARD_QUAT, _scl);
          dustMesh.setMatrixAt(i, _mat4);
          dDirty = true;
        }
        if (dDirty) dustMesh.instanceMatrix.needsUpdate = true;
      },

      isDone() {
        return done;
      },

      dispose() {
        if (disposed) return;
        disposed = true;
        scene.remove(group);
        scene.remove(dustMesh);
        fissureMat.dispose();
        slabMesh.dispose();
        pebbleMesh.dispose();
        dustMesh.dispose();
        dGeo.dispose();
      }
    };
  }
};

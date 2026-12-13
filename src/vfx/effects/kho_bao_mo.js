// src/vfx/effects/kho_bao_mo.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createVongNo } from './_khoi/vong_no.js';

const COLOR_GOLD_CORE = new THREE.Color(0xfff7d4);
const COLOR_GOLD_BRIGHT = new THREE.Color(0xffd24c);
const COLOR_GOLD_WARM = new THREE.Color(0xd98a16);
const COLOR_COIN_DARK = new THREE.Color(0x7a4808);

const BUDGET = { low: 20, mid: 60, high: 150 };

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _burstOrigin = new THREE.Vector3();

let _shared = null;

function createCoinGeometry() {
  // Dong xu co to hon 1.4 lan (duong kinh ~0.252 m), lo vuong ro o giua
  const outerR = 0.126;
  const holeHalf = 0.042;

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  const hole = new THREE.Path();
  hole.moveTo(-holeHalf, -holeHalf);
  hole.lineTo(holeHalf, -holeHalf);
  hole.lineTo(holeHalf, holeHalf);
  hole.lineTo(-holeHalf, holeHalf);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments: 16
  });
  geo.center();
  return geo;
}

function initShared() {
  if (_shared) return _shared;

  // 1. Tia sang quat lot qua khe nap (charge)
  const fanGeo = new THREE.PlaneGeometry(1, 1);
  const fanMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_GOLD_CORE.clone() },
      uGoldColor: { value: COLOR_GOLD_BRIGHT.clone() },
      uTime: { value: 0 },
      uOpacity: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uGoldColor;',
      'uniform float uTime;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);',
      '  float dist = length(vec2(p.x, p.y * 1.05));',
      '  float ang = atan(p.x, max(0.001, p.y));',
      '  float fanMask = 1.0 - smoothstep(0.65, 1.15, abs(ang));',
      '  float rays = 0.55 + 0.45 * sin(ang * 14.0 + sin(uTime * 18.0) * 0.35);',
      '  rays = pow(clamp(rays, 0.0, 1.0), 2.2);',
      '  float slit = (1.0 - smoothstep(0.0, 0.14, abs(p.y - 0.04))) * (1.0 - smoothstep(0.35, 0.72, abs(p.x)));',
      '  float radial = (1.0 - smoothstep(0.05, 0.98, dist)) * smoothstep(0.0, 0.08, p.y);',
      '  float mask = clamp(fanMask * rays * radial * 0.9 + slit * 0.95, 0.0, 1.0);',
      '  vec3 col = mix(uGoldColor, uCoreColor, clamp(slit + (1.0 - dist) * 0.65, 0.0, 1.0));',
      '  float a = mask * uOpacity;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // 2. Cot sang ngan luc burst
  const pillarGeo = new THREE.CylinderGeometry(0.62, 0.38, 1.0, 18, 1, true);
  pillarGeo.translate(0, 0.5, 0);

  const pillarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_GOLD_CORE.clone() },
      uGoldColor: { value: COLOR_GOLD_BRIGHT.clone() },
      uOpacity: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vNormalView;',
      'void main() {',
      '  vUv = uv;',
      '  vNormalView = normalize(normalMatrix * normal);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uGoldColor;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'varying vec3 vNormalView;',
      'void main() {',
      '  float facing = abs(vNormalView.z);',
      '  float edgeSoft = smoothstep(0.08, 0.65, facing);',
      '  float vFade = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));',
      '  float core = smoothstep(0.45, 0.95, facing) * (1.0 - vUv.y * 0.6);',
      '  vec3 col = mix(uGoldColor, uCoreColor, core * 0.85);',
      '  float a = edgeSoft * vFade * uOpacity * 0.82;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // 3. Dong tien co co lo vuong (kim loai vang dac, gia lap specular lap lanh)
  const coinGeo = createCoinGeometry();
  const coinMat = new THREE.ShaderMaterial({
    transparent: false,
    depthWrite: true,
    uniforms: {
      uDarkGold: { value: COLOR_COIN_DARK.clone() },
      uMidGold: { value: COLOR_GOLD_WARM.clone() },
      uBrightGold: { value: COLOR_GOLD_BRIGHT.clone() },
      uSpecColor: { value: COLOR_GOLD_CORE.clone() }
    },
    vertexShader: [
      'varying vec3 vWorldNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);',
      '  mat3 instMat3 = mat3(instanceMatrix);',
      '  vWorldNormal = normalize(mat3(modelMatrix) * instMat3 * normal);',
      '  vViewDir = normalize(cameraPosition - worldPos.xyz);',
      '  gl_Position = projectionMatrix * viewMatrix * worldPos;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uDarkGold;',
      'uniform vec3 uMidGold;',
      'uniform vec3 uBrightGold;',
      'uniform vec3 uSpecColor;',
      'varying vec3 vWorldNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  vec3 n = normalize(vWorldNormal);',
      '  vec3 v = normalize(vViewDir);',
      '  vec3 l1 = normalize(vec3(0.55, 0.85, 0.45));',
      '  vec3 l2 = normalize(vec3(-0.6, 0.4, -0.5));',
      '  float ndl1 = abs(dot(n, l1));',
      '  float ndl2 = abs(dot(n, l2));',
      '  vec3 h1 = normalize(l1 + v);',
      '  float spec = pow(abs(dot(n, h1)), 18.0);',
      '  float rim = pow(1.0 - abs(dot(n, v)), 2.2);',
      '  vec3 baseCol = mix(uDarkGold, uMidGold, 0.35 + ndl2 * 0.65);',
      '  baseCol = mix(baseCol, uBrightGold, ndl1 * 0.88);',
      '  vec3 finalCol = baseCol + uSpecColor * (spec * 1.25 + rim * 0.35);',
      '  gl_FragColor = vec4(finalCol, 1.0);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  // 4. Hat vang roi tat & dom sang khi xu tan
  const sparkGeo = new THREE.PlaneGeometry(1, 1);
  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_GOLD_CORE.clone() },
      uGoldColor: { value: COLOR_GOLD_BRIGHT.clone() }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aAlpha;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uGoldColor;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float glow = 1.0 - smoothstep(0.05, 0.95, r);',
      '  float core = 1.0 - smoothstep(0.0, 0.42, r);',
      '  vec3 col = mix(uGoldColor, uCoreColor, core * 0.9);',
      '  float a = (glow * glow * 0.8 + core * 0.45) * vAlpha;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n')
  });

  const tempObj = new THREE.Object3D();
  faceFixedCamera(tempObj, 0);
  _camQuat.copy(tempObj.quaternion);

  _shared = {
    fanGeo,
    fanMat,
    pillarGeo,
    pillarMat,
    coinGeo,
    coinMat,
    sparkGeo,
    sparkMat
  };
  return _shared;
}

export default {
  id: 'kho_bao_mo',
  budget: BUDGET,

  create(ctx) {
    const shared = initShared();
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const totalBudget = BUDGET[quality] || BUDGET.mid;

    let vongNoParticles = 6;
    let coinCount = 6;
    if (quality === 'mid') {
      vongNoParticles = 18;
      coinCount = 16;
    } else if (quality === 'high') {
      vongNoParticles = 45;
      coinCount = 35;
    }
    const sparkCount = Math.max(4, totalBudget - vongNoParticles - coinCount);

    const scale = ctx.radius > 0 ? ctx.radius : 1.0;
    const timing = ctx.timing || { charge: 300, burst: 400, fade: 800 };
    const chargeSec = Math.max(0.05, timing.charge / 1000);
    const burstSec = Math.max(0.08, timing.burst / 1000);
    const fadeSec = Math.max(0.15, timing.fade / 1000);
    const totalSec = chargeSec + burstSec + fadeSec;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Tia sang quat tu khe nap (do cao 0.6 m)
    const fanMat = shared.fanMat.clone();
    const fanMesh = new THREE.Mesh(shared.fanGeo, fanMat);
    fanMesh.position.set(0, 0.6 * scale, 0);
    faceFixedCamera(fanMesh, 0);
    fanMesh.scale.set(1.4 * scale, 1.3 * scale, 1);
    fanMesh.renderOrder = 25;
    root.add(fanMesh);

    // 2. Cot sang ngan
    const pillarMat = shared.pillarMat.clone();
    const pillarMesh = new THREE.Mesh(shared.pillarGeo, pillarMat);
    pillarMesh.position.set(0, 0.45 * scale, 0);
    pillarMesh.scale.set(scale, 2.2 * scale, scale);
    pillarMesh.renderOrder = 24;
    pillarMesh.visible = false;
    root.add(pillarMesh);

    // 3. Dong tien co (InstancedMesh)
    const coinMesh = new THREE.InstancedMesh(shared.coinGeo, shared.coinMat, coinCount);
    coinMesh.frustumCulled = false;
    coinMesh.renderOrder = 26;
    root.add(coinMesh);

    const cx = new Float32Array(coinCount);
    const cy = new Float32Array(coinCount);
    const cz = new Float32Array(coinCount);
    const cvx = new Float32Array(coinCount);
    const cvy = new Float32Array(coinCount);
    const cvz = new Float32Array(coinCount);
    const crx = new Float32Array(coinCount);
    const cry = new Float32Array(coinCount);
    const crz = new Float32Array(coinCount);
    const cwrx = new Float32Array(coinCount);
    const cwry = new Float32Array(coinCount);
    const cwrz = new Float32Array(coinCount);
    const cBounces = new Uint8Array(coinCount);
    const cAge = new Float32Array(coinCount);
    const cLife = new Float32Array(coinCount);
    const cDissolved = new Uint8Array(coinCount);

    for (let i = 0; i < coinCount; i++) {
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      coinMesh.setMatrixAt(i, _dummy.matrix);
    }
    coinMesh.instanceMatrix.needsUpdate = true;

    // 4. Hat vang roi tat + dom sang khi xu tan
    const sparkGeo = shared.sparkGeo.clone();
    const sparkAlpha = new Float32Array(sparkCount);
    sparkGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(sparkAlpha, 1));

    const sparkMat = shared.sparkMat.clone();
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparkMesh.frustumCulled = false;
    sparkMesh.renderOrder = 27;
    root.add(sparkMesh);

    const kx = new Float32Array(sparkCount);
    const ky = new Float32Array(sparkCount);
    const kz = new Float32Array(sparkCount);
    const kvx = new Float32Array(sparkCount);
    const kvy = new Float32Array(sparkCount);
    const kvz = new Float32Array(sparkCount);
    const kSize = new Float32Array(sparkCount);
    const kAge = new Float32Array(sparkCount);
    const kLife = new Float32Array(sparkCount);
    const kActive = new Uint8Array(sparkCount);

    for (let i = 0; i < sparkCount; i++) {
      sparkAlpha[i] = 0;
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    let vongNo = null;
    let elapsed = 0;
    let burstStarted = false;
    let burstAge = 0;
    let done = false;
    let nextPoofSpark = 0;

    function spawnCoinPoof(x, y, z) {
      const idx = nextPoofSpark % sparkCount;
      nextPoofSpark++;
      kx[idx] = x;
      ky[idx] = y + 0.08;
      kz[idx] = z;
      kvx[idx] = (Math.random() - 0.5) * 0.4;
      kvz[idx] = (Math.random() - 0.5) * 0.4;
      kvy[idx] = 0.75 + Math.random() * 0.6;
      kSize[idx] = 0.24 + Math.random() * 0.12;
      kAge[idx] = 0;
      const remain = Math.max(0.12, totalSec - elapsed - 0.02);
      kLife[idx] = Math.min(0.28, remain);
      kActive[idx] = 1;
    }

    function triggerBurst() {
      const availSec = burstSec + fadeSec;

      _burstOrigin.copy(ctx.origin);
      _burstOrigin.y += 0.7 * scale;
      vongNo = createVongNo(scene, {
        origin: _burstOrigin,
        radius: 2.0 * scale,
        color: COLOR_GOLD_WARM,
        coreColor: COLOR_GOLD_CORE,
        rayCount: quality === 'low' ? 6 : (quality === 'mid' ? 10 : 14),
        flashSize: 1.3 * scale,
        ground: true,
        maxParticles: vongNoParticles,
        particleLife: Math.max(0.25, availSec * 0.65),
        gravity: 5.5,
        quality: quality
      });

      for (let i = 0; i < coinCount; i++) {
        const ang = (i / coinCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const hSpd = (0.75 + Math.random() * 1.45) * scale;
        cx[i] = Math.cos(ang) * 0.16 * scale;
        cz[i] = Math.sin(ang) * 0.16 * scale;
        cy[i] = 0.65 * scale;

        cvx[i] = Math.cos(ang) * hSpd;
        cvz[i] = Math.sin(ang) * hSpd;
        cvy[i] = (3.4 + Math.random() * 1.9) * scale;

        crx[i] = Math.random() * Math.PI * 2;
        cry[i] = Math.random() * Math.PI * 2;
        crz[i] = Math.random() * Math.PI * 2;
        cwrx[i] = (Math.random() - 0.5) * 14.0;
        cwry[i] = (Math.random() - 0.5) * 14.0;
        cwrz[i] = (Math.random() - 0.5) * 10.0;

        cBounces[i] = 0;
        cAge[i] = 0;
        cDissolved[i] = 0;
        cLife[i] = availSec * (0.68 + Math.random() * 0.28);
      }

      for (let i = 0; i < sparkCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const hSpd = (0.5 + Math.random() * 1.7) * scale;
        kx[i] = Math.cos(ang) * 0.25 * scale;
        kz[i] = Math.sin(ang) * 0.25 * scale;
        ky[i] = (0.65 + Math.random() * 0.35) * scale;

        kvx[i] = Math.cos(ang) * hSpd;
        kvz[i] = Math.sin(ang) * hSpd;
        kvy[i] = (1.8 + Math.random() * 2.2) * scale;

        kSize[i] = (0.10 + Math.random() * 0.10) * scale;
        kAge[i] = 0;
        kLife[i] = availSec * (0.55 + Math.random() * 0.42);
        kActive[i] = 1;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          burstStarted = true;
          burstAge = 0;
          pillarMesh.visible = true;
          triggerBurst();
          return { shake: 0.1 };
        }
      },

      update(dt, phase, tMs) {
        elapsed += dt;
        const tSec = tMs / 1000;

        // 1. Tia sang khe nap (tu luc, run nhe, sang dan)
        if (phase === 'charge') {
          const p = Math.min(1, tSec / chargeSec);
          const jitterX = Math.sin(elapsed * 52.0) * 0.025 * p * scale;
          const jitterY = Math.cos(elapsed * 47.0) * 0.015 * p * scale;
          fanMesh.position.set(jitterX, 0.6 * scale + jitterY, 0);
          fanMat.uniforms.uTime.value = elapsed;
          fanMat.uniforms.uOpacity.value = Math.pow(p, 0.8) * 0.95;
          const fSc = (0.75 + p * 0.65) * scale;
          fanMesh.scale.set(fSc * 1.25, fSc * 1.15, 1);
        } else if (fanMesh.visible) {
          const fadeFan = Math.max(0, 1 - (tSec - chargeSec) / (burstSec * 0.35));
          fanMat.uniforms.uOpacity.value = fadeFan * 0.95;
          if (fadeFan <= 0.01) fanMesh.visible = false;
        }

        // 2. Nhip burst + fade
        if (burstStarted) {
          burstAge += dt;

          // Cap nhat vong_no: dat progress 0.85 o cuoi nhip burst de dut khoat hon
          if (vongNo) {
            let vP = 0;
            if (burstAge <= burstSec) {
              vP = 0.85 * (burstAge / burstSec);
            } else {
              const fPart = Math.min(1, (burstAge - burstSec) / Math.max(0.08, fadeSec * 0.25));
              vP = 0.85 + 0.15 * fPart;
            }
            vongNo.setProgress(vP);
            const vOp = vP < 0.78 ? 1.0 : Math.max(0, 1 - (vP - 0.78) / 0.22);
            vongNo.setOpacity(vOp);
            vongNo.update(dt);
          }

          // Cot sang ngan
          const pilP = Math.min(1, burstAge / (burstSec + fadeSec * 0.35));
          let pilOp = 1.0;
          if (pilP < 0.12) {
            pilOp = pilP / 0.12;
          } else {
            pilOp = Math.pow(Math.max(0, 1 - (pilP - 0.12) / 0.88), 1.4);
          }
          pillarMat.uniforms.uOpacity.value = pilOp * 0.85;
          pillarMesh.scale.set(scale * (0.9 + pilP * 0.35), (2.2 + pilP * 0.5) * scale, scale * (0.9 + pilP * 0.35));
          if (pilP >= 1) pillarMesh.visible = false;

          // Dong tien co: roi cong, nay nhe khi cham dat, roi tan thanh dom sang
          const gravity = 11.5 * scale;
          for (let i = 0; i < coinCount; i++) {
            if (cDissolved[i]) continue;
            cAge[i] += dt;
            const u = cAge[i] / cLife[i];

            if (u >= 1) {
              cDissolved[i] = 1;
              spawnCoinPoof(cx[i], cy[i], cz[i]);
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
              _dummy.updateMatrix();
              coinMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }

            cvy[i] -= gravity * dt;
            cx[i] += cvx[i] * dt;
            cy[i] += cvy[i] * dt;
            cz[i] += cvz[i] * dt;

            if (cy[i] <= 0.03 * scale) {
              cy[i] = 0.03 * scale;
              if (cBounces[i] < 2 && Math.abs(cvy[i]) > 0.6) {
                cvy[i] = -cvy[i] * 0.42;
                cvx[i] *= 0.65;
                cvz[i] *= 0.65;
                cwrx[i] *= 0.6;
                cwry[i] *= 0.6;
                cBounces[i]++;
              } else {
                cvy[i] = 0;
                cvx[i] *= Math.exp(-dt * 6.0);
                cvz[i] *= Math.exp(-dt * 6.0);
                cwrx[i] *= Math.exp(-dt * 5.0);
                cwry[i] *= Math.exp(-dt * 5.0);
              }
            }

            crx[i] += cwrx[i] * dt;
            cry[i] += cwry[i] * dt;
            crz[i] += cwrz[i] * dt;

            let cSc = scale;
            if (u > 0.88) {
              cSc = scale * Math.max(0.01, (1 - u) / 0.12);
            }
            _dummy.position.set(cx[i], cy[i], cz[i]);
            _dummy.rotation.set(crx[i], cry[i], crz[i]);
            _dummy.scale.set(cSc, cSc, cSc);
            _dummy.updateMatrix();
            coinMesh.setMatrixAt(i, _dummy.matrix);
          }
          coinMesh.instanceMatrix.needsUpdate = true;

          // Hat vang roi tat
          const sparkGrav = 4.2 * scale;
          for (let i = 0; i < sparkCount; i++) {
            if (!kActive[i]) continue;
            kAge[i] += dt;
            const u = kAge[i] / kLife[i];
            if (u >= 1) {
              kActive[i] = 0;
              sparkAlpha[i] = 0;
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
              _dummy.updateMatrix();
              sparkMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            kvy[i] -= sparkGrav * dt;
            kx[i] += kvx[i] * dt;
            ky[i] += kvy[i] * dt;
            kz[i] += kvz[i] * dt;
            if (ky[i] < 0.02) ky[i] = 0.02;

            sparkAlpha[i] = Math.pow(1 - u, 1.35) * 0.95;
            const sc = kSize[i] * (1 - u * 0.45);
            _dummy.position.set(kx[i], ky[i], kz[i]);
            _dummy.quaternion.copy(_camQuat);
            _dummy.scale.set(sc, sc, sc);
            _dummy.updateMatrix();
            sparkMesh.setMatrixAt(i, _dummy.matrix);
          }
          sparkMesh.instanceMatrix.needsUpdate = true;
          sparkGeo.attributes.aAlpha.needsUpdate = true;
        }

        if (tSec >= totalSec) {
          done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(root); if (sparkMesh) sparkMesh.dispose(); if (coinMesh) coinMesh.dispose();
        if (vongNo) vongNo.dispose();
        fanMat.dispose();
        pillarMat.dispose();
        sparkMat.dispose();
        sparkGeo.dispose();
      }
    };
  }
};

// src/vfx/effects/binh_hp.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';

const COLOR_CORE = new THREE.Color(0xfff2c6);
const COLOR_PRIMARY = new THREE.Color(0xff6a5c);
const COLOR_PETAL = new THREE.Color(0xff9b82);
const COLOR_DARK_BASE = new THREE.Color(0x4a1610);

const BUDGET = { low: 20, mid: 50, high: 120 };

const _dummy = new THREE.Object3D();
const _camQuat = new THREE.Quaternion();
const _rollQuat = new THREE.Quaternion();
const _zAxis = new THREE.Vector3(0, 0, 1);

let _shared = null;

function initShared() {
  if (_shared) return _shared;

  // Mat phang dat
  const groundGeo = new THREE.PlaneGeometry(2, 2);
  groundGeo.rotateX(-Math.PI * 0.5);

  const groundDarkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uColor: { value: COLOR_DARK_BASE.clone() },
      uOpacity: { value: 0 },
      uProgress: { value: 0 }
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'uniform float uProgress;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float soft = 1.0 - smoothstep(0.05, 0.98, r);',
      '  float a = soft * soft * uOpacity * 0.42;',
      '  gl_FragColor = vec4(uColor, a);',
      '}'
    ].join('\n')
  });

  const groundGlowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_CORE.clone() },
      uPrimaryColor: { value: COLOR_PRIMARY.clone() },
      uOpacity: { value: 0 },
      uTime: { value: 0 }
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
      'uniform vec3 uPrimaryColor;',
      'uniform float uOpacity;',
      'uniform float uTime;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float angle = atan(p.y, p.x);',
      '  float pulse = 0.92 + 0.08 * sin(angle * 3.0 - uTime * 4.5);',
      '  float outer = (1.0 - smoothstep(0.0, 0.98, r)) * pulse;',
      '  float core = 1.0 - smoothstep(0.0, 0.48, r);',
      '  vec3 col = mix(uPrimaryColor, uCoreColor, core * 0.85);',
      '  float a = (outer * outer * 0.72 + core * 0.45) * uOpacity;',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  // Dai sang xoan manh tu chan len dau (don vi ban kinh = 1, chieu cao = 1)
  const segs = 48;
  const turns = 1.65;
  const halfWidth = 0.055;
  const posArr = new Float32Array((segs + 1) * 2 * 3);
  const uvArr = new Float32Array((segs + 1) * 2 * 2);
  const idxArr = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = t * Math.PI * 2 * turns;
    const r = 1.0 - t * 0.12;
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const cy = t;

    const vIdx = i * 2;
    posArr[vIdx * 3 + 0] = cx;
    posArr[vIdx * 3 + 1] = cy - halfWidth;
    posArr[vIdx * 3 + 2] = cz;

    posArr[(vIdx + 1) * 3 + 0] = cx;
    posArr[(vIdx + 1) * 3 + 1] = cy + halfWidth;
    posArr[(vIdx + 1) * 3 + 2] = cz;

    uvArr[vIdx * 2 + 0] = t;
    uvArr[vIdx * 2 + 1] = 0;
    uvArr[(vIdx + 1) * 2 + 0] = t;
    uvArr[(vIdx + 1) * 2 + 1] = 1;

    if (i < segs) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      idxArr.push(a, b, c, b, d, c);
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  ribbonGeo.setIndex(idxArr);

  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_CORE.clone() },
      uPrimaryColor: { value: COLOR_PRIMARY.clone() },
      uProgress: { value: 0 },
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
      'uniform vec3 uPrimaryColor;',
      'uniform float uProgress;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'void main() {',
      '  float head = uProgress * 1.35;',
      '  float tail = head - 0.55;',
      '  float inSpan = smoothstep(tail, tail + 0.25, vUv.x) * (1.0 - smoothstep(head - 0.12, head, vUv.x));',
      '  float vDist = abs(vUv.y - 0.5) * 2.0;',
      '  float across = 1.0 - smoothstep(0.15, 1.0, vDist);',
      '  float core = 1.0 - smoothstep(0.0, 0.5, vDist);',
      '  float endSoft = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));',
      '  vec3 col = mix(uPrimaryColor, uCoreColor, core * 0.85);',
      '  float a = inSpan * across * endSoft * uOpacity * 0.95;',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  // Hat sang (tron mem / dau cong / canh sen)
  const particleGeo = new THREE.PlaneGeometry(1, 1);

  const particleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCoreColor: { value: COLOR_CORE.clone() },
      uPrimaryColor: { value: COLOR_PRIMARY.clone() },
      uPetalColor: { value: COLOR_PETAL.clone() }
    },
    vertexShader: [
      'attribute float aAlpha;',
      'attribute float aShape;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying float vShape;',
      'void main() {',
      '  vUv = uv;',
      '  vAlpha = aAlpha;',
      '  vShape = aShape;',
      '  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uCoreColor;',
      'uniform vec3 uPrimaryColor;',
      'uniform vec3 uPetalColor;',
      'varying vec2 vUv;',
      'varying float vAlpha;',
      'varying float vShape;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float mask = 0.0;',
      '  float core = 0.0;',
      '  vec3 col = uPrimaryColor;',
      '  if (vShape < 0.5) {',
      '    mask = 1.0 - smoothstep(0.05, 0.95, r);',
      '    mask = mask * mask;',
      '    core = 1.0 - smoothstep(0.0, 0.45, r);',
      '    col = mix(uPrimaryColor, uCoreColor, core * 0.85);',
      '  } else if (vShape < 1.5) {',
      '    float barX = (1.0 - smoothstep(0.14, 0.34, abs(p.y))) * (1.0 - smoothstep(0.58, 0.85, abs(p.x)));',
      '    float barY = (1.0 - smoothstep(0.14, 0.34, abs(p.x))) * (1.0 - smoothstep(0.58, 0.85, abs(p.y)));',
      '    float halo = (1.0 - smoothstep(0.1, 0.95, r)) * 0.32;',
      '    mask = max(max(barX, barY), halo);',
      '    core = max(barX, barY);',
      '    col = mix(uPrimaryColor, uCoreColor, core * 0.9);',
      '  } else {',
      '    vec2 q = vec2(p.x * 1.45, p.y);',
      '    float pinch = 1.0 - 0.35 * clamp(q.y, 0.0, 1.0);',
      '    float d = length(vec2(q.x / max(0.25, pinch), q.y));',
      '    mask = 1.0 - smoothstep(0.35, 0.92, d);',
      '    core = 1.0 - smoothstep(0.0, 0.55, d);',
      '    col = mix(uPetalColor, uCoreColor, core * 0.65);',
      '  }',
      '  float a = mask * vAlpha;',
      '  if (a < 0.01) discard;',
      '  gl_FragColor = vec4(col, a);',
      '}'
    ].join('\n')
  });

  const tempObj = new THREE.Object3D();
  faceFixedCamera(tempObj, 0);
  _camQuat.copy(tempObj.quaternion);

  _shared = {
    groundGeo,
    groundDarkMat,
    groundGlowMat,
    ribbonGeo,
    ribbonMat,
    particleGeo,
    particleMat
  };
  return _shared;
}

export default {
  id: 'binh_hp',
  budget: BUDGET,

  create(ctx) {
    const shared = initShared();
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const maxParticles = BUDGET[quality] || BUDGET.mid;

    const bodyRadius = ctx.radius > 0 ? ctx.radius : 0.5;
    const bodyHeight = ctx.range > 0 ? ctx.range : 1.7;

    const timing = ctx.timing || { charge: 100, burst: 300, fade: 500 };
    const chargeSec = Math.max(0.03, timing.charge / 1000);
    const burstSec = Math.max(0.05, timing.burst / 1000);
    const fadeSec = Math.max(0.1, timing.fade / 1000);
    const totalSec = chargeSec + burstSec + fadeSec;

    const root = new THREE.Group();
    root.position.copy(ctx.origin);
    scene.add(root);

    // 1. Vang sang duoi chan (lop lot toi + lop glow am mem)
    const groundDarkMat = shared.groundDarkMat.clone();
    const groundDarkMesh = new THREE.Mesh(shared.groundGeo, groundDarkMat);
    groundDarkMesh.position.y = 0.025;
    groundDarkMesh.renderOrder = 21;
    root.add(groundDarkMesh);

    const groundGlowMat = shared.groundGlowMat.clone();
    const groundGlowMesh = new THREE.Mesh(shared.groundGeo, groundGlowMat);
    groundGlowMesh.position.y = 0.035;
    groundGlowMesh.renderOrder = 22;
    root.add(groundGlowMesh);

    // 2. Dai sang xoan manh tu chan len dau
    const ribbonMat = shared.ribbonMat.clone();
    const ribbonMesh = new THREE.Mesh(shared.ribbonGeo, ribbonMat);
    ribbonMesh.scale.set(bodyRadius * 1.2, bodyHeight * 0.96, bodyRadius * 1.2);
    ribbonMesh.position.y = 0.05;
    ribbonMesh.renderOrder = 25;
    ribbonMesh.visible = false;
    root.add(ribbonMesh);

    // 3. Hat sang + dau cong + canh sen
    const pGeo = shared.particleGeo.clone();
    const aAlpha = new Float32Array(maxParticles);
    const aShape = new Float32Array(maxParticles);
    pGeo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(aAlpha, 1));
    pGeo.setAttribute('aShape', new THREE.InstancedBufferAttribute(aShape, 1));

    const pMat = shared.particleMat.clone();
    const pMesh = new THREE.InstancedMesh(pGeo, pMat, maxParticles);
    pMesh.frustumCulled = false;
    pMesh.renderOrder = 26;
    scene.add(pMesh);

    const px = new Float32Array(maxParticles);
    const py = new Float32Array(maxParticles);
    const pz = new Float32Array(maxParticles);
    const vx = new Float32Array(maxParticles);
    const vy = new Float32Array(maxParticles);
    const vz = new Float32Array(maxParticles);
    const pSize = new Float32Array(maxParticles);
    const pRoll = new Float32Array(maxParticles);
    const pRollSpd = new Float32Array(maxParticles);
    const pAge = new Float32Array(maxParticles);
    const pLife = new Float32Array(maxParticles);
    const pActive = new Uint8Array(maxParticles);

    const plusCount = Math.max(3, Math.floor(maxParticles * 0.16));
    const petalCount = Math.max(2, Math.floor(maxParticles * 0.14));
    const orbCount = Math.max(1, maxParticles - plusCount - petalCount);

    for (let i = 0; i < maxParticles; i++) {
      if (i < plusCount) {
        aShape[i] = 1.0;
      } else if (i < plusCount + petalCount) {
        aShape[i] = 2.0;
      } else {
        aShape[i] = 0.0;
      }
      aAlpha[i] = 0;
      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      pMesh.setMatrixAt(i, _dummy.matrix);
    }
    pMesh.instanceMatrix.needsUpdate = true;
    pGeo.attributes.aShape.needsUpdate = true;
    pGeo.attributes.aAlpha.needsUpdate = true;

    let lastX = ctx.origin.x;
    let lastZ = ctx.origin.z;
    let elapsed = 0;
    let burstStarted = false;
    let burstElapsed = 0;
    let done = false;

    function spawnParticles() {
      const availLife = burstSec + fadeSec;
      const baseAngleOffset = Math.random() * Math.PI * 2;

      for (let i = 0; i < maxParticles; i++) {
        const shape = aShape[i];
        let ang = 0;
        let r = bodyRadius * (0.62 + Math.random() * 0.62);
        let startY = 0.1;
        let delay = 0;

        if (shape > 0.5 && shape < 1.5) {
          // Dau cong: rai deu quanh than theo goc va so le do cao
          const step = (Math.PI * 2) / plusCount;
          ang = baseAngleOffset + i * step + (Math.random() - 0.5) * (step * 0.25);
          r = bodyRadius * (0.72 + (i % 2) * 0.34 + Math.random() * 0.14);
          const tier = (i % 3) / 3;
          startY = 0.12 + tier * (bodyHeight * 0.52) + Math.random() * 0.14;
          delay = (i / plusCount) * burstSec * 0.38;
        } else if (shape >= 1.5) {
          // Canh sen: rai deu quanh than
          const idx = i - plusCount;
          const step = (Math.PI * 2) / petalCount;
          ang = baseAngleOffset + 0.5 + idx * step + (Math.random() - 0.5) * (step * 0.3);
          r = bodyRadius * (0.64 + Math.random() * 0.58);
          startY = 0.14 + Math.random() * (bodyHeight * 0.45);
          delay = Math.random() * burstSec * 0.55;
        } else {
          // Hat tron mem
          const idx = i - plusCount - petalCount;
          const step = (Math.PI * 2) / orbCount;
          ang = baseAngleOffset + idx * step + (Math.random() - 0.5) * 0.5;
          r = bodyRadius * (0.58 + Math.random() * 0.68);
          startY = 0.08 + Math.random() * (bodyHeight * 0.45);
          delay = Math.random() * burstSec * 0.68;
        }

        px[i] = ctx.origin.x + Math.cos(ang) * r;
        pz[i] = ctx.origin.z + Math.sin(ang) * r;
        py[i] = ctx.origin.y + startY;

        const outSpd = 0.10 + Math.random() * 0.22;
        vx[i] = Math.cos(ang) * outSpd;
        vz[i] = Math.sin(ang) * outSpd;

        const maxRemain = Math.max(0.18, availLife - delay - 0.02);

        if (shape > 0.5 && shape < 1.5) {
          vy[i] = (bodyHeight * (0.52 + Math.random() * 0.28)) / Math.max(0.45, availLife);
          pSize[i] = 0.16 + Math.random() * 0.07;
          pRoll[i] = 0;
          pRollSpd[i] = 0;
          // Dau cong cham tan hon
          pLife[i] = maxRemain * (0.88 + Math.random() * 0.12);
        } else if (shape >= 1.5) {
          vy[i] = (bodyHeight * (0.62 + Math.random() * 0.45)) / Math.max(0.45, availLife);
          pSize[i] = 0.14 + Math.random() * 0.06;
          pRoll[i] = (Math.random() - 0.5) * 1.4;
          pRollSpd[i] = (Math.random() - 0.5) * 2.2;
          pLife[i] = maxRemain * (0.76 + Math.random() * 0.24);
        } else {
          vy[i] = (bodyHeight * (0.65 + Math.random() * 0.55)) / Math.max(0.45, availLife);
          pSize[i] = 0.10 + Math.random() * 0.09;
          pRoll[i] = Math.random() * Math.PI * 2;
          pRollSpd[i] = 0;
          pLife[i] = maxRemain * (0.72 + Math.random() * 0.28);
        }

        pAge[i] = -delay;
        pActive[i] = 1;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          burstStarted = true;
          burstElapsed = 0;
          ribbonMesh.visible = true;
          spawnParticles();
        }
      },

      update(dt, phase, tMs) {
        elapsed += dt;
        const tSec = tMs / 1000;

        // Doc lai ctx.origin moi khung (hieu ung BAM)
        const dx = ctx.origin.x - lastX;
        const dz = ctx.origin.z - lastZ;
        lastX = ctx.origin.x;
        lastZ = ctx.origin.z;
        root.position.copy(ctx.origin);

        // 1. Vang sang duoi chan
        let groundScale = bodyRadius * 1.8;
        let groundOpacity = 0;
        if (phase === 'charge') {
          const p = Math.min(1, tSec / chargeSec);
          const ease = 1 - Math.pow(1 - p, 2);
          groundScale = bodyRadius * (0.8 + ease * 1.35);
          groundOpacity = ease * 0.92;
        } else if (phase === 'burst') {
          const p = Math.min(1, Math.max(0, (tSec - chargeSec) / burstSec));
          groundScale = bodyRadius * (2.15 + p * 0.35);
          groundOpacity = 0.92 * (1 - p * 0.25);
        } else {
          const p = Math.min(1, Math.max(0, (tSec - chargeSec - burstSec) / fadeSec));
          groundScale = bodyRadius * (2.5 - p * 0.35);
          groundOpacity = 0.69 * (1 - p);
        }
        groundDarkMesh.scale.set(groundScale, 1, groundScale);
        groundGlowMesh.scale.set(groundScale, 1, groundScale);
        groundDarkMat.uniforms.uOpacity.value = groundOpacity;
        groundGlowMat.uniforms.uOpacity.value = groundOpacity;
        groundGlowMat.uniforms.uTime.value = elapsed;

        // 2. Dai sang xoan
        if (burstStarted) {
          burstElapsed += dt;
          const bP = Math.min(1, burstElapsed / (burstSec + fadeSec * 0.45));
          ribbonMat.uniforms.uProgress.value = bP;
          ribbonMesh.rotation.y = burstElapsed * 2.4;

          let rOp = 1.0;
          if (bP < 0.15) {
            rOp = bP / 0.15;
          } else if (bP > 0.65) {
            rOp = Math.max(0, 1 - (bP - 0.65) / 0.35);
          }
          ribbonMat.uniforms.uOpacity.value = rOp * 0.9;
          if (bP >= 1) ribbonMesh.visible = false;
        }

        // 3. Hat sang bam theo nguoi choi phan nao
        if (burstStarted) {
          const followFactor = 0.72;
          const drag = phase === 'fade' ? Math.exp(-dt * 2.4) : Math.exp(-dt * 0.8);

          for (let i = 0; i < maxParticles; i++) {
            if (!pActive[i]) continue;
            pAge[i] += dt;
            if (pAge[i] < 0) {
              px[i] += dx;
              pz[i] += dz;
              aAlpha[i] = 0;
              continue;
            }
            const u = pAge[i] / pLife[i];
            if (u >= 1) {
              pActive[i] = 0;
              aAlpha[i] = 0;
              _dummy.position.set(0, -100, 0);
              _dummy.scale.set(0.001, 0.001, 0.001);
              _dummy.updateMatrix();
              pMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }

            vx[i] *= drag;
            vz[i] *= drag;
            vy[i] *= (phase === 'fade' ? Math.exp(-dt * 1.5) : 1);

            px[i] += vx[i] * dt + dx * followFactor;
            py[i] += vy[i] * dt;
            pz[i] += vz[i] * dt + dz * followFactor;

            pRoll[i] += pRollSpd[i] * dt;

            const isPlus = aShape[i] > 0.5 && aShape[i] < 1.5;
            let alpha = 1.0;
            if (u < 0.16) {
              alpha = u / 0.16;
            } else if (isPlus) {
              // Dau cong giu ro lau hon roi moi tan dan
              if (u > 0.52) {
                alpha = Math.pow(1 - (u - 0.52) / 0.48, 1.2);
              }
            } else {
              alpha = Math.pow(1 - (u - 0.16) / 0.84, 1.35);
            }
            aAlpha[i] = alpha * 0.95;

            const s = pSize[i] * (0.78 + 0.32 * Math.sin(u * Math.PI));
            _dummy.position.set(px[i], py[i], pz[i]);
            _rollQuat.setFromAxisAngle(_zAxis, pRoll[i]);
            _dummy.quaternion.copy(_camQuat).multiply(_rollQuat);
            _dummy.scale.set(s, s, s);
            _dummy.updateMatrix();
            pMesh.setMatrixAt(i, _dummy.matrix);
          }

          pMesh.instanceMatrix.needsUpdate = true;
          pGeo.attributes.aAlpha.needsUpdate = true;
        }

        if (tSec >= totalSec) {
          done = true;
        }
      },

      isDone() {
        return done;
      },

      dispose() {
        scene.remove(root);
        scene.remove(pMesh);
        groundDarkMat.dispose();
        groundGlowMat.dispose();
        ribbonMat.dispose();
        pMat.dispose();
        pGeo.dispose();
      }
    };
  }
};

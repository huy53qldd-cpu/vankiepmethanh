// src/vfx/effects/tinh_linh_cay_goi_re.js
import * as THREE from 'three';
import { faceFixedCamera } from './_khoi/camera_facing.js';
import { createDatNutMaterial } from '../shaders/dat_nut_shader.js';

// Mau rieng cua Tinh linh cay goi re (tuong phan ca nen gach sang lan nen toi, khong dung mau tim)
const COLOR_WOOD_BASE = 0x2e231c;
const COLOR_WOOD_MID = 0x4a3a2c;
const COLOR_WOOD_MOSS = 0xa9c95a;
const COLOR_WOOD_TIP = 0xd8ec9a;
const COLOR_WOOD_EMISSIVE = 0x18220d;
const COLOR_CRACK_DARK = 0x1e140c;
const COLOR_CRACK_RIM = 0x7c5d3e;
const COLOR_DIRT_ROCK = 0x785c40;
const COLOR_DUST = 0x8f795c;

const DUST_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

const DUST_FRAG = [
  'varying vec2 vUv;',
  'uniform vec3 uColor;',
  'uniform float uOpacity;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float soft = pow(1.0 - smoothstep(0.15, 1.0, r), 1.6);',
  '  float alpha = soft * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(uColor, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

let sharedCrackGeo = null;
let sharedRootGeo = null;
let sharedRootMat = null;
let sharedRockGeo = null;
let sharedRockMat = null;
let sharedDustGeo = null;
let sharedDustMat = null;

function getCrackGeo() {
  if (!sharedCrackGeo) {
    const geo = new THREE.PlaneGeometry(2.0, 2.0);
    geo.rotateX(-Math.PI * 0.5);
    sharedCrackGeo = geo;
  }
  return sharedCrackGeo;
}

function getRootGeo() {
  if (!sharedRootGeo) {
    // Bat dau tu duoi dat (y = -0.3) de mat dat cat ngang than re, hoi van va chuc vao tam (+Z)
    const pts = [
      new THREE.Vector3(0.0, -0.3, -0.04),
      new THREE.Vector3(0.035, 0.14, 0.04),
      new THREE.Vector3(-0.04, 0.6, 0.22),
      new THREE.Vector3(0.02, 1.0, 0.46)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubularSegments = 14;
    const radialSegments = 7;
    const geo = new THREE.TubeGeometry(curve, tubularSegments, 0.17, radialSegments, false);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cBase = new THREE.Color(COLOR_WOOD_BASE);
    const cMid = new THREE.Color(COLOR_WOOD_MID);
    const cMoss = new THREE.Color(COLOR_WOOD_MOSS);
    const cTip = new THREE.Color(COLOR_WOOD_TIP);
    const cTmp = new THREE.Color();

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const center = curve.getPointAt(t);
      const h = THREE.MathUtils.clamp(center.y, 0.0, 1.0);
      // Thuon deu tu goc toi ngon
      const taper = Math.max(0.02, Math.pow(1.0 - t, 0.85));

      // Goc nau den lanh -> giua nau sam -> 45% phia ngon chuyen nhanh sang reu sang va dau nhon sang
      if (h < 0.55) {
        cTmp.copy(cBase).lerp(cMid, h / 0.55);
      } else if (h < 0.85) {
        cTmp.copy(cMid).lerp(cMoss, (h - 0.55) / 0.3);
      } else {
        cTmp.copy(cMoss).lerp(cTip, (h - 0.85) / 0.15);
      }

      for (let j = 0; j <= radialSegments; j++) {
        const idx = i * (radialSegments + 1) + j;
        const dx = pos.getX(idx) - center.x;
        const dy = pos.getY(idx) - center.y;
        const dz = pos.getZ(idx) - center.z;

        // Lech ban kinh go ghe 10..18% theo dinh, giam dan ve ngon
        const wave = Math.sin(i * 2.1 + j * 1.7) * Math.cos(i * 0.9 - j * 2.3);
        const bump = 1.0 + 0.15 * wave * (1.0 - t * 0.6);
        const rScale = taper * bump;

        pos.setXYZ(
          idx,
          center.x + dx * rScale,
          center.y + dy * rScale,
          center.z + dz * rScale
        );

        colors[idx * 3] = cTmp.r;
        colors[idx * 3 + 1] = cTmp.g;
        colors[idx * 3 + 2] = cTmp.b;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    sharedRootGeo = geo;
  }
  return sharedRootGeo;
}

function getRootMat() {
  if (!sharedRootMat) {
    sharedRootMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      emissive: COLOR_WOOD_EMISSIVE,
      emissiveIntensity: 0.45,
      transparent: false,
      depthWrite: true,
      blending: THREE.NormalBlending
    });
  }
  return sharedRootMat;
}

function getRockGeo() {
  if (!sharedRockGeo) {
    sharedRockGeo = new THREE.DodecahedronGeometry(0.045, 0);
  }
  return sharedRockGeo;
}

function getRockMat() {
  if (!sharedRockMat) {
    sharedRockMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: true,
      blending: THREE.NormalBlending
    });
  }
  return sharedRockMat;
}

function getDustGeo() {
  if (!sharedDustGeo) {
    sharedDustGeo = new THREE.PlaneGeometry(0.5, 0.5);
  }
  return sharedDustGeo;
}

function getDustMat() {
  if (!sharedDustMat) {
    sharedDustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(COLOR_DUST) },
        uOpacity: { value: 0.32 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending
    });
  }
  return sharedDustMat;
}

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export default {
  id: 'tinh_linh_cay_goi_re',
  budget: { low: 20, mid: 50, high: 120 },

  create(ctx) {
    const scene = ctx.scene;
    const quality = ctx.quality || 'mid';
    const radius = ctx.radius !== undefined ? ctx.radius : 1.5;

    const timing = ctx.timing || { charge: 100, burst: 400, fade: 400 };
    const tCharge = Math.max(20, timing.charge || 100) * 0.001;
    const tBurst = Math.max(50, timing.burst || 400) * 0.001;
    const tFade = Math.max(50, timing.fade || 400) * 0.001;

    const center = ctx.targetPoint
      ? ctx.targetPoint.clone()
      : (ctx.origin ? ctx.origin.clone() : new THREE.Vector3());
    center.y = 0;

    const rootGroup = new THREE.Group();
    rootGroup.position.copy(center);

    // 1. Vet nut dat toa tu giua ra
    const crackMat = createDatNutMaterial(COLOR_CRACK_DARK, COLOR_CRACK_RIM);
    const crackMesh = new THREE.Mesh(getCrackGeo(), crackMat);
    crackMesh.position.y = 0.045;
    crackMesh.scale.set(radius, 1, radius);
    crackMesh.renderOrder = 22;
    rootGroup.add(crackMesh);

    // 2. 4-6 re chinh (+ re con sat ben o muc Trung/Cao)
    const rootCount = quality === 'low' ? 4 : (quality === 'mid' ? 5 : 6);
    const rootGeo = getRootGeo();
    const rootMat = getRootMat();
    const roots = [];

    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < rootCount; i++) {
      const ang = baseAngle + (i / rootCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
      const dist = radius * (0.68 + Math.random() * 0.16);
      const height = 1.05 + Math.random() * 0.55;
      const thickness = 0.92 + Math.random() * 0.18;
      const hiddenY = -height * 1.08;

      const mesh = new THREE.Mesh(rootGeo, rootMat);
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist;
      mesh.position.set(rx, hiddenY, rz);
      mesh.rotation.y = Math.atan2(-rx, -rz) + (Math.random() - 0.5) * 0.16;
      mesh.scale.set(thickness, height, thickness);
      mesh.visible = false;
      rootGroup.add(mesh);

      const delay = (i % 3) * Math.min(0.025, tBurst * 0.06);
      roots.push({
        mesh: mesh,
        hiddenY: hiddenY,
        delay: delay
      });

      // Re con moc sat ben (cao ~45%, manh hon), bo o muc Thap
      if (quality !== 'low') {
        const subAng = ang + (i % 2 === 0 ? 1 : -1) * (0.16 + Math.random() * 0.08);
        const subDist = Math.min(radius * 0.92, dist + (Math.random() - 0.3) * 0.18);
        const subHeight = height * (0.42 + Math.random() * 0.08);
        const subThick = thickness * 0.62;
        const subHiddenY = -subHeight * 1.08;

        const subMesh = new THREE.Mesh(rootGeo, rootMat);
        const sx = Math.cos(subAng) * subDist;
        const sz = Math.sin(subAng) * subDist;
        subMesh.position.set(sx, subHiddenY, sz);
        subMesh.rotation.y = Math.atan2(-sx, -sz) + (Math.random() - 0.5) * 0.35;
        subMesh.scale.set(subThick, subHeight, subThick);
        subMesh.visible = false;
        rootGroup.add(subMesh);

        roots.push({
          mesh: subMesh,
          hiddenY: subHiddenY,
          delay: delay + Math.min(0.02, tBurst * 0.05)
        });
      }
    }

    // 3. Dat da (MeshLambertMaterial) va bui mem (quay ve camera)
    const totalBudget = quality === 'low' ? 20 : (quality === 'mid' ? 50 : 120);
    const rockCount = Math.floor(totalBudget * 0.65);
    const dustCount = totalBudget - rockCount;

    const rockMat = getRockMat().clone();
    const rockMesh = new THREE.InstancedMesh(getRockGeo(), rockMat, rockCount);
    rockMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rockMesh.frustumCulled = false;
    rockMesh.renderOrder = 25;

    const cDirt = new THREE.Color(COLOR_DIRT_ROCK);
    const rocks = [];
    const activeWindow = tBurst + tFade;

    for (let i = 0; i < rockCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = radius * (0.48 + Math.random() * 0.42);
      const outSpd = 0.65 + Math.random() * 1.65;
      const upSpd = 2.4 + Math.random() * 2.6;

      rocks.push({
        x: Math.cos(ang) * dist,
        y: 0.05,
        z: Math.sin(ang) * dist,
        vx: Math.cos(ang) * outSpd,
        vy: upSpd,
        vz: Math.sin(ang) * outSpd,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 9.0,
        vry: (Math.random() - 0.5) * 9.0,
        vrz: (Math.random() - 0.5) * 9.0,
        scale: 0.68 + Math.random() * 0.62,
        age: 0,
        life: Math.max(0.15, activeWindow * (0.55 + Math.random() * 0.4)),
        active: false
      });

      _tmpColor.copy(cDirt).multiplyScalar(0.75 + Math.random() * 0.4);
      rockMesh.setColorAt(i, _tmpColor);

      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      rockMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (rockMesh.instanceColor) {
      rockMesh.instanceColor.needsUpdate = true;
    }
    rockMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(rockMesh);

    const dustMat = getDustMat().clone();
    const dustMesh = new THREE.InstancedMesh(getDustGeo(), dustMat, dustCount);
    dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    dustMesh.frustumCulled = false;
    dustMesh.renderOrder = 24;

    const dusts = [];
    for (let i = 0; i < dustCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = radius * (0.4 + Math.random() * 0.48);
      const outSpd = 0.45 + Math.random() * 1.1;

      dusts.push({
        x: Math.cos(ang) * dist,
        y: 0.12 + Math.random() * 0.14,
        z: Math.sin(ang) * dist,
        vx: Math.cos(ang) * outSpd,
        vy: 0.55 + Math.random() * 0.85,
        vz: Math.sin(ang) * outSpd,
        roll: Math.random() * Math.PI * 2,
        vroll: (Math.random() - 0.5) * 2.0,
        baseScale: 0.75 + Math.random() * 0.8,
        age: 0,
        life: Math.max(0.15, activeWindow * (0.6 + Math.random() * 0.35)),
        active: false
      });

      _dummy.position.set(0, -100, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;
    rootGroup.add(dustMesh);

    scene.add(rootGroup);

    let elapsed = 0;
    let burstStarted = false;

    function triggerBurst() {
      if (burstStarted) return;
      burstStarted = true;
      for (let i = 0; i < rockCount; i++) {
        rocks[i].active = true;
      }
      for (let i = 0; i < dustCount; i++) {
        dusts[i].active = true;
      }
    }

    return {
      onPhase(phase) {
        if (phase === 'burst') {
          triggerBurst();
        }
      },

      update(dt) {
        elapsed += dt;

        const burstStart = tCharge;
        const burstEnd = tCharge + tBurst;

        if (elapsed < burstStart) {
          const p = THREE.MathUtils.clamp(elapsed / tCharge, 0, 1);
          crackMat.uniforms.uProgress.value = p;
          crackMat.uniforms.uOpacity.value = 0.85;
        } else if (elapsed < burstEnd) {
          crackMat.uniforms.uProgress.value = 1.0;
          crackMat.uniforms.uOpacity.value = 0.9;
          triggerBurst();
        } else {
          const pFade = THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1);
          crackMat.uniforms.uProgress.value = 1.0;
          crackMat.uniforms.uOpacity.value = 0.9 * (1.0 - pFade);
        }

        if (elapsed >= burstStart) {
          const riseDur = Math.max(0.04, tBurst * 0.25);
          for (let i = 0; i < roots.length; i++) {
            const rt = roots[i];
            if (elapsed < burstEnd) {
              const tRise = THREE.MathUtils.clamp((elapsed - burstStart - rt.delay) / riseDur, 0, 1);
              const eased = 1.0 - Math.pow(1.0 - tRise, 3.0);
              rt.mesh.visible = tRise > 0.001;
              rt.mesh.position.y = rt.hiddenY * (1.0 - eased);
            } else {
              const tRetract = THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1);
              const eased = tRetract * tRetract;
              rt.mesh.position.y = rt.hiddenY * eased;
              rt.mesh.visible = tRetract < 0.99;
            }
          }
        }

        if (burstStarted) {
          const fadeMul = elapsed > burstEnd
            ? (1.0 - THREE.MathUtils.clamp((elapsed - burstEnd) / tFade, 0, 1))
            : 1.0;
          rockMat.opacity = 0.95 * fadeMul;
          dustMat.uniforms.uOpacity.value = 0.32 * fadeMul;

          for (let i = 0; i < rockCount; i++) {
            const pt = rocks[i];
            if (!pt.active) continue;
            pt.age += dt;
            const t = pt.age / pt.life;
            if (t >= 1.0) {
              _dummy.scale.set(0, 0, 0);
              _dummy.updateMatrix();
              rockMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            pt.vy -= 10.5 * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.z += pt.vz * dt;
            if (pt.y < 0.025) {
              pt.y = 0.025;
              pt.vy *= -0.2;
              pt.vx *= 0.5;
              pt.vz *= 0.5;
            }
            pt.rx += pt.vrx * dt;
            pt.ry += pt.vry * dt;
            pt.rz += pt.vrz * dt;

            const s = pt.scale * (1.0 - THREE.MathUtils.smoothstep(t, 0.72, 1.0));
            _dummy.position.set(pt.x, pt.y, pt.z);
            _dummy.rotation.set(pt.rx, pt.ry, pt.rz);
            _dummy.scale.set(s, s, s);
            _dummy.updateMatrix();
            rockMesh.setMatrixAt(i, _dummy.matrix);
          }
          rockMesh.instanceMatrix.needsUpdate = true;

          const dustDamp = Math.exp(-2.8 * dt);
          for (let i = 0; i < dustCount; i++) {
            const pt = dusts[i];
            if (!pt.active) continue;
            pt.age += dt;
            const t = pt.age / pt.life;
            if (t >= 1.0) {
              _dummy.scale.set(0, 0, 0);
              _dummy.updateMatrix();
              dustMesh.setMatrixAt(i, _dummy.matrix);
              continue;
            }
            pt.vx *= dustDamp;
            pt.vz *= dustDamp;
            pt.vy -= 0.9 * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.z += pt.vz * dt;
            if (pt.y < 0.08) {
              pt.y = 0.08;
              pt.vy = 0;
            }
            pt.roll += pt.vroll * dt;

            const expand = 0.45 + 1.2 * THREE.MathUtils.smoothstep(t, 0.0, 0.75);
            const shrinkOut = 1.0 - THREE.MathUtils.smoothstep(t, 0.75, 1.0);
            const s = pt.baseScale * expand * shrinkOut;

            _dummy.position.set(pt.x, pt.y, pt.z);
            faceFixedCamera(_dummy, pt.roll);
            _dummy.scale.set(s, s, s);
            _dummy.updateMatrix();
            dustMesh.setMatrixAt(i, _dummy.matrix);
          }
          dustMesh.instanceMatrix.needsUpdate = true;
        }
      },

      isDone() {
        return false;
      },

      dispose() {
        scene.remove(rootGroup);
        crackMat.dispose();
        rockMat.dispose();
        rockMesh.dispose();
        dustMat.dispose();
        dustMesh.dispose();
      }
    };
  }
};

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Bloom } from './render/Bloom.js';
import { VfxManager } from './vfx/VfxManager.js';
import { Sound } from './audio/Sound.js';
import { loadBronzeBoss, makeBronzeColossus } from './render/bronzeBoss.js';
import { makeStake } from './render/stake.js';
import { loadHeroActionA, makeHeroActionA } from './render/heroActionA.js';

import sanUrl from './assets/phe-tich/san.jpg?url';
import tuongUrl from './assets/phe-tich/tuong.jpg?url';
import trongUrl from './assets/phong-mau/trong_dong.jpg?url';
import truBieuUrl from './assets/do-vat/tru_bieu.glb?url';

// Bản thử nghiệm độc lập Gameplay 3D Hướng A & Lai B→A (không ảnh hưởng index.html):
// - Thánh địa Đỉnh Vực Mây Đông Sơn 3 bậc cao thấp thật (0.00m -> 0.22m -> 0.44m -> 0.64m) để kiểm chứng 2-Bone Foot IK.
// - Đối đầu Chiến Thần Trống Đồng Ngọc Lũ 4.63m + Cọc Trấn Yểm Tầng I + Bầu trời bão Trống Đồng chim Lạc.
// - Góc máy A (Sau vai 3.8m tự khóa mềm vào Boss) <-> Góc máy B (Chéo cao 11.5m) <-> Tự động trượt B->A khi bước qua cổng.
// - Lướt Tàn Ảnh hủy mọi đòn + Chậm thời gian (Bullet-time 0.18x) khi né sát lưỡi kiếm + Đỡ kiếm hai tay tóe lửa trượt lùi.

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const wrapPi = (a) => {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
};

// Hàm độ cao mặt đất 3D có bậc tam cấp & tế đàn rộng 44m thoáng đãng (Bán kính 22.0m — gấp 3 lần diện tích cũ!)
const ARENA_R = 22.0;
const STAKE_Z = -16.8;
function getSanctuaryHeight(x, z) {
  const r = Math.hypot(x, z);
  // 1. Cầu đá dẫn vào từ phía Nam (z: +21.2 .. +31.0, rộng +-3.2m)
  if (z > 20.8 && Math.abs(x) <= 3.4) {
    if (z >= 23.6) return 0.0;
    if (z >= 22.8) return 0.16;
    if (z >= 22.0) return 0.32;
    return 0.48;
  }
  // 2. Bệ cao Cọc Trấn Yểm phương Bắc (tâm (0, -16.8), bán kính 2.6m)
  const dStake = Math.hypot(x, z - STAKE_Z);
  if (dStake < 2.05) return 0.82;
  if (dStake < 2.75) return 0.66;

  // 3. Tâm mặt Trống Đồng rộng 16.4m giữa sân (bán kính 8.2m, cao 0.64m)
  if (r < 7.8) return 0.64;
  if (r < 8.35) return 0.56;

  // 4. Vành sân tế đàn chính rộng thênh thang (bán kính 22.0m)
  if (r <= ARENA_R + 0.5) return 0.48;
  return 0.0;
}

// Giới hạn biên di chuyển trên cầu đá + sân tế đàn rộng 44m
function constrainArenaPos(pos, radius = 0.45) {
  if (pos.z > 20.6 && Math.abs(pos.x) < 3.15 - radius && pos.z < 30.0) {
    pos.x = clamp(pos.x, -(3.15 - radius), 3.15 - radius);
    pos.z = clamp(pos.z, 20.6, 30.0);
    return;
  }
  const maxR = ARENA_R - radius;
  const r = Math.hypot(pos.x, pos.z);
  if (r > maxR) {
    if (pos.z > 19.8 && Math.abs(pos.x) < 2.8) {
      pos.x = clamp(pos.x, -2.7, 2.7);
      pos.z = Math.min(pos.z, 30.0);
    } else {
      pos.x *= maxR / r;
      pos.z *= maxR / r;
    }
  }
  // Chắn Cọc Trấn Yểm cứng tại (0, STAKE_Z)
  const dxS = pos.x;
  const dzS = pos.z - STAKE_Z;
  const dS = Math.hypot(dxS, dzS);
  const minS = 0.95 + radius;
  if (dS < minS && dS > 1e-4) {
    pos.x += (dxS / dS) * (minS - dS);
    pos.z += (dzS / dS) * (minS - dS);
  }
}

// Vành cảnh báo đòn Boss 3D cao 0.58m (nhìn từ góc thấp sau vai 19° vẫn đọc mép cực chuẩn!)
function createElevatedTelegraph(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  // Vành lửa đồng dựng đứng 3D
  const wallGeo = new THREE.CylinderGeometry(1, 1, 0.58, 48, 1, true);
  wallGeo.translate(0, 0.29, 0);
  const wallMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uArc: { value: Math.PI * 2 },
      uColor: { value: new THREE.Color(0xff5e1f) },
      uHot: { value: new THREE.Color(0xffe484) },
    },
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vLocal;',
      'void main() {',
      '  vUv = uv;',
      '  vLocal = position;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uProgress;',
      'uniform float uArc;',
      'uniform vec3 uColor;',
      'uniform vec3 uHot;',
      'varying vec2 vUv;',
      'varying vec3 vLocal;',
      'void main() {',
      '  float ang = atan(vLocal.x, vLocal.z);',
      '  if (abs(ang) > uArc * 0.5) discard;',
      '  float baseRim = 1.0 - smoothstep(0.0, 0.22, vUv.y);',
      '  float wave = 0.5 + 0.5 * sin(ang * 14.0 - uTime * 9.0 + vUv.y * 6.0);',
      '  float flame = (1.0 - vUv.y) * (0.55 + 0.45 * wave);',
      '  float urgent = smoothstep(0.62, 0.96, uProgress);',
      '  vec3 col = mix(uColor, uHot, clamp(baseRim * 0.8 + urgent * 0.65, 0.0, 1.0));',
      '  float alpha = clamp(flame * (0.42 + 0.48 * uProgress) + baseRim * 0.55, 0.0, 0.92);',
      '  if (alpha < 0.01) discard;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);

  // Vòng nền mặt đất lấp đầy theo tiến độ đòn đánh
  const floorGeo = new THREE.CircleGeometry(1, 48);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uArc: { value: Math.PI * 2 },
      uColor: { value: new THREE.Color(0xff4a18) },
    },
    vertexShader: [
      'varying vec3 vPos;',
      'void main() {',
      '  vPos = position;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uProgress;',
      'uniform float uArc;',
      'uniform vec3 uColor;',
      'varying vec3 vPos;',
      'void main() {',
      '  float r = length(vPos.xz);',
      '  float ang = atan(vPos.x, vPos.z);',
      '  if (r > 1.0 || abs(ang) > uArc * 0.5) discard;',
      '  float fill = step(r, uProgress);',
      '  float edge = smoothstep(0.88, 0.99, r);',
      '  float a = fill * 0.22 + edge * 0.55;',
      '  gl_FragColor = vec4(uColor, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0.03;

  group.add(floorMesh, wallMesh);

  return {
    show(pos, yaw, radius, arcRad, progress, time) {
      group.visible = true;
      group.position.set(pos.x, getSanctuaryHeight(pos.x, pos.z) + 0.02, pos.z);
      group.rotation.y = yaw;
      wallMesh.scale.set(radius, 1, radius);
      floorMesh.scale.set(radius, 1, radius);
      wallMat.uniforms.uProgress.value = progress;
      wallMat.uniforms.uArc.value = arcRad;
      wallMat.uniforms.uTime.value = time;
      floorMat.uniforms.uProgress.value = progress;
      floorMat.uniforms.uArc.value = arcRad;
    },
    hide() {
      group.visible = false;
    },
  };
}

// Chớp sao vàng gắn trên lưỡi Đại Kiếm 3.08m của Boss báo khoảnh khắc Vàng để Đỡ Kiếm (Parry) hoặc Lướt Bullet-Time
function createBladeGlint(scene) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uIntensity: { value: 0 },
      uColor: { value: new THREE.Color(0xffdf72) },
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uIntensity;',
      'uniform vec3 uColor;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float crossRay = exp(-abs(p.x) * 16.0) * (1.0 - smoothstep(0.0, 1.0, abs(p.y)))',
      '                 + exp(-abs(p.y) * 16.0) * (1.0 - smoothstep(0.0, 1.0, abs(p.x)));',
      '  float core = exp(-r * 5.5);',
      '  float a = clamp((crossRay * 0.85 + core * 1.1) * uIntensity, 0.0, 1.0);',
      '  if (a < 0.01) discard;',
      '  vec3 col = mix(uColor, vec3(1.0), core * 0.85);',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), mat);
  sprite.visible = false;
  sprite.renderOrder = 25;
  scene.add(sprite);

  return {
    update(worldPos, camera, intensity, time) {
      if (intensity <= 0.02) {
        sprite.visible = false;
        return;
      }
      sprite.visible = true;
      sprite.position.copy(worldPos);
      sprite.quaternion.copy(camera.quaternion);
      sprite.rotateZ(time * 3.5);
      const s = 0.85 + intensity * 0.75;
      sprite.scale.setScalar(s);
      mat.uniforms.uIntensity.value = intensity;
    },
  };
}

// Khói bụi mờ tự nhiên dưới đế giày khi Phanh chân dừng gấp hoặc Trượt lùi đỡ kiếm vạn cân (billboard mềm, không dùng khối cầu đặc)
function createBootDustPool(scene) {
  const puffs = [];
  const geo = new THREE.PlaneGeometry(0.65, 0.65);
  const protoMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.4 },
      uColor: { value: new THREE.Color(0xcab694) },
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'uniform vec3 uColor;',
      'varying vec2 vUv;',
      'void main() {',
      '  vec2 p = vUv * 2.0 - 1.0;',
      '  float r = length(p);',
      '  float soft = pow(clamp(1.0 - r, 0.0, 1.0), 2.1);',
      '  float a = soft * uOpacity;',
      '  if (a < 0.008) discard;',
      '  gl_FragColor = vec4(uColor, a);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
  });

  return {
    emit(x, y, z, count = 4, dirX = 0, dirZ = 0) {
      for (let i = 0; i < count && puffs.length < 36; i++) {
        const m = new THREE.Mesh(geo, protoMat.clone());
        m.position.set(x + (Math.random() - 0.5) * 0.34, y + 0.14, z + (Math.random() - 0.5) * 0.34);
        m.scale.setScalar(0.55 + Math.random() * 0.5);
        scene.add(m);
        puffs.push({
          mesh: m,
          vx: dirX * (0.65 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.95,
          vy: 0.32 + Math.random() * 0.55,
          vz: dirZ * (0.65 + Math.random() * 0.9) + (Math.random() - 0.5) * 0.95,
          rot: Math.random() * Math.PI * 2,
          age: 0,
          life: 0.34 + Math.random() * 0.2,
        });
      }
    },
    update(dt, camera) {
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        const k = p.age / p.life;
        if (k >= 1) {
          scene.remove(p.mesh);
          p.mesh.material.dispose();
          puffs.splice(i, 1);
          continue;
        }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vx *= 1 - dt * 3.8;
        p.vz *= 1 - dt * 3.8;
        if (camera) {
          p.mesh.quaternion.copy(camera.quaternion);
          p.mesh.rotateZ(p.rot + p.age * 1.6);
        }
        p.mesh.scale.addScalar(dt * 1.45);
        p.mesh.material.uniforms.uOpacity.value = 0.36 * (1 - k) * (1 - k);
      }
    },
  };
}

// Dựng kiến trúc 3D Thánh Địa Đỉnh Vực Mây Đông Sơn (3 tầng bậc đá, biển mây bão, núi xa, Trụ Biểu tự mờ khi chắn camera)
async function buildSanctuaryWorld(scene, vfx) {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();
  const [sanTex, tuongTex, trongTex, truGltf] = await Promise.all([
    texLoader.loadAsync(sanUrl),
    texLoader.loadAsync(tuongUrl),
    texLoader.loadAsync(trongUrl),
    gltfLoader.loadAsync(truBieuUrl),
  ]);

  for (const t of [sanTex, tuongTex]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
  }
  trongTex.colorSpace = THREE.SRGBColorSpace;

  const sanRepeat = sanTex.clone();
  sanRepeat.needsUpdate = true;
  sanRepeat.repeat.set(7, 7);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: sanRepeat,
    color: 0x9c8e7b,
    roughness: 0.84,
    metalness: 0.12,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tuongTex,
    color: 0x7c7060,
    roughness: 0.88,
    metalness: 0.15,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xc9963e,
    roughness: 0.42,
    metalness: 0.65,
    emissive: 0x3b2406,
    emissiveIntensity: 0.45,
  });

  const world = new THREE.Group();
  scene.add(world);

  // 1. Vòm bầu trời đêm sấm chớp Đông Sơn (quan trọng khi hạ camera xuống góc 19° nhìn ngang chân trời!)
  const skyGeo = new THREE.SphereGeometry(150, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: [
      'varying vec3 vWorld;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorld = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uFlash;',
      'varying vec3 vWorld;',
      'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float noise(vec2 p) {',
      '  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
      '}',
      'void main() {',
      '  vec3 d = normalize(vWorld);',
      '  float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 abyss = vec3(0.03, 0.035, 0.06);',
      '  vec3 horizon = vec3(0.11, 0.09, 0.12);',
      '  vec3 zenith = vec3(0.04, 0.06, 0.11);',
      '  vec3 col = mix(abyss, horizon, smoothstep(0.32, 0.52, h));',
      '  col = mix(col, zenith, smoothstep(0.52, 0.92, h));',
      '  vec2 cuv = d.xz / max(0.18, abs(d.y) + 0.14) * 1.8;',
      '  float c1 = noise(cuv + vec2(uTime * 0.04, -uTime * 0.03));',
      '  float c2 = noise(cuv * 2.4 - vec2(uTime * 0.07, uTime * 0.05));',
      '  float cloud = smoothstep(0.35, 0.85, c1 * 0.6 + c2 * 0.4) * smoothstep(0.46, 0.72, h);',
      '  col += vec3(0.24, 0.18, 0.10) * cloud * (0.35 + uFlash * 1.4);',
      '  float vein = smoothstep(0.78, 0.95, c2) * cloud;',
      '  col += vec3(0.95, 0.72, 0.30) * vein * (0.22 + uFlash * 1.8);',
      '  // Hào quang Trống Đồng Đông Sơn 12 cánh ẩn hiện trực tiếp trên vòm mây phương Bắc (không có cạnh phẳng cắt sàn!)',
      '  vec3 northCenter = normalize(vec3(0.0, 0.44, -0.90));',
      '  float dNorth = acos(clamp(dot(d, northCenter), -1.0, 1.0));',
      '  if (dNorth < 0.42) {',
      '    vec3 rightA = normalize(cross(vec3(0.0, 1.0, 0.0), northCenter));',
      '    vec3 upA = cross(northCenter, rightA);',
      '    vec2 dp = vec2(dot(d, rightA), dot(d, upA)) / 0.36;',
      '    float dr = length(dp);',
      '    float da = atan(dp.y, dp.x) + uTime * 0.14;',
      '    float ring1 = smoothstep(0.90, 0.94, dr) * (1.0 - smoothstep(0.96, 1.0, dr));',
      '    float ring2 = smoothstep(0.62, 0.65, dr) * (1.0 - smoothstep(0.68, 0.71, dr));',
      '    float ring3 = smoothstep(0.32, 0.34, dr) * (1.0 - smoothstep(0.36, 0.39, dr));',
      '    float star = pow(abs(cos(da * 6.0)), 10.0) * smoothstep(0.06, 0.14, dr) * (1.0 - smoothstep(0.28, 0.33, dr));',
      '    float teeth = step(0.1, sin(da * 36.0)) * smoothstep(0.75, 0.78, dr) * (1.0 - smoothstep(0.84, 0.87, dr));',
      '    float motif = clamp(ring1 + ring2 * 0.8 + ring3 * 0.75 + star * 0.95 + teeth * 0.55, 0.0, 1.0);',
      '    motif *= (1.0 - smoothstep(0.92, 1.0, dr));',
      '    col += vec3(0.96, 0.72, 0.28) * motif * (0.20 + 0.08 * sin(uTime * 1.8) + uFlash * 0.55);',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    side: THREE.BackSide,
    depthWrite: false,
  });
  world.add(new THREE.Mesh(skyGeo, skyMat));

  // 2. Biển mây cuộn dưới chân vách đá vực sâu (y = -3.2m) + dãy núi đá vôi sừng sững xa xa
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'varying vec2 vUv;',
      'float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float vn(vec2 p) {',
      '  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);',
      '}',
      'void main() {',
      '  vec2 p = (vUv - 0.5) * 2.0;',
      '  float r = length(p);',
      '  float n = vn(p * 5.5 + vec2(uTime * 0.06, -uTime * 0.04)) * 0.65 + vn(p * 11.0 - uTime * 0.08) * 0.35;',
      '  vec3 darkMist = vec3(0.05, 0.06, 0.09);',
      '  vec3 amberMist = vec3(0.20, 0.16, 0.13);',
      '  vec3 col = mix(darkMist, amberMist, smoothstep(0.28, 0.82, n));',
      '  float alpha = (1.0 - smoothstep(0.55, 0.98, r)) * 0.92;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
  });
  const seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), seaMat);
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = -3.1;
  world.add(seaMesh);

  // Dãy núi đá vôi trùng điệp mờ sương (dựng bằng vành địa hình FBM uốn lượn tự nhiên, không dùng chóp kim tự tháp nhọn)
  const ridgeSegs = 128;
  const ridgeGeo = new THREE.CylinderGeometry(72, 82, 26, ridgeSegs, 8, true);
  const rPos = ridgeGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const ang = Math.atan2(vx, vz);
    const hNorm = (vy + 13) / 26; // 0 ở chân, 1 ở đỉnh
    // Chừa khe vực thoáng phía Nam cho cầu đá
    const southGate = 1 - Math.exp(-Math.pow(wrapPi(ang) / 0.35, 2)) * 0.75;
    // Đỉnh núi đá vôi karst lượn sóng mềm kiểu Ninh Bình / Hà Giang
    const karst =
      0.52 * Math.sin(ang * 5.0 + 0.4) +
      0.32 * Math.cos(ang * 11.0 - 1.1) +
      0.18 * Math.sin(ang * 19.0 + 2.3) +
      0.09 * Math.cos(ang * 31.0);
    const peakH = (0.45 + 0.55 * clamp01(0.5 + karst * 0.65)) * southGate;
    const radialJitter = 1 + 0.08 * Math.sin(ang * 9.0 + hNorm * 3.0);
    rPos.setXYZ(i, vx * radialJitter, -11 + hNorm * peakH * 24, vz * radialJitter);
  }
  ridgeGeo.computeVertexNormals();
  const ridgeMat = new THREE.ShaderMaterial({
    vertexShader: [
      'varying float vY;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vY = wp.y;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'varying float vY;',
      'void main() {',
      '  float mist = 1.0 - smoothstep(-6.0, 10.5, vY);',
      '  vec3 rock = vec3(0.06, 0.065, 0.095);',
      '  vec3 fogCol = vec3(0.12, 0.10, 0.13);',
      '  vec3 col = mix(rock, fogCol, clamp(mist * 0.85, 0.0, 1.0));',
      '  float alpha = smoothstep(-10.5, -4.0, vY);',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  world.add(new THREE.Mesh(ridgeGeo, ridgeMat));

  // 3. Thân đá vách vực đỡ Tế Đàn Chính rộng 44m (openEnded = true: KHÔNG vẽ nắp đáy/đỉnh để tuyệt đối không Z-fight nháy chồng với mặt sàn!)
  sanRepeat.repeat.set(12, 12);
  const cliffBase = new THREE.Mesh(new THREE.CylinderGeometry(22.32, 26.2, 5.8, 32, 1, true), wallMat);
  cliffBase.position.y = 0.42 - 2.9;
  world.add(cliffBase);

  const mainFloor = new THREE.Mesh(new THREE.CylinderGeometry(22.4, 22.5, 0.30, 48), stoneMat);
  mainFloor.position.y = 0.48 - 0.15; // Mặt trên đúng y = 0.48, duy nhất 1 lớp sàn sạch tuyệt đối!
  mainFloor.receiveShadow = true;
  world.add(mainFloor);

  // Viền đồng lớn quanh mép Tế Đàn 44m
  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(22.34, 0.13, 8, 48), goldTrimMat);
  outerRim.rotation.x = Math.PI / 2;
  outerRim.position.y = 0.50;
  world.add(outerRim);

  // 4. Bậc đá trung tâm chạm mặt Trống Đồng Đông Sơn rộng 16.4m (thân thành bên openEnded = true + mặt trống dày riêng biệt, 0% nháy Z-fighting!)
  const midStepWall = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.42, 0.16, 48, 1, true), wallMat);
  midStepWall.position.y = 0.48 + 0.08;
  world.add(midStepWall);

  const drumMat = new THREE.MeshStandardMaterial({
    map: trongTex,
    color: 0xb99863,
    roughness: 0.62,
    metalness: 0.34,
    emissive: 0x291a06,
    emissiveIntensity: 0.35,
  });
  const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 0.05, 48), drumMat);
  drumTop.position.y = 0.64 - 0.025; // Mặt trên đúng y = 0.64, cao hơn mainFloor (0.48) tròn 16cm!
  drumTop.receiveShadow = true;
  world.add(drumTop);

  const innerGoldRing = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.085, 8, 48), goldTrimMat);
  innerGoldRing.rotation.x = Math.PI / 2;
  innerGoldRing.position.y = 0.645;
  world.add(innerGoldRing);

  // 5. Bệ đá phương Bắc đặt Cọc Trấn Yểm Tầng I (tâm (0, -16.8), tách độ cao từng tầng rõ ràng không trùng mặt phẳng)
  const stakeDais1 = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.9, 0.17, 8), wallMat);
  stakeDais1.position.set(0, 0.48 + 0.085, STAKE_Z); // Mặt trên = 0.65
  stakeDais1.receiveShadow = true;
  world.add(stakeDais1);

  const stakeDais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.17, 8), stoneMat);
  stakeDais2.position.set(0, 0.65 + 0.085, STAKE_Z); // Mặt trên = 0.82
  stakeDais2.receiveShadow = true;
  world.add(stakeDais2);

  const stake = makeStake({ mapIndex: 1, element: 'kim', faceDir: new THREE.Vector3(0, 0, 1), roomSpan: 4 });
  stake.root.position.set(0, 0.82, STAKE_Z);
  // Ẩn dải vân phẳng dài để không bao giờ lơ lửng hay đè nháy lên các bậc đá
  if (stake.root.children[0]) stake.root.children[0].visible = false;
  world.add(stake.root);

  // 6. Cầu Đá Cổ phía Nam + 3 bậc tam cấp không chồng lấn tọa độ Z hay Y với mặt sàn tròn
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.8, 7.4), stoneMat);
  bridge.position.set(0, -0.9, 27.3); // z = 23.6 .. 31.0, mặt trên y = 0.00
  bridge.receiveShadow = true;
  world.add(bridge);

  for (let s = 0; s < 3; s++) {
    // 3 bậc: y = 0.15, 0.30, 0.44 (thấp hơn mainFloor 0.48 là 4cm ở chỗ tiếp giáp r=22.4 để tuyệt đối không Z-fight!)
    const topY = s === 2 ? 0.44 : (s + 1) * 0.15;
    const stepZ = 23.2 - s * 0.80;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.4, topY + 0.6, 0.78), wallMat);
    slab.position.set(0, topY - (topY + 0.6) * 0.5, stepZ);
    slab.receiveShadow = true;
    slab.castShadow = true;
    world.add(slab);
  }

  // 7. 6 Cột Trụ Biểu đá cổ lùi rộng ra vành r = 21.3m để sân giữa thoáng đãng hoàn toàn
  const occluderPillars = [];
  const pillarAngles = [
    Math.PI * 0.11,
    -Math.PI * 0.11,
    Math.PI * 0.44,
    -Math.PI * 0.44,
    Math.PI * 0.78,
    -Math.PI * 0.78,
  ];
  for (let i = 0; i < pillarAngles.length; i++) {
    const a = pillarAngles[i];
    const r = 21.3;
    const px = Math.sin(a) * r;
    const pz = Math.cos(a) * r;
    const pGroup = truGltf.scene.clone(true);
    const mats = [];
    pGroup.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 1;
        mats.push(o.material);
      }
    });
    pGroup.scale.setScalar(1.32);
    pGroup.position.set(px, 0.48, pz);
    pGroup.rotation.y = a + Math.PI;
    world.add(pGroup);
    occluderPillars.push({ pos: new THREE.Vector3(px, 1.8, pz), mats, opacity: 1 });
  }

  // Ngọn lửa bệ thờ ấm áp trên đỉnh 4 bệ gần Cổng Trụ Biểu
  const brazierGroup = new THREE.Group();
  const flameGeo = new THREE.OctahedronGeometry(0.14, 1);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const brazierFlames = [];
  for (let i = 0; i < 4; i++) {
    const p = occluderPillars[i].pos;
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(p.x * 0.9, 1.05, p.z * 0.9);
    brazierGroup.add(f);
    brazierFlames.push({ mesh: f, baseY: 1.05, phase: i * 1.7 });
  }
  world.add(brazierGroup);

  return { skyMat, seaMat, stake, occluderPillars, brazierFlames };
}

async function main() {
  const canvas = document.getElementById('stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const bloom = new Bloom(renderer);
  bloom.setConfig({ scale: 0.5, threshold: 0.8, strength: 0.36 });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x131015, 0.012);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.35, 240);

  // Ánh sáng điện ảnh tương phản cao: trăng lam bạc + lửa đồng ấm áp làm nổi khối giáp 3D từ sau lưng
  const hemi = new THREE.HemisphereLight(0xc4d4f2, 0x4b3522, 1.25);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffdfb0, 2.35);
  keyLight.position.set(9, 17, 11);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 48;
  keyLight.shadow.camera.left = -26;
  keyLight.shadow.camera.right = 26;
  keyLight.shadow.camera.top = 26;
  keyLight.shadow.camera.bottom = -26;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x7aaeff, 1.15);
  rimLight.position.set(-10, 8, -14);
  scene.add(rimLight);

  const altarGlow = new THREE.PointLight(0xf2a43a, 2.2, 18);
  altarGlow.position.set(0, 2.4, -2.5);
  scene.add(altarGlow);

  const sound = new Sound({ music: false, sfx: true });
  const vfx = new VfxManager(scene, { quality: 'high' });
  vfx.onSound = (id, phase, pos) => sound.play(id, phase, pos);

  // Tải đồng thời Nhân vật Nam/Nữ, Boss Trống Đồng 4.63m & Kiến trúc Thánh Địa
  await Promise.all([loadHeroActionA(), loadBronzeBoss()]);
  const env = await buildSanctuaryWorld(scene, vfx);

  const heroA = makeHeroActionA(scene, { gender: 'nam', groundAt: getSanctuaryHeight });
  heroA.setWeapon('ds_kd');
  heroA.wear('mu', true);
  heroA.wear('giap_tay', true);

  const bossModel = makeBronzeColossus(1.3); // Cao đúng 4.63m, đại kiếm 3.08m
  scene.add(bossModel.root);

  const telegraph = createElevatedTelegraph(scene);
  const bladeGlint = createBladeGlint(scene);
  const bootDust = createBootDustPool(scene);

  // ---------------- TRẠNG THÁI TRẬN ĐẤU ----------------
  const player = {
    pos: new THREE.Vector3(0, 0.48, 6.4),
    vel: new THREE.Vector3(),
    yaw: Math.PI, // Quay mặt về phía Bắc (-Z) nhìn thẳng vào Boss & Cọc Trấn Yểm
    hp: 500,
    maxHp: 500,
    dashCd: 0,
    dashMoveT: 0,
    dashWorldDir: new THREE.Vector3(),
    skidVel: new THREE.Vector3(),
    lungeVel: new THREE.Vector3(),
    counterWindowT: 0,
    armorOn: true,
    weaponLook: 'ds_kd',
  };

  const boss = {
    pos: new THREE.Vector3(0, 0.64, -1.8),
    yaw: 0, // Nhìn về phía Nam (+Z) đối diện người chơi
    hp: 2400,
    maxHp: 2400,
    poise: 0,
    maxPoise: 100,
    mode: 'duel', // 'duel' | 'spar' | 'idle'
    state: 'awake', // 'sleep' | 'wake' | 'chase' | 'windup' | 'strike' | 'recover' | 'stagger' | 'dead'
    stateT: 0,
    phase2: false,
    atkIdx: 0,
    curAtk: null,
    hitApplied: false,
    speed: 0,
    stakeBreakT: null,
  };

  const BOSS_ATTACKS = [
    { id: 'chem_ngang', label: 'Đại Kiếm Hoành Trảm', type: 'cone', range: 4.5, arc: 2.35, windup: 0.88, strike: 0.18, recover: 0.52, dmg: 75 },
    { id: 'chem_cheo', label: 'Lạc Vũ Phá Thiên', type: 'cone', range: 4.6, arc: 2.15, windup: 0.82, strike: 0.18, recover: 0.48, dmg: 82 },
    { id: 'dong_nhan_dam_dat', label: 'Trống Đồng Chấn Địa', type: 'circle', range: 5.2, arc: Math.PI * 2, windup: 1.02, strike: 0.20, recover: 0.62, dmg: 95 },
  ];

  // ---------------- HỆ THỐNG CAMERA ĐỘNG (A <-> B <-> LAI B->A <-> SOI CẬN) ----------------
  const camCtrl = {
    mode: 'A', // 'A' (Sau Lưng · Bám Boss Êm S-Curve) | 'FREE' (Sau Lưng · Tự Do Không Tự Quay) | 'BA' | 'B' | 'CLOSE'
    blendA: 1.0,
    distA: 11.85,
    pos: new THREE.Vector3(0, 4.8, 18.0),
    look: new THREE.Vector3(0, 1.8, -1.5),
    orbitYaw: Math.PI, // Góc nhìn sau lưng nhân vật hiện tại
    omega: 0, // Vận tốc góc hiện tại (rad/s) — có giới hạn gia tốc S-Curve để không bao giờ giật xoay đột ngột!
    inputRefYaw: Math.PI, // Hệ trục tham chiếu WASD được chốt ổn định khi đang giữ phím để không bị xoáy trôn ốc
    prevInputKeyMask: 0,
    dashFreezeT: 0,
    fov: 47,
    shake: 0,
    timeScale: 1.0,
    bulletTimeT: 0,
  };

  function setupBattle(startOutsideBridge = false) {
    vfx.clear();
    heroA.reset();

    if (startOutsideBridge) {
      player.pos.set(0, 0.0, 27.2);
      player.yaw = Math.PI;
      camCtrl.blendA = 0.0;
      boss.state = 'sleep';
      bossModel.setPhaseLook('stone');
      bossModel.eyes.visible = false;
    } else {
      player.pos.set(0, getSanctuaryHeight(0, 7.6), 7.6);
      player.yaw = Math.PI;
      camCtrl.blendA = camCtrl.mode === 'B' ? 0.0 : 1.0;
      boss.state = boss.mode === 'idle' ? 'idle_stand' : 'chase';
      bossModel.setPhaseLook('kim');
      bossModel.eyes.visible = true;
    }

    player.vel.set(0, 0, 0);
    player.skidVel.set(0, 0, 0);
    player.lungeVel.set(0, 0, 0);
    player.hp = player.maxHp;
    player.counterWindowT = 0;
    camCtrl.bulletTimeT = 0;
    camCtrl.dashFreezeT = 0;
    camCtrl.omega = 0;
    camCtrl.orbitYaw = Math.PI;
    camCtrl.inputRefYaw = Math.PI;
    camCtrl.timeScale = 1.0;
    document.body.classList.remove('bullet-time', 'parry-flash');

    boss.pos.set(0, 0.64, -3.2);
    boss.yaw = 0;
    boss.hp = boss.maxHp;
    boss.poise = 0;
    boss.phase2 = false;
    boss.stateT = 0.4;
    boss.curAtk = null;
    boss.stakeBreakT = null;
    env.stake.resetSealed();
    telegraph.hide();

    // Đặt camera tức thì đúng vị trí ban đầu
    camCtrl.orbitYaw = Math.PI;
    updateCamera(0.016, true);
  }

  // ---------------- ÂM THANH TƯƠNG TÁC VẬT LÝ ----------------
  function playParryClang() {
    sound.unlock();
    if (!sound.ctx || sound.ctx.state !== 'running') return;
    const now = sound.ctx.currentTime;
    sound.gong({ f: 620, d: 0.75, g: 0.52 }, now, 1, sound.sfxBus);
    sound.gong({ f: 245, d: 1.05, g: 0.44 }, now + 0.01, 1, sound.sfxBus);
    sound.tone('triangle', 1240, 420, now, 0.14, 0.35, sound.sfxBus);
  }

  function playBulletTimeChime() {
    sound.unlock();
    if (!sound.ctx || sound.ctx.state !== 'running') return;
    const now = sound.ctx.currentTime;
    sound.gong({ f: 440, d: 1.2, g: 0.36 }, now, 1, sound.sfxBus);
    sound.tone('sine', 320, 140, now, 0.35, 0.32, sound.sfxBus);
  }

  // ---------------- HIỂN THỊ THÔNG BÁO TRÊN MÀN HÌNH ----------------
  const calloutEl = document.getElementById('callout');
  let calloutTimer = 0;
  function showCallout(text, color = '#ffe79e') {
    calloutEl.textContent = text;
    calloutEl.style.color = color;
    calloutEl.classList.add('show');
    calloutTimer = 1.15;
  }

  // ---------------- ĐẦU VÀO BÀN PHÍM, CHUỘT & CẢM ỨNG ----------------
  const keys = new Set();
  const stickInput = { x: 0, y: 0, active: false, id: null };

  let parryHoldToggle = false;
  let parryBtnHeld = false;

  window.addEventListener('keydown', (e) => {
    sound.unlock();
    const code = e.code;
    keys.add(code);
    if (code === 'KeyJ') {
      parryHoldToggle = false;
      doPlayerAttack(false);
    } else if (code === 'KeyK') {
      parryHoldToggle = false;
      doPlayerAttack(true);
    } else if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      e.preventDefault();
      parryHoldToggle = false;
      doPlayerDash();
    } else if (code === 'KeyE' || code === 'KeyL') {
      doPlayerParry();
    } else if (code === 'Digit1') {
      // Phím 1: Bật/tắt giữ Thế Đỡ Kiếm Hai Tay để soi cận tay trái tì lưng kiếm
      parryHoldToggle = !parryHoldToggle;
      if (parryHoldToggle) doPlayerParry();
    } else if (code === 'Digit2') {
      // Phím 2: Đặt nhân vật đứng chân cao chân thấp ngay gờ bậc đá 16cm (r ~ 8.05m) để kiểm chứng 2-Bone Foot IK!
      parryHoldToggle = false;
      player.pos.set(4.6, getSanctuaryHeight(4.6, 6.65), 6.65);
    } else if (code === 'Digit3') {
      // Phím 3: Kích hoạt ngay Lướt Tàn Ảnh 3D + Bullet-Time chậm thời gian
      parryHoldToggle = false;
      boss.curAtk = BOSS_ATTACKS[0];
      boss.state = 'windup';
      boss.stateT = boss.curAtk.windup - 0.16;
      doPlayerDash();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  canvas.addEventListener('pointerdown', (e) => {
    sound.unlock();
    if (e.button === 2) {
      e.preventDefault();
      doPlayerParry();
    } else if (e.button === 0) {
      doPlayerAttack(false);
    }
  });
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  // Lăn chuột chỉnh trực tiếp cự ly Góc A (3.5m .. 22.0m) ngay lúc đang chơi
  window.addEventListener(
    'wheel',
    (e) => {
      if (camCtrl.mode !== 'B') {
        camCtrl.distA = clamp(camCtrl.distA + Math.sign(e.deltaY) * 0.65, 3.5, 22.0);
        const badge = document.getElementById('cam-label');
        if (badge) badge.textContent = `GÓC A · ${camCtrl.distA.toFixed(1)}m`;
      }
    },
    { passive: true },
  );

  // Cần ảo 360°
  const stickZone = document.getElementById('stick-zone');
  const stickNub = document.getElementById('stick-nub');
  function updateStickVisual(nx, ny) {
    stickNub.style.transform = `translate(${nx * 40}px, ${ny * 40}px)`;
  }
  stickZone.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    stickZone.setPointerCapture(e.pointerId);
    stickInput.active = true;
    stickInput.id = e.pointerId;
    handleStickMove(e);
  });
  function handleStickMove(e) {
    if (!stickInput.active || e.pointerId !== stickInput.id) return;
    const rect = stickZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = (e.clientX - cx) / 46;
    let dy = (e.clientY - cy) / 46;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    stickInput.x = dx;
    stickInput.y = dy;
    updateStickVisual(dx, dy);
  }
  stickZone.addEventListener('pointermove', handleStickMove);
  const releaseStick = (e) => {
    if (e.pointerId !== stickInput.id) return;
    stickInput.active = false;
    stickInput.x = 0;
    stickInput.y = 0;
    updateStickVisual(0, 0);
  };
  stickZone.addEventListener('pointerup', releaseStick);
  stickZone.addEventListener('pointercancel', releaseStick);

  // Cụm nút hành động cảm ứng / chuột
  document.getElementById('btn-attack').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    doPlayerAttack(false);
  });
  document.getElementById('btn-heavy').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    doPlayerAttack(true);
  });
  document.getElementById('btn-dash').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    doPlayerDash();
  });
  const btnParryEl = document.getElementById('btn-parry');
  btnParryEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    parryBtnHeld = true;
    doPlayerParry();
  });
  window.addEventListener('pointerup', () => {
    parryBtnHeld = false;
  });

  // Bảng nút kiểm định góc trên phải
  const camBtns = document.querySelectorAll('#cam-btns .chip');
  const camBadgeEl = document.getElementById('cam-label');
  camBtns.forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      camBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const m = btn.dataset.cam;
      camCtrl.mode = m;
      if (m === 'BA') {
        setupBattle(true);
        showCallout('ĐẨY CẦN LÊN BẬC ĐÁ QUA CỔNG ĐỂ TRƯỢT GÓC B → A!', '#9bf2df');
      } else if (m === 'A') {
        if (boss.state === 'sleep') wakeBossNow();
        camCtrl.omega = 0;
        camBadgeEl.textContent = `SAU LƯNG ÊM · ${camCtrl.distA.toFixed(1)}m`;
      } else if (m === 'FREE') {
        if (boss.state === 'sleep') wakeBossNow();
        camCtrl.omega = 0;
        camBadgeEl.textContent = `SAU LƯNG TỰ DO · ${camCtrl.distA.toFixed(1)}m`;
      } else if (m === 'B') {
        camBadgeEl.textContent = 'GÓC B · CHÉO CAO';
      } else if (m === 'CLOSE') {
        camBadgeEl.textContent = 'SOI CẬN CHÂN & TAY';
      }
    });
  });

  const btnGender = document.getElementById('btn-gender');
  btnGender.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const next = heroA.hero.gender === 'nam' ? 'nu' : 'nam';
    heroA.setGender(next);
    heroA.setWeapon(player.weaponLook);
    heroA.wear('mu', player.armorOn);
    heroA.wear('giap_tay', player.armorOn);
    document.getElementById('hero-label').textContent = next === 'nu' ? 'Nữ Kiếm Khách Áo Chàm' : 'Tiểu Tướng Đại Việt';
  });

  const btnWeapon = document.getElementById('btn-weapon');
  btnWeapon.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    player.weaponLook = player.weaponLook === 'ds_kd' ? 'tt_dk' : 'ds_kd';
    heroA.setWeapon(player.weaponLook);
    btnWeapon.textContent = player.weaponLook === 'ds_kd' ? 'Đại Kiếm Đồng' : 'Đoản Kiếm';
  });

  const btnArmor = document.getElementById('btn-armor');
  btnArmor.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    player.armorOn = !player.armorOn;
    heroA.wear('mu', player.armorOn);
    heroA.wear('giap_tay', player.armorOn);
    btnArmor.classList.toggle('active', player.armorOn);
  });

  const aiBtns = document.querySelectorAll('#ai-btns .chip[data-ai]');
  aiBtns.forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      aiBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      boss.mode = btn.dataset.ai;
      if (boss.mode === 'idle') {
        boss.state = 'idle_stand';
        boss.curAtk = null;
        telegraph.hide();
      } else if (boss.state === 'idle_stand' || boss.state === 'sleep') {
        wakeBossNow();
      }
    });
  });

  document.getElementById('btn-reset').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    setupBattle(camCtrl.mode === 'BA');
  });

  // ---------------- HÀNH ĐỘNG CHIẾN ĐẤU CỦA NHÂN VẬT ----------------
  const tmpCamFwd = new THREE.Vector3();
  const tmpCamRight = new THREE.Vector3();
  const tmpMoveWorld = new THREE.Vector3();
  const tmpToBoss = new THREE.Vector3();

  function getDesiredMoveWorld(out, dt = 0.016) {
    let ix = stickInput.x;
    let iy = stickInput.y;
    let mask = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) { ix -= 1; mask |= 1; }
    if (keys.has('KeyD') || keys.has('ArrowRight')) { ix += 1; mask |= 2; }
    if (keys.has('KeyW') || keys.has('ArrowUp')) { iy -= 1; mask |= 4; }
    if (keys.has('KeyS') || keys.has('ArrowDown')) { iy += 1; mask |= 8; }
    const len = Math.hypot(ix, iy);
    if (len < 0.05) {
      camCtrl.prevInputKeyMask = 0;
      camCtrl.inputRefYaw = camCtrl.orbitYaw;
      return out.set(0, 0, 0);
    }
    if (len > 1) {
      ix /= len;
      iy /= len;
    }
    // Chốt hướng tham chiếu khi người chơi giữ nguyên tổ hợp phím (Input Latching chuẩn Elden Ring / Wukong):
    // Đổi phím mới thì cập nhật ngay theo hướng lưng camera; còn đang giữ nguyên 1 phím để chạy ngang thì chỉ trôi rất nhẹ
    // để nhân vật đi thẳng mượt, KHÔNG bị cuốn thành vòng xoáy trôn ốc quanh Boss!
    if (camCtrl.mode === 'B') {
      camCtrl.inputRefYaw = Math.PI;
    } else if (mask !== camCtrl.prevInputKeyMask && !stickInput.active) {
      camCtrl.inputRefYaw = camCtrl.orbitYaw;
    } else {
      const dYaw = wrapPi(camCtrl.orbitYaw - camCtrl.inputRefYaw);
      camCtrl.inputRefYaw += clamp(dYaw, -dt * 0.45, dt * 0.45);
    }
    camCtrl.prevInputKeyMask = mask;

    const refYaw = camCtrl.blendA < 0.35 ? Math.PI : camCtrl.inputRefYaw;
    tmpCamFwd.set(Math.sin(refYaw), 0, Math.cos(refYaw));
    tmpCamRight.set(-tmpCamFwd.z, 0, tmpCamFwd.x);

    return out
      .set(0, 0, 0)
      .addScaledVector(tmpCamRight, ix)
      .addScaledVector(tmpCamFwd, -iy);
  }

  function doPlayerAttack(heavy = false) {
    if (boss.state === 'dead') return;
    const useCounter = player.counterWindowT > 0;
    if (useCounter) player.counterWindowT = 0;

    // Xoay khóa thẳng mặt vào Boss & Tự lao bám đích (Motion Warping) khi Boss cách 2.1m..5.0m!
    tmpToBoss.subVectors(boss.pos, player.pos);
    tmpToBoss.y = 0;
    const dist = tmpToBoss.length();
    if (dist > 0.05) {
      tmpToBoss.divideScalar(dist);
      player.yaw = Math.atan2(tmpToBoss.x, tmpToBoss.z);
    }

    const mv = heroA.triggerAttack({ heavy, counter: useCounter });
    if (!mv) return;

    const idealGap = 2.05;
    if (dist > idealGap && dist < idealGap + mv.def.lunge) {
      const travel = Math.min(mv.def.lunge, dist - idealGap);
      const lungeSpeed = travel / Math.max(0.12, mv.windup + mv.strike * 0.65);
      player.lungeVel.copy(tmpToBoss).multiplyScalar(lungeSpeed);
    } else {
      player.lungeVel.set(0, 0, 0);
    }

    sound.play('tt_dk_attack', 'burst', player.pos);
  }

  function doPlayerDash() {
    if (player.dashCd > 0) return;
    getDesiredMoveWorld(tmpMoveWorld);
    if (tmpMoveWorld.lengthSq() < 0.04) {
      // Không gạt cần thì lướt ngang lách lưỡi kiếm
      tmpToBoss.subVectors(boss.pos, player.pos).setY(0).normalize();
      tmpMoveWorld.set(-tmpToBoss.z, 0, tmpToBoss.x);
    } else {
      tmpMoveWorld.normalize();
    }

    // Kiểm tra khoảnh khắc Vàng: Boss sắp chém trúng trong vòng 0.30s -> KÍCH HOẠT BULLET-TIME!
    let perfectDodge = false;
    if (boss.state === 'windup' && boss.curAtk) {
      const timeLeft = boss.curAtk.windup - boss.stateT;
      const d = Math.hypot(player.pos.x - boss.pos.x, player.pos.z - boss.pos.z);
      if (timeLeft <= 0.32 && timeLeft >= -0.05 && d <= boss.curAtk.range + 1.2) {
        perfectDodge = true;
      }
    }

    const sinY = Math.sin(player.yaw);
    const cosY = Math.cos(player.yaw);
    const localX = tmpMoveWorld.x * cosY - tmpMoveWorld.z * sinY;
    const localZ = tmpMoveWorld.x * sinY + tmpMoveWorld.z * cosY;

    heroA.triggerDash(localX, localZ, perfectDodge ? 0xffd768 : 0x58e2c6);
    player.dashWorldDir.copy(tmpMoveWorld);
    player.dashMoveT = 0.24;
    player.dashCd = 0.42;
    camCtrl.dashFreezeT = 0.36; // Suốt cú Lướt camera chỉ trượt tịnh tiến êm theo lưng, KHÔNG quăng góc xoay!
    player.lungeVel.set(0, 0, 0);

    if (perfectDodge) {
      camCtrl.bulletTimeT = 1.35;
      player.counterWindowT = 1.6;
      document.body.classList.add('bullet-time');
      playBulletTimeChime();
      showCallout('LƯỚT SÁT LƯỠI KIẾM · CHẬM THỜI GIAN!', '#7efce2');
    } else {
      sound.play('ps_bu_skill', 'burst', player.pos);
    }
  }

  function doPlayerParry() {
    if (heroA.triggerParry(0.48)) {
      player.lungeVel.set(0, 0, 0);
      // Luôn xoay mặt đón thẳng hướng Boss khi giương kiếm đỡ hai tay
      tmpToBoss.subVectors(boss.pos, player.pos).setY(0);
      if (tmpToBoss.lengthSq() > 0.01) player.yaw = Math.atan2(tmpToBoss.x, tmpToBoss.z);
    }
  }

  function wakeBossNow() {
    if (boss.state !== 'sleep' && boss.state !== 'idle_stand') return;
    boss.state = 'wake';
    boss.stateT = 0;
    bossModel.setPhaseLook('kim');
    bossModel.eyes.visible = true;
    vfx.play('dong_nhan_quyet', {
      element: 'kim',
      origin: boss.pos.clone(),
      direction: new THREE.Vector3(0, 0, 1),
      radius: 4.2,
    });
    camCtrl.shake = 0.55;
    showCallout('CHIẾN THẦN TRỐNG ĐỒNG THỨC TỈNH!', '#ffd275');
  }

  // ---------------- CẬP NHẬT AI & VA CHẠM ĐỐI KHÁNG BOSS ----------------
  const swordBaseW = new THREE.Vector3();
  const swordTipW = new THREE.Vector3();
  const bossBladeSpot = new THREE.Vector3();

  function updateBoss(simDt, realTime) {
    // Diễn hoạt Cọc Trấn Yểm (đập theo nhịp tim rồng hoặc nổ vỡ khi Boss ngã gục)
    const shattered = env.stake.update(simDt, boss.stakeBreakT);
    if (shattered) {
      camCtrl.shake = 0.9;
      env.skyMat.uniforms.uFlash.value = 1.2;
      vfx.play('len_tang', { element: 'kim', origin: env.stake.root.position.clone(), radius: 3.5 });
      showCallout('CỌC TRẤN YỂM VỠ TAN · LONG MẠCH KHAI THÔNG!', '#ffe680');
    }

    if (boss.state === 'dead') {
      if (boss.stakeBreakT !== null) boss.stakeBreakT += simDt;
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'dead', dead: true });
      bladeGlint.update(boss.pos, camera, 0, realTime);
      return;
    }

    if (boss.state === 'sleep') {
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'sleep' });
      bladeGlint.update(boss.pos, camera, 0, realTime);
      // Bước qua Cổng Trụ Biểu (z < 20.6) tự đánh thức Boss & trượt ống kính sang Góc A!
      if (player.pos.z < 20.6) wakeBossNow();
      return;
    }

    if (boss.state === 'idle_stand') {
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'chase', speed: 0 });
      bladeGlint.update(boss.pos, camera, 0, realTime);
      return;
    }

    boss.stateT += simDt;
    const dx = player.pos.x - boss.pos.x;
    const dz = player.pos.z - boss.pos.z;
    const dist = Math.hypot(dx, dz);
    const dirToPlayerYaw = Math.atan2(dx, dz);

    // Chuyển sang Giai đoạn 2 (Đồng Nung Đỏ Rạn Lửa) khi máu dưới 55%
    if (!boss.phase2 && boss.hp <= boss.maxHp * 0.55) {
      boss.phase2 = true;
      bossModel.setPhaseLook('hoa');
      vfx.play('boss_cuong_no', { element: 'hoa', origin: boss.pos.clone(), radius: 4.5 });
      camCtrl.shake = 0.65;
      showCallout('GIAI ĐOẠN 2 · CỰ TƯỢNG ĐỒNG NUNG LÒ LUYỆN!', '#ff8b42');
    }

    let glintIntensity = 0;

    if (boss.state === 'wake') {
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'wake' });
      if (boss.stateT >= 1.15) {
        boss.state = 'chase';
        boss.stateT = 0;
      }
    } else if (boss.state === 'stagger') {
      // Bị Phá Giáp khựng gối lộ sơ hở 3.2s
      boss.speed = 0;
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'chase', speed: 0 });
      if (boss.stateT >= 3.2) {
        boss.poise = 0;
        boss.state = 'chase';
        boss.stateT = 0;
      }
    } else if (boss.state === 'chase') {
      const turnStep = wrapPi(dirToPlayerYaw - boss.yaw);
      boss.yaw += clamp(turnStep, -simDt * 3.2, simDt * 3.2);

      if (dist > 3.55) {
        boss.speed = boss.mode === 'spar' ? 2.4 : 3.7;
        boss.pos.x += Math.sin(boss.yaw) * boss.speed * simDt;
        boss.pos.z += Math.cos(boss.yaw) * boss.speed * simDt;
        constrainArenaPos(boss.pos, 1.05);
      } else {
        boss.speed = 0;
      }
      boss.pos.y = getSanctuaryHeight(boss.pos.x, boss.pos.z);

      const waitNeed = boss.mode === 'spar' ? 1.15 : boss.phase2 ? 0.55 : 0.78;
      if (dist <= 4.35 && boss.stateT >= waitNeed) {
        const atk = BOSS_ATTACKS[boss.atkIdx % BOSS_ATTACKS.length];
        boss.atkIdx++;
        boss.curAtk = atk;
        boss.state = 'windup';
        boss.stateT = 0;
        boss.hitApplied = false;
        boss.yaw = dirToPlayerYaw;
      }
      bossModel.animate(0, 0, 0, boss.speed / 4.2, { dt: simDt, state: 'chase', speed: boss.speed });
    } else if (boss.state === 'windup') {
      const atk = boss.curAtk;
      // Nửa đầu lấy đà vẫn xoay nhẹ bám người chơi, 0.3s cuối khóa hướng để người chơi Lướt lách ra sau lưng được!
      if (boss.stateT < atk.windup * 0.55) {
        const turnStep = wrapPi(dirToPlayerYaw - boss.yaw);
        boss.yaw += clamp(turnStep, -simDt * 2.4, simDt * 2.4);
      }
      const prog = clamp01(boss.stateT / atk.windup);
      telegraph.show(boss.pos, boss.yaw, atk.range, atk.arc, prog, realTime);

      // Lóe Chớp Sao Vàng trên lưỡi Đại Kiếm của Boss trong 0.30s cuối trước khi bổ xuống!
      const timeLeft = atk.windup - boss.stateT;
      if (timeLeft <= 0.32 && timeLeft > 0) {
        glintIntensity = Math.sin(((0.32 - timeLeft) / 0.32) * Math.PI);
      }

      bossModel.animate(0, 0, 0, 0, {
        dt: simDt,
        state: 'windup',
        attackId: atk.id,
        warningTime: atk.windup,
        recoverTime: atk.recover,
      });

      if (boss.stateT >= atk.windup) {
        boss.state = 'strike';
        boss.stateT = 0;
        telegraph.hide();
      }
    } else if (boss.state === 'strike') {
      const atk = boss.curAtk;
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'windup', attackId: atk.id, warningTime: atk.windup, recoverTime: atk.recover });

      if (!boss.hitApplied) {
        boss.hitApplied = true;
        const elem = boss.phase2 ? 'hoa' : 'kim';
        const fwd = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
        if (atk.type === 'circle') {
          vfx.play('dong_nhan_dam_dat', { element: elem, origin: boss.pos.clone(), radius: atk.range });
          camCtrl.shake = Math.max(camCtrl.shake, 0.5);
        } else {
          vfx.play('dong_nhan_chem', {
            element: elem,
            origin: boss.pos.clone(),
            direction: fwd,
            range: atk.range,
            angle: THREE.MathUtils.radToDeg(atk.arc),
          });
          camCtrl.shake = Math.max(camCtrl.shake, 0.32);
        }

        // Kiểm tra trúng người chơi
        const angToP = Math.abs(wrapPi(dirToPlayerYaw - boss.yaw));
        const inZone = dist <= atk.range + 0.35 && angToP <= atk.arc * 0.5;
        if (inZone) {
          if (heroA.state.dashT > 0) {
            // Đang Lướt Tàn Ảnh -> Bất tử xuyên qua lưỡi kiếm!
          } else if (heroA.state.parryActive && heroA.state.parryT > 0) {
            // ĐỠ KIẾM TÓE LỬA THÀNH CÔNG!
            heroA.onParryImpact();
            playParryClang();
            player.counterWindowT = 1.5;

            // Đẩy nhân vật khuỵu gối trượt lùi 0.7m trên sàn đá + bốc bụi dưới hai đế giày!
            const pushDirX = dist > 0.05 ? dx / dist : Math.sin(boss.yaw);
            const pushDirZ = dist > 0.05 ? dz / dist : Math.cos(boss.yaw);
            player.skidVel.set(pushDirX * 5.8, 0, pushDirZ * 5.8);
            bootDust.emit(player.pos.x, player.pos.y, player.pos.z, 7, pushDirX, pushDirZ);

            // Tia lửa đồng sắc lẹm + vòng chấn âm Đông Sơn nổ ngay tại điểm hai thanh kiếm va nhau trước ngực!
            const clashPt = new THREE.Vector3(
              player.pos.x - pushDirX * 0.55,
              player.pos.y + 1.28,
              player.pos.z - pushDirZ * 0.55,
            );
            for (let s = 0; s < 2; s++) {
              vfx.play('tia_trung_don', {
                element: 'kim',
                origin: clashPt,
                direction: new THREE.Vector3(-pushDirX + (s - 0.5) * 0.4, 0.35, -pushDirZ).normalize(),
                kind: 'slash',
              });
            }
            vfx.play('tho_ren_dap_de', {
              element: 'kim',
              origin: clashPt,
              kind: 'ok',
            });

            vfx.hitStop(75);
            camCtrl.shake = 0.72;
            document.body.classList.add('parry-flash');
            setTimeout(() => document.body.classList.remove('parry-flash'), 180);

            // Phá mạnh Khí Phách của Boss
            boss.poise = Math.min(boss.maxPoise, boss.poise + 38);
            if (boss.poise >= boss.maxPoise) {
              boss.state = 'stagger';
              boss.stateT = 0;
              showCallout('ĐỠ VĂNG ĐẠI KIẾM · BOSS PHÁ GIÁP KHUỴU GỐI!', '#ffe46b');
            } else {
              // Hất khựng Boss chậm nhịp thu chiêu
              boss.pos.x -= pushDirX * 0.42;
              boss.pos.z -= pushDirZ * 0.42;
              constrainArenaPos(boss.pos, 1.05);
              showCallout('ĐỠ KIẾM TÓE LỬA! (BẤM CHÉM ĐỂ PHẢN KÍCH)', '#ffd86b');
            }
          } else {
            // Trúng đòn thật
            if (boss.mode !== 'spar') {
              player.hp = Math.max(40, player.hp - atk.dmg);
            }
            heroA.triggerHurt();
            const pushDirX = dist > 0.05 ? dx / dist : Math.sin(boss.yaw);
            const pushDirZ = dist > 0.05 ? dz / dist : Math.cos(boss.yaw);
            player.skidVel.set(pushDirX * 3.8, 0, pushDirZ * 3.8);
            vfx.play('tia_trung_don', {
              element: 'hoa',
              origin: new THREE.Vector3(player.pos.x, player.pos.y + 1.1, player.pos.z),
              direction: new THREE.Vector3(pushDirX, 0, pushDirZ),
              kind: 'blunt',
            });
            camCtrl.shake = 0.48;
          }
        }
      }

      if (boss.state === 'strike' && boss.stateT >= atk.strike) {
        boss.state = 'recover';
        boss.stateT = 0;
      }
    } else if (boss.state === 'recover') {
      const atk = boss.curAtk;
      bossModel.animate(0, 0, 0, 0, { dt: simDt, state: 'chase', speed: 0 });
      if (boss.stateT >= (atk?.recover || 0.5)) {
        boss.state = 'chase';
        boss.stateT = 0;
      }
    }

    bossModel.root.position.copy(boss.pos);
    bossModel.root.rotation.y = boss.yaw;
    bossModel.root.updateMatrixWorld(true);

    // Điểm phát sáng chớp vàng nằm giữa thân lưỡi Đại Kiếm 3.08m của Boss
    bossModel.swordGroup.localToWorld(bossBladeSpot.set(0, 0, 1.05));
    bladeGlint.update(bossBladeSpot, camera, glintIntensity, realTime);
  }

  // Kiểm tra lưỡi kiếm Nhân Vật chém trúng Boss đúng khung sát thương
  function checkHeroSwordHit() {
    const mv = heroA.state.move;
    if (!mv || mv.hitDone || boss.state === 'dead') return;
    if (mv.t < mv.windup + mv.strike * 0.35) return;

    mv.hitDone = true;
    const elem = boss.phase2 ? 'kim' : 'kim';
    const fwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const vfxId = mv.def.heavy ? 'ds_kd_attack3' : 'tt_dk_attack';
    vfx.play(vfxId, {
      element: elem,
      origin: player.pos.clone(),
      direction: fwd,
      range: mv.def.heavy ? 3.2 : 2.5,
      angle: mv.def.heavy ? 280 : 170,
      swing: mv.key === 'tram_2' ? -1 : 1,
      essential: true,
    });

    const dist = Math.hypot(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z);
    const reach = (player.weaponLook === 'ds_kd' ? 3.25 : 2.75) + (mv.def.heavy ? 0.55 : 0);
    if (dist <= reach) {
      if (boss.state === 'sleep') wakeBossNow();
      const staggerMul = boss.state === 'stagger' ? 1.65 : 1.0;
      const dmg = Math.round(115 * mv.def.power * staggerMul);
      boss.hp = Math.max(0, boss.hp - dmg);
      boss.poise = Math.min(boss.maxPoise, boss.poise + (mv.def.heavy ? 26 : 11));

      heroA.getSwordSegmentWorld(swordBaseW, swordTipW);
      const hitPt = swordBaseW.lerp(swordTipW, 0.72);
      vfx.play('tia_trung_don', {
        element: 'kim',
        origin: hitPt,
        direction: fwd,
        kind: 'slash',
      });
      vfx.hitStop(mv.def.heavy ? 68 : 46);
      camCtrl.shake = Math.max(camCtrl.shake, mv.def.heavy ? 0.45 : 0.22);

      if (boss.poise >= boss.maxPoise && boss.state !== 'stagger' && boss.hp > 0) {
        boss.state = 'stagger';
        boss.stateT = 0;
        showCallout('TRỌNG KÍCH PHÁ GIÁP · BOSS KHUỴU GỐI!', '#ffe074');
      }

      if (boss.hp <= 0) {
        boss.state = 'dead';
        boss.stakeBreakT = 0;
        telegraph.hide();
        vfx.play('boss_chet', { element: 'kim', origin: boss.pos.clone(), radius: 3.2 });
        camCtrl.shake = 0.85;
        showCallout('CHIẾN THẦN NGÃ GỤC · ĐANG NHỔ CỌC TRẤN YỂM!', '#ffe794');
      }
    }
  }

  // ---------------- CẬP NHẬT CAMERA ĐIỆN ẢNH & LÀM MỜ CỘT CHẮN TẦM NHÌN ----------------
  const camPosA = new THREE.Vector3();
  const camLookA = new THREE.Vector3();
  const camPosB = new THREE.Vector3();
  const camLookB = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const segHeroToCam = new THREE.Vector3();
  const segHeroToPillar = new THREE.Vector3();

  function updateCamera(dt, instant = false) {
    if (camCtrl.dashFreezeT > 0) camCtrl.dashFreezeT = Math.max(0, camCtrl.dashFreezeT - dt);

    let wantA = 1.0;
    if (camCtrl.mode === 'B') wantA = 0.0;
    else if (camCtrl.mode === 'BA') wantA = player.pos.z < 20.8 ? 1.0 : 0.0;
    else wantA = 1.0;

    if (instant) camCtrl.blendA = wantA;
    else camCtrl.blendA += (wantA - camCtrl.blendA) * (1 - Math.exp(-dt * 2.6));

    if (camCtrl.mode === 'BA') {
      camBadgeEl.textContent = camCtrl.blendA > 0.5 ? 'LAI B→A · SAU LƯNG' : 'LAI B→A · NGOÀI ĐƯỜNG GÓC B';
    }

    const dx = boss.pos.x - player.pos.x;
    const dz = boss.pos.z - player.pos.z;
    const distBoss = Math.hypot(dx, dz);
    const closeInspect = camCtrl.mode === 'CLOSE';

    // CAMERA LUÔN Ở SAU LƯNG NHÂN VẬT + CHỐNG CHÓNG MẶT S-CURVE (chuẩn Black Myth: Wukong / God of War):
    if (instant) {
      if (distBoss > 0.35) camCtrl.orbitYaw = Math.atan2(dx, dz);
      camCtrl.omega = 0;
      camCtrl.inputRefYaw = camCtrl.orbitYaw;
    } else if (camCtrl.mode === 'FREE') {
      // Sau lưng Tự Do (kiểu Genshin / Monster Hunter): chỉ trôi cực nhẹ theo hướng chạy ngang của nhân vật, không tự xoay quanh Boss
      const spd = Math.hypot(player.vel.x, player.vel.z);
      if (spd > 0.8 && camCtrl.dashFreezeT <= 0) {
        const moveYaw = Math.atan2(player.vel.x, player.vel.z);
        // Chỉ xoay nhẹ theo thành phần chạy ngang (không lật 180° khi lùi S)
        const rel = wrapPi(moveYaw - camCtrl.orbitYaw);
        if (Math.abs(rel) < Math.PI * 0.68) {
          const wantOmega = clamp(rel * 0.55, -0.55, 0.55);
          camCtrl.omega += (wantOmega - camCtrl.omega) * (1 - Math.exp(-dt * 4.5));
        } else {
          camCtrl.omega *= Math.exp(-dt * 6);
        }
      } else {
        camCtrl.omega *= Math.exp(-dt * 7);
      }
      camCtrl.orbitYaw = wrapPi(camCtrl.orbitYaw + camCtrl.omega * dt);
    } else {
      // Sau lưng Bám Boss Êm (Mặc định):
      // 1) Neo Đệm Ảo 11.5m (Virtual Lever): khi đứng sát Boss 2m mà Lướt ngang 4m, điểm ngắm ảo vẫn cách 11.5m
      //    nên góc đích chỉ lệch ~18° thay vì giật 120°–180°! Khi đứng yên vẫn hội tụ 100% thẳng hàng [Camera -> Lưng Nhân Vật -> Boss]!
      // 2) Trong 0.36s đang Lướt: vận tốc góc hạ êm về 0 (chỉ trượt ngang theo nhân vật, 0° xoay đảo).
      // 3) Giới hạn gia tốc góc S-Curve (tăng tốc từ từ, tốc độ quay tối đa <= 48°/giây) -> mượt như quay phim dolly, không bao giờ chóng mặt!
      const curFwdX = Math.sin(camCtrl.orbitYaw);
      const curFwdZ = Math.cos(camCtrl.orbitYaw);
      const virtualLever = 11.5;
      const cushion = Math.max(0, virtualLever - distBoss);
      const vx = dx + curFwdX * cushion;
      const vz = dz + curFwdZ * cushion;
      const virtualTargetYaw = Math.atan2(vx, vz);
      const err = wrapPi(virtualTargetYaw - camCtrl.orbitYaw);

      let wantOmega = 0;
      if (camCtrl.dashFreezeT <= 0 && boss.state !== 'dead' && boss.state !== 'sleep') {
        // Vùng êm ±6° giữa màn hình không cần lắc vặt
        const dead = 0.10;
        if (Math.abs(err) > dead) {
          const cleanErr = err - Math.sign(err) * dead;
          const maxTurnSpeed = 0.84; // Tối đa ~48 độ/giây (ngưỡng êm tuyệt đối cho mắt người)
          wantOmega = clamp(cleanErr * 1.45, -maxTurnSpeed, maxTurnSpeed);
        }
      }
      // Gia tốc góc êm (S-curve ramp): không bao giờ giật vận tốc góc đột ngột ở khung đầu
      const accelSmooth = camCtrl.dashFreezeT > 0 ? 10.0 : 3.6;
      camCtrl.omega += (wantOmega - camCtrl.omega) * (1 - Math.exp(-dt * accelSmooth));
      camCtrl.orbitYaw = wrapPi(camCtrl.orbitYaw + camCtrl.omega * dt);
    }

    const dA = camCtrl.distA;
    const backDist = closeInspect ? 2.85 : dA;
    const camHeight = closeInspect ? 1.18 : 1.35 + backDist * 0.255;
    const shoulderRight = closeInspect ? 0.42 : 0.42;

    const fwdX = Math.sin(camCtrl.orbitYaw);
    const fwdZ = Math.cos(camCtrl.orbitYaw);
    const rightX = -fwdZ;
    const rightZ = fwdX;

    // LUÔN ĐẶT ỐNG KÍNH Ở PHÍA SAU LƯNG NHÂN VẬT (player.pos - fwd * backDist)
    camPosA.set(
      player.pos.x - fwdX * backDist + rightX * shoulderRight,
      player.pos.y + camHeight,
      player.pos.z - fwdZ * backDist + rightZ * shoulderRight,
    );
    const floorUnderCam = getSanctuaryHeight(camPosA.x, camPosA.z);
    camPosA.y = Math.max(camPosA.y, floorUnderCam + 0.55);

    if (closeInspect) {
      camLookA.set(player.pos.x + fwdX * 0.4, player.pos.y + 0.82, player.pos.z + fwdZ * 0.4);
    } else {
      // Nhìn từ sau lưng nhân vật thẳng về phía trước (pha 35% độ cao ngực Boss để thấy cả sàn quanh chân lẫn Boss khổng lồ)
      const lookAhead = Math.min(6.5, Math.max(3.5, distBoss * 0.55));
      const bossH = boss.state === 'dead' ? 0.9 : 1.75;
      camLookA.set(
        player.pos.x + fwdX * lookAhead,
        player.pos.y + (camCtrl.mode === 'FREE' ? 1.25 : THREE.MathUtils.lerp(1.2, bossH, 0.45)),
        player.pos.z + fwdZ * lookAhead,
      );
    }

    // 2. Góc B (Chéo cao ~50° ngoài đường bao quát rộng)
    camPosB.set(player.pos.x, player.pos.y + 15.2, player.pos.z + 15.8);
    camLookB.set(player.pos.x, player.pos.y + 0.5, player.pos.z - 1.5);

    const kA = camCtrl.blendA * camCtrl.blendA * (3 - 2 * camCtrl.blendA);
    desiredPos.lerpVectors(camPosB, camPosA, kA);
    desiredLook.lerpVectors(camLookB, camLookA, kA);

    if (instant) {
      camCtrl.pos.copy(desiredPos);
      camCtrl.look.copy(desiredLook);
    } else {
      // Khi nhân vật Lướt vọt 4.2m, camera lướt tịnh tiến theo lưng mượt mà (damping 6.5) không giật nền đá!
      const posRate = player.dashMoveT > 0 ? 6.2 : 10.5;
      camCtrl.pos.lerp(desiredPos, 1 - Math.exp(-dt * posRate));
      camCtrl.look.lerp(desiredLook, 1 - Math.exp(-dt * 11.5));
    }

    // Thay đổi tiêu cự (FOV Punch) nhẹ khi Bullet-Time hoặc Trọng Kích để tăng lực hút thị giác
    const targetFov = camCtrl.bulletTimeT > 0 ? 42 : heroA.state.move?.def.heavy ? 50 : 46;
    camCtrl.fov += (targetFov - camCtrl.fov) * (1 - Math.exp(-dt * 10));
    if (Math.abs(camera.fov - camCtrl.fov) > 0.05) {
      camera.fov = camCtrl.fov;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(camCtrl.pos);
    if (camCtrl.shake > 0.005) {
      const s = camCtrl.shake * camCtrl.shake * 0.28;
      camera.position.x += (Math.random() - 0.5) * s;
      camera.position.y += (Math.random() - 0.5) * s;
      camera.position.z += (Math.random() - 0.5) * s;
      camCtrl.shake = Math.max(0, camCtrl.shake - dt * 2.8);
    }
    camera.lookAt(camCtrl.look);

    // Tự động làm mờ trong suốt (Occlusion Fade) mọi Cột Trụ Biểu nằm chắn giữa Ống kính và lưng Nhân vật!
    segHeroToCam.subVectors(camera.position, player.pos).setY(0);
    const camDist2D = segHeroToCam.length();
    if (camDist2D > 0.2) {
      segHeroToCam.divideScalar(camDist2D);
      for (const p of env.occluderPillars) {
        segHeroToPillar.subVectors(p.pos, player.pos).setY(0);
        const proj = segHeroToPillar.dot(segHeroToCam);
        let blocked = false;
        if (proj > 0.2 && proj < camDist2D + 0.6) {
          const perpSq = segHeroToPillar.lengthSq() - proj * proj;
          if (perpSq < 1.85 * 1.85) blocked = true;
        }
        const wantOp = blocked ? 0.16 : 1.0;
        p.opacity += (wantOp - p.opacity) * (1 - Math.exp(-dt * 12));
        for (const m of p.mats) m.opacity = p.opacity;
      }
    }
  }

  // ---------------- KHỞI ĐỘNG & VÒNG LẶP THỜI GIAN THỰC ----------------
  setupBattle(false);
  document.getElementById('loading').classList.add('done');

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });

  // Biến hiển thị HUD (cập nhật 10 lần/giây để không tạo rác DOM mỗi khung)
  const heroHpEl = document.getElementById('hero-hp-fill');
  const bossHpEl = document.getElementById('boss-hp-fill');
  const bossPoiseEl = document.getElementById('boss-poise-fill');
  const poseEl = document.getElementById('pose-readout');
  const goldenEl = document.getElementById('golden-readout');
  const fpsEl = document.getElementById('fps-pill');
  const btnAtkEl = document.getElementById('btn-attack');
  const atkTextEl = document.getElementById('atk-text');

  let prevNow = performance.now();
  let realClock = 0;
  let hudAccum = 0;
  let fpsFrames = 0;
  let fpsAccum = 0;
  let currentFps = 60;

  function stepFrame(rawDt) {
    const realDt = Math.min(rawDt, 0.05);
    realClock += realDt;

    // Xử lý Chậm Thời Gian (Bullet-Time) khi Né Hoàn Hảo
    if (camCtrl.bulletTimeT > 0) {
      camCtrl.bulletTimeT = Math.max(0, camCtrl.bulletTimeT - realDt);
      camCtrl.timeScale = 0.20;
      if (camCtrl.bulletTimeT <= 0) {
        camCtrl.timeScale = 1.0;
        document.body.classList.remove('bullet-time');
      }
    } else {
      camCtrl.timeScale += (1.0 - camCtrl.timeScale) * (1 - Math.exp(-realDt * 12));
    }

    if (player.counterWindowT > 0) player.counterWindowT = Math.max(0, player.counterWindowT - realDt);
    if (calloutTimer > 0) {
      calloutTimer -= realDt;
      if (calloutTimer <= 0) calloutEl.classList.remove('show');
    }

    // Khựng hình Hit-Stop khi kiếm chạm giáp
    const hitScaledDt = vfx.consumeHitStop(realDt);
    const simDt = hitScaledDt * camCtrl.timeScale;
    const heroDt = hitScaledDt * (camCtrl.bulletTimeT > 0 ? 0.62 : 1.0); // Nhân vật vẫn nhanh nhạy giữa màn sương Bullet-Time!

    env.skyMat.uniforms.uTime.value = realClock;
    env.skyMat.uniforms.uFlash.value = Math.max(0, env.skyMat.uniforms.uFlash.value - realDt * 2.4);
    env.seaMat.uniforms.uTime.value = realClock;
    for (const bf of env.brazierFlames) {
      const flick = 0.85 + 0.28 * Math.sin(realClock * 11 + bf.phase);
      bf.mesh.scale.set(flick * 0.8, flick * 1.45, flick * 0.8);
      bf.mesh.position.y = bf.baseY + Math.sin(realClock * 7 + bf.phase) * 0.03;
    }

    if (hitScaledDt > 0) {
      // 1. Di chuyển Nhân vật (Khóa mục tiêu Boss ở Góc A, tự do ở Góc B ngoài cầu)
      if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - heroDt);

      const lockOnActive = camCtrl.blendA > 0.45 && camCtrl.mode !== 'FREE' && boss.state !== 'dead' && boss.state !== 'sleep';
      getDesiredMoveWorld(tmpMoveWorld, heroDt);

      const moveSpd = 5.6; // Đúng 5.6 m/s chuẩn nhịp chân Mocap Running 1:1!
      if (player.dashMoveT > 0) {
        player.dashMoveT = Math.max(0, player.dashMoveT - heroDt);
        const prevT = player.dashMoveT + heroDt;
        if ((prevT > 0.16 && player.dashMoveT <= 0.16) || (prevT > 0.08 && player.dashMoveT <= 0.08)) {
          heroA.spawnAfterimage(camCtrl.bulletTimeT > 0 ? 0xffd768 : 0x58e2c6);
        }
        player.vel.copy(player.dashWorldDir).multiplyScalar(16.5);
      } else if (heroA.state.parryActive) {
        player.vel.copy(player.skidVel);
      } else if (heroA.state.move) {
        player.vel.copy(player.lungeVel).addScaledVector(tmpMoveWorld, 1.35);
        player.lungeVel.multiplyScalar(Math.exp(-heroDt * 9.5));
      } else {
        const targetVx = tmpMoveWorld.x * moveSpd + player.skidVel.x;
        const targetVz = tmpMoveWorld.z * moveSpd + player.skidVel.z;
        const accelRate = tmpMoveWorld.lengthSq() > 0.02 ? 18 : 15;
        player.vel.x += (targetVx - player.vel.x) * (1 - Math.exp(-heroDt * accelRate));
        player.vel.z += (targetVz - player.vel.z) * (1 - Math.exp(-heroDt * accelRate));
      }

      player.skidVel.multiplyScalar(Math.exp(-heroDt * 11));
      if (player.skidVel.lengthSq() > 0.8 && Math.random() < 0.45) {
        bootDust.emit(player.pos.x, player.pos.y, player.pos.z, 1, player.skidVel.x * 0.2, player.skidVel.z * 0.2);
      }

      player.pos.x += player.vel.x * heroDt;
      player.pos.z += player.vel.z * heroDt;
      constrainArenaPos(player.pos, 0.48);

      // Giữ khoảng cách va chạm cứng giữa thân Nhân vật và chân Boss Cự Tượng
      if (boss.state !== 'dead') {
        const bDx = player.pos.x - boss.pos.x;
        const bDz = player.pos.z - boss.pos.z;
        const bD = Math.hypot(bDx, bDz);
        const minGap = 1.48;
        if (bD < minGap && bD > 1e-4) {
          player.pos.x = boss.pos.x + (bDx / bD) * minGap;
          player.pos.z = boss.pos.z + (bDz / bD) * minGap;
        }
      }

      // Chân nhân vật bám mượt theo độ cao thật của cầu đá, bậc tam cấp và mặt Trống Đồng!
      const targetGroundY = getSanctuaryHeight(player.pos.x, player.pos.z);
      player.pos.y += (targetGroundY - player.pos.y) * (1 - Math.exp(-heroDt * 24));

      // HƯỚNG THÂN NHÂN VẬT TỰ NHIÊN (chuẩn Wukong / Genshin / ZZZ):
      // - Đang chạy hướng nào thì xoay êm toàn thân theo hướng đó (tốc độ quay có quán tính, nghiêng người vào cua).
      // - Khi buông phím dừng lại: GIỮ NGUYÊN hướng mặt vừa chạy tới để hạ bộ dừng tự nhiên (TUYỆT ĐỐI KHÔNG tự giật quay 180° trên gót chân!).
      // - Chỉ khi bấm Chém hoặc Đỡ Kiếm thì mới xoay tấn hướng thẳng vào Boss!
      const prevYaw = player.yaw;
      if (player.dashMoveT > 0) {
        const dashYaw = Math.atan2(player.dashWorldDir.x, player.dashWorldDir.z);
        player.yaw += wrapPi(dashYaw - player.yaw) * (1 - Math.exp(-heroDt * 22));
      } else if (heroA.state.move || heroA.state.parryActive) {
        const toBossYaw = Math.atan2(boss.pos.x - player.pos.x, boss.pos.z - player.pos.z);
        player.yaw += wrapPi(toBossYaw - player.yaw) * (1 - Math.exp(-heroDt * 18));
      } else if (tmpMoveWorld.lengthSq() > 0.03) {
        const moveYaw = Math.atan2(tmpMoveWorld.x, tmpMoveWorld.z);
        const diff = wrapPi(moveYaw - player.yaw);
        const maxTurn = 10.5 * heroDt; // Tốc độ xoay thân tự nhiên có quán tính, không giật cục
        player.yaw = wrapPi(player.yaw + clamp(diff * (1 - Math.exp(-heroDt * 12)), -maxTurn, maxTurn));
      }
      const turnRate = wrapPi(player.yaw - prevYaw) / Math.max(heroDt, 0.008);

      heroA.root.position.copy(player.pos);
      heroA.root.rotation.y = player.yaw;

      heroA.update(heroDt, {
        velX: player.vel.x,
        velZ: player.vel.z,
        turnRate,
        dead: false,
        glow: player.counterWindowT > 0 ? '#58f5d8' : '#e8ad3a',
      });

      checkHeroSwordHit();
      updateBoss(simDt, realClock);
    }

    // Hỗ trợ giữ phím E / L, nút cảm ứng Đỡ Kiếm hoặc phím 1 để giữ Thế Đỡ Kiếm Hai Tay lâu tùy ý!
    if ((keys.has('KeyE') || keys.has('KeyL') || parryBtnHeld || parryHoldToggle) && heroA.state.dashT <= 0) {
      heroA.state.parryActive = true;
      heroA.state.parryT = Math.max(heroA.state.parryT, 0.22);
    }

    bootDust.update(realDt, camera);
    vfx.update(simDt, realDt);
    updateCamera(realDt, false);

    // Cập nhật HUD 10Hz
    fpsFrames++;
    fpsAccum += realDt;
    if (fpsAccum >= 0.5) {
      currentFps = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0;
      fpsAccum = 0;
      fpsEl.textContent = `${currentFps} FPS`;
    }

    hudAccum += realDt;
    if (hudAccum >= 0.08) {
      hudAccum = 0;
      heroHpEl.style.width = `${(player.hp / player.maxHp) * 100}%`;
      bossHpEl.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
      bossPoiseEl.style.width = `${(boss.poise / boss.maxPoise) * 100}%`;
      poseEl.textContent = heroA.metrics.modeLabel;
      const m = heroA.metrics;
      goldenEl.textContent = `Tay-Cán: ${m.gripDriftCm.toFixed(2)} cm · Cổ tay: ${m.wristDeg}° (đỉnh ${m.maxWristDeg}°) · Trượt chân: ${m.footSlipCm.toFixed(1)} cm`;

      const counterReady = player.counterWindowT > 0;
      btnAtkEl.classList.toggle('counter-ready', counterReady);
      atkTextEl.textContent = counterReady ? 'PHẢN KÍCH!' : 'CHÉM';
    }

    bloom.render(scene, camera);
  }

  let stopped = false;
  let rafId = 0;
  if (window.__thu3dStop) window.__thu3dStop();
  window.__thu3dStop = () => {
    stopped = true;
    cancelAnimationFrame(rafId);
    bloom.free();
    renderer.dispose();
  };
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      if (window.__thu3dStop) window.__thu3dStop();
      window.location.reload();
    });
  }

  function animateLoop(now) {
    if (stopped) return;
    rafId = requestAnimationFrame(animateLoop);
    const dt = (now - prevNow) / 1000;
    prevNow = now;
    stepFrame(dt);
  }
  rafId = requestAnimationFrame(animateLoop);

  // Xuất móc kiểm thử tự động (cho phép đo hàng trăm khung hình mọi tư thế Strafe / Lùi / Bậc đá / Parry / Combo)
  window.__thu3d = {
    heroA,
    player,
    boss,
    camCtrl,
    keys,
    stickInput,
    doPlayerAttack,
    doPlayerDash,
    doPlayerParry,
    setupBattle,
    wakeBossNow,
    stepFrame,
    getSanctuaryHeight,
  };
}

main().catch((err) => {
  console.error(err);
  const msg = document.getElementById('loading-msg');
  if (msg) msg.textContent = `Lỗi khởi tạo: ${err.message}`;
});

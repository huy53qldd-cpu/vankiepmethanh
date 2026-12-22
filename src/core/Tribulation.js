import * as THREE from 'three';
import cfg from '../data/tribulation.json';
import { REALMS } from './Realm.js';

// Cảnh Độ Thiên Kiếp 3D (Việc 3.8 PLAN.md):
// - Đỉnh Thiên Trụ Đá Bazan Cổ 3D dựng gồ ghề nhiều tầng vách đá, viền bệ đá chạm khắc,
//   6 Cột Đá Trấn Lôi Đông Sơn nối xích đồng quanh rìa vực và 8 Đỉnh Núi Đá 3D trồi giữa biển mây giông 2 tầng chiều sâu.
// - Phối hợp trực tiếp bầu trời mây bão & Mặt Trống Đồng đục xuyên 6 Chim Lạc 3D (loi_kiep_troi)
//   cùng Cột Sét Thiên Lôi 3D nhiều nhánh (loi_kiep_giang) và nguồn sáng chớp sấm 3D động.

export const GUARD = cfg.guard;
export const pillFor = (realm) => cfg.pills[REALMS[realm.realm].id];

export function canBreak(realm, inv) {
  const pill = pillFor(realm);
  return realm.need === null && realm.realm < REALMS.length - 1 && !!pill && inv.count(pill) > 0;
}

const SIMPLE_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');

// Biển mây giông đa tầng cuộn lốc bên dưới Đỉnh Thiên Trụ, lóe mạch sét vàng-lam mỗi khi thiên lôi giáng
const STORM_SEA_FRAG = [
  'uniform float uTime;',
  'uniform float uFlash;',
  'uniform float uLayer;',
  'varying vec2 vUv;',
  'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float noise(vec2 p) {',
  '  vec2 i = floor(p); vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  float a = atan(p.y, p.x);',
  '  float dir = uLayer > 0.5 ? -1.25 : 1.0;',
  '  vec2 swirlUv = vec2(cos(a - uTime * 0.085 * dir + r * 1.5), sin(a - uTime * 0.085 * dir + r * 1.5)) * (r * (5.2 + uLayer * 1.8));',
  '  float n1 = noise(swirlUv + uTime * 0.16);',
  '  float n2 = noise(swirlUv * 2.35 - uTime * 0.24);',
  '  float cloud = n1 * 0.60 + n2 * 0.40;',
  '  vec3 deepNight = vec3(0.024, 0.034, 0.072);',
  '  vec3 thunderCloud = vec3(0.095, 0.135, 0.225);',
  '  vec3 cyanRidge = vec3(0.22, 0.48, 0.78);',
  '  vec3 goldRim = vec3(0.92, 0.70, 0.28);',
  '  vec3 col = mix(deepNight, thunderCloud, smoothstep(0.22, 0.84, cloud));',
  '  col = mix(col, cyanRidge, smoothstep(0.66, 0.96, n1) * 0.24);',
  '  float vein = smoothstep(0.70, 0.93, n2) * smoothstep(0.10, 0.62, r) * (1.0 - smoothstep(0.64, 1.0, r));',
  '  col += goldRim * vein * (0.22 + uFlash * 1.45);',
  '  if (uLayer > 0.5) {',
  '    float hole = smoothstep(0.11, 0.23, r) * (1.0 - smoothstep(0.72, 0.98, r));',
  '    float alpha = hole * smoothstep(0.36, 0.82, cloud) * (0.46 + uFlash * 0.18);',
  '    if (alpha < 0.01) discard;',
  '    gl_FragColor = vec4(col * 1.15, alpha);',
  '  } else {',
  '    gl_FragColor = vec4(col, 1.0);',
  '  }',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

// Mặt sàn Đàn Đá Cổ 3D khắc Trận Đồ Trống Đồng Cửu Trọng Lôi Ấn
const ARENA_TOP_FRAG = [
  'uniform float uTime;',
  'uniform float uFlash;',
  'varying vec2 vUv;',
  'float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p); vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);',
  '}',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float nStone = vnoise(p * 11.0) * 0.65 + vnoise(p * 27.0) * 0.35;',
  '  float radialSlab = smoothstep(0.018, 0.045, abs(fract(a * 6.0 / 3.14159265) - 0.5));',
  '  vec3 rock = mix(vec3(0.095, 0.102, 0.135), vec3(0.165, 0.168, 0.205), nStone) * (0.86 + 0.14 * radialSlab);',
  '  float outerRing = smoothstep(0.905, 0.928, r) * (1.0 - smoothstep(0.955, 0.985, r));',
  '  float midRing = smoothstep(0.575, 0.592, r) * (1.0 - smoothstep(0.612, 0.630, r));',
  '  float innerRing = smoothstep(0.275, 0.290, r) * (1.0 - smoothstep(0.306, 0.322, r));',
  '  float teeth = step(0.08, sin(a * 36.0)) * smoothstep(0.835, 0.855, r) * (1.0 - smoothstep(0.885, 0.902, r));',
  '  float sunStar = pow(abs(cos(a * 6.0)), 12.0) * smoothstep(0.08, 0.18, r) * (1.0 - smoothstep(0.52, 0.58, r));',
  '  float coreSun = 1.0 - smoothstep(0.075, 0.095, r);',
  '  float rune = clamp(outerRing + midRing * 0.8 + innerRing * 0.75 + teeth * 0.72 + sunStar * 0.68 + coreSun * 0.85, 0.0, 1.0);',
  '  float pulse = 0.52 + 0.22 * sin(uTime * 2.4 - r * 3.0) + uFlash * 0.95;',
  '  vec3 bronzeGlow = mix(vec3(0.88, 0.64, 0.22), vec3(1.0, 0.92, 0.66), clamp(uFlash * 0.7 + coreSun * 0.4, 0.0, 1.0));',
  '  vec3 col = mix(rock, bronzeGlow, rune * clamp(pulse, 0.0, 1.0));',
  '  col += vec3(0.35, 0.62, 1.0) * uFlash * (1.0 - r * 0.55) * 0.22;',
  '  gl_FragColor = vec4(col, 1.0);',
  '  #include <colorspace_fragment>',
  '}',
].join('\n');

function buildCraggyCliffGeometry(topR, bottomR, height, radialSegs = 56, heightSegs = 7) {
  const geo = new THREE.CylinderGeometry(topR, bottomR, height, radialSegs, heightSegs, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const vNorm = (height * 0.5 - y) / height; // 0 ở mép trên sân đá, 1 ở chân núi dưới mây
    if (vNorm < 0.04) continue;
    const ang = Math.atan2(z, x);
    const ridge =
      Math.sin(ang * 7.0 + vNorm * 2.2) * 0.55 +
      Math.cos(ang * 13.0 - vNorm * 3.4) * 0.32 +
      Math.sin(ang * 23.0 + y * 1.7) * 0.16;
    const flare = 1 + ridge * 0.14 * Math.min(1, vNorm * 1.8);
    pos.setX(i, x * flare);
    pos.setZ(i, z * flare);
  }
  geo.computeVertexNormals();
  return geo;
}

export class Tribulation {
  constructor(game, onEnd, getCamera = null) {
    this.game = game;
    this.onEnd = onEnd;
    this.getCamera = getCamera;
    this.active = false;
    this.flash = 0;
    this.visualTime = 0;
    this.skyVfx = null;
    this.endTimer = null;
    this.disposables = [];
    this.group = new THREE.Group();
    this.group.name = 'thien_kiep_3d';

    // 1. Vách núi đá bazan 3D gồ ghề cắm sâu xuống biển mây giông
    this.rockSideMat = new THREE.MeshStandardMaterial({
      color: '#232736',
      roughness: 0.86,
      metalness: 0.14,
      flatShading: true,
    });
    this.cliffGeo = buildCraggyCliffGeometry(cfg.arena + 0.48, cfg.arena + 5.6, 8.4, 56, 7);
    const cliff = new THREE.Mesh(this.cliffGeo, this.rockSideMat);
    cliff.position.y = -4.22;
    cliff.receiveShadow = true;

    // 2. Vành bệ đá cổ 3D bo quanh rìa Đàn Độ Kiếp để thấy rõ ranh giới vật lý 3D của sân 9m
    const curbGeo = new THREE.TorusGeometry(cfg.arena + 0.24, 0.24, 8, 56);
    curbGeo.rotateX(Math.PI / 2);
    curbGeo.scale(1, 0.62, 1);
    const curbMat = new THREE.MeshStandardMaterial({
      color: '#3a3b48',
      emissive: '#593e14',
      emissiveIntensity: 0.32,
      roughness: 0.68,
      metalness: 0.28,
      flatShading: true,
    });
    this.curbMat = curbMat;
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.position.y = 0.04;
    this.disposables.push(curbGeo, curbMat);

    // 3. Mặt đá đỉnh núi khắc Trận Đồ Trống Đồng Cửu Trọng Lôi Ấn
    this.topMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: ARENA_TOP_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      transparent: true,
    });
    this.topGeo = new THREE.PlaneGeometry((cfg.arena + 0.34) * 2, (cfg.arena + 0.34) * 2);
    const topDisc = new THREE.Mesh(this.topGeo, this.topMat);
    topDisc.rotation.x = -Math.PI / 2;
    topDisc.position.y = 0.012;

    // 4. 6 Trụ Đá Trấn Lôi Đông Sơn + Đai Phù Văn Đồng Phát Sáng + Dây Xích Đồng Nối Vành Đàn (InstancedMesh zero-GC)
    const pillarCount = 6;
    const pillarRadius = cfg.arena + 0.42;
    const pillarGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.65, 6);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#2e3140',
      roughness: 0.78,
      metalness: 0.2,
      flatShading: true,
    });
    const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
    pillars.castShadow = true;
    pillars.receiveShadow = true;

    const runeBandGeo = new THREE.CylinderGeometry(0.33, 0.35, 0.44, 6);
    this.runeBandMat = new THREE.MeshStandardMaterial({
      color: '#d9a441',
      emissive: '#f5b942',
      emissiveIntensity: 0.85,
      metalness: 0.72,
      roughness: 0.32,
    });
    const runeBands = new THREE.InstancedMesh(runeBandGeo, this.runeBandMat, pillarCount);

    const linksPerSpan = 9;
    const chainGeo = new THREE.TorusGeometry(0.14, 0.038, 6, 12);
    const chainMat = new THREE.MeshStandardMaterial({
      color: '#4e3a1e',
      emissive: '#8f5d18',
      emissiveIntensity: 0.38,
      metalness: 0.78,
      roughness: 0.38,
    });
    this.chainMat = chainMat;
    const chains = new THREE.InstancedMesh(chainGeo, chainMat, pillarCount * linksPerSpan);

    const dummy = new THREE.Object3D();
    const pillarTops = [];
    for (let i = 0; i < pillarCount; i++) {
      const ang = (i / pillarCount) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(ang) * pillarRadius;
      const pz = Math.sin(ang) * pillarRadius;
      dummy.position.set(px, 1.18, pz);
      dummy.rotation.set((i % 2 === 0 ? 1 : -1) * 0.04, -ang, 0.03);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, 1.82, pz);
      dummy.updateMatrix();
      runeBands.setMatrixAt(i, dummy.matrix);
      pillarTops.push(new THREE.Vector3(px, 2.02, pz));
    }
    let cIdx = 0;
    const nextPt = new THREE.Vector3();
    for (let i = 0; i < pillarCount; i++) {
      const a = pillarTops[i];
      const b = pillarTops[(i + 1) % pillarCount];
      for (let k = 0; k < linksPerSpan; k++) {
        const u = (k + 0.5) / linksPerSpan;
        dummy.position.lerpVectors(a, b, u);
        dummy.position.y -= Math.sin(u * Math.PI) * 0.46;
        nextPt.lerpVectors(a, b, Math.min(1, u + 0.08));
        dummy.lookAt(nextPt);
        if (k % 2 === 1) dummy.rotateZ(Math.PI * 0.5);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        chains.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
    pillars.instanceMatrix.needsUpdate = true;
    runeBands.instanceMatrix.needsUpdate = true;
    chains.instanceMatrix.needsUpdate = true;
    this.disposables.push(pillarGeo, pillarMat, runeBandGeo, this.runeBandMat, chainGeo, chainMat);

    // 5. 8 Đỉnh Núi Đá 3D viễn cảnh nhô lên từ đúng mặt biển mây (-4.8m -> -0.6m, 0 cắt đỉnh màn hình)
    const spireCount = 8;
    const spireGeo = buildCraggyCliffGeometry(0.18, 4.6, 8.8, 7, 4);
    const spireMat = new THREE.MeshLambertMaterial({ color: '#171b2a', flatShading: true });
    const spires = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
    for (let i = 0; i < spireCount; i++) {
      const ang = (i / spireCount) * Math.PI * 2 + 0.34;
      const dist = 25 + (i % 3) * 5.0;
      const hScale = 0.72 + (i % 3) * 0.14;
      dummy.position.set(Math.cos(ang) * dist, -6.6 + (i % 2) * 0.35, Math.sin(ang) * dist);
      dummy.rotation.set(0.05 * ((i % 3) - 1), ang * 1.7, -0.04);
      dummy.scale.set(0.95 + (i % 2) * 0.3, hScale, 0.95 + ((i + 1) % 2) * 0.3);
      dummy.updateMatrix();
      spires.setMatrixAt(i, dummy.matrix);
    }
    spires.instanceMatrix.needsUpdate = true;
    this.disposables.push(spireGeo, spireMat);

    // 6. Biển mây giông 2 tầng độ cao (-4.8m đáy biển mây & -1.75m tầng mây lốc lưng chừng núi)
    this.seaMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: STORM_SEA_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uLayer: { value: 0 } },
      depthWrite: false,
    });
    this.seaGeo = new THREE.PlaneGeometry(260, 260);
    const sea = new THREE.Mesh(this.seaGeo, this.seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -4.8;

    this.midCloudMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: STORM_SEA_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uLayer: { value: 1 } },
      transparent: true,
      depthWrite: false,
    });
    const midCloudGeo = new THREE.PlaneGeometry(140, 140);
    const midCloud = new THREE.Mesh(midCloudGeo, this.midCloudMat);
    midCloud.rotation.x = -Math.PI / 2;
    midCloud.position.y = -1.75;
    this.disposables.push(midCloudGeo, this.midCloudMat);

    // 7. Nguồn sáng chớp sấm 3D hắt bóng trực tiếp lên nhân vật, thần binh và 6 trụ đá mỗi nhịp sét giáng
    this.thunderLight = new THREE.PointLight('#ffe29a', 0, 34, 1.5);
    this.thunderLight.position.set(0, 5.2, 0);

    this.group.add(sea, spires, midCloud, cliff, topDisc, curbMesh, pillars, runeBands, chains, this.thunderLight);
    this.center = new THREE.Vector3();
  }

  resolveCircle(pos, r) {
    const d = Math.hypot(pos.x, pos.z);
    const max = cfg.arena - r;
    if (d > max) {
      pos.x *= max / d;
      pos.z *= max / d;
    }
  }

  // guards: số Hộ Kiếp Đan uống trước khi lên đỉnh
  start(guards = 0) {
    const used = Math.min(guards, GUARD.max, this.game.player.inventory.count(GUARD.pill));
    if (used) this.game.player.inventory.addPill(GUARD.pill, -used);
    this.hurtMul = 1 - used * GUARD.reduce;
    const g = this.game;
    this.active = true;
    this.wave = 0;
    this.fired = 0;
    this.t = -cfg.intro;
    this.calm = true;
    this.pending = [];
    this.done = false;
    this.failed = false;
    this.flash = 0.65;
    if (this.endTimer) {
      clearTimeout(this.endTimer);
      this.endTimer = null;
    }
    if (g.world) g.world.visible = false;
    g.root.add(this.group);
    g.vfx.clear();
    g.ui.clearBars();
    g.player.reset(0, 0, 0);
    g.player.hp = g.player.maxHp;
    g.player.mp = g.player.maxMp;
    this.center.set(0, 0, 0);
    const cam = this.getCamera ? this.getCamera() : null;
    this.skyVfx = g.vfx.play('loi_kiep_troi', {
      origin: this.center,
      camera: cam,
      element: 'kim',
      radius: cfg.arena,
      live: true,
      loop: true,
      essential: true,
      timing: { charge: cfg.intro * 1000, burst: 0, fade: 2200 },
    });
    g.vfx.emitSound('loi_kiep', 'charge', this.center);
    const nextRealm = REALMS[g.realm.realm + 1]?.name || 'Cảnh giới mới';
    g.ui.toast(`⚡ Cửu Trọng Thiên Kiếp giáng lâm! Vượt qua ${cfg.waves.length} đợt Lôi Kiếp để đột phá ${nextRealm}`);
  }

  stop() {
    const g = this.game;
    this.active = false;
    this.thunderLight.intensity = 0;
    if (this.endTimer) {
      clearTimeout(this.endTimer);
      this.endTimer = null;
    }
    for (const s of this.pending) g.vfx.release(s.warn);
    this.pending = [];
    if (this.skyVfx) {
      g.vfx.stop(this.skyVfx);
      this.skyVfx = null;
    }
    g.vfx.clear();
    g.root.remove(this.group);
    if (g.world) g.world.visible = true;
  }

  get label() {
    if (this.calm && this.wave === 0) return '⚡ Lôi vân tụ đỉnh…';
    if (this.calm) return `⚡ Tụ lôi đợt ${Math.min(this.wave + 1, cfg.waves.length)}…`;
    return `⚡ Lôi kiếp đợt ${Math.min(this.wave + 1, cfg.waves.length)} / ${cfg.waves.length}`;
  }

  strike(w) {
    const g = this.game;
    const p = g.player.pos;
    const at = new THREE.Vector3();
    if (Math.random() < w.aimed) at.set(p.x, 0, p.z);
    else {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * (cfg.arena - 0.55);
      at.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    }
    const warn = g.vfx.play('canh_bao_tron', {
      origin: at,
      targetPoint: at,
      radius: w.radius,
      range: w.radius,
      timing: { charge: w.warning * 1000, burst: 100, fade: 150 },
    });
    this.pending.push({ at, t: w.warning, w, warn });
  }

  update(dt) {
    if (!this.active || this.done) return;
    const g = this.game;
    this.t += dt;
    this.visualTime += dt;
    this.flash = Math.max(0, this.flash - dt * 3.6);

    this.topMat.uniforms.uTime.value = this.visualTime;
    this.topMat.uniforms.uFlash.value = this.flash;
    this.seaMat.uniforms.uTime.value = this.visualTime;
    this.seaMat.uniforms.uFlash.value = this.flash;
    this.midCloudMat.uniforms.uTime.value = this.visualTime;
    this.midCloudMat.uniforms.uFlash.value = this.flash;
    this.runeBandMat.emissiveIntensity = 0.65 + 0.25 * Math.sin(this.visualTime * 3.2) + this.flash * 1.65;
    this.chainMat.emissiveIntensity = 0.28 + this.flash * 0.95;
    this.curbMat.emissiveIntensity = 0.26 + this.flash * 0.85;
    this.thunderLight.intensity = this.flash * 7.2;

    for (let i = this.pending.length - 1; i >= 0; i--) {
      const s = this.pending[i];
      if ((s.t -= dt) > 0) continue;
      this.pending.splice(i, 1);
      this.flash = 1.0;
      this.thunderLight.position.set(s.at.x, 5.2, s.at.z);
      this.thunderLight.intensity = 7.8;
      if (this.skyVfx) g.vfx.retrigger(this.skyVfx);
      g.vfx.play('loi_kiep_giang', { origin: s.at, radius: s.w.radius, element: 'kim', essential: true });
      g.vfx.emitSound('loi_kiep', 'burst', s.at);
      g.vfx.shake(0.25);
      if (this.failed || Math.hypot(g.player.pos.x - s.at.x, g.player.pos.z - s.at.z) >= s.w.radius + g.player.radius * 0.5) continue;
      if (g.player.invulnerable) {
        g.ui.damageNumber(g.player.pos, 0, 'perfect');
        continue;
      }
      const dmg = Math.round(g.player.maxHp * s.w.damage * this.hurtMul);
      g.ui.damageNumber(g.player.pos, dmg, 'hurt');
      g.vfx.emitSound('trung_don', 'burst', g.player.pos);
      if (g.player.hp - dmg <= 0) {
        g.player.hp = 1;
        this.failed = true;
      } else g.player.takeDamage(dmg);
    }
    if (this.failed) return this.finish(false);
    if (this.t < 0 && this.calm) return;
    this.calm = false;
    if (this.t < 0) return;
    const w = cfg.waves[this.wave];
    if (!w) {
      if (!this.pending.length) this.finish(true);
      return;
    }
    while (this.fired < w.strikes && this.t >= 0) {
      this.strike(w);
      this.fired++;
      this.t -= w.every;
    }
    if (this.fired >= w.strikes && !this.pending.length) {
      this.fired = 0;
      this.wave++;
      this.t = -cfg.rest;
      this.calm = true;
      if (this.wave < cfg.waves.length) {
        g.vfx.emitSound('loi_kiep', 'charge', this.center);
        g.ui.toast(`⚡ Đợt ${this.wave} đã vượt! Trống đồng Đông Sơn gầm vang — Lôi kiếp đợt ${this.wave + 1} sắp giáng!`);
      }
    }
  }

  finish(ok) {
    const g = this.game;
    this.done = true;
    if (this.skyVfx) {
      g.vfx.release(this.skyVfx);
      this.skyVfx = null;
    }
    const inv = g.player.inventory;
    const pill = pillFor(g.realm);
    if ((ok || !cfg.keepPillOnFail) && pill) inv.addPill(pill, -1);
    if (ok) {
      g.realm.realm++;
      g.realm.tier = 1;
      g.realm.exp = 0;
      g.player.applyGear();
      g.player.hp = g.player.maxHp;
      g.player.mp = g.player.maxMp;
      this.flash = 1.0;
      this.thunderLight.position.set(g.player.pos.x, 5.5, g.player.pos.z);
      this.thunderLight.intensity = 8.5;
      g.vfx.play('len_tang', { origin: g.player.pos, element: g.player.element, radius: 2.2, essential: true });
      g.vfx.emitSound('len_tang', 'burst', g.player.pos);
    }
    g.ui.setRealm(g.realm);
    g.saveChar();
    this.endTimer = setTimeout(() => {
      this.endTimer = null;
      this.onEnd(ok);
    }, ok ? 2000 : 1350);
  }

  dispose() {
    this.stop();
    this.cliffGeo.dispose();
    this.rockSideMat.dispose();
    this.topGeo.dispose();
    this.topMat.dispose();
    this.seaGeo.dispose();
    this.seaMat.dispose();
    for (const d of this.disposables) d.dispose?.();
    this.disposables.length = 0;
  }
}

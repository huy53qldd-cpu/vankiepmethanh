import * as THREE from 'three';
import cfg from '../data/tribulation.json';
import { REALMS } from './Realm.js';

// Thiên kiếp (việc 3.8): đỉnh núi cổ khắc trận đồ giữa biển mây giông cuộn sóng,
// bầu trời bão thiên kiếp và mặt Trống Đồng Đông Sơn 3D nghiêng ô-van (loi_kiep_troi) phát qua VfxManager.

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
  '}'
].join('\n');

// Biển mây giông cuộn lốc bên dưới đỉnh núi, lóe chớp vàng lam mỗi khi sét giáng
const STORM_SEA_FRAG = [
  'uniform float uTime;',
  'uniform float uFlash;',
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
  '  vec2 swirlUv = vec2(cos(a - uTime * 0.08 + r * 1.4), sin(a - uTime * 0.08 + r * 1.4)) * (r * 5.5);',
  '  float n1 = noise(swirlUv + uTime * 0.15);',
  '  float n2 = noise(swirlUv * 2.3 - uTime * 0.22);',
  '  float cloud = n1 * 0.62 + n2 * 0.38;',
  '  vec3 deepNight = vec3(0.03, 0.04, 0.08);',
  '  vec3 thunderCloud = vec3(0.10, 0.13, 0.20);',
  '  vec3 goldRim = vec3(0.75, 0.56, 0.22);',
  '  vec3 col = mix(deepNight, thunderCloud, smoothstep(0.25, 0.85, cloud));',
  '  float vein = smoothstep(0.72, 0.94, n2) * smoothstep(0.12, 0.65, r) * (1.0 - smoothstep(0.65, 1.0, r));',
  '  col += goldRim * vein * (0.18 + uFlash * 1.35);',
  '  gl_FragColor = vec4(col, 1.0);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Mặt đá đỉnh núi khắc trận đồ trống đồng cổ
const ARENA_TOP_FRAG = [
  'uniform float uTime;',
  'uniform float uFlash;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x);',
  '  float stoneGrain = 0.88 + 0.12 * sin(p.x * 26.0 + sin(p.y * 22.0)) * cos(p.y * 24.0);',
  '  vec3 rock = vec3(0.13, 0.12, 0.14) * stoneGrain;',
  '  float outerRing = smoothstep(0.91, 0.94, r) * (1.0 - smoothstep(0.96, 0.99, r));',
  '  float midRing = smoothstep(0.58, 0.60, r) * (1.0 - smoothstep(0.62, 0.64, r));',
  '  float teeth = step(0.1, sin(a * 36.0)) * smoothstep(0.84, 0.86, r) * (1.0 - smoothstep(0.89, 0.905, r));',
  '  float sunStar = pow(abs(cos(a * 6.0)), 10.0) * smoothstep(0.10, 0.20, r) * (1.0 - smoothstep(0.52, 0.58, r));',
  '  float rune = clamp(outerRing + midRing * 0.7 + teeth * 0.65 + sunStar * 0.55, 0.0, 1.0);',
  '  float pulse = 0.45 + 0.2 * sin(uTime * 2.2) + uFlash * 0.85;',
  '  vec3 bronzeGlow = vec3(0.88, 0.66, 0.26);',
  '  vec3 col = mix(rock, bronzeGlow, rune * clamp(pulse, 0.0, 1.0));',
  '  gl_FragColor = vec4(col, 1.0);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export class Tribulation {
  constructor(game, onEnd) {
    this.game = game;
    this.onEnd = onEnd;
    this.active = false;
    this.flash = 0;
    this.visualTime = 0;
    this.skyVfx = null;
    this.endTimer = null;
    this.group = new THREE.Group();
    this.group.name = 'thien_kiep';

    this.rockSideMat = new THREE.MeshLambertMaterial({ color: '#2b2d38' });
    this.cliffGeo = new THREE.CylinderGeometry(cfg.arena + 0.35, cfg.arena + 3.2, 4.2, 44, 1, true);
    const cliff = new THREE.Mesh(this.cliffGeo, this.rockSideMat);
    cliff.position.y = -2.1;

    this.topMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: ARENA_TOP_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      transparent: true,
    });
    this.topGeo = new THREE.PlaneGeometry((cfg.arena + 0.35) * 2, (cfg.arena + 0.35) * 2);
    const topDisc = new THREE.Mesh(this.topGeo, this.topMat);
    topDisc.rotation.x = -Math.PI / 2;
    topDisc.position.y = 0.005;

    this.seaMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: STORM_SEA_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      depthWrite: false,
    });
    this.seaGeo = new THREE.PlaneGeometry(240, 240);
    const sea = new THREE.Mesh(this.seaGeo, this.seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -3.8;

    this.group.add(sea, cliff, topDisc);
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

  start() {
    const g = this.game;
    this.active = true;
    this.wave = 0;
    this.fired = 0;
    this.t = -cfg.intro;
    this.calm = true;
    this.pending = [];
    this.done = false;
    this.failed = false;
    this.flash = 0;
    if (this.endTimer) {
      clearTimeout(this.endTimer);
      this.endTimer = null;
    }
    g.world.visible = false;
    g.root.add(this.group);
    g.vfx.clear();
    g.ui.clearBars();
    g.player.reset(0, 0);
    g.player.hp = g.player.maxHp;
    this.center.copy(g.player.pos);
    this.skyVfx = g.vfx.play('loi_kiep_troi', {
      origin: g.player.pos,
      element: 'kim',
      radius: cfg.arena,
      live: true,
      loop: true,
      essential: true,
      timing: { charge: cfg.intro * 1000, burst: 0, fade: 2200 },
    });
    g.ui.toast('Thiên kiếp giáng xuống! Sống sót qua 3 đợt lôi kiếp');
  }

  stop() {
    const g = this.game;
    this.active = false;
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
    if (this.calm && this.wave === 0) return 'Mây kéo đến…';
    if (this.calm) return 'Mây tụ lại…';
    return `Lôi kiếp đợt ${Math.min(this.wave + 1, cfg.waves.length)} / ${cfg.waves.length}`;
  }

  strike(w) {
    const g = this.game;
    const p = g.player.pos;
    const at = new THREE.Vector3();
    if (Math.random() < w.aimed) at.set(p.x, 0, p.z);
    else {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * (cfg.arena - 0.5);
      at.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    }
    const warn = g.vfx.play('canh_bao_tron', { origin: at, targetPoint: at, radius: w.radius, range: w.radius, timing: { charge: w.warning * 1000, burst: 100, fade: 150 } });
    this.pending.push({ at, t: w.warning, w, warn });
  }

  update(dt) {
    if (!this.active || this.done) return;
    const g = this.game;
    this.t += dt;
    this.visualTime += dt;
    this.flash = Math.max(0, this.flash - dt * 3.8);

    this.topMat.uniforms.uTime.value = this.visualTime;
    this.topMat.uniforms.uFlash.value = this.flash;
    this.seaMat.uniforms.uTime.value = this.visualTime;
    this.seaMat.uniforms.uFlash.value = this.flash;

    for (let i = this.pending.length - 1; i >= 0; i--) {
      const s = this.pending[i];
      if ((s.t -= dt) > 0) continue;
      this.pending.splice(i, 1);
      this.flash = 1.0;
      if (this.skyVfx) g.vfx.retrigger(this.skyVfx);
      g.vfx.play('loi_kiep_giang', { origin: s.at, radius: s.w.radius, element: 'kim', essential: true });
      g.vfx.emitSound('loi_kiep', 'burst', s.at);
      g.vfx.shake(0.25);
      if (this.failed || Math.hypot(g.player.pos.x - s.at.x, g.player.pos.z - s.at.z) >= s.w.radius + g.player.radius * 0.5) continue;
      const dmg = Math.round(g.player.maxHp * s.w.damage);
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
      if (this.wave < cfg.waves.length) g.ui.toast(`Đợt ${this.wave} qua. Lôi kiếp đợt ${this.wave + 1}!`);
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
    if (ok || !cfg.keepPillOnFail) inv.addPill(pill, -1);
    if (ok) {
      g.realm.realm++;
      g.realm.tier = 1;
      g.realm.exp = 0;
      g.player.applyGear();
      g.vfx.play('len_tang', { origin: g.player.pos, element: g.player.element, radius: 1.8, essential: true });
      g.vfx.emitSound('len_tang', 'burst', g.player.pos);
    }
    g.ui.setRealm(g.realm);
    g.saveChar();
    this.endTimer = setTimeout(() => {
      this.endTimer = null;
      this.onEnd(ok);
    }, ok ? 1800 : 1300);
  }

  dispose() {
    this.stop();
    this.cliffGeo.dispose();
    this.rockSideMat.dispose();
    this.topGeo.dispose();
    this.topMat.dispose();
    this.seaGeo.dispose();
    this.seaMat.dispose();
  }
}

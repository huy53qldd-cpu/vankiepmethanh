import * as THREE from 'three';
import cfg from '../data/tribulation.json';
import { REALMS } from './Realm.js';

// Thiên kiếp (việc 3.8): đỉnh núi cổ khắc trận đồ giữa biển mây giông cuộn sóng,
// mặt Trống Đồng Đông Sơn khổng lồ xoay trên tầng trời và bóng Lôi Công uy nghi hiện lên khi giáng lôi kiếp.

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
  '  vec3 deepNight = vec3(0.04, 0.05, 0.10);',
  '  vec3 thunderCloud = vec3(0.12, 0.15, 0.25);',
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

// Mặt Trống Đồng Đông Sơn khổng lồ xoay uy nghi trên bầu trời thiên kiếp + bóng Lôi Công hiện trong mây
const SKY_DRUM_FRAG = [
  'uniform float uTime;',
  'uniform float uFlash;',
  'uniform float uGodAwake;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float r = length(p);',
  '  if (r > 1.0) discard;',
  '  float a = atan(p.y, p.x) + uTime * 0.18;',
  '  float r1 = smoothstep(0.90, 0.93, r) * (1.0 - smoothstep(0.96, 0.99, r));',
  '  float r2 = smoothstep(0.68, 0.70, r) * (1.0 - smoothstep(0.73, 0.75, r));',
  '  float r3 = smoothstep(0.38, 0.40, r) * (1.0 - smoothstep(0.42, 0.44, r));',
  '  float teeth = step(0.0, sin(a * 40.0)) * smoothstep(0.77, 0.80, r) * (1.0 - smoothstep(0.86, 0.88, r));',
  '  float birds = smoothstep(0.35, 0.85, sin(a * 8.0 - r * 6.0)) * smoothstep(0.47, 0.52, r) * (1.0 - smoothstep(0.61, 0.66, r));',
  '  float sun = pow(abs(cos(a * 7.0)), 8.0) * smoothstep(0.06, 0.16, r) * (1.0 - smoothstep(0.32, 0.39, r));',
  '  float center = 1.0 - smoothstep(0.0, 0.12, r);',
  '  float drum = clamp(r1 + r2 * 0.85 + r3 * 0.8 + teeth * 0.6 + birds * 0.55 + sun * 0.9 + center * 0.75, 0.0, 1.0);',
  '  // Bóng Lôi Công hùng vĩ ẩn hiện ở trung tâm tầng mây phía bắc',
  '  vec2 gp = vec2(p.x * 1.35, p.y * 1.15 - 0.08);',
  '  float shoulders = (1.0 - smoothstep(0.22, 0.52, length(vec2(gp.x * 0.75, gp.y + 0.12))));',
  '  float head = 1.0 - smoothstep(0.09, 0.16, length(vec2(gp.x, gp.y - 0.24)));',
  '  float eyes = (1.0 - smoothstep(0.012, 0.032, length(vec2(abs(gp.x) - 0.042, gp.y - 0.25))));',
  '  float godBody = clamp(shoulders + head, 0.0, 1.0) * uGodAwake;',
  '  vec3 gold = vec3(1.0, 0.78, 0.34);',
  '  vec3 hot = vec3(1.0, 0.96, 0.82);',
  '  vec3 col = mix(gold, hot, clamp(sun * 0.6 + uFlash * 0.75 + eyes, 0.0, 1.0));',
  '  float alpha = drum * (0.28 + 0.12 * sin(uTime * 2.0) + uFlash * 0.55) + godBody * (0.16 + uFlash * 0.35) + eyes * uGodAwake * (0.65 + uFlash * 0.35);',
  '  alpha *= 1.0 - smoothstep(0.94, 1.0, r);',
  '  if (alpha < 0.006) discard;',
  '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));',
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
    this.group = new THREE.Group();
    this.group.name = 'thien_kiep';

    const rockSide = new THREE.MeshLambertMaterial({ color: '#2b2d38' });
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(cfg.arena + 0.35, cfg.arena + 3.2, 4.2, 44, 1, true), rockSide);
    cliff.position.y = -2.1;

    this.topMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: ARENA_TOP_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      transparent: true,
    });
    const topDisc = new THREE.Mesh(new THREE.PlaneGeometry((cfg.arena + 0.35) * 2, (cfg.arena + 0.35) * 2), this.topMat);
    topDisc.rotation.x = -Math.PI / 2;
    topDisc.position.y = 0.005;

    this.seaMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: STORM_SEA_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 } },
      depthWrite: false,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), this.seaMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -3.8;

    // Mặt trống đồng Đông Sơn + bóng Lôi Công trên nền mây phía sau đỉnh núi
    this.drumMat = new THREE.ShaderMaterial({
      vertexShader: SIMPLE_VERT,
      fragmentShader: SKY_DRUM_FRAG,
      uniforms: { uTime: { value: 0 }, uFlash: { value: 0 }, uGodAwake: { value: 0.35 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    this.drum = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), this.drumMat);
    this.drum.position.set(0, 4.5, -17);
    this.drum.rotation.x = -0.58;

    this.group.add(sea, cliff, topDisc, this.drum);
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
    g.world.visible = false;
    g.root.add(this.group);
    g.vfx.clear();
    g.ui.clearBars();
    g.player.reset(0, 0);
    g.player.hp = g.player.maxHp;
    g.ui.toast('Thiên kiếp giáng xuống! Sống sót qua 3 đợt lôi kiếp');
  }

  stop() {
    const g = this.game;
    this.active = false;
    for (const s of this.pending) g.vfx.release(s.warn);
    this.pending = [];
    g.vfx.clear();
    g.root.remove(this.group);
    g.world.visible = true;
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

    const godLevel = Math.min(1, 0.3 + this.wave * 0.35);
    this.topMat.uniforms.uTime.value = this.visualTime;
    this.topMat.uniforms.uFlash.value = this.flash;
    this.seaMat.uniforms.uTime.value = this.visualTime;
    this.seaMat.uniforms.uFlash.value = this.flash;
    this.drumMat.uniforms.uTime.value = this.visualTime;
    this.drumMat.uniforms.uFlash.value = this.flash;
    this.drumMat.uniforms.uGodAwake.value = godLevel;

    for (let i = this.pending.length - 1; i >= 0; i--) {
      const s = this.pending[i];
      if ((s.t -= dt) > 0) continue;
      this.pending.splice(i, 1);
      this.flash = 1.0;
      g.vfx.play('loi_kiep_giang', { origin: s.at, radius: s.w.radius, element: 'kim' });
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
    const inv = g.player.inventory;
    const pill = pillFor(g.realm);
    if (ok || !cfg.keepPillOnFail) inv.addPill(pill, -1);
    if (ok) {
      g.realm.realm++;
      g.realm.tier = 1;
      g.realm.exp = 0;
      g.player.applyGear();
      g.vfx.play('len_tang', { origin: g.player.pos, element: g.player.element, radius: 1.8 });
      g.vfx.emitSound('len_tang', 'burst', g.player.pos);
    }
    g.ui.setRealm(g.realm);
    g.saveChar();
    setTimeout(() => this.onEnd(ok), ok ? 1500 : 1200);
  }
}

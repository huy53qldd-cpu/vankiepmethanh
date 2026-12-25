import * as THREE from 'three';
import { computeDamage } from '../combat/damage.js';
import comboData from '../data/combo.json';
import passivesData from '../data/passives.json';
import VFX_TIMING from '../data/vfx_timing.json';
import rules from '../data/rules.json';
import { Projectiles } from './Projectiles.js';
import { buocToi } from './buoc.js';
import { gioNhip } from './nhip.js';
import { SWEEP_EASE } from '../render/weapons/can_dai.js';

const PASSIVES = passivesData.data;

// Đánh thường theo dữ liệu skill (GDD 5.2, 9.2): đoản kiếm chém vùng nón, cung gỗ và mảnh ngọc tàn phiến bắn đạn (Projectiles.js).
// - Giữ nút để đánh liên tục theo tốc đánh.
// - Tự nhắm: quái gần nhất nhìn thấy được (không bị tường chắn, không trong mây mù).
//   Không có quái trong tầm thì chém theo hướng nhân vật đang quay.
// - Đánh 3 nhịp (combo.json, GDD 5.2.1): nhịp 3 phải vận sức, hitbox rộng và mạnh hơn.
//   Quá chainWindow giây không đánh tiếp thì về nhịp 1.
// - Vùng nón: trúng tối đa maxTargets quái gần nhất trong nón. Nhịp có arc, range thì nón và vệt chém theo đúng đường kiếm.
// - Đòn mang hành của vũ khí chính; mỗi đòn trúng có tỷ lệ gắn hiệu ứng hành (src/combat/Status.js).

// Vũ khí nghề có hiệu ứng tạm riêng (đường đâm, luồng xuyên, gai đá) thì không mượn
const PLACEHOLDER_OWN = new Set(['ds_gi_attack', 'ps_cc_attack', 'ps_gt_t_attack', 'ps_gt_t_attack3']);
const PLAIN = [
  { pose: 'nhip_1', swing: -1 },
  { pose: 'nhip_2', swing: 1 },
]; // vũ khí không theo luật finisher 3 nhịp
const FIN = comboData.finisher;
const METEOR = comboData.meteor;
const tmpDir = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class BasicAttack {
  constructor(skill, game) {
    this.game = game;
    this.shots = new Projectiles(game);
    this.cooldown = 0;
    this.pending = null; // đòn đang vận sức
    this.falls = []; // thiên thạch đang rơi (Gậy thần)
    this.swept = []; // quái chờ lưỡi rìu quét tới
    this.lao = null; // song đao nhịp 3: đang xoay lao tới
    this.setSkill(skill);
  }

  // Đổi vũ khí
  setSkill(skill) {
    this.skill = skill;
    // Vũ khí nghề chưa có nhịp riêng thì mượn nhịp của vũ khí Tán tu cùng kiểu (việc 3.10, combo.json: borrow); riêng Quạt lông không theo 3 nhịp
    const lend = comboData.borrow?.[skill.id];
    this.steps = comboData.weapons[skill.id] || comboData.weapons[lend] || PLAIN;
    // Chưa có VFX thật của vũ khí nghề thì mượn VFX của vũ khí Tán tu cùng kiểu
    this.baseVfx = lend && !this.game.vfx.hasReal(skill.vfxId) && !PLACEHOLDER_OWN.has(skill.vfxId) ? `${lend}_attack` : skill.vfxId;
    this.reset();
  }

  // Bỏ đòn đang vận sức và đạn đang bay, về nhịp 1
  reset() {
    this.cancel();
    this.shots.clear();
    this.fansLeft = 3; // Quạt lông tối đa 3 chiếc quạt trên tay (GDD 5.2)
    for (const f of this.falls) this.game.vfx.stop(f.vfx);
    this.falls.length = 0;
  }

  cancel() {
    if (this.pending?.vfx) this.game.vfx.stop(this.pending.vfx);
    if (this.pending?.isFan) this.fansLeft = Math.min(3, (this.fansLeft ?? 2) + 1);
    this.pending = null;
    this.swept.length = 0;
    this.lao = null;
    this.tip = null;
    this.step = 0; // nhịp sắp đánh
    this.game.player.castLockT = 0;
  }

  get interval() {
    // Trần tốc đánh đọc từ rules.json (GDD 7.3)
    return 1 / Math.min(rules.combat.maxAttackSpeed, this.skill.attackSpeed * (1 + (this.game.player.gear?.attackSpeed || 0) + this.game.player.buffSpeed));
  }

  // Quái được nhắm (dùng cho cả vòng đỏ cam dưới chân; kiểm tra chênh lệch độ cao |dy| để đứng dưới hào sâu không khóa nhầm quái tít trên vách cao)
  findTarget(maxRange) {
    const g = this.game;
    const p = g.player.pos;
    const s = this.skill;
    const isRangedSkill = typeof s?.projectileSpeed === 'number' || s?.shape?.type === 'meteor' || s?.shape?.type === 'ground_instant' || maxRange > 5.0;
    const maxDy = isRangedSkill ? rules.combat.rangedMaxDy : rules.combat.meleeMaxDy;
    let best = null;
    let bestD = Infinity;
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      if (Math.abs((m.pos.y || 0) - (p.y || 0)) > maxDy) continue;
      const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - m.radius;
      if (d > maxRange || d >= bestD) continue;
      if (!g.fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      best = m;
      bestD = d;
    }
    return best;
  }

  update(dt, held) {
    this.cooldown -= dt;
    this.shots.update(dt);
    this.updateFalls(dt);
    // Mũi giáo sáng bám theo giáo cả lúc đâm ra và thu về, tới khi hiệu ứng tắt
    if (this.tip) {
      if (this.tip.vfx && !this.game.vfx.isAlive(this.tip.vfx)) this.tip = null;
      else {
        this.game.player.model.muzzle(this.tip.tip);
        this.tipEnd(this.tip);
      }
    }
    if (this.game.player.dead) return this.cancel();
    this.updateSwept(dt);
    this.updateLao(dt);
    if (this.pending) {
      const a = this.pending;
      this.follow(a); // hiệu ứng vận sức đi theo người
      a.wait -= dt;
      if (a.showVfx && a.lead > 0 && a.wait <= a.lead) {
        a.showVfx();
        a.showVfx = null;
      }
      if (a.wait <= 0) {
        this.follow(a); // cập nhật chuẩn tọa độ bàn tay (muzzle) ngay tại đỉnh vung tay trước khi bung đạn / VFX!
        if (a.showVfx) {
          a.showVfx();
          a.showVfx = null;
        }
        if (a.onStrikeWake) {
          a.onStrikeWake();
          a.onStrikeWake = null;
        }
        this.pending = null;
        this.strike(a);
      }
      return;
    }
    if (this.cooldown < -comboData.chainWindow) this.step = 0;
    if (!held || this.cooldown > 0) return;
    if (this.skill.id === 'ps_ql' && (this.fansLeft ?? 3) <= 0) return; // chờ quạt bay về mới phóng tiếp
    this.begin();
  }

  // Bắt đầu một nhịp: nhắm, quay người, phát hiệu ứng; nhịp 3 vận sức xong mới trúng
  begin() {
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const step = this.steps[this.step];
    const range = step.range || s.range;
    this.step = (this.step + 1) % this.steps.length;
    const next = this.steps[this.step];
    const fin = step.finisher ? { ...FIN, ...step.finisher } : null; // nhịp có số riêng thì đè lên số chung
    const base = this.interval;
    // time, damage của riêng từng nhịp (giáo múa lâu hơn nên mỗi đòn mạnh hơn tương ứng)
    const heSo = step.time || fin?.time || 1;
    this.cooldown = base * heSo;
    const hasCastTime = s.castTime > 0 && !step.ignoreCastWait;
    const castWait = hasCastTime ? Math.min(this.cooldown * 0.72, s.castTime * (base * s.attackSpeed)) : 0;
    const { windup, release, sweep } = gioNhip(step, base, heSo, castWait); // Chuỗi cườm tôn trọng castTime 0.5s; rìu: sweep là lúc lưỡi quét hết cung
    const [from, to] = step.arc || [0, 0];
    const angle = step.arc ? Math.abs(to - from) : s.shape.angle * (fin ? fin.hitbox : 1);

    const target = this.findTarget(range);
    if (target) {
      tmpDir.set(target.pos.x - p.x, 0, target.pos.z - p.z).normalize();
      player.faceInstant(tmpDir, 0.25 + windup);
    } else {
      player.getFacing(tmpDir);
    }
    player.model.play(step.pose, windup, this.cooldown, next.pose, release);
    player.buocDon = (di) => this.buocTheo(di);

    // dir: giữa vùng quét, có thể lệch sang bên so với hướng nhìn
    const shoot = typeof s.projectileSpeed === 'number'; // 'instant': luồng xuyên ra ngay, không bay
    const meteor = s.shape.type === 'meteor';
    const isFan = s.id === 'ps_ql';
    if (isFan) this.fansLeft = Math.max(0, (this.fansLeft ?? 3) - 1);
    const dir = tmpDir.clone().applyAxisAngle(UP, THREE.MathUtils.degToRad((from + to) / 2));
    // Góc nghiêng mặt dốc / chênh lệch độ cao Người chơi <-> Mục tiêu atan2(dy, distXZ)
    let slopePitch = 0;
    if (target) {
      const distXZ = Math.max(0.7, Math.hypot(target.pos.x - p.x, target.pos.z - p.z));
      const dy = (target.pos.y || 0) - (p.y || 0);
      slopePitch = THREE.MathUtils.clamp(Math.atan2(dy, distXZ), -0.60, 0.60);
    } else if (g.map?.heightAt) {
      const hAhead = g.map.heightAt(p.x + tmpDir.x * 2.2, p.z + tmpDir.z * 2.2);
      const hBehind = g.map.heightAt(p.x - tmpDir.x * 1.0, p.z - tmpDir.z * 1.0);
      slopePitch = THREE.MathUtils.clamp(Math.atan2(hAhead - hBehind, 3.2), -0.54, 0.54);
    }
    const attackToken = { ket: !!fin, counted: false, forceCrit: false, ambushUsed: false, ambushPct: 0 };
    const a = {
      dir,
      look: tmpDir.clone(),
      slopePitch,
      origin: p.clone(),
      angle,
      range,
      vfxRadius: step.bladeRadius || range,
      speedMul: step.speedMul || 1,
      stagger: typeof step.stagger === 'number' ? step.stagger : 0.8,
      spreadDeg: step.spreadDeg || 0,
      width: step.width,
      maxTargets: step.maxTargets || s.maxTargets,
      staggerSec: step.staggerSec || 0,
      slamImpact: step.slamImpact || null,
      shoot,
      isFan,
      attackToken,
      target,
      size: fin ? fin.hitbox : 1,
      coef: s.damageCoef * (step.damage || fin?.damage || 1),
      wait: release,
      shake: step.shake,
      vfxId: null,
      sweep,
      ripple: step.ripple || 0,
      arc: step.arc,
      tien: step.tien || null, // vừa đánh vừa lao tới
      vung: step.vung || 0, // nổ tròn quanh mục tiêu, bán kính
    };
    // Đàn: hiệu ứng hiện từ lúc vung tay, tụ về mặt đàn (staff bám theo món đang cầm)
    if (step.som) a.staff = player.model.muzzle(new THREE.Vector3());
    if (a.vung) {
      a.end = new THREE.Vector3();
      if (target) a.end.set(target.pos.x, target.pos.y || 0, target.pos.z);
      else {
        const xa = Math.max(0.5, (g.map.castRay ? g.map.castRay(p.x, p.z, tmpDir.x, tmpDir.z, 4.5) : 4.5) - 0.4);
        a.end.set(p.x + tmpDir.x * xa, 0, p.z + tmpDir.z * xa);
        a.end.y = g.map?.heightAt ? g.map.heightAt(a.end.x, a.end.z) : p.y || 0;
      }
    }
    // Giáo: hiệu ứng mọc ra từ mũi giáo thật (bám theo từng khung), hướng chếch lên/xuống theo động tác đâm (phiên 19b)
    if (meteor) this.aimMeteor(a, true);
    // Gậy thần hành Thổ: gai đất trồi dưới chân quái (bám theo quái tới lúc trồi), đầu gậy sáng lúc cast
    if (s.shape.type === 'ground_instant') {
      a.ground = true;
      a.staff = player.model.muzzle(new THREE.Vector3());
      const endX = target ? target.pos.x : p.x + tmpDir.x * METEOR.noTarget;
      const endZ = target ? target.pos.z : p.z + tmpDir.z * METEOR.noTarget;
      const endY = target ? (target.pos.y || 0) : (g.map?.heightAt ? g.map.heightAt(endX, endZ) : p.y || 0);
      a.end = new THREE.Vector3(endX, endY, endZ);
    }
    const lean = shoot || meteor ? null : player.model.thrust?.(step.pose);
    if (typeof lean === 'number') {
      a.tip = player.model.muzzle(new THREE.Vector3());
      const totalPitch = THREE.MathUtils.clamp(lean + slopePitch, -0.68, 0.68);
      a.aim = dir.clone().multiplyScalar(Math.cos(totalPitch)).setY(Math.sin(totalPitch));
      a.end = new THREE.Vector3();
      this.tipEnd(a);
    }
    // Trụ chân đứng yên tại chỗ khi vung chém, bắn tên hoặc tung chưởng (HUY chốt 2026-12-10, kiểu LMHT; trừ chiêu ghi rõ moveWhileCasting)
    const lockExtra = typeof step.lockAfter === 'number' ? step.lockAfter : shoot ? 0.06 : fin ? 0.14 : 0.1;
    if (!s.moveWhileCasting) player.lockMove(a.wait + lockExtra + sweep);
    // Nhịp 3 có VFX riêng nhưng chưa có bản thật thì dùng VFX đang mượn
    const vfxId = step.vfxId && (g.vfx.hasReal(step.vfxId) || this.baseVfx === s.vfxId) ? step.vfxId : this.baseVfx;
    a.vfxId = vfxId;
    const timing = { ...VFX_TIMING[vfxId] };
    if (windup) timing.charge = windup * 1000;
    if (hasCastTime) timing.charge = a.wait * 1000;
    if (sweep) {
      // Cận chiến quét cung rộng (Rìu, Thương nhịp 2): VFX bắt đầu bung đúng khoảnh khắc lưỡi vũ khí bắt đầu quét (a.wait) và quét đồng tốc với vũ khí!
      timing.charge = 0;
      timing.burst = sweep * 1000;
    } else if (!shoot && !meteor && (vfxId === 'ds_rx_attack3' || vfxId === 'ds_gi_attack3' || vfxId === 'ds_gi_attack')) {
      // Đòn đâm/kết liễu cận chiến: Giáo Nhịp 1 (nén vỏ plasma trên mũi thương thu vai -> bung tia xuyên đúng đỉnh đâm),
      // Rìu Nhịp 3 (tụ quang giương đỉnh đầu + vệt bổ dọc -> nổ hố nứt đúng lúc cắm đất),
      // & Thương Nhịp 3 (vẽ dải lụa 360° Toàn Tử không trung -> phóng Đại Thương Khí 5.2m)!
      timing.charge = a.wait * 1000;
    }
    if (step.som) timing.charge = a.wait * 1000;
    if (meteor) {
      timing.charge = a.wait * 1000;
      timing.burst = METEOR.fall * 1000;
      player.lockFacingT = Math.max(player.lockFacingT, a.wait + 0.15);
    }
    const leadFrac = typeof step.lead === 'number' ? step.lead : 1;
    if (shoot) {
      timing.charge = leadFrac > 0 ? a.wait * 1000 * leadFrac : 0;
      player.lockFacingT = Math.max(player.lockFacingT, a.wait + (typeof step.lockAfter === 'number' ? 0.06 : 0.15));
      this.follow(a);
    }
    a.lead = timing.charge / 1000;
    const element = player.attackElement;
    const triggerWakeAndBiome = () => {
      g.map?.biome?.onPlayerAttack?.(player.pos, a.look || a.dir, Math.max(3.2, range + 0.8), element);
      g.elementalWake?.beginSwing({
        player,
        dir: a.look || a.dir,
        element,
        range: a.vfxRadius || range,
        angleDeg: angle || (a.slamImpact ? 80 : 110),
        swing: step.swing || Math.sign(to - from) || 1,
        duration: Math.max(0.18, sweep || a.ripple || 0.24),
        isFinisher: !!fin,
        isRanged: shoot || meteor || s.shape.type === 'ground_instant',
        isPierce: (s.shape.type === 'line_pierce' && !step.arc) || !!a.slamImpact,
      });
    };
    const deferToApex = (shoot && leadFrac <= 0) || ((step.contact || step.trung) && !step.som && !hasCastTime && vfxId !== 'ds_rx_attack3' && vfxId !== 'ds_gi_attack3' && vfxId !== 'ds_gi_attack');
    // Quy tắc vàng (HUY 2026-12-17): Vũ khí tầm xa có lead=0 và cận chiến có sweep/contact chỉ phát VFX đúng tại đỉnh vung tay / đường quét lưỡi thật!
    const showVfx = () => {
      if (deferToApex || a.wait <= 0.04) triggerWakeAndBiome();
      else {
        a.onStrikeWake = triggerWakeAndBiome;
        // Thương Nhịp 3 Phi Long Tại Thiên: vẽ dải lụa nguyên tố xoay Thương Hoa 360° trên không trung suốt pha bật nhảy tụ lốc!
        if (vfxId === 'ds_gi_attack3') {
          g.elementalWake?.beginSwing({
            player,
            dir: a.look || a.dir,
            element,
            range: 2.3,
            angleDeg: 220,
            swing: 1,
            duration: Math.max(0.2, a.wait * 0.92),
            isFinisher: true,
            isRanged: false,
            isPierce: false,
          });
        }
      }
      return (a.vfx = g.vfx.play(vfxId, {
        element,
        weaponId: s.id,
        aeroStyle: s.id === 'ds_gi',
        origin: a.sky || (a.ground && a.end) || a.tip || a.origin,
        direction: a.fallDir || a.aim || a.dir,
        slopePitch: a.slopePitch || 0,
        ...(a.end && { targetPoint: a.end }),
        ...(a.staff && { tip: a.staff }),
        ...(meteor && { getGroundY: (x, z) => g.map?.heightAt?.(x, z) ?? player.pos.y ?? 0 }),
        ...(!shoot && !meteor && player?.model?.bladeSegment && {
          sampleBlade: (outInner, outOuter, ben) => player.model.bladeSegment(outInner, outOuter, ben),
          getOrigin: (outPos) => outPos.copy(player.pos),
          getGroundY: (x, z) => g.map?.heightAt?.(x, z) ?? player.pos.y ?? 0,
        }),
        angle,
        range: a.vfxRadius || range,
        reach: range, // tầm trúng đòn thật, nét chém vẽ ra tới đây
        radius: shoot || meteor ? (s.shape.width / 2) * a.size * (s.id === 'tt_cg' ? comboData.arrowScale : 1) : a.vfxRadius || range,
        live: shoot || !!a.end || s.shape.type === 'line_pierce',
        ...(shoot && { loop: true }),
        size: a.size,
        ...(s.nay && { host: (a.cham = { lan: 0 }) }), // Phi luân: đếm số lần chạm để hiệu ứng cắt đúng lúc
        essential: true,
        swing: step.swing || Math.sign(to - from),
        timing,
      }));
    };
    if (deferToApex) a.showVfx = showVfx;
    else showVfx();
    if (a.tip) this.tip = a;
    if (a.wait > 0) this.pending = a;
    else this.strike(a);
  }

  // Điểm cuối đường đâm của giáo: từ mũi giáo thật đi tiếp theo hướng đâm tới hết tầm (tầm tính từ chân), ít nhất 0,6 m
  tipEnd(a) {
    const p = this.game.player.pos;
    const left = Math.max(0.6, a.range - Math.hypot(a.tip.x - p.x, a.tip.z - p.z));
    a.end.copy(a.tip).addScaledVector(a.aim, left);
  }

  // Thiên thạch (Gậy thần): điểm rơi bám mục tiêu, chỗ bắt đầu rơi ở trên trời, lùi về phía người chơi để rơi chéo 45°.
  // Mục tiêu đang lướt / vồ thì thôi bám: giữ điểm rơi cũ, nên né được (HUY 2026-12-13)
  aimMeteor(a, first = false) {
    const p = this.game.player.pos;
    const t = a.target;
    if (first) {
      a.end = new THREE.Vector3();
      a.sky = new THREE.Vector3();
      a.fallDir = new THREE.Vector3();
      a.staff = this.game.player.model.muzzle(new THREE.Vector3());
      a.locked = false;
      if (t) a.end.set(t.pos.x, t.pos.y || 0, t.pos.z);
      else {
        const mx = p.x + a.look.x * METEOR.noTarget;
        const mz = p.z + a.look.z * METEOR.noTarget;
        a.end.set(mx, this.game.map?.heightAt ? this.game.map.heightAt(mx, mz) : p.y || 0, mz);
      }
    }
    if (t && !t.dead && !a.locked) {
      if (t.state === 'lunge') a.locked = true;
      else a.end.set(t.pos.x, t.pos.y || 0, t.pos.z);
    }
    if (first || !a.falling) {
      // Hướng rơi theo hướng từ người tới điểm rơi (rơi về phía địch, xa người chơi)
      tmpDir.set(a.end.x - p.x, 0, a.end.z - p.z);
      if (tmpDir.lengthSq() < 0.01) tmpDir.copy(a.look);
      a.fallDir.copy(tmpDir.normalize()).setY(-1).normalize();
    }
    a.top = a.top || new THREE.Vector3();
    a.top.copy(a.end).addScaledVector(a.fallDir, -METEOR.height / -a.fallDir.y);
    if (!a.falling) a.sky.copy(a.top);
  }

  updateFalls(dt) {
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const a = this.falls[i];
      a.t += dt;
      this.aimMeteor(a);
      if (a.staff && !this.game.player.dead) this.game.player.model.muzzle(a.staff); // đuôi sáng bám đầu trượng suốt nhát bổ
      const k = Math.min(1, a.t / METEOR.fall);
      a.sky.copy(a.top).lerp(a.end, k);
      if (k < 1) continue;
      this.falls.splice(i, 1);
      if (a.vfx) this.game.vfx.release(a.vfx);
      if (a.shake) this.game.vfx.shake(a.shake);
      const m = a.target;
      const r = (this.skill.shape.width || 0.3) * a.size * 0.5;
      if (m && !m.dead && !m.immune && Math.hypot(m.pos.x - a.end.x, m.pos.z - a.end.z) <= m.radius + r) this.damage([m], a.fallDir.clone().setY(0).normalize(), a.coef, this.skill, true, a.attackToken);
    }
  }

  // Đạn đang lên tay thì ở chỗ vũ khí, chém thì ở chân nhân vật
  follow(a) {
    const { player } = this.game;
    if (a.staff) player.model.muzzle(a.staff);
    if (a.tip) {
      player.model.muzzle(a.tip);
      this.tipEnd(a);
    }
    if (a.sky) this.aimMeteor(a);
    if ((a.ground || a.vung) && a.target && !a.target.dead) a.end.set(a.target.pos.x, a.target.pos.y || 0, a.target.pos.z);
    if (a.shoot) player.model.muzzle(a.origin);
    else a.origin.copy(player.pos);
  }

  launch(a) {
    const g = this.game;
    if (a.shake) g.vfx.shake(a.shake);
    const s = this.skill;
    const p = g.player.pos;
    // Tay cầm vũ khí thò qua tường thì bắn từ chỗ đứng
    if (!g.map.hasLineOfSight(p.x, p.z, a.origin.x, a.origin.z) || g.map.isWallAt(a.origin.x, a.origin.z)) a.origin.set(p.x, a.origin.y, p.z);
    const aim = a.target && !a.target.dead ? a.target.pos : null;
    if (aim) {
      const aimY = (aim.y || 0) + Math.min(1.4, Math.max(0.6, (a.target.height || 1.35) * 0.55));
      a.dir.set(aim.x - a.origin.x, aimY - a.origin.y, aim.z - a.origin.z).normalize();
    } else if (a.slopePitch) {
      const horiz = tmpDir.set(a.dir.x, 0, a.dir.z).normalize();
      const cosP = Math.cos(a.slopePitch);
      a.dir.set(horiz.x * cosP, Math.sin(a.slopePitch), horiz.z * cosP).normalize();
    }
    const isBoomerang = s.shape.type === 'boomerang';
    // Nỏ: tối đa hitsPerTarget mũi trúng cùng 1 mục tiêu và chỉ kích hoạt hiệu ứng hành tối đa 1 lần mỗi loạt (volley_once)
    const volley = s.shape.type === 'cone_volley' ? { hits: new Map(), maxPerMob: s.hitsPerTarget || 2, procced: new Set(), once: s.elementProcPer === 'volley_once' } : null;
    // Phi luân: trúng lại cùng một con thì yếu dần (lan: con này đã trúng mấy lần rồi)
    const giam = s.nay?.giam || 0;
    const hitBullet = (m, dir, first, lan = 0) => {
      if (volley) {
        const count = volley.hits.get(m) || 0;
        if (count >= volley.maxPerMob) return;
        volley.hits.set(m, count + 1);
      }
      const skipProc = !!(volley?.once && volley.procced.has(m));
      if (volley?.once) volley.procced.add(m);
      this.damage([m], dir, a.coef * (1 - giam) ** lan, s, first, a.attackToken, skipProc);
    };
    const projSpeed = s.projectileSpeed * (a.speedMul || 1);
    this.shots.add({
      pos: a.origin,
      dir: a.dir,
      speed: projSpeed,
      range: a.range,
      width: s.shape.width * a.size,
      maxTargets: s.maxTargets,
      target: s.homing ? a.target : null,
      boomerang: isBoomerang,
      nay: s.nay || null,
      cham: a.cham,
      onDone: isBoomerang ? () => { this.fansLeft = Math.min(3, (this.fansLeft ?? 2) + 1); } : null,
      vfx: a.vfx,
      onHit: (m, dir, first, lan) => hitBullet(m, dir, first, lan),
    });
    // Nỏ: thêm mũi tên toả hình nón; Phi châm: 3 ngân châm phóng liền sát đầu ngón tay (không bao giờ mọc sau lưng nhân vật!)
    const n = s.hitsPerAttack || 1;
    const stagger = typeof a.stagger === 'number' ? a.stagger : 0.8;
    const spreadDeg = a.spreadDeg || 0;
    for (let i = 1; i < n; i++) {
      const dir = a.dir.clone();
      const pos = a.origin.clone();
      if (s.shape.type === 'cone_volley') {
        dir.applyAxisAngle(UP, THREE.MathUtils.degToRad(s.shape.angle) * ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / (n - 1));
      } else {
        if (spreadDeg > 0) {
          const sign = i % 2 ? 1 : -1;
          dir.applyAxisAngle(UP, THREE.MathUtils.degToRad(spreadDeg * sign * Math.ceil(i / 2)));
        }
        pos.addScaledVector(a.dir, -stagger * i);
      }
      this.shots.add({
        pos,
        dir,
        speed: projSpeed,
        range: a.range + (s.shape.type === 'cone_volley' ? 0 : stagger * i),
        width: s.shape.width ?? 0.3,
        maxTargets: s.maxTargets,
        target: s.homing && s.shape.type !== 'cone_volley' ? a.target : null,
        vfx: g.vfx.play(a.vfxId || this.baseVfx, { element: g.player.attackElement, origin: pos, direction: dir, radius: (s.shape.width ?? 0.3) / 2, live: true, loop: true, essential: true, timing: { charge: 0, burst: 400, fade: 200 } }),
        onHit: (m, d) => hitBullet(m, d, false),
      });
    }
  }

  // Bắn đạn, hoặc gây sát thương cho quái trong nón
  strike(a) {
    if (a.shoot) return this.launch(a);
    if (a.sky) {
      a.falling = true;
      a.t = 0;
      return this.falls.push(a);
    }
    if (a.tien) {
      if (a.shake) this.game.vfx.shake(a.shake);
      this.lao = { a, dir: a.look.clone(), s: this.skill, t: 0, trung: new Map(), chan: false };
      return this.updateLao(0);
    }
    if (a.vung) return this.strikeVung(a);
    // Nhịp có arc thì chém vùng nón dù vũ khí là kiểu đâm thẳng (thương đòn 2)
    const type = a.arc ? 'cone' : this.skill.shape.type;
    if (a.shake && !a.ripple) this.game.vfx.shake(a.shake);
    if (type === 'line' || type === 'line_pierce') return this.strikeLine(a);
    if (type === 'ground_instant') return a.target && !a.target.dead && !a.target.immune && this.damage([a.target], a.look, a.coef, this.skill, true, a.attackToken, false, a.staggerSec);
    if (a.slamImpact) return this.strikeSlam(a);
    const { dir, look, angle, range, coef } = a;
    const g = this.game;
    const s = this.skill;
    const player = g.player;
    const p = player.pos;
    const half = THREE.MathUtils.degToRad(angle) / 2;
    const maxTargets = a.maxTargets === 'all' ? Infinity : (a.maxTargets || s.maxTargets);
    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      if (Math.abs((m.pos.y || 0) - (p.y || 0)) > 2.38) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d - m.radius > range) continue;
      const ang = d > 0.01 ? Math.acos(Math.max(-1, Math.min(1, (dx * dir.x + dz * dir.z) / d))) : 0;
      // Quái sát người (chồng lên nhân vật) thì luôn trúng
      if (ang > half && d > m.radius + player.radius) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d });
    }
    hits.sort((a, b) => a.d - b.d);
    hits.length = Math.min(hits.length, maxTargets);
    if (hits.length && (a.sweep || a.ripple)) {
      // Rìu: quái trúng lần lượt lúc lưỡi rìu quét tới (hoặc chấn động lan tới), chỉ con đầu khựng hình
      const [from, to] = (a.arc || [-90, 90]).map(THREE.MathUtils.degToRad);
      const list = hits.map(({ m, d }) => {
        if (!a.sweep) return { m, t: (Math.min(d, range) / range) * a.ripple, dir: look, coef, s, feel: false, token: a.attackToken, staggerSec: a.staggerSec };
        const dx = m.pos.x - p.x;
        const dz = m.pos.z - p.z;
        const at = Math.atan2(dx * look.z - dz * look.x, dx * look.x + dz * look.z);
        return { m, t: Math.max(0, Math.min(1, (at - from) / (to - from))) ** (1 / SWEEP_EASE) * a.sweep, dir: look, coef, s, feel: false, token: a.attackToken, staggerSec: a.staggerSec };
      });
      list.sort((x, y) => x.t - y.t)[0].feel = true;
      this.swept.push(...list);
      this.updateSwept(0);
    } else if (hits.length) this.damage(hits.map((h) => h.m), look, coef, s, true, a.attackToken, false, a.staggerSec);
  }

  // Rìu Xéo Nhịp 3 Khai Sơn Liệt Địa: tâm chấn nằm chính xác tại tọa độ lưỡi rìu 3D cắm xuống đất (offset ~1.75m trước mặt)
  // kết hợp vòng xung kích tròn bán kính craterRadius (2.6m) + vết nứt nguyên tố xẻ đất chạy thẳng fissureRange (4.5m)!
  strikeSlam(a) {
    const g = this.game;
    const s = this.skill;
    const p = g.player.pos;
    const dir = a.look;
    const cfg = a.slamImpact;
    let cx = p.x + dir.x * (cfg.offset || 1.75);
    let cz = p.z + dir.z * (cfg.offset || 1.75);
    if (g.player.model?.bladeSegment) {
      const bIn = new THREE.Vector3();
      const bOut = new THREE.Vector3();
      if (g.player.model.bladeSegment(bIn, bOut)) {
        bIn.lerp(bOut, 0.78);
        cx = bIn.x;
        cz = bIn.z;
      }
    }
    const craterR = cfg.craterRadius || 2.6;
    const fisRange = cfg.fissureRange || 4.5;
    const fisHalfW = (cfg.fissureWidth || 1.8) * 0.5;
    const staggerSec = cfg.staggerSec || a.staggerSec || 0;
    const maxTargets = a.maxTargets === 'all' ? Infinity : (a.maxTargets || s.maxTargets);
    if (a.shake) g.vfx.shake(a.shake);

    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      if (Math.abs((m.pos.y || 0) - (p.y || 0)) > 2.45) continue;
      const dCrater = Math.hypot(m.pos.x - cx, m.pos.z - cz);
      const inCrater = dCrater - m.radius <= craterR;
      const dxP = m.pos.x - p.x;
      const dzP = m.pos.z - p.z;
      const along = dxP * dir.x + dzP * dir.z;
      const perp = Math.abs(dxP * dir.z - dzP * dir.x);
      const inFissure = along >= -m.radius && along <= fisRange + m.radius && perp <= fisHalfW + m.radius;
      if (!inCrater && !inFissure) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d: dCrater });
    }
    hits.sort((x, y) => x.d - y.d);
    hits.length = Math.min(hits.length, maxTargets);
    if (hits.length && a.ripple) {
      const maxSpan = Math.max(craterR, fisRange);
      const list = hits.map(({ m, d }) => ({
        m,
        t: Math.min(1, d / maxSpan) * a.ripple,
        dir: dir.clone(),
        coef: a.coef,
        s,
        feel: false,
        token: a.attackToken,
        staggerSec,
      }));
      list[0].feel = true;
      this.swept.push(...list);
      this.updateSwept(0);
    } else if (hits.length) {
      this.damage(hits.map((h) => h.m), dir.clone(), a.coef, s, true, a.attackToken, false, staggerSec);
    }
  }

  // Nhịp có bước chân thật (rìu): nhân vật bước theo đúng bàn chân, gặp tường hay quái đứng chắn thì dừng
  buocTheo(di) {
    const g = this.game;
    const p = g.player.pos;
    for (const m of g.monsters) {
      if (m.dead || Math.abs((m.pos.y || 0) - (p.y || 0)) > 2.38) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const d = Math.hypot(dx, dz) || 1e-3;
      if (d > m.radius + g.player.radius + comboData.buocCach) continue;
      const vao = (di.x * dx + di.z * dz) / d;
      if (vao > 0) {
        di.x -= (vao * dx) / d;
        di.z -= (vao * dz) / d;
      }
    }
    const xa = Math.hypot(di.x, di.z);
    if (xa > 1e-5) buocToi(g, di.multiplyScalar(1 / xa), xa);
  }

  // Song đao nhịp 3: xoay hai đao lao tới một đoạn, chém mọi con trên đường, mỗi con tối đa `lan` nhát
  updateLao(dt) {
    const l = this.lao;
    if (!l) return;
    const g = this.game;
    const { tien: c } = l.a;
    const p = g.player.pos;
    const truoc = l.t;
    l.t = Math.min(c.giay, l.t + dt);
    // Bật nhanh lúc đầu, hãm dần về cuối
    const quang = (t) => 1 - (1 - t / c.giay) ** 1.7;
    const di = c.xa * (quang(l.t) - quang(truoc));
    if (di > 0 && !l.chan) l.chan = !buocToi(g, l.dir, di);
    if (g.player.dead) return (this.lao = null);
    for (const m of [...g.monsters]) {
      if (m.dead || m.immune) continue;
      if (Math.abs((m.pos.y || 0) - (p.y || 0)) > 2.38) continue;
      if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - m.radius > c.ban_kinh) continue;
      const cu = l.trung.get(m);
      if (cu && (cu.n >= c.lan || l.t - cu.t < c.cach)) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      const dau = l.trung.size === 0;
      l.trung.set(m, { n: (cu?.n || 0) + 1, t: l.t });
      this.damage([m], l.dir, l.a.coef, l.s, dau, l.a.attackToken);
    }
    if (l.t >= c.giay) this.lao = null;
  }

  // Đàn nhịp 3: nổ tròn quanh mục tiêu
  strikeVung(a) {
    const g = this.game;
    const s = this.skill;
    if (a.shake) g.vfx.shake(a.shake);
    const hits = g.monsters.filter(
      (m) => !m.dead && !m.immune && Math.abs((m.pos.y || 0) - a.end.y) <= 2.45 && Math.hypot(m.pos.x - a.end.x, m.pos.z - a.end.z) - m.radius <= a.vung && g.map.hasLineOfSight(a.end.x, a.end.z, m.pos.x, m.pos.z),
    );
    if (hits.length) this.damage(hits, a.look, a.coef, s, true, a.attackToken, false, a.staggerSec);
  }

  updateSwept(dt) {
    for (const h of this.swept) h.t -= dt;
    for (const h of this.swept.filter((x) => x.t <= 0)) if (!h.m.dead && !h.m.immune) this.damage([h.m], h.dir, h.coef, h.s, h.feel, h.token, false, h.staggerSec || 0);
    if (this.swept.length) this.swept = this.swept.filter((x) => x.t > 0);
  }

  // Giáo đâm thẳng, Chuỗi cườm luồng năng lượng xuyên mọi mục tiêu thẳng hàng (GDD 5.2)
  strikeLine(a) {
    const g = this.game;
    const s = this.skill;
    const p = g.player.pos;
    const dir = a.target && !a.target.dead ? tmpDir.set(a.target.pos.x - p.x, 0, a.target.pos.z - p.z).normalize() : a.look;
    const half = ((a.width || s.shape.width || 1) * (a.width ? 1 : a.size)) / 2;
    const maxT = a.maxTargets || s.maxTargets;
    const most = maxT === 'all' ? Infinity : maxT;
    const hits = [];
    for (const m of g.monsters) {
      if (m.dead || m.immune) continue;
      if (Math.abs((m.pos.y || 0) - (p.y || 0)) > 2.45) continue;
      const dx = m.pos.x - p.x;
      const dz = m.pos.z - p.z;
      const along = dx * dir.x + dz * dir.z;
      if (along < -m.radius || along > a.range + m.radius) continue;
      if (Math.abs(dx * dir.z - dz * dir.x) > half + m.radius) continue;
      if (!g.map.hasLineOfSight(p.x, p.z, m.pos.x, m.pos.z)) continue;
      hits.push({ m, d: along });
    }
    hits.sort((x, y) => x.d - y.d);
    hits.length = Math.min(hits.length, most);
    if (hits.length && a.ripple) {
      // Thương đòn 3 Long Đằng Xuyên Vân: luồng xoáy ốc xuyên dọc từ mũi thương ra hết 5.2m, quái trúng lần lượt!
      if (a.shake) g.vfx.shake(a.shake);
      const list = hits.map(({ m, d }) => ({ m, t: (Math.max(0, d) / a.range) * a.ripple, dir: dir.clone(), coef: a.coef, s, feel: false, token: a.attackToken, staggerSec: a.staggerSec || 0 }));
      list[0].feel = true;
      this.swept.push(...list);
      this.updateSwept(0);
    } else if (hits.length) this.damage(hits.map((h) => h.m), dir.clone(), a.coef, s, true, a.attackToken, false, a.staggerSec || 0);
  }

  // s: kỹ năng lúc ra đòn
  // feel: có khựng hình và rung không (mũi tên xuyên chỉ khựng ở con đầu)
  damage(hits, dir, coef, s, feel = true, token = null, skipProc = false, staggerSec = 0) {
    const g = this.game;
    const { player } = g;
    player.stir();
    let dealt = 0;
    let landedHits = 0;
    let hasCrit = false;
    const critOrigin = new THREE.Vector3();
    const me = player.combat;
    // Nội tại Kim "Kim Cốt": mỗi đòn đánh thường thứ 5 trúng đích chắc chắn bạo kích
    let forceCrit = false;
    if (player.element === 'kim') {
      if (token) {
        if (!token.counted) {
          token.counted = true;
          const every = PASSIVES.kim?.everyHits || 5;
          player.kimHits = (player.kimHits + 1) % every;
          token.forceCrit = player.kimHits === 0;
        }
        forceCrit = token.forceCrit;
      } else {
        const every = PASSIVES.kim?.everyHits || 5;
        player.kimHits = (player.kimHits + 1) % every;
        forceCrit = player.kimHits === 0;
      }
    }
    // Áo tơi lá: đánh thì lộ diện, lá rừng bung tán loạn, đòn đầu mạnh hơn (việc 3.11)
    let ambushPct = 0;
    if (token) {
      if (!token.ambushUsed) {
        token.ambushUsed = true;
        token.ambushPct = player.ambush || 0;
        player.ambush = 0;
      }
      ambushPct = token.ambushPct;
    } else {
      ambushPct = player.ambush || 0;
      player.ambush = 0;
    }
    if (player.hiddenVfx) {
      g.vfx.release(player.hiddenVfx);
      player.hiddenVfx = null;
    }
    player.hidden = 0;
    player.bossHiddenT = 0;
    const trait = player.job?.trait;
    const hanKhi = player.element === 'thuy' ? PASSIVES.thuy?.bonusVsSlowed || 0.1 : 0;
    let triggeredHighGround = false;
    for (const m of hits) {
      if (m.dead || m.immune) continue; // vừa chết vì ấn lửa nổ lan hoặc miễn nhiễm
      // Xạ tiễn "Bách bộ xuyên dương" (GDD 4.4): mục tiêu xa (tính tới mép thân) cộng thêm sát thương
      const farPct = trait?.farBonus && Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) - m.radius > trait.farRange ? trait.farBonus : 0;
      // Nội tại Thủy "Hàn Khí": quái đang bị làm chậm nhận thêm sát thương
      const slowPct = hanKhi && m.status.moveMul < 1 ? hanKhi : 0;
      // Lợi thế "Áp Chế Cao Địa": đứng cao hơn mục tiêu từ 1.15m trở lên tung đòn đánh xuống cộng thêm 12% sát thương!
      const elevAdv = (player.pos.y || 0) - (m.pos.y || 0);
      const highGroundPct = elevAdv >= rules.highGround.minDy ? rules.highGround.bonusPct : 0;
      if (highGroundPct > 0) triggeredHighGround = true;
      const bonusPct = farPct + slowPct + highGroundPct;
      const { amount, crit } = computeDamage({ ...me, bonusPct, forceCrit, mul: 1 + ambushPct }, coef, s.damageType, m.combat);
      const actual = m.takeHit(amount, false, me.element, dir) || 0;
      if (staggerSec > 0 && !m.dead && !m.boss) {
        m.flinchT = Math.max(m.flinchT || 0, staggerSec + 0.06);
        m.ccT = Math.max(m.ccT || 0, staggerSec);
      }
      dealt += actual;
      landedHits++;
      g.ui.damageNumber(m.pos, amount, `${s.damageType}${crit ? ' crit' : ''}`);
      const hitKind =
        s.damageType === 'magic'
          ? 'magic'
          : s.id === 'ds_rx'
            ? 'blunt'
            : s.id === 'ds_gi' || s.id === 'xt_cu' || s.id === 'xt_no' || s.id === 'xt_pc' || s.id === 'tt_cg'
              ? 'pierce'
              : 'slash';
      const hitY = Math.min(1.85, Math.max(0.62, (m.radius || 0.6) * (m.boss ? 1.15 : 1.05)));
      const mobGroundY = m.pos.y || 0;
      const hitPos = new THREE.Vector3(m.pos.x, mobGroundY + hitY, m.pos.z);
      if (crit) {
        hasCrit = true;
        critOrigin.copy(hitPos);
        g.critFlashes?.spawn(hitPos, me.element, m.boss ? 1.45 : 1.05);
      }
      // C.2: Mục tiêu trúng đòn tóe bùng chùm hạt nguyên tố rực rỡ + ánh sáng nguyên tố hắt sàn ở đúng cao độ 3D!
      g.elementalWake?.spawnHitBurst(hitPos, dir, me.element, crit, mobGroundY);
      g.vfx.play(s.hitVfx || 'tia_trung_don', {
        element: me.element,
        origin: hitPos,
        direction: dir,
        kind: hitKind,
        // Dấu nổ là điểm nhấn: nhịp 3 to gấp rưỡi, chí mạng to thêm, con trúng ké nhỏ hơn cho đỡ rối
        size: (token?.ket ? 1.45 : 1) * (crit ? 1.2 : 1) * (landedHits > 1 ? 0.78 : 1),
      });
      if (!skipProc) m.status.onBasicHit(me.element, me, s.elementProcChance);
    }
    const isRanged = player.job ? player.job.id !== 'dau_si' : s.id === 'tt_cg' || s.id === 'tt_nt';
    const steal = player.lifestealRate(isRanged);
    if (steal > 0 && dealt > 0 && !player.dead) player.hp = Math.min(player.maxHp, player.hp + dealt * steal);
    if (landedHits > 0) {
      g.ui.registerCombo?.(landedHits, hasCrit);
      if (triggeredHighGround && (g.time - (this._lastHighGroundToastT || -10) > 7.5)) {
        this._lastHighGroundToastT = g.time;
        g.ui.toast?.('⛰️ Áp Chế Cao Địa (+12% Sát thương)', 2.1);
      }
    }
    // Cảm giác đòn & Hiệu ứng màn hình nhẹ khi nổ Crit (D.2: hit-stop ~42ms + micro-FOV punch ~1.35° trong 95ms + tia chớp kim quang)
    if (!feel) return;
    if (hasCrit) {
      g.vfx.hitStop(g.feel.critHitStopMs || 42);
      g.vfx.shake(g.feel.critShake || 0.26);
      g.onCameraPunch?.(-(g.feel.critFovPunch || 1.35), g.feel.critPunchSec || 0.095);
    } else {
      g.vfx.hitStop(token?.ket ? g.feel.finisherHitStopMs || g.feel.hitStopMs : g.feel.hitStopMs);
      g.vfx.shake(token?.ket ? g.feel.finisherShake || g.feel.hitShake : g.feel.hitShake);
    }
  }
}

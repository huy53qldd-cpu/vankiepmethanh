import * as THREE from 'three';
import affixData from '../data/elite_affixes.json';
import playerCfg from '../data/player.json';
import rules from '../data/rules.json';
import { NearVfx } from '../vfx/NearVfx.js';
import { makeCoins, makeLoot } from '../render/models.js';
import { RARITY, itemName, itemQualityLabel, rollDrops } from '../items/items.js';
import { precious, rollCoins, salvageValue } from '../items/economy.js';
import eco from '../data/economy.json';

// Vòng lặp map (GDD 1, 2.2, 2.3): hạ tinh anh → nhặt ấn triện → mở kết giới phòng boss.
// Chết chơi lại vẫn GIỮ: ấn đã lấy, tinh anh đã hạ, đồ quý còn nằm trên đất, kết giới đã mở.
// Tự gom tiền đồng và tự phân giải đồ rơi phẩm thấp tồn đọng lâu ngày để bản lưu luôn nhẹ & 60 FPS (Lỗi #14, #16 PLAN.md).

const SLOT_STEP = rules.sealGate.slotStepSec;
const OPEN_DELAY = rules.sealGate.openDelaySec;
const PASS_DELAY = rules.sealGate.passDelaySec;
const DROP_CFG = rules.drops;

export class SealQuest {
  constructor(game) {
    this.game = game;
    this.need = game.mapDef.elites.sealsToOpenBoss;
    this.openRange = game.mapDef.elites.gateOpenRange;
    this.seals = 0;
    this.downed = new Set();
    this.drops = [];
    const gate = game.maze.bossGate;
    this.gate = gate;
    this.gateOpen = !gate;
    this.lit = 0;
    this.stepT = 0;
    this.passT = -1;
    this.hinted = false;
    if (gate) {
      game.map.setClosed(gate.tiles, true);
      const gy = game.map.heightAt ? game.map.heightAt(gate.center[0], gate.center[1]) : 0;
      this.gateVfx = new NearVfx(game, 'ket_gioi_phong_boss', {
        element: game.mapElement,
        origin: new THREE.Vector3(gate.center[0], gy, gate.center[1]),
        direction: new THREE.Vector3(gate.dir[0], 0, gate.dir[1]),
        radius: gate.halfWidth,
        range: 2.6,
      });
      this.gateStarts = 0;
    }
  }

  // Tiến độ để lưu game: luôn giữ đủ Ấn Triện & giới hạn tối đa maxSavedDrops món quý/mới nhất để không phình localStorage
  state() {
    const seals = [];
    const others = [];
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.kind === 'seal') seals.push(d);
      else others.push(d);
    }
    if (others.length > DROP_CFG.maxSavedDrops) {
      others.sort((a, b) => {
        const pa = a.kind === 'item' && precious(a.item) ? 1 : 0;
        const pb = b.kind === 'item' && precious(b.item) ? 1 : 0;
        if (pa !== pb) return pb - pa;
        return a.t - b.t;
      });
      others.length = DROP_CFG.maxSavedDrops;
    }
    const savedList = [...seals, ...others];
    return {
      seals: this.seals,
      downed: [...this.downed],
      gateOpen: this.gateOpen || this.passT >= 0,
      drops: savedList.map((d) => [d.kind, +d.pos.x.toFixed(1), +d.pos.z.toFixed(1), d.item]),
    };
  }

  apply(s) {
    for (const d of this.drops) {
      if (d.vfx) d.vfx.stop();
      if (d.beamVfx) d.beamVfx.stop();
      if (d.obj) d.obj.removeFromParent();
    }
    this.drops = [];
    this.seals = s.seals || 0;
    this.downed = new Set(s.downed || []);
    for (const [kind, x, z, item] of s.drops || []) this.addDrop(kind, x, z, item);
    this.gateOpen = !this.gate || !!s.gateOpen;
    this.passT = -1;
    this.lit = 0;
    this.stepT = 0;
    if (!this.gate) return;
    this.gateVfx.stop();
    this.game.map.setClosed(this.gate.tiles, !this.gateOpen);
  }

  // Mỗi lượt chơi bốc lại thuộc tính, các tinh anh không trùng nhau
  rollAffixes(count) {
    const pool = affixData.data.slice();
    const out = [];
    for (let i = 0; i < count; i++) {
      if (!pool.length) pool.push(...affixData.data);
      out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return out;
  }

  onEliteDown(group, pos, def) {
    this.downed.add(group.index);
    const d = def.drops || {};
    for (let i = 0; i < (d.seal || 0); i++) this.addDrop('seal', pos.x, pos.z);
    this.dropLoot('elite', pos);
    this.game.save();
  }

  // Rơi trang bị và tiền đồng. source: 'normal' | 'leader' | 'elite' | 'boss' | 'treasure' (drops.json)
  dropLoot(source, pos) {
    const g = this.game;
    g.gainExp(source);
    g.dropMaterials(source);
    const coins = rollCoins(source, g.mapDef.index);
    if (coins) this.addDrop('coin', pos.x + (Math.random() - 0.5), pos.z + (Math.random() - 0.5), coins);
    rollDrops(source, g.mapDef.index, g.mapElement, g.player.job?.id).forEach((it, i) => {
      const a = Math.random() * Math.PI + i * Math.PI;
      const d = source === 'normal' || source === 'leader' ? 0.3 : 2;
      this.addDrop('item', pos.x + Math.cos(a) * d, pos.z + Math.sin(a) * d, it);
    });
  }

  // Thưởng hậu hĩnh cho Cự Yêu (Quái Khổng Lồ), Yêu Tướng Hộ Đàn (Thủ Lĩnh Nhóm) và Đại Yêu Duy Nhất Toàn Vùng
  dropSpecialLoot(rank, pos, monsterName = '') {
    const g = this.game;
    const inv = g.player.inventory;
    const isUnique = rank === 'unique_boss';
    const isGiant = rank === 'giant';

    // 1. Thưởng lớn EXP Tu Vi & Nguyên liệu vùng
    const expRepeats = isUnique ? 3 : isGiant ? 2 : 2;
    const expSource = isUnique ? 'boss' : 'elite';
    for (let i = 0; i < expRepeats; i++) g.gainExp(expSource);
    g.dropMaterials(isUnique ? 'boss' : 'elite');

    // 2. Mưa Tiền Đồng văng quanh bãi săn (Cự Yêu 5 cọc, Yêu Tướng 4 cọc, Đại Yêu Duy Nhất 8 cọc lớn!)
    const pileCount = isUnique ? 8 : isGiant ? 5 : 4;
    const baseCoinSrc = isUnique ? 'boss' : 'elite';
    for (let i = 0; i < pileCount; i++) {
      const c = Math.max(8, Math.round((rollCoins(baseCoinSrc, g.mapDef.index) || 18) * (isUnique ? 0.72 : 0.62)));
      const ang = (i / pileCount) * Math.PI * 2 + Math.random() * 0.45;
      const dist = 0.75 + Math.random() * (isUnique ? 2.1 : 1.45);
      this.addDrop('coin', pos.x + Math.cos(ang) * dist, pos.z + Math.sin(ang) * dist, c);
    }

    // 3. Rơi Trang Bị (Đại Yêu Duy Nhất chắc chắn rơi đồ phẩm chất Thượng + cột sáng!)
    const dropSrc = isUnique ? 'boss' : 'elite';
    const items = rollDrops(dropSrc, g.mapDef.index, g.mapElement, g.player.job?.id);
    if (isUnique && items.length > 0) {
      items[0].quality = 'thuong';
    }
    items.forEach((it, i) => {
      const a = (i / Math.max(1, items.length)) * Math.PI * 2 + 0.4;
      const d = 1.2 + (i % 2) * 0.75;
      this.addDrop('item', pos.x + Math.cos(a) * d, pos.z + Math.sin(a) * d, it);
    });

    // 4. Rơi Linh Vật Luyện Khí Thuật (Chân Hỏa Tinh Hoa & Linh Phù Hộ Khí)
    if (isUnique) {
      inv.addPill('linh_phu_ho_khi', 1);
      inv.addPill('chan_hoa_tinh_hoa', 2);
      g.ui.announceWorldEvent?.(
        '🏆 ĐẠI YÊU ĐÃ BỊ TRỪ DIỆT!',
        `Hạ gục ${monsterName} — Thu được Linh Phù Hộ Khí, 2 Chân Hỏa Tinh Hoa & Thần Binh!`,
        'gold',
      );
      g.vfx.emitSound('len_tang', 'burst', pos);
    } else if (isGiant) {
      if (Math.random() < 0.5) {
        inv.addPill('chan_hoa_tinh_hoa', 1);
        g.ui.toast('🔥 Hạ Cự Yêu — Nhận được 1 Chân Hỏa Tinh Hoa (Luyện Khí Thuật)!');
      }
      if (Math.random() < 0.22) {
        inv.addPill('linh_phu_ho_khi', 1);
        g.ui.toast('🛡️ Kỳ duyên — Nhặt được 1 Linh Phù Hộ Khí!');
      }
    } else {
      if (Math.random() < 0.42) {
        inv.addPill('chan_hoa_tinh_hoa', 1);
        g.ui.toast('🔥 Hạ Yêu Tướng Hộ Đàn — Nhận được 1 Chân Hỏa Tinh Hoa!');
      }
    }
    g.save();
  }

  // item: món đồ, hoặc số tiền nếu kind = 'coin'
  addDrop(kind, x, z, item = null) {
    const g = this.game;
    const pos = new THREE.Vector3(x, 0, z);
    g.map.resolveCircle(pos, 0.5);
    if (g.map.heightAt) pos.y = g.map.heightAt(pos.x, pos.z);
    const drop = { kind, pos, t: 0, item };
    if (kind === 'seal') {
      drop.vfx = new NearVfx(g, 'an_trien_roi', {
        element: 'kim',
        origin: pos,
        targetPoint: g.player.pos,
        radius: 1,
        live: true,
      });
    } else if (kind === 'coin') {
      drop.obj = makeCoins(item >= eco.coins.elite.range[0]);
      drop.obj.position.copy(pos);
      g.scene.add(drop.obj);
    } else {
      const r = RARITY[item.rarity] || RARITY.tan_thu;
      drop.color = r.color;
      const isRare = r.rank >= RARITY.huyen.rank || item.quality === 'thuong';
      drop.obj = makeLoot(r.color, isRare);
      drop.obj.position.copy(pos);
      g.scene.add(drop.obj);
      if (isRare) {
        drop.beamVfx = new NearVfx(g, 'cot_sang_do_quy', {
          element: item.element || g.mapElement,
          origin: pos,
          kind: r.color,
          giaiRank: r.rank,
          prismatic: !!r.prismatic,
          loop: true,
        });
      }
    }
      this.drops.push(drop);
      this._pruneOverflowDrops();
    }

  // Tự gom đống tiền cũ & tự phân giải đồ rơi phẩm thấp vượt ngưỡng để mặt đất không tồn đọng hàng trăm object qua nhiều lượt
  _pruneOverflowDrops() {
    const g = this.game;
    const p = g.player;
    let coinPiles = 0;
    let lowItems = 0;
    let oldestCoinIdx = -1;
    let oldestLowIdx = -1;
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.kind === 'coin') {
        coinPiles++;
        if (oldestCoinIdx < 0) oldestCoinIdx = i;
      } else if (d.kind === 'item' && !precious(d.item)) {
        lowItems++;
        if (oldestLowIdx < 0) oldestLowIdx = i;
      }
    }
    if (coinPiles > DROP_CFG.maxFloorCoinPiles && oldestCoinIdx >= 0) {
      const cd = this.drops[oldestCoinIdx];
      p.inventory.addCoins(cd.item);
      cd.obj?.removeFromParent();
      this.drops.splice(oldestCoinIdx, 1);
    }
    if (lowItems > DROP_CFG.maxFloorLowItems && oldestLowIdx >= 0) {
      // Tìm lại chỉ số sau khi có thể đã splice coin
      const idx = this.drops.findIndex((d) => d.kind === 'item' && !precious(d.item));
      if (idx >= 0) {
        const ld = this.drops[idx];
        const got = salvageValue(ld.item);
        p.inventory.scrap += got;
        if (ld.beamVfx) ld.beamVfx.release();
        ld.obj?.removeFromParent();
        this.drops.splice(idx, 1);
        g.ui.toast(`⚙️ Tự thu gom đồ rơi cũ dưới đất (+${got} đồng vụn)`);
      }
    }
  }

  update(dt) {
    this.updateDrops(dt);
    if (!this.gateOpen) this.updateGate(dt);
  }

  updateDrops(dt) {
    const g = this.game;
    const p = g.player;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt;
      if (d.obj) {
        d.obj.position.y = d.pos.y + 0.15 + Math.sin(d.t * 3) * 0.08;
        d.obj.rotation.y += dt * 1.5;
        if (d.beamVfx) d.beamVfx.update(true);
      } else d.vfx.update(true);
      if (p.dead || d.t < DROP_CFG.pickupMinAgeSec) continue;
      // Tự hút tiền đồng rơi quá lâu trên sàn để không mất tiền & sạch bộ nhớ
      if (d.kind === 'coin' && d.t >= DROP_CFG.coinAutoCollectSec) {
        p.inventory.addCoins(d.item);
        d.obj?.removeFromParent();
        this.drops.splice(i, 1);
        continue;
      }
      // Đồ phẩm thấp nằm quá lâu trên sàn mà chưa nhặt thì tự phân giải thành đồng vụn (Ấn Triện & Đồ Quý giữ vĩnh viễn)
      if (d.kind === 'item' && !precious(d.item) && d.t >= DROP_CFG.lowItemAutoSalvageSec) {
        const got = salvageValue(d.item);
        p.inventory.scrap += got;
        if (d.beamVfx) d.beamVfx.release();
        d.obj?.removeFromParent();
        this.drops.splice(i, 1);
        g.ui.toast(`⚙️ Tự phân giải đồ phẩm thấp bỏ lại (+${got} đồng vụn)`);
        continue;
      }
      if (Math.hypot(d.pos.x - p.pos.x, d.pos.z - p.pos.z) > (d.kind === 'coin' ? eco.coinRadius : playerCfg.pickupRadius)) continue;
      if (d.kind === 'seal') {
        this.seals++;
        d.vfx.release();
        const full = this.seals >= this.need;
        g.ui.toast(full ? `Đủ ${this.need} ấn triện! Tới phòng boss để phá kết giới` : `Nhặt được ấn triện (${this.seals}/${this.need})`);
      } else if (d.kind === 'coin') {
        p.inventory.addCoins(d.item);
        g.ui.damageNumber(p.pos, d.item, 'coin');
        d.obj.removeFromParent();
        g.vfx.play('nhat_tien', { origin: d.pos, element: 'kim' });
      } else {
        if (!p.inventory.add(d.item)) {
          if (!d.told) g.ui.toast('Túi đầy, mở túi bỏ bớt đồ');
          d.told = true;
          continue; // đầy túi thì để lại trên đất
        }
        const rInfo = RARITY[d.item.rarity] || RARITY.tan_thu;
        g.ui.toast(`Nhặt được ${itemName(d.item)} (${rInfo.shortName || rInfo.name} · ${itemQualityLabel(d.item)})`);
        if (d.beamVfx) d.beamVfx.release();
        d.obj.removeFromParent();
        g.vfx.play('nhat_tien', { origin: d.pos, element: d.item.element || 'kim' });
      }
      this.drops.splice(i, 1);
      g.vfx.emitSound(d.kind === 'coin' ? 'nhat_tien' : 'nhat_do', 'burst', d.pos);
      g.save();
    }
  }

  updateGate(dt) {
    const g = this.game;
    const p = g.player;
    const [gx, gz] = this.gate.center;
    if (this.passT >= 0) {
      this.passT += dt;
      if (this.passT >= PASS_DELAY) {
        this.gateOpen = true;
        g.map.setClosed(this.gate.tiles, false);
        g.save();
      }
      return;
    }
    this.gateVfx.update(true);
    // Hiệu ứng vừa tạo lại thì các ô ấn trống, phải sáng lại từ đầu
    if (this.gateVfx.starts !== this.gateStarts) {
      this.gateStarts = this.gateVfx.starts;
      this.lit = 0;
      this.stepT = 0;
    }
    const near = !p.dead && Math.hypot(gx - p.pos.x, gz - p.pos.z) <= this.openRange && g.map.hasLineOfSight(p.pos.x, p.pos.z, gx + this.gate.dir[0] * (g.map.ts * 0.6), gz + this.gate.dir[1] * (g.map.ts * 0.6));
    if (!near) {
      this.hinted = false;
      return;
    }
    if (!this.hinted && this.seals < this.need) {
      this.hinted = true;
      g.ui.toast(`Kết giới cần ${this.need} ấn triện (đang có ${this.seals})`);
    }
    this.stepT += dt;
    const have = Math.min(this.seals, this.need);
    if (this.lit < have) {
      if (this.stepT < SLOT_STEP) return;
      this.stepT = 0;
      this.lit++;
      this.gateVfx.retrigger();
    } else if (have >= this.need && this.stepT >= OPEN_DELAY) {
      this.gateVfx.release();
      this.passT = 0;
      g.vfx.shake(g.feel.hurtShake);
      g.ui.toast('Kết giới đã vỡ, phòng boss mở ra!');
    }
  }
}

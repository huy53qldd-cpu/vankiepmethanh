import * as THREE from 'three';
import rules from '../data/rules.json';
import { makeDrum, makeJar } from '../render/models.js';

// Câu đố trống đồng (GDD 2.7) và kho báu ẩn (GDD 2.1).
// - Giải câu đố: lộ vị trí kho báu trên minimap. Chưa giải vẫn tìm được kho báu nếu tình cờ đi ngang.
// - Kho báu: chắc chắn có 1 món từ phẩm Huyền trở lên (GDD 7.3, drops.json).
// Đã giải / đã mở thì GIỮ khi chết (GDD 2.3).

const STEPS = rules.secrets.drumSteps;
const USE_RANGE = rules.secrets.drumUseRange;
const JAR_SEE = rules.secrets.jarSeeRange;
const JAR_OPEN = rules.secrets.jarOpenRange;

export class Secrets {
  constructor(game, drumSpot, jarSpot) {
    this.game = game;
    this.solved = false;
    this.opened = false;
    this.openT = -1;
    const drumY = game.map?.heightAt ? game.map.heightAt(drumSpot.x, drumSpot.z) : 0;
    const jarY = game.map?.heightAt ? game.map.heightAt(jarSpot.x, jarSpot.z) : 0;
    this.drumPos = new THREE.Vector3(drumSpot.x, drumY, drumSpot.z);
    this.jarPos = new THREE.Vector3(jarSpot.x, jarY, jarSpot.z);
    this.drum = makeDrum();
    this.drum.position.copy(this.drumPos);
    this.jar = makeJar();
    this.jar.root.position.copy(this.jarPos);
    this.jar.root.visible = false;
    game.scene.add(this.drum, this.jar.root);
    this.shuffle();
  }

  shuffle() {
    this.rings = Array.from({ length: 3 }, () => 1 + Math.floor(Math.random() * (STEPS - 1)));
  }

  get jarKnown() {
    return this.solved || this.jar.root.visible;
  }

  get canUse() {
    const g = this.game;
    const p = g.player.pos;
    return !this.solved && !g.player.dead && Math.hypot(p.x - this.drumPos.x, p.z - this.drumPos.z) < USE_RANGE;
  }

  // Xoay vòng i một nấc (45°). Trả về true khi cả 3 vòng đã khớp.
  turn(i) {
    if (this.solved) return true;
    this.rings[i] = (this.rings[i] + 1) % STEPS;
    if (this.rings.some((r) => r !== 0)) return false;
    this.solved = true;
    this.game.save();
    return true;
  }

  apply({ solved, opened }) {
    this.solved = !!solved;
    this.opened = !!opened;
    this.openT = -1;
    this.jar.lid.visible = !this.opened;
    this.jar.root.visible = this.opened;
    if (!this.solved) this.shuffle();
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    // Trống đồng chắn đường như vật cứng
    const dx = p.pos.x - this.drumPos.x;
    const dz = p.pos.z - this.drumPos.z;
    const d = Math.hypot(dx, dz);
    const min = 0.8 + p.radius;
    if (d < min && d > 1e-4) {
      p.pos.x += (dx / d) * (min - d);
      p.pos.z += (dz / d) * (min - d);
    }
    if (this.opened) return;
    const jd = Math.hypot(p.pos.x - this.jarPos.x, p.pos.z - this.jarPos.z);
    if (!this.jar.root.visible && jd < JAR_SEE && g.map.hasLineOfSight(p.pos.x, p.pos.z, this.jarPos.x, this.jarPos.z)) this.jar.root.visible = true;
    if (this.openT < 0) {
      if (p.dead || !this.jar.root.visible || jd > JAR_OPEN) return;
      this.openT = 0;
      g.vfx.play('kho_bao_mo', { element: g.mapElement, origin: this.jarPos, radius: 1 });
      return;
    }
    this.openT += dt;
    this.jar.root.rotation.z = Math.sin(this.openT * 60) * 0.06;
    if (this.openT < 0.3) return;
    this.jar.root.rotation.z = 0;
    this.opened = true;
    this.jar.lid.visible = false;
    g.quest.dropLoot('treasure', this.jarPos);
    if (g.onTreasureLore) g.onTreasureLore(g.mapDef);
    else g.ui.toast('Đã mở kho báu!');
    g.save();
  }
}

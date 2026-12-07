import * as THREE from 'three';
import elements from '../data/elements.json';

// Giao diện trong trận (GDD 9.1): thanh máu, đồng hồ tới lúc boss cuồng nộ, số sát thương bật lên,
// thanh máu quái, nút Đánh thường, màn "ngã xuống".

const ELEMENTS = elements.palettes;
const v = new THREE.Vector3();

export class Hud {
  constructor(feel) {
    this.feel = feel;
    this.hpFill = document.querySelector('#hp .fill');
    this.hpText = document.querySelector('#hp .text');
    this.clock = document.getElementById('enrage-clock');
    this.numLayer = document.getElementById('numbers');
    this.barLayer = document.getElementById('mob-bars');
    this.deathEl = document.getElementById('death');
    this.numbers = [];
    this.pool = [];
    this.bars = new Map();
    this.attackHeld = false;
    this.lastHp = -1;

    const btn = document.getElementById('btn-attack');
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.attackHeld = true;
      btn.classList.add('down');
      btn.setPointerCapture?.(e.pointerId);
    };
    const release = () => {
      this.attackHeld = false;
      btn.classList.remove('down');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);

    // Bình HP và ô ấn triện
    this.onPotion = null;
    this.potionBtn = document.getElementById('btn-potion');
    this.potionCount = this.potionBtn.querySelector('b');
    this.potionCd = this.potionBtn.querySelector('.cd');
    this.potionKey = '';
    const drink = () => {
      if (this.onPotion?.()) navigator.vibrate?.(15);
    };
    this.potionBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      drink();
    });
    this.sealsEl = document.getElementById('seals');
    this.sealsKey = '';
    this.toastEl = document.getElementById('toast');
    this.toastT = 0;

    // Nút ngữ cảnh (xoay trống đồng) và thanh máu boss
    this.onAct = null;
    this.actBtn = document.getElementById('btn-act');
    this.actBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onAct?.();
    });
    this.bossEl = document.getElementById('boss-bar');
    this.bossFill = this.bossEl.querySelector('.fill');
    this.bossName = this.bossEl.querySelector('.name');
    this.autoAttack = false; // bật khi đo FPS

    this.keyAttack = false;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyQ' && !e.repeat) drink();
      if (e.code === 'KeyE' && !e.repeat && !this.actBtn.hidden) this.onAct?.();
      if (e.code === 'Space' || e.code === 'KeyJ') this.keyAttack = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'KeyJ') this.keyAttack = false;
    });
  }

  get attacking() {
    return this.attackHeld || this.keyAttack || this.autoAttack;
  }

  setHp(hp, max) {
    if (hp === this.lastHp) return;
    this.lastHp = hp;
    const k = Math.max(0, hp / max);
    this.hpFill.style.transform = `scaleX(${k})`;
    this.hpText.textContent = `${Math.ceil(hp)} / ${max}`;
  }

  setAct(show) {
    if (this.actBtn.hidden === show) this.actBtn.hidden = !show;
  }

  // boss: đang thức thì hiện thanh máu lớn ở trên, null thì ẩn
  setBoss(boss) {
    const show = !!boss && boss.awake;
    if (this.bossEl.hidden === show) this.bossEl.hidden = !show;
    if (!show) return;
    this.bossFill.style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
    this.bossEl.classList.toggle('broken', boss.armorMul < 1);
    const key = `${boss.element}|${boss.enraged}`;
    if (key === this.bossKey) return;
    this.bossKey = key;
    this.bossEl.dataset.element = boss.element;
    this.bossName.textContent = `${boss.def.name} · hành ${ELEMENTS[boss.element].name}${boss.enraged ? ' · CUỒNG NỘ' : ''}`;
  }

  setSeals(have, need) {
    const key = `${have}/${need}`;
    if (key === this.sealsKey) return;
    this.sealsKey = key;
    this.sealsEl.innerHTML = 'Ấn triện ' + Array.from({ length: need }, (_, i) => `<i class="${i < have ? 'on' : ''}"></i>`).join('');
  }

  // count: số bình còn; cd: giây hồi chiêu còn lại; total: hồi chiêu đầy đủ
  setPotion(count, cd, total) {
    const left = Math.max(0, cd);
    const key = `${count}|${left.toFixed(1)}`;
    if (key === this.potionKey) return;
    this.potionKey = key;
    this.potionCount.textContent = count;
    this.potionBtn.classList.toggle('empty', count <= 0);
    const deg = (left / total) * 360;
    this.potionCd.style.background = left > 0 ? `conic-gradient(rgba(0,0,0,.7) ${deg}deg, transparent ${deg}deg)` : 'none';
  }

  toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastT = 2.6;
  }

  setClock(secondsLeft) {
    if (secondsLeft <= 0) {
      this.clock.textContent = 'Boss cuồng nộ!';
      this.clock.classList.add('rage');
      return;
    }
    const m = Math.floor(secondsLeft / 60);
    const s = Math.floor(secondsLeft % 60);
    this.clock.textContent = `Cuồng nộ ${m}:${String(s).padStart(2, '0')}`;
    this.clock.classList.remove('rage');
  }

  showDeath(show) {
    this.deathEl.hidden = !show;
  }

  // Số sát thương bật lên. kind: 'deal' | 'crit' | 'hurt' | 'heal'
  damageNumber(pos, amount, kind) {
    const el = this.pool.pop() || document.createElement('div');
    el.className = `dmg ${kind}`;
    el.textContent = (kind === 'heal' ? '+' : '') + Math.max(1, Math.round(amount));
    this.numLayer.appendChild(el);
    this.numbers.push({
      el,
      x: pos.x + (Math.random() - 0.5) * 0.6,
      y: 2.0,
      z: pos.z + (Math.random() - 0.5) * 0.6,
      t: 0,
    });
  }

  update(dt, camera, w, h, monsters, fog) {
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toastEl.classList.remove('show');
    const life = this.feel.damageNumberLife;
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i];
      n.t += dt;
      if (n.t >= life) {
        n.el.remove();
        this.pool.push(n.el);
        this.numbers.splice(i, 1);
        continue;
      }
      v.set(n.x, n.y + n.t * 1.6, n.z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const a = 1 - Math.max(0, (n.t - life * 0.6) / (life * 0.4));
      const pop = n.t < 0.08 ? 1.4 - n.t * 5 : 1;
      n.el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) scale(${pop})`;
      n.el.style.opacity = a;
    }

    // Thanh máu quái: chỉ hiện khi đã bị đánh và đang nhìn thấy. Tinh anh: hiện ngay khi nó phát hiện người chơi, kèm tên
    const seen = new Set();
    for (const m of monsters) {
      if (m.boss) continue;
      const hidden = m.elite ? !m.aggro && m.hp >= m.maxHp : m.hp >= m.maxHp;
      if (m.dead || hidden || !fog.isExploredAt(m.pos.x, m.pos.z)) continue;
      seen.add(m);
      let bar = this.bars.get(m);
      if (!bar) {
        bar = document.createElement('div');
        bar.className = m.elite ? 'mob-bar elite' : 'mob-bar';
        bar.innerHTML = '<div class="fill"></div>';
        if (m.elite) {
          bar.innerHTML += '<div class="shield"></div><div class="name"></div>';
          // bản tách đôi không ghi tên để 2 tên không đè lên nhau
          if (m.affix) bar.lastChild.textContent = `${m.def.name} · ${m.affix.name}`;
        }
        this.barLayer.appendChild(bar);
        this.bars.set(m, bar);
      }
      v.set(m.pos.x, 2.3 * m.def.scale, m.pos.z).project(camera);
      bar.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
      bar.firstChild.style.transform = `scaleX(${Math.max(0, m.hp / m.maxHp)})`;
      if (m.elite) bar.children[1].style.transform = `scaleX(${m.maxShield ? m.shield / m.maxShield : 0})`;
      bar.classList.toggle('broken', m.armorMul < 1);
    }
    for (const [m, bar] of this.bars) {
      if (!seen.has(m)) {
        bar.remove();
        this.bars.delete(m);
      }
    }
  }

  clearBars() {
    for (const bar of this.bars.values()) bar.remove();
    this.bars.clear();
  }
}

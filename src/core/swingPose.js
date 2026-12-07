// Động tác vung kiếm 3 nhịp, dựng bằng code cho model tạm (chưa có animation thật).
// yaw: + là bên trái nhân vật; pitch: + là chúc xuống. body*: xoay / nghiêng cả thân; z, y: dồn người tới, hạ người.
const POSES = {
  // Trái trên → phải dưới
  cheo_trai: {
    from: { yaw: 0.95, pitch: -0.95, bodyYaw: 0.3, lean: -0.06, z: 0, y: 0 },
    to: { yaw: -0.95, pitch: 0.5, bodyYaw: -0.35, lean: 0.14, z: 0.06, y: 0 },
  },
  // Phải trên → trái dưới
  cheo_phai: {
    from: { yaw: -0.95, pitch: -0.95, bodyYaw: -0.3, lean: -0.06, z: 0, y: 0 },
    to: { yaw: 0.95, pitch: 0.5, bodyYaw: 0.35, lean: 0.14, z: 0.06, y: 0 },
  },
  // Dồn toàn thân, chém ngang trái → phải
  ngang: {
    from: { yaw: 0.8, pitch: 0.05, bodyYaw: 1.15, lean: 0.1, z: -0.18, y: -0.12 },
    to: { yaw: -0.8, pitch: 0.05, bodyYaw: -1.15, lean: 0.34, z: 0.32, y: -0.06 },
  },
};
const REST = { yaw: 0, pitch: 0, bodyYaw: 0, lean: 0, z: 0, y: 0 };
const KEYS = Object.keys(REST);
const STRIKE = 0.11; // giây lưỡi kiếm quét
const HOLD = 0.05;
const BACK = 0.16;
const ARM_REACH = 0.85; // lưỡi kiếm cách trục vai lúc vung

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);

export class SwingPose {
  constructor(parts) {
    this.rig = parts.rig;
    this.arm = parts.arm;
    this.blade = parts.blade;
    this.restPos = this.blade.position.clone();
    this.cur = { ...REST };
    this.start = { ...REST };
    this.w = 0; // 0: cầm kiếm nghỉ, 1: đang vung
    this.startW = 0;
    this.pose = null;
    this.t = 0;
  }

  // windup: giây vận sức; until: giây hết nhịp; next: động tác nhịp sau (chỉ thủ thế trước nếu là đòn dồn thân)
  play(name, windup, until, next) {
    this.pose = POSES[name] || null;
    this.windup = windup;
    this.until = until;
    this.next = next ? POSES[next] : null;
    this.t = 0;
    Object.assign(this.start, this.cur);
    this.startW = this.w;
  }

  stop() {
    this.pose = null;
    Object.assign(this.cur, REST);
    this.w = 0;
    this.apply(0);
  }

  mix(a, b, k) {
    for (const key of KEYS) this.cur[key] = a[key] + (b[key] - a[key]) * k;
  }

  update(dt, bob) {
    if (this.pose) {
      this.t += dt;
      const { from, to } = this.pose;
      // Đòn không vận sức thì vào thế rất nhanh, trùng lúc khựng hình
      const ready = Math.max(0.03, this.windup);
      const t = this.t;
      const back = ready + STRIKE + HOLD;
      if (t < ready) {
        const k = smooth(t / ready);
        this.mix(this.start, from, k);
        this.w = this.startW + (1 - this.startW) * k;
      } else if (t < back) {
        this.mix(from, to, 1 - Math.pow(1 - clamp01((t - ready) / STRIKE), 3));
        this.w = 1;
      } else if (this.next && t < this.until) {
        this.mix(to, this.next.from, smooth(clamp01((t - back) / Math.max(0.05, this.until - back))));
      } else {
        // Thu kiếm về thế nghỉ
        const base = this.next ? this.next.from : to;
        const k = smooth(clamp01((t - (this.next ? this.until : back)) / BACK));
        this.mix(base, REST, k);
        this.w = 1 - k;
        if (k >= 1) this.pose = null;
      }
    }
    this.apply(bob);
  }

  apply(bob) {
    const c = this.cur;
    this.rig.rotation.set(c.lean, c.bodyYaw, 0);
    this.rig.position.set(0, bob + c.y, c.z);
    this.arm.rotation.set(c.pitch, c.yaw, 0);
    this.blade.position.set(this.restPos.x * (1 - this.w), this.restPos.y * (1 - this.w), this.restPos.z + (ARM_REACH - this.restPos.z) * this.w);
  }
}

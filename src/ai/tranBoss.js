// Chiêu riêng của từng boss (bosses.json, shape.type "tran"): một loạt vòng nổ xếp theo hình, vòng nào cũng báo trước.
// Trả về [{ x, z, delay }], delay là giây chờ trước khi vòng đó hiện cảnh báo.

const RAD = Math.PI / 180;

export function xepTran(s, boss, p, rng = Math.random) {
  const ds = [];
  const o = boss.pos;
  const huong = Math.atan2(p.x - o.x, p.z - o.z);
  const dat = (goc, r, delay, tam = o) => ds.push({ x: tam.x + Math.sin(goc) * r, z: tam.z + Math.cos(goc) * r, delay });
  switch (s.pattern) {
    // Vòng lan ra ngoài: đứng sát boss hoặc giữa hai vòng thì thoát
    case 'vong':
      s.rings.forEach(([r, n], i) => {
        for (let k = 0; k < n; k++) dat(huong + ((k + (i % 2) / 2) * Math.PI * 2) / n, r, i * s.ringGap);
      });
      break;
    // Bốn nhánh, lượt sau xoay lệch vào chỗ trống của lượt trước
    case 'chu_thap':
      for (let t = 0; t < s.turns; t++)
        for (let a = 0; a < s.arms; a++)
          for (let k = 0; k < s.steps; k++) dat(huong + ((a + t / 2) * Math.PI * 2) / s.arms, 2 + k * s.spacing, t * s.turnGap + k * s.stepGap);
      break;
    // Quạt tên bay về phía người chơi
    case 'quat':
      for (let a = 0; a < s.rays; a++)
        for (let k = 0; k < s.steps; k++) dat(huong + (a - (s.rays - 1) / 2) * s.spread * RAD, 2.4 + k * s.spacing, k * s.stepGap);
      break;
    // Hàng sóng dồn tới, mỗi hàng hở một chỗ, chỗ hở hàng sau lệch tối đa một ô
    case 'song': {
      let ho = Math.floor(rng() * s.width);
      for (let k = 0; k < s.steps; k++) {
        const xa = 2.8 + k * s.spacing;
        for (let c = 0; c < s.width; c++) {
          if (c === ho) continue;
          const ngang = (c - (s.width - 1) / 2) * s.radius * 1.75;
          ds.push({ x: o.x + Math.sin(huong) * xa + Math.cos(huong) * ngang, z: o.z + Math.cos(huong) * xa - Math.sin(huong) * ngang, delay: k * s.stepGap });
        }
        ho = Math.max(0, Math.min(s.width - 1, ho + Math.floor(rng() * 3) - 1));
      }
      break;
    }
    // Xoắn ốc từ trong ra; mirror: hai nhánh xoắn ngược chiều nhau
    case 'xoan_oc':
      for (let a = 0; a < s.arms; a++)
        for (let k = 0; k < s.steps; k++) {
          const u = k / (s.steps - 1);
          const chieu = s.mirror && a % 2 ? -1 : 1;
          dat(huong + (a * Math.PI * 2) / s.arms + chieu * s.sweep * RAD * u, s.from + (s.to - s.from) * u, k * s.stepGap);
        }
      break;
    // Vây quanh người chơi, chừa một lối ra, sau đó đánh vào giữa
    case 'vay': {
      const ho = Math.floor(rng() * s.count);
      for (let k = 0; k < s.count; k++) {
        if ((k - ho + s.count) % s.count < s.open) continue;
        dat((k * Math.PI * 2) / s.count, s.ringRadius, k * s.stepGap, p);
      }
      ds.push({ x: p.x, z: p.z, delay: s.centerDelay });
      break;
    }
    // Tia quét như đèn biển
    case 'quet': {
      const chieu = rng() < 0.5 ? -1 : 1;
      for (let k = 0; k < s.steps; k++)
        for (let j = 0; j < s.reach; j++) dat(huong + chieu * s.sweep * RAD * (k / (s.steps - 1) - 0.5), 2.4 + j * s.spacing, k * s.stepGap);
      break;
    }
  }
  return ds;
}

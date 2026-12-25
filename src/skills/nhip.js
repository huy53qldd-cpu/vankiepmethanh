// Giờ của một nhịp đánh thường, dùng chung cho trận đấu và các trang thử.
// base: giây của một nhịp thường (1 / tốc đánh); heSo: nhịp này dài gấp mấy; choPhep: giây chờ niệm tối thiểu.
// step.trung, step.quet: lúc trúng và lúc lưỡi quét, tính theo phần của nhịp. Dùng cho nhịp chép từ người thật (rìu), đánh nhanh hay chậm đều khớp động tác.
export function gioNhip(step, base, heSo = 1, choPhep = 0) {
  const dai = base * heSo;
  if (step.trung) return { dai, windup: 0, release: dai * step.trung, sweep: dai * (step.quet || 0) };
  const windup = dai - base;
  const contact = Math.max(choPhep, Math.min(step.contact || 0, base * 0.48)); // tốc đánh cao thì ra đòn sớm theo
  return { dai, windup, release: windup + contact, sweep: Math.min(step.sweep || 0, dai * 0.45) };
}

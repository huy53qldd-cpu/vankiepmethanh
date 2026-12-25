// Đưa nhân vật đi tới một đoạn theo hướng dir (chiêu lao, song đao nhịp 3): chạm tường thì dừng trước tường,
// đi qua cột bẫy đang trồi vẫn dính bẫy (GDD 5.2, 7.1, 9.2). Trả về false nếu bị chặn.
const BUOC = 0.2;

export function buocToi(g, dir, dist) {
  const p = g.player.pos;
  const pr = g.player.radius;
  for (let d = 0; d < dist; d += BUOC) {
    const s = Math.min(BUOC, dist - d);
    const x = p.x + dir.x * s;
    const z = p.z + dir.z * s;
    if (g.map.isWallAt(x, z) || g.map.isWallAt(x + dir.x * pr, z + dir.z * pr)) return false;
    p.x = x;
    p.z = z;
    g.map.resolveCircle(p, pr);
    if (g.map.heightAt) p.y = g.map.heightAt(p.x, p.z);
    g.traps?.checkPoint(p.x, p.z);
    if (g.player.dead) return false;
  }
  return true;
}

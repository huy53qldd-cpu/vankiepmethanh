// Dựng khung hình cho ảnh động xem động tác rìu (mở xem-nhan-vat.html), gửi về cổng nhận ảnh trên máy (mặc định 5199).
//   const A = await import('/tools/anh_dong.js'); await A.quay(__nv, T)
export async function quay(nv, T, { port = 5199, yaw = 0.75, pitch = 0.72, dist = 9.4, size = 480 } = {}) {
  const { hero, W, H, renderer } = nv;
  nv.stop();
  hero.setWeapon('tt_dk', 'ds_rx');
  hero.stop();
  const s = Math.min(W, H);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  const D = renderer.domElement;
  const R = D.width / W;
  for (let f = 0; f < 20; f++) hero.update(1 / 60, {});
  let [t, next, i, n] = [0, 0, 0, 0];
  for (let f = 0; f < 227; f++) {
    if (t >= next - 1e-6) {
      const [a, w, u, r] = T.RIU[i % 3];
      hero.play(a, w, u, T.RIU[(i + 1) % 3][0], r);
      next = t + u;
      i++;
    }
    hero.update(1 / 60, {});
    t += 1 / 60;
    if (f < 113 || !(f % 2)) continue;
    nv.view({ yaw, pitch, dist, at: 1.15 }, 0, 0, s, s);
    c.drawImage(D, 0, D.height - s * R, s * R, s * R, 0, 0, size, size);
    const b = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    await fetch(`http://127.0.0.1:${port}/g${String(n++).padStart(3, '0')}.png`, { method: 'POST', body: b });
  }
  return n;
}

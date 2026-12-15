// Khung hình ảnh động 3 cú chọc của Giáo, nhìn ngang (như tranh duyệt). Mở xem-nhan-vat.html:
//   const A = await import('/tools/anh_dong_giao.js'); await A.quay(__nv, T)
export async function quay(nv, T, { port = 5199, yaw = -0.85, pitch = 0.45, dist = 9.6, size = 480 } = {}) {
  const { hero, W, H, renderer } = nv;
  nv.stop();
  hero.setWeapon('tt_dk', 'ds_gi');
  hero.stop();
  const s = Math.min(W, H);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  const D = renderer.domElement;
  const R = D.width / W;
  for (let f = 0; f < 20; f++) hero.update(1 / 60, {});
  let [t, next, i, n] = [0, 0, 0, 0];
  const cyc = Math.round(T.GIAO.reduce((a, b) => a + b[2], 0) * 60);
  for (let f = 0; f < cyc * 2; f++) {
    if (t >= next - 1e-6) {
      const [a, w, u, r] = T.GIAO[i % 3];
      hero.play(a, w, u, T.GIAO[(i + 1) % 3][0], r);
      next = t + u;
      i++;
    }
    hero.update(1 / 60, {});
    t += 1 / 60;
    if (f < cyc) continue;
    hero.root.position.z = -1.1; // lùi người để thấy hết mũi giáo
    nv.view({ yaw, pitch, dist, at: 0.95 }, 0, 0, s, s);
    c.drawImage(D, 0, D.height - s * R, s * R, s * R, 0, 0, size, size);
    const b = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    await fetch(`http://127.0.0.1:${port}/g${String(n++).padStart(3, '0')}.png`, { method: 'POST', body: b });
  }
  hero.root.position.z = 0;
  return n;
}

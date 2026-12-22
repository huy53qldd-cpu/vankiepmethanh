// Máy thiếu bộ nhớ thì trình duyệt thu lại quyền vẽ 3D, màn hình đen mà tiếng vẫn chạy. Báo cho người chơi và cho nút tải lại.
export function canhMatHinh(canvas, luu) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    try {
      luu();
    } catch {
      // không lưu được thì thôi, bản lưu gần nhất vẫn còn
    }
    if (document.getElementById('mat-hinh')) return;
    const el = document.createElement('div');
    el.id = 'mat-hinh';
    el.innerHTML = '<b>Máy vừa ngắt phần vẽ hình</b><p>Thường do máy hết bộ nhớ. Tiến trình đã được lưu. Đóng bớt ứng dụng khác rồi bấm tải lại.</p><button type="button">Tải lại game</button>';
    el.querySelector('button').addEventListener('click', () => location.reload());
    document.body.append(el);
  });
}

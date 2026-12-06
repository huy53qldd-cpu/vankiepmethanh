// Giữ game ở màn hình ngang (GDD 12.3).
// - Android Chrome: khi người chơi chạm lần đầu, xin toàn màn hình rồi khóa ngang.
// - iPhone Safari: không khóa được, nên hiện màn nhắc "Xoay ngang điện thoại" khi cầm dọc.
// Trả về hàm isPortrait() để vòng lặp game tạm dừng khi đang cầm dọc.

export function setupOrientationGuard(overlay, { onChange } = {}) {
  const mq = window.matchMedia('(orientation: portrait)');
  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  let portrait = false;
  function check() {
    // Chỉ nhắc trên thiết bị cảm ứng; máy tính để bàn cửa sổ hẹp vẫn cho xem.
    const now = isTouch && mq.matches;
    if (now !== portrait) {
      portrait = now;
      overlay.hidden = !portrait;
      if (onChange) onChange(portrait);
    }
  }

  mq.addEventListener ? mq.addEventListener('change', check) : mq.addListener(check);
  window.addEventListener('resize', check);
  check();

  async function tryLock() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' });
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch {
      // iPhone hoặc trình duyệt không hỗ trợ: dựa vào màn nhắc xoay.
    }
  }
  if (isTouch) {
    window.addEventListener('pointerdown', tryLock, { once: true });
  }

  return { isPortrait: () => portrait };
}

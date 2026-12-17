// Chặn tuyệt đối mọi thao tác thu phóng bằng 2 ngón tay (pinch-to-zoom), chạm đúp, hoặc Ctrl+lăn chuột ngoài màn hình chơi.
// Cự ly camera chỉ được điều chỉnh duy nhất trong phần Cài đặt (Menu tạm dừng).
// Phần tử giao diện cần cuộn/kéo thanh trượt (menu cuộn, slider cài đặt) gắn thuộc tính data-native-touch.

export function blockBrowserZoom(doc = document) {
  const blockTouch = (e) => {
    if (!e.cancelable) return;
    // Luôn chặn chụm/tách 2 ngón tay ở mọi nơi (kể cả trên bảng UI)
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
      return;
    }
    const el = e.target instanceof Element ? e.target : e.target?.parentElement;
    if (el && el.closest('[data-native-touch]')) return;
    e.preventDefault();
  };
  const opts = { passive: false };
  doc.addEventListener('touchstart', blockTouch, opts);
  doc.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
  }, opts);
  doc.addEventListener('touchend', blockTouch, opts);
  doc.addEventListener('dblclick', (e) => e.preventDefault(), opts);
  // Chặn cử chỉ pinch của Safari / WebKit
  doc.addEventListener('gesturestart', (e) => e.preventDefault(), opts);
  doc.addEventListener('gesturechange', (e) => e.preventDefault(), opts);
  doc.addEventListener('gestureend', (e) => e.preventDefault(), opts);
  // Chặn thu phóng bằng bàn di chuột 2 ngón (trackpad pinch phát sự kiện wheel kèm ctrlKey)
  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey && e.cancelable) e.preventDefault();
  }, opts);
  // Chặn phím tắt Ctrl + (+/-/0) phóng to thu nhỏ trang
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')) {
      e.preventDefault();
    }
  }, opts);
}

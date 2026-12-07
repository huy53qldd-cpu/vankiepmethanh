// Chặn trình duyệt tự phóng to trang khi đang chơi.
// Safari trên iPhone bỏ qua "user-scalable=no" và vẫn phóng to khi chạm nhanh 2 lần (ví dụ bấm Đánh liên tục).
// Game chỉ dùng pointer event nên chặn touch event không ảnh hưởng nút bấm và joystick.
// Phần tử cần chạm / cuộn kiểu trình duyệt (menu cuộn, ô nhập, link) thì gắn thuộc tính data-native-touch.

export function blockBrowserZoom(doc = document) {
  const block = (e) => {
    if (!e.cancelable) return;
    if (e.target instanceof Element && e.target.closest('[data-native-touch]')) return;
    e.preventDefault();
  };
  const opts = { passive: false };
  doc.addEventListener('touchstart', block, opts);
  doc.addEventListener('touchend', block, opts);
  doc.addEventListener('dblclick', block, opts);
  // Chụm 2 ngón (sự kiện riêng của Safari)
  doc.addEventListener('gesturestart', (e) => e.preventDefault(), opts);
  doc.addEventListener('gesturechange', (e) => e.preventDefault(), opts);
}

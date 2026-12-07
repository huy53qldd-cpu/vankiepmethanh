# Phiên 5 – Gemini trả lời (tinh anh: cuồng bạo, phản đòn, hút máu, tách đôi)

Cuộc trò chuyện: https://gemini.google.com/app/76ae8e3fd7b54483

**Mô hình: Gemini 4 Neon.** 4 lượt góp ý (lượt 4 do HUY cho thêm). Mọi file ghi nguyên văn, khớp checksum.

## Kết quả
- `tinh_anh_cuong_bao`, `tinh_anh_phan_don`, `tinh_anh_hut_mau`: ổn từ lượt góp ý 1. Bám đúng khi quái quay mặt về camera và khi di chuyển.
- `tinh_anh_tach_doi`: sau 3 lượt còn vệt sọc; HUY cho thêm lượt 4, đã hết sọc ở 3 hướng nhìn (lưng, mặt, hông).
  - Nguyên nhân: lượt vẽ depth và lượt vẽ màu khác shader nên lệch độ sâu; mặt trên của bóng trùng mặt trên thân hổ. Sửa: dùng chung vertex shader, thêm `polygonOffset`, hạ bóng xuống một chút.

## Khối và số hạt
- Khối mới `_khoi/khi_than.js`: `createKhiThan(scene, { origin, direction, radius, height, lengthBack, lengthFront, halfWidth, yStartMin, yStartMax, color, coreColor, maxParticles, mode: 'smoke' | 'glow', riseSpeed, particleSize, opacity, minLife, maxLife })` → `{ setIntensity(0..1), pulse(), update(dt), dispose() }`. Dùng thay `hao_quang` (ống đứng, có vòng chân) vì quái thân nằm ngang.
- Mỗi hiệu ứng 15 / 40 / 100 hạt. Phản đòn bị đánh, hút máu đánh trúng: game gọi `vfx.retrigger(handle)`.

## Claude chạy thử (chung cho phiên 5–10)
- Lab: đủ vòng đời cả 29 hiệu ứng ở 3 mức Thấp / Trung / Cao, không lỗi, dọn sạch; JS nặng nhất 0,27 ms mỗi khung (`boss_chet`, mức Cao). `npm run build` chạy được. Game vẫn mở bình thường.
- Chưa có tinh anh, boss, bẫy, vật phẩm trong game nên mới thử ở lab. Chưa đo FPS trên iPhone.
- Trạng thái: HUY duyệt 2026-12-07.

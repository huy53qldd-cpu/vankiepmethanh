# Phiên 4 – Gemini trả lời (sóng chấn, hổ xám vồ, tinh linh cây gọi rễ, hổ tinh gầm)

Cuộc trò chuyện: https://gemini.google.com/app/0f22df0ab3d51c8c

**Mô hình: Gemini 4 Neon** (hôm nay chạy bình thường). 3 lượt trả lời, 2 lượt góp ý (`p4_gopy_1.md`, `p4_gopy_2.md`). Mọi file ghi nguyên văn, khớp checksum. Gemini không có câu hỏi.

## Các lượt
- Lượt 1: shader sóng không chạy (precision của uniform khác nhau giữa vertex và fragment); vuốt quá mảnh; rễ gầy, chìm vào nền; bụi là cục lục giác.
- Lượt 2 (sửa cả 6 file): `song_chan`, `ho_xam_vo`, `ho_tinh_gam` đạt. Rễ trùng màu gạch map thật, gốc tròn như tép tỏi.
- Lượt 3 (chỉ `tinh_linh_cay_goi_re.js`): đạt.

## Kết quả
- `_khoi/song_chan.js`: `createSongChan(scene, { origin, direction, angle (360 = vòng tròn), maxRadius, waveHeight, waveCount (1..3), waveColor, debrisColor, maxParticles, particleLife (giây), quality, yOffset, edgeLine (0..1), debrisMode: 'up' | 'forward', debrisShape: 'rock' | 'leaf', additive })`. Trả về `{ setProgress(0..1), setOpacity(0..1), update(dt), dispose() }`.
- Shader: `song_chan_shader.js`, `dat_nut_shader.js` (vết nứt đất).
- Hạt Thấp / Trung / Cao: `ho_xam_vo` 15 / 40 / 80; `tinh_linh_cay_goi_re` 20 / 50 / 120; `ho_tinh_gam` 20 / 60 / 150.
- Ba đòn quái dùng màu riêng (hằng số đầu file), không theo `ctx.palette`.

## Claude chạy thử
- Lab và game: đủ 3 nhịp, không lỗi console. `ho_tinh_gam` mới thử ở lab, game chưa có Hổ thành tinh (việc 1.8).
- 20 đợt, mỗi đợt 5 vồ + 5 gọi rễ + 1 gầm, cả 3 mức: dọn sạch, JS dưới 0,4 ms mỗi khung.
- FPS: máy thử không có card đồ họa, nền trống chỉ 32 FPS, nên số đo không dùng để đánh giá. Đông hiệu ứng (bản lượt 2): 24–28 FPS.

## Ghi chú
- Vòng gợn lúc hổ tinh hít vào bị đầu hổ che gần hết (model tạm, phóng 1,5 lần). Xem lại khi làm việc 1.8.
- Bài học cho đơn hàng sau: ghi rõ nền map thật là gạch nâu vàng (khoảng 0x7a5730), sáng hơn nền trang lab; không ghi `precision` trong shader; khối không tự chia hạt theo quality.

# Phiên 21a – Gemini trả lời lượt 1 (2026-12-13)

Cuộc trò chuyện: https://gemini.google.com/app/7f3af49468e9be12 (model Neon, tiêu đề "VFX Gậy Thần")

## File nhận về (đã so khớp checksum với trang, khớp cả 5)
- `src/vfx/shaders/ps_gt_shaders.js` (khối dùng chung riêng của phiên: hình học thiên thạch, nón đuôi, gai; shader lóe sáng, cổng gọi, dấu đất, thiên thạch theo hành, đuôi, gai)
- `src/vfx/effects/ps_gt_attack.js`
- `src/vfx/effects/ps_gt_attack3.js`
- `src/vfx/effects/ps_gt_t_attack.js`
- `src/vfx/effects/ps_gt_t_attack3.js`

## Mô tả của Gemini (tóm tắt)
| Hiệu ứng | Lớp | Hạt Thấp/Trung/Cao | Draw call |
|---|---|---|---|
| ps_gt_attack | lóe đầu gậy, vầng xoáy trên trời, thiên thạch đổi chất liệu theo hành + đuôi 2,5 m, vòng ngắm / vết cháy, chớp nổ + vong_no + toe_hat | 30/70/160 | 5 → 4 + khối con |
| ps_gt_attack3 | như trên, vòng hoa văn trống đồng tự vẽ bằng shader, thiên thạch 1,6×, đuôi 3,6 m, vong_no 2 m + song_chan 2,2 m | 50/120/260 (ước song_chan 10/25/50) | 5 → 4 + khối con |
| ps_gt_t_attack | lóe đầu gậy, vết nứt tròn bám mục tiêu, bụi rung, 1 gai 1,4 m nghiêng, đá văng, vỡ vụn chìm đất | 30/70/150 | 3 + 1–2 |
| ps_gt_t_attack3 | 1 gai lớn 2 m + 4–5 gai nhỏ trồi lệch nhịp, song_chan 1,8 m | 50/120/260 | 7–8 + khối con |

## Câu hỏi của Gemini và trả lời (Claude trả lời từ code)
1. Tham số `createDauDat` có xoay nghiêng được không → Gemini đã tự vẽ vòng trống đồng bằng shader để nghiêng theo hướng rơi: chấp nhận, không cần dau_dat.
2. Số hạt nội bộ của song_chan → mặc định `maxParticles` = 24, không giảm theo mức đồ họa (`_khoi/song_chan.js` dòng 105–106). Phải truyền `maxParticles` rõ ràng.

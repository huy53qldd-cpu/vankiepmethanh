# Phiên 2 – Gemini trả lời lượt 1

Cuộc trò chuyện: https://gemini.google.com/app/f27370e7f8d33d1e

**Mô hình: Gemini 4 Hydrogen (cấp độ tư duy Cao), KHÔNG phải Neon.** Ngày làm phiên 2, Neon trên tài khoản của anh Huy từ chối mọi yêu cầu, kể cả một câu hỏi Three.js một dòng ("Là một mô hình ngôn ngữ, tôi không được thiết kế để trợ giúp về điều đó"). Đợi 15 phút rồi thử lại, Neon vẫn lỗi như vậy. Có lẽ tài khoản đã hết lượt Neon tạm thời. 4 Carbon thì phải nâng cấp gói trả phí, em không bấm. Hydrogen trả lời bình thường.

File nhận về (đã ghi nguyên văn, so khớp checksum 5/5):
- `src/vfx/shaders/canh_bao.js`: shader SDF chung cho 3 hình (tròn / đường / nón). Nền tím sẫm, lấp đầy dần có dải sóng sáng ở mép tiến, viền sáng sắc nét ở ranh giới an toàn. 20% cuối viền dày lên và nháy nhanh; lúc burst chớp sáng một lần. Có thêm shader hạt hình thoi.
- `src/vfx/effects/_khoi/vong_canh_bao.js`: `createVongCanhBao(ctx, {shape})`. Dùng NormalBlending, y = 0,035, renderOrder 20 (hạt 21). Geometry và material dùng chung ở cấp module; mỗi lần phát chỉ clone material. Khi bị ngắt sang fade, hiệu ứng giữ nguyên mức đã lấp và không chớp.
- `canh_bao_tron.js`, `canh_bao_duong.js`, `canh_bao_non.js`: mỗi file chỉ gọi khối trên với hình tương ứng. Budget 0 / 10 / 20.

Số hạt: Thấp 0 / Trung 10 / Cao 20 mỗi cảnh báo. Hạt chỉ có ở 25% cuối pha tụ lực và lúc burst.

Gemini hỏi lại 2 câu, Claude trả lời theo GDD (không cần gửi lại vì không đổi code):
1. Lúc burst có rung màn hình không? → Không. Rung do hiệu ứng đòn đánh của quái đảm nhận.
2. Sàn có dốc không? → Không, map 1 phẳng tại y = 0.

Kết quả Claude chạy thử: ĐẠT ngay lượt 1, không cần góp ý.
- Lab (chạy chậm ×4): lấp đầy đúng hướng (tròn từ tâm, đường từ điểm đầu, nón từ gốc). Nhịp dồn gấp và chớp sáng đều rõ. Khi ngắt giữa chừng, hiệu ứng mờ đi gọn, không chớp.
- 21 cảnh báo cùng lúc: 60 FPS ở cả Thấp / Trung / Cao. Hạt tối đa 0 / 210 / 420, trong giới hạn. Mọi cảnh báo đều được dọn sạch sau khi xong.
- Trong game: đòn vồ của Hổ xám (đường) và đòn của Tinh linh cây (tròn) hiện đúng chỗ, 60 FPS, không lỗi console.
- Ảnh: `docs/anh-chup/1.7_p2_*`.

Ghi chú nhỏ (không chặn):
- `dispose()` gọi `particleGeo.dispose()` trên geometry dùng chung buffer position/uv với `GEO_PARTICLE_BASE`. Three.js sẽ tự nạp lại buffer ở lần vẽ sau nên không lỗi, chỉ tốn một chút.
- Tên file shader là `canh_bao.js` (phiên 1 đặt là `.glsl.js`). Không ảnh hưởng gì.

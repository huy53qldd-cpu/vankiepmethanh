# Đơn hàng hình: quái là thú và nỗi sợ xưa của Đại Việt

Bảng đề xuất 30 con: `docs/DeXuat_QuaiDanGian.html`. HUY 2026-12-22: cho vẽ thử 4 con trước, ưng kiểu vẽ rồi mới đặt tiếp 26 con.
Cách làm: Gemini vẽ ảnh mẫu nền xám, HUY duyệt ảnh, dựng model 3D, Claude ghép vào game.

Lưu ý để dựng 3D được: thấy đủ chân, không có đồ rời bay quanh, không khói, không nền, chỉ một con.

## Lời gửi Gemini (một cuộc trò chuyện mới, gửi lần lượt từng con)

Câu chung, đặt đầu mỗi con:

Generate one square image: a single monster for a stylised 3D mobile action RPG inspired by old Vietnamese folk tales. Hand-painted semi-realistic game art, chunky readable shapes, eerie but no blood or gore. It is a real animal body, not a person: no human torso, no human hands, no armour, no clothes, no weapon. Three-quarter front view from slightly above, whole body visible and centred with every leg clearly separated, soft even light, plain flat grey background #808080. No text, no ground, no shadow, no smoke, no loose floating pieces.

1. Gà Trắng Thành Tinh (Map 14, cận chiến, Kim): The White Rooster Demon of Co Loa: a thousand-year-old fighting cock as big as a horse, bare muscular red neck and thighs like a Vietnamese fighting cock, ragged ash-white feathers, long torn tail, huge iron-grey spurs and a cracked bronze-coloured beak, pale glowing eyes, head lowered ready to strike.
2. Cú Tinh Ngậm Bùa (Map 14, đánh xa, Kim): The Owl Demon: a giant barn owl with a pale heart-shaped face like an old mask, black sunken eyes with a small gold glint, dark bronze-brown feathers, wings half spread, holding one long strip of yellow paper charm in its beak, long bronze talons.
3. Trâu Lũ (Map 16, cận chiến, Thổ): The Flood Buffalo: a massive four-legged Vietnamese water buffalo caked in cracked red river mud, wide heavy crescent horns tangled with river weed and broken bamboo, dull amber glowing eyes, wet nostrils flared, charging pose with head low, all four hooves visible.
4. Boss Ngư Tinh (Map 20, Thủy): The Fish Demon of the Eastern Sea, a boss: an enormously long fish body like an ancient eel-carp, covered in dark teal scales, with rows of many jointed centipede legs along both sides, a huge gaping mouth with jagged teeth, torn spiny fins along the back, small cold eyes, barnacles on the head, the long body curved in an S so all of it fits in the picture.

## KẾT QUẢ
- 2026-12-22, Gemini chế độ Heli (tài khoản không có 4 Neon), https://gemini.google.com/app/1cb1b3238cbe2672 . Đủ 4 con, 5 lượt vẽ. Bản xem: `quai_dan_gian_mau_1.jpg`. Ảnh gốc 1024 px CHƯA tải về. CHỜ HUY DUYỆT.
- Ngư Tinh vẽ hai bản: A thân dài đúng tích nhưng hơi giống rồng (ảnh 4); B ra cá rõ, chân rết to, nhưng ngắn (ảnh 5).
- Chữ trên lá bùa của cú là nét giả chữ Hán, vô nghĩa: khi dựng model bỏ chữ.
- HUY 2026-12-22: ưng kiểu vẽ 4 con mẫu. Ngư Tinh: bản A làm boss, bản B làm quái Ngư Tinh Con (AI đề xuất, chờ HUY xác nhận).

## Đợt 2: 25 con còn lại (cùng cuộc trò chuyện Gemini)
- Luật HUY: quái cấp thấp đơn giản, càng lên cao càng đáng sợ, có phát sáng, tẩm độc, hỏa diễm, gai băng. Lời vẽ đầy đủ: `quai_dan_gian_loi_ve.json` (bậc 1 Map 1–10, bậc 2 Map 11–20, bậc 3 Map 21–30).
- Đủ 25 con, 27 lượt vẽ, thứ tự ảnh trong cuộc trò chuyện (sau 5 ảnh mẫu) đúng theo thứ tự file lời vẽ. Vẽ lại 2 con ở cuối: Nghê (bản đầu giống sư tử đá Trung Quốc, bỏ), Cá Nóc (bản đầu buồn cười, bỏ).
- Bản xem: `quai_dan_gian_hoi1.jpg`, `quai_dan_gian_hoi2.jpg`, `quai_dan_gian_hoi3.jpg`. Ảnh gốc 1024 px CHƯA tải. HUY duyệt cả 30 con ngày 2026-12-22.
- Khi dựng 3D: lửa, tia sét, giọt độc không dựng thành khối; nhờ Gemini xuất bản thân trần, rồi thêm phát sáng và lửa trong game bằng hiệu ứng dùng chung theo hành để nhẹ máy.
- Linh Miêu có thêm bản thân trần (ảnh cuối cuộc trò chuyện) để dựng 3D. Còn cần bản thân trần: Cá Mặt Quỷ, Bạch Tuộc, Cá Ngựa, Cá Nhám, Cá Lồng Đèn.

## Đợt 3: 8 con thay quái trùng loài (cùng cuộc trò chuyện Gemini)
- Bảng HUY duyệt ngày 2026-12-22: `docs/DeXuat_QuaiDaDang.html`. Lời vẽ: 8 mục cuối `quai_dan_gian_loi_ve.json`.
- Vẽ 9 lượt. Chuồn Chuồn vẽ lại một lần (bản đầu cong đuôi như bọ cạp, bỏ; lấy ảnh cuối cuộc trò chuyện). Hai con đầu (Giun Đất, Ma Xó) gửi thiếu câu chung nhưng hình vẫn đúng kiểu.
- Lần này đã dặn chỉ phát sáng trên da, không lửa hay sét bay, nên không cần bản thân trần.
- Bản xem: `quai_da_dang_8con.jpg`. Ảnh xem từng con: `tencent-3d/dg_quai_*.png` (chụp màn hình, chưa phải ảnh gốc). HUY ĐÃ DUYỆT CẢ 8 HÌNH (2026-12-22). Đã tải ảnh gốc và dựng xong 5 con: Voi, Giun, Hổ Mang, Cóc, Độc Phong. Còn Ma Xó, Vong Linh, Chuồn Chuồn chưa tải ảnh gốc.

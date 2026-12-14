# Đơn hàng: tranh động tác ra chiêu cho 18 vũ khí nghề

> HUY chốt 2026-12-14: làm ĐỘNG TÁC của nhân vật và vũ khí khi ra chiêu trước, VFX để sau cùng. Không có hiệu ứng phép trong tranh.
> Đơn code `docs/gemini/Phien23_VFX_VuKhiPhu.md` TẠM DỪNG.

## Quy trình mỗi món
1. Gemini vẽ tấm 6 tư thế liên tiếp (lưới 3 x 2): thủ, lấy đà, ra đòn, vung hết, theo đà, thu về.
2. HUY duyệt tranh. Chê tư thế nào thì chỉ sửa tư thế đó.
3. Claude chỉnh khung xương theo từng tư thế, đo tay nắm vũ khí và góc cổ tay (quy tắc vàng).
4. HUY duyệt nhịp nhanh chậm khi xem trong game.
5. Cả động tác xong mới tới VFX.

## Thứ tự
- Thử trước: Rìu xéo nhịp 1. HUY ưng kiểu tranh rồi mới vẽ tiếp.
- Đấu sĩ: Rìu xéo, Kiếm đồng, Giáo, Dao găm, Khiên đồng, Tù và.
- Xạ tiễn: Cung, Nỏ, Phi châm, Phi tiễn, Lôi châu, Áo tơi lá.
- Pháp sư: Gậy thần, Chuỗi cườm, Quạt lông, Quả bầu, Bùa, Hình nhân.

## Quy tắc cho mọi tranh
- Cùng nhân vật, cùng góc nhìn, thấy từ đầu tới chân, nền trơn. Đúng mẫu vũ khí HUY đã duyệt.
- Tay luôn nắm vũ khí, trừ lúc ném hoặc thả. Cổ tay thẳng tự nhiên.

## Nhật ký
Cuộc trò chuyện Gemini: https://gemini.google.com/app/b4f075aa8d59e232

- 2026-12-14: gửi Rìu xéo nhịp 1 (xoay người vung 300°). Lần 1 dáng cứng, nhờ sửa 1 lượt. Bản 2 (tin cuối, 2720x1530): dáng mạnh, hai tay nắm cán đủ 6 tư thế. Bản xem `docs/hinh-dich/dong-tac/ds_rx_nhip1.jpg`. HUY DUYỆT.
- 2026-12-14: Gemini vẽ tiếp, CHỜ HUY DUYỆT: Rìu xéo nhịp 3 (`dong-tac/ds_rx_nhip3.jpg`), Kiếm đồng, Giáo (`dong-tac/ds_gi.jpg`), Dao găm. Ảnh gốc ở 4 tin cuối của cuộc trò chuyện.
- Chưa vẽ: Khiên đồng, Tù và. Trang Gemini tự chuyển từ Neon sang Hydrogen giữa chừng nên dừng lại hỏi HUY. Đơn Khiên đang nằm sẵn trong ô chat, chưa gửi.
- Rìu xéo đã dựng trong game (cả 3 nhịp), CHỜ HUY XEM. Ảnh `docs/anh-chup/3.11_riu_dong_tac_moi.gif`, `3.11_riu_3_nhip_moi.jpg`, `3.11_riu_trong_game.jpg`.
- 2026-12-14: HUY chê động tác rìu dựng theo tranh là không đẹp, yêu cầu làm lại theo video mẫu (chuyển động thật, có vệt vũ khí). Bài học: tranh tĩnh không đủ, nên xin video mẫu trước khi dựng.
- 2026-12-14: HUY DUYỆT bản rìu làm theo video. Các món sau: xin video mẫu trước, tranh chỉ dùng khi không có video.

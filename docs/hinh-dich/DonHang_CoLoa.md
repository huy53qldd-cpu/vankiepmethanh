# Đơn hàng hình: Map 14 Thành Cổ Loa (HUY DUYỆT 2026-12-20, đã gửi, HUY đã duyệt cả 7 ảnh)

Bố cục map đã dựng xong trong game bằng địa hình thật (`src/map/CoLoaLayout.js`), xem `docs/anh-chup/co_loa_moi_*.jpg`.
Còn thiếu lớp hình riêng của Cổ Loa. Cách làm như cũ: Gemini vẽ ảnh mẫu nền xám, HUY duyệt ảnh, Tencent HY 3D dựng model, Claude ghép.

| # | Món | Đặt ở đâu | Mô tả | Thay cho đồ tạm |
|---|---|---|---|---|
| 1 | Cổng thành đất Âu Lạc | 8 cửa thành (Trấn Nam Môn to nhất) | Hai trụ kè đá ong đỏ, vọng lâu gỗ lợp lá cọ hoặc ngói phẳng phía trên, lòng cổng rộng 6 m | Cổng đá ong sập của Cúc Phương |
| 2 | Ụ hỏa hồi | 18 chỗ trên thành Nội | Chòi gác gỗ nhỏ mái tranh, chảo lửa đồng, giá cắm giáo | Bếp lửa đang dùng ở mọi map Hồi 2 |
| 3 | Rào cọc tre, gỗ vót nhọn | Mặt thành Trung và thành Ngoại | Một đoạn 4 m, nối được nhiều đoạn, cọc vót nhọn buộc dây | Chưa có gì |
| 4 | Điện Ngự Triều Di Quy | Phía bắc thành Nội, sau lưng boss | Điện gỗ thấp, mái cong nặng, thềm đá, hai ngựa đá | Chưa có gì |
| 5 | Giếng Ngọc và am Mỵ Châu | Sân thành Trung phía tây | Giếng tròn đá ong, am nhỏ dưới gốc đa | Chưa có gì |
| 6 | Tre, đa, bụi cỏ lau | Mép hào, chân thành | Ảnh tách nền, dùng lặp | Chưa có gì |
| 7 | Vân nền đất cỏ và đường đá ong | Toàn map | Ảnh lát liền 1024, nhìn từ trên | Vân tạm vẽ bằng code |

Lưu ý: chưa tìm được nguồn nào cho biết hình dáng cổng và điện thời An Dương Vương, nên món 1 và 4 là phỏng dựng.

## Lời gửi Gemini 4 Neon (cuộc trò chuyện mới, gửi lần lượt từng món)

Câu chung, đặt đầu mỗi món từ 1 đến 5:

Generate one image: a single game asset for a stylised 3D mobile action RPG set in ancient Vietnam, Au Lac kingdom, Co Loa citadel. Hand-painted semi-realistic style, chunky readable shapes, slightly worn. Three-quarter view from slightly above, the whole object visible and centred, soft even light, no cast shadow, plain flat grey background #808080. No text, no people, no ground around it. Vietnamese motifs only: no Chinese palace, no Japanese torii, no Khmer temple, no Chinese characters, no purple, no glow.

1. Citadel gate: two thick rammed-earth piers faced with red-brown pitted laterite blocks, a wide straight open passage 6 metres across and tall enough for a giant, and above it a simple timber watchtower with a steep palm-leaf roof. Open passage, no door.
2. Bastion fire post: a small open timber guard platform with a thatched roof, a bronze fire bowl with Dong Son sun and bird bands, and a rack holding three bronze-tipped spears. The bowl is unlit.
3. Palisade section 4 metres long: sharpened bamboo and timber stakes tied with rope, flat cut ends left and right so copies can join in a line.
4. Royal audience hall: a low wide timber hall on a stepped laterite base, heavy steep roof of flat clay tiles with gently raised corners, thick round columns, open front, one stone horse on each side of the steps.
5. Jade Well shrine: a round well with a low laterite rim and clear water, beside a very small old shrine under the hanging roots of a banyan tree.

Món 6: Generate one image: a sheet of 6 separate plants for a stylised mobile game, hand-painted, seen from the front, evenly spaced and not touching, plain flat grey background #808080: two bamboo clumps, one banyan tree with hanging roots, two clumps of tall reeds with pale plumes, one fern bush. No text, no ground, no shadow.

Món 7: gửi hai lần, mỗi lần một ảnh. Generate one square image: a seamless tileable ground texture seen straight from above, hand-painted game style, even light, no shadow direction, no text. Lần một: packed earth with short worn grass, calm and low contrast. Lần hai: an old path of fitted red-brown pitted laterite slabs with earth and a little moss in the joints.

## KẾT QUẢ
- 2026-12-20, Gemini chế độ Tự động (HUY đồng ý, vì tài khoản không có 4 Neon), tài khoản vutrannhatdi: https://gemini.google.com/app/22fad454d5c65983
- Đủ 7 món, 9 lượt vẽ. Món 3 vẽ lại một lần để bỏ chân chống hai đầu (lấy ảnh thứ 9, bỏ ảnh thứ 3). Bản xem: `co_loa_mau_1_cong_trinh.jpg`, `co_loa_mau_2_rao_va_nen.jpg`, `co_loa_mau_3_cay.jpg`. Ảnh gốc ở `nguon-hinh/co-loa/`.
- Lưu ý khi ghép: thanh ngang của rào còn nhô ra một chút ở hai đầu; ảnh có dấu sao của Gemini ở góc phải dưới; hai ảnh nền đã hòa mép cho lát liền.

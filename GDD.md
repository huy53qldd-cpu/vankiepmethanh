# LẠC HỒNG DIỄN CA – TÀI LIỆU THIẾT KẾ GAME (GDD)

> File này là nguồn sự thật duy nhất của dự án. AI phải đọc lại file này ở đầu mỗi phiên làm việc.
> Ký hiệu ⚠ ĐỀ XUẤT = phương án tạm, chủ dự án chưa duyệt. Khi gặp mục ⚠ chưa duyệt mà cần dùng tới, phải HỎI, không tự quyết.
> Khi chủ dự án duyệt hoặc đổi một mục, cập nhật ngay vào file này và ghi vào mục 14 (Nhật ký quyết định).

---

## 0. VAI TRÒ CỦA AI VÀ NGUYÊN TẮC LÀM VIỆC

- Vai trò: game developer chuyên Three.js và VFX.
- Chủ dự án KHÔNG biết lập trình. Mọi hướng dẫn chạy thử phải từng bước, copy-paste được.
- Chỗ nào chưa rõ thì hỏi, không tự đoán. Khi hỏi: đưa 2–3 phương án, ghi rõ phương án đề xuất và lý do.
- Không làm vượt phạm vi giai đoạn hiện tại.
- Mọi số liệu cân bằng (máu, công, EXP, rơi đồ...) để trong JSON, không viết cứng trong code.

### Phân công 2 AI
- AI CHÍNH (Claude): mọi phần trừ VFX – render nền, combat, skills, items, map, ai, ui, input, audio, save. AI chính KHÔNG viết hiệu ứng VFX chi tiết, chỉ viết hiệu ứng tạm (placeholder) theo mục 11.5.
- AI VFX (Gemini, model Neon): chỉ viết code trong thư mục `src/vfx/effects/` và shader dùng chung trong `src/vfx/shaders/`, tuân thủ đúng giao diện ở mục 11.5.
- Ngoại lệ (HUY 2026-12-22): VFX của Rìu xéo, Giáo, Chuỗi hạt cườm do Claude viết. Khối dùng chung của ba món này ở `src/vfx/effects/_khoi/net_muc.js`.
- Hai bên chỉ nối với nhau qua giao diện mục 11.5. Bên nào muốn đổi giao diện phải báo chủ dự án, cập nhật GDD trước rồi mới sửa code.

---

## 1. TỔNG QUAN

- Thể loại: nhập vai hành động (ARPG) web 3D, phong cách TIÊN HIỆP VIỆT: giữ hệ thống tu luyện, ngũ hành, cảnh giới (tên Hán-Việt); bối cảnh, kiến trúc, trang phục, quái, họa tiết theo văn hóa Việt Nam.
- Bối cảnh: thế giới huyền huyễn lấy chất liệu XUYÊN SUỐT lịch sử và truyền thuyết Việt Nam (từ thời Hùng Vương đến phong kiến), được phép pha trộn các thời kỳ.
- Nền tảng ưu tiên: trình duyệt trên ĐIỆN THOẠI, màn hình NGANG (khóa ngang). Máy tính chạy được nhưng không ưu tiên.
- Camera: chéo từ trên cao kiểu Diablo, góc cố định, không xoay.
- Ngôn ngữ giao diện: tiếng Việt có dấu. Trang trí ưu tiên hoa văn Việt (trống đồng Đông Sơn, chim Lạc, mặt trời nhiều cánh); chữ Hán-Nôm dùng điểm xuyết (biển đình, câu đối, bùa trấn yểm), làm dạng ảnh/texture.
- Vòng lặp mỗi map: thám hiểm mê cung → hạ 2–3 quái tinh anh lấy ấn triện → mở phòng boss → hạ boss → cổng sang map sau hiện ra.

---

## 2. MAP

### 2.1 Cấu trúc
- 50 map mê cung, mỗi map khoảng 10 phút với người chơi đúng cấp.
- Map sinh tự động theo seed cố định (cùng map thì luôn cùng bố cục). Phòng boss thiết kế tay. Map 1 kích thước 110x110 m (lưới 9x9 nút, hành lang rộng 10 m, ⚠ tầm nhìn mở mây mù 12 m), có 90–110 quái thường chia theo bầy 8–12 con (⚠ khoảng 25% quái đánh xa mỗi bầy, các bầy cách nhau ít nhất 15 m), trong map có 2–3 bầy có Thủ lĩnh; bẫy dạng cụm ⚠ 5 cột chắn ngang hành lang.
- Bối cảnh mỗi map = VÙNG (theo cảnh giới, xem 2.5) + HÀNH của map. Vùng quyết định địa hình, quái, đan dược; hành quyết định bảng màu, chướng ngại, loại cột bẫy và hành của quái.
- **Không khí toàn cảnh (HUY chốt 2026-12-25): đồ vật dùng lại được, nhưng không khí của một map thì KHÔNG được lặp lại ở map khác.** Xét bằng toàn cảnh chứ không xét từng món: ánh sáng, màu trời, thời tiết, mặt đất, thế đất, bố cục đường đi, dáng vật nổi bật. Công thức từng map nằm ở `src/data/khong_khi.json` (sinh từ `tools/khong_khi.py`). Sửa hoặc thêm map thì phải chụp cạnh 30 map kia để so.
- Mỗi vùng 10 map, chia đủ 5 hành (2 map mỗi hành). Thứ tự hành trong vùng do seed quyết định, map 10 của vùng luôn là boss cuối vùng.
- Boss thường của map lấy từ nhóm boss theo hành: Kim – Đồng Nhân (tượng chiến binh đồng thức tỉnh, ĐÃ DUYỆT, dùng cho bản thử; chiêu: Chém kiếm đồng, Dậm đất; giai đoạn 2 đổi sang hành Hỏa – đồng nung đỏ, thêm Mưa đồng chảy và gọi 2 Hổ xám); ⚠ ĐỀ XUẤT các hành còn lại: Mộc – Tinh linh cổ thụ; Thủy – Thuồng luồng chúa; Hỏa – Hỏa Tinh; Thổ – Hồ Tinh (cáo chín đuôi). Mỗi lần xuất hiện ở vùng sau thì mạnh hơn và có biến thể ngoại hình.
- Mỗi map có: mây mù che bản đồ, minimap, la bàn thầy địa lý chỉ hướng boss, bẫy (xem 2.4), 1 câu đố trận pháp (xem 2.7), 1 kho báu ẩn (hũ vàng chôn / kho báu trong hang) (chắc chắn có đồ hiếm HOẶC mảnh đồ bộ HOẶC sách skill).

### 2.2 Độ khó
- Quái rải kiểu Võ Lâm Truyền Kỳ và Silkroad (HUY 2026-12-22): ⚠ khoảng 1/3 là quái lẻ đi lang thang khắp map, 1/4 là tốp 2–4 con dọc đường, còn lại là bãi 6–9 con có thủ lĩnh nằm sâu. Vài tầng đầu ⚠ nửa số quái lẻ hiền, bị đánh mới đánh lại. Quái đã hạ mọc lại khi người chơi đi xa (⚠ lẻ 45 giây, tốp 60, bãi 110, thủ lĩnh 240). Số liệu ở `src/data/spawning.json`.
- Trong một bầy: một con phát hiện người chơi là cả bầy cùng lao vào; quái cận chiến tỏa ra vây quanh người chơi (⚠ khoảng cách vây sát 1,9 m), bị tường chắn thì tìm đường đi vòng theo hành lang, bị dẫn đi quá xa chỗ đứng gốc (⚠ 40 m) thì bỏ về và hồi máu. Để tránh cả bầy ra đòn đè chết cùng một nhịp, ⚠ mỗi lúc chỉ tối đa 3 quái cận chiến thường và 2 quái đánh xa thường được ra đòn (thủ lĩnh, tinh anh, boss không tính vào giới hạn này). Quái thường có chiêu có vòng cảnh báo trên đất, phải né.
- Thủ lĩnh bầy (2–3 con mỗi map): ⚠ to gấp 1,35 lần quái thường cùng loại, máu gấp 6, sát thương +50%, tỷ lệ rơi trang bị 15% (⚠ tiền rơi 6–12 đồng). Map 1: tinh anh 100 máu, boss Đồng Nhân 600 máu.
- KHÔNG có bình máu bán trong tiệm; chỉ có Hồi Nguyên Đan từ nhiệm vụ (xem 8.1). Ngoài giao tranh (4 giây không đánh trúng và không bị đánh) tự hồi 1% máu tối đa mỗi 5 giây (lúc đầu là 1 máu / 5 giây), cố ý chậm để người chơi phải né. Số liệu ở `src/data/player.json`.
- Quái tinh anh có 1 thuộc tính ngẫu nhiên, bốc lại mỗi lượt chơi, các tinh anh trong map không trùng nhau (số liệu ở `src/data/elite_affixes.json`):
  - Cuồng bạo: +30% sát thương, tốc chạy, tốc đánh (không rút ngắn vòng cảnh báo).
  - Phản đòn: trả lại 10% sát thương nhận vào.
  - Hút máu: đánh trúng thì hồi 8% máu tối đa.
  - Tách đôi: còn 50% máu thì tách thêm 1 con, mỗi con giữ nửa máu còn lại; hạ cả hai mới rơi ấn.
  - Khiên ngũ hành: chặn lượng sát thương bằng 25% máu tối đa, vỡ rồi 10 giây sau hồi lại.
- Phòng boss có 1 cửa, kết giới chắn. Mang đủ ấn triện tới gần thì các ô ấn lần lượt sáng rồi kết giới vỡ.
- Boss có 2–3 giai đoạn, đổi hành ở giai đoạn 2.
- Map KHÔNG giới hạn thời gian. Chống câu giờ: sau 15 phút kể từ lúc vào map, boss vào trạng thái CUỒNG NỘ: +30% sát thương, +30% phòng thủ, +30% tốc di chuyển (số liệu để trong JSON). Đồng hồ đếm lại từ đầu khi chơi lại map.

### 2.3 Chết, hồi thành, vào lại map
- Chết: chơi lại map, mất 10% tiền đồng đang mang.
- Tiến độ khi chết: map giữ nguyên bố cục (cùng seed). GIỮ ấn triện đã lấy, kho báu đã mở, câu đố đã giải. Quái thường và tinh anh chưa hạ thì hồi lại. Boss hồi đầy máu.
- Hồi thành: về trấn, giữ đồ đã nhặt, không mất tiền đồng. Quay lại thì bắt đầu map từ đầu (giữ tiến độ như khi chết).
- Map đã qua thì vào lại được để cày (qua Trận pháp sư ở trấn).

### 2.4 Bẫy trong map
- Bẫy dạng CỘT trồi từ mặt đất: cột lửa, cột băng, cột lôi điện... Cột cao nên nhân vật đang bay (Phi hành) vẫn dính.
- Hiển thị: phần bẫy trên MẶT ĐẤT phải rõ nhất (vòng hoa văn trống đồng, vết nứt phát sáng báo trước); thân cột độ trong suốt cao (opacity thấp) để không che nhân vật và quái.
- Loại cột theo hành của map (Kim – cột lôi điện / kiếm khí; Mộc – cột gai dây leo; Thủy – cột nước / băng; Hỏa – cột lửa; Thổ – cột đá trồi).
- Lưu ý hiệu năng: cột trong suốt gây vẽ chồng (overdraw) trên điện thoại; giới hạn số cột hiện cùng lúc trên màn hình, mức đồ họa Thấp chỉ vẽ phần mặt đất và một lớp cột đơn giản.

### 2.4.1 Kiểu đánh của quái và boss (2026-12-22, số liệu ⚠)
- 59 loài quái có một trong 6 kiểu riêng: Nổ tung (chết xong chỗ đó nổ), Thủ thế (đỡ phía trước, hở sườn), Hú gọi bầy, Độn thổ, Nhảy lùi, Bắn loạt. Tinh Anh có thêm đòn thứ hai. Số ở `src/data/monster_behaviors.json`.
- Boss có thêm 8 chiêu riêng xếp thành trận vòng nổ, luôn báo trước ⚠ 0,95 giây và luôn có khe để thoát. Số ở `src/data/bosses.json`, kiểu `tran`.
- Boss còn nửa máu thì đổi hành thật. Nếu dữ liệu ghi trùng hành gốc thì lấy hành kế trong vòng tương sinh.

### 2.5 Vùng theo cảnh giới

| Cảnh giới | Map | Vùng | Địa danh lấy cảm hứng | Quái thường | Tinh anh tiêu biểu | Boss cuối vùng |
|---|---|---|---|---|---|---|
| Dẫn Linh | 1–10 | Khởi Nguyên | Rừng Cúc Phương, núi Tản Viên | Tinh linh cây, hổ xám, rắn hổ mang chúa, khỉ đá | Hổ thành tinh | Mộc Tinh (Xương Cuồng) |
| Tụ Khí | 11–20 | Sông Nước | Đầm Dạ Trạch, sông Hồng | Thủy quái, thuồng luồng con, ma da, cá sấu hoa cà | Thuồng luồng | Ngư Tinh |
| Ngưng Thần | 21–30 | Biển Đảo | Vịnh Hạ Long, đảo Bạch Long Vĩ | Hải yêu, tôm hùm tinh, chim biển khổng lồ, sứa linh | Hải yêu chúa | Giao Long nghìn năm |
| Hóa Đạo | 31–40 | Hỏa Diệm | Đồng Văn, Mù Cang Chải, Sơn Đoòng, hoàng thành Huế, Cầu Vàng, **Hoàng Sa**, Mỹ Sơn, Bàu Trắng, Tây Nguyên, núi lửa Chư Đăng Ya | Hỏa điểu, bò cạp lửa, oan hồn chiến trường, cương thi | Bò cạp lửa chúa | Chu Tước Nam Phương |
| Chân Tiên | 41–50 | Huyền Bí | **Trường Sa**, Trà Sư và U Minh, chợ nổi Cái Răng, Óc Eo, Thất Sơn, núi Bà Đen | Ngải tinh, trăn khổng lồ, cương thi rừng tràm, bùa ngải sống | Xà Vương Thất Sơn | Map 49: Thiên Linh Cái; map 50: Cao Biền (boss cuối game) |

- Bản thử (giai đoạn 1) dùng: quái thường Hổ xám (cận chiến, lao vồ; vồ trúng thì dừng trước người rồi cào, cào bằng 80% cú vồ, báo trước 0,8 giây) và Tinh linh cây (đứng xa, gọi rễ cây có vòng cảnh báo); tinh anh Hổ thành tinh (chiêu: Vồ to gấp 1,5 lần Hổ xám, Gầm sóng âm hình nón 90° tầm 5m). Danh sách quái, tinh anh còn lại của bảng trên là ⚠ ĐỀ XUẤT.
- Thiên kiếp (đột phá cảnh giới) diễn ra trên đỉnh núi cao lấy cảm hứng Fansipan / Cổng Trời Quản Bạ. Lôi Công (thần sấm) hiện bóng giữa tầng mây và giáng lôi kiếp, KHÔNG phải boss để đánh.

### 2.6 Đan dược theo vùng (bán ở Ông lang, rơi trong vùng tương ứng)

| Vùng | Bình MP | Đan / vật phẩm hỗ trợ | Nguyên liệu Đột phá đan |
|---|---|---|---|
| Khởi Nguyên | — (chưa có MP) | Mật ong rừng (tăng tốc đánh ngắn) | Nấm lim xanh |
| Sông Nước | Nước giếng Ngọc | Ngó sen Dạ Trạch (kháng Thủy) | Ngọc trai sông |
| Biển Đảo | Nước dừa đảo | Rong linh hải (tăng thủ ngắn) | Ngọc trai Hạ Long |
| Hỏa Diệm | Trà sen | Quế Trà My (tăng công ngắn) | Lông Chu Tước (rơi từ boss) |
| Huyền Bí | Nước suối Thất Sơn | ⚠ Mật ong rừng U Minh (trước là hồi máu theo thời gian, xem lại vì đã bỏ bình máu) | Linh chi Thất Sơn |

- Bình HP đã BỎ (2026-12-07). HUY 2026-12-22 cho lại đan hồi phục, nhưng chỉ là phần thưởng nhiệm vụ: Hồi Nguyên Đan ⚠ hồi 35% máu trong 4 giây, hồi chiêu 40 giây, không bán.
- Hộ Kiếp Đan (thưởng nhiệm vụ khó, thách thức): uống trước khi Độ Thiên Kiếp, ⚠ mỗi viên giảm 12% sát thương sét, tối đa 3 viên.
- Bình MP: hồi tức thì 20% MP tối đa, cố định mọi vùng, hồi chiêu 20s. Mang tối đa 5 bình vào map (mua ở Ông lang); tinh anh rơi thêm 1–2 bình. Hết bình thì nút tối. Nút ẩn khi chưa có MP.
- Đột phá đan của mỗi cảnh giới cần nguyên liệu của vùng đó.

### 2.7 Câu đố trận pháp
- Mỗi map 1 câu đố, chọn ngẫu nhiên (theo seed) trong các loại:
  - Xoay các vòng hoa văn trống đồng cho khớp hình.
  - Gõ chuông / cồng theo đúng thứ tự 5 nốt ngũ cung.
  - Ghép lại mảnh tranh Đông Hồ bị xé.
- Bản đầu chỉ làm 1 loại: xoay vòng trống đồng; các loại khác thêm sau.

---

## 3. CẢNH GIỚI = CẤP NHÂN VẬT

- 50 cấp: Dẫn Linh, Tụ Khí, Ngưng Thần, Hóa Đạo, Chân Tiên; mỗi cảnh giới có tầng 1–10.
- Quyền vào map: Dẫn Linh – map 1–10; Tụ Khí – 11–20; Ngưng Thần – 21–30; Hóa Đạo – 31–40; Chân Tiên – 41–50.
- Đột phá lên cảnh giới mới cần: đạt tầng 10 + có Đột phá đan + vượt thiên kiếp (sống sót 3 đợt lôi kiếp). Thiên kiếp là cảnh VFX đẹp nhất game.

### 3.1 Cân bằng EXP (chi tiết: docs/CanBangEXP_v2.xlsx)
- EXP tính lại từ 0 mỗi cảnh giới, và THANG SỐ cũng làm lại: cảnh giới nào quái thường cũng cho khoảng 10 EXP ở map đầu vùng, tăng 10% mỗi map (map cuối vùng khoảng 24). Số EXP không bao giờ phình lên hàng triệu, dù mở thêm bao nhiêu cảnh giới.
- Đột phá (tầng 10 lên cảnh giới sau): cần Đột phá đan + thiên kiếp, KHÔNG cần EXP.
- Clear 10 map của vùng lần đầu: Dẫn Linh đạt tầng 9, mỗi cảnh giới sau thấp hơn 1 tầng, tối thiểu tầng 5 (Tụ Khí 8, Ngưng Thần 7, Hóa Đạo 6, Chân Tiên 5). Càng lên cao càng phải cày nhiều hơn để thăng cảnh giới.
- Phút cày thêm mục tiêu: 30 / 40 / 55 / 70 / 85 (không quá 1,5 lần cảnh giới trước), cảnh giới mở rộng giữ trần 90 phút. Bảng tự tính % tăng EXP mỗi tầng từ 2 mục tiêu trên.
- 2 tầng đầu Dẫn Linh lên nhanh: tầng 2 giữa map 1, tầng 3 cuối map 1.
- Đoạn cày gồm khoảng 65% cày lại map và 35% hoạt động phụ (nhiệm vụ bảng hương ước, kho báu) cho EXP/phút tương đương.
- Quái thuộc cảnh giới thấp hơn cảnh giới hiện tại chỉ cho 10% EXP.
- Thanh tu vi trên giao diện hiện % là chính, số EXP chỉ hiện nhỏ.
- Tổng tuyến chính 5 cảnh giới: khoảng 13 giờ (khoảng 15,6 giờ tính cả chết, chơi lại).

---

## 4. NHÂN VẬT

### 4.1 Tạo nhân vật
- Chọn hành: Kim, Mộc, Thủy, Hỏa, Thổ.
- Chọn giới tính (Nam / Nữ): bước cuối của màn khởi tạo nhân vật, theo thứ tự Ngũ Hành → Đài Thần Binh → Nam / Nữ (HUY chốt 2026-12-24; bản thử cho đổi lại ngoài giao tranh trong menu Tạm dừng); chỉ khác ngoại hình, dùng chung bộ xương, 9 động tác, 3 vũ khí Tán tu và đồ mặc kiểu MU.

### 4.2 Giai đoạn Tán tu (Dẫn Linh, map 1–10)
- Chọn 1 trong 3 vũ khí chính: cung gỗ, đoản kiếm, mảnh ngọc tàn phiến.
- Vũ khí Tán tu khởi đầu mang hành của nhân vật.
- Người chơi được đổi qua lại 3 vũ khí Tán tu bất cứ lúc nào (ngoài giao tranh), để đổi nhịp chơi.
- Chỉ dùng vũ khí chính, KHÔNG có vũ khí phụ. Skill duy nhất: Đánh thường (cộng Nội tại có sẵn từ đầu).
- Đánh thường của cung gỗ / đoản kiếm / mảnh ngọc tàn phiến dùng lại cơ chế Cung / Kiếm đồng / Gậy thần, yếu hơn khoảng 20% (số liệu ở mục 5.4).

### 4.3 Chọn nghề (khi lên Tụ Khí)
- Đấu sĩ: cận chiến, máu nhiều, sát thương trung bình. Vũ khí chính: Kiếm đồng, Rìu xéo/Côn, Giáo, Song đao. Vũ khí phụ: Dao găm, Khiên đồng, Tù và.
- Xạ tiễn: đánh xa. Vũ khí chính: Cung, Nỏ, Phi châm, Phi luân. Vũ khí phụ: Phi tiễn, Lôi châu, Áo tơi lá.
- Pháp sư: phép. Vũ khí chính: Chuỗi cườm, Quạt lông, Gậy thần, Đàn. Vũ khí phụ: Quả bầu, Bùa, Hình nhân thế mạng.
- Tên vũ khí đã Việt hóa (tên cũ ghi ở mục 14). Vũ khí hiếm và Ultimate: xem 4.5.

### 4.4 Bộ skill và mốc mở

| Loại skill | Mở khi | Ghi chú |
|---|---|---|
| Đánh thường | Dẫn Linh | Theo vũ khí chính, không hồi chiêu, nút to nhất |
| Nội tại | Có sẵn từ đầu | Gắn theo hành (5 nội tại, dùng suốt game), nội dung ở mục 4.4.1. Bản thử chưa có nội tại |
| Skill vũ khí phụ | Tụ Khí (cùng lúc chọn nghề) | Theo vũ khí phụ, có hồi chiêu |
| Tuyệt chiêu | Ngưng Thần | ⚠ Nội dung chủ dự án đang thiết kế |
| Ultimate | Hóa Đạo | Chỉ có khi cầm vũ khí chính hiếm (chỉ rơi từ map 31). Dùng khi thanh nộ đầy |
| Đặc tính nghề | Tụ Khí (khi chọn nghề) | Đấu sĩ hút 2% máu theo sát thương gây ra; Xạ tiễn +15% sát thương lên mục tiêu xa trên 8m; Pháp sư "Linh lực hộ thể": một phần sát thương nhận vào được MP đỡ thay máu, 1 MP đỡ 3 sát thương, tự tắt khi MP dưới 25% (Tụ Khí 1%, Ngưng Thần 4%, Hóa Đạo 7%, Chân Tiên 10%) |

- Chân Tiên: chưa mở thêm gì.

### 4.4.1 Nội tại theo hành (số liệu ở sheet "Nội tại" trong docs/BangSkill.xlsx)

| Hành | Tên | Hiệu ứng | Vai trò |
|---|---|---|---|
| Kim | Kim Cốt | Mỗi đòn đánh thường thứ 5 chắc chắn bạo kích | Dồn đơn mục tiêu, bạo kích |
| Mộc | Sinh Sinh Bất Tức | Đang giao tranh: hồi 1% máu tối đa mỗi 2s | Sinh tồn |
| Thủy | Hàn Khí | Quái đang bị làm chậm nhận thêm 10% sát thương từ bạn | Khống chế |
| Hỏa | Liệt Diễm Tâm | Mỗi quái bị hạ: +3% công trong 5s, cộng dồn tối đa 5 lần | Dọn quái diện rộng |
| Thổ | Hậu Thổ | +10% thủ thường trực; đứng yên 1s thì thành +20% | Phòng thủ |

### 4.5 Thanh nộ (Ultimate)
- Không cầm vũ khí chính hiếm thì thanh nộ ẨN HOÀN TOÀN, không có nút Ultimate.
- Tích nộ: đánh trúng quái, bị đánh trúng, hạ quái; hạ tinh anh, boss được nhiều hơn (số liệu ở sheet Thanh nộ). Nộ khi đánh trúng tính theo MỖI LẦN đánh trúng, không tính số con trúng.
- Ra khỏi giao tranh khoảng 5s thì nộ giảm dần. Qua map hoặc chết thì nộ về 0.
- Thanh nộ hiển thị dạng vòng quanh nút Ultimate, đầy thì nút phát sáng.
- Mỗi vũ khí chính hiếm mang 1 Ultimate riêng, chủ đề THỈNH THẦN: khi tung chiêu, bóng thần hiện mờ phía sau nhân vật trong chốc lát rồi ra chiêu. Bóng thần làm bằng HÌNH 2D mờ đặt đứng trong cảnh, không dựng model 3D. Thể hiện trang trọng (ánh sáng, khói hương, hoa văn), không biến thần thành nhân vật hài.
- Danh sách vũ khí hiếm và Ultimate:

| Nghề | Vũ khí chính | Vũ khí hiếm | Thỉnh thần | Ultimate |
|---|---|---|---|---|
| Đấu sĩ | Kiếm đồng | Gươm Thuận Thiên | Kim Quy | Rùa vàng hiện dưới chân, vạn kiếm khí chém quanh thân |
| Đấu sĩ | Rìu xéo/Côn | Gậy sắt Phù Đổng | Thánh Gióng | Ngựa sắt phun lửa lao thẳng phía trước, để lại vệt lửa |
| Đấu sĩ | Giáo | Giáo Tản Viên | Sơn Tinh | Núi đá trồi quanh thân thành vòng, hất tung và choáng quái |
| Đấu sĩ | Song đao (thần binh Nghịch Lân) | Đánh nhanh, đánh nhiều, mỗi nhát nhẹ. Nhịp 3 xoay hai đao lao tới 3,4 m, chém mọi kẻ địch trên đường, mỗi con tối đa 2 nhát; gặp tường thì dừng |
| Xạ tiễn | Cung | Cung Lạc Long | Lạc Long Quân | Rồng nước bay theo đường thẳng xuyên mọi mục tiêu |
| Xạ tiễn | Nỏ | Nỏ thần Liên Châu | An Dương Vương | Mưa vạn tiễn trùm một vùng lớn |
| Xạ tiễn | Phi châm | ⚠ chưa đặt tên | Bụt | "Khắc nhập": cây tre trăm đốt trói chuỗi quái thành một hàng |
| Xạ tiễn | Phi luân (thần binh Thái Sơ) | Bay vào 1 mục tiêu rồi nảy tối đa 4 lần giữa các mục tiêu trong 6 m; mỗi lần trúng lại cùng một con thì sát thương lên con đó giảm 20%. Ba nhịp giống nhau. Mạnh đánh đám, yếu đánh đơn |
| Pháp sư | Chuỗi cườm | Chuỗi Liễu Hạnh | Mẫu Liễu Hạnh | Vùng thanh tẩy: hồi máu bản thân, sát thương quái trong vùng |
| Pháp sư | Quạt lông | ⚠ chưa đặt tên | Thần Đồng Cổ (thần trống đồng) | Mặt trống đồng hiện lên, phát sóng âm diện rộng |
| Pháp sư | Gậy thần | Gậy và nón thần Chử Đồng Tử | Chử Đồng Tử | Cắm gậy úp nón tạo thành trì kết giới, quái bên trong chịu sát thương liên tục |
| Pháp sư | Đàn (thần binh Nhật Di) | Gảy ra năm dây sáng xuyên thẳng 8 m; nhịp 3 vận lâu hơn rồi nổ vùng tròn 3 m quanh mục tiêu |

### 4.6 MP (năng lượng dùng skill)
- Số liệu đã duyệt làm số khởi điểm; chỉnh lại khi chơi thử.
- Cả 3 nghề đều có MP, hiện từ cấp 11 (Tụ Khí, khi có vũ khí phụ). Tán tu chưa cần MP.
- Đánh thường KHÔNG tốn MP và KHÔNG hồi MP. Ultimate dùng thanh nộ, KHÔNG tốn MP. Vũ khí phụ và Tuyệt chiêu tốn MP bằng con số cụ thể. Hết MP vẫn đánh thường được, không bao giờ "đứng im".
- 5 thông số MP: MP tối đa · Hồi MP/giây · MP tiêu hao của từng skill · MP cộng thêm từ trang bị · Hồi MP cộng thêm từ trang bị.

| Thông số gốc | Đấu sĩ | Xạ tiễn | Pháp sư |
|---|---|---|---|
| MP tối đa cấp 11 / cấp 50 | 70 / 226 | 90 / 285 | 120 / 432 |
| Hồi MP/giây trong giao tranh, cấp 11 / cấp 50 | 1.2 / 2.37 | 1.5 / 2.87 | 1.8 / 3.75 |

- Ngoài giao tranh (3s không đánh, không bị đánh) hồi gấp 5: đầy MP lại sau khoảng 15–20s giữa các đợt quái.
- MP tiêu hao gốc: vũ khí phụ 8–22 MP (mốc Tụ Khí), tuyệt chiêu 20–65 MP (mốc Ngưng Thần). Nhân hệ số theo cảnh giới: Tụ Khí 1.0 · Ngưng Thần 1.4 · Hóa Đạo 1.8 · Chân Tiên 2.2 (tăng gần bằng MP tối đa, để áp lực MP ổn định suốt game).
- Mục tiêu cân bằng: từ Ngưng Thần trở đi, xả liên tục mọi skill thì cạn MP sau khoảng 40–60s. Đánh quái thường gần như không lo MP; trận boss 60–120s thì phải tính toán và dùng bình MP. Tụ Khí cố ý thoải mái để làm quen.
- Skill thoát thân / phòng thủ (Bùa, Áo tơi lá, Khiên đồng) luôn rẻ hơn skill gây sát thương cùng nghề, để người chơi gần hết MP vẫn chạy được.
- Giảm hồi chiêu và MP đối trọng nhau: giảm hồi chiêu càng nhiều thì MP tiêu mỗi giây càng nhanh. Chưa thêm chỉ số "giảm MP tiêu hao" (nếu sau này thêm thì trần 15%).
- Trang bị: dòng "+MP tối đa" (10 / 20 / 30 / 40 theo cảnh giới món đồ) và "+Hồi MP" (0.5 / 1 / 1.5 / 2 MP/giây). Trần tổng từ trang bị: +50% MP gốc, +100% hồi gốc.
- Không đủ MP thì nút skill tối màu; nút skill hiện số MP tiêu hao.
- Chi tiết và bảng kiểm tra "thời gian cạn MP" (tự tính) ở sheet "MP" trong docs/BangSkill.xlsx.

### 4.7 Đổi nghề, đổi hành
- Đổi nghề: dùng vật phẩm hiếm.
- Đổi hành: nhiệm vụ siêu khó, HOẶC tự giáng một đại cảnh giới (mất luôn quyền vào map của cảnh giới đó).

---

## 5. SKILL THEO VŨ KHÍ (cấu trúc 2 lớp)

Nguồn chi tiết: docs/BangSkill.xlsx (bản mới nhất). Bảng skill cũ theo hành (Liệt Giáp Phá, Tịch Diệt Vực...) đã BỎ.

### 5.1 Lớp 1 – Hiệu ứng theo hành (áp cho đòn mang hành)
- Kim: phá giáp, giảm 20% giáp trong 2s. Dính lại thì làm mới thời gian, không cộng dồn.
- Mộc: độc, sát thương phép mỗi 0.5s trong 5s. Dính lại thì làm mới thời gian, không cộng dồn.
- Thủy: chậm 30% tốc chạy, giảm 10% tốc đánh trong 3s.
- Hỏa: Hỏa ấn – lần kích hoạt đầu gắn ấn 1 (đánh thường Hỏa có tỷ lệ kích hoạt 35%); sau đó 2 đòn đánh trúng tiếp theo lên cùng mục tiêu mỗi đòn +1 ấn, không cần may rủi; đủ 3 ấn thì nổ sát thương phép lan quanh mục tiêu rồi xóa ấn. Ấn tồn tại 5s.
- Thổ: chùn chân, bất động 1s.

**Quy tắc kích hoạt**
- Tỷ lệ kích hoạt: 20% mỗi đòn đánh thường (riêng Hỏa 35%); 100% với skill vũ khí phụ và tuyệt chiêu. Nỏ: mỗi loạt 5 mũi chỉ kích hoạt tối đa 1 lần.
- Miễn nhiễm sau khi dính: Thủy – hết chậm thì miễn nhiễm chậm 2s; Thổ – hết bất động thì miễn nhiễm bất động 3s. Kim, Mộc chỉ làm mới thời gian.
- Làm chậm lên tinh anh, boss: 50% thời gian.
- Khống chế cứng (trói, bất động, choáng, hất tung) lên tinh anh: 100% → 50% → 25% thời gian rồi miễn nhiễm 5s. Lên boss: không bị khống chế cứng, chuyển thành chậm 50% cùng thời gian.

### 5.2 Lớp 2 – Cơ chế theo vũ khí

**Vũ khí chính (đánh thường, không hồi chiêu)**
| Nghề | Vũ khí | Cơ chế |
|---|---|---|
| Đấu sĩ | Kiếm đồng | Chém 3 nhịp (5.2.1), nhanh, vùng nón nhỏ |
| Đấu sĩ | Rìu xéo/Côn | Vừa đánh vừa bước tới: quét ngang, bổ chéo từ trên đầu, nhịp 3 nhún nhảy bổ cắm đất; dọn bầy, chậm hơn kiếm 10% |
| Đấu sĩ | Giáo | Đâm, nhanh, đường thẳng |
| Xạ tiễn | Cung | 1 mũi tên, nhanh, đường thẳng dài, xuyên tối đa 5 mục tiêu |
| Xạ tiễn | Nỏ | Loạt 5 mũi tên hình nón, không nổ, sát thương mỗi mũi nhỏ |
| Xạ tiễn | Phi châm | 3 phi châm liên tiếp, đường thẳng, sát thương lớn đơn mục tiêu |
| Pháp sư | Chuỗi cườm | Cast 0.5s (vẫn di chuyển được), luồng năng lượng XUYÊN mọi mục tiêu thẳng hàng |
| Pháp sư | Quạt lông | 3 quạt xoay quanh thân, bay tới địch gần nhất rồi về, trúng cả lượt đi và về; quạt về đến đâu phóng tiếp đến đó |
| Pháp sư | Gậy thần | Cast ngắn, 1 mục tiêu, đạn bay nhanh; dạng đạn theo hành (Kim mảnh kim loại, Mộc cầu độc, Thủy mảnh băng, Hỏa hỏa cầu, Thổ gai đá trồi dưới chân – chắc chắn trúng, sát thương nhỏ) |

#### 5.2.1 Đánh thường 3 nhịp (duyệt 2026-12-07; riêng Quạt lông KHÔNG theo luật này, giữ cơ chế ở bảng trên)
- Vòng nhịp 1 → 2 → 3 → về 1. Giữ nút thì tự đánh đủ vòng. Bấm tiếp trong vòng 1 giây kể từ lúc đánh xong nhịp trước thì nối nhịp, quá 1 giây thì về nhịp 1.
- Nhịp 3: hitbox rộng hơn 25%, sát thương hơn 25% (cung gỗ và mảnh ngọc tàn phiến: chỉ hơn 20%, HUY 2026-12-08), cả nhịp lâu hơn 15% (phần lâu hơn dồn vào lúc vận sức), tầm đánh giữ nguyên. Nhân vật dồn toàn thân vào đòn nhưng không bị dịch chỗ.
- Trụ chân khi ra đòn (kiểu Liên Minh Huyền Thoại, HUY chốt 2026-12-10): khi chém, giương cung bắn tên, tung chưởng ngọc hoặc dùng skill có thời gian ra đòn, nhân vật đứng trụ yên tại chỗ từ lúc bắt đầu vung/vận tới khi đòn phát ra xong nhịp đánh (chỉ ngoại lệ những vũ khí ghi rõ vừa di chuyển vừa cast như Chuỗi cườm). Nhả nút đánh hoặc qua điểm ra đòn là bước đi tiếp được ngay để né vòng cảnh báo.
- Đánh trượt, đổi mục tiêu, bị quái đánh trúng đều không mất nhịp.
- Trái / phải tính theo nhân vật. Số liệu: `src/data/combo.json`.

| Vũ khí | Nhịp 1 | Nhịp 2 | Nhịp 3 | Hitbox nhịp 3 |
|---|---|---|---|---|
| Đoản kiếm, Kiếm đồng | Kiếm từ trên vai trái chém chéo xuống phải, chân trái bổ tấn | Chân phải bước dài, kiếm từ vai phải phạt ngang sang trái | Bật xoay trọn một vòng, kiếm quét kín quanh thân rồi về thế thủ | Đoản kiếm: bằng đúng đường kiếm, nhịp 1, 2 góc 180° tầm 2,2 m, nhịp 3 góc 300° tầm 2,4 m (`combo.json`). Kiếm đồng: đo theo động tác khi làm |
| Rìu xéo/Côn (Côn chưa làm) | Bước tới, quét ngang từ phải sang trái | Đưa rìu lên quá đầu, chân trái bước dài, bổ chéo xuống bên phải | Thu rìu, nhún nhảy lên, bổ cắm đất, giữ gần nửa giây rồi rút | Chép từ bản mẫu của HUY (2026-12-25). Số liệu ở `combo.json`; tiến khoảng 3 m sau ba nhịp, dừng trước quái |
| Giáo | Thu giáo sát hông, chân trái phóng dài, đâm cả người thẳng sau mũi giáo | Rút giáo vòng ra sau, sụp thấp rồi quét 200° sát đất | Mượn đà quét bật khỏi đất, xoay trọn một vòng rồi lao xuống đâm xuyên | Bề ngang 1 → 1,25m |
| Cung gỗ, Cung | Rút tên sau vai, bước dài, mở ngực kéo căng rồi bắn | Trượt xuống tấn quỳ, cung nghiêng ngang bụng, bắn thấp | Bật xoay một vòng rút tên giữa không trung, đáp tấn rộng, giương hết cỡ rồi buông | Mũi tên to hơn 25%. Riêng cung gỗ: nhịp lâu hơn 60% (số tạm) |
| Nỏ | Loạt 5 mũi, cả người giật lùi, hạ nỏ kéo dây rồi nâng lên ngắm | Loạt 5 mũi ở tấn thấp, giật lùi, nạp lại | Ôm nỏ xoay trọn một vòng, dậm tấn bắn loạt nặng, bị hất trượt lùi | Góc 40° → 50°, vẫn 5 mũi, mỗi mũi to hơn 25% |
| Phi châm | Kim giấu bên vai trái, bước tới phất ngang mu bàn tay | Tay cao qua đầu quất xuống, tay trái thu về hông | Bật xoay, hai tay tung như hoa nở, đáp xuống một chân khuỵu | Châm to hơn 25% |
| Chuỗi cườm | Ôm cầu, ngồi về chân sau, bước tới đẩy một chưởng | Cuộn người sang trái, bước chân phải, phất tay áo mở cánh | Vớt khí từ đất, nâng chuỗi hạt qua đầu, thu về ngực rồi dậm bước đẩy song chưởng | Bề ngang 0,8 → 1m |
| Mảnh ngọc tàn phiến và mọi vũ khí ngọc sau này | Tay phải đẩy chưởng, ngọc bay theo lòng bàn tay | Thân cuộn sang bên kia, đẩy chưởng lần hai | Xoay người nâng ngọc qua đầu, hai tay cùng đẩy | Quả cầu sáng hơn, to hơn 25%, đuôi dài hơn |
| Gậy thần | Trượng từ sau hông phải vút lên trời gọi sao, bổ chéo sang trái đúng lúc sao rơi | Đổi chân, trượng từ sau hông trái vút lên, bổ chéo sang phải | Bật xoay một vòng vung trượng quanh thân, giơ trượng giữa không trung rồi giáng xuống | Đạn to hơn 25% |
| Gậy thần hành Thổ | Động tác như trên, gai đá trồi | Động tác như trên, gai đá trồi | Động tác như trên, gai đá lớn | Gai to hơn 25% (chỉ để nhìn, đòn luôn trúng 1 quái) |
| Song đao | Xoay lưng lấy đà, đao trái chém chéo từ cao xuống, đao phải văng ngược làm đối trọng | Soi gương nhịp 1, đao phải chém | Bật xoay hai vòng, thân ngả như con quay, lao tới trước rồi xoạc rộng vung hai đao | Vòng 1,9 m quanh người suốt quãng lao 3,4 m |
| Phi luân | Xoay trọn một vòng lấy đà rồi văng bánh xe ngang vai | Như nhịp 1 | Như nhịp 1 | Không đổi |
| Đàn | Ngả người lấy đà, bước dài gảy xuống | Xoay trọn vòng, gảy hất lên | Bật xoay người, đáp xuống gảy mạnh | Vùng tròn 3 m |

Quạt lông không theo luật 3 nhịp về sát thương, nhưng động tác vẫn luân phiên ba dáng: phất từ trái sang phải; quạt vòng qua đầu hắt từ phải sang trái; xoay trọn một vòng trên mũi chân.

**Vũ khí phụ (có hồi chiêu, mở ở Tụ Khí)**
| Nghề | Vũ khí | Cơ chế | Hồi chiêu |
|---|---|---|---|
| Đấu sĩ | Dao găm | Lao tới địch gần nhất trong 6 m, đâm 2 nhát (mỗi nhát 1,0 lần công; địch dưới 30% máu thì 1,5). Hạ được thì hồi chiêu còn 1s | 5s |
| Đấu sĩ | Khiên đồng | Giảm thẳng 40% sát thương nhận vào trong 4s, hết giờ khiên nổ 2,5 m: 1,0 lần công cộng một nửa phần đã đỡ (tối đa 3,0), đẩy lùi; trùm không bị đẩy | 12s |
| Đấu sĩ | Tù và | Kéo quái trong 14 m về sát mình, quái nhận thêm 25% sát thương trong 4s; tinh anh, trùm không bị kéo, nhận thêm 15% | 11s |
| Xạ tiễn | Phi tiễn | Lưới xa 10 m, hút mọi quái trong 10 m quanh mục tiêu vào giữa, 1,0 lần công, trói 2,5s; tinh anh không bị hút, trói giảm dần; trùm chậm 30% trong 3s | 9s |
| Xạ tiễn | Lôi châu | Ném 8 m, chạm địch thì nổ sớm, vùng 3 m, 2,6 lần công, hất văng 3,5 m (tinh anh nửa đường, trùm không) | 6s |
| Xạ tiễn | Áo tơi lá | Tàng hình 3s (cả trùm mất dấu), +30% tốc chạy, trả lại ngay 1 điểm lướt; đòn đầu khi hiện ra gấp đôi sát thương, nhân thẳng, không tính vào trần %. Tự dừng đánh thường cho tới khi chạm lại nút đánh | 14s |
| Pháp sư | Quả bầu | Hút quái trong 13 m về trước mặt, choáng 1s, 0,8 lần công; trong 1s xóa mọi vòng đòn từ xa của địch sắp giáng xuống trong vùng. Tinh anh, trùm không bị hút, choáng, vẫn trúng đòn | 10s |
| Pháp sư | Bùa | Phóng bùa 8 m theo joystick (không giữ thì về quái gần nhất), chặn trước tường. Bấm lại trong 4s thì đổi chỗ, hai đầu cùng nổ 2,5 m, 0,9 lần công; không bấm thì bùa tự nổ | 7s |
| Pháp sư | Hình nhân thế mạng | Bẫy vô hình dưới chân, tối đa 2, sống 15s, địch bước vào (kể cả tinh anh, trùm, quái bay) thì nổ 3 m, 2,8 lần công; quái đang lao vồ cắt ngang thì không nổ | 8s |

- Quả bầu triệu hồi linh thú theo hành (vong linh, đại thụ, băng hậu, hỏa phụng, tòa thành) tạm GÁC LẠI vì tốn tài nguyên; có thể dùng sau (ví dụ làm Tuyệt chiêu hoặc Ultimate) hoặc bỏ hẳn.

### 5.3 Phân loại kiểu ngắm (dùng cho mục 9 – Điều khiển)
Mỗi skill trong JSON phải có trường `aimType` thuộc 1 trong 4 loại:
- `self` – quanh thân, không cần ngắm (ví dụ Khiên đồng, Quả bầu, Tù và, Áo tơi lá).
- `direction` – theo hướng / đường thẳng / hình nón (ví dụ Giáo, Nỏ, Chuỗi cườm, Bùa).
- `area` – đặt vùng tại một điểm (ví dụ Lôi châu, Hình nhân thế mạng).
- `dash` – lao tới / dịch chuyển (ví dụ Dao găm).

### 5.4 Số liệu ban đầu
- Toàn bộ số liệu (tốc đánh, tầm, hệ số sát thương, hồi chiêu, thông số hiệu ứng hành) nằm trong docs/BangSkill.xlsx (các sheet Vũ khí chính, Vũ khí phụ, Hiệu ứng hành, Tuyệt chiêu, Nội tại, Ultimate, Thanh nộ). Ô vàng = chủ dự án còn phải điền.
- Mốc cân bằng: DPS đơn mục tiêu của đánh thường khoảng 100% công mỗi giây; vũ khí đánh đám (Nỏ, Chuỗi cườm) thấp hơn khi đánh đơn, vũ khí đơn mục tiêu (Phi châm) cao hơn một chút.
- Đây là số khởi điểm, chủ dự án sẽ cân lại sau khi chơi thử.

### 5.5 Quy tắc cân bằng (chi tiết ở sheet "Quy tắc cân bằng" trong docs/BangSkill.xlsx)
- Sát thương mỗi mục tiêu theo nhóm: Đơn 100% · Diện nhỏ (2–3) 60–70% · Diện lớn 35–50% · Toàn màn 20–30%. Đánh 1 con thì đơn mục tiêu thắng; từ 3 con trở lên thì diện rộng farm nhanh hơn.
- Ngoại lệ (HUY chốt 2026-12-08): đánh gần mạnh hơn đánh xa. Đoản kiếm 40%, Cung gỗ 22%, Mảnh ngọc tàn phiến 22% công mỗi đòn.
- Ngân sách theo hồi chiêu: 3s khoảng 150% công, 8s khoảng 300%, 20s khoảng 600–800%. Vận công cộng 20–30%.
- Sát thương theo thời gian bằng 130–150% đòn tức thì; skill có khống chế cứng giảm 30–50% sát thương.
- Mỗi skill chỉ mạnh tối đa 2 trong 4 mặt: Sát thương, Tầm, Diện tích, An toàn. Ngoại lệ: Ultimate (Ultimate đơn mục tiêu mạnh gấp 1.5–2 lần Ultimate diện rộng).
- Mỗi bộ skill phải có ít nhất 1 công cụ đánh đơn và 1 công cụ đánh đám.
- Vai trò theo hành, áp cho cả 3 nghề (Pháp sư thể hiện rõ nhất, Đấu sĩ và Xạ tiễn nhẹ hơn): Kim dồn đơn mục tiêu, bạo kích · Hỏa diện rộng, dọn quái · Mộc theo thời gian, sinh tồn · Thủy khống chế · Thổ phòng thủ.
- Thứ tự tính sát thương: Công x Hệ số skill → x (1 + tổng % tăng cùng nhóm) → x hệ số ngũ hành → x bạo kích → x (1 – giảm sát thương của mục tiêu). Hệ số giảm theo giáp / kháng phép = 100 / (100 + Giáp) (cách của Liên Minh Huyền Thoại). Bạo kích tối đa 60%. Tổng hệ số tăng sát thương có trần (xem 7.3).
- Thời gian hạ gục (dùng để cân máu quái): quái thường 2–4 đòn · tinh anh 8–15s · boss map 60–120s · boss cuối vùng 2–3 phút.
- Mỗi map trộn quái giáp dày (Pháp sư có lợi) và quái kháng phép cao (Đấu sĩ, Xạ tiễn có lợi); không có map nào một nghề gần như không qua được.
- Game chơi đơn (PvE). PvP để sau; khi làm PvP phải cân lại tàng hình và khống chế.

---

## 6. NGŨ HÀNH

- Sinh: Kim→Thủy→Mộc→Hỏa→Thổ→Kim.
- Khắc: Kim→Mộc→Thổ→Thủy→Hỏa→Kim.
- Trang bị so với mệnh nhân vật: đồ sinh mệnh +20%; đồng hành +10%; mệnh sinh đồ 0%; mệnh khắc đồ −10%; đồ khắc mệnh −20%.
- % trên áp vào CHỈ SỐ CHÍNH của món đồ (công, thủ, máu, tốc), KHÔNG áp vào chỉ số phụ.
- Sát thương: đòn khắc hành mục tiêu x1.3; bị mục tiêu khắc x0.7; còn lại x1.0.
- Skill mang hành nhân vật; đánh thường mang hành vũ khí chính.

---

## 7. TRANG BỊ

### 7.1 Ô trang bị (8 ô, món nào cũng có Máu, đồ rơi ngẫu nhiên)
- Mũ: công, thủ vật lý + phép.
- Áo, Quần: thủ vật lý + phép.
- Giáp tay: thủ, tốc đánh.
- Giáp chân: thủ, tốc chạy.
- Vũ khí chính, Vũ khí phụ: công, tốc đánh.
- Phi hành = LINH THÚ cưỡi bay lơ lửng: công, thủ, tốc chạy. Linh thú theo phẩm cấp: Phàm – chim Lạc nhỏ; Linh – hạc trắng; Huyền – gà chín cựa; Địa – ngựa chín hồng mao (đạp mây); Thiên – voi chín ngà (cưỡi mây); Tiên – rồng. Linh thú lớn (voi, rồng) cần model tối ưu cho điện thoại. Bẫy trong map là dạng cột (mục 2.4) nên Phi hành vẫn dính bẫy. Các kỹ năng lướt / dịch chuyển (Dao găm, Bùa) cũng không tránh được bẫy. (Luật với Mặt trống của Pháp sư: xem mục 5.2.)

### 7.2 Quy tắc
- "Công" là công vật lý HOẶC công phép tùy món. Hệ rơi đồ phải sinh đủ đồ hợp mọi ô trong bảng skill (ví dụ vũ khí cận chiến có công phép cho Đấu sĩ Thủy, vũ khí phép có công vật lý cho Pháp sư Kim).
- Chỉ số phụ ngẫu nhiên: bạo kích, sát thương bạo kích, giảm hồi chiêu, né, xuyên phòng, hút máu, kháng từng hành, MP tối đa, hồi MP.
- Phẩm cấp: Phàm, Linh, Huyền, Địa, Thiên, Tiên.
- Bonus bộ: 4/8 món cùng hành VÀ 4/8 món cùng bộ có tên (ví dụ "Thiên Hàng Hoàng Kim Giáp"), cộng dồn, có giới hạn tổng. Đa số bộ cố định 1 hành; vài bộ Hỗn Nguyên cần đủ 5 hành mới kích hoạt.
- Rèn (tên gọi theo làng nghề): Tôi luyện = cường hóa +1 đến +15; Khảm xà cừ = khảm linh ngọc; Phủ sơn mài = tẩy luyện chỉ số phụ; Phân giải; Gò đúc đồng = rèn đồ từ mảnh.

### 7.3 Chống lạm phát chỉ số và trang bị (tham khảo Liên Minh Huyền Thoại)
Số liệu dưới đây là số khởi điểm đã duyệt, cân lại khi chơi thử giai đoạn 2.
Nguyên tắc: chỉ số tăng TUYẾN TÍNH và chậm, sức mạnh đến từ lựa chọn (hành, bộ đồ, dòng phụ) chứ không từ con số phình to. EXP cần lên cấp tăng theo cấp số nhân nhưng chỉ số thì không.

**Ngân sách chỉ số Công khi mặc đủ đồ đúng cấp (khung để cân):**
| Cảnh giới | Công nhân vật | Máu Đấu sĩ | Máu Xạ tiễn / Pháp sư |
|---|---|---|---|
| Dẫn Linh | 20–60 | 300–900 | 220–650 |
| Tụ Khí | 60–120 | 900–1.700 | 650–1.200 |
| Ngưng Thần | 120–200 | 1.700–2.600 | 1.200–1.900 |
| Hóa Đạo | 200–300 | 2.600–3.600 | 1.900–2.600 |
| Chân Tiên | 300–450 | 3.600–5.000 | 2.600–3.600 |
- Hệ quả: đánh thường cuối game vài trăm đến khoảng 2.000; Ultimate tối đa khoảng 20.000. Không có số hàng triệu.
- Quái: máu tính ngược từ bảng "thời gian hạ gục" (mục 5.5), không tự tăng theo cấp số nhân.

**Phẩm cấp chỉ tăng vừa phải, chủ yếu thêm dòng phụ và hiệu ứng:**
| Phẩm | Chỉ số chính so với Phàm cùng cấp | Số dòng phụ | Tỷ lệ rơi (từ quái thường) |
|---|---|---|---|
| Phàm | 100% | 0 | 60% |
| Linh | 110% | 1 | 28% |
| Huyền | 120% | 2 | 9% |
| Địa | 130% | 3 | 2.5% |
| Thiên | 140% | 4 | 0.5% |
| Tiên | 150% | 4 + 1 hiệu ứng đặc biệt | Không rơi từ quái thường; chỉ từ boss cuối vùng (khoảng 3%) và kho báu ẩn (khoảng 1%) |
- Kho báu ẩn "chắc chắn có đồ hiếm" nghĩa là từ Huyền trở lên, không phải chắc chắn có Thiên / Tiên.
- Tỷ lệ rơi trang bị khi đánh theo bầy đông (90–110 quái/map): quái thường 3% mỗi con (giảm còn khoảng 1/3 so với lúc map 30–40 quái để tổng đồ nhặt mỗi map không lạm phát), thủ lĩnh bầy 15% mỗi con; ⚠ tiền đồng: quái thường 25% rơi 2–5 đồng, thủ lĩnh rơi 6–12 đồng.
- Vũ khí chính hiếm có Ultimate: chỉ rơi từ map 31, ở phẩm Địa trở lên.
- Phân giải và ghép mảnh không tạo ra được đồ Tiên.

**Rèn và cộng dồn có trần:**
- Tôi luyện +1 đến +15: mỗi cấp +3% chỉ số chính (tối đa +45%); từ +10 trở đi có thể thất bại (giữ nguyên cấp, mất nguyên liệu).
- Tổng % tăng từ bộ đồ + ngũ hành trang bị + tôi luyện + buff: tối đa +100%.
- Trần chỉ số phụ: bạo kích 60%, sát thương bạo kích 150% gốc (tối đa 200%), xuyên phòng 40%, hút máu 20% (nghề đánh xa nhận 70% hiệu quả), tốc đánh tối đa 3.0 lần/giây.
- Giảm hồi chiêu dùng công thức: Hồi chiêu thực = Hồi chiêu gốc x 100 / (100 + Điểm giảm hồi chiêu). Càng cộng càng ít tác dụng.

---

## 8. KINH TẾ, TRẤN VÀ NPC

- Tiền tệ: Tiền đồng (xu lỗ vuông), Linh ngọc.
- Trấn khởi đầu là LÀNG THÁT ĐOÀI (Nam Định), quê nhà của nhân vật chính: cổng làng, cây đa, giếng nước, sân đình. Hình ảnh và lời thoại làng đổi dần theo tiến độ cứu long mạch (đầu Hồi 1 giếng làng cạn khô vì cọc số 1 chặn mạch nguồn; hết tầng 10 giếng đầy nước mát trở lại; hết vùng 2 Lam về bến nước giữ Sổ Long Mạch; Hồi 4 cổng làng bị đốt xém; Hồi 5 dựng lại cổng).
- NPC:
  - Tàn hồn sư phụ (trong ngọc bội đeo trước ngực): dẫn truyện ngắn đầu/cuối map, điểm hóa truyền thừa khi vượt Thiên Kiếp và chọn Nghề (riêng map 36–40 khi ngọc bội bị cướp thì Lam dẫn đường thay).
  - Thợ rèn (người làng rèn Đa Sỹ): rèn, tôi luyện, khảm, phủ sơn mài.
  - Ông lang: đan dược, Đột phá đan (cảm hứng "Nam dược trị Nam nhân").
  - Bà hàng chợ phiên: đổi hàng theo phiên (theo ngày).
  - Ông thủ từ: giữ kho đồ.
  - Thầy địa lý: mượn mạch ngầm giếng cổ dịch chuyển tới các Huyệt Mê Trận (tầng) đã mở.
  - Lam (từ Hồi 2): cô lái đò nghe tiếng mạch nước, giữ Sổ Long Mạch để xem lại 50 huyệt cọc và các thẻ tre ký ức nhặt được.
  - Cụ Tiên Chỉ trước đình, giữ bảng hương ước: giao và trả nhiệm vụ.

### 8.1 Nhiệm vụ (HUY 2026-12-22)
- 4 đẳng cấp: Dễ, Thường, Khó, Thách thức. Mỗi đẳng cấp luôn có 1 việc đang chờ; giữ cùng lúc ⚠ tối đa 3 việc; đổi việc khác tốn ít tiền.
- 4 loại việc: giết đủ số quái, thu thập mảnh rơi theo tỉ lệ từ một loài, hạ thủ lĩnh, vượt tầng (Thách thức: không gục lần nào).
- Thưởng theo đẳng cấp và số tầng: tu vi, tiền, trang bị, Hồi Nguyên Đan, Mật ong rừng, Hộ Kiếp Đan, nguyên liệu Đột phá đan. Số liệu ở `src/data/quests.json`, ⚠ chưa chốt.

---

## 9. ĐIỀU KHIỂN CẢM ỨNG

### 9.1 Bố trí (màn hình ngang)
- Trái: joystick ảo (xuất hiện tại chỗ ngón tay chạm trong nửa trái màn hình).
- Phải: nút Đánh thường LỚN NHẤT ở góc dưới; Skill vũ khí phụ (từ Tụ Khí), Tuyệt chiêu (từ Ngưng Thần) xếp vòng cung quanh nút Đánh thường.
- Nút Ultimate có vòng thanh nộ bao quanh, CHỈ hiện khi cầm vũ khí chính hiếm.
- 1 nút nhỏ phía trên vòng cung: Bình MP (hiện từ Tụ Khí), có vòng hồi chiêu 20s.
- Nút chưa mở thì ẩn, không hiện ô khóa.
- Góc trên bên trái: thanh máu và thanh MP (MP hiện từ Tụ Khí).
- Trên đầu quái (HUY 2026-12-22): vòng tròn ngũ hành (cùng hình màn chọn hành) ở đầu thanh máu, tên quái ở dưới. Quái thường hiện khi đứng cách ⚠ 13 m, đang đánh nhau hoặc đã mất máu. Đứng sát nhau thì ẩn bớt tên, vẫn giữ vòng hành.
- Góc trên: minimap, la bàn thầy địa lý, đồng hồ đếm tới lúc boss cuồng nộ (15 phút), nút tạm dừng/menu.
- Mọi nút có vòng hồi chiêu và rung nhẹ (nếu máy hỗ trợ) khi bấm.

### 9.2 Cách ngắm: tự nhắm, chỉ cần chạm
- Mặc định mọi skill chỉ cần CHẠM. Mục tiêu = quái gần nhân vật nhất (tính cả quái phía sau). Không có quái trong tầm thì đánh theo hướng nhân vật đang quay.
- KHÔNG có khóa mục tiêu, KHÔNG ưu tiên tinh anh / boss: muốn đánh boss thì phải dọn quái con cản đường trước (chủ ý thiết kế).
- Cách tự nhắm theo loại skill:
  - Đánh thường, skill đường thẳng / hình nón (`direction`): bắn về phía mục tiêu.
  - Skill vùng (`area`, ví dụ Lôi châu, Ultimate vùng): đặt vào vị trí mục tiêu. Riêng Hình nhân thế mạng (bẫy): đặt ngay dưới chân nhân vật.
  - Dao găm (`dash`): lao vào mục tiêu. Bùa (`direction`): phóng theo hướng joystick đang giữ, không giữ thì về phía quái gần nhất; bấm lại để đổi chỗ.
  - Skill quanh thân (`self`): không cần ngắm.
- Đánh thường: giữ nút để đánh liên tục.
- Quái đang bị tự nhắm làm mục tiêu có vòng tròn trắng ngà dưới chân.
- Cảnh báo chiêu của quái và boss chia 3 tầng theo mức nguy hiểm (bỏ hoàn toàn mảng/viền màu tím dày gây rối mặt sàn đá cổ):
  - **Tầng 1 – Báo trên thân (`canh_bao_than`)**: dùng cho đòn cận chiến thường có hướng thân quái đã rõ (như Hổ xám vồ, cào). Không vẽ ô chữ nhật hay hình nón dưới đất, không dùng đốm flare lơ lửng; hổ thu thấp người nén lò xo, hai nhãn cầu 3D gắn trực tiếp vào hốc mắt xương `Head` rực sáng đỏ hổ phách (`depthTest: true` nên quay lưng tự khuất sau sọ) và 4 bàn chân bới sỏi đất 3D + bụi ngược về sau.
  - **Tầng 2 – Đất phồng rung sắp nứt (`canh_bao_dat_troi`)**: dùng cho chiêu nổ tại điểm từ dưới đất lên hoặc trên trời rơi xuống (như Tinh linh cây gọi rễ, Đồng Nhân mưa đồng). Tuyệt đối không có vòng tròn hay viền đứt nét bao quanh; tại chỗ sắp nổ, cụm mảng đất đá 3D phồng rộp lên, rung bần bật, sỏi đá nảy lăn tăn và khe nứt tối toác dần tự nhiên (kèm tàn đồng nóng rơi từ trên cao với hệ Hỏa).
  - **Tầng 3 – Viền rạn chu sa mảnh (`canh_bao_tron`, `canh_bao_duong`, `canh_bao_non`)**: chỉ dành cho đòn diện rộng sát thương lớn của Tinh anh và Boss. Viền chu sa – than hồng (`#d9381e`) mảnh 4–6 cm có bóng sơn đen tương phản, lòng trong suốt 95% giữ nguyên vân gạch đá, có sóng nhiệt mảnh quét từ gốc chạm mép đúng khoảnh khắc ra đòn.
- Đạn bám nhẹ mục tiêu (Cung, Phi châm, Gậy thần, Cung gỗ, Mảnh ngọc tàn phiến) để không trượt khi quái đang chạy. ⚠ Mức bám cân chỉnh khi chơi thử.
- Tường và tầm nhìn: chỉ tự nhắm quái NHÌN THẤY được (không bị tường chắn, không nằm trong mây mù chưa khám phá). Đạn, tia, sóng đường thẳng chạm tường thì dừng (riêng skill ghi "xuyên" chỉ xuyên quái, không xuyên tường). Cú lao, dịch chuyển (Dao găm, Bùa, Liệt Hỏa Xung, Ultimate Phù Đổng) chạm tường thì dừng tại tường. Skill vùng chỉ đặt được ở chỗ nhìn thấy.
- Ngắm thủ công là TÙY CHỌN trong Cài đặt, mặc định TẮT. Khi bật: giữ và kéo nút skill để chọn hướng / vị trí, thả tay để tung, kéo về giữa nút để hủy.
- Hệ quả cần lưu ý khi thiết kế boss: phòng boss nên có quái con để tạo áp lực dọn đường; vũ khí đơn mục tiêu (Phi châm) sẽ bắn vào quái con trước khi tới được boss.

### 9.3 Nút Lướt (HUY chốt 2026-12-24)
- Game CÓ nút Lướt: tích tối đa 2 lượt, mỗi lượt hồi 4,5 giây, hồi lần lượt. Số ở `src/data/player.json` mục `dash`.
- Vũ khí phụ vì vậy không còn phải gánh việc né đòn: thiết kế lại toàn bộ ở `docs/ThietKe_VuKhiPhu.md`, HUY duyệt 2026-12-24, đã làm vào game.
- Vòng cảnh báo chiêu của quái và boss vẫn hiện ít nhất 0.8s trước khi đánh, vùng cảnh báo đủ nhỏ để chạy bộ thoát được.

---

## 10. CỐT TRUYỆN

- Chi tiết từng map: `docs/CotTruyen_50Map.md` (HUY duyệt 2026-12-13, nâng cấp chi tiết 2026-12-16).
- Bối cảnh **"Cứu Rồng – Trận đè lên trận"**: Đất Việt là thân rồng đang ngủ. Ngàn năm trước Cao Biền đóng 50 cây cọc đồng đen pha sắt hàn từ Tản Viên xuống Cửu Long để hút máu rồng cầu bất tử; tổ sư tông môn không thể nhổ thẳng (sợ đứt mạch rồng) nên khắc đè đai đồng chim Lạc Đông Sơn lên 49 cọc để giam ngược hồn Cao Biền vào giấc ngủ của rồng, còn cọc tâm thứ 50 rèn thành **viên ngọc bội chưởng môn**. Mỗi cây cọc làm địa khí quanh danh thắng xoắn vặn thành một **Huyệt Mê Trận** (ảo cảnh mê cung đổi lối liên tục).
- Tên game **Lạc Hồng Diễn Ca**: con rồng dưới đất Việt là Lạc Long Quân hóa thân; 50 cọc làm khúc ca của đất nước đứt thành 50 đoạn, mỗi map nhổ một cọc là nối lại một khúc.
- Nhân vật chính là đệ tử cuối cùng sống sót sau đêm dư đảng tà phái đốt tông môn tìm cọc thứ 50, mang ngọc bội chứa tàn hồn sư phụ chạy về quê nhà **Làng Thát Đoài** (nơi giếng cổ đã cạn khô vì cọc số 1 ở Cúc Phương chặn mạch), rồi lần lượt đi nhổ từng cọc từ đầu tới đuôi rồng.
- 5 hồi theo cảnh giới: báo thù diệt môn và khơi lại mạch giếng quê nhà → gặp cô lái đò Lam và sư huynh Khải trên sông Hồng → sự thật "Trận đè lên trận" (nhổ cọc giúp rồng hồi sức nhưng cũng mở lồng cho Cao Biền mạnh dần) → bị Khải giật mất ngọc bội ở Hải Vân vì Cao Biền giam hồn mẹ và em gái anh trong vạc đồng tầng 49 → Khải tỉnh ngộ tử chiến giữ cửa ở tầng 48, người chơi phá lò cứu hồn gia đình anh ở tầng 49 rồi đối mặt Cao Biền và đập vỡ ngọc bội (cọc thứ 50) ở tầng 50.
- **Cây Cọc Trấn Yểm ở phòng Boss (map 1–49)**: Đinh đồng đen bát giác cao khoảng 2,8 m rạn chu sa đỏ âm ỉ theo nhịp tim rồng, ngang thân khóa vòng đai đồng vàng Đông Sơn khắc chim Lạc và số thứ tự 1–49 cùng 3 xích đồng ghim sàn, phần chân cọc biến đổi theo Ngũ Hành của tầng; dải vân rồng dưới sàn xám tro khi cọc còn cắm. Khi hạ Boss (Đồng Nhân Hộ Cọc giữ các tầng vùng 1; đỉnh tầng 10 theo thiết kế là Xương Cuồng / Mộc Tinh), trong 2,6 giây chờ mở cổng: đai Đông Sơn bừng sáng giật đứt xích, cọc trồi bật lên nứt vỡ tan biến, thắp sáng dải vân rồng màu vàng kim dẫn vào cổng sang tầng sau. Riêng tầng 50 chỉ có bệ hố cọc trống rỗng.
- Thiên kiếp: Lôi Công hiện giữa mây, mặt trống đồng Đông Sơn khổng lồ nghiêng trong mây giông trên trời.

### 10.1 Quy tắc văn hóa (bắt buộc)
- Người Việt trong game mặc trang phục, ở kiến trúc Việt (có thể pha nhiều thời kỳ: nhà sàn, đình làng, chùa, áo giao lĩnh, áo tứ thân...). Không mặc đạo bào, mũ quan kiểu Trung cho nhân vật Việt.
- Quái, boss có gốc ngoại lai (Chu Tước, cương thi, Cao Biền) được dùng theo quyết định của chủ dự án, thể hiện đúng vai phe địch.
- Các vị đang được thờ cúng (Hùng Vương, Lạc Long Quân, Âu Cơ, Thánh Gióng, Sơn Tinh, Chử Đồng Tử, An Dương Vương, Mẫu Liễu Hạnh, Kim Quy...) chỉ làm phe thiện: thỉnh thần, dẫn truyện, NPC. KHÔNG làm boss, KHÔNG chế giễu.
- Núi Bà Đen chỉ là bối cảnh map; không biến vị thần được thờ ở đó thành quái.
- Cao Biền là nhân vật lịch sử có thật; trong game dùng theo hình tượng truyền thuyết dân gian (thầy phong thủy trấn yểm long mạch), không gắn với sự kiện chính trị hiện đại.
- Thiên Linh Cái: thể hiện dạng oán linh, hồn quỷ bị luyện; KHÔNG vẽ hình ảnh thai nhi, hài cốt trẻ em.
- Cương thi, oan hồn: giữ mức kinh dị nhẹ, không máu me chi tiết.
- Kể bằng hội thoại ngắn đầu/cuối map và ghi chép trong kho báu. Không có cutscene dài, trừ phim mở đầu (HUY 2026-12-22, `docs/KichBan_MoDau.md`), luôn có nút Bỏ qua.

---

## 11. VFX, ÂM THANH, ASSET

### 11.1 Bảng màu theo hành
- Kim: vàng trắng, kiếm khí, hoa văn trống đồng.
- Mộc: xanh ngọc, lá, dây leo.
- Thủy: lam, nước, sóng (băng chỉ dùng như hiệu ứng phép, không làm bối cảnh map).
- Hỏa: đỏ cam, lửa, Hỏa ấn.
- Thổ: vàng đất, đá vỡ.

### 11.2 Quy chuẩn mỗi chiêu
- 3 nhịp: tụ lực → bùng nổ → tan biến.
- Nhiều lớp: lõi, bloom, tia, khói, dấu trên đất.
- Cảm giác đòn: rung màn hình, khựng hình (hit-stop) khi trúng, số sát thương bật lên (đánh thường vật lý màu vàng kim, phép màu tím nhạt, chí mạng giữ màu và to hơn; độc Mộc xanh, Hỏa ấn cam), quái chớp trắng khi trúng.
- Kỹ thuật: bloom, trail, dissolve, shader phù văn, GPU particles.
- DÙNG CHUNG KHỐI HIỆU ỨNG: hiệu ứng được ghép từ các khối dùng chung, chỉ đổi màu, kích thước, số lượng. Ví dụ: sóng chấn đất (Rìu xéo, Địa Chấn Quyền, Ultimate Tản Viên); mưa tên (Hỏa Vũ Tiễn, Ultimate Liên Châu); vệt chém (mọi vũ khí cận chiến); vòng nổ tròn (Lôi châu, Mặt trống, Hỏa ấn). AI VFX làm khối trước, hiệu ứng riêng sau.

### 11.2.1 Rìu xéo, Giáo, Chuỗi hạt cườm (Claude làm, 2026-12-22)
- Hoạt ảnh không dùng clip mà dựng theo bảng tư thế trong `src/render/vo_thuat.js`: hông đi trước, chân bước thật, tay luôn bám cán. Đã đo: hai tay lệch cán không quá 2 cm trong mọi khung hình.
- Rìu: xem 11.2.4 (bản mặt trời Đông Sơn ở nhịp 3 đã bỏ).
- Giáo: mũi khí xoáy ba dải; nhịp 3 xoay trên không rồi đâm xuống (chim đã bỏ, mục 11.2.2).
- Chuỗi hạt cườm: khí tụ thành xoáy sáng trước lòng bàn tay, chuỗi hạt mã não xoắn quanh luồng sáng 10 m rồi đứt dây văng ra; nhịp 3 có xoáy lớn dưới chân, hai chuỗi hạt xoắn đôi (mặt trống đồng đã bỏ, theo luật 11.2.2).
- Đủ 5 hành, đủ 3 mức đồ họa. Ảnh: `docs/anh-chup/vfx_riu_giao.jpg`, `docs/anh-chup/vfx_chuoi_cuom.jpg`.

### 11.2.2 Song đao, Phi luân, Đàn (Claude làm theo yêu cầu HUY, 2026-12-24)
- Dáng đứng, chạy, đánh ở `src/render/bien_dao.js` và `src/render/weapons/bo_vo.js` (xem 11.2.3); tay bám vũ khí tính bằng `src/render/tay_nam.js`. Đàn làm theo clip HUY gửi.
- **Đánh thường không đưa Chim Lạc, mặt trống vào (HUY, 2026-12-24).** Hiệu ứng hiện tại theo mục 11.2.4.
- Song đao: hai nhát trăng khuyết nghiêng ngược nhau, nhịp 3 vành đao xoáy theo đường lao. Phi luân: bánh xe lưỡi trăng bay vòng cung, chạm con nào cắt một nhát quanh con đó (đường tính trúng đòn vẫn thẳng như cũ). Đàn: dây sáng và ba lưỡi trăng thiên thanh phóng ra, nhịp 3 vòng sóng lớn trên đám quái. Giáo: mũi thương khí, một vòng quét rộng, nhịp 3 xoay trên không rồi đâm xuống.
- Quái trúng đòn chỉ ửng nhẹ 0,16 giây, không đổi thành khối màu đặc.
- Đàn trong trận dùng model đàn tranh thật (`src/render/dan_nhat_di.js`), thu còn 1,07 m. HUY chọn cách cầm ngày 2026-12-25: ôm chéo trước người, tay trái nắm mép dưới, đầu đàn chếch qua vai trái, tay phải gảy. Nhịp 1 gảy rồi văng tay ra ngoài, nhịp 2 xoay một vòng rồi gảy hất lên, nhịp 3 nhảy xoay rồi vuốt dọc dây từ đầu đàn xuống đuôi đàn. Ảnh: `docs/anh-chup/dang_dan_tranh.jpg`.

### 11.2.3 Động tác 15 vũ khí và hiệu ứng Gậy thần (Claude làm lại theo yêu cầu HUY, 2026-12-25)
- **Động tác mọi vũ khí** (đứng thủ, đứng nghỉ, chạy, ba nhịp đánh) nằm chung một bảng `src/render/bien_dao.js` (riêng ba nhịp đánh của Kiếm và Đoản kiếm dùng clip người thật như bản cũ, xem 11.2.4), máy tính ở `src/render/vo_thuat.js`. Muốn chỉnh dáng nào thì sửa bảng, không sửa máy tính.
- Nguyên tắc: hông đi trước, vai theo sau, vũ khí đi cuối; chân bước thật và bàn chân đứng yên lúc chạm đất; nhịp nào cũng kết thúc giữa một động tác đang chảy để nhịp sau nối vào; nhịp 3 có bật nhảy hoặc xoay trọn vòng.
- Đã đo cả Nam lẫn Nữ, đủ 15 món: cổ tay gập không quá 45°, tay không rời vũ khí, không có quãng đứng đơ giữa hai nhịp. Thời điểm trúng đòn, tốc độ đánh, sát thương KHÔNG đổi.
- **Gậy thần**: khối chung `src/vfx/effects/_khoi/thien_phat.js`. Mũi thương ánh sáng từ trời cắm xéo xuống, chạm đất nổ khối lớn, nứt đất, mọc vành tinh thể; Thổ là chùm gai đá trồi lên dưới chân quái. Nhịp 3 có ba mũi. Không chim, không mặt trống.
- Ảnh: `docs/anh-chup/dong_tac_can_canh.jpg`, `docs/anh-chup/danh_thuong_15_mon.jpg`.

### 11.2.4 Hiệu ứng đánh thường đậm nét, động tác Rìu và Song đao (Claude làm lại theo yêu cầu HUY, 2026-12-25)
- HUY chê: rìu xấu; dáng cầm song đao không có vẻ nam tử; kiếm cũ đẹp, kiếm mới xấu; toàn bộ hiệu ứng nhạt nhòa, không có điểm nhấn.
- **Kiếm và Đoản kiếm: giữ động tác CŨ** (clip người thật). Không làm lại hai món này nếu HUY không yêu cầu.
- **Rìu**: ba nhịp chép thẳng từ bản mẫu của HUY (`src/data/dong_tac/ds_rx.json`, `src/render/dong_tac_mau.js`). Nhịp 1 quét ngang, nhịp 2 bổ chéo từ trên đầu xuống phải, nhịp 3 nhún nhảy bổ cắm đất. Nhân vật tiến theo bàn chân thật, đây là ngoại lệ của luật đứng yên khi đánh. Thế thủ chân mở rộng, rìu hạ bên hông.
- **Song đao**: thế thủ tấn rộng, đao phải giơ ngang tai, đao trái chĩa trước; đứng nghỉ hai tay buông, mũi đao xuống đất; chạy hai đao kéo xuôi sau hông.
- **Luật hiệu ứng đánh thường**: mỗi nhịp có đúng MỘT điểm nhấn (nhát chém to bản hoặc khối nổ có lõi trắng), màu đậm đặc của hành, viền tối cho nổi khối; nhịp 3 lớn hơn hẳn hai nhịp đầu; chớp nhanh rồi tắt gọn. Khối chung: `_khoi/dam_net.js` (nhát chém, khối nổ, mũi tên khí, vòng đất), `_khoi/don_chem.js`, `_khoi/don_bay.js`.
- CẤM ở đánh thường: Chim Lạc, mặt trống, mặt trời Đông Sơn, vân ô tổ ong (nhìn như mai rùa), vòng xám mảnh, chớp trắng xóa cả vùng.
- Chất khối nổ theo hành: Kim nét cọ sắc, Mộc nét cọ có lá, Thủy tia nước toé, Hỏa ngọn lửa, Thổ mảng đá vát.
- Đủ 5 hành, đủ 3 mức đồ họa. Thời điểm trúng đòn, tốc độ đánh, sát thương KHÔNG đổi. Ảnh: `docs/anh-chup/danh_thuong_15_mon.jpg`, `docs/anh-chup/dang_riu_song_dao.jpg`.

### 11.3 Asset 3D và animation
- Giai đoạn 1: nhân vật, quái dùng model low-poly miễn phí bản quyền CC0 (ví dụ Quaternius, Kenney) hoặc tự dựng bằng khối hình học. Map dựng từ khối module (tường, sàn, cột) có texture đơn giản. Asset miễn phí phần lớn mang phong cách châu Á chung chung: phải tự làm texture hoa văn Việt và chỉnh trang phục cho đúng mục 10.1.
- Animation: lấy từ bộ asset trên hoặc Mixamo.
- VFX: tự làm bằng shader và particle, không dùng ảnh động có bản quyền.
- Mọi asset bên ngoài phải ghi nguồn và giấy phép vào file `public/assets/CREDITS.md`.

### 11.4 Âm thanh
- Tối thiểu giai đoạn 1: tiếng đánh trúng, tiếng từng skill (tụ lực + nổ), tiếng quái chết, tiếng boss, 1 nhạc nền map, 1 nhạc boss, tiếng nút giao diện.
- Nguồn: âm thanh CC0 (ví dụ Kenney, Freesound loại CC0) hoặc tạo bằng code. Nhạc dân tộc tìm nguồn CC0; chưa có thì bản thử tạm bỏ nhạc nền.
- Chất Việt: đàn bầu, sáo trúc cho nhạc làng; cồng chiêng khi boss xuất hiện; trống đồng trong thiên kiếp. Giai điệu ngũ cung.

### 11.6 Giao diện (UI)
- Màu sơn mài: đỏ son, đen, vàng kim. Khung viền hoa văn trống đồng.
- Tiêu đề dùng thư pháp chữ Quốc ngữ; chữ thường dùng font dễ đọc, hỗ trợ đủ dấu tiếng Việt.
- Màn hình chờ: tranh phong cách Đông Hồ kèm 1 câu tục ngữ / ca dao.
- Có nút tắt nhạc / tắt hiệu ứng âm riêng.

### 11.5 Giao diện VFX (hợp đồng giữa AI chính và AI VFX)

**Phần AI chính làm sẵn (giai đoạn 1):**
- `src/vfx/VfxManager.js`: quản lý vòng đời hiệu ứng, pool đối tượng, giới hạn hạt toàn cục, bloom, rung màn hình, hit-stop.
- Hiệu ứng tạm cho mọi `vfxId`: khối hình/hạt đơn giản đúng màu hành, đúng thời gian 3 nhịp. Nhờ vậy game chạy được trước khi có VFX thật.
- Trang thử VFX `vfx-lab.html`: chọn hiệu ứng trong danh sách, bấm để phát, đổi hành, đổi mức đồ họa, xem FPS và số hạt. Mở được trên điện thoại. Đây là chỗ AI VFX thử hiệu ứng mà không cần chơi game.

**Mỗi hiệu ứng là 1 file** `src/vfx/effects/<vfxId>.js`, xuất ra đúng dạng:

```js
export default {
  id: 'kim_tandu_skill1',          // trùng vfxId trong skill JSON
  budget: { low: 150, mid: 400, high: 1000 }, // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette,
    //         origin, direction, targetPoint, radius, timing:{charge,burst,fade} }
    // trả về đối tượng hiệu ứng:
    return {
      update(dt) {},               // gọi mỗi khung hình
      onPhase(phase) {},           // 'charge' | 'burst' | 'fade'
      isDone() { return false; },
      dispose() {}                 // giải phóng hết tài nguyên GPU
    };
  }
};
```

**Quy tắc cho AI VFX:**
- Không sửa file ngoài `src/vfx/effects/` và `src/vfx/shaders/`.
- Được import thêm đúng 1 file ngoài hai thư mục đó: `src/render/mon_phu.js` (lấy model 3D thật của vũ khí phụ, chỉ đọc).
- Không tự tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian 3 nhịp lấy từ `ctx.timing` (do skill JSON quy định), không viết cứng.
- Màu lấy từ `ctx.palette` (bảng màu hành, mục 11.1).
- Rung màn hình, hit-stop, bloom do VfxManager làm; hiệu ứng chỉ khai báo cường độ nếu cần (ví dụ trả về `shake: 0.3` trong onPhase 'burst').
- Không vượt `budget` theo mức đồ họa; mức Thấp phải trông vẫn đẹp, chỉ ít hạt hơn.
- Dùng lại geometry/material/texture, không tạo mới mỗi lần phát.
- Không dùng thư viện ngoài ngoài Three.js khi chưa được duyệt.
- Hiệu ứng DUY TRÌ (phá giáp, kết giới, hào quang...): nhịp `burst` lặp liên tục; VfxManager có thể kéo dài nhịp này (ví dụ làm mới thời gian) rồi mới gọi `onPhase('fade')`. Hiệu ứng không tự chuyển sang `fade`.
- Hiệu ứng BÁM theo quái / nhân vật: `ctx.origin` được VfxManager cập nhật mỗi khung hình; hiệu ứng đọc lại `ctx.origin` trong `update()`.
- Trường `ctx` bổ sung: `angle` (góc nón, độ), `range` (tầm / chiều dài, m), `swing` (chiều chém: 1 hoặc -1). Hiệu ứng không dùng thì bỏ qua.
- Khối hiệu ứng dùng chung để ở `src/vfx/effects/_khoi/` (tên bắt đầu bằng `_`, không phải vfxId).
- Danh sách vfxId giai đoạn 1 (đơn hàng VFX): `docs/DonHangVFX_GD1.md`.

**Trong skill JSON**, mỗi skill có trường `vfxId` và `timing` (ms cho charge, burst, fade). Đòn của quái và boss cũng theo cùng giao diện (ví dụ `vfxId: 'boss1_warning_circle'`).

---

## 12. KỸ THUẬT VÀ HIỆU NĂNG

### 12.1 Stack
- Three.js + Vite + JavaScript (ES modules).
- Lưu game: localStorage, có trường `saveVersion` và hàm chuyển đổi save cũ sang mới. Thiết kế sẵn để sau này thêm Firebase.
- Đưa lên mạng: GitHub Pages (dùng tài khoản GitHub sẵn có), để chủ dự án mở bằng link trên điện thoại. Khi cần lưu game online mới thêm Firebase.

### 12.2 Cấu trúc code
- Module tách riêng: render, vfx, combat, skills, items, map, ai, ui, input, audio, save.
- Thư mục `src/vfx/effects/` và `src/vfx/shaders/` thuộc AI VFX (xem mục 0 và 11.5).
- Toàn bộ dữ liệu (skill, đồ, bộ đồ, quái, map, thoại, cân bằng) để trong JSON.

### 12.3 Mục tiêu hiệu năng
- Máy kiểm tra chuẩn: iPhone 13 Pro Max (iOS, trình duyệt Safari). Lưu ý: Safari trên iPhone không cho trang web tự khóa màn hình ngang và không hỗ trợ rung; game hiện màn hình nhắc "xoay ngang điện thoại" khi đang cầm dọc, và bỏ qua rung trên iPhone.
- 3 mức đồ họa, có chế độ tự chọn mức theo máy:
  - Thấp: 30 FPS ổn định, không bloom, render scale 0.55, vẽ 60% cây cỏ, giới hạn hạt thấp.
  - Trung: 60 FPS, bloom ở 1/2 độ phân giải, giới hạn hạt trung bình.
  - Cao: dành cho máy mạnh, đầy đủ hiệu ứng.
- Kỹ thuật bắt buộc: model đơn giản, instancing, pool đối tượng (không tạo/xóa liên tục), giới hạn số hạt toàn cục, tắt vật thể ngoài camera.
- Có bộ đếm FPS bật/tắt được trong menu.

---

## 12.5 ĐỂ SAU (không làm trước bản phát hành đầu tiên)
- Sự kiện theo lễ Tết thật (Nguyên Đán, Đoan Ngọ, Rằm tháng Bảy, Trung thu).
- Hoạt động phụ ở làng: đấu vật, kéo co, ném còn, thả diều.
- Quái dân gian bổ sung: ma trành đi cùng hổ tinh, ma xó, ma rừng, quỷ nhập tràng, thủy quái hồ Ba Bể, rắn thần.
- Món ăn làm vật phẩm hỗ trợ: bánh chưng, bánh giầy, bánh trôi, rượu cần, cơm nắm muối vừng.
- Trang phục: áo tứ thân, nón quai thao, nón lá, khăn mỏ quạ, giáp trụ Đại Việt.
- Bộ trang bị có tên Việt: Bộ Bạch Đằng, Bộ Chi Lăng, Bộ Đông Sơn, Bộ Lạc Việt, Bộ Ngũ Sắc (bộ 5 hành).
- Thêm loại câu đố trận pháp ngoài loại đầu tiên.
- Quy tắc: muốn đưa mục nào vào thì chủ dự án duyệt và cập nhật GDD trước.

---

## 13. KẾ HOẠCH GIAI ĐOẠN VÀ ĐỊNH NGHĨA "XONG"

### Giai đoạn 0 – Thiết kế (chưa code)
Kết quả nộp:
- Cấu trúc thư mục.
- Định dạng các file JSON (có ví dụ mẫu 1 skill, 1 món đồ, 1 quái, 1 map, 1 đoạn thoại).
- Chuyển bảng skill vũ khí (mục 5, file Excel của chủ dự án) sang JSON: mỗi skill có aimType, cast, hồi chiêu, loại sát thương, mô tả VFX 3 nhịp. Liệt kê chỗ nào trong bảng còn thiếu số liệu.
- Bảng mô phỏng cân bằng EXP 50 cấp.
- Danh sách mọi mục ⚠ ĐỀ XUẤT cần chủ dự án quyết.
- Danh sách `vfxId` cần cho giai đoạn 1, mỗi cái có mô tả 3 nhịp, aimType, timing. Danh sách này là "đơn đặt hàng" gửi cho AI VFX.
- Kế hoạch chi tiết giai đoạn 1, tách rõ việc của AI chính và việc của AI VFX.
XONG khi: chủ dự án duyệt tất cả mục trên.

### Giai đoạn 1 – Bản thử
Phạm vi: Tán tu hành Kim, đoản kiếm, 1 map mê cung, 2 loại quái thường, 1 tinh anh, 1 boss, không có trấn, không có trang bị.
Thứ tự làm:
1. AI chính: khung game + VfxManager + hiệu ứng tạm + trang vfx-lab.html.
2. AI VFX: làm hiệu ứng thật theo danh sách vfxId, thử trên vfx-lab.html.
3. AI chính: ghép hiệu ứng thật vào game, đo FPS, sửa lỗi ghép nối.
XONG khi đạt TẤT CẢ:
- Mở được bằng link trên điện thoại, khóa màn hình ngang.
- Joystick + đủ nút theo mục 9, ngắm kéo-thả hoạt động.
- Đánh thường đoản kiếm của Tán tu, hành Kim (hiệu ứng phá giáp, tỷ lệ kích hoạt 20%), đủ 3 nhịp VFX và đủ lớp theo mục 11.2.
- Hit-stop, rung màn hình, số sát thương, âm thanh đánh trúng.
- Map sinh theo seed, có mây mù che, minimap, la bàn thầy địa lý, ít nhất 1 bẫy.
- Tinh anh có 1 thuộc tính ngẫu nhiên, rơi ấn triện, mở phòng boss.
- Boss 2 giai đoạn, giai đoạn 2 đổi hành, có chiêu cảnh báo trên đất.
- Chết thì chơi lại map đúng quy tắc mục 2.3.
- Mức đồ họa Trung đạt 60 FPS (hoặc mức Thấp đạt 30 FPS) trên máy kiểm tra chuẩn khi đánh nhau với 15 quái cùng lúc.
- Có lưu game cơ bản (vị trí map, tiến độ map).
- Mọi vfxId của giai đoạn 1 đã có hiệu ứng thật, chạy đúng giao diện 11.5, phát được riêng trên vfx-lab.html.

### Giai đoạn 2
Hệ trang bị + ngũ hành + rơi đồ + rèn cơ bản + trấn và NPC cơ bản. Tiêu chí XONG sẽ chốt khi xong giai đoạn 1.

### Giai đoạn 3
Map 1–10 đầy đủ + thiên kiếp lên Tụ Khí + chọn nghề + đủ đánh thường và vũ khí phụ của 3 nghề. Tiêu chí XONG sẽ chốt khi xong giai đoạn 2.

### Giai đoạn 4
Đủ 5 hành x 3 nghề, rồi đổ nội dung map 11–50. Tiêu chí XONG sẽ chốt khi xong giai đoạn 3.

### Mẫu báo cáo sau mỗi bước
1. Đã xong: liệt kê theo tiêu chí XONG, đánh dấu đạt / chưa đạt.
2. Ảnh chụp màn hình (hoặc GIF) các phần chính.
3. FPS đo được.
4. Cách tự chạy thử: từng bước, copy-paste được.
5. Cần chủ dự án quyết: dạng câu hỏi lựa chọn, có phương án đề xuất.
6. Lỗi đã biết / việc còn nợ.

---

## 14. NHẬT KÝ QUYẾT ĐỊNH

| Ngày | Mục | Quyết định |
|---|---|---|
| 2026-12-03 | 4, 5 | Bỏ bảng skill theo hành cũ. Skill gắn theo vũ khí, cấu trúc 2 lớp (cơ chế theo vũ khí + hiệu ứng theo hành) |
| 2026-12-03 | 4.3 | Chốt danh sách vũ khí mới; bỏ rìu, đại kiếm, ám khí, phi kiếm, kính, chuông; phù chú chuyển sang vũ khí phụ Pháp sư |
| 2026-12-03 | 4.4 | Mốc mở: Luyện Khí đánh thường + vũ khí phụ; Trúc Cơ chọn nghề; Kim Đan tuyệt chiêu; Nguyên Anh Ultimate. Giữ nội tại |
| 2026-12-03 | 4.5 | Ultimate chỉ có ở vũ khí chính hiếm (rơi từ map 31), dùng thanh nộ; không có vũ khí hiếm thì ẩn thanh nộ |
| 2026-12-03 | 4.2, 4.4 | Tán tu chỉ có vũ khí chính (1 skill đánh thường). Vũ khí phụ mở ở Trúc Cơ. Nội tại có sẵn từ đầu |
| 2026-12-03 | 5.1 | Chốt Kim, Mộc, Thủy, Thổ; tỷ lệ kích hoạt 20% / 100%; miễn nhiễm; boss, tinh anh giảm 50% khống chế. Hỏa chờ duyệt |
| 2026-12-03 | 5.1 | Hỏa chốt Hỏa ấn |
| 2026-12-03 | 9 | Bỏ hẳn nút Lướt |
| 2026-12-03 | 4.4 | Nội tại gắn theo hành (sửa lại, trước ghi nhầm theo nghề) |
| 2026-12-03 | 4.3, 5.2 | Mỗi nghề thêm 1 vũ khí phụ: Đấu sĩ Tù và (farm), Xạ tiễn Áo choàng (phòng thủ), Pháp sư Trận bàn (bẫy) |
| 2026-12-03 | 7.1 | Phi hành loại bay qua được bẫy rập trong map; lướt / dịch chuyển không qua được |
| 2026-12-03 | 1, 10 | Đổi sang hướng A – Tiên hiệp Việt: giữ hệ thống, thay bối cảnh và văn hóa sang Việt Nam |
| 2026-12-03 | 5.2 | Trận bàn: kẻ địch bay không vượt qua; lướt cắt ngang thì qua, dừng trong bẫy thì kích nổ |
| 2026-12-03 | 1 | Thời kỳ làm nền: Văn Lang – Âu Lạc |
| 2026-12-03 | 2.1 | Chốt bối cảnh 5 hành và boss tiêu biểu theo truyền thuyết Việt |
| 2026-12-03 | 2.4, 7.1 | Bẫy map đổi thành dạng cột (lửa, băng, lôi điện...), Phi hành vẫn dính; mặt đất hiện rõ, thân cột trong suốt |
| 2026-12-03 | 4.3 | Việt hóa tên vũ khí: Kiếm → Kiếm đồng; Đại đao/Bổng → Rìu xéo/Côn; Thương/Kích → Giáo; Chủy thủ → Dao găm; Khiên → Khiên đồng; Phích lịch châu → Lôi châu; Áo choàng → Áo tơi lá; Niệm châu → Chuỗi cườm; Phiến → Quạt lông; Pháp trượng → Gậy thần; Hồ lô → Quả bầu; Phù chú → Bùa; Trận bàn → Mặt trống |
| 2026-12-03 | 1, 10.1 | Bỏ giới hạn Văn Lang – Âu Lạc: bối cảnh xuyên suốt lịch sử và truyền thuyết Việt, được pha trộn thời kỳ |
| 2026-12-03 | 3 | Đổi tên cảnh giới: Luyện Khí → Dẫn Linh; Trúc Cơ → Tụ Khí; Kim Đan → Ngưng Thần; Nguyên Anh → Hóa Đạo; Hóa Thần → Chân Tiên |
| 2026-12-03 | 2.1, 2.5, 2.6 | Mỗi cảnh giới là 1 vùng địa lý, có quái, boss, đan dược riêng. Lấy Chu Tước Nam Phương, cương thi, Thiên Linh Cái, núi Bà Đen, Cao Biền; bỏ Sơn Thần nổi giận, Pác Bó. Lôi Công chỉ xuất hiện trong thiên kiếp |
| 2026-12-03 | 4.5, 7.1 | Ultimate vũ khí hiếm theo chủ đề thỉnh thần; Phi hành là linh thú |
| 2026-12-03 | 2, 7, 8, 11 | Việt hóa: trấn thành làng Việt, làng khởi đầu là Thát Đoài (Nam Định); NPC (thợ rèn làng Đa Sỹ, ông lang, bà hàng chợ phiên, ông thủ từ, thầy địa lý, bảng hương ước); tiền đồng, linh ngọc; ấn triện, la bàn thầy địa lý, mây mù, kho báu; tên rèn theo làng nghề; câu đố trận pháp Việt; nhạc và UI Việt |
| 2026-12-03 | 12.5 | Sự kiện lễ Tết, hoạt động phụ ở làng và các chi tiết thêm để sau bản phát hành đầu tiên |
| 2026-12-04 | 2.6 | Bình có giới hạn: HP 25%, MP 20% cố định; mang tối đa 5 bình mỗi loại, tinh anh rơi thêm; vùng sau thêm hồi dần / giải hiệu ứng |
| 2026-12-04 | 4.6 | Cân lại toàn bộ MP: hồi trong giao tranh thấp hơn, ngoài giao tranh x5, hệ số chi phí 1 / 1.4 / 1.8 / 2.2, chi phí từng skill chỉnh lại; mục tiêu cạn MP 40–60s khi xả liên tục; Linh lực hộ thể 1 MP đỡ 3 sát thương, tắt dưới 25% MP |
| 2026-12-04 | 2.6, 4.6, 9.1 | Bỏ hồi MP theo đòn đánh thường; tách 2 nút Bình HP và Bình MP, hồi chiêu 20s mỗi nút, hồi 20% đến 35% theo vùng |
| 2026-12-04 | 4.6 | MP dùng con số cụ thể: MP tối đa và hồi MP tăng tuyến tính theo cấp; chi phí skill cố định theo cảnh giới; thêm dòng MP trên trang bị |
| 2026-12-04 | 4.6 | Thêm MP cho cả game: vũ khí phụ, tuyệt chiêu tốn MP; đánh thường, Ultimate không tốn; bình hồi phục hồi cả máu và MP |
| 2026-12-04 | 4.4 | Đặc tính nghề: Đấu sĩ hút máu 2%; Pháp sư đổi thành Linh lực hộ thể (sát thương trừ vào MP 1% đến 10% theo cảnh giới) |
| 2026-12-04 | 9.2 | Luật tường và tầm nhìn: chỉ nhắm quái nhìn thấy; đạn, lao chạm tường thì dừng |
| 2026-12-04 | 4.5 | Nộ khi đánh trúng tính theo mỗi lần đánh, không theo số con |
| 2026-12-04 | 5.2 | Quả bầu thêm choáng 1s và 30% sát thương; Áo tơi lá tự dừng đánh thường; Phi tiễn giữ nhắm quái gần nhất |
| 2026-12-04 | 5.5, 7.3 | Chống lạm phát theo hướng LMHT: giáp 100/(100+Giáp), giảm hồi chiêu dạng điểm, chỉ số tuyến tính, phẩm cấp chỉ +10% mỗi bậc, trần tổng tăng +100%, đồ Tiên chỉ từ boss cuối vùng và kho báu |
| 2026-12-04 | 5.5 | Áp dụng khung cân bằng: sát thương theo nhóm mục tiêu, ngân sách hồi chiêu, khống chế đổi sát thương, 2/4 mặt mạnh, vai trò theo hành cho cả 3 nghề, công thức sát thương, thời gian hạ gục |
| 2026-12-04 | 5.1 | Hỏa ấn: đánh thường Hỏa kích hoạt 35%; sau ấn đầu, 2 đòn trúng tiếp theo mỗi đòn +1 ấn. Boss không bị khống chế cứng (thành chậm 50%); tinh anh giảm dần 100/50/25% rồi miễn 5s |
| 2026-12-04 | 4.2 | Tán tu đổi qua lại 3 vũ khí bất cứ lúc nào ngoài giao tranh |
| 2026-12-04 | 9.2, 11 | Viền đỏ cam cho quái đang là mục tiêu; vòng cảnh báo quái màu tím, đơn giản; VFX dùng chung khối; bóng thần Ultimate dạng 2D |
| 2026-12-04 | 9.2 | Tự nhắm quái gần nhất (không khóa mục tiêu, không ưu tiên boss); ngắm thủ công là tùy chọn, mặc định tắt; đạn bám nhẹ |
| 2026-12-03 | 5.2 | Nỏ bỏ nổ; Niệm châu xuyên; Pháp trượng 1 mục tiêu, Thổ = gai đá; Chủy thủ, Khiên mang hiệu ứng hành; Hồ lô = hút quái con; linh thú Hồ lô gác lại |
| 2026-12-06 | 3.1 | Cân bằng EXP v2: thang EXP làm lại mỗi cảnh giới; clear lần đầu đạt tầng 9 rồi giảm dần tới 5; nhập phút cày mục tiêu, bảng tự tính %; 2 tầng đầu lên nhanh; quái cảnh giới thấp hơn cho 10% EXP |
| 2026-12-05 | 12 | Công cụ: dùng Claude Code trong ứng dụng Claude trên máy, không cài bản chạy bằng lệnh (CLI) |
| 2026-12-05 | 12.2 | Chốt cấu trúc thư mục và định dạng JSON theo docs/CauTrucDuAn.md; dữ liệu game đặt ở src/data/ |
| 2026-12-05 | 5.4 | Số liệu skill vẫn sửa trong docs/BangSkill.xlsx (bản chính); dùng công cụ trong tools/ đổi Excel sang JSON |
| 2026-12-05 | 11.3 | File ghi nguồn asset đổi thành public/assets/CREDITS.md |
| 2026-12-05 | 5.2 | Cung: mũi tên xuyên tối đa 5 mục tiêu (giữ như Excel, nhóm Diện nhỏ) |
| 2026-12-06 | 3.1 | Chốt cân bằng EXP theo docs/CanBangEXP_v2.xlsx (chủ dự án tự lập): EXP làm lại mỗi cảnh giới; Dẫn Linh cày thêm 30 phút (đổi từ 25 cho khớp mục tiêu 30–90 phút, không quá 1,5 lần) |
| 2026-12-06 | 2.2, 9.1 | Map không giới hạn thời gian; sau 15 phút boss cuồng nộ (+30% sát thương, +30% phòng thủ, +30% tốc di chuyển) |
| 2026-12-06 | 2.1 | Thứ tự hành trong vùng do seed quyết định. Boss Kim: Đồng Nhân (đã duyệt); boss các hành khác còn ⚠ |
| 2026-12-06 | 2.3, 2.4, 2.5, 2.7, 4.2, 9.3 | Duyệt: tiến độ khi chết, hồi thành, cột bẫy theo hành, quái bản thử (Hổ xám, Tinh linh cây, tinh anh Hổ thành tinh), câu đố xoay vòng trống đồng, vũ khí Tán tu mang hành nhân vật, vòng cảnh báo tối thiểu 0.8s |
| 2026-12-06 | 4.4 | Nội tại: Claude đưa nháp 5 nội tại (mục 4.4.1) chờ duyệt; bản thử chưa có nội tại. Duyệt đặc tính nghề Xạ tiễn +15% sát thương lên mục tiêu xa trên 8m |
| 2026-12-06 | 4.5 | Duyệt nộ giảm sau 5s ngoài giao tranh, thanh nộ dạng vòng; Phi châm thỉnh Bụt (Ultimate Khắc nhập), Quạt lông thỉnh Thần Đồng Cổ (sóng âm trống đồng) |
| 2026-12-06 | 2.6, 4.6, 5.2, 6, 7.1, 7.3, 10 | Duyệt: bảng đan dược, số liệu MP, Tù và +20% thủ 3s, % ngũ hành chỉ áp chỉ số chính, linh thú theo phẩm cấp, số liệu chống lạm phát (số khởi điểm), Cao Biền là kẻ đứng sau |
| 2026-12-06 | 11.3, 11.4, 12.1 | Duyệt asset CC0 + Mixamo, âm thanh CC0; đưa game lên mạng bằng GitHub Pages thay Firebase Hosting |
| 2026-12-06 | 4.4.1 | Duyệt 5 nội tại: Kim Cốt, Sinh Sinh Bất Tức, Hàn Khí, Liệt Diễm Tâm, Hậu Thổ |
| 2026-12-06 | 12.3 | Máy kiểm tra chuẩn: iPhone 13 Pro Max (Safari) |
| 2026-12-06 | 2.1, 2.5 | Boss Đồng Nhân: Chém kiếm đồng, Dậm đất; giai đoạn 2 đổi sang Hỏa, thêm Mưa đồng chảy, gọi 2 Hổ xám. Hổ thành tinh: Vồ (x1,5) + Gầm (nón 90°, 5m) |
| 2026-12-06 | 11.5 | Duyệt đơn hàng VFX giai đoạn 1 (29 vfxId, `docs/DonHangVFX_GD1.md`); thêm quy ước hiệu ứng duy trì, hiệu ứng bám, trường ctx angle/range/swing, thư mục khối dùng chung `_khoi/` |
| 2026-12-07 | 2.1 | Map 1 giữ kích thước khoảng 98×98 m (lưới 12×12 nút, hành lang rộng 6 m), 30–40 quái thường |
| 2026-12-07 | 0, 11.5 | Claude tự gửi đơn hàng VFX cho Gemini 4 Neon trên trang web gemini.google.com (tài khoản Google AI Pro của HUY, điều khiển qua trình duyệt có sẵn của ứng dụng Claude), tự lấy code về, chạy thử trên vfx-lab và gửi góp ý tối đa 3 lượt; Gemini vẫn là bên viết VFX; HUY chỉ duyệt kết quả cuối. Đã thử Gemini API: gói Pro không có hạn mức API cho Neon nếu không bật thanh toán, HUY chọn dùng web. Quy trình: skill `.claude/skills/vfx-gemini` |
| 2026-12-07 | 11.5 | Phiên VFX 2–3 làm bằng Gemini 4 Hydrogen (tư duy Cao) vì hôm đó Neon từ chối mọi yêu cầu; HUY duyệt giữ kết quả. Mặc định vẫn dùng Neon; Neon lỗi thì báo HUY trước khi đổi model. Đơn hàng VFX từ nay yêu cầu không dùng backtick trong code (shader viết bằng mảng chuỗi) |
| 2026-12-07 | 11.5 | Duyệt VFX phiên 4 (Gemini 4 Neon). Đòn của quái (vồ, gọi rễ, gầm) dùng màu riêng của quái, không theo màu hành của map, để không lẫn với đòn người chơi |
| 2026-12-07 | 0, 9.1 | Giữ màn hình NGANG, không làm bản dọc |
| 2026-12-07 | 11.5 | Duyệt VFX phiên 5–10 (Gemini 4 Neon), đủ 29/29 vfxId giai đoạn 1. Hào quang quanh thân thú dùng khối `khi_than` thay `hao_quang`. Kết giới phòng boss: mỗi ấn triện làm sáng 1 trong 3 ô |
| 2026-12-07 | 2.2, 2.6 | Chốt tác dụng 5 thuộc tính tinh anh (bộ vừa phải), bốc lại mỗi lượt chơi; đủ ấn và tới gần cửa thì kết giới phòng boss mới vỡ; làm nút Bình HP ngay trong việc 1.8 |
| 2026-12-07 | 2.2, 2.6, 9.1 | BỎ bình HP khỏi cả game. Thay bằng tự hồi ngoài giao tranh, 1 máu mỗi 5 giây (1% máu tối đa). Bình MP giữ nguyên |
| 2026-12-07 | 5.2, 5.2.1 | Duyệt đánh thường 3 nhịp cho mọi vũ khí chính, trừ Quạt lông giữ cơ chế cũ. Làm trước đoản kiếm; vệt chém nhịp 3 là vfxId mới `tt_dk_attack3` |
| 2026-12-07 | 5.1 | Hỏa ấn nổ giảm từ 1.2 xuống 0.4 lần công (đã sửa trong BangSkill.xlsx) vì Hỏa mạnh hơn hẳn các hành khác |
| 2026-12-07 | 11.3 | HUY chọn dùng model 3D CC0 ngay từ bản thử (không đợi về sau) để FPS đo trên iPhone sát bản thật. Nguồn: Quaternius, ghi ở `public/assets/CREDITS.md`. Đình, cổng làng tự dựng vì không tìm thấy mẫu Việt CC0 |
| 2026-12-07 | 11, 11.3 | HUY chọn bộ màu A "Tiên cảnh huyền ảo" (`src/data/looks.json`: tien_canh): nền xanh lam lạnh, điểm ngọc bích và vàng kim, có đèn viền; quái to, dữ, có phần phát sáng |
| 2026-12-07 | 5.2.1, 11.3 | HUY chọn nhân vật chính "Tiểu tướng Đại Việt" thay người ghép từ model CC0. Gemini vẽ mẫu, Meshy gói Free dựng 3D và cấp động tác; giấy phép CC BY 4.0: dùng thương mại được, bắt buộc ghi nguồn (`public/assets/CREDITS.md`). Nhịp 3 xoay người khoảng 3/4 vòng, kiếm quét ngang. Sát thương và vệt chém ra sau khi vung 0,1 giây, lúc lưỡi kiếm chạm; tốc đánh không đổi |
| 2026-12-07 | 0, 11.3 | Claude không tự làm hình ảnh. Mọi loại hình ảnh để Gemini 4 Neon hoặc công cụ chuyên dụng khác làm (model 3D: Meshy); Claude đặt hàng, gửi HUY duyệt và ghép vào game. Đã ghi vào CLAUDE.md |
| 2026-12-07 | 9.1 | HUY yêu cầu phóng to mọi nút bấm: nút Đánh 96 → 136 px, joystick 120 → 168 px, nút Túi, Tạm dừng, nút hành động và nút trong các bảng to hơn. Túi và Tạm dừng xếp dọc |
| 2026-12-08 | 11, 11.3 | HUY muốn làm lại hình ảnh từ đầu theo "hình đích". Chọn bức 2 (`docs/hinh-dich/2_son_mai.jpg`: hầm gạch nung, đá ong, đuốc ấm, chim Lạc vàng, rễ đa) làm chuẩn cho map đầu, thay bộ màu Tiên cảnh. Các map sau mỗi map một phong cách khác |
| 2026-12-08 | 9.1, 11.6 | HUY: thanh máu, cần điều khiển, bản đồ, túi đồ và các bảng làm theo phong cách bức 2 (sơn mài đỏ son, viền vàng cổ, mặt trống đồng). Hình do Gemini vẽ, chờ HUY duyệt. |
| 2026-12-08 | 11.3 | HUY: đồ mặc làm kiểu MU. Một bộ xương chung, mặc món nào hiện món đó, không làm lại cả nhân vật cho mỗi bộ. Model 3D tạo bằng Tencent HY 3D, HUY tự bấm. Thử trước thân gốc, mũ, giáp tay trong phòng mẫu, chờ HUY duyệt |
| 2026-12-08 | 12.3 | HUY đo iPhone 13 Pro Max: Thấp 60 FPS, Trung 25–30, Cao 16. HUY chốt: độ nét Trung và Cao còn 80%, vẽ lớp phát sáng nhẹ hơn (`src/render/Bloom.js`), bóng đổ mức Cao 2048 → 1536. Chờ HUY đo lại |
| 2026-12-08 | 11, 11.3 | HUY duyệt hình ảnh phòng mẫu ("map này ok rồi"). Theo kế hoạch 2.5e, bước tiếp là làm cả map 1 theo phong cách này |
| 2026-12-08 | 2, 11.3 | HUY thấy map 1 "Bìa rừng Cúc Phương" trông như hầm mộ. Chốt: map 1 là phế tích trong rừng (thành gạch cổ bị rừng nuốt, ngoài trời, ánh trăng xen ánh lửa). Hình đích mới `docs/hinh-dich/4_phe_tich.jpg` (Gemini vẽ), HUY duyệt cùng ngày. Kiểu hầm gạch để dùng cho map sau |
| 2026-12-08 | 2.5, 11.3 | HUY duyệt model Hổ xám mới (Tencent HY 3D), lông trắng hơn cho dễ thấy. Hổ xám vồ trúng thì dừng trước người, vẫn gây sát thương, rồi cào bằng 80% cú vồ. Hổ thành tinh dùng chung model, to hơn và lông đỏ, chưa có cào |
| 2026-12-08 | 11.5 | HUY duyệt VFX phiên 14: lửa trong ô đèn `lua_den` (Gemini 4 Neon) |
| 2026-12-08 | 2.5, 11.3 | HUY duyệt model Tinh linh cây mới (Tencent HY 3D), chỉ số và đòn giữ nguyên. Rễ đa không làm 3D, dùng hình dán lên tường và sàn |
| 2026-12-08 | 5.2.1 | HUY: vùng trúng của kiếm dài gấp 1,6 lần kiếm, phải bằng hoặc hơn đầu kiếm một chút; góc vệt chém phải bằng biên độ vung kiếm. Đo mũi kiếm trong động tác: tầm 3,2 m còn 2,2 m (nhịp 3: 2,4 m), góc 120° thành 180° (nhịp 3: 150° thành 300° vì xoay cả người). Chờ HUY chơi thử |
| 2026-12-08 | 8, 11.3 | HUY duyệt trụ biểu, cổng làng (model Tencent HY 3D) và rễ đa (hình Gemini), ghép vào map 1 và làng |
| 2026-12-08 | 5.1, 11.3 | HUY duyệt hình cung gỗ (`docs/anh-chup/2.8_cung_hinh_mau.jpg`). Vũ khí "Ngọc thô" đổi tên thành "Mảnh ngọc tàn phiến": một miếng ngọc vỡ, khắc một phần chim Lạc, tỏa ánh sáng nhàn nhạt (HUY duyệt hình `docs/anh-chup/2.8_manh_ngoc_hinh_mau.jpg`). Mã trong code giữ `tt_nt`, `ngoc_tho` |
| 2026-12-08 | 11.3, 11.5 | HUY chốt: mảnh ngọc tàn phiến bé bằng hai ngón tay, lơ lửng trong lòng bàn tay, hào quang rộng khoảng 300% (VFX phiên 17 `hao_quang_ngoc`, Gemini). Chờ HUY xem trong game |
| 2026-12-08 | 11.3 | HUY yêu cầu bàn tay nắm thật vào báng cung, cung xoay theo cổ tay; mặt nhân vật không được méo khi quay đầu. Đã làm lại, chờ HUY xem |
| 2026-12-08 | 5.2.1, 11.3 | HUY: mũi tên cung gỗ còn 70% (chỉ hình, vùng trúng giữ nguyên); động tác bắn phải có lực. Đã làm lại cả người vào lực; tên rời dây sau 0,25 giây (trước 0,15), nhịp 3 sau khoảng 0,35 giây, tốc đánh không đổi. Chờ HUY xem |
| 2026-12-08 | 5.2.1, 11.3 | HUY: tư thế bắn cung chuẩn là tay trái duỗi căng hết cỡ, ngực trái căng, lưng thẳng tuyệt đối, trọng tâm dồn về sau. Nhịp 3 của cung gỗ kéo giữ lâu hơn, sát thương lớn hơn, mũi tên có đuôi sáng dài hơn (`tt_cg_attack3`, Gemini phiên 15b). HUY chốt: nhịp 3 của cung gỗ và mảnh ngọc chỉ mạnh hơn nhịp thường 20% (bản Claude tự đặt gấp 2 là sai, đã bỏ). Số TẠM: cả nhịp 3 của cung lâu hơn 60%. Áo không được phồng khi giơ tay. Chờ HUY xem |
| 2026-12-08 | 5.2, 5.5 | HUY chốt: đánh gần mạnh hơn đánh xa. Hệ số mỗi đòn: Đoản kiếm 20% → 40%, Cung gỗ 52% → 22%, Mảnh ngọc tàn phiến 46% → 22%. Ngoại lệ của luật nhóm mục tiêu 5.5, đã ghi vào BangSkill.xlsx. Kiếm đồng, Cung, Gậy thần và vũ khí nghề khác tính lại khi làm tới |
| 2026-12-08 | 5.2.1, 11.3 | HUY: mọi vũ khí ngọc đánh kiểu pháp sư thần bí tung chưởng. Tay trái giữ ngọc, linh khí chạy qua tay, lòng bàn tay phải sáng màu hành rồi quả cầu sao chổi bay ra, tay tắt sáng ngay. Nhịp 3 vận lâu hơn, ra cả hai tay (`dan_khi`, `sang_tay`, `tt_nt_attack`, `tt_nt_attack3`, Gemini phiên 18). Sát thương nhịp 3 vẫn +20%. Số TẠM: cả nhịp 3 dài gấp 1,6 như cung. HUY duyệt |
| 2026-12-08 | 11.2 | HUY: số sát thương phép màu tím, vật lý màu vàng kim. Tím của số nhạt hơn tím vòng cảnh báo của quái |
| 2026-12-08 | 5.2, 5.5 | HUY chốt: mũi tên Cung gỗ xuyên tối đa 3 con (trước 1), sát thương mỗi con giữ 22%. Cung của Xạ tiễn vẫn 5 con, mảnh ngọc vẫn 1 con |
| 2026-12-08 | 2.1, 2.2, 7.3 | HUY duyệt đợt đầu đánh bầy quái: map 1 lối đi 10 m (khoảng 110 m), 90–110 quái theo bầy 8–12 con, 2–3 thủ lĩnh (máu gấp 6, sát thương +50%, rơi đồ 15%), tinh anh 65 → 100 máu, boss 270 → 600 máu, rơi đồ và tiền mỗi quái thường còn khoảng 1/3. Thay mức 98 m, lối 6 m, 30–40 quái ngày 2026-12-07. Chờ HUY chơi thử |
| 2026-12-10 | 4.1, 11.3 | Thêm nhân vật Nữ ngay từ màn khởi tạo nhân vật (chọn Nam / Nữ cùng chọn Ngũ hành): hình mẫu `docs/nhan-vat/nu_1_ao_canh_cham.jpg` (áo cánh chàm, yếm đỏ, quần nâu chân đất), dựng 3D bằng Tencent HY 3D, gắn chung bộ xương + 9 động tác + mũ và giáp tay kiểu MU (`tools/gan_nhan_vat_nu.py` → `src/assets/do-mac/nhan_vat_nu_do_mac.glb`). Đồng thời nắn hạ sống mũi và chóp mũi trên lưới 3D của cả nhân vật Nam lẫn Nữ cho đúng dáng mũi người Việt |
| 2026-12-10 | 5.2, 5.2.1, 9 | HUY chốt Phương án A (kiểu Liên Minh Huyền Thoại): khi chém, bắn tên, tung chưởng hay cast chiêu đều khóa chân đứng trụ yên tại chỗ trong khoảng thời gian ra đòn (trừ chiêu ghi ngoại lệ rõ như Chuỗi cườm), bỏ kiểu vừa chạy hết tốc độ vừa bắn/chém |
| 2026-12-11 | 4.1, 11.3 | HUY yêu cầu nhân vật Nữ giữ lực chém sắc bén nhưng vóc dáng và hoạt cảnh phải mảnh mai, thướt tha, tôn đường cong chữ S phụ nữ Việt Nam trên chính file GLB cũ: đã nắn dáng chữ S trên lưới thân Nữ (eo thắt đáy lưng ong, tôn ngực và đường cong hông/vòng 3) và tách riêng lớp hoạt cảnh Nữ (đứng contrapposto cao ráo khép chân, chạy khép bước lắc hông uyển chuyển, chém 3 nhịp kiểu kiếm vũ uốn eo quất lực kèm tay trái mở đối trọng mềm mại; Nam giữ nguyên) |
| 2026-12-11 | 9.2, 11.5 | HUY bỏ vòng cảnh báo màu tím viền to; chốt cảnh báo chiêu quái/boss 3 tầng: (1) cận chiến thường báo trên thân quái (`canh_bao_than`: hổ nén thấp người, 2 nhãn cầu 3D gắn khớp hốc mắt xương `Head` sáng đỏ hổ phách có `depthTest`, 4 bàn chân bới sỏi 3D & bụi, không đốm flare lơ lửng, không vẽ ô dưới đất); (2) chiêu rễ cây / trồi từ đất không có bất kỳ vòng vèo nào, thay bằng mảng đất đá 3D tại chỗ phồng lên, rung bần bật, khe nứt tối và sỏi đá nảy lăn tăn (`canh_bao_dat_troi`); (3) đòn diện rộng nguy hiểm của Tinh anh & Boss dùng viền rạn chu sa `#d9381e` mảnh 4–6 cm, lòng trong suốt 95% và sóng nhiệt mảnh quét ra mép |
| 2026-12-12 | 4.4, 5.2, 9.1 | Claude gắn 3 Đặc tính nghề theo đúng số GDD 4.4 (không ⚠); mỗi nghề cầm 1 vũ khí phụ (ô trang bị riêng) nên chỉ 1 nút skill cạnh nút Đánh, đổi món trong menu; boss không bị kéo/choáng/trói từ skill vũ khí phụ. Giá Bình MP tạm 40, chờ HUY (G14). |
| 2026-12-12 | 4.3, 5.2 | HUY đổi vũ khí phụ Pháp sư Mặt trống thành **Hình nhân thế mạng** (hình nhân rơm dán bùa, đặt làm bẫy); bẫy VÔ HÌNH với mọi kẻ địch. Cách chơi giữ nguyên (đặt dưới chân, nổ khi bước vào, 15 s, tối đa 2). Mặt trống đồng vẫn dùng cho Ultimate Quạt lông. id dữ liệu giữ `ps_mt`. |
| 2026-12-13 | 5.2, 11.5 | HUY duyệt VFX Giáo phiên 19b (Gemini): `ds_gi_attack` cho đòn 1, 2 và `ds_gi_attack3` cho đòn 3, mọc từ mũi giáo thật, hướng chếch theo động tác (đòn 1 lên 11°, đòn 2 xuống 11°, đòn 3 ngang). Giáo có chuỗi 3 nhịp riêng trong `combo.json`, không mượn nhịp đoản kiếm nữa: tầm đâm theo skill 4 m (trước mượn 2,2–2,4 m), nhịp 3 tầm 5 m = 4 × finisher.hitbox. Bỏ hiệu ứng tạm ở mũi giáo. |
| 2026-12-13 | 4, 5.2 | **QUY TẮC VÀNG (bất di bất dịch):** tay nhân vật luôn nắm vào vũ khí, trong mọi động tác và mọi khung hình. Mỗi vũ khí, động tác mới phải đo tay–cán ở nhiều thời điểm từng nhịp rồi mới tính xong. |
| 2026-12-13 | 5.2, 11.5 | Giáo làm lại theo kiểu đâm gần, rất nhanh, xiên liên tục (phương án A): tầm 2,5 m (nhịp 3 là 3,1 m), 2,4 đòn/giây, mỗi đòn 25% công, xuyên tối đa 3 quái. VFX giáo: giữ kiểu bản 19b nhưng nhỏ đi 20%, vệt gió dài đúng tới hết tầm đâm, thời gian khoảng 0,3 giây (nhịp 3 khoảng 0,42 giây). |
| 2026-12-13 | 5.2 | Dáng giáo làm lại (HUY chê dáng cũ quái, hai tay giơ quá đầu): thế thương đứng nghiêng, vai trái và chân trái ở trước, cán ngang hông. Mỗi đòn giật cán về ngắn rồi đâm thẳng, hông lao tới. Đòn 1 ngang ngực (mũi ngẩng khoảng 5°), đòn 2 ngang bụng (chúc khoảng 5°), đòn 3 lao người xa nhất. Tay không cao quá vai; cán không xuyên người. |
| 2026-12-13 | 5.2, 11.5 | Gậy thần làm lại (thay bản lao người đâm gậy): đánh thường là thiên thạch xả chéo 45° từ trời xuống mục tiêu, bám mục tiêu, quái đang lướt/vồ thì né được; riêng hành Thổ là gai đất trồi lên. Cast: giơ gậy chéo 45° lên trời về phía địch; nhịp 3 hai tay giơ ngang gậy lên trời (chiêu to). Làm lại toàn bộ VFX Gậy thần (chỉ Gậy thần). Quy tắc vàng bổ sung: mọi vũ khí chuyển động theo hướng cầm của tay, cổ tay không bẻ góc dị dạng. |
| 2026-12-13 | 5.2 | HUY duyệt động tác cast Gậy thần lần 3: toàn thân cùng động, thần bí. Nhịp 1, 2 thu người (hạ trụ, khom, cúi đầu, tay trái quắp hút khí) rồi bung ra (ưỡn ngực, ngửa đầu, gậy chéo 45° về phía địch, tay trái hất xòe). Nhịp 3 khom sâu ôm gậy ngang rồi hai tay thẳng giơ gậy ngang lên trời, lưng ưỡn, đầu ngửa như chỉ huy ngũ hành. |
| 2026-12-13 | 5.2 | HUY chốt hướng 3 vũ khí Đấu sĩ: Giáo đánh hàng dọc phía trước, nhanh, ít mục tiêu; Rìu/Bổng dọn bầy, vung vòng cung (nhịp 1 xoay 300°, nhịp 2 xoay ngược, nhịp 3 nhảy đập vỡ đất), chậm hơn kiếm khoảng 10%; Kiếm là trung bình của hai loại. HUY duyệt số liệu cùng ngày (`docs/ThietKe_Riu.md`): rìu 1,8 đòn/giây, 22% công, tối đa 10 quái, nhịp 3 gấp 2 sát thương và lâu hơn 40% (ngoại lệ của luật 25%); Giáo tăng từ 25% lên 30% công. Rìu và bổng chung một lối đánh |
| 2026-12-13 | 10, 2.5 | HUY duyệt cốt truyện xuyên suốt 50 map (`docs/CotTruyen_50Map.md`): đất Việt là con rồng ngủ bị Cao Biền đóng 50 cây cọc, mỗi map nhổ một cây. Kết: cọc thứ 50 là ngọc bội, đập ngọc và mất sư phụ. Bạn đồng hành: cô lái đò Lam, sư huynh Khải (phản bội ở hồi 4). Sau map 50 mở rộng theo nhánh long mạch mới, mỗi nhánh 10 map |
| 2026-12-13 | 2.5, 11 | HUY duyệt hướng hình ảnh map (`docs/ThietKe_HinhAnhMap.md`): Long Mạch nối các map, mỗi map có sàn, tường, mốc khổng lồ, thứ chuyển động riêng. Đổi thứ tự 10 map đầu (Kim, Mộc, Thủy, Thổ, Hỏa, Thổ, Thủy, Hỏa, Kim, Mộc). Làm thử 2 map trước (Suối Ngọc, Hang Con Moong). Đặc thù chỉ để nhìn, không đổi lối chơi |
| 2026-12-14 | 5.2, 11.5 | HUY yêu cầu làm lại VFX của cả 9 vũ khí phụ, giao Antigravity (model Carbon) thay cho Gemini web (đơn `docs/gemini/Phien23_VFX_VuKhiPhu.md`). Hợp đồng VFX có thêm `kind` cho 2 skill: Bùa (`roi_di`, `hien_ra`), Hình nhân (`bay`, `no`); Dao găm, Phi tiễn, Bùa có thêm `targetPoint` là điểm xuất phát hoặc điểm đến |
| 2026-12-14 | 5.2, 11.5 | HUY chốt VFX vũ khí phụ theo hướng "rõ vũ khí 3D": món vũ khí là hình chủ đạo, đúng mẫu đã duyệt, dùng model thật khi có (`src/render/mon_phu.js`). Áo tơi lá: thân nhân vật mờ còn 35% khi tàng hình (số tạm, `player.json`) |
| 2026-12-14 | 5.2, 11.5 | HUY đổi thứ tự làm: động tác ra chiêu của nhân vật và vũ khí làm trước, VFX sau cùng. Gemini vẽ tranh 6 tư thế cho từng món, HUY duyệt, rồi mới chỉnh khung xương (đơn `docs/hinh-dich/DonHang_DongTac.md`). Đơn VFX phiên 23 tạm dừng. Hướng "rõ vũ khí 3D" giữ nguyên |
| 2026-12-14 | 5.2.1 | Rìu xéo làm lại động tác theo tranh HUY duyệt: nhịp 1 vung từ phải sang trái (trước là trái sang phải), nhịp 2 ngược lại; tay phải nắm gần lưỡi, tay trái ở đuôi cán. Số liệu đánh giữ nguyên. Tranh nhịp 3 (nhảy đập đất) chờ HUY duyệt |
| 2026-12-14 | 5.2.1 | HUY DUYỆT động tác Rìu xéo làm lại theo video mẫu (thay bản theo tranh): tay duỗi hết, tấn rộng thấp, nhịp 2 chém xiên từ thấp lên, nhịp 3 nhảy xoay một vòng rồi bổ xuống. Từ nay làm động tác theo video mẫu HUY gửi. Vệt sáng bám lưỡi là bản tạm, chờ Gemini |
| 2026-12-14 | 5.2.1 | Giáo làm lại theo VIDEO MẪU múa thương HUY gửi (bản đâm thẳng theo tranh bị chê): nhịp 1 tấn ngựa bật ra tấn cung đâm, nhịp 2 quay giáo trên đầu rồi cắm xuống với tay sau giơ cao, nhịp 3 nhảy xoay một vòng rồi lao đâm. Tầm 3,0 / 3,2 / 3,6 m (tối đa = 1,5 lần kiếm, HUY chốt). ĐỀ XUẤT CHỜ HUY: mỗi nhịp lâu hơn (0,54 / 0,63 / 0,92 giây) và mỗi đòn mạnh hơn đúng tỉ lệ, sát thương mỗi giây như cũ |
| 2026-12-15 | 5.2.1 | HUY: bỏ giáo/kích, vũ khí cán dài Đấu sĩ thành **Thương / Đại đao**: hai món, chỉ khác ngoại hình, chung động tác, cách tính sát thương, tầm đánh (skill đặc biệt sau này có thể khác). Đánh thường 3 đòn: đâm thẳng 3,5 m; quay người chém bán nguyệt 3 m; xoay người lấy đà bổ xuống, đất nứt 5 m về trước; mỗi đòn tối đa 5 quái. Nghỉ cầm một tay chéo thấp, đánh đổi hai tay tấn thấp (học video mẫu HUY gửi). HUY chọn hướng B: sửa bộ máy tự tính (tay theo vai, vai đẩy theo). Thời gian, sát thương đòn 2, 3 là SỐ TẠM. CHỜ HUY XEM |
| 2026-12-15 | 5.2.1 | HUY: hướng B (Claude tự tính) chưa đạt; thử hướng A (gói Human Melee FREE lắp lên nhân vật) và đòn quét tự dựng cũng chưa đạt. HUY chốt thêm: đòn 2 là QUÉT một tay cầm giữa cán, THƯƠNG quét 200°, eo xoay nhẹ, đầu nhìn thẳng, tay trái nắm đấm ra sau, chân trái tấn 90°, chân phải thẳng; tay trước cầm cán dài: lòng tay đỡ dưới cán, ngón cái trên cán. HUY giao Gemini làm tiếp (xem `docs/BAN_GIAO.md` mục bàn giao 2026-12-15) |
| 2026-12-16 | 3.2, 3.6, 4.2, 5.3, 7.1 | HUY chốt các số cân bằng và bàn giao Antigravity làm trọn gói: (1) Kiếm đồng `ds_kd` hệ số sát thương 0,50 mỗi đòn (sát thương mỗi giây bằng 1,00); chỉ Chuỗi cườm và Quạt lông vừa chạy vừa đánh; (2) Mỗi tầng tu vi cộng 10 máu, 2 công, 1 giáp; thủ lĩnh bầy cho EXP gấp 3 quái thường; chỉ số gốc theo nghề: Đấu sĩ máu 1,3 công 1,0, Xạ tiễn máu 1,0 công 1,1, Pháp sư máu 0,85 công 1,15; (3) Độ khó map 1 đến 10 tăng 12 phần trăm mỗi map cả máu, công quái và sát thương bẫy; (4) Hoàn thiện đủ 5 nội tại ngũ hành, cơ chế 3 quạt bay khứ hồi của Quạt lông, gắn model 3D Kiếm đồng và Chuỗi cườm lên tay, nối `loi_kiep_troi` vào `Tribulation.js` |
| 2026-12-16 | 8, 10, 2.2 | HUY duyệt nâng cấp cốt truyện 50 map (`docs/CotTruyen_50Map.md`) và Phương án A dựng 3D **Cọc Trấn Yểm** bằng code: (1) Khóa logic bằng cấu trúc "Trận đè lên trận" (đai vàng Đông Sơn của tổ sư khóa đè lên đinh đồng đen của Cao Biền, cọc 50 rèn thành ngọc bội sư phụ) và giải thích Huyệt Mê Thành; (2) Nối động cơ cứu giếng Làng Thát Đoài ngay từ tầng 1, cho Tàn hồn sư phụ lên tiếng dẫn truyện đầu/cuối tầng và lúc độ kiếp/chọn nghề, gài thư sư huynh Khải từ tầng 2 nối tới Lò luyện hồn tầng 49, thêm thẻ tre ký ức khi mở hũ kho báu ẩn và Sổ Long Mạch; (3) Dựng Cọc Trấn Yểm 3D bát giác đồng đen rạn chu sa khóa đai Đông Sơn khắc số tầng, 5 chân cọc Ngũ Hành, diễn hoạt xích đứt – cọc trồi vỡ – dải vân rồng sáng vàng trong 2,6 giây khi hạ Boss |
| 2026-12-16 | 2.5, 11.3 | Gắn model 3D **Boss Đồng Nhân Hộ Cọc – Chiến Thần Trống Đồng Ngọc Lũ** (`src/assets/do-vat/boss_dong_nhan.glb`, 10.000 mặt, cao 3,50 m) và **Đại Kiếm Đồng Đông Sơn** (`dai_kiem_dong.glb`, dài 2,35 m) từ file Tencent HY 3D HUY tạo ngày 2026-12-11 thay thế hoàn toàn Boss người khối CC0 cũ: khóa cứng mũ chim Lạc và mặt trống đồng trước ngực (`tools/gan_xuong_boss.py`), shader 3 trạng thái trên cùng 1 texture (tượng đá rêu / đồng cổ gỉ xanh mắt vàng kim / đồng nung khe lửa lò luyện), đo Quy tắc vàng (`tools/do_tay_boss.mjs`, 1.080 khung qua 8 động tác: lòng tay lệch trục cán 0,00 cm, kẹp ngón 2,00 cm, cổ tay tối đa 11,44 độ, 0 khung chạm thân hoặc mặt sàn) |
| 2026-12-19 | 5, 6, 7 | HUY duyệt kế hoạch Luyện Khí Thuật: cường hóa +1 đến +15, vũ khí phát sáng theo 6 bậc; từ +7 hụt thì tụt 1 cấp, có Linh Phù Hộ Khí thì giữ cấp, Chân Hỏa Tinh Hoa cộng 20% tỉ lệ. Bãi quái mở thoáng, địa hình cao thấp, đứng cao đánh xuống cộng 12% sát thương. Thêm Cự Yêu, Yêu Tướng và Đại Yêu toàn vùng (hạ 14 quái thì xuất hiện) |
| 2026-12-19 | 4.1 | HUY: tạm bỏ nhập tên nhân vật khi còn thử, lên bản chính thức mới bật. Chọn hành bằng vòng tròn 5 hành có mũi tên, chiếm 2/3 màn hình, hành đang chọn sáng lên, vài dòng chú thích bên dưới |
| 2026-12-20 | 2.1 | HUY: dốc phải mượt, không chia bậc như ruộng bậc thang, áp cho mọi map |
| 2026-12-20 | 5.2.1 | HUY: dáng chạy cầm Giáo tì lưng, tạo với mặt đất góc 30–40°, cán quét gần đất, giáo chỉ dài hơn đầu nhân vật một chút, tay phải vắt ra sau lưng, cổ tay thẳng xuôi theo cán. Bỏ yêu cầu giáo song song với người |
| 2026-12-20 | 5.3 | HUY: đeo vũ khí phụ nào thì thấy món đó trên người, buộc thắt lưng. Riêng áo tơi không hiện khi đeo, chỉ lúc dùng mới hiện mờ theo nhân vật |
| 2026-12-20 | 2.1, 10 | HUY: làm lại từng map một, mỗi map phải ra đúng tinh túy nơi đó, xong map nào đưa duyệt map đó. Cổ Loa theo đúng bản đồ thành cổ, boss ở trung tâm; Bát Tràng phải có gốm |
| 2026-12-20 | 5.2.1 | HUY gửi ảnh mẫu dáng cầm Giáo (`docs/hinh-dich/giao_dang_cam_mau.png`), THAY dòng dáng giáo cùng ngày ở trên: mũi giáo chúc chéo xuống đất bên phải, tay phải duỗi xuôi cạnh hông, cán luồn sau lưng, đốc nhô sau vai trái, tay trái tự do. Áp dụng cả khi đứng và chạy. Giáo kéo dài lại 2,64 m (Nam), 2,50 m (Nữ) cho gần tỉ lệ ảnh, chờ HUY duyệt độ dài |
| 2026-12-20 | 10, 11 | HUY duyệt bố cục và 7 ảnh mẫu Map 14 Cổ Loa; đồng ý dùng Gemini chế độ Tự động, rồi Heli, cho đơn hình này vì tài khoản không mở Neon |
| 2026-12-21 | 5, 11 | HUY duyệt hai hình nền Gemini cho màn chọn nhân vật (sảnh hang động, trống đồng) và Đài Thần Binh (đài trống đồng giữa hố núi đá vôi), nhà cửa mái đình Việt, không dùng mái kiểu Trung Quốc |
| 2026-12-22 | 13 | HUY cho phép Claude dựng và tải model trên trang Tencent HY 3D bằng tài khoản HUY đã đăng nhập sẵn (50k mặt, chỉ dùng lượt miễn phí, không bấm mua). |
| 2026-12-22 | 10, 11 | HUY duyệt 5 model 3D Map 14 Cổ Loa trong game: cổng thành, chòi hỏa hồi, rào cọc, điện Ngự Triều, giếng Ngọc |
| 2026-12-22 | 11 | HUY: TIẾT KIỆM TÀI NGUYÊN MÁY NHƯNG KHÔNG QUÁ TAY. (1) Mỗi loài quái, boss một model riêng. (2) Mỗi map có một điểm nhấn dựng riêng. (3) Hàng rào, cổng, đèn, nhà cửa, đồ phụ lặp lại thì dùng đồ đang có, đổi màu, độ nổi khối (bevel and emboss) hoặc vân bề mặt, không dựng GLB mới. Món đã làm rồi thì giữ. Bảng `DIEM_NHAN`, `DUNG_LAI` trong `tools/build_danh_sach_3d.py` |
| 2026-12-22 | 2.5, 10 | HUY muốn bớt quái hình người mặc giáp, thêm thú và nỗi sợ xưa của Đại Việt. Đã ưng kiểu vẽ 4 con mẫu (gà trắng, cú, trâu lũ, Ngư Tinh). Bảng đổi 27 quái, 3 boss: `docs/DeXuat_QuaiDanGian.html`; HUY đã duyệt hình cả 30 con ngày 2026-12-22 (ảnh `docs/hinh-dich/quai_dan_gian_hoi1.jpg` đến `_hoi3.jpg`). Ngư Tinh: bản dài làm boss, bản ngắn làm quái Ngư Tinh Con |
| 2026-12-22 | 2.5, 10 | HUY: QUÁI CÀNG LÊN CAO CÀNG ĐÁNG SỢ. Quái cấp thấp để đơn giản; lên cao dữ dần, kèm hiệu ứng phát sáng và đặc điểm toàn thân như tẩm độc, hỏa diễm quanh thân, gai băng khắp người. Chia bậc (AI đề xuất): Map 1–10 đơn giản; Map 11–20 một điểm phát sáng; Map 21–30 phát sáng toàn thân theo hành của map; boss luôn cao hơn quái cùng map |
| 2026-12-22 | 2.5, 10 | HUY duyệt Linh Miêu Lửa Xanh (Map 25), cho dựng tiếp. HUY: QUÁI PHẢI ĐA DẠNG THEO TỪNG MAP, bớt hải sản. Loài HUY gợi ý: voi ma mút, giun đất thành tinh, độc phong, vong linh, ma xó, ma da, rắn hổ mang, rết, ếch, cóc độc, chuồn chuồn ma. HUY chốt thêm: con đã có GLB thì KHÔNG thay, con độc đáo (như Bạch Tuộc) thì giữ; chỉ đổi con chưa dựng bị trùng loài. HUY duyệt bảng đổi 8 quái: `docs/DeXuat_QuaiDaDang.html`. HUY duyệt cả 8 hình: `docs/hinh-dich/quai_da_dang_8con.jpg`, cho dựng trước 5 con (Map 12, 17, 21, 22, 28), đã lắp vào game và HUY duyệt |
| 2026-12-22 | 2.2, 2.6, 8.1 | HUY: phải có quái nhỏ lẻ, sinh quái học Võ Lâm Truyền Kỳ và SRO; thêm hệ nhiệm vụ 4 đẳng cấp nhận ở làng, thưởng đồ, kinh nghiệm, đan hồi phục, đan tăng tỉ lệ vượt thiên kiếp. Claude tạm đặt: người giao là Cụ Tiên Chỉ, đan hồi phục chỉ có từ nhiệm vụ, các con số |
| 2026-12-22 | 9.1 | HUY vẽ mẫu: thanh máu quái có vòng tròn ngũ hành ở đầu (dùng hình của màn chọn ngũ hành), tên quái nằm dưới thanh máu |
| 2026-12-22 | 0, 5.2.1, 11 | HUY giao Claude (Opus 5.6) tự làm lại TOÀN BỘ hoạt ảnh và VFX của Rìu xéo, Giáo, Chuỗi hạt cườm để thử khả năng. Ngoại lệ chỉ cho 3 vũ khí này, các hiệu ứng khác vẫn do Gemini |
| 2026-12-22 | 13 | HUY: 30 tầng, đủ vũ khí, đủ hành mở sẵn trong menu là CỐ Ý để HUY chơi thử, không phải lỗi. Khóa lại khi làm bản chính thức |
| 2026-12-22 | 2, 3.1, 9, 12.3 | Sửa 27 mục trong bản kiểm thử (`docs/KiemThu_ToanGame_2026-12-22.html`): giữ tiến độ khi tải lại, màn chờ khi đổi tầng, 6 kiểu đánh riêng của quái, chiêu riêng của boss, boss báo đúng hành, cân lại Mảnh ngọc và Cung, tăng EXP nhiệm vụ ⚠ |
| 2026-12-22 | 9.2 | Vòng dưới chân mục tiêu đổi từ đỏ cam sang trắng ngà, vì đỏ cam trùng màu cảnh báo đòn địch (thay quyết định 2026-12-04) |
| 2026-12-22 | 5, 11 | HUY: ưu tiên dựng 3D các Thiên Thần Binh trước quái, thay vào Đài Thần Binh. Đài trưng thần binh, vào trận vẫn cầm vũ khí khởi đầu (theo `docs/DeXuat_ThienThanBinh.md` mục 4) |
| 2026-12-22 | 9.1, 12.3 | HUY báo HUD trên điện thoại vẫn bé tí dù đã phóng to. Game tự đặt bề ngang trang theo cỡ máy, không phụ thuộc cỡ trang của trình duyệt; cả giao diện to thêm khoảng 15%, tên người làng to 1,65 lần |
| 2026-12-22 | 9.1, 12.3 | HUY: bản phóng to vừa rồi QUÁ TO. Cân lại: nút Đánh khoảng 19 mm trên iPhone 13 Pro Max (trước đó 27 mm). Menu Tạm dừng có mục "Cỡ nút và chữ": Nhỏ, Vừa, To; mặc định Vừa |
| 2026-12-22 | 5, 11 | HUY đổi tên quạt thần binh Thiên Hà Phiến thành **Tinh Hà Phiến**. Mở game sẽ có video giới thiệu mười hai Thiên Thần Binh, lời nháp ở `docs/KichBan_MoDau.md` chờ duyệt |
| 2026-12-22 | 5, 11 | HUY chốt tên song đao thần binh là **Nghịch Lân** (đúng hai chữ). Tên Luân Hồi Châu bị chê, đang chọn lại |
| 2026-12-22 | 5, 11 | HUY đặt tên chuỗi hạt thần binh là **Vô Vi** (đúng hai chữ), thay Luân Hồi Châu |
| 2026-12-22 | 5, 11 | HUY đặt tên đàn thần binh (Pháp sư) là **Nhật Di**. Phi luân (Xạ tiễn) đang chọn tên |
| 2026-12-22 | 5, 11 | Nhật Di: Di là vui vẻ, rạng rỡ, hi vọng (HUY). Đàn này là thần binh duy nhất mang ánh sáng, hình và chiêu phải ấm và sáng |
| 2026-12-22 | 5, 11 | HUY đặt tên phi luân thần binh (Xạ tiễn) là **Thái Sơ**. Đủ tên mười hai Thiên Thần Binh, mỗi nghề bốn món; ba món mới (Nghịch Lân, Thái Sơ, Nhật Di) chưa có hình, chưa có lối đánh trong game |
| 2026-12-22 | 10 | HUY duyệt lời dẫn phim mở đầu. Phân cảnh 31 cảnh, khoảng 2 phút 29 giây, 15 tranh mới, chờ duyệt: `docs/KichBan_MoDau.md` |
| 2026-12-22 | 10 | HUY duyệt ba tranh thử của phim mở đầu. Đã vẽ đủ 15 tranh, chờ duyệt: `docs/hinh-dich/phim_mo_dau_15_tranh.jpg` |
| 2026-12-22 | 10 | HUY duyệt cả 15 tranh. Phim mở đầu đã dựng trong game: 31 cảnh, 150 giây, tự chiếu lần đầu vào game, luôn có nút Bỏ qua, xem lại trong menu Tạm dừng. Nhạc do game tự tổng hợp, chưa có giọng đọc |
| 2026-12-22 | 5, 11 | Đài trống đồng Kim Quy (HUY duyệt 2026-12-21) đã vào bước chọn vũ khí: một đài lớn giữa sảnh, bỏ hết đĩa nhỏ, món hai bên chìm trong bóng tối, ánh sáng lòng trống theo màu hành, đổi vũ khí thì mặt trống xoay và đàn Chim Lạc bay lên một vòng |
| 2026-12-22 | 5, 11 | HUY cho trưng Nghịch Lân và Thái Sơ lên Đài Thần Binh trước khi có lối đánh: hiện nhãn "Sắp ra mắt", khóa nút xuất chiến |
| 2026-12-24 | 4.1, 5, 11 | HUY bỏ màn chọn tướng khung xương múa (quá nặng, hiệu ứng không ưng), trả lại hai tượng xám bản cũ: chạm vào thì hiện màu thật và vung kiếm. Thứ tự chọn đổi thành Ngũ Hành → Đài Thần Binh → Nam / Nữ → Xuất chiến |
| 2026-12-24 | 1, 8, 10 | HUY đổi tên game từ Vạn Kiếp Mê Thành thành **Lạc Hồng Diễn Ca**, đổi luôn tên và cốt truyện liên quan. "Huyệt Mê Thành" trong truyện đổi thành "Huyệt Mê Trận". Địa chỉ web, kho GitHub, tên thư mục và khóa bản lưu `vkmt_*` giữ nguyên để không mất bản lưu. Ý nghĩa tên mới ở `docs/CotTruyen_50Map.md` mục 1, HUY duyệt lời 2026-12-24 |
| 2026-12-24 | 5, 11 | HUY: mỗi Thiên Thần Binh phải có hào quang (outer glow) đặc thù của riêng nó, không có thì nhìn như đồ chơi. Mẫu Tịch Diệt đã duyệt, các món sau làm theo. Tên đúng là Lạc Hồng Thần **Nỗ**, không phải Nỏ |
| 2026-12-24 | 5, 11 | HUY: cỡ các thần binh trên đài phải hợp lý với nhau (chuỗi hạt không to hơn nỏ hay thương) nhưng vẫn nhìn rõ. Bảng bên phải bỏ chỉ số, chỉ còn tên, một câu giới thiệu đã duyệt, loại vũ khí và class. Kích là vũ khí to nhất, trượng thứ nhì (tăng gấp rưỡi); Tản Viên Phủ chỉ có dòng dung nham, không nền đen; Vô Vi không có vòng sáng quanh thân |
| 2026-12-24 | 5, 11 | HUY: trên màn Đài Thần Binh, vũ khí phải chiếm ít nhất 75% khung. Ống kính lại gần từng món cho đầy màn, danh sách vũ khí chỉ còn biểu tượng, bảng tên bỏ khung nền. Vẫn giữ quy tắc chuỗi hạt không trông to hơn nỏ hay thương. |
| 2026-12-24 | 1, 8 | HUY: chữ tên game chỉ có bốn chữ thật đẹp, không kèm rồng, tiên hay thần binh. Duyệt mẫu trắng ngọc ngả vàng (`ten_d_ngoc_vang.webp`) |
| 2026-12-24 | 5, 11 | HUY: mức "ít nhất 75% khung" chỉ dành cho vũ khí lớn. Món nhỏ ngoài đời thì trên đài cũng phải nhỏ: chuỗi hạt khoảng nửa màn, mảnh ngọc khoảng một phần ba, đoản kiếm và châm ngắn hơn hẳn đại kiếm. Bỏ vòng sáng trơn bao quanh mảnh ngọc. |
| 2026-12-24 | 5, 11 | HUY: Táng Tinh Châm trên đài chỉ bày 3 cây, một cây lớn nhất đang phi tới gần, hai cây theo sau sắp phi tới, để không nhầm với quạt. |
| 2026-12-24 | 9.3 | HUY: giữ nút Lướt, tích tối đa 2 lượt, mỗi lượt hồi 4,5 giây (trước 2,4) |
| 2026-12-24 | 5.2 | HUY: vũ khí phụ trước đây thiết kế khi chưa có Lướt nên phải làm lại toàn bộ. Bảng mới ở `docs/ThietKe_VuKhiPhu.md`, chờ duyệt mới sửa game |
| 2026-12-24 | 5.2, 5.4 | HUY yêu cầu cân lại sát thương mọi vũ khí chính. Số mới ở `src/data/skills/main_weapons.json`, `src/data/combo.json`; Excel CHƯA cập nhật theo, không chạy `tools/excel_sang_json.py` |
| 2026-12-24 | 4.3, 5.2 | HUY thêm 3 vũ khí chính: Song đao (Nghịch Lân), Phi luân (Thái Sơ), Đàn (Nhật Di); mở chơi được ở Đài Thần Binh |
| 2026-12-24 | 5.2, 9.3 | HUY duyệt bảng 9 vũ khí phụ mới. Tầm gom quái phải xa thì mới có ý nghĩa: Phi tiễn 10 m, Quả bầu 13 m, Tù và 14 m. Game không có đạn bay thật nên "nuốt đạn" của Quả bầu là xóa vòng cảnh báo đòn từ xa |
| 2026-12-24 | 11.2.2 | HUY chê hiệu ứng và động tác đánh thường của Song đao, Phi luân, Đàn, Giáo; yêu cầu làm lại hết, đánh thường không đưa chim cò vào. Đã làm lại cả bốn món |
| 2026-12-24 | 11.2.2 | HUY: bỏ chim ở đánh thường của các vũ khí còn lại. Đã bỏ ở Kiếm nhịp 3 và Gậy thần nhịp 3 |
| 2026-12-25 | 5.2.1, 11.2.3 | HUY yêu cầu làm lại toàn bộ hiệu ứng Gậy thần và toàn bộ động tác của mọi vũ khí. Đã làm lại 15 món cho cả Nam và Nữ; số liệu đánh giữ nguyên. Chờ HUY xem |
| 2026-12-25 | 5.2.1, 11.2.4 | HUY: rìu rất xấu phải làm lại; dáng cầm song đao không có vẻ nam tử; kiếm cũ đẹp, kiếm mới cực xấu; toàn bộ hiệu ứng nhạt nhòa, không có điểm nhấn. Đã trả lại kiếm cũ, làm lại động tác rìu và dáng song đao, làm lại hiệu ứng đánh thường cả 15 món. Chờ HUY xem |
| 2026-12-25 | 5, 11 | HUY chốt hình Nhật Di: đàn tranh dài thon, sơn mài đen viền vàng, 16 dây, không đầu phượng, không rồng. Ánh sáng là thiên thanh nhu hòa, thay cho sắc ấm vàng ghi ngày 2026-12-22. Model đã duyệt và lên Đài Thần Binh |
| 2026-12-25 | 5, 11.2 | HUY chọn cách cầm Nhật Di: ôm chéo. Đã thay đàn tạm bằng đàn tranh thật trong trận, làm lại thế thủ, nghỉ, chạy và ba nhịp gảy; số liệu đánh giữ nguyên |
| 2026-12-25 | 11 | HUY duyệt tranh đàn tranh cho cảnh 19 phim mở đầu. Đã ghép, và đổi cây đàn ở vòng mười hai thần binh cho khớp |
| 2026-12-25 | 5, 11 | HUY ban hành `docs/QUY_TAC_ANIMATION.md` cho mọi động tác nhân vật hình người: giới hạn khớp, chuỗi lực, sức nặng vũ khí, quy trình duyệt từng đòn |
| 2026-12-25 | 5, 11 | HUY đồng ý sửa bốn lỗi máy tính dáng: cẳng chân vặn ngược, cẳng tay xoay quá mức, khuỷu lật, vai không nâng. Song đao lúc chạy chúc lưỡi xuống thay vì chĩa ra sau. Nhịp đánh và sát thương giữ nguyên |
| 2026-12-25 | 9.2, 11 | HUY duyệt bộ màu tách theo vai trò cho Map 8: nền trầm trung tính, nhân vật viền ngọc trai, quái viền lạnh mảnh, báo đòn ngả đỏ hơn. Số màu ở `src/data/tach_mau.json`. Map khác giữ màu cũ, làm map nào thì HUY duyệt map đó |
| 2026-12-25 | 5, 5.2.1, 11.2.4 | HUY duyệt ba nhịp Rìu chép từ bản mẫu, cho đưa lên game. Nhân vật bước tới khi đánh. Tốc độ và sát thương cả chuỗi giữ như cũ, chỉ chia lại: nhịp 1 và 2 nhanh hơn, nhịp 3 lâu hơn |
| 2026-12-25 | 2.1, 10, 11 | HUY yêu cầu làm lại tất cả map 1–30: tài nguyên dùng lại được nhưng không khí toàn cảnh của mỗi map không được lặp. Đã làm lại ánh sáng, trời, thời tiết, mặt đất, mặt nước, bố cục và cảnh vật; tranh cảnh do Gemini vẽ. Chờ HUY xem |
| 2026-12-25 | 2.5, 10 | HUY duyệt bảng 20 map 31–50 đi từ Bắc vào Nam bằng danh thắng Việt Nam, bắt buộc có Hoàng Sa và Trường Sa, có Cầu Vàng và Tử Cấm Thành Huế; bỏ map trùng Hải Vân; cho làm một lèo. Khải phản bội ở map 35 thay vì 37. Đã dựng đủ 20 map (bố cục, ánh sáng, mặt nước, cảnh vật, cơ chế, cốt truyện, độ khó). Quái và boss lúc đó mượn của map cũ (đã có bản riêng ngày 2026-12-26) |
| 2026-12-25 | 5, 11 | HUY chọn phong cách "Mực và Vàng" (thân mực đen, tóc và mắt trắng, xăm vàng Đông Sơn) làm hướng đồ họa xuyên suốt cho cả game chính và game mini. Luật, bảng màu, lời đặt Gemini ở `docs/PHONG_CACH_HINH.md`. Nhân vật 3D của game chính CHƯA đổi, chờ HUY quyết cách và lúc làm. Đã thử hình xăm bản đồ Việt Nam, HUY chọn giữ hoa văn Đông Sơn |
| 2026-12-26 | 2.1, 2.2, 7, 10 | Map 31–50 có đủ 40 quái, 20 Tinh Anh và 20 boss riêng theo từng vùng (tranh Gemini). Chỉ số giữ nguyên của quái, boss từng đứng tạm nên độ khó không đổi. Thêm 16 hình vật phẩm thay biểu tượng cảm xúc. Chờ HUY xem |

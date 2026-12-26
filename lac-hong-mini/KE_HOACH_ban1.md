# Kế hoạch: Lạc Hồng Diễn Ca mini, bản chibi

Ngày lập: 2026-12-25. Trạng thái: **chờ HUY duyệt**, chưa làm gì theo kế hoạch này.

## 1. Đích đến

Một game né quái 2D chơi một ngón tay, mỗi trận khoảng 8 phút, nhân vật chibi đầu to dễ thương, chiêu thức hoành tráng, bối cảnh Lạc Hồng Diễn Ca. Chơi trên điện thoại (dọc hoặc ngang) và máy tính.

Người chơi phải thấy ba điều:

1. **Nhìn là thương:** nhân vật, quái và cả trùm đều tròn trịa, có nét mặt, có tính cách.
2. **Mạnh lên thấy rõ:** đầu trận một chiêu nhỏ, cuối trận cả màn hình sáng rực. Mỗi lần lên cấp phải khác đi về hình, không chỉ to số.
3. **Luôn biết vì sao mình chết:** chiêu của mình đẹp cỡ nào cũng không được che đòn của quái.

## 2. Bản hiện tại đang ở đâu

| Phần | Đã có | Còn thiếu |
|---|---|---|
| Lối chơi | 14 vũ khí, 9 món phụ, 2 hồi, 20 map, tiến hóa, khắc hệ | Chơi xong một trận là hết, chưa có gì để giữ lại |
| Nhân vật | 3 nghề, nam và nữ, chụp từ model 3D của game chính | Dáng người thật, nhỏ, không có nét mặt |
| Quái | 40 loại, 4 trùm | Vẽ kiểu tả thực, không hợp chibi. Quái chỉ lắc lư. Trùm map 10 mượn hình map 5 |
| Chiêu | Đủ loại | Hiệu ứng là nét vẽ tạm bằng code |
| Âm thanh | Tiếng bíp tạo bằng code | Nhạc và tiếng thật |
| Độ khó | Máy chơi khéo thắng 9/12 trận, chơi vụng thắng 2/12 | Xạ tiễn và Pháp sư chơi vụng thua cả 8 trận, quá khó cho người mới |
| Code | Chạy ổn, không lỗi | Số cân bằng viết thẳng trong code, trái luật dự án |

Giữ lại: luật chơi, dữ liệu, lời thoại, máy tự chơi để đo độ khó. Làm lại: toàn bộ phần nhìn, phần nghe và khung code.

## 3. Phong cách hình

- **Tỉ lệ:** đầu bằng khoảng 2/5 chiều cao (cao 2,5 đầu). Tay chân ngắn, bàn tay tròn, vũ khí to quá khổ.
- **Mặt:** mắt to, má hồng, miệng nhỏ. Có 5 nét mặt: thường, hăng, đau, vui, xỉu.
- **Nét:** viền nâu sẫm dày đều, tô 2 tới 3 mảng sáng tối, không vân nhiễu. Thu nhỏ còn 80 điểm ảnh vẫn nhận ra ai là ai.
- **Màu:** nền map trầm và nhạt, nhân vật và quái tươi hơn nền, chiêu sáng nhất. Màu đỏ cam chỉ dành cho đòn của quái.
- **Quái:** hung mà dễ thương. Hổ xám mũm mĩm, ma cây có mắt tròn, cua đá đi ngang. Chết thì xì khói và rớt linh khí, không máu me.
- **Chất Việt:** áo cánh, yếm, khố, nón, hoa văn trống đồng, chim Lạc. Giữ luật văn hóa của game chính: các vị thánh không bao giờ là kẻ địch, không xương người, không hồn trẻ con.

## 4. Nhân vật làm bằng cách nào

| Cách | Được | Mất |
|---|---|---|
| **A. Vẽ chibi, dựng 3D, chụp thành hình 2D (đề xuất)** | Mọi khung hình đồng nhất, đủ hướng, đổi vũ khí được, dùng lại quy trình đang có | Mất công gắn xương cho dáng chibi |
| B. Vẽ rời từng mảnh rồi cử động như con rối giấy | Nhẹ, nét vẽ tay giữ nguyên | Chỉ quay được một hướng, xoay người lộ mảnh ghép |
| C. Nhờ AI vẽ từng khung hình | Nhanh nhất | Mặt mũi, áo quần đổi giữa các khung, trông giật |

**Nhân vật chính dùng cách A:** Gemini vẽ, Tencent HY 3D dựng, Claude gắn xương và chụp ra hình 2D. Đây đúng là đường đã dùng cho nhân vật game chính.

**Quái dùng một hình vẽ, cử động bằng code:** nén xuống, giãn ra, nảy, nghiêng khi lao. Dáng chibi hợp kiểu này, lại nhẹ máy khi có 200 con cùng lúc.

**Trùm vẽ 3 dáng:** đứng, gồng, ra đòn.

**Động tác mỗi nhân vật:** đứng thở, chạy (chéo trước, chéo sau), ra chiêu, trúng đòn, ăn mừng, xỉu. Thêm động tác vặt khi đứng lâu: ngáp, gãi đầu.

## 5. Chiêu thức

### Công thức chung: chiêu nào cũng đủ 5 nhịp

1. **Tụ:** ánh sáng gom lại rất nhanh, báo sắp ra chiêu.
2. **Bung:** hình chính, sáng nhất, đúng một khoảnh khắc.
3. **Trúng:** quái chớp trắng, bẹp xuống, văng ra, số nảy lên.
4. **Dư âm:** tàn lửa, vệt nứt, lá bay, mờ dần.
5. **Phản hồi:** tiếng riêng của chiêu. Chiêu lớn thì khựng hình thoáng qua và rung nhẹ.

Mỗi chiêu lên hình theo 3 bậc: cấp 1 gọn, cấp 3 thêm một lớp mới, cấp 5 đủ bộ. Thiên Thần Binh thì đổi hẳn hình dạng.

### 14 vũ khí

| Vũ khí | Kiểu đánh | Thiên Thần Binh trông thế nào |
|---|---|---|
| Kiếm đồng | Chém gần | Tịch Diệt: màn hình tối đi, một vạch trắng cắt ngang |
| Rìu xéo | Chém rộng, bổ đất | Tản Viên Phủ: đất nứt ba hướng, đá trồi lên |
| Giáo | Đâm xuyên hàng | Đồ Thần Kích: kích từ trời cắm xuống thành cột sáng |
| Song đao | Xoay quanh người | Nghịch Lân: tám lưỡi vảy rồng cuộn thành vòng |
| Cung | Bắn xuyên | Hồng Bàng Cung: chim lửa khổng lồ bay qua màn hình |
| Nỏ | Bắn tỏa | Lạc Hồng Thần Nỗ: đàn chim Lạc vàng tràn qua |
| Phi châm | Bắn liên tục một con | Táng Tinh Châm: chòm sao vây lấy rồi sụp vào tâm |
| Phi luân | Nảy từ con này sang con khác | Thái Sơ: ba bánh xe trống đồng kéo vệt sáng |
| Lôi châu | Sét giật lan | Cửu Tiêu Thần Lôi: ba tia sét chằng khắp bầy |
| Gậy thần | Nổ tầm xa | Thiên Phạt: trời nứt, thiên thạch lớn giáng xuống |
| Chuỗi cườm | Tia xuyên | Vô Vi: bánh xe sáng quét sáu tia |
| Quạt lông | Bay đi rồi quay về | Tinh Hà Phiến: lốc ngân hà hút quái |
| Đàn | Vùng quanh người | Nhật Di: bình minh ấm quanh người, vừa đánh vừa hồi máu |
| Hình nhân | Bẫy dưới chân | Thần Ngẫu: hình nhân nhảy lên ôm quái rồi nổ |

### Hai thứ mới để trận đấu có cao trào (cần HUY duyệt)

- **Thanh Long Khí:** hạ quái thì đầy dần, đầy thì tự bung tuyệt kỹ của nghề trong vài giây. Vẫn đúng kiểu tự ra chiêu, không thêm nút.
- **Hợp kích:** có đủ hai vũ khí hợp nhau thì chiêu nối vào nhau. Ví dụ Quạt hút quái lại rồi Gậy thần giáng đúng chỗ, hoặc sét chạy dọc các hình nhân. Làm 6 cặp.

### Luật để không rối mắt

- Chiêu của mình mờ đi khi chồng quá nhiều lớp. Đòn quái luôn vẽ trên cùng, viền đỏ cam.
- Số sát thương gộp lại khi quá dày.
- Có nút giảm hiệu ứng cho máy yếu và người dễ chói.

## 6. Vòng chơi

**Trong trận (khoảng 8 phút):** chạy né, nhặt linh khí, chọn 1 trong 3 thẻ, hạ kẻ giữ cọc, nhổ cọc, sang map kế. Mười cọc là xong một hồi, cọc 5 và cọc 10 gặp trùm.

**Giữa các trận (phần đang thiếu):**

- **Làng Thát Đoài:** màn hình chính là ngôi làng nhỏ, nhân vật chibi đi lại, bấm vào từng người.
- **Thợ rèn:** dùng tiền đồng nâng chỉ số vĩnh viễn, giá tăng dần. Thua vẫn có tiền.
- **Linh thú đi theo:** chim Lạc nhỏ nhặt linh khí hộ, gà chín cựa gáy làm choáng quái, trâu con húc mở đường.
- **Sổ Long Mạch:** gom thẻ cọc, quái đã gặp, thần binh đã rèn. Mỗi trang đầy mở một đoạn truyện.
- **Bậc khó:** thắng một hồi thì mở bậc cao hơn, quái có tính nết mới chứ không chỉ thêm máu.

**Truyện:** lời Sư phụ, Lam và Khải hiện ngắn kèm mặt chibi. Lời dẫn viết lại cho bản mini vì lời gốc hay nhắc cơ chế của bản 3D.

## 7. Kỹ thuật

- **Dùng Three.js để vẽ 2D.** Dự án đã có sẵn thư viện này cùng hơn 80 hiệu ứng của Gemini, nên có cơ hội dùng lại thay vì vẽ mới. Việc hiệu ứng 3D đưa sang góc nhìn 2D có đẹp và đủ nhẹ hay không thì **chưa biết, thử ở Chặng 1**. Không đạt thì chụp chúng thành dải hình 2D.
- **Tách riêng khỏi game chính:** nằm trọn trong `lac-hong-mini/`, chỉ đọc tài nguyên của game chính, không sửa.
- **Mọi con số ra file JSON:** vũ khí, quái, trùm, map, giá nâng cấp.
- **Mục tiêu trên iPhone của HUY:** 60 khung hình mỗi giây lúc thường, không dưới 45 khi có 200 quái. Lần mở đầu tải không quá 12 MB.
- **Âm thanh:** nguồn miễn phí bản quyền loại CC0. Đàn bầu và sáo trong làng, trống dồn khi đánh trùm, cồng khi nhổ cọc.

## 8. Các chặng

Mỗi chặng xong đều có link chơi thử. **HUY gật mới sang chặng sau.**

### Chặng 0. Chốt gu
- Gemini vẽ 3 kiểu chibi cho cùng một nữ Pháp sư, một con Mãnh Hổ và một góc rừng Cúc Phương.
- HUY chọn một kiểu. Kiểu đó thành bản mẫu cho mọi hình về sau.
- **Xong khi:** HUY nói "đúng kiểu này", kèm bảng màu và câu lệnh vẽ mẫu đã lưu lại.

### Chặng 1. Ba phút thật đẹp
- Đúng 1 nhân vật (nữ Pháp sư), 1 map (Cúc Phương), 2 loại quái, 1 tinh anh.
- Đúng 3 chiêu làm tới nơi: Gậy thần, Song đao, Lôi châu, đủ cấp 1 tới Thiên Thần Binh.
- Khung code mới, số liệu JSON, tiếng và nhạc của map này.
- Thử trên iPhone của HUY.
- **Xong khi:** HUY tự chơi 3 phút và muốn chơi lại, máy đạt mức khung hình ở mục 7.
- **Đây là chặng quan trọng nhất.** Chưa đẹp thì sửa ở đây, không làm thêm số lượng.

### Chặng 2. Đủ 14 chiêu
- Làm theo nhóm, mỗi nhóm gửi HUY duyệt một lần: xoay và vùng, bắn, nổ và bẫy, chém.
- Thêm Long Khí và 6 cặp hợp kích nếu HUY duyệt.
- **Xong khi:** mỗi chiêu có video ngắn ở cấp 1, 3, 5 và Thiên Thần Binh. Đo sức mạnh từng món bằng máy tự chơi, không món nào mạnh gấp đôi món khác cùng cấp.

### Chặng 3. Trọn Hồi 1
- Đủ 6 nhân vật (3 nghề, nam và nữ).
- 10 map, 20 quái chibi, 2 trùm, trong đó trùm map 10 có hình riêng.
- Mỗi loại quái có một tính nết riêng: con lao, con bắn, con nhảy, con tách đôi.
- **Xong khi:** chơi trọn từ cọc 1 tới cọc 10, có mở đầu và kết. **Tới đây đã là một game hoàn chỉnh, dừng được.**

### Chặng 4. Lý do quay lại
- Làng, thợ rèn, 3 linh thú, Sổ Long Mạch, bậc khó.
- **Xong khi:** thua một trận vẫn thấy mình tiến thêm một chút.

### Chặng 5. Hồi 2
- 10 map sông nước, 20 quái, trùm Cổ Loa và Ngư Tinh.
- Mỗi map thêm một nét riêng: nước dâng, sương che, lò gốm phun lửa.

### Chặng 6. Gọt giũa và phát hành
- Cân độ khó, sửa lỗi, thử nhiều cỡ màn hình, giảm dung lượng.
- Trang ghi nguồn tài nguyên. **Bắt buộc:** động tác từ Meshy theo giấy phép CC BY 4.0, phải ghi tên trước khi đưa người khác chơi.
- HUY quyết định có công khai hay không, và công khai ở đâu.

## 9. Khối lượng hình cần vẽ

| Loại | Hồi 1 | Hồi 2 | Ai làm |
|---|---|---|---|
| Nhân vật chibi | 6 | 0 | Gemini vẽ, Tencent dựng 3D |
| Quái | 20 | 20 | Gemini |
| Trùm (2 con mỗi hồi, 3 dáng mỗi con) | 6 | 6 | Gemini |
| Điểm nhấn mỗi map | 10 | 10 | Gemini |
| Nền đất | 5 | 4 | Gemini |
| Cây cỏ, đồ phụ | 12 | 6 | Gemini |
| Linh thú | 3 | 0 | Gemini |
| **Cộng** | **62** | **46** | **108 hình**, chưa tính vẽ lại |

- Model 3D chỉ cần 6 nhân vật. Tencent cho 5 lượt miễn phí mỗi ngày nên ít nhất 2 ngày, vẽ lại thì lâu hơn.
- Vũ khí dùng lại model 3D có sẵn, phóng to cho hợp chibi.
- Không cần mua gì. Chỗ nào phát sinh tiền sẽ hỏi HUY trước.

## 10. Ai làm gì

- **HUY:** chọn gu, chơi thử, gật hoặc chê ở cuối mỗi chặng. Đăng nhập Gemini và Tencent khi cần.
- **Gemini:** vẽ mọi hình và hiệu ứng chi tiết.
- **Claude:** viết đơn hàng hình, gắn xương, ghép vào game, viết code, đo độ khó, chạy thử, báo cáo kèm ảnh chụp.

## 11. Độ khó nhắm tới

| Máy tự chơi | Hiện tại thắng | Nhắm tới |
|---|---|---|
| Chơi khéo | 9/12 | 8 tới 10 trên 12 |
| Chơi vụng | 2/12 | 4 tới 5 trên 12, nghề nào cũng có trận thắng |

Số của máy chỉ để dò sớm. Cảm giác của HUY và vài người bạn chơi thử mới là số cuối.

## 12. Chỗ dễ hỏng và cách đỡ

| Rủi ro | Cách đỡ |
|---|---|
| Gắn xương tự động không hợp đầu to tay ngắn | Thử ngay với 1 nhân vật ở Chặng 1. Hỏng thì chuyển sang cách B ở mục 4 |
| Hình Gemini mỗi lần một kiểu | Luôn gửi kèm hình mẫu đã chốt ở Chặng 0, duyệt theo lô 5 hình |
| Chiêu đẹp nhưng máy giật | Đo trên iPhone từ Chặng 1, không để tới cuối |
| Màn hình rối, chết không hiểu vì sao | Luật ở mục 5, kiểm bằng ảnh chụp lúc đông quái nhất |
| Game mini ăn hết thời gian của game chính | Dừng được sau Chặng 1 hoặc Chặng 3 mà vẫn có thứ để chơi |

## 13. Điều cần HUY gật

1. **Miễn luật động tác cho bản chibi.** `docs/QUY_TAC_ANIMATION.md` đòi khớp xương và sức nặng như người thật, không cho kéo giãn. Chibi cần nảy, dẹt, giãn mới dễ thương. Đề xuất: bản mini được miễn file đó, nhưng vẫn giữ QUY TẮC VÀNG là tay luôn nắm vũ khí.
2. **Quái và map cũng làm chibi**, không chỉ nhân vật. Trộn hai kiểu thì trông như ghép từ hai game.
3. **Ưu tiên cầm dọc một tay** cho bản mini, khác game chính là màn hình ngang. Chơi ngang vẫn được.

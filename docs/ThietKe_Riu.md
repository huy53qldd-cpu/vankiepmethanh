# Thiết kế lại Rìu xéo/Bổng, bản 2 theo ý HUY (duyệt 2026-12-13)

Trạng thái: **ĐÃ DUYỆT** (R1 chọn B, R2 chọn A). Số liệu đã vào game, model, động tác riêng và VFX đã ghép 2026-12-13, chờ HUY xem. Bản 1 (móc, nện, bổ) đã bỏ.

## 1. Vai trò ba vũ khí Đấu sĩ (HUY chốt hướng 2026-12-13)

| | Giáo | Kiếm | Rìu/Bổng |
|---|---|---|---|
| Đánh thế nào | Đâm dọc phía trước | Chém vòng vừa | Vung vòng cung quanh người, đập đất |
| Nhịp | Nhanh | Vừa | Chậm hơn kiếm một chút |
| Giỏi nhất | Đánh 1 con | Việc gì cũng khá | Dọn bầy |

Rìu và bổng dùng **chung một lối đánh**, nên là một loại vũ khí. Sau này đồ rơi ra có thể mang hình rìu hoặc hình bổng.

## 2. Ba nhịp

| | Nhịp 1 | Nhịp 2 | Nhịp 3 |
|---|---|---|---|
| Động tác | Hai tay cầm cán, xoay cả người, vung một vòng 300° | Xoay ngược lại, vung 300° | Nhảy lên, hai tay giơ quá đầu, đập mạnh xuống đất |
| Vùng trúng | 300° quanh người, 2,6 m | như nhịp 1 | Vòng tròn vỡ đất, 3,2 m |
| Cảm giác | Nặng, rít gió, quái trúng lần lượt theo lưỡi rìu quét tới | Nối liền đà nhịp 1 | Im một nhịp trên cao rồi nổ, khựng hình dài, rung mạnh |

**Hiệu ứng:** nhịp 1 và 2 là vệt sáng mảnh bám đúng đường lưỡi rìu, màu theo hệ. Nhịp 3 mặt đất vỡ thành vòng tròn và mỗi hệ trồi lên một thứ:

| Kim | Mộc | Thủy | Hỏa | Thổ |
|---|---|---|---|---|
| Lưỡi đồng dựng đứng rồi vỡ | Rễ gai quật lên | Nước phụt theo khe nứt | Dung nham phụt, khe cháy âm ỉ | Đá ong trồi thành bậc |

**Tay cầm (quy tắc vàng):** hai tay luôn nắm trên cán ở hai chỗ quấn mây. Xoay bằng hông và chân, không bẻ cổ tay. Đo từng khung hình rồi mới báo xong.

## 3. Đo sát thương

Đo **trong game thật** (map 1, nhân vật 20 công, không trang bị, quái và AI thật), bằng `tools/do_can_bang.js`. Chỉ đo đòn tay, không tính phá giáp, độc, ấn lửa. Hình rìu chưa có nên số đo chỉ tính vùng trúng và nhịp đánh.

Sát thương mỗi giây (số quái đứng quanh người):

| | 1 quái | 3 quái | 5 quái | 10 quái | Dọn bầy 10 hổ | Dọn bầy máu gấp 3 |
|---|---|---|---|---|---|---|
| Giáo hiện tại | 9,2 | 9,4 | 9,3 | 24,8 | 12,4 giây | 31,8 giây |
| **Kiếm hiện tại** | **8,0** | **15,8** | **25,3** | **39,9** | **6,2 giây** | **13,5 giây** |
| Rìu hiện tại | 7,9 | 7,8 | 12,8 | 30,7 | 10,6 giây | 19,9 giây |
| Lối mới, giữ 50% công như cũ, 5 quái | 14,8 | 41,9 | 59,4 | 73,5 | 4,0 giây | 6,9 giây |
| Lối mới, số A | 6,4 | 17,7 | 26,4 | 55,4 | 4,5 giây | 10,6 giây |
| **Lối mới, số B (đề xuất)** | **7,3** | **22,3** | **33,7** | **62,5** | **4,1 giây** | **8,7 giây** |

Đọc bảng:

- **Lối đánh anh tả đúng hướng.** Rìu từ chỗ dọn bầy chậm hơn kiếm thành nhanh nhất.
- **Không giữ được 50% công.** Đánh nhanh gấp đôi mà vẫn 50% thì rìu mạnh gần gấp đôi kiếm ngay cả khi đánh 1 con, không ai dùng kiếm nữa. Phải hạ còn 22%.
- **Với số B, kiếm nằm đúng giữa:** đánh 1 con thì giáo > kiếm > rìu (rìu kém kiếm 9%); đánh bầy thì rìu > kiếm > giáo (rìu dọn nhanh hơn kiếm khoảng 1/3).

## 4. Hai bộ số để chọn

| | A | **B (đề xuất)** |
|---|---|---|
| Tốc nhịp 1, 2 | 1,8 đòn/giây, chậm hơn kiếm 10% | như A |
| Sát thương nhịp 1, 2 | 22% công | 22% công |
| Số quái trúng tối đa | 10 | 10 |
| Nhịp 3 mạnh hơn | 25% (luật chung) | **gấp đôi** |
| Nhịp 3 lâu hơn | 15%, cả nhịp 0,64 giây | **40%, cả nhịp 0,78 giây** |
| Tính cả vòng 3 nhịp | chậm hơn kiếm 10% | chậm hơn kiếm 16% |

**Vì sao chọn B:** nhảy lên, dừng một chút rồi đập mà chỉ có 0,64 giây thì trông vội, mất sức nặng. B thêm 0,14 giây cho cú nhảy và trả lại bằng cú đập mạnh gấp đôi. B là ngoại lệ của luật "nhịp 3 chỉ mạnh hơn 25%" nên cần anh đồng ý.

## 5. Hai điều thấy được khi đo

- **Giáo hơi yếu.** Đánh 1 con chỉ hơn kiếm 15%, nhưng dọn bầy chậm gấp đôi. Tăng từ 25% lên 30% công thì hơn kiếm khoảng 38% khi đánh 1 con, đúng chất "chuyên đơn".
- **Kiếm nhịp 3 cũng đang xoay 300°**, giống nhịp 1 và 2 của rìu. Rìu sẽ khác nhờ cán dài, xoay cả người và cú nhảy đập. Nếu chơi thử vẫn thấy giống thì mới sửa kiếm.

## 6. Ai làm gì sau khi duyệt

1. **HUY:** dựng model rìu từ `nguon-hinh/vu-khi-nghe/riu.png` trên Tencent HY 3D, bỏ vào cùng thư mục. Phải có file này mới làm động tác được.
2. **Claude:** gắn rìu, làm 3 nhịp, đo tay nắm cán, đo lại sát thương bằng rìu thật.
3. **Gemini:** viết `ds_rx_attack` (vung, dùng cho nhịp 1 và 2) và `ds_rx_attack3` (đập vỡ đất, 5 hệ).

## 7. HUY cần chọn

- **R1. Số liệu rìu:** A · B (đề xuất).
- **R2. Giáo:** A tăng lên 30% công (đề xuất) · B giữ 25%.

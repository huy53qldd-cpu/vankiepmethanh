# Thiết kế lại hình ảnh các map (HUY duyệt 2026-12-13)

Trạng thái: **ĐÃ DUYỆT** (M1–M4 đều chọn A). Thứ tự 10 map đã đổi trong game, hình chưa làm. Bản này thay `docs/hinh-dich/DonHang_MapTheoHanh.md` (đơn cũ chỉ đổi màu theo hành).

## 1. Vì sao 10 map hiện giống nhau

Cả 10 map dùng chung một bộ: một tấm sàn gạch, một tấm tường, một bộ cây. Map khác hành chỉ được nhuộm màu khác (ảnh `docs/anh-chup/3.3_mau_tam_4_hanh.png`). "Suối Ngọc" không có suối, "Hang Con Moong" không có hang.

Camera nhìn từ trên xuống nên phần lớn màn hình là **sàn và đầu tường**. Vì vậy mỗi map phải khác nhau ở hình dáng sàn và tường trước, màu sắc chỉ là phần phụ.

## 2. Sợi dây nối tất cả: Long Mạch

Cốt truyện đã có sẵn chất liệu: Cao Biền trấn yểm long mạch đất Việt (GDD mục 10). Long mạch thành thứ người chơi nhìn thấy ở mọi map:

- **Trên sàn** có một dải vân rồng thời Lý chìm trong đất, chạy từ chỗ xuất phát tới phòng boss. Lúc mới vào nó xám xịt, như đã chết.
- **Ở phòng boss** có một cọc trấn yểm của Cao Biền đóng xuyên qua dải vân.
- **Hạ boss thì cọc vỡ**, dải vân sáng bừng từ phòng boss chạy ngược ra khắp map, rồi chảy qua cổng sang map sau.
- **Map sau bắt đầu** bằng đoạn vân còn sáng le lói ở phòng xuất phát, tắt dần khi đi sâu vào.

Người chơi đang chữa lành một con rồng dài bằng cả nước Việt, từ núi Tản Viên xuống tới Thất Sơn.

**Ba mối nối phụ giữa hai map liền nhau:**

1. **Cùng một đêm.** Map 1 lúc trăng vừa lên, map 10 là bình minh trên đỉnh núi. Nhìn trời là biết đã đi được bao xa.
2. **Đi lên cao dần.** Rừng thấp, hang, đồi, thác, núi, đỉnh.
3. **Cổng ra cho thấy map sau.** Cuối map này đã lẫn vật liệu của map kế tiếp, ví dụ cuối rừng chò sàn bắt đầu ướt và có tiếng suối.

## 3. Luật riêng cho từng map

Mỗi map phải có đủ 4 thứ mà **không map nào khác trong vùng có**:

1. **Sàn** riêng, nhận ra được khi tắt hết màu.
2. **Tường** riêng về hình dáng, không chỉ khác ảnh dán.
3. **Một mốc khổng lồ**, đặt ở phòng lớn, nhìn là nhớ tên map.
4. **Một thứ chuyển động** tạo không khí.

Cách kiểm: chụp 10 map, chuyển sang ảnh đen trắng, HUY nhìn 3 giây phải gọi đúng tên. Map nào nhầm thì làm lại.

## 4. Mười map vùng Khởi Nguyên

Em đề nghị **đổi thứ tự**. Thứ tự hiện tại nhảy qua nhảy lại giữa Cúc Phương và Ba Vì, lại có hai map Thủy rồi hai map Thổ liền nhau. Thứ tự mới đi một mạch từ rừng lên đỉnh, không có hai map cùng hành đứng cạnh nhau, vẫn đủ 2 map mỗi hành và map 10 vẫn là Mộc.

| Map | Tên (hành) | Sàn | Tường | Mốc khổng lồ | Thứ chuyển động |
|---|---|---|---|---|---|
| 1 | Bìa rừng Cúc Phương (Kim) | Gạch nung vỡ, đã duyệt | Thành gạch rêu, đã duyệt | Trống đồng khổng lồ nằm nghiêng, nửa chìm trong đất | Đom đóm |
| 2 | Rừng chò ngàn năm (Mộc) | Đất mùn, lá mục, rễ nổi chằng chịt | Bạnh rễ chò cao như bức vách, không còn gạch | Gốc chò rỗng ruột, đi xuyên qua được | Lá rơi, nấm phát sáng |
| 3 | Suối Ngọc (Thủy) | Sỏi cuội, nước mỏng trong veo chảy qua | Bờ đá cuội phủ rêu, dương xỉ rủ | Cầu ngói cổ gãy đôi | Dòng nước chảy, cá lượn |
| 4 | Hang Con Moong (Thổ) | Nền hang khô, vỏ ốc, vệt nhũ | Vách đá vôi, măng đá mọc lởm chởm | Cột nhũ nối nền với trần | Giọt nước rơi, dơi bay |
| 5 | Động Người Xưa (Hỏa) | Nền tro, vòng đá bếp còn than đỏ | Vách đá có hình vẽ son đỏ | Đống lửa tổ giữa động, hắt bóng hình vẽ lên vách | Bóng lửa nhảy, tàn tro |
| 6 | Đồi đá ong (Thổ) | Đá ong đỏ lỗ chỗ, cỏ cháy | Tường đá ong xếp bậc như đồi bị xẻ | Giếng đá ong cổ, miệng rộng bằng căn phòng | Gió cuốn bụi đỏ, cỏ lay |
| 7 | Thác Ao Vua (Thủy) | Phiến đá phẳng ướt bóng, vũng nước soi trăng | Vách đá có nước chảy tràn xuống | Thác chảy ngược lên trời, nhổ cọc xong mới đổ xuống | Màn nước, hơi nước |
| 8 | Lò than núi Ba Vì (Hỏa) | Xỉ than đen, khe nứt đỏ | Vách than chống gỗ như lò đào | Lò nung khổng lồ còn cháy | Khói, tia lửa phụt theo nhịp |
| 9 | Đền Thượng (Kim) | Sân đá xanh đục hoa sen, có bậc cấp | Tường đền quét vôi, mái ngói mũi hài | Chuông đồng lớn treo giữa sân | Mây tràn qua sân, chuông khẽ đung đưa |
| 10 | Đỉnh Tản Viên (Mộc) | Đá núi nứt, rễ Mộc Tinh xuyên lên | Vách đá mở, ngoài rìa là biển mây | Thân cây Mộc Tinh che nửa bầu trời | Biển mây trôi, nắng sớm lên dần |

**Trời và mối nối:**

| Map | Giờ trong đêm, ánh sáng | Dấu vết nối sang map sau |
|---|---|---|
| 1 | Trăng vừa lên, xanh nhạt, đèn lồng ấm | Gạch thưa dần, rễ chò đội lên |
| 2 | Trăng lọt tán lá thành từng cột | Đất ướt dần, nghe tiếng suối |
| 3 | Trăng soi nước, sáng nhất nửa đầu | Suối chui vào miệng hang |
| 4 | Không có trời, sáng nhờ nhũ đá và đuốc | Vách bắt đầu có hình vẽ son |
| 5 | Tối nhất, chỉ có lửa | Cửa hang mở ra đồi đỏ |
| 6 | Trăng đỉnh đầu, trời rộng, thoáng hẳn | Khe đồi dẫn nước chảy xuống |
| 7 | Trăng qua màn nước, có cầu vồng trăng | Nước nhuốm đen, mùi than |
| 8 | Khói che trăng, lửa hắt từ dưới lên | Bậc đá sạch dần, thấy mái đền |
| 9 | Gần sáng, sương trắng, đồng ánh vàng | Bậc thang lên thẳng trong mây |
| 10 | Bình minh | Từ đỉnh nhìn thấy sông Đà, sông Hồng: vùng 2 |

Cao trào xen kẽ: map thoáng (1, 3, 6, 9, 10) xen với map bí bức (2, 4, 5, 8) để không chán mắt.

**Văn hóa:** Đền Thượng thờ Tản Viên Sơn Thánh nên không có cảnh đập phá tượng thờ, không biến ngài thành quái. Boss ở sân đền là kẻ xâm nhập. Động Người Xưa và Hang Con Moong không vẽ hài cốt.

## 5. Cả 50 map

Cốt truyện, tên, hành và mốc riêng của đủ 50 map nằm ở `docs/CotTruyen_50Map.md` (bản sau của mục 2, nếu khác nhau thì theo file đó). Luật 4 thứ riêng ở mục 3 áp dụng cho cả 50 map; sàn, tường, vật chuyển động của map 11–50 soạn chi tiết khi làm tới từng vùng. Từ 2026-12-25, không khí của cả 50 map (màu trời, sương, vân đất, mặt nước, bố cục, cảnh vật) ghi trong `tools/khong_khi.py`; không map nào được trùng không khí toàn cảnh với map khác.

## 6. Làm thế nào để vẫn chạy mượt trên iPhone

- Mỗi lúc chỉ nạp hình của một map, đổi map thì bỏ hình cũ (phần này game đã có).
- Mỗi map thêm 3 tấm ảnh (sàn, tường, đầu tường), 1 mốc 3D và 1 chuyển động. Các món nhỏ như đá, dương xỉ, đèn dùng chung cả vùng.
- Mốc đặt ở phòng lớn, phía xa camera, để không che nhân vật.
- Map nào không đạt 60 FPS ở mức Trung trên iPhone 13 Pro Max thì giảm bớt rồi mới làm map tiếp.

## 7. Các bước sau khi duyệt

1. **Một tấm tổng 10 ô.** Gemini vẽ 10 map cạnh nhau, cùng góc camera. HUY thấy ngay map nào bị trùng, sửa rẻ nhất ở bước này.
2. **Làm thử 2 map khác nhau nhất:** Suối Ngọc (nước, sáng) và Hang Con Moong (hang, tối), kèm Long Mạch. Claude dựng chung một cơ chế sàn, tường, mốc cho mọi map.
3. **HUY chơi thử trên iPhone**, ưng thì làm tiếp 8 map còn lại, mỗi đợt 2 map.

Việc của từng bên: Gemini vẽ hình đích và ảnh sàn, tường. HUY dựng mốc 3D trên Tencent từ hình Gemini. Claude đặt hàng, ghép vào game, đo FPS.

## 8. HUY đã chọn (đều theo phương án A)

- **M1. Long Mạch làm sợi dây nối:** HUY khen ý tưởng 2026-12-13 và yêu cầu kéo thành một câu chuyện suốt 50 map. Xem câu T1–T3 ở `docs/CotTruyen_50Map.md`.
- **M2. Thứ tự map:** A đổi như mục 4 (đề xuất) · B giữ thứ tự cũ, chỉ làm lại hình.
- **M3. Làm trước:** A hai map thử rồi mới làm tiếp (đề xuất) · B làm cả 10 map một lượt (lâu hơn mới được xem, sai thì phải sửa nhiều).
- **M4. Đặc thù có ảnh hưởng lối chơi không:** A chỉ để nhìn trong đợt này (đề xuất, không đụng cân bằng) · B có luật riêng từng map, ví dụ nước làm chậm, Claude soạn thêm bản riêng để duyệt.

# Phòng mẫu theo hình đích bức 2 (việc 2.5e) – HUY duyệt danh sách 2026-12-08

Giữ nhân vật chính (Meshy, HUY đã duyệt). Làm mới:

| # | Món | Ai làm |
|---|---|---|
| 1 | Trụ biểu, lửa trong ô lồng đèn | Gemini vẽ mẫu, HUY tạo 3D |
| 2 | Cổng kiểu cổng làng Bắc Bộ | như trên |
| 3 | Rễ đa bò trên tường | như trên |
| 4 | Phù điêu mặt trống đồng và chim Lạc vàng | như trên |
| 5 | Tinh linh cây | như trên, cần gắn xương |
| 6 | Hổ xám linh thể | như trên, cần gắn xương 4 chân (khó nhất) |
| 7 | Vân sàn gạch nung, vân tường gạch đá ong | Gemini vẽ, Claude ghép |

## Công cụ 3D: Tencent HY 3D Global (https://hy3d.tencent.ai)

Đọc Terms of Service (bản 2026-02-06) và Acceptable Use Policy (bản 2025-12-27) ngày 2026-12-08:
- Mục 6.3: Tencent chuyển mọi quyền của họ đối với sản phẩm cho người dùng. Không thấy điều cấm dùng thương mại.
- Mục 6.6: khi công bố phải ghi là do AI tạo. Mục 6.7: sản phẩm có thể bị gắn dấu AI, kể cả dấu nhìn thấy được.
- Mục 4.4(g): cấm dùng công cụ tự động để truy cập hoặc lấy sản phẩm. Vì vậy Claude KHÔNG điều khiển trang này, HUY tự bấm.
- HUY thấy trên trang (2026-12-08): 4 lượt miễn phí mỗi ngày, ưu đãi có thời hạn. Model làm xong thì tải về ngay.
- KHÔNG dùng bản mã nguồn mở Hunyuan3D 2.x: giấy phép cấm dùng và hiển thị sản phẩm ở EU, Anh, Hàn Quốc, mà game trên web thì nước nào cũng mở được.

## Tiến độ
- 2026-12-08: Gemini vẽ xong 8 hình (`phong-mau/`, bản 800 px; bản gốc 2048 px trong cuộc trò chuyện ghi ở `DonHang_PhongMau.md`). Chờ HUY duyệt hình và tạo 3D món 1, 2, 3, 5, 6. Món 4 dán thẳng hình lên đĩa tròn, không cần tạo 3D.
- 2026-12-08: HUY góp ý cổng vòm và cột đá không giống Việt Nam. Đã vẽ lại thành cổng làng Bắc Bộ và trụ biểu. Từ nay chỉ theo màu và ánh sáng của bức 2, không theo dáng cửa trong đó.
- 2026-12-08: Claude dựng phòng thử, trang `phong-mau.html` (`src/phong-mau.js`, số liệu `src/data/phong_mau.json`, tường sàn `src/map/BrickWalls.js`, ghép vân `tools/van_phong_mau.py`). Đi lại, chém được; không đụng game chính. Ánh lửa tính sẵn vào gạch nên thêm đèn không nặng thêm. Vẽ một khung hình mức Trung trên máy không có card đồ họa: 21 ms, mê cung hiện tại 22 ms. Camera gần hơn (11,5 m, game chính 14,5 m). HÀNG TẠM: trụ đèn, ngọn lửa. Chưa có cổng, rễ đa, quái mới. Ảnh: `docs/anh-chup/2.5e_*`.
- 2026-12-08: HUY thấy phòng thử bị đỏ quá. Đã giảm độ đỏ của gạch (`tools/van_phong_mau.py`: NHAT), ánh lửa bớt cam. So sánh: `so_mau.jpg` (trên: trước, giữa: sau, dưới: hình đích).

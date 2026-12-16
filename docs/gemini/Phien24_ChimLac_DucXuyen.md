# GEMINI – PHIÊN 24b: Chim Lạc rõ, đẹp, ĐỤC XUYÊN trên mặt trống đồng (mọi VFX)

> Soạn 2026-12-16 theo yêu cầu HUY: "chim Lạc chưa đủ rõ, tất cả chim Lạc trong tất cả VFX đều không rõ; muốn chim Lạc là nơi nhìn xuyên qua được, như thiên kiếp hình trống đồng nhưng cắt khuyết hình chim Lạc; chim Lạc phải thật đẹp, hiện tại nhìn cùi bắp".
> Chim Lạc đang nằm ở 2 chỗ: `src/vfx/shaders/trong_dong_shader.js` (hàm GLSL dùng chung cho `_khoi/dau_dat.js` và `ket_gioi_phong_boss.js`) và `src/vfx/effects/loi_kiep_troi.js` (tự vẽ canvas riêng).
> Cuộc trò chuyện: tiếp tục cuộc Neon đang mở (https://gemini.google.com/app/e3ef79bb86eb641f) nếu còn sống, không thì cuộc mới. Phần dưới `=====` là nội dung gửi.
> Quy tắc giữ nguyên: Claude không sửa file VFX; lỗi gửi lại Gemini, tối đa 3 lượt góp ý.

=====
Việc mới, cùng hợp đồng giao diện và quy tắc định dạng của đơn trước (không backtick, shader dạng mảng chuỗi join, comment //, chỉ import 'three' và file trong effects/ shaders/).

## Vấn đề (HUY đã xem ảnh thật)
Chim Lạc trên mặt trống đồng quá nhỏ, mờ, lẫn vào hoa văn nên không đọc ra là chim, nhìn thô. Cần làm lại cho RÕ và ĐẸP trong TẤT CẢ hiệu ứng có trống đồng.

## Yêu cầu hình chim Lạc
1. Hình chim Lạc kiểu trống đồng Ngọc Lũ: cổ dài cong, mỏ dài hơi cong xuống, mào, thân thon, cánh dang rộng vuốt ra sau, chân dài duỗi sau, đuôi xòe nan quạt dài. Dáng bay lượn thanh thoát, đầu hướng cùng chiều xoay.
2. Mỗi con LỚN: một con chiếm khoảng 22 phần trăm đường kính trống trở lên, vanh chim phải đọc rõ ngay từ camera trên cao trên màn hình 6,7 inch. Ít con mà to (từ 6 đến 8 con) tốt hơn nhiều con nhỏ. Các con cách đều, bay cùng chiều ngược kim đồng hồ, có thể trôi chậm.
3. ĐỤC XUYÊN: trong hình chim, mặt trống KHÔNG vẽ gì (alpha = 0), nhìn thấy trời mây và cảnh phía sau; mặt trống đồng đặc bao quanh. Quanh mép chim có viền sáng mảnh (dải glow vài phần trăm bán kính, mịn) để chim nổi bật, vẫn nhìn xuyên được ở giữa.
4. Hình chim dựng chính xác bằng SDF hoặc hợp các đoạn cong mượt (không răng cưa, không khối lồi lõm xấu). Hình dạng phải đẹp ở cả mức Thấp. Tự kiểm tra bằng cách tính toán, nếu cần dùng CanvasTexture vẽ đường cong Bezier một lần ở cấp module rồi dùng kênh alpha làm lỗ khuyết.
5. Phần còn lại của mặt trống giữ nguyên bố cục Đông Sơn (mặt trời 12 tia ở giữa, vanh chấm, vanh răng cưa), nhưng không để hoa văn khác chồng lên vùng chim.

## Phạm vi file
- Sửa `src/vfx/shaders/trong_dong_shader.js`: giữ nguyên tên export `TRONG_DONG_GLSL` và chữ ký hàm đang dùng (`trongDong(vec2 p, float t)` trả về độ phủ 0..1); các file `_khoi/dau_dat.js` và `effects/ket_gioi_phong_boss.js` đang import nó nên KHÔNG được làm hỏng. Nếu cần thêm hàm lấy riêng mặt nạ chim (ví dụ `lacMask(vec2 p, float t)`), thêm vào cùng file và xuất thêm, không đổi cái cũ.
- Sửa `src/vfx/effects/loi_kiep_troi.js`: dùng hình chim mới theo kiểu đục xuyên. Giữ nguyên toàn bộ camera 14,5 m, vị trí trống (tâm NDC y khoảng +0.56, mép trên không quá +0.92), mây, 3 nhịp, hợp đồng, budget.
- Không tạo hay ghi đè file nào khác. Nếu cần thêm file, nói rõ tên trước.

## Giao
Gửi mỗi file trong MỘT code block riêng, đầu mỗi block ghi tên file bằng một dòng chữ thường bên ngoài block. Không dùng backtick bên trong code. Nói ngắn gọn: chim to bao nhiêu phần trăm đường kính trống, có bao nhiêu con, viền glow rộng bao nhiêu.

---
## Kết quả (2026-12-16)
Neon cuộc cũ (e3ef79bb86eb641f) kẹt, không trả lời. Mở cuộc Neon mới https://gemini.google.com/app/403ab07c6038f89b, gửi đơn gộp (hợp đồng + yêu cầu trống + yêu cầu chim Lạc). Neon trả 2 file: `loi_kiep_troi.js` (45.879 ký tự, checksum -79002564) và `trong_dong_shader.js` (9.055 ký tự, checksum 1961929051), đều khớp khi chép về.
Gemini ghi: 6 chim, dài 29% đường kính trống (sải cánh 16,6%), viền glow lõi 0,85% + quầng 2,8% bán kính, 4 đến 5 draw call.
Đã thay vào repo (bản cũ giữ ở scratchpad), build qua, vfx-lab không lỗi; hiệu ứng dùng chung hàm trống đồng (`loi_kiep_giang` qua dau_dat, `ket_gioi_phong_boss`) chạy không lỗi.
Ảnh: `docs/anh-chup/1.7_p24_chim_lac_duc_xuyen_troi.jpg`, `..._dat.jpg`. Chờ HUY xem. Đã dùng 0 lượt góp ý cho đơn này.

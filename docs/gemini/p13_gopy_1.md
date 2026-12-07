# Phiên 13 – góp ý lượt 1

Đã chạy thử trong game: dáng lưỡi liềm, mép sắc, độ rộng rất tốt, giữ nguyên. Sửa 3 điểm:
1. Hành Kim (primary #f4e3a8, secondary #d9a441, dark #6b5320): phần thân vệt chém ra màu NÂU ĐỤC như bùn trên nền xanh lam, vì NormalBlending pha nhiều uDark và còn nhân tối thêm. Thân phải là VÀNG KIM rực, trong và sáng: bỏ uDark khỏi thân (chỉ dùng secondary -> primary -> glow), không nhân màu xuống dưới 1; muốn phía trong nhạt đi thì giảm ALPHA chứ không làm tối màu. Có thể dùng blending premultiplied (nửa normal nửa additive) để thân phát sáng mà không cháy trắng. Hành Hỏa hiện đã đẹp, phải vẫn đỏ cam rực.
2. Vệt tan quá nhanh: khoảng 60 ms sau khi quét xong đã gần như mất. Giữ thân vệt gần như nguyên vẹn trong 35% đầu nhịp fade, sau đó mới ăn mòn từ đuôi lên đầu.
3. toe_hat: gravity DƯƠNG là kéo xuống (vy -= gravity * dt). Đang truyền -4.5 và -3.5 nên tia bay ngược lên trời; đổi thành số dương.
Trả lời câu hỏi của bạn: rearWind quét TRƯỚC vệt chính (khởi đà xoay) là đúng; waveBlade phóng to nhẹ tới khoảng 1,08 lần.
Vẫn giữ quy tắc không backtick, shader bằng mảng chuỗi. Gửi lại ĐẦY ĐỦ các file có sửa, mỗi file một khối code, dòng đầu là đường dẫn.

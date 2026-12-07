# Phiên 8 – góp ý lượt 1 (Claude gửi Gemini)

GÓP Ý PHIÊN 8, LƯỢT 1. Code chạy không lỗi. Trả lời câu hỏi: giữ tỉ lệ mắt hiện tại. Đã xem từ camera thật:

1. _khoi/vong_no.js:
- Vòng sóng quay về camera (air ring) cắt vào mặt đất, lộ một ĐƯỜNG CẮT NGANG thẳng rất xấu ở nửa dưới, và cùng vòng trên đất tạo cảm giác bong bóng. Sửa: khi ground = true thì KHÔNG vẽ air ring; khi ground = false vẫn vẽ nhưng depthTest false. Tia và chớp cũng đặt depthTest false để không bị đất cắt ngang. API giữ nguyên.
- Vòng trên đất: mỏng dần khi lan, mép ngoài sắc, đuôi trong mờ.
2. dong_nhan_doi_hanh và dong_nhan_mua_dong: vụ nổ chạy quá chậm vì progress trải đều burst + fade. Cho progress vong_no đạt 0,85 ngay ở cuối nhịp burst, phần còn lại trong 30% đầu fade. Cảm giác phải là NỔ, dứt khoát.
3. dong_nhan_doi_hanh: vỏ nóng là quả trứng tròn che kín boss. Làm vỏ ôm thân hơn: bán kính ngang khoảng 0,95 × radius, giảm nền (0,28 xuống khoảng 0,08), giữ vân nứt và mép lan sáng để vẫn thấy thân tượng bên trong.
4. dong_nhan_mua_dong: khối đồng rơi quá nhỏ và mờ; cho đầu giọt rộng khoảng 0,9 m, đuôi dài 4–5 m, sáng hơn. Vũng đồng đạt bán kính khoảng 1,0 m, giữ trắng cam lâu hơn chút (tới 30% fade).
5. boss_cuong_no: hiện là 2–3 phiến đỏ phẳng đứng hai bên, cứng như tấm ván. Cần lửa khí cuồn cuộn thật: 3 lớp lưỡi lửa mềm quay về camera đặt sau và hai bên thân (shader nhiễu nhiều tầng trôi lên, mép bị xé thành ngọn, chân rộng đỉnh nhọn), ngọn cao thấp khác nhau, chân lửa ôm quanh bàn chân; màu đỏ sẫm ngoài rìa, đỏ tươi giữa, lõi cam rất ít. Thêm khói đỏ đen ở ngọn. Mặt trước thân boss vẫn nhìn rõ. Không để lộ cạnh thẳng của mặt phẳng.

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).

Tiếp tục hiệu ứng tt_dk_attack3 (nhịp 3 đoản kiếm, xoay người chém). Chỉ cần mã nguồn dạng văn bản.

Game vừa đổi vùng trúng cho bằng đúng đường kiếm thật. Với tt_dk_attack3, ctx nay là: range = 2.4 (hơn đầu kiếm một chút), angle = 300, swing = -1. direction là GIỮA cung quét, lệch khoảng 55 độ sang phải hướng nhìn của nhân vật, KHÔNG còn là hướng nhìn. timing mặc định 75 / 220 / 260 ms.

Yêu cầu của chủ dự án: vệt chém không được vượt ra ngoài range, và góc quét phải bằng đường vung kiếm.

Lỗi cần sửa:
1. waveBlade bay ra thêm 0.85 m theo direction và phóng to 1.08 lần: vượt xa đầu kiếm, lại bay lệch sang phải vì direction là giữa cung. Bỏ hẳn chuyển động bay và phóng to. Nếu giữ lớp này thì cho nằm yên, đồng tâm với nhân vật, mép ngoài không quá range, chỉ là ánh sáng lóe dọc mép lưỡi chém rồi tan; không thì bỏ luôn lớp này.
2. spawnSparks: tia lửa phóng ra xa theo direction. Cho tia bay chủ yếu theo chiều quét (tiếp tuyến của cung), rơi gần mép cung, không vượt quá range + 0.4 m.

Giữ nguyên mọi thứ khác: mainSlash, rearWind, groundScratch, màu, nhịp, budget, rung màn hình. Không sửa file khác.

Quy tắc như cũ: không dùng dấu backtick trong code, comment chỉ dùng //, không tạo object mới mỗi khung, dispose đủ.
Gửi lại ĐẦY ĐỦ file src/vfx/effects/tt_dk_attack3.js trong MỘT khối code, dòng đầu là comment ghi đường dẫn.

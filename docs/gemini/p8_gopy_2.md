# Phiên 8 – góp ý lượt 2 (Claude gửi Gemini)

GÓP Ý PHIÊN 8, LƯỢT 2. vong_no, dong_nhan_doi_hanh, dong_nhan_mua_dong: ĐẠT, rất đẹp, không sửa nữa. Chỉ còn boss_cuong_no:

Hiện là 3 tấm phẳng màu đỏ cam ĐẶC, một màu đều, chân bị cắt thẳng ngang, đứng im như hình cắt giấy. Cần viết lại phần lửa theo hướng khác:
- Bỏ các tấm phẳng lớn. Dùng nhiều CỤM LỬA KHÍ mềm chồng nhau: một InstancedMesh khoảng 14 / 26 / 44 quad quay về camera, mỗi quad 0,7–1,3 m, sinh liên tục quanh chân và thân boss (vòng bán kính 0,7–1,15 × radius, ưu tiên phía sau và hai bên so với camera ở +X +Z; phía trước chỉ ở thấp dưới 0,8 m), trôi lên tới range + 0,6 m trong 0,7–1,1 giây, vừa lên vừa thu nhỏ, hẹp lại và xoay nhẹ. Tính số quad này vào budget (giảm tàn lửa tương ứng).
- Hình mỗi quad trong fragment shader: giọt lửa (tròn ở dưới, nhọn ở trên) có mép bị nhiễu value-noise 2 tầng ăn mòn theo tuổi hạt; alpha mềm về 0 ở mọi cạnh quad, tối đa khoảng 0,5 để các cụm chồng nhau tạo đậm nhạt.
- Màu theo tuổi: lõi đỏ tươi 0xff3a1e lúc mới sinh, đỏ sẫm 0x9c0d12 ở giữa, khói đen đỏ 0x2a0406 ở cuối. Nửa số quad AdditiveBlending (lửa), nửa NormalBlending (khói), 2 InstancedMesh.
- Giữ: tia đỏ bắn lên định kỳ, tàn lửa, hai mắt đỏ.
- Nhìn tổng thể phải ra một con boss bốc khí đỏ cuồn cuộn, thân và mặt vẫn thấy rõ, không có cạnh thẳng nào.

Chỉ gửi lại boss_cuong_no.js ĐẦY ĐỦ, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).

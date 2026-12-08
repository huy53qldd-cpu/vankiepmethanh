Đã chạy thử lua_den trên trụ thật trong game, không lỗi console, đủ 2–3 draw call, tắt đúng. Nhưng hình CHƯA ĐẠT, cần sửa 4 điểm:

1. HÌNH: hai lưỡi lửa uốn ra ngoài qua ô cửa nhìn từ camera thành 2–3 cánh hoa sen / cánh bướm rời nhau, không ai nhận ra là lửa. Dải cong trong không gian 3D không hợp góc nhìn này. Hãy BỎ hết các dải cong và 2 tấm chéo, thay bằng MỘT ngọn lửa duy nhất trên tấm phẳng quay hẳn về camera (faceFixedCamera):
- Gốc lửa (đáy tấm) nằm giữa góc trước của bệ ô đèn, tức khoảng origin + (radius * 0.8, 0.02, radius * 0.8). Ngọn lửa hướng thẳng lên trên màn hình.
- Rộng khoảng 2.6 * radius, cao khoảng 2.4 * range (hiện đang quá nhỏ, từ xa chỉ thấy một đốm).
- Mái và cột góc của lồng đèn KHÔNG được cắt ngọn lửa: trong vertex shader kéo độ sâu về phía camera khoảng 0.6 m mà không đổi vị trí trên màn hình. Cách làm: tính clip của điểm gốc, tính thêm clip của điểm dịch mvPos.z + 0.6, rồi gl_Position = clip gốc với z = (clipDịch.z / clipDịch.w) * clipGốc.w. Vẫn depthTest để tường và nhân vật đứng phía trước che được.
- Kết quả mong muốn: một ngọn lửa đuốc mập ở gốc, nhọn ở đầu, bùng ra từ ô đèn, liếm lên mép mái.

2. DÁNG: thân hiện trơn nhẵn. Phải thấy rõ 1 lưỡi chính cao và 1–2 lưỡi phụ thấp hơn hai bên, tách ra nhập vào liên tục; đầu ngọn lắc sang hai bên; mép khá sắc (kiểu tranh vẽ), không nhòe như sương.

3. MÀU: đang ra hồng da và trắng hồng. Lý do: pha primary với glow trong không gian linear làm tăng cả kênh xanh dương. Màu nhìn thấy trên màn hình (sRGB) phải là: lõi gần gốc vàng kem khoảng #ffe08a (nhỏ, không quá 1/5 diện tích), thân vàng cam #ffb03a, phần trên cam #f5801e, viền mảnh và đầu ngọn cam đỏ #d04a12. Cách pha từ palette: giữ kênh r, b của primary, chỉ kéo kênh g của primary lên dần về phía g của glow; kênh b của lõi tối đa khoảng 0.25 (linear). Không chỗ nào trắng.

4. VÒNG LẶP 64 GIÂY: noise liền mạch, nhưng sin(uTime * 4.18879), sin(uTime * 2.5), cos(uTime * 2.1) và fract(uTime * speed) của tàn lửa không tròn chu kỳ sau 64 giây nên sẽ giật một lần mỗi 64 giây. Chọn tần số sao cho tần số * 64 là số nguyên vòng.

Quầng sáng: giữ, đặt cùng tâm giữa thân lửa, cũng kéo độ sâu như trên, màu cam vàng (không hồng). Tàn lửa: giữ, bay lên từ thân ngọn lửa, cũng kéo độ sâu.

Trả lời câu hỏi của bạn: lồng đèn vuông luôn đặt theo trục thế giới, không cần xoay. Mức Thấp: giữ như hiện tại (lửa và tàn lửa, bỏ quầng sáng).

Gửi lại ĐẦY ĐỦ cả 2 file, vẫn theo quy tắc định dạng cũ (không backtick, shader bằng mảng chuỗi nháy đơn, comment //).

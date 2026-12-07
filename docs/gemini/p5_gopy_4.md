# Phiên 5 – góp ý lượt 4 (Claude gửi Gemini)

GÓP Ý PHIÊN 5, LƯỢT 4 (lượt thêm, chủ dự án đã đồng ý). tinh_anh_tach_doi: độ rõ và màu ĐẠT, giữ nguyên. Chỉ sửa lỗi kỹ thuật:

1. Vệt sọc nhấp nháy trên thân bóng, và khi quái quay mặt về camera (direction = (0.707, 0, 0.707)) thì mất hẳn nửa trước của bóng. Nguyên nhân: lượt ghi depth (colorWrite false) và lượt vẽ màu dùng hai shader khác nhau nên độ sâu lệch nhau chút ít, lượt màu bị loại ngẫu nhiên. Đã thử trên trang: thêm vào vật liệu depth polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 thì hết sọc trên thân bóng. Để chắc chắn hơn, hãy cho lượt depth dùng CHÍNH vertex shader của lượt màu (ShaderMaterial, cùng vertexShader, cùng uniform ảnh hưởng vị trí nếu có) và vẫn giữ polygonOffset.
2. Mặt trên của bóng nằm trùng độ cao với mặt trên thân quái thật nên chỗ chồng lên nhau bị sọc. Hạ cả bóng xuống 0,03 × scale (hoặc thu hình còn 0,97) để phần chồng lên thân quái nằm hẳn bên trong và bị thân quái che, không còn mặt nào trùng nhau.
3. Hai bóng chồng lên nhau không được loại lẫn nhau thành mảng: kiểm tra lại renderOrder của 4 mesh.
4. Đốm khói trên lưng đang là những cục tròn sẫm rời: tăng cỡ lên 0,8 × scale và giảm opacity còn 0,22.

Chỉ gửi lại file đã sửa, ĐẦY ĐỦ từng file, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision). Giữ nguyên các export mà hiệu ứng khác đang dùng.

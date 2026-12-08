Mũi tên đẹp, đọc rõ hình, giữ nguyên thân tên, đầu tên, lông vũ và quầng đầu tên. Chỉ cần sửa 4 điểm dưới đây. Vẫn chỉ cần mã nguồn dạng văn bản.

1. LỖI: _prevOrigin là biến cấp module nhưng giữ trạng thái giữa các khung hình. Khi 2 hoặc 3 mũi tên cùng bay, chúng ghi đè lên nhau, flownDist nhảy lên vài mét. Chuyển thành const prevOrigin = new THREE.Vector3() nằm trong create(). Các biến tạm khác cũng cần kiểm tra: _dir được dùng trong triggerFadeBurstParticles thì phải vừa được tính cho chính mũi tên đó.

2. Vệt đuôi gần như không thấy ở cỡ game: vệt bắt đầu từ đầu tên, dài 12 * radius, mà thân tên đã che mất 6 * radius, phần còn lại thì đã mờ hết. Muốn: phần thấy được nằm SAU đuôi tên. Vệt dài tối đa 22 * radius tính từ đầu tên (vẫn không dài hơn quãng đường đã bay cộng chiều dài thân tên), sáng nhất ngay sau lông vũ rồi mới mờ và nhọn dần, rộng khoảng 1.1 * radius. Đoạn chạy dọc thân tên chỉ là viền sáng nhẹ, để thân tên vẫn rõ.

3. Hạt không thấy được: aSize 0.065 * 180 / 14.5 ra khoảng 0.8 điểm ảnh. Camera game: fov 40 độ, cách 14.5 m, màn hình cao khoảng 428 điểm CSS, pixel ratio tối đa 2. Muốn hạt to 3 đến 5 điểm CSS lúc mới sinh rồi nhỏ dần, có clamp để không to quá 6 điểm CSS. Hạt đã tắt (aAlpha bằng 0) không được vẽ ra chấm nào.

4. Giá trị dự phòng của charge đổi từ 90 thành 150 (game vẫn luôn truyền ctx.timing, nhịp 3 khoảng 290 ms).

Số lượt vẽ và ngân sách hạt giữ nguyên. Không dùng dấu backtick, shader viết bằng mảng chuỗi nháy đơn, comment chỉ dùng hai dấu gạch chéo. Gửi lại đầy đủ 2 file: src/vfx/shaders/mui_ten_shader.js và src/vfx/effects/tt_cg_attack.js, mỗi file một khối code.

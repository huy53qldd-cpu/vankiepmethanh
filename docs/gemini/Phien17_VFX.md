# GEMINI – PHIÊN 17

> Đã gửi 2026-12-08: https://gemini.google.com/app/f0d3773d56403462. Model 4 Neon. Phần dưới `=====` là nội dung gửi đi. Hào quang quanh Mảnh ngọc tàn phiến trên tay (HUY yêu cầu 2026-12-08: ngọc bé bằng hai ngón tay, outer glow khoảng 300%).

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại. Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

Dự án: game nhập vai web 3D tiên hiệp Việt. Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (chuẩn iPhone 13 Pro Max, Safari).
Camera hướng CỐ ĐỊNH: nằm phía +X +Z của nhân vật (yaw 45 độ), nhìn xuống 55 độ, cách 11,5 m, fov 40, chỉ trượt theo nhân vật.
Nền: thành gạch cổ trong rừng đêm, ánh trăng xanh lạnh, lửa đèn ấm. Game ĐÃ CÓ bloom (ngưỡng sáng 0,8): nhiều lớp additive chồng nhau cháy thành mảng trắng bệt ngay, mất màu hành.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision.
- Comment chỉ dùng //.

## Việc của phiên 17: hào quang quanh mảnh ngọc trên tay (hiệu ứng DUY TRÌ và BÁM)
1. src/vfx/shaders/hao_quang_ngoc_shader.js: shader
2. src/vfx/effects/hao_quang_ngoc.js: hiệu ứng

### Bối cảnh
Nhân vật cầm vũ khí là một mảnh ngọc cổ nhỏ bằng hai ngón tay, lơ lửng trên lòng bàn tay. Mảnh ngọc là model 3D có sẵn, màu trắng sữa, tự sáng nhẹ. Hiệu ứng này chỉ vẽ ÁNH SÁNG TỎA RA quanh nó, giống "Outer Glow" trong Photoshop, rộng khoảng 300%. Chỉ có 1 cái trong cả game, hiện suốt lúc cầm vũ khí này.
- ctx.origin = TÂM mảnh ngọc, game cập nhật MỖI KHUNG (đi theo bàn tay, có lúc chuyển nhanh từ tay này sang tay kia). Đọc lại trong update(), không giữ bản chép, không làm trễ.
- ctx.radius = nửa chiều cao mảnh ngọc, khoảng 0,045 m. Quầng sáng NHÌN THẤY ĐƯỢC có bán kính đúng 3 lần radius, mờ dần về 0 ở mép. MỌI kích thước tính theo radius.
- ctx.element: một trong 5 hành, chỉ khác màu.

### Hình ảnh mong muốn
- Quầng sáng mềm, mịn, hơi dịu như ánh ngọc trong đêm: sát viên ngọc sáng nhất (màu glow pha primary), ra ngoài là màu primary rồi tan vào nền. Không có mép cứng, không vòng tròn viền, không tia nhọn, không hạt tròn to.
- Trên viên ngọc (trong bán kính 0,8 lần radius) quầng chỉ phủ rất nhẹ để vẫn thấy màu ngọc, không cháy thành đốm trắng bệt.
- Mép quầng hơi cuộn rất nhẹ như linh khí (1 lần noise đơn giản), thở chậm khoảng 2,5 giây một nhịp, độ sáng dao động khoảng 15%.
- Trên điện thoại cả quầng chỉ rộng khoảng 30 điểm ảnh, nền tối có ánh trăng xanh và ánh lửa cam: phải NHẬN RA NGAY có một đốm ngọc đang tỏa sáng, đúng màu hành, kể cả hành Thổ. Đủ rõ nhưng không lấn viên linh khí bay ra khi đánh.
- Tấm vẽ quay về camera cố định, đẩy về phía camera khoảng 2 lần radius để bàn tay không cắt ngang quầng; depthTest bình thường để thân người che được khi tay ở sau lưng.

### Nhịp
- Timing 250 / 1000 / 250 ms. charge: quầng lớn và sáng dần. burst: giữ liên tục không giới hạn thời gian (vài chục phút), không giật ở mốc 1000 ms; thời gian đưa vào shader phải cuộn lại liền mạch hoặc giữ đủ độ chính xác trên điện thoại. fade: co lại và tắt.
- Mỗi lần nhân vật ra đòn, game gọi lại onPhase('burst') khi đang ở nhịp burst: quầng bùng sáng thêm khoảng 60% và to thêm khoảng 25% rồi êm dần về cũ trong 250 ms. Lần gọi đầu tiên (từ charge sang burst) thì không bùng. Không trả về shake.
- Game có thể gọi dispose bất cứ lúc nào.

### Phải nhẹ
- budget { low: 0, mid: 0, high: 0 }: không dùng hạt.
- ĐÚNG 1 draw call ở cả 3 mức. Fragment shader tối đa 1 lần lấy noise giá trị đơn giản. Không texture.

## Hợp đồng giao diện, tuân thủ tuyệt đối
export default { id: 'hao_quang_ngoc', budget: { low, mid, high }, create(ctx) { return { update(dt, phase, tMs) {}, onPhase(phase) {}, isDone() { return false; }, dispose() {} }; } };
- ctx = { scene, quality: 'low'|'mid'|'high', element, palette: { primary, secondary, glow, dark } (THREE.Color), origin (Vector3), direction (Vector3), targetPoint, radius (m), timing: { charge, burst, fade } (ms), angle, range (m), swing }.
- Màu chỉ lấy từ ctx.palette. LƯU Ý: THREE.Color giữ giá trị LINEAR, còn ShaderMaterial không tự đổi sang sRGB. Cuối fragment shader phải có dòng '#include <colorspace_fragment>' sau khi gán gl_FragColor.
- dt tính bằng GIÂY, tMs = ms từ lúc phát. Khi phát: create(ctx), onPhase('charge') ngay; hết charge gọi onPhase('burst'); hiệu ứng DUY TRÌ giữ nhịp burst tới khi game gọi release, lúc đó onPhase('fade'); hết fade gọi dispose(). Hiệu ứng không tự chuyển sang fade. Trong nhịp fade, tự cộng dt để đo thời gian fade.
- Không ghi đè ctx.origin / direction / palette.
- effects import './_khoi/...' và '../shaders/...'.

Quy tắc:
- Chỉ dùng three (import * as THREE from 'three'). Không render target, không đèn. Không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, ổn khi đổi ±50%. KHÔNG dùng màu tím.
- Geometry / material gốc tạo 1 lần ở cấp module; cần uniform riêng thì material.clone() và dispose bản clone. Không tạo object mới mỗi khung. dispose() KHÔNG dispose đồ dùng chung.
- GLSL: smoothstep luôn edge0 < edge1; pow không nhận cơ số âm; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu lần nữa. Quầng dùng AdditiveBlending, độ sáng vừa phải để giữ màu hành. depthWrite: false, side: DoubleSide.
- Vật thể di chuyển nhanh: đặt frustumCulled = false.

## Khối đã có (dùng lại, KHÔNG viết lại, KHÔNG sửa), named export
- ./_khoi/camera_facing.js: faceFixedCamera(obj, roll): xoay mặt phẳng (mặc định hướng +Z) quay về camera cố định; hằng số CAMERA_YAW = PI / 4, CAMERA_PITCH = 55 độ (rad).

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file, mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN là comment ghi đường dẫn, ví dụ // src/vfx/effects/hao_quang_ngoc.js.
2. Mô tả ngắn từng lớp, số draw call.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi.

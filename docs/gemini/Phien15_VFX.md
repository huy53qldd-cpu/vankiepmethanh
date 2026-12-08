# GEMINI – PHIÊN 15

> Cuộc trò chuyện mới, model 4 Neon. Phần dưới `=====` là nội dung gửi đi. Việc 2.8: mũi tên của Cung gỗ (tt_cg).

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại. Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

Dự án: game nhập vai web 3D tiên hiệp Việt. Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (chuẩn iPhone 13 Pro Max, Safari).
Camera hướng CỐ ĐỊNH: nằm phía +X +Z của nhân vật (yaw 45 độ), nhìn xuống 55 độ, cách 11,5–14,5 m, fov 40, chỉ trượt theo nhân vật. 1 m trên màn hình chỉ khoảng 70 điểm ảnh; chi tiết mảnh dưới 4 cm gần như không thấy.
Nền: thành gạch cổ trong rừng đêm, sàn gạch nung nâu đỏ và rêu, ánh trăng xanh xen ánh lửa. Game ĐÃ CÓ bloom (ngưỡng sáng 0,8): nhiều lớp additive chồng nhau cháy thành mảng trắng bệt ngay.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision.
- Comment chỉ dùng //.

## Việc của phiên 15: mũi tên cung gỗ (hiệu ứng DUY TRÌ và BÁM)
1. src/vfx/shaders/mui_ten_shader.js: shader vệt sáng, đầu tên
2. src/vfx/effects/tt_cg_attack.js: hiệu ứng

### Cách game dùng
- Đánh thường bằng cung gỗ, 1,6 phát mỗi giây, tối đa 3 mũi tên cùng tồn tại. Hiệu ứng TỰ VẼ CẢ MŨI TÊN, game không có model mũi tên.
- ctx.origin = vị trí ĐẦU MŨI TÊN (cao khoảng 1,2 m so với mặt đất y = 0), thân tên kéo dài về phía -ctx.direction. Cả ctx.origin và ctx.direction đều được game đổi giá trị MỖI KHUNG HÌNH: phải đọc lại trong update(), không lưu bản sao lúc create.
- direction gần như nằm ngang, đổi hướng nhẹ khi bay (đạn bám mục tiêu), có thể theo mọi hướng trên màn hình.
- ctx.radius = 0,15 ở nhịp 1 và 2, 0,1875 ở nhịp 3 (mũi tên lớn hơn 25%). MỌI kích thước tính theo radius.
- Trúng quái thì game đã phát thêm hiệu ứng tia tóe riêng (tia_trung_don), nên phần fade của mũi tên phải gọn, không làm vụ nổ.

### Ba nhịp, timing 90 / 400 / 250 ms
- charge (90 ms): mũi tên đang gác trên cung, đi theo tay nhân vật. Đầu mũi tên sáng dần lên màu hành. Chưa có vệt đuôi.
- burst: mũi tên bay 28 m/s, tối đa 11 m, giữ tới khi game gọi release (không phụ thuộc mốc 400 ms). Thân tên thấy rõ, kéo theo vệt sáng MẢNH màu hành, dài khoảng 12 * radius, thon dần về đuôi. Vệt không được mọc ngược ra sau cung: chiều dài vệt = nhỏ hơn giữa độ dài tối đa và quãng đường đã bay từ lúc burst (tự cộng khoảng cách origin di chuyển mỗi khung). Vài hạt sáng nhỏ rơi lại dọc đường bay.
- fade (250 ms): mũi tên dừng (origin đứng yên). Thân tên tan nhanh trong khoảng 80 ms đầu, vệt co nhanh về đầu tên, 5–10 hạt sáng màu hành bung nhẹ rồi RƠI XUỐNG ĐẤT (y khoảng 0,04) và tắt trước khi hết nhịp.
- onPhase('burst') có thể bị gọi lại: bỏ qua. Không trả về shake.

### Hình ảnh mong muốn
- Mũi tên Việt cổ đơn sơ: thân tre vàng nâu, đầu tên nhọn hình lá, đuôi 3 cánh lông vũ trắng ngà. Dài khoảng 6 * radius (0,9 m), thân dày khoảng 0,3 * radius để thấy được từ xa. Nhìn từ trên chéo xuống vẫn nhận ra mũi tên, không phải một vạch sáng.
- Thân và cánh lông vũ giữ màu thật (vẽ bằng NormalBlending hoặc vật liệu đục, tự sáng vừa phải, không cần đèn). Chỉ đầu tên phát sáng màu hành, có một quầng sáng nhỏ.
- Vệt đuôi: dải phẳng luôn xoay bề mặt về phía camera, lõi sáng mảnh màu palette.glow, hai bên màu palette.primary; đây là vũ khí khởi đầu nên thanh thoát, KHÔNG dày, không cháy trắng.
- 5 hành chỉ đổi màu theo ctx.palette: Kim #f4e3a8, Mộc #3fd7a0, Thủy #55aaff, Hỏa #ff7a2e, Thổ #d2a45a (primary).

### Phải nhẹ
- budget { low: 8, mid: 16, high: 28 } (số hạt mỗi mũi tên).
- Mỗi mũi tên TỐI ĐA 4 draw call (mức Thấp tối đa 3). Gộp thân, đầu, cánh vào một geometry có màu đỉnh. Không texture. Shader đơn giản.

## Hợp đồng giao diện, tuân thủ tuyệt đối
export default { id: 'tt_cg_attack', budget: { low, mid, high }, create(ctx) { return { update(dt, phase, tMs) {}, onPhase(phase) {}, isDone() { return false; }, dispose() {} }; } };
- ctx = { scene, quality: 'low'|'mid'|'high', element, palette: { primary, secondary, glow, dark } (THREE.Color), origin (Vector3), direction (Vector3 chuẩn hóa), targetPoint, radius (m), timing: { charge, burst, fade } (ms), angle, range, swing }.
- LƯU Ý màu: THREE.Color giữ giá trị LINEAR, còn ShaderMaterial không tự đổi sang sRGB. Cuối fragment shader phải có dòng '#include <colorspace_fragment>' sau khi gán gl_FragColor.
- dt tính bằng GIÂY, tMs = ms từ lúc phát. Khi phát: create(ctx), onPhase('charge') ngay; hết charge gọi onPhase('burst'); giữ burst tới khi game gọi release, lúc đó onPhase('fade'); hết fade gọi dispose(). Hiệu ứng không tự chuyển sang fade. Trong nhịp fade, tự cộng dt để đo thời gian.
- Không ghi đè ctx.origin / direction / palette.
- effects import './_khoi/...' và '../shaders/...'.

Quy tắc:
- Chỉ dùng three (import * as THREE from 'three'). Không render target, không đèn. Không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, ổn khi đổi ±50%. KHÔNG dùng màu tím.
- Geometry / material gốc tạo 1 lần ở cấp module; cần uniform riêng thì material.clone() và dispose bản clone. dispose() KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung (dùng biến tạm cấp module).
- GLSL: smoothstep luôn edge0 < edge1; pow không nhận cơ số âm; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu lần nữa. Lớp trong suốt: depthWrite: false, side: DoubleSide. frustumCulled = false cho mọi mesh.

## Khối đã có (dùng lại nếu cần, KHÔNG viết lại, KHÔNG sửa), named export
- ./_khoi/camera_facing.js: faceFixedCamera(obj, roll): xoay mặt phẳng (mặc định hướng +Z) quay về camera cố định; hằng số CAMERA_YAW = PI / 4, CAMERA_PITCH = 55 độ (rad).

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file, mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN là comment ghi đường dẫn, ví dụ // src/vfx/effects/tt_cg_attack.js.
2. Mô tả ngắn từng lớp, số hạt và số draw call ở 3 mức.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi.

# GEMINI – PHIÊN 13

> Cuộc trò chuyện mới, model 4 Neon. Phần dưới `=====` là nội dung đã gửi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại. Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

Dự án: game nhập vai web 3D tiên hiệp Việt. Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (chuẩn iPhone 13 Pro Max, Safari).
Camera CỐ ĐỊNH: nằm phía +X +Z của nhân vật (yaw 45 độ), nhìn xuống 55 độ, cách 14,5 m, fov 40. Nhân vật cao 2 m, chiếm khoảng 1/5 chiều cao màn hình; chi tiết mảnh dưới 4 cm gần như không thấy.
Nền map là đá xanh lam xám tối khoảng 0x3a4a68, ánh trăng lạnh. Game ĐÃ CÓ bloom (ngưỡng sáng 0,8): nhiều lớp additive chồng nhau cháy thành mảng trắng bệt ngay. Phải giữ MÀU HÀNH (palette.primary, palette.secondary) thấy rõ, lõi trắng chỉ là một đường mảnh sát mép lưỡi.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision.
- Comment chỉ dùng //.

## Việc của phiên 13: vệt chém đoản kiếm RỘNG và MẠNH (viết mới hoàn toàn, thay 2 file cũ)
1. src/vfx/shaders/chem_rong_shader.js: shader vệt chém dùng chung cho 2 file dưới
2. src/vfx/effects/tt_dk_attack.js: nhịp 1, 2
3. src/vfx/effects/tt_dk_attack3.js: nhịp 3
Có thể thêm 1 khối src/vfx/effects/_khoi/chem_rong.js nếu cần dùng chung.

Chủ dự án chê bản cũ: vệt chém quá nhỏ, hời hợt, không thấy sức mạnh. Bản mới phải cho cảm giác lưỡi kiếm xé gió: hình lưỡi liềm dày ở giữa, nhọn hai đầu, mép ngoài sắc; phía trong là kiếm khí màu hành có nhiều sợi gió kéo dài theo cung; đuôi rách thành vệt (noise kéo giãn theo chiều cung) rồi bị ăn mòn dần khi tan, KHÔNG phải dải phẳng đều và không mờ đều cả mảng. Nhân vật và quái phía trong vẫn nhìn thấy được.
Quy ước: cung nằm trong mặt phẳng XZ của mesh, +Z là hướng chém, theta = (u - 0.5) * gócRad * swing, x = sin(theta) * r, z = cos(theta) * r, u = 0 là đầu vệt, u = 1 là cuối vệt. mesh.rotation.order = 'YXZ', rotation.y = atan2(direction.x, direction.z). Góc và bán kính lấy từ ctx.angle, ctx.range, không chặn trần.

### tt_dk_attack: nhịp 1 và 2, chém chéo từ trên xuống
- ctx: origin = chân người chơi (đứng yên), angle = 120, range = radius = 3,2. Timing 60 / 120 / 200 ms. budget { low: 40, mid: 100, high: 250 }. 2 nhát mỗi giây.
- swing = -1: từ TRÁI TRÊN xuống PHẢI DƯỚI của nhân vật. swing = 1: từ PHẢI TRÊN xuống TRÁI DƯỚI. Vẽ cung khoảng angle + 15 độ. Nghiêng mặt phẳng bằng rotation.z = tilt * swing với tilt khoảng -0,32 (âm = đầu vệt cao, cuối vệt thấp); tâm cao 1,1 m; mép thấp không chui xuống đất.
- Tụ lực: một tia lóe nhỏ ở đầu vệt trên cao. Bùng nổ: vệt chính, thêm vệt gió mờ sát đất (cao 0,06 m) đúng angle và range để thấy vùng trúng, tia màu hành văng theo chiều chém. Trả về { shake: 0.06 }.

### tt_dk_attack3: nhịp 3, xoay trọn một vòng chém ngang
- ctx: angle = 150, range = radius = 3,2, swing = -1 (vẫn đúng nếu swing = 1). Timing 75 / 140 / 260 (charge có thể 40–80). budget { low: 60, mid: 140, high: 320 }.
- BÁM trong nhịp charge: ctx.origin còn thay đổi tới hết charge, đọc lại trong update() và chốt vị trí ở onPhase('burst').
- Nhân vật xoay cả người 360 độ. Vệt chính nằm ngang, cao 1 m, phủ angle + 20 độ phía trước, dày hơn nhịp thường 1,5 lần. Sau lưng chỉ có vệt gió mảnh, mờ, nối tiếp cho thấy cú xoay (phía sau KHÔNG gây sát thương nên không được sáng).
- Cuối burst: một lưỡi kiếm khí mảnh hình cung tách ra, lao tới trước thêm khoảng 0,8 m rồi tan trong fade.
- Vệt xước sáng sát đất theo cung, tia màu hành văng theo chiều chém. Trả về { shake: 0.2 }. Phải thấy ngay là đòn mạnh nhất chuỗi.

## Hợp đồng giao diện, tuân thủ tuyệt đối
Mỗi hiệu ứng là 1 file src/vfx/effects/<vfxId>.js:
export default { id: 'trùng tên file', budget: { low, mid, high }, create(ctx) { return { update(dt, phase, tMs) {}, onPhase(phase) {}, isDone() { return false; }, dispose() {} }; } };
- ctx = { scene, quality: 'low'|'mid'|'high', element, palette: { primary, secondary, glow, dark } (THREE.Color), origin (Vector3), direction (Vector3 chuẩn hóa), targetPoint, radius (m), timing: { charge, burst, fade } (ms), angle (độ), range (m), swing (1 | -1) }.
- dt tính bằng GIÂY, tMs = ms từ lúc phát. Khi phát: create(ctx), onPhase('charge') ngay; hết charge gọi onPhase('burst'); hết charge + burst gọi onPhase('fade'); hết cả 3 gọi dispose().
- Không ghi đè ctx.origin / direction / palette.
- effects import './_khoi/...' và '../shaders/...'; file trong _khoi import '../../shaders/...'.

Quy tắc:
- Chỉ dùng three (import * as THREE from 'three'). Không render target, không PointLight. Không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, ổn khi đổi ±50%. Hạt không bị cắt ngang lúc dispose. KHÔNG dùng màu tím.
- Không vượt budget. Mức Thấp vẫn đẹp, chỉ bớt hạt và lớp phụ. Tối đa khoảng 7 draw call mỗi hiệu ứng.
- Geometry / material gốc tạo 1 lần ở cấp module; cần uniform riêng thì material.clone() và dispose bản clone. dispose() KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung.
- GLSL: smoothstep luôn edge0 < edge1; pow không nhận cơ số âm; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu lần nữa. depthWrite: false, side: DoubleSide, frustumCulled = false.

## Khối đã có (dùng lại, KHÔNG viết lại, KHÔNG sửa), named export
- ./_khoi/camera_facing.js: faceFixedCamera(obj, roll): xoay mặt phẳng quay về camera.
- ./_khoi/toe_hat.js: createToeHat(scene, { origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }) trả về { update(dt), isFinished(), dispose() }. Tia additive, sinh MỘT LẦN lúc tạo.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file, mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN là comment ghi đường dẫn, ví dụ // src/vfx/effects/tt_dk_attack.js.
2. Mô tả ngắn từng lớp, số hạt ở 3 mức.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi.

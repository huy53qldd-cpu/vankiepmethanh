# GEMINI – PHIÊN 14

> Cuộc trò chuyện mới, model 4 Neon. Phần dưới `=====` là nội dung gửi đi. Việc 2.5e: lửa trong ô đèn trụ biểu của phòng mẫu.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại. Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

Dự án: game nhập vai web 3D tiên hiệp Việt. Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (chuẩn iPhone 13 Pro Max, Safari).
Camera hướng CỐ ĐỊNH: nằm phía +X +Z (yaw 45 độ), nhìn xuống 55 độ, cách nhân vật 11,5 m, fov 40, chỉ trượt theo nhân vật. Trụ ở gần mép trên màn hình được nhìn thoải hơn (khoảng 35–45 độ), ở mép dưới thì dốc hơn.
Nền: có hai kiểu cảnh, phòng gạch nung tối ấm, và thành gạch cổ ngoài trời trong rừng đêm (ánh trăng xanh lạnh, lửa đèn là điểm ấm nổi bật). Lửa phải đẹp trên cả hai. Game ĐÃ CÓ bloom (ngưỡng sáng 0,8): nhiều lớp additive chồng nhau cháy thành mảng trắng bệt ngay.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision.
- Comment chỉ dùng //.

## Việc của phiên 14: ngọn lửa trong ô lồng đèn (hiệu ứng DUY TRÌ)
1. src/vfx/shaders/lua_den_shader.js: shader ngọn lửa
2. src/vfx/effects/lua_den.js: hiệu ứng

### Bối cảnh
Trụ biểu kiểu Bắc Bộ bằng gạch và vữa cũ, trên đỉnh có lồng đèn vuông bằng đá, 4 mặt đều có ô cửa trống (các mặt quay về +X, -X, +Z, -Z), trên là mái nhỏ chìa ra. Lửa cháy bên trong lồng đèn. Phòng mẫu có 5 trụ, ngoài map có thể 8 ngọn cùng hiện trên màn hình.
- ctx.origin = TÂM ĐÁY ô đèn (cao khoảng 1,9 m). ctx.radius = nửa bề rộng ô đèn (0,18 m). ctx.range = chiều cao ô đèn (0,36 m). Mọi kích thước tính theo radius và range, vì model trụ thật có thể to nhỏ khác.
- Element luôn là 'hoa'.

### VẤN ĐỀ PHẢI GIẢI QUYẾT: mái che mất lửa
Mái chìa ra khoảng 0,13 m quanh ô đèn. Camera nhìn từ trên xuống nên một ngọn lửa đặt đúng tâm ô đèn gần như bị mái che hết, chỉ thấy phần đáy. Vì vậy cần:
- Ngọn lửa chính trong lòng ô đèn, depthTest bình thường, đá che được.
- Lưỡi lửa liếm ra ngoài qua 2 ô cửa quay về camera (mặt +X và mặt +Z), bắt đầu từ bệ cửa, uốn ra ngoài rồi vươn lên, đầu ngọn lên tới ngang mép mái hoặc cao hơn một chút. Đây là phần người chơi nhìn thấy nhiều nhất: phải ra hình NGỌN LỬA rõ ràng, rộng gần bằng ô cửa, KHÔNG phải miếng vuông sáng hay đốm tròn mờ.
- Một quầng sáng ấm mềm, nhỏ (bán kính khoảng 2,5 lần radius), yếu, đẩy về phía camera để phủ nhẹ lên đá quanh ô đèn. Không được làm mờ hình ngọn lửa.

### Hình ảnh mong muốn
- Lửa đuốc kiểu tranh sơn mài: gốc và lõi vàng kem, thân vàng cam ấm, chỉ đầu ngọn và viền ngoài ngả cam đỏ. Cảm giác chung là CAM VÀNG ẤM, không đỏ, không trắng bệt.
- Dáng giọt nước nhọn đầu, mép rách thành 2–3 lưỡi nhỏ, uốn và tách liên tục nhờ noise trôi lên. Cháy êm, hơi phập phồng, không nhấp nháy gắt.
- Thỉnh thoảng có vài tàn lửa nhỏ bay lên rồi tắt.
- Ngọn lửa trên màn hình chỉ cao khoảng 30–50 điểm ảnh: hình khối phải to, rõ, ít chi tiết vụn.
- Các ngọn phải lệch nhịp nhau (hạt giống lấy từ vị trí origin, không dùng chung một nhịp).

### Nhịp
- Timing 400 / 1000 / 600 ms. charge: lửa bén lên từ nhỏ tới đủ cỡ. burst: cháy liên tục KHÔNG giới hạn thời gian (vài chục phút), không giật ở mốc 1000 ms; thời gian đưa vào shader phải cuộn lại một cách liền mạch hoặc giữ đủ độ chính xác trên điện thoại. fade: lửa thấp dần, co về đáy rồi tắt, tàn lửa tắt theo; KHÔNG mờ đều cả mảng.
- onPhase('burst') có thể bị gọi lại: bỏ qua, không làm gì. Không trả về shake.

### Phải nhẹ
- budget { low: 3, mid: 6, high: 12 } (số tàn lửa mỗi ngọn).
- Mỗi ngọn TỐI ĐA 3 draw call (mức Thấp tối đa 2). Gộp các lưỡi lửa vào một geometry hoặc InstancedMesh.
- Fragment shader rẻ: tối đa 2 lần lấy noise mỗi điểm ảnh, noise giá trị đơn giản, không vòng lặp fbm nhiều tầng. Không texture.
- Tấm vẽ ôm sát hình lửa, ít khoảng trống.

## Hợp đồng giao diện, tuân thủ tuyệt đối
export default { id: 'lua_den', budget: { low, mid, high }, create(ctx) { return { update(dt, phase, tMs) {}, onPhase(phase) {}, isDone() { return false; }, dispose() {} }; } };
- ctx = { scene, quality: 'low'|'mid'|'high', element, palette: { primary, secondary, glow, dark } (THREE.Color), origin (Vector3), direction, targetPoint, radius (m), timing: { charge, burst, fade } (ms), angle, range (m), swing }.
- Màu lấy từ ctx.palette (hành Hỏa: primary #ff7a2e, secondary #d6311b, glow #fff0c8, dark #5a160c); màu vàng cam của thân lửa pha từ primary và glow. LƯU Ý: THREE.Color giữ giá trị LINEAR, còn ShaderMaterial không tự đổi sang sRGB. Cuối fragment shader phải có dòng '#include <colorspace_fragment>' sau khi gán gl_FragColor, nếu không cam sẽ thành đỏ.
- dt tính bằng GIÂY, tMs = ms từ lúc phát. Khi phát: create(ctx), onPhase('charge') ngay; hết charge gọi onPhase('burst'); hiệu ứng DUY TRÌ giữ nhịp burst tới khi game gọi release, lúc đó onPhase('fade'); hết fade gọi dispose(). Hiệu ứng không tự chuyển sang fade. Trong nhịp fade, tự cộng dt để đo thời gian fade.
- Không ghi đè ctx.origin / palette. Trụ đứng yên nên chỉ cần đọc origin lúc create.
- effects import './_khoi/...' và '../shaders/...'.

Quy tắc:
- Chỉ dùng three (import * as THREE from 'three'). Không render target, không PointLight hay đèn nào khác: ánh lửa hắt lên gạch game đã tính sẵn. Không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, ổn khi đổi ±50%. KHÔNG dùng màu tím.
- Geometry / material gốc tạo 1 lần ở cấp module; cần uniform riêng thì material.clone() và dispose bản clone. dispose() KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung.
- GLSL: smoothstep luôn edge0 < edge1; pow không nhận cơ số âm; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu lần nữa. Ngọn lửa nên dùng NormalBlending hoặc premultiplied để giữ màu cam; chỉ quầng sáng và tàn lửa dùng additive. depthWrite: false, side: DoubleSide.
- Để frustumCulled bật (mặc định) và đặt boundingSphere đúng, để trụ ngoài màn hình không tốn công vẽ.

## Khối đã có (dùng lại, KHÔNG viết lại, KHÔNG sửa), named export
- ./_khoi/camera_facing.js: faceFixedCamera(obj, roll): xoay mặt phẳng (mặc định hướng +Z) quay về camera cố định; hằng số CAMERA_YAW = PI / 4, CAMERA_PITCH = 55 độ (rad).

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file, mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN là comment ghi đường dẫn, ví dụ // src/vfx/effects/lua_den.js.
2. Mô tả ngắn từng lớp, số hạt và số draw call ở 3 mức.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi.

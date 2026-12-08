# GEMINI – PHIÊN 16

> Đã gửi 2026-12-08: https://gemini.google.com/app/7a7c579c7298d480 (đã lấy code, xem p16_traloi_1.md). Model 4 Neon. Phần dưới `=====` là nội dung gửi đi. Đánh thường của vũ khí Ngọc thô (Tán tu).

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại. Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

Dự án: game nhập vai web 3D tiên hiệp Việt. Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (chuẩn iPhone 13 Pro Max, Safari).
Camera hướng CỐ ĐỊNH: nằm phía +X +Z của nhân vật (yaw 45 độ), nhìn xuống 55 độ, cách 11,5 m, fov 40, chỉ trượt theo nhân vật.
Nền: thành gạch cổ trong rừng đêm, ánh trăng xanh lạnh, lửa đèn ấm. Game ĐÃ CÓ bloom (ngưỡng sáng 0,8): nhiều lớp additive chồng nhau cháy thành mảng trắng bệt ngay, mất màu hành.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision.
- Comment chỉ dùng //.

## Việc của phiên 16: viên linh khí của Ngọc thô (hiệu ứng DUY TRÌ và BÁM)
1. src/vfx/shaders/linh_khi_shader.js: shader
2. src/vfx/effects/tt_nt_attack.js: hiệu ứng

### Bối cảnh
Tán tu mới vào nghề cầm một viên ngọc thô cỡ lòng bàn tay, đẩy ra từng viên linh khí. Đây là đòn đánh thường của vũ khí khởi đầu, phát 1,8 lần mỗi giây suốt trận: gọn, rõ, đẹp vừa phải, không lấn át skill lớn. Tối đa 3 viên cùng lúc.
- ctx.origin = TÂM viên linh khí, game cập nhật MỖI KHUNG. Nhịp charge: ở trên tay nhân vật (cao khoảng 1,1 m), đi theo tay. Nhịp burst: đang bay 25 m/s, tối đa 10 m (tối đa 400 ms, gặp quái gần thì chỉ vài chục ms). Nhịp fade: đứng yên tại chỗ trúng.
- ctx.direction = hướng bay, nằm ngang, đã chuẩn hóa, cũng thay đổi mỗi khung vì đạn bám nhẹ theo quái. Đọc lại origin và direction trong update(), KHÔNG giữ bản chép từ lúc create.
- ctx.radius = bán kính viên linh khí: 0,15 m; đòn nhịp 3 là 0,1875 m. MỌI kích thước (lõi, đuôi, hạt, mảnh vỡ) tính theo radius.
- ctx.element: một trong 5 hành, chỉ khác màu.

### Hình ảnh mong muốn
- charge (200 ms): một đốm sáng nhỏ ở tay sáng dần và lớn tới khoảng 70% cỡ; vài hạt linh khí từ xung quanh (cách khoảng 3–4 lần radius) cong vào tâm. Không có vòng tròn to, không che nhân vật.
- burst: viên linh khí tròn gọn, có HÌNH KHỐI rõ như giọt ngọc sáng: lõi nhỏ màu glow, thân màu primary đậm, viền secondary; bên trong có vân linh khí cuộn nhẹ. Phía sau là đuôi sáng thuôn nhọn, dài khoảng 6–8 lần radius, gốc rộng gần bằng viên, mềm và hơi lượn, nhạt dần về cuối. Đuôi phải cong theo đường bay thật và không được dài hơn quãng đường đã bay, nên lúc vừa rời tay đuôi mọc dần ra, không thò ngược qua người nhân vật. Bay 25 m/s tức khoảng 0,4 m mỗi khung hình: đuôi phải liền, không đứt đoạn, không giật.
- fade (250 ms): viên vỡ vụn: lõi tắt rất nhanh (khoảng 60 ms), 5–8 mảnh nhỏ góc cạnh như mảnh ngọc văng ra theo hướng bay và tản hai bên, rơi nhẹ, vừa xoay vừa nhỏ dần và mờ đi; đuôi thu ngắn về điểm trúng. Không có vòng nổ lớn, vì game đã phát thêm tia tóe khi trúng quái.
- Trên màn hình viên linh khí chỉ to khoảng 20–30 điểm ảnh: hình khối to, rõ, ít chi tiết vụn. Nhìn phải ra màu hành ngay, không trắng bệt. Cả hành sáng (Kim) lẫn hành trầm (Thổ) đều phải nổi trên nền tối.

### Nhịp
- Timing 200 / 400 / 250 ms. Nhịp burst kéo dài tới khi game gọi release, có thể ngắn hơn hay dài hơn 400 ms; không giật ở mốc 400 ms. Game cũng có thể hủy ngay trong charge (gọi dispose).
- Khi charge chuyển sang burst, origin có thể nhảy một đoạn nhỏ (vài chục cm từ tay ra trước người): đuôi bắt đầu tính từ vị trí đầu tiên của nhịp burst.
- onPhase('burst') có thể bị gọi lại: bỏ qua. Không trả về shake.

### Phải nhẹ
- budget { low: 6, mid: 12, high: 20 } (hạt hút vào + mảnh vỡ; có thể dùng chung một InstancedMesh).
- Mỗi viên TỐI ĐA 3 draw call (mức Thấp tối đa 3, ít hạt hơn).
- Fragment shader rẻ: tối đa 1–2 lần lấy noise giá trị đơn giản. Không texture, không fbm nhiều tầng.

## Hợp đồng giao diện, tuân thủ tuyệt đối
export default { id: 'tt_nt_attack', budget: { low, mid, high }, create(ctx) { return { update(dt, phase, tMs) {}, onPhase(phase) {}, isDone() { return false; }, dispose() {} }; } };
- ctx = { scene, quality: 'low'|'mid'|'high', element, palette: { primary, secondary, glow, dark } (THREE.Color), origin (Vector3), direction (Vector3), targetPoint, radius (m), timing: { charge, burst, fade } (ms), angle, range (m), swing }.
- Màu chỉ lấy từ ctx.palette. LƯU Ý: THREE.Color giữ giá trị LINEAR, còn ShaderMaterial không tự đổi sang sRGB. Cuối fragment shader phải có dòng '#include <colorspace_fragment>' sau khi gán gl_FragColor.
- dt tính bằng GIÂY, tMs = ms từ lúc phát. Khi phát: create(ctx), onPhase('charge') ngay; hết charge gọi onPhase('burst'); hiệu ứng DUY TRÌ giữ nhịp burst tới khi game gọi release, lúc đó onPhase('fade'); hết fade gọi dispose(). Hiệu ứng không tự chuyển sang fade. Trong nhịp fade, tự cộng dt để đo thời gian fade.
- Không ghi đè ctx.origin / direction / palette.
- effects import './_khoi/...' và '../shaders/...'.

Quy tắc:
- Chỉ dùng three (import * as THREE from 'three'). Không render target, không đèn. Không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, ổn khi đổi ±50%. KHÔNG dùng màu tím.
- Geometry / material gốc tạo 1 lần ở cấp module; cần uniform riêng thì material.clone() và dispose bản clone. Riêng geometry của đuôi được cập nhật mỗi khung thì tạo một bản cho mỗi viên và dispose, hoặc dùng lại từ một kho nhỏ. Không tạo object mới mỗi khung. dispose() KHÔNG dispose đồ dùng chung.
- GLSL: smoothstep luôn edge0 < edge1; pow không nhận cơ số âm; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu lần nữa. Thân viên và mảnh vỡ nên dùng NormalBlending để giữ màu hành; chỉ quầng sáng hoặc đuôi được additive, và yếu. depthWrite: false, side: DoubleSide.
- Vật thể di chuyển nhanh: đặt frustumCulled = false cho các mesh của viên.

## Khối đã có (dùng lại, KHÔNG viết lại, KHÔNG sửa), named export
- ./_khoi/camera_facing.js: faceFixedCamera(obj, roll): xoay mặt phẳng (mặc định hướng +Z) quay về camera cố định; hằng số CAMERA_YAW = PI / 4, CAMERA_PITCH = 55 độ (rad).

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file, mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN là comment ghi đường dẫn, ví dụ // src/vfx/effects/tt_nt_attack.js.
2. Mô tả ngắn từng lớp, số hạt và số draw call ở 3 mức.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi.

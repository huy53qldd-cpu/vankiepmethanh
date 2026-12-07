# GEMINI – PHIÊN 12

> Cuộc trò chuyện MỚI, model 4 Neon. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang (iPhone 13 Pro Max, Safari).
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40. Nhân vật cao 1,7 m chỉ chiếm khoảng 1/7 chiều cao màn hình, nên chi tiết dưới 4 cm gần như không thấy: dùng ít phần tử nhưng to, rõ hình.
Nền map là gạch nâu vàng khoảng 0x7a5730, sáng vừa. AdditiveBlending màu vàng / nâu dễ chìm vào nền, khi đó cần khối đặc hoặc lớp tối NormalBlending lót dưới.

Nhiệm vụ là VIẾT MÃ NGUỒN JavaScript / GLSL dạng văn bản trong khối code, không tạo ảnh hay video. Bạn CHỈ làm hiệu ứng hình ảnh, logic game do AI khác làm.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc)
- KHÔNG dùng dấu backtick ở bất cứ đâu trong code, kể cả comment. Shader viết bằng mảng chuỗi nháy đơn ['...', '...'].join('\n'), không ghi dòng precision.
- Comment chỉ dùng //, ngắn gọn. Mỗi file tự đủ (shader để ngay trong file), gọn, DƯỚI 230 dòng.

## Việc của phiên 12: hiệu ứng hành trên thân quái (5 file)
Cả 4 hiệu ứng đầu là DUY TRÌ + BÁM, phát trên quái đang chạy. ctx.origin = chân quái (Vector3 sống), ctx.direction = hướng mặt quái (Vector3 sống), ctx.radius = bán kính thân (thường 0,55; tinh anh 0,9; boss 1,2), ctx.range = chiều cao thân (hổ 1,1; cây 2,4; boss 4). Kích thước phải tỉ lệ theo radius và range. Thân hổ nằm ngang, dài theo direction. Tối đa 5 quái dính cùng lúc, mỗi hiệu ứng tối đa 3 draw call.
Nhìn lướt qua phải phân biệt ngay 4 hành bằng HÌNH DÁNG, không chỉ bằng màu. Không che kín thân quái, không vẽ vòng tròn viền nét dưới chân (nhầm với vòng nhắm mục tiêu), không che vùng cảnh báo tím trên đất.

1. src/vfx/effects/hieu_ung_moc.js – Độc (5 giây). Timing 150 / lặp / 250. Budget 10 / 22 / 45. Màu ctx.palette (xanh lá ngọc).
 - Tụ lực: khí độc xanh bùng nhẹ quanh thân. Lặp: BỌT KHÍ TRÒN xanh lá (vỏ bong bóng viền sáng, có đốm sáng phản chiếu, đường kính 0,14–0,3 m) sinh quanh thân, lắc lư nổi lên quá đầu rồi vỡ; kèm vài sợi khí xanh mờ. Tan: bọt vỡ hết, khí tan.
2. src/vfx/effects/hieu_ung_thuy.js – Làm chậm (3 giây). Timing 150 / lặp / 250. Budget 10 / 22 / 45. Màu ctx.palette (lam băng).
 - Tụ lực: băng kết nhanh từ chân lên. Lặp: 5–7 TINH THỂ BĂNG nhọn (khối bát diện kéo dài, vật liệu lam nhạt đục, mặt sáng tối rõ, cao 0,3–0,6 m) mọc chếch quanh chân và di chuyển theo quái; sương lam thấp là là sát đất; vài bông tuyết rơi chậm. Tan: tinh thể nứt, vụn rơi.
3. src/vfx/effects/hieu_ung_tho.js – Chùn chân, bất động (1 giây). Timing 100 / lặp / 200. Budget 12 / 24 / 45. Màu ctx.palette (vàng đất).
 - Tụ lực: 5–7 TẢNG ĐÁ góc cạnh (khối đặc nâu đất, mặt sáng tối rõ, cao 0,35–0,7 m) trồi mạnh từ đất, nghiêng chụm vào kẹp chân quái, bụi đất bắn. Lặp: đá đứng yên, rung nhẹ, khe đá ánh vàng, bụi mờ. Tan: đá vỡ, lún xuống đất, bụi tỏa.
4. src/vfx/effects/hieu_ung_hoa.js – Hỏa ấn, đếm 1 rồi 2 ấn (tối đa 5 giây). Timing 150 / lặp / 200. Budget 8 / 18 / 36. Màu ctx.palette (đỏ cam).
 - Mỗi ẤN LỬA là đĩa tròn đường kính 0,36–0,42 m quay mặt về camera, hoa văn mặt trời nhiều cánh kiểu trống đồng Đông Sơn, lõi vàng sáng, viền lửa đỏ cam cháy. Các ấn xếp hàng ngang trên đầu quái (độ cao range + 0,45 m), lơ lửng nhẹ. Vài tàn lửa bay lên từ thân quái.
 - onPhase('burst') lần ĐẦU: có 1 ấn. MỖI LẦN onPhase('burst') được gọi LẠI: thêm 1 ấn (tối đa 3), ấn mới đóng mạnh xuống (to rồi thu về) kèm lóe sáng, cả hàng tự căn giữa lại mượt. Lưu ý: game có thể gọi lại 'burst' ngay trong lúc đang burst, đừng bỏ qua vì phase không đổi.
 - Tan: các ấn bốc cháy rồi tắt.
5. src/vfx/effects/hoa_an_no.js – Đủ 3 ấn thì nổ lan (chạy MỘT LẦN, không bám). ctx.origin = chân quái (y = 0, đứng yên), ctx.radius = 2,5 = bán kính trúng đòn thật, ctx.range = chiều cao thân. Timing 60 / 220 / 350. Budget 20 / 50 / 110. Màu ctx.palette (đỏ cam).
 - Tụ lực: lửa hút về tâm, lóe. Bùng nổ: vòng lửa có lưỡi lửa (không phải vòng tròn trơn) lan trên đất tới ĐÚNG ctx.radius rồi dừng, khối lửa mềm bung lên cao khoảng 1,6 m, hoa văn mặt trời trống đồng cháy trên đất. Trả về { shake: 0.15 }. Tan: lửa co lại, vết cháy sém mờ, tàn lửa bay lên. Quái bên trong vẫn nhìn thấy được. Được dùng khối vong_no bên dưới.

## Hợp đồng giao diện – tuân thủ tuyệt đối
export default {
  id: 'hieu_ung_moc', // trùng tên file
  budget: { low: 10, mid: 22, high: 45 },
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette: {primary, secondary, glow, dark} (THREE.Color),
    //         origin, direction, targetPoint (Vector3), radius, range (m), timing: {charge, burst, fade} (ms), angle, swing }
    return {
      update(dt, phase, tMs) {}, // mỗi khung hình; dt tính bằng GIÂY
      onPhase(phase) {},         // 'charge' | 'burst' | 'fade'; có thể trả về { shake: 0..1 }
      isDone() { return false; },
      dispose() {}               // gỡ khỏi scene, giải phóng tài nguyên RIÊNG của lần phát này
    };
  }
};
- Game gọi create(ctx), onPhase('charge') ngay; hết timing.charge gọi onPhase('burst'). Hiệu ứng chạy một lần: hết charge + burst gọi onPhase('fade'), hết cả ba thì dispose().
- DUY TRÌ: nhịp burst kéo dài tới khi game cho kết thúc, lúc đó mới onPhase('fade'), sau timing.fade thì dispose(). Có thể bị cho kết thúc ngay khi còn đang charge. tMs có thể bị kéo lùi: chuyển động lặp phải dùng đồng hồ riêng cộng dồn dt; thời gian fade cũng tự đếm từ lúc onPhase('fade').
- BÁM: đọc lại ctx.origin và ctx.direction mỗi khung. Không bao giờ ghi đè vào origin / direction / targetPoint / palette.
- Không thư viện ngoài Three.js (import * as THREE from 'three'). Không render target, không PointLight, không texture ngoài. Khối đặc dùng MeshBasicMaterial hoặc shader tự tô sáng tối theo normal, hoặc MeshLambertMaterial.
- KHÔNG dùng màu tím. Không vượt budget (tổng số phần tử instanced). Mức Thấp vẫn phải rõ hình.
- Geometry / material gốc tạo 1 lần ở cấp module, dùng chung. Cần uniform riêng thì material.clone() và dispose bản clone. InstancedMesh phải gọi .dispose() trong dispose(), đặt frustumCulled = false, KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung.
- InstancedMesh dùng ShaderMaterial: nhân instanceMatrix; thuộc tính instance riêng phải nằm trên geometry riêng (clone rồi tự dispose). Muốn đơn giản thì dùng setColorAt gọi trước lần vẽ đầu.
- Hạt hình mềm, không lộ ô vuông. Vào và ra nhịp mượt. GLSL: smoothstep luôn edge0 < edge1; AdditiveBlending đừng nhân alpha vào màu thêm lần nữa.

## Khối có sẵn (named export, dùng nếu hợp, KHÔNG sửa)
- './_khoi/camera_facing.js': faceFixedCamera(obj, roll) – đặt hướng xoay để mặt phẳng quay về camera cố định.
- './_khoi/toe_hat.js': createToeHat(scene, { origin, direction, count, spreadAngle, verticalSpread, speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }) → { update(dt), dispose() }. Tia sáng additive, sinh một lần lúc tạo.
- './_khoi/vong_no.js': createVongNo(scene, { origin, radius, color, coreColor, rayCount, flashSize, ground (bool), maxParticles, particleLife (giây), gravity, quality }) → { setProgress(0..1), setOpacity(0..1), update(dt), dispose() }. Chỉ tạo khi tới nhịp nổ.

## Khi xong, trả về
Code ĐẦY ĐỦ 5 file, mỗi file MỘT khối code riêng, dòng ĐẦU TIÊN là comment đường dẫn, ví dụ // src/vfx/effects/hieu_ung_moc.js. Sau đó mô tả mỗi hiệu ứng 1–2 câu và số hạt 3 mức. Chỗ chưa rõ thì hỏi, không tự đoán.

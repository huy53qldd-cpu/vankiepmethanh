# GEMINI – PHIÊN 8

> Claude gửi file này cho Gemini trên web (skill `vfx-gemini`), cuộc trò chuyện MỚI, model 4 Neon. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang; máy kiểm tra chuẩn iPhone 13 Pro Max, Safari.
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40; tức camera nhìn về hướng −X −Z. Nhân vật cao 1,7 m chỉ chiếm khoảng 1/7 chiều cao màn hình, nên chi tiết mảnh dưới 4 cm gần như không thấy.
Nền map thật là gạch nâu vàng khoảng 0x7a5730, sáng vừa: hiệu ứng AdditiveBlending màu vàng / nâu nhạt dễ chìm vào nền, cần lõi sáng hơn hoặc thêm lớp tối NormalBlending lót dưới.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối.

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả trong comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: ['dòng 1', 'dòng 2'].join('\n'). KHÔNG ghi dòng precision trong shader (Three.js tự thêm).
- Comment chỉ dùng //, không dùng /* */.

## Việc của phiên 8: vòng nổ + boss Đồng Nhân giai đoạn 2 (4 file)

1. Khối dùng chung src/vfx/effects/_khoi/vong_no.js: vụ nổ sáng tròn. createVongNo(scene, opts). Tham số: origin (tâm, có thể ở trên cao), radius (bán kính tối đa), color, coreColor, rayCount (số tia), flashSize (cỡ chớp ở tâm, quay về camera), ground (bool: có vòng sóng sáng lan trên mặt đất y = 0,05), maxParticles, particleLife (giây), gravity, quality. Gồm: chớp lõi trắng nở nhanh rồi tắt, vòng sóng mỏng lan ra chậm dần, các tia nhọn bắn tỏa, hạt sáng mềm văng ra. Trả về setProgress(0..1), setOpacity(0..1), update(dt), dispose(). Sau này dùng cho boss chết (nổ lớn bán kính 5 m), mở kho báu (vàng), lôi châu, nên thiết kế tổng quát, màu nhận qua tham số.
2. src/vfx/effects/dong_nhan_doi_hanh.js
3. src/vfx/effects/dong_nhan_mua_dong.js
4. src/vfx/effects/boss_cuong_no.js
Shader dùng chung (nếu cần) để trong src/vfx/shaders/.

## Boss Đồng Nhân
- Tượng chiến binh đồng khổng lồ thức tỉnh, đứng thẳng, cầm kiếm đồng. ctx.origin = chân boss (y = 0), ctx.radius = 1,0 (bán kính thân), ctx.range = 3,0 (CHIỀU CAO, m). Vai rộng khoảng 1,5 m, thân dày 0,8 m, đầu ở 2,6–3,0 m. Mọi kích thước nhân theo radius và range.
- Giai đoạn 1 hành Kim (đồng vàng), giai đoạn 2 hành Hỏa (đồng nung đỏ).

## 1. dong_nhan_doi_hanh – Chuyển sang giai đoạn 2 (chạy một lần, BÁM)
- Timing 1200 / 400 / 800. Budget 60 / 150 / 400. Màu theo ctx.palette (hành MỚI, ở bản này là hỏa: primary #ff7a2e, secondary #d6311b, glow #fff0c8, dark #5a160c).
- Tụ lực (1200 ms): lớp vỏ nóng phủ thân boss lan dần từ CHÂN LÊN ĐẦU (vỏ capsule / bầu dục đứng hơi lớn hơn thân, additive, vân nứt đỏ rực chạy loang, mép lan sáng trắng); khí nóng gợn bốc lên; hạt tàn lửa hút từ xung quanh vào thân.
- Bùng nổ (400 ms): luồng sáng màu hành mới bung ra quanh thân, dùng khối vong_no (bán kính khoảng 4 m, có vòng trên đất). Trả về { shake: 0.5 }.
- Tan biến (800 ms): vỏ nóng dịu dần rồi mờ hết (model boss lúc này đã đổi màu đồng nung), tàn lửa bay lên tắt.

## 2. dong_nhan_mua_dong – Mưa đồng chảy, MỘT giọt (chạy một lần)
- Phát ngay khi vòng cảnh báo tím tròn bán kính 1,5 m lấp đầy; 3–5 giọt rơi liên tiếp, chồng nhau. ctx.targetPoint = điểm rơi (y = 0, đứng yên), ctx.radius = 1,5 (vùng sát thương).
- Timing 100 / 250 / 600. Budget 15 / 40 / 100 mỗi giọt. Màu theo ctx.palette (hỏa).
- Tụ lực (100 ms): khối đồng lỏng sáng trắng cam rơi thẳng từ cao khoảng 7 m, kéo đuôi sáng dài; chạm đất đúng lúc hết nhịp tụ lực.
- Bùng nổ (250 ms): chạm đất, vòng nổ nhỏ (vong_no, bán kính = radius), giọt đồng lỏng tóe lên cong rồi rơi. Trả về { shake: 0.12 }.
- Tan biến (600 ms): vũng đồng chảy trên đất (bán kính khoảng 0,9 m, mép loang không tròn đều) nguội dần: trắng cam, cam đỏ, đỏ sẫm, đen xám rồi mờ hết. Vũng nhìn ra chất lỏng kim loại nóng, không phải đĩa sáng phẳng.

## 3. boss_cuong_no – Boss cuồng nộ sau 15 phút (DUY TRÌ, BÁM)
- Dùng chung cho MỌI boss (người hoặc thú), chỉ dựa vào ctx.radius và ctx.range. Timing 600 / lặp / 500. Budget 30 / 80 / 200. Màu đỏ sẫm riêng, hằng số đầu file, KHÔNG theo ctx.palette.
- Tụ lực (600 ms): hơi đỏ từ xung quanh tụ vào thân.
- Lặp: hào quang đỏ sẫm cuồn cuộn như lửa bốc quanh thân (khói NormalBlending đỏ sẫm + lưỡi lửa đỏ additive ôm hai bên và sau lưng, chừa mặt trước để thấy boss), cao hơn đầu khoảng 0,6 m; cứ 1,5–2,5 giây có 2–3 tia đỏ mảnh bắn vọt lên trời; tàn lửa đỏ bay lên. Hai mắt sáng đỏ ở độ cao khoảng 0,92 × range, phía trước thân theo ctx.direction (Vector3 SỐNG, đọc lại mỗi khung), depthTest bật.
- Tan biến (500 ms): hào quang tắt dần.
- Không vẽ vòng tròn đỏ dưới chân (nhầm với vòng nhắm mục tiêu màu đỏ cam của game).

## Hợp đồng giao diện (GDD mục 11.5) – tuân thủ tuyệt đối

Mỗi hiệu ứng là 1 file src/vfx/effects/<vfxId>.js, xuất đúng dạng:

```js
export default {
  id: 'tt_dk_attack',                       // trùng tên file
  budget: { low: 40, mid: 100, high: 250 }, // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette:{primary,secondary,glow,dark} (THREE.Color),
    //         warningColor, origin (Vector3), direction (Vector3 đã chuẩn hóa), targetPoint (Vector3),
    //         radius (m), timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1) }
    return {
      update(dt, phase, tMs) {},  // gọi mỗi khung hình; dt tính bằng GIÂY; tMs = ms từ lúc phát
      onPhase(phase) {},          // 'charge' | 'burst' | 'fade'; có thể trả về { shake: số 0..1 }
      isDone() { return false; },
      dispose() {}                // gỡ khỏi scene, giải phóng tài nguyên RIÊNG của lần phát này
    };
  }
};
```

Cách VfxManager (do Claude viết, bạn KHÔNG sửa) chạy hiệu ứng:
- Chỉ file nằm TRỰC TIẾP trong effects/ và tên không bắt đầu bằng _ mới là hiệu ứng. Khối dùng chung ở effects/_khoi/, hiệu ứng tự import './_khoi/...'. Shader dùng chung ở src/vfx/shaders/ (từ _khoi import '../../shaders/...', từ effects import '../shaders/...').
- Khi phát: gọi create(ctx), rồi onPhase('charge') ngay. Hết timing.charge gọi onPhase('burst'), hết charge + burst gọi onPhase('fade'), hết charge + burst + fade gọi dispose().
- Hiệu ứng DUY TRÌ: nhịp burst kéo dài vô hạn tới khi game cho kết thúc, lúc đó mới gọi onPhase('fade'), tMs được đặt về charge + burst. Trong nhịp burst, tMs có thể bị kéo lùi và có thể lớn tùy ý: chuyển động lặp phải dùng đồng hồ riêng cộng dồn dt, chạy mượt 5–10 phút không giật, không lộ điểm nối. Hiệu ứng không tự chuyển sang fade. onPhase('burst') có thể được gọi LẠI nhiều lần khi có sự kiện (chỉ với hiệu ứng ghi rõ điều này).
- Hiệu ứng BÁM: ctx.origin (vị trí chân, y = 0) thay đổi mỗi khung, đọc lại trong update(), không chép một lần lúc create(). Hiệu ứng không ghi BÁM thì ctx.origin đứng yên. Không bao giờ ghi đè vào ctx.origin / direction / targetPoint / palette.
- Không đủ ngân sách hạt thì hiệu ứng bị bỏ qua. Rung màn hình do VfxManager làm theo { shake } trả về.
- CHƯA có bloom. Để có cảm giác phát sáng, dùng AdditiveBlending, depthWrite: false, màu glow, lớp viền mờ.

Quy tắc:
- Không sửa file nào ngoài src/vfx/effects/ và src/vfx/shaders/. Không dùng thư viện ngoài Three.js (import * as THREE from 'three'). Không render target, không đọc lại khung hình, không PointLight.
- Chỉ vẽ, không đọc / ghi trạng thái game.
- Thời gian lấy từ ctx.timing, không viết cứng; phải ổn khi timing đổi ±50%. Tuổi thọ hạt suy ra từ timing, không hạt nào bị cắt ngang lúc dispose.
- KHÔNG dùng màu tím ở bất cứ hiệu ứng nào (tím dành riêng cho vùng cảnh báo của quái).
- Không vượt budget (tính tổng mọi hạt). Mức Thấp vẫn phải đẹp, chỉ bớt hạt và lớp phụ. Khối dùng chung nhận maxParticles và dùng đúng số đó, không tự chia lại theo quality. Mỗi hiệu ứng tối đa khoảng 8 draw call.
- Dùng lại geometry / material gốc giữa các lần phát (tạo 1 lần ở cấp module). Cần uniform riêng thì material.clone() và dispose bản clone đó. dispose() KHÔNG dispose đồ dùng chung. Không tạo object mới mỗi khung.
- Mỗi hiệu ứng đủ 3 nhịp (tụ lực, bùng nổ, tan biến), nhiều lớp (lõi, viền phát sáng, tia / hạt). Vào và ra nhịp phải chuyển mượt, không bật tắt đột ngột.
- Hạt phải có hình mềm (vẽ bằng shader hoặc alpha theo uv), không để lộ ô vuông hay cục lục giác.
- Văn hóa: tiên hiệp Việt, rừng núi cổ, hoa văn trống đồng Đông Sơn. Không máu me.
- Hiệu ứng không được che kín nhân vật hay quái.
- GLSL: smoothstep luôn để edge0 < edge1; với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu thêm lần nữa; instanceColor chỉ có khi đã gọi setColorAt trước lần vẽ đầu; InstancedMesh đặt frustumCulled = false.

## Khối dùng chung đã có (dùng lại nếu hợp, KHÔNG viết lại, KHÔNG sửa)
- _khoi/camera_facing.js: CAMERA_YAW, CAMERA_PITCH, faceFixedCamera(obj, roll) – xoay mặt phẳng quay về camera cố định.
- _khoi/vet_chem.js: createVetChem(scene, { origin (tâm, mặt đất), direction, angle (độ), radius (bán kính ngoài, m), thickness (m), swing (1 | -1), height (độ cao Y, m), tilt (rad), trailLength (0.4..1.0), coreColor, edgeColor, trailColor, quality }) → { setProgress(0..1), setOpacity(0..1), setRadius(r, thickness), update(dt), dispose() }.
- _khoi/toe_hat.js: createToeHat(scene, { origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }) → { update(dt), isFinished(), dispose() }. Tia sáng additive, sinh MỘT LẦN lúc tạo.
- _khoi/song_chan.js: createSongChan(scene, { origin, direction, angle (360 = vòng tròn), maxRadius, waveHeight, waveCount (1..3), waveColor, debrisColor, maxParticles, particleLife (giây), quality, yOffset, edgeLine (0..1), debrisMode: 'up' | 'forward', debrisShape: 'rock' | 'leaf', additive }) → { setProgress(0..1), setOpacity(0..1), update(dt), dispose() }. Sóng chấn lan trên mặt đất kèm đá vụn.
- _khoi/vong_canh_bao.js: vùng cảnh báo tím trên đất (NormalBlending, y 0,035, renderOrder 20). Chỉ để biết, không dùng.
Tất cả khối trên xuất dạng named export.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ho_xam_vo.js. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa. Với khối dùng chung: ghi rõ API (tham số, hàm trả về).
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

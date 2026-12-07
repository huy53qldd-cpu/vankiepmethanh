# GEMINI – PHIÊN 7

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

Nhiệm vụ là VIẾT MÃ NGUỒN (văn bản JavaScript / GLSL trong khối code), không tạo ảnh hay video.

## Việc của phiên 7: boss Đồng Nhân giai đoạn 1 (3 file)

1. src/vfx/effects/dong_nhan_thuc_tinh.js
2. src/vfx/effects/dong_nhan_chem.js
3. src/vfx/effects/dong_nhan_dam_dat.js
Shader dùng chung (nếu cần) để trong src/vfx/shaders/.

## Boss Đồng Nhân
- Tượng chiến binh đồng khổng lồ, đứng thẳng, cầm kiếm đồng, cao 3,0 m, bán kính thân 1,0 m. Vai rộng khoảng 1,5 m, thân dày 0,8 m, đầu ở 2,6–3,0 m, mắt cao khoảng 2,78 m.
- Màu theo ctx.palette: giai đoạn 1 hành Kim (primary #f4e3a8, secondary #d9a441, glow #fffbe6, dark #6b5320), giai đoạn 2 hành Hỏa (đỏ cam). Chém và Dậm đất dùng ở cả 2 giai đoạn.
- Đòn của boss phải TO, NẶNG, khác hẳn vệt chém vàng mảnh của người chơi (cung 60°, bán kính 2,5 m): dày hơn, có lớp đồng sẫm (dark / secondary, NormalBlending) lót dưới, tia lửa kim loại.

## 1. dong_nhan_thuc_tinh – Thức tỉnh khi người chơi vào phòng boss (chạy một lần)
- ctx.origin = chân boss (đứng yên), ctx.direction = hướng mặt boss, ctx.radius = 1,0 (bán kính thân), ctx.range = 3,0 (CHIỀU CAO). Timing 1500 / 500 / 800. Budget 40 / 120 / 300.
- Tụ lực (1500 ms): vết nứt sáng vàng chạy dần trên thân tượng từ chân lên đầu (vỏ bầu dục / capsule đứng ôm thân, shader vân nứt, chỗ không nứt trong suốt), bụi đá xám rơi lả tả từ thân xuống (NormalBlending), hoa văn trống đồng dưới chân (khối dau_dat, bán kính khoảng 2,8 m) sáng dần từ tâm ra.
- Bùng nổ (500 ms): hai mắt bừng sáng (đốm sáng có quầng, phía trước mặt theo direction, depthTest bật), lớp đá vỡ văng ra: các mảnh đá đặc NormalBlending bắn tỏa rồi rơi theo trọng lực; hoa văn dưới chân lóe trắng; sóng bụi lan (khối song_chan, bán kính khoảng 3,5 m). Trả về { shake: 0.5 }.
- Tan biến (800 ms): bụi lắng, hoa văn và mắt mờ dần.

## 2. dong_nhan_chem – Chém kiếm đồng (chạy một lần)
- Phát ngay khi vùng cảnh báo tím hình nón lấp đầy. ctx.origin = chân boss (đứng yên), ctx.direction = hướng chém, ctx.angle = 120, ctx.range = ctx.radius = 4 (TẦM nón, m). Timing 50 / 200 / 300. Budget 30 / 80 / 200.
- Tụ lực (50 ms): lưỡi kiếm lóe sáng ở một đầu cung.
- Bùng nổ (200 ms): một vệt chém lớn quét hết 120° (khối vet_chem, bán kính ngoài = tầm, dày khoảng 1,3 m, độ cao khoảng 1,0 m) + lớp vệt đồng sẫm thứ hai trễ hơn chút; tia lửa kim loại tóe dọc mép vệt theo chiều quét; vệt cày sáng trên mặt đất theo cung ngoài. Trả về { shake: 0.25 }. Theo ctx.swing.
- Tan biến (300 ms): vệt mờ, tia lửa rơi, vệt cày nguội đi.
- Không vẽ ra ngoài nón 120° và tầm 4 m, vì người chơi dựa vào đó để né (tia lửa nhỏ được bay lố tối đa 0,5 m).

## 3. dong_nhan_dam_dat – Dậm đất (chạy một lần)
- Phát ngay khi vùng cảnh báo tím tròn lấp đầy. ctx.origin = chân boss (đứng yên), ctx.radius = 4 (bán kính vùng sát thương). Timing 50 / 300 / 500. Budget 40 / 120 / 300.
- Tụ lực (50 ms): bụi tụ về chân.
- Bùng nổ (300 ms): sóng chấn đất lan tròn tới đúng bán kính (khối song_chan, 2–3 vòng, đá vụn bắn lên), chớp sáng ở chân, hoa văn trống đồng in xuống đất (khối dau_dat) lóe sáng. Trả về { shake: 0.6 }.
- Tan biến (500 ms): vết nứt trên đất tỏa từ tâm (shader tự viết hoặc mặt phẳng nhiều nhánh nứt, NormalBlending sẫm + mép sáng màu palette) hiện rõ rồi mờ dần; bụi lắng.
- Không che kín người chơi đang đứng trong vùng.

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
- _khoi/dau_dat.js: createDauDat(scene, { origin, radius, color, coreColor, opacity, additive (mặc định true), darkUnder (0..1, lớp nền tối lót dưới, mặc định 0.45), rotSpeed (mặc định 0.35), yOffset (mặc định 0.03) }) → { setProgress(0..1) hoa văn mặt trống đồng hiện dần từ tâm ra mép, setOpacity(0..1), setHeat(0..1) đẩy về trắng sáng, setOrigin(v), setRadius(r), update(dt), dispose() }. Hoa văn trống đồng Đông Sơn phát sáng trên mặt đất.
- src/vfx/shaders/trong_dong_shader.js: xuất TRONG_DONG_GLSL, có hàm GLSL float trongDong(vec2 p, float t), p trong hình tròn đơn vị, trả độ sáng hoa văn 0..1.
- _khoi/vong_no.js: createVongNo(scene, { origin (tâm nổ, clone), radius, color, coreColor, rayCount, flashSize, ground (bool, vòng sóng trên đất), maxParticles, particleLife (giây), gravity, quality }) → { setProgress(0..1), setOpacity(0..1), update(dt) (chạy hạt), dispose() }. Vụ nổ sáng: chớp, vòng sóng, tia, hạt. Hạt bắt đầu bay ngay từ lần update đầu, nên chỉ tạo khối khi tới nhịp nổ.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ho_xam_vo.js. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa. Với khối dùng chung: ghi rõ API (tham số, hàm trả về).
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

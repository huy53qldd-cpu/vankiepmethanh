# GEMINI – PHIÊN 6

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

## Việc của phiên 6: dấu trống đồng trên đất + khiên ngũ hành + ấn triện rơi + kết giới phòng boss (5 file)

1. src/vfx/shaders/trong_dong_shader.js: hàm GLSL vẽ hoa văn mặt trống đồng Đông Sơn bằng toán (không texture), xuất thành chuỗi TRONG_DONG_GLSL chứa hàm float trongDong(vec2 p, float t): p trong hình tròn đơn vị (tâm 0, mép 1), t là góc xoay thêm của các vành; trả về độ sáng 0..1. Hoa văn: giữa là mặt trời 12 hoặc 14 cánh nhọn, rồi các vành đồng tâm: vành chấm tròn, vành răng cưa, vành hình chim Lạc cách điệu bay vòng tròn (mỏ dài, cánh, đuôi; đơn giản nhưng nhận ra được), vành vạch ngắn, viền đôi. Nét đủ dày để nhìn rõ từ xa 18 m trên vòng bán kính 1–4 m. Nhẹ cho GPU điện thoại (không vòng lặp dài).
2. Khối dùng chung src/vfx/effects/_khoi/dau_dat.js: dấu hoa văn trống đồng nằm trên mặt đất. Tham số: origin, radius, color, coreColor, opacity, additive (bool), lớp nền tối lót dưới (darkUnder 0..1, NormalBlending), tốc độ xoay, yOffset (mặc định 0,03). Trả về setProgress(0..1) (hoa văn sáng dần từ tâm ra mép), setOpacity(0..1), setHeat(0..1) (đẩy màu về lõi sáng trắng), update(dt), dispose(). Sau này dùng cho bẫy cột, cổng dịch chuyển, boss thức tỉnh, nên thiết kế tổng quát.
3. src/vfx/effects/tinh_anh_khien_ngu_hanh.js
4. src/vfx/effects/an_trien_roi.js
5. src/vfx/effects/ket_gioi_phong_boss.js

## 1. tinh_anh_khien_ngu_hanh – Khiên ngũ hành (DUY TRÌ, BÁM)
- Timing 300 / lặp / 400. Budget 15 / 40 / 100.
- Quái là Hổ thành tinh nằm ngang: ctx.origin = chân hổ; ctx.direction = hướng mặt hổ, THAY ĐỔI mỗi khung như origin, đọc lại trong update(). ctx.radius = 0,9, ctx.range = 1,65 (CHIỀU CAO thân). Dọc theo direction thân và đầu trải từ −1,05 m đến +1,67 m, rộng 1,05 m, cao 1,65 m.
- MÀU theo ctx.palette (hành của khiên: kim vàng trắng, mộc lục, thủy lam, hỏa đỏ cam, thổ nâu vàng). Người chơi cần nhìn màu là biết hành khiên.
- Lặp: khiên hình bầu dục (vỏ ellipsoid ôm trọn hổ, đáy chạm đất) mờ, kiểu fresnel: viền sáng rõ, giữa gần như trong để thấy hổ; 5 dấu tròn tượng trưng ngũ hành (mỗi dấu một ký hiệu hình học đơn giản khác nhau) trôi chậm vòng quanh mặt khiên; vân sáng chạy chậm.
- Sự kiện: game gọi lại onPhase('burst') khi khiên bị đánh trúng (tới 2–4 lần mỗi giây). Lần gọi ĐẦU (hết tụ lực) không phát; từ lần hai: gợn sáng lan trên mặt khiên khoảng 250 ms, gọi dồn thì khởi động lại.
- Tan biến = khiên VỠ: lóe sáng mạnh trong 80 ms đầu, vỏ nứt thành mảnh (đa giác mỏng phát sáng, InstancedMesh) bắn ra, tan. Trả về { shake: 0.25 } ở onPhase('fade').

## 2. an_trien_roi – Ấn triện rơi từ tinh anh (DUY TRÌ)
- Timing 400 / lặp / 300. Budget 10 / 30 / 80. ctx.origin = chỗ xác tinh anh (đứng yên, y = 0). ctx.targetPoint = chân người chơi, vị trí SỐNG, đọc lại mỗi khung (chỉ dùng ở nhịp tan biến). ctx.radius = 1 (tỉ lệ).
- Hiệu ứng tự vẽ chiếc ấn (geometry đơn giản dùng chung: khối vuông 0,32 m bằng đồng vàng, mặt dưới đỏ son, núm nắm trên đỉnh hình rùa / lân cách điệu bằng vài khối nhỏ), vật liệu đặc NormalBlending nhìn ra kim loại, to đủ thấy từ xa.
- Tụ lực: ấn bay vọt lên từ mặt đất theo đường cong, sáng dần, rồi dừng lơ lửng ở cao khoảng 0,9 m.
- Lặp: ấn lơ lửng nhấp nhô, xoay chậm; cột sáng mảnh màu vàng kim đứng trên chỗ ấn, cao khoảng 5 m, đáy rộng 0,5 m, mờ dần lên cao, để nhìn thấy từ xa; vòng sáng nhỏ dưới đất (bán kính 0,6 m); ít hạt vàng bay lên.
- Tan biến: người chơi nhặt: ấn thu nhỏ và cùng các hạt bay hút vào ngực người chơi (targetPoint + cao 1,0 m), cột sáng co lại tắt.

## 3. ket_gioi_phong_boss – Kết giới chắn cửa phòng boss (DUY TRÌ)
- Timing 300 / lặp / 1000. Budget 20 / 50 / 120. ctx.origin = giữa cửa (y = 0, đứng yên), ctx.direction = pháp tuyến của cửa (nằm ngang, có thể là ±X hoặc ±Z), ctx.radius = nửa bề rộng cửa (2 m), ctx.range = chiều cao bức màn (2,8 m).
- Lặp: bức màn sáng vàng nhạt đứng thẳng, hai mặt đều thấy, bán trong suốt; giữa màn là hoa văn mặt trống đồng (dùng hàm trongDong) xoay chậm, đường kính gần bằng chiều cao màn; mép dưới sát đất có dải sáng rõ; hạt sáng trôi lên. Camera nhìn chéo từ trên xuống 55° nên màn bị dẹt, hoa văn phải đủ đậm để vẫn đọc được.
- Trên màn có 3 Ô ẤN vuông xếp hàng ngang ở khoảng 1/2 chiều cao, mỗi ô 0,5 m, viền sáng, ruột tối (ô trống).
- Sự kiện: mỗi lần game gọi lại onPhase('burst') (không tính lần đầu hết tụ lực) là thêm 1 ô được lấp: ô đó bừng sáng đỏ son viền vàng, có gợn sáng lan ra màn khoảng 400 ms, rồi giữ sáng. Tối đa 3 ô. Game có thể gọi 2–3 lần liền nhau ngay khi bắt đầu (người chơi đã có ấn từ trước).
- Tan biến (1000 ms): cả 3 ô sáng hết, hoa văn lóe rồi vỡ thành hạt, bức màn tan từ GIỮA ra hai bên. Trả về { shake: 0.2 }.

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

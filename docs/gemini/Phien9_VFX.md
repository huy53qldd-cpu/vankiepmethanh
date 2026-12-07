# GEMINI – PHIÊN 9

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

## Việc của phiên 9: boss bị hạ + cổng qua map + bẫy cột Kim (3 file)

1. src/vfx/effects/boss_chet.js
2. src/vfx/effects/cong_qua_map.js
3. src/vfx/effects/bay_cot_kim.js
Shader dùng chung (nếu cần) để trong src/vfx/shaders/.

## 1. boss_chet – Boss bị hạ (chạy một lần)
- Dùng chung cho MỌI boss (người hoặc thú). ctx.origin = chân boss (đứng yên), ctx.radius = 1,0 (bán kính thân), ctx.range = 3,0 (CHIỀU CAO). Mọi kích thước nhân theo radius và range. Timing 1000 / 600 / 1500. Budget 60 / 150 / 400. Màu theo ctx.palette (Đồng Nhân giai đoạn cuối là hỏa).
- Đây là khoảnh khắc thưởng lớn nhất của map: phải hoành tráng nhất trong mọi hiệu ứng.
- Tụ lực (1000 ms): thân boss nứt sáng từng mảng (vỏ bầu dục đứng ôm thân, shader vân nứt dạng ô, các mảng sáng bật lên ngẫu nhiên, ngày càng dày), tia sáng mảnh lọt ra từ các vết nứt, hạt sáng hút vào; nhịp đập nhanh dần. Khoảng 80 ms cuối thân co lại, lóe trắng.
- Bùng nổ (600 ms): nổ sáng lớn (khối vong_no, tâm ở giữa thân, bán kính khoảng 5 × radius, có vòng trên đất), các mảnh vỡ phát sáng bắn tỏa, cột sáng vọt lên trời. Trả về { shake: 0.8 }. Chớp trắng mạnh nhất chỉ kéo dài tối đa 120 ms, không che cả màn hình.
- Tan biến (1500 ms): mảnh vỡ thành hạt sáng chậm lại rồi bay lượn lên trời, tắt dần; hoa văn trống đồng mờ trên đất (khối dau_dat, bán kính khoảng 2,5) tan sau cùng.
- AI chính tự ẩn model boss lúc bùng nổ.

## 2. cong_qua_map – Cổng sang map sau (DUY TRÌ)
- ctx.origin = tâm cổng (đứng yên, y = 0), ctx.radius = 1,5. Timing 800 / lặp / 400. Budget 30 / 80 / 200. Màu theo ctx.palette (map Kim: vàng trắng).
- Tụ lực (800 ms): vòng hoa văn trống đồng trên đất (khối dau_dat, bán kính = radius) sáng dần từ tâm ra, hạt sáng hội tụ.
- Lặp: hoa văn xoay chậm, rõ nét; cột sáng xoáy nhẹ cao khoảng 4 m (vỏ trụ hơi loe, vân sáng xoắn chạy lên, thân mờ để nhìn xuyên, đáy sáng hơn đỉnh), 2 dải sáng xoắn quanh cột; hạt bay lên theo đường xoắn. Phải nhìn ra ngay "đây là cổng, bước vào được", khác với ấn triện rơi (cột mảnh 0,5 m) và bẫy cột (giật sét).
- Tan biến (400 ms): người chơi bước vào: cột bừng sáng, hút lên trời rồi tắt, vòng hoa văn mờ.

## 3. bay_cot_kim – Bẫy cột lôi điện (chạy một lần, game phát lại theo chu kỳ)
- ctx.origin = tâm cột (đứng yên, y = 0), ctx.radius = 1 (vùng sát thương). Timing 1000 / 600 / 300. Budget 20 / 60 / 150. Màu VÀNG TRẮNG theo ctx.palette (hành Kim), tuyệt đối không tím. Có thể 6 cái cùng lúc trên màn hình, nên phải nhẹ.
- Tụ lực (1000 ms) = CẢNH BÁO của bẫy, phải đọc được rõ: vòng hoa văn trống đồng trên đất (khối dau_dat, bán kính = radius, darkUnder khoảng 0,55) sáng dần, đầy đúng lúc hết nhịp; viền ngoài rõ; vết nứt phát sáng tỏa từ tâm; 300 ms cuối tia điện nhỏ lách tách trên mặt đất.
- Bùng nổ (600 ms): cột sét trồi lên từ đất, cao khoảng 3,5 m: 2–3 tia sét gãy khúc đổi hình khoảng 15 lần mỗi giây (mặt phẳng quay về camera hoặc ống mảnh, lõi trắng, quầng vàng), thân cột trong suốt cao (độ mờ thấp) để KHÔNG che nhân vật đứng sau; phần sáng nhất nằm trên mặt đất; tia lửa điện tóe ngang sát đất. Trả về { shake: 0.1 }.
- Tan biến (300 ms): cột tắt, vòng mờ, vài đốm điện lẹt đẹt.
- Mức Thấp: chỉ vòng trên đất và một tia sét, một lớp cột đơn giản.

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

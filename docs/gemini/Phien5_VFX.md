# GEMINI – PHIÊN 5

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

## Việc của phiên 5: khí quanh thân quái + 4 hào quang thuộc tính tinh anh (5 file)

1. Khối dùng chung src/vfx/effects/_khoi/khi_than.js: khí / hạt bốc quanh thân một con thú nằm NGANG (dài, không phải hình trụ đứng). Tham số: origin (Vector3 sống, đọc lại mỗi khung), direction (Vector3 sống = hướng mặt quái, đọc lại mỗi khung), radius, height, color, coreColor, maxParticles, kiểu (khói đậm NormalBlending / sáng AdditiveBlending), tốc độ bốc, cỡ hạt, độ mờ. Hạt sinh liên tục trên mặt khối bầu dục dài dọc theo direction rồi trôi lên và tan; hạt mềm, quay về camera, lặp vô hạn không giật. Trả về setIntensity(0..1), pulse(), update(dt), dispose(). KHÔNG có vòng sáng dưới chân (sẽ nhầm với vòng nhắm mục tiêu màu đỏ cam của game).
2. src/vfx/effects/tinh_anh_cuong_bao.js
3. src/vfx/effects/tinh_anh_phan_don.js
4. src/vfx/effects/tinh_anh_hut_mau.js
5. src/vfx/effects/tinh_anh_tach_doi.js
Shader dùng chung (nếu cần) để trong src/vfx/shaders/.

## Thông tin chung của 4 hào quang
- Cả 4 là hiệu ứng DUY TRÌ và BÁM. Mỗi tinh anh chỉ có 1 trong 4. Timing 300 / lặp / 400. Budget 15 / 40 / 100 mỗi cái.
- Quái là Hổ thành tinh: ctx.origin = chân hổ; ctx.direction = hướng mặt hổ, THAY ĐỔI mỗi khung như origin (hổ xoay người), phải đọc lại trong update(). ctx.radius = 0,9 (bán kính thân), ctx.range = 1,65 (CHIỀU CAO thân, m).
- Hình dáng hổ khi radius = 0,9 (nhân theo radius / 0,9): dọc theo direction thân và đầu trải từ −1,05 m đến +1,67 m, rộng khoảng 1,05 m, lưng cao khoảng 1,3 m, đỉnh đầu 1,65 m. Hai mắt ở khoảng +1,68 m phía trước, cao 1,43 m, cách nhau khoảng 0,4 m.
- Màu thân hổ xám vằn đen. Phải còn nhìn rõ con hổ và vùng cảnh báo tím trên đất.
- Người chơi phải phân biệt 4 thuộc tính NGAY từ cái nhìn đầu, bằng cả HÌNH lẫn MÀU: cuồng bạo = khói đỏ sẫm bốc cao + mắt đỏ; phản đòn = gai thép bạc; hút máu = sợi đỏ hồng; tách đôi = bóng đôi xanh nhạt.
- Màu riêng của quái, khai báo thành hằng số đầu file, KHÔNG dùng ctx.palette.
- Tụ lực (300 ms): hào quang hiện dần. Tan biến (400 ms): tan dần.
- Game gọi lại onPhase('burst') nhiều lần khi có sự kiện (phản đòn: bị đánh trúng, tới 2–4 lần mỗi giây; hút máu: hổ đánh trúng người chơi; tách đôi: lúc tách). Lần gọi ĐẦU TIÊN (hết tụ lực) chỉ là bắt đầu lặp, KHÔNG phát hiệu ứng sự kiện. Từ lần thứ hai trở đi mới phát. Gọi dồn dập thì khởi động lại hiệu ứng sự kiện, không tạo thêm object.

## 1. tinh_anh_cuong_bao – Cuồng bạo
- Lặp: hơi đỏ sẫm cuồn cuộn bốc lên từ lưng và vai (khói NormalBlending đỏ sẫm bán trong suốt + ít tàn lửa đỏ sáng additive), cao hơn đầu hổ khoảng 0,5–0,9 m. Nhịp thở chậm.
- Hai mắt sáng đỏ: đốm sáng có quầng và vệt đuôi ngắn, depthTest BẬT để khi hổ quay lưng thì đầu hổ che mất.

## 2. tinh_anh_phan_don – Phản đòn
- Lặp: vỏ gai mờ quanh thân: khoảng 14 / 22 / 32 gai nhọn màu thép bạc mọc từ mặt khối bầu dục ôm thân hổ, chĩa ra ngoài và lên trên (InstancedMesh cone 4–5 cạnh, dài khoảng 0,35–0,5 m, đáy rộng 0,1 m, bán trong suốt nhưng thấy rõ, gốc mờ, mũi sáng). Xếp chừa phần mặt hổ. Ánh thép quét chậm qua các gai.
- Sự kiện (khoảng 250 ms): mọi gai dài ra 1,3 lần và chớp trắng sáng, vài tia bắn ra, rồi co về.

## 3. tinh_anh_hut_mau – Hút máu
- Lặp: 3–4 sợi sáng mảnh màu đỏ hồng (hồng đậm ánh đỏ, khác đỏ sẫm của cuồng bạo, không ngả tím) uốn lượn quấn quanh thân như dải lụa, bề rộng khoảng 5–8 cm, sáng ở đầu, mờ ở đuôi, trôi chậm. Không khói.
- Sự kiện (khoảng 450 ms): 3–5 sợi sáng cong chảy từ người chơi về hổ: điểm đầu = ctx.targetPoint (chân người chơi, vị trí SỐNG đọc lại mỗi khung; lấy độ cao ngực 1,0 m), điểm cuối = ngực hổ. Có đốm sáng chạy dọc sợi về phía hổ; tới nơi thì thân hổ lóe hồng nhẹ. Khoảng cách 1–6 m.

## 4. tinh_anh_tach_doi – Tách đôi
- Lặp: 2 bóng hổ mờ xanh nhạt (ngọc lam rất nhạt, gần trắng) chồng lệch hai bên thân, trôi ra vào chậm ngược pha nhau khoảng 0,25–0,5 m theo phương ngang (vuông góc với direction). Bóng dựng từ khối đơn giản ghép lại (thân bầu dục + đầu, có thể thêm tai, chân), vẽ kiểu fresnel: viền sáng, giữa trong. Các khối của một bóng không được lộ đường cắt chồng xấu.
- Sự kiện (khoảng 350 ms): một tia sáng trắng xanh xé dọc thân từ trên xuống theo mặt phẳng chứa direction, hai bóng bung ra hai bên khoảng 1,2 m rồi mờ đi. onPhase trả về { shake: 0.15 } cho sự kiện này. Sau đó game thường cho kết thúc ngay (fade), nên nếu fade tới giữa lúc đang tách thì vẫn chạy nốt và mờ dần, không giật.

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

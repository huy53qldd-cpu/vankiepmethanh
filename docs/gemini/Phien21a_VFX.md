# GEMINI – PHIÊN 21a: Gậy thần (Pháp sư), làm lại toàn bộ VFX

> HUY 2026-12-13: Gậy thần KHÔNG bắn đạn từ gậy nữa. Đánh thường là thiên thạch xả chéo xuống (bám mục tiêu, quái lướt/vồ thì né được); riêng hành Thổ là gai đất trồi từ dưới lên. Cast: giơ gậy chéo 45° lên trời về phía địch; nhịp 3 hai tay giơ ngang gậy lên trời, chiêu to. Chỉ làm lại VFX Gậy thần (HUY chọn). Cuộc trò chuyện MỚI, 4 Neon. Phần dưới `=====` là nội dung gửi đi.

=====
Chỉ cần mã nguồn dạng văn bản (JavaScript, GLSL), không tạo ảnh hay video.

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành", thời Văn Lang, đồ đồng Đông Sơn. Camera chéo từ trên cao kiểu Diablo, góc cố định: camera ở phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40. Chơi trên điện thoại màn hình ngang (máy chuẩn iPhone 13 Pro Max, Safari). Three.js 0.187, Vite, ES modules. Game CÓ bloom (lớp sáng lan tự viết, lọc phần sáng rồi làm nhòe) nên màu sáng dễ cháy trắng: lõi dùng palette.glow vừa phải, phần lớn dùng primary/secondary.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối qua hợp đồng giao diện dưới đây, phải tuân thủ tuyệt đối.

## Hợp đồng giao diện

Mỗi hiệu ứng là 1 file `src/vfx/effects/<vfxId>.js`, xuất đúng dạng:

export default {
  id: 'ds_kd_attack',                         // trùng tên file
  budget: { low: 40, mid: 100, high: 250 },   // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette:{primary,secondary,glow,dark} (THREE.Color),
    //         origin (Vector3), direction (Vector3 chuẩn hóa, nằm ngang), targetPoint (Vector3),
    //         radius (m), timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1), host (Object3D hoặc null),
    //         tip (Vector3 sống hoặc null: đầu vũ khí), size (1, nhịp 3 là 1.25) }
    return {
      update(dt, phase, tMs) {},  // mỗi khung; dt tính bằng GIÂY
      onPhase(phase) {},          // 'charge' | 'burst' | 'fade'; có thể trả về { shake: 0..1 }
      isDone() { return false; },
      dispose() {}                // chỉ giải phóng tài nguyên RIÊNG của lần phát này
    };
  }
};

- VfxManager (Claude viết, bạn không sửa) gọi create(ctx), rồi onPhase('charge') ngay; hết timing.charge gọi onPhase('burst'); hết charge+burst gọi onPhase('fade'); hết cả ba gọi dispose().
- Hiệu ứng DUY TRÌ (ghi rõ bên dưới): game có thể gọi lại onPhase('burst') để làm mới và tự kéo dài burst; origin là Vector3 sống (game cập nhật mỗi khung), hiệu ứng phải đọc lại ctx.origin trong update.
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Không đủ ngân sách thì hiệu ứng bị bỏ qua.
- Rung màn hình, khựng hình do VfxManager làm.
- File nào bắt đầu bằng _ hoặc nằm trong `_khoi/` thì không phải hiệu ứng (khối dùng chung).

Quy tắc:
- Chỉ tạo/sửa file trong `src/vfx/effects/` và `src/vfx/shaders/`. Chỉ import 'three' và file trong 2 thư mục đó.
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ ctx.timing, màu lấy từ ctx.palette. Không viết cứng màu, thời gian. Hiệu ứng người chơi KHÔNG dùng màu tím (dành cho cảnh báo của quái).
- Không vượt budget. Mức Thấp vẫn phải đẹp.
- Geometry / material / texture dùng chung tạo 1 lần ở cấp module; dispose() không dispose đồ dùng chung. Không tạo geometry/material mới mỗi khung.
- Đủ 3 nhịp (tụ lực → bùng nổ → tan biến), nhiều lớp (lõi, viền sáng, hạt; dấu trên đất nếu hợp). Không máu me.
- Nhìn rõ từ camera trên cao trên màn hình 6,7 inch nằm ngang, không che kín nhân vật.
- ĐỊNH DẠNG (bắt buộc): KHÔNG dùng dấu backtick ở bất kỳ đâu trong code (không template literal). Shader viết bằng mảng chuỗi nháy đơn [ '...', '...' ].join('\n'). Comment chỉ dùng //. Fragment shader kết thúc bằng #include <colorspace_fragment>. smoothstep luôn có edge0 < edge1. Với AdditiveBlending đừng nhân alpha hai lần.
- Hệ trục: Y lên, mặt đất là mặt XZ. Yaw của hướng: Math.atan2(direction.x, direction.z).

## Bảng màu (ctx.palette đã là THREE.Color)

| Hành | primary | secondary | glow | dark |
|---|---|---|---|---|
| kim | #f4e3a8 | #d9a441 | #fffbe6 | #6b5320 |
| moc | #3fd7a0 | #1f8f5f | #c8ffe8 | #14432f |
| thuy | #55aaff | #2366c9 | #d8efff | #122a55 |
| hoa | #ff7a2e | #d6311b | #fff0c8 | #5a160c |
| tho | #d2a45a | #8c6430 | #fff1cf | #43301a |

## Khối dùng chung ĐÃ CÓ trong dự án (dùng lại, không viết lại)

- `./_khoi/vet_chem.js`: createVetChem(scene, { origin, direction, angle (độ), radius, thickness, swing, height, tilt, trailLength, coreColor, edgeColor, trailColor, quality }) → { setProgress(0..1), setOpacity(0..1), setRadius(r, thickness), update(dt), dispose() }. Vệt chém hình cung.
- `./_khoi/toe_hat.js`: createToeHat(scene, { origin, direction, count, spreadAngle, verticalSpread, speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax, coreColor, color, spawnRadius }) → { update(dt), isFinished(), dispose() }. Tóe tia / hạt (InstancedMesh dùng chung).
- `./_khoi/song_chan.js`: createSongChan(scene, { origin, direction, angle (độ, 360 = tròn), maxRadius, waveHeight, waveCount, quality, yOffset, debrisMode 'up', debrisShape 'rock', edgeLine, particleLife, waveColor, additive }) → sóng chấn trên mặt đất kèm đá vụn.
- `./_khoi/vong_no.js`: createVongNo(scene, { origin, radius, color, coreColor, rayCount, flashSize, ground, maxParticles, particleLife, gravity, quality }) → vòng nổ.
- `./_khoi/dau_dat.js`: createDauDat(scene, opts) → dấu hoa văn trống đồng Đông Sơn nằm trên mặt đất.
- `./_khoi/hao_quang.js`: createHaoQuang(scene, { origin, radius, height, quality, palette, color, coreColor, style, intensity, maxParticles }) → hào quang bao quanh thân.
- `./_khoi/khi_than.js`: createKhiThan(scene, { origin, direction, radius, height, mode 'glow'|'smoke', maxParticles, riseSpeed, particleSize, opacity, color, coreColor, ... }) → khí / hạt bốc quanh thân, lặp không giật.
- `./_khoi/chem_rong.js`: createChemRongMesh(scene, { angleRad, radius, width, swing, taper, palette, edgeBoost, streakFreq, additive, renderOrder }) → dải chém rộng bằng shader (dùng trong tt_dk_attack3).
- `./_khoi/camera_facing.js`: CAMERA_YAW, CAMERA_PITCH, faceFixedCamera(obj, roll) → quay tấm phẳng về camera.
Nếu thấy cần tham số chưa có, hãy hỏi thay vì sửa khối (khối đang được nhiều hiệu ứng khác dùng).

Hiệu ứng đánh thường của vũ khí tân thủ đã có để tham khảo cách viết: `tt_nt_attack.js` (đạn ngọc bay), `tt_dk_attack3.js` (dùng chem_rong).

## PHIÊN 21a: Gậy thần của Pháp sư (gọi thiên thạch, gai đất)

Nhân vật cầm Gậy thần (gậy gỗ chạm đầu chim). Đánh thường 3 nhịp, tốc khoảng 1,8 đòn/giây, nhịp 3 là chiêu to (cast lâu hơn). Gậy KHÔNG bắn đạn: lúc cast nhân vật giơ gậy chéo 45° lên trời về phía địch (nhịp 3: hai tay giơ ngang gậy lên trời), rồi thiên thạch từ trời xả chéo xuống mục tiêu.

Chung cho cả 4 hiệu ứng:
- ctx.tip: đầu Gậy thần (Vector3 SỐNG, game cập nhật mỗi khung; cao khoảng 2,0–2,4 m lúc giơ gậy). Có thể null khi thử riêng: khi đó bỏ lớp sáng đầu gậy.
- ctx.targetPoint: chân mục tiêu (y = 0), Vector3 SỐNG, bám theo quái tới lúc chạm (quái cao 0,8–1,2 m; boss tới 3 m).
- ctx.size: 1 ở nhịp 1, 2; 1.25 ở nhịp 3. ctx.radius là vùng trúng thật rất nhỏ (0,15 m; nhịp 3 là 0,1875), CHỈ để tham khảo, phần hình nên to hơn nhiều cho dễ thấy (đầu thiên thạch khoảng 0,35 m, vòng nổ khoảng 1,2 m).
- ctx.timing do game truyền: charge = thời gian cast (khoảng 230 ms, nhịp 3 khoảng 370 ms, đổi theo tốc đánh), burst, fade như từng mục. Đọc từ ctx.timing, không viết cứng.
- Màu theo hành qua ctx.palette. Chất liệu theo ctx.element: kim = khối kim loại sáng, moc = khối gỗ có độc xanh, thuy = khối băng, hoa = hỏa thạch (đá cháy), tho = đá đất (chỉ dùng ở 2 hiệu ứng gai đất).
- Hai đòn liên tiếp có thể chồng nhau (đòn trước đang tan thì đòn sau đã cast), phải gọn, không che nhân vật.

1. `ps_gt_attack` – Thiên thạch (hành kim, mộc, thủy, hỏa; nhịp 1, 2).
- Hướng rơi: chéo 45° từ phía người chơi xuống mục tiêu. ctx.direction = hướng RƠI (chuẩn hóa, CÓ thành phần Y âm, không nằm ngang như các hiệu ứng khác).
- ctx.origin = Vector3 SỐNG, là vị trí ĐẦU thiên thạch: nhịp charge nó đứng yên trên trời (cao 5 m, lùi 5 m về phía người chơi so với mục tiêu); nhịp burst game dời nó thẳng tới ctx.targetPoint trong đúng timing.burst = 300 ms; hết burst là chạm đất, game gọi fade (timing.fade = 350 ms). Hiệu ứng phải đọc lại ctx.origin, ctx.targetPoint, ctx.tip trong update.
- Tụ lực: đầu gậy (ctx.tip) lóe sáng màu hành; trên trời tại ctx.origin hiện một vầng xoáy nhỏ (như cổng gọi), thiên thạch ló ra từ đó; dưới đất tại targetPoint hiện vòng ngắm mờ báo chỗ rơi (màu hành, KHÔNG tím, không đỏ cảnh báo).
- Bùng nổ: thiên thạch (khối chất liệu theo hành, lõi sáng) lao chéo xuống, đuôi vệt sáng dài khoảng 2–3 m theo hành (lửa với hỏa, mảnh băng với thủy, lá độc với mộc, tia kim loại với kim).
- Tan biến: chạm đất: chớp sáng, vòng nổ nhỏ (khoảng 1,2 m), mảnh vỡ văng theo chất liệu, vết cháy/nứt trên đất mờ dần; trả về { shake: 0.1 } ở onPhase('fade').
- budget { low: 30, mid: 70, high: 160 }.

2. `ps_gt_attack3` – Thiên thạch lớn (nhịp 3, chiêu to; ctx.size = 1.25).
- Giống mục 1 (origin sống, burst 300 ms, fade 500 ms), nhưng nhân vật hai tay giơ ngang gậy lên trời, cast lâu hơn (charge khoảng 370 ms).
- Tụ lực: đầu gậy sáng mạnh; trên trời tại origin hiện vòng hoa văn trống đồng Đông Sơn lớn đang xoay (dùng dau_dat đặt nghiêng hoặc tự vẽ), thiên thạch to gấp khoảng 1,6 lần mục 1 ló ra.
- Bùng nổ: thiên thạch lớn, đuôi dày và dài hơn.
- Tan biến: nổ lớn: vòng nổ khoảng 2 m, sóng chấn tròn trên đất (song_chan, angle 360, maxRadius khoảng 2,2), mảnh vỡ nhiều hơn; trả về { shake: 0.25 }.
- budget { low: 50, mid: 120, high: 260 }.

3. `ps_gt_t_attack` – Gai đất (hành thổ; nhịp 1, 2).
- ctx.origin = ctx.targetPoint = chân mục tiêu (Vector3 SỐNG, bám quái tới lúc gai trồi). Không có thiên thạch.
- Timing: charge = cast (khoảng 230 ms), burst 250, fade 350. Sát thương tính đúng lúc vào burst.
- Tụ lực: đầu gậy sáng màu đất; dưới chân quái vết nứt nhỏ hình tròn rạn ra, bụi đất rung.
- Bùng nổ: một gai đá nhọn trồi vụt lên từ đất đâm xuyên mục tiêu (cao khoảng 1,4 m, hơi nghiêng), đá vụn văng.
- Tan biến: gai vỡ vụn, chìm xuống đất, bụi tan.
- budget { low: 30, mid: 70, high: 150 }.

4. `ps_gt_t_attack3` – Gai đất lớn (hành thổ, nhịp 3; ctx.size = 1.25).
- Như mục 3 (charge khoảng 370 ms, burst 250, fade 500).
- Bùng nổ: một gai lớn ở giữa (cao khoảng 2 m) và 4–5 gai nhỏ trồi thành vòng quanh mục tiêu, sóng chấn tròn nhỏ (song_chan angle 360, maxRadius khoảng 1,8); trả về { shake: 0.2 }.
- budget { low: 50, mid: 120, high: 260 }.

## Khi xong, trả về

1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ps_gt_attack.js. Khối ví dụ minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức, số draw call.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

---
## Nhật ký (Claude ghi, không gửi)

- 2026-12-13 gửi đơn (Neon, cuộc trò chuyện https://gemini.google.com/app/7f3af49468e9be12). Nhận 5 file (shaders/ps_gt_shaders.js + 4 hiệu ứng), khớp checksum, build được. Trả lời: `p21a_traloi_1.md`.
- Lượt góp ý 1 (`p21a_gopy_1.md`): chạm đất bị quái che, gai đất nhịp 1-2 chôn trong thân quái, mức Thấp nhịp 3 vượt budget (song_chan mặc định 24 hạt). Gemini sửa cả 5 file (thêm vòng sáng tỏa trên đất IMPACT_RING_FRAG, chớp sáng depthTest false, gai cao 1,95 m có viền sáng, truyền maxParticles cho song_chan). Khớp checksum, build được, thử lại trên vfx-lab và trong game: đạt. Ảnh `1.7_p21a_*_l2.jpg`. Tổng 1 lượt góp ý.

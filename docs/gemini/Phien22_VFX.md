# GEMINI – PHIÊN 22: Rìu xéo/Bổng (Đấu sĩ), làm lại theo lối đánh mới

> HUY duyệt 2026-12-13 (`docs/ThietKe_Riu.md`): nhịp 1 vung 300°, nhịp 2 vung ngược 300°, nhịp 3 nhảy đập vỡ đất tròn 3,2 m, 5 hệ trồi 5 thứ khác nhau. Cuộc trò chuyện MỚI. Phần dưới `=====` là nội dung gửi đi.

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
    //         radius (m), timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1), host (Object3D hoặc null) }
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

## PHIÊN 22: Rìu xéo / Bổng (2 hiệu ứng, viết lại từ đầu, thay file cũ cùng tên)

Vai trò vũ khí: rìu, bổng cán dài cầm hai tay, NẶNG, chuyên dọn bầy quái vây quanh. Người chơi phải thấy ngay đòn này quét hết quanh người. Nhưng trong trận có tới 10 quái sát người, nên vệt sáng phải MẢNH và trong, không thành tấm đặc che quái và nhân vật.

Chung: ctx.origin = CHÂN nhân vật (y = 0, người cao khoảng 1,75 m). Người chơi đánh liên tục nhịp 1, 2, 3, 1, 2, 3..., hai hiệu ứng có thể chồng lên nhau, nên nhịp 1 và 2 phải gọn và tắt nhanh.

1. `ds_rx_attack` – vung vòng (dùng cho CẢ nhịp 1 và nhịp 2).
- ctx.angle = 300, ctx.range = ctx.radius = 2,6, ctx.direction = giữa vùng quét (trước mặt). ctx.swing = -1 ở nhịp 1, +1 ở nhịp 2: chiều quét đảo ngược. Cung bắt đầu và kết thúc ở phía sau lưng.
- Timing: charge 80, burst 170, fade 220 ms. Mỗi nhịp cách nhau 0,56 giây.
- Tụ lực: một chớp nhỏ ở đầu cung. Bùng nổ: vệt mảnh QUÉT DẦN theo cung từ đầu đến cuối (không hiện cả vòng cùng lúc), đầu vệt sáng và dày, đuôi nhọn và mờ; nằm ở cao 0,8 đến 1,0 m, phần sáng tập trung ở bán kính 1,9 đến 2,6 m, bên trong bán kính 1,3 m gần như trống để thấy nhân vật. Dưới đất có một vệt bụi mỏng chạy theo đầu vệt. Ít tia văng theo tiếp tuyến. Trả về { shake: 0.06 }. Tan biến: đuôi vệt đuổi theo đầu rồi tắt, không mờ đều cả vòng.
- budget { low: 16, mid: 40, high: 90 }. Tối đa 4 draw call kể cả khối con.

2. `ds_rx_attack3` – nhảy lên đập vỡ đất (nhịp 3, đòn mạnh nhất, phải "đã").
- Vùng trúng là HÌNH TRÒN quanh nhân vật: ctx.angle = 360, ctx.range = ctx.radius = 3,2. ctx.direction = hướng nhìn; lưỡi rìu cắm xuống cách chân 1,1 m theo hướng này.
- Timing: charge 220, burst 260, fade 650 ms.
- Tụ lực: nhân vật đang ở trên không. Đất im lặng, chỉ có một vòng sáng mảnh bán kính 3,2 m co nhẹ vào và vài hạt bụi bay lên. Cố tình ÍT, để nhịp sau nổ mạnh.
- Bùng nổ: chớp ngắn ở điểm lưỡi rìu cắm. Mặt đất VỠ: các khe nứt ngoằn ngoèo, to nhỏ khác nhau, lan từ điểm cắm ra tới mép 3,2 m trong khoảng 90 ms, lòng khe sáng màu hệ, mép tối. Không vẽ thành nan hoa đều nhau, không lộ mép hình quạt. Các tảng đất mép khe bật nghiêng lên. Một vòng sóng chấn mảnh lan ra. Trả về { shake: 0.4 }.
- Mỗi hệ TRỒI lên một thứ ở 5 đến 7 điểm rải trên các khe (so ctx.element), cao 0,4 đến 0,9 m, hình khối thật (InstancedMesh, ít tam giác), đọc được khi tắt hết màu:
  - 'kim': lưỡi đồng dẹt, dựng đứng, chếch ra ngoài, lóe rồi vỡ vụn.
  - 'moc': rễ cây cong quật lên rồi cuộn xuống.
  - 'thuy': cột nước phụt theo khe, rơi thành giọt. Không dùng băng.
  - 'hoa': dung nham phụt ngắn, lòng khe cháy âm ỉ đến hết fade.
  - 'tho': tảng đá ong vuông cạnh trồi thành bậc so le.
- Tan biến: các thứ trồi lên chìm hoặc vỡ trước, khe nứt tắt sau cùng, từ mép vào tâm.
- budget { low: 40, mid: 100, high: 220 }. Tối đa 7 draw call kể cả khối con. Mức Thấp vẫn phải có khe nứt và thứ trồi lên.

Khác nhau rõ: đại kiếm có vệt chém dày và sáng; rìu có vệt mảnh, nặng ở đầu, kéo bụi đất. Hai hiệu ứng trên dùng `_khoi/` nếu hợp, hoặc tự viết hình học và shader riêng trong `src/vfx/shaders/ds_rx_shaders.js`.

Lỗi các phiên trước cần tránh: spreadAngle và verticalSpread của toe_hat tính bằng ĐỘ; vet_chem gần như không thấy được, đừng dùng; InstancedMesh nhớ tắt frustumCulled hoặc tính boundingSphere; mảnh lửa, nước, đá không được là ô vuông phẳng.

## Khi xong, trả về

1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ds_kd_attack.js. Khối ví dụ minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức, số draw call.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.


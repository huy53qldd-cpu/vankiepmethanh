# GEMINI – PHIÊN 24: Thiên kiếp (Lôi Đình Vạn Kiếp), 2 hiệu ứng, làm bằng Three.js

> Soạn 2026-12-15 theo yêu cầu của HUY ("Soạn đơn Three.js"). Hiệu ứng làm THẲNG bằng Three.js, không làm bằng Unity (bộ VFX Kit Unity không dùng cho game này, xem GDD mục 12.1).
> Việc 3.8 trong PLAN. `loi_kiep_giang` viết lại, thay file cũ cùng tên. `loi_kiep_troi` là hiệu ứng mới: Claude sẽ nối vào game sau khi có file.
> Cuộc trò chuyện MỚI, model Neon. Phần dưới dòng `=====` là nội dung gửi đi.
> Ghi chú cho người: bóng Lôi Công (hình phẳng) KHÔNG nằm trong phiên này, vì là hình ảnh (đơn `docs/hinh-dich/DonHang_ThienKiep.md` mục B).

=====
Chỉ cần mã nguồn dạng văn bản (JavaScript, GLSL), không tạo ảnh hay video.

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành", thời Văn Lang, đồ đồng Đông Sơn. Game viết bằng Three.js 0.187, Vite, ES modules (KHÔNG phải Unity, không dùng HLSL, prefab hay Shader Graph). Camera chéo từ trên cao kiểu Diablo, góc cố định: camera ở phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40. Chơi trên điện thoại màn hình ngang (máy chuẩn iPhone 13 Pro Max, Safari). Game CÓ bloom (lớp sáng lan tự viết, lọc phần sáng rồi làm nhòe) nên màu sáng dễ cháy trắng: lõi dùng palette.glow vừa phải, phần lớn dùng primary/secondary.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối qua hợp đồng giao diện dưới đây, phải tuân thủ tuyệt đối.

## Hợp đồng giao diện

Mỗi hiệu ứng là 1 file `src/vfx/effects/<vfxId>.js`, xuất đúng dạng:

export default {
  id: 'loi_kiep_giang',                       // trùng tên file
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
- Hiệu ứng DUY TRÌ (ghi rõ bên dưới): game có thể gọi lại onPhase('burst') để làm mới và tự kéo dài burst; origin là Vector3 sống (game cập nhật mỗi khung), hiệu ứng phải đọc lại ctx.origin trong update. Hiệu ứng DUY TRÌ không tự chuyển sang fade.
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Không đủ ngân sách thì hiệu ứng bị bỏ qua.
- Rung màn hình, khựng hình do VfxManager làm (game đã tự rung 0,25 mỗi tia sét). Bạn chỉ có thể trả { shake } trong onPhase nếu thật cần.
- File nào bắt đầu bằng _ hoặc nằm trong `_khoi/` thì không phải hiệu ứng (khối dùng chung).

Quy tắc:
- Chỉ tạo/sửa file trong `src/vfx/effects/` và `src/vfx/shaders/`. Chỉ import 'three' và file trong 2 thư mục đó.
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ ctx.timing, màu lấy từ ctx.palette. Không viết cứng màu, thời gian. KHÔNG dùng màu tím: tím dành riêng cho vòng cảnh báo `canh_bao_tron` (đã có, bạn không làm lại).
- Không vượt budget. Mức Thấp vẫn phải đẹp.
- Geometry / material / texture dùng chung tạo 1 lần ở cấp module; dispose() không dispose đồ dùng chung. Không tạo geometry/material mới mỗi khung.
- Đủ 3 nhịp (tụ lực → bùng nổ → tan biến), nhiều lớp (lõi, viền sáng, hạt, dấu trên đất). Không máu me.
- Nhìn rõ từ camera trên cao trên màn hình 6,7 inch nằm ngang, không che kín nhân vật.
- ĐỊNH DẠNG (bắt buộc): KHÔNG dùng dấu backtick ở bất kỳ đâu trong code (không template literal). Shader viết bằng mảng chuỗi nháy đơn [ '...', '...' ].join('\n'). Comment chỉ dùng //. Fragment shader kết thúc bằng #include <colorspace_fragment>. smoothstep luôn có edge0 < edge1. Với AdditiveBlending đừng nhân alpha hai lần.
- Hệ trục: Y lên, mặt đất là mặt XZ.

## Bảng màu (ctx.palette đã là THREE.Color)

| Hành | primary | secondary | glow | dark |
|---|---|---|---|---|
| kim | #f4e3a8 | #d9a441 | #fffbe6 | #6b5320 |
| moc | #3fd7a0 | #1f8f5f | #c8ffe8 | #14432f |
| thuy | #55aaff | #2366c9 | #d8efff | #122a55 |
| hoa | #ff7a2e | #d6311b | #fff0c8 | #5a160c |
| tho | #d2a45a | #8c6430 | #fff1cf | #43301a |

Thiên kiếp luôn phát với element = 'kim' (sét vàng trắng, hợp trống đồng).

## Khối dùng chung ĐÃ CÓ trong dự án (dùng lại, không viết lại)

- `./_khoi/toe_hat.js`: createToeHat(scene, { origin, direction, count, spreadAngle, verticalSpread, speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax, coreColor, color, spawnRadius }) → { update(dt), isFinished(), dispose() }. Tóe tia / hạt.
- `./_khoi/vong_no.js`: createVongNo(scene, { origin, radius, color, coreColor, rayCount, flashSize, ground, maxParticles, particleLife, gravity, quality }) → vòng nổ.
- `./_khoi/song_chan.js`: createSongChan(scene, { origin, direction, angle (độ, 360 = tròn), maxRadius, waveHeight, waveCount, quality, yOffset, debrisMode 'up', debrisShape 'rock', edgeLine, particleLife, waveColor, additive }) → sóng chấn trên mặt đất kèm đá vụn.
- `./_khoi/dau_dat.js`: createDauDat(scene, opts) → dấu hoa văn trống đồng Đông Sơn nằm trên mặt đất.
- `./_khoi/hao_quang.js`: createHaoQuang(scene, { origin, radius, height, quality, palette, color, coreColor, style, intensity, maxParticles }) → hào quang.
- `./_khoi/khi_than.js`: createKhiThan(scene, { origin, direction, radius, height, mode 'glow'|'smoke', maxParticles, riseSpeed, particleSize, opacity, color, coreColor, ... }) → khí / khói bốc, lặp không giật.
- `./_khoi/camera_facing.js`: CAMERA_YAW, CAMERA_PITCH, faceFixedCamera(obj, roll) → quay tấm phẳng về camera.
Nếu thấy cần tham số chưa có, hãy hỏi thay vì sửa khối (khối đang được nhiều hiệu ứng khác dùng).

## Bối cảnh

Thiên kiếp: nhân vật đột phá cảnh giới, đứng trên đỉnh núi tròn bán kính 9 m (đĩa đá, quanh là biển mây ban đêm). Lôi Công giáng 3 đợt sét: đợt 1 có 8 tia, đợt 2 có 12 tia, đợt 3 có 16 tia, cách nhau 0,38 đến 0,7 giây, nên cùng lúc có thể có 2 đến 3 tia đang hiện. Mỗi tia có vòng cảnh báo tím (đã có) báo trước 1 đến 1,3 giây rồi sét đánh vào đúng vòng đó. Đây là "cảnh VFX đẹp nhất game": phải hoành tráng nhưng người chơi vẫn phải nhìn rõ nhân vật và vòng tím để né.

## PHIÊN 24: 2 hiệu ứng

Chung: ctx.origin = điểm sét đánh trên mặt đất (y = 0).

### 1. `loi_kiep_giang` – tia sét giáng xuống (viết lại từ đầu, thay file cũ cùng tên)

- Game gọi: `play('loi_kiep_giang', { origin, radius, element: 'kim' })`, radius = 1,6 đến 2,0 m (vùng sét). Claude sẽ truyền thêm timing, đề xuất **charge 0 / burst 220 / fade 650** ms (hiệu ứng phải ổn khi đổi ±50%). Sét đánh ngay khi bắt đầu, không cần tụ lực, vì vòng tím đã báo trước.
- Hình: thân sét GẤP KHÚC nhiều nhánh từ độ cao khoảng 15 m xuống đất (không dùng ống trụ đặc); lõi trắng mảnh, viền vàng của palette, chớp giật nhanh (khoảng 30 đến 45 lần/giây trong lúc burst), mỗi tia có hình dạng khác nhau (ngẫu nhiên theo seed). Vài nhánh phụ tách ra rồi tắt.
- Chạm đất: chớp sáng mặt đất trong vùng radius (đủ sáng nhưng không che nhân vật nếu đang đứng gần), vài tia hồ quang bò ra mặt đá, hạt tia lửa và đá vụn tóe, vết cháy xém hoa văn trống đồng (dùng `dau_dat`) mờ dần trong phần fade. Có thể dùng `vong_no`, `toe_hat`, `song_chan` ở mức nhẹ.
- Rất quan trọng: tia của đợt 3 có thể chồng 3 cái cùng lúc, nên mỗi tia phải RẺ. Không dùng PointLight. Tắt hẳn trong khoảng 0,9 giây.
- Budget đề xuất: 40 / 90 / 200 hạt.

### 2. `loi_kiep_troi` – bầu trời bão và mặt trống đồng (hiệu ứng MỚI, DUY TRÌ)

- Phát một lần khi vào cảnh thiên kiếp và giữ suốt trận. Game gọi: `play('loi_kiep_troi', { origin: tâm đỉnh núi, radius: 9, element: 'kim', timing: { charge: 3000, burst: <do game kéo dài>, fade: 2500 } })`.
- charge (3 giây, đúng lúc nhân vật chờ lôi kiếp): mây đen cuộn đến từ rìa, tụ lại phía trên đỉnh núi, trời tối dần, mặt trống đồng khổng lồ hiện lên mờ trong mây.
- burst (DUY TRÌ, lặp mãi): mây bão xoáy chậm quanh đỉnh núi ở độ cao khoảng 10 đến 16 m; MẶT TRỐNG ĐỒNG ĐÔNG SƠN khổng lồ phát sáng vàng treo nghiêng trong mây (ngôi sao nhiều cánh ở tâm, các vòng hoa văn quanh, vòng chim Lạc; vẽ bằng shader hoặc CanvasTexture tự sinh bằng code, không cần ảnh ngoài). Nhịp sáng của trống dồn dập, mạnh lên mỗi khi có sét. Chớp lóe trong mây ở khoảng ngẫu nhiên (không lóa cả màn hình, không hơn 3 lần/giây). Khoảng 1 đến 2 sợi sét ngang chạy trong mây, chỉ để trang trí.
- fade (2,5 giây): bão tan, mây dần nhẹ, ánh trống tắt.
- Camera nhìn xuống 55° nên chỉ thấy phần trời ở nửa trên màn hình; hãy đặt mây và mặt trống sao cho NHÌN THẤY được từ camera này (ví dụ ở phía −X −Z của tâm, dùng `camera_facing` cho mặt trống), nhưng không được che nhân vật hay vòng tím dưới đất. Bạn tự chọn vị trí và nêu lý do.
- Không dùng hình ảnh ngoài. Không dùng tím.
- Budget đề xuất: 60 / 120 / 260 hạt (mây có thể là vài tấm lớn dùng shader nhiễu, không tính vào hạt nếu không phải hạt).

## Khi xong, trả về

1. Code đầy đủ từng file (không rút gọn, không "..."). Mỗi file một khối code riêng.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ước tính ở 3 mức đồ họa, số draw call ước tính.
3. Cách thử: mở vfx-lab.html, chọn hiệu ứng nào, cần chú ý gì. Với `loi_kiep_troi`, nói cách kiểm tra nhịp duy trì.
4. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

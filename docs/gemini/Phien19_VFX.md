# GEMINI – PHIÊN 19: vũ khí Đấu sĩ (việc 3.10, 3.11)

> HUY duyệt làm VFX vũ khí nghề 2026-12-12 (đơn `docs/hinh-dich/DonHang_VuKhiNghe.md` mục B). Cuộc trò chuyện MỚI, model 4 Neon (các cuộc trò chuyện VFX cũ nằm ở tài khoản Google kia nên phải chép lại hợp đồng giao diện từ phiên 1). Phần dưới `=====` là nội dung gửi đi.
> 3 phiên: 19 Đấu sĩ, 20 Xạ tiễn, 21 Pháp sư. Mỗi phiên 3 đánh thường + 3 skill vũ khí phụ.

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

Hiệu ứng đánh thường của vũ khí tân thủ đã có: `tt_dk_attack.js` (vệt chém đoản kiếm, dùng vet_chem + toe_hat), `tt_dk_attack3.js` (đòn thứ 3, dùng chem_rong). Vũ khí Đấu sĩ dưới đây PHẢI trông nặng và mạnh hơn rõ rệt.

## PHIÊN 19: Đấu sĩ (cận chiến, hoa văn đồng Đông Sơn, nặng, chắc)

Chung cho đánh thường: ctx.origin = CHÂN nhân vật (y = 0, người cao khoảng 1,75 m), ctx.direction = giữa vùng quét, ctx.swing = 1 hoặc -1 đổi luân phiên mỗi đòn. Đánh 3 nhịp liên tiếp, hai đòn có thể chồng lên nhau, phải gọn.

1. `ds_kd_attack` – Kiếm đồng (ĐẠI KIẾM hai tay, lưỡi lá đồng dài, chuôi tượng người).
- aimType nón, ctx.angle = 60, ctx.range = ctx.radius = 2,5. Tốc đánh 2 đòn/giây.
- Timing đề xuất 60 / 120 / 200 ms.
- Tụ lực: hoa văn trống đồng lóe dọc lưỡi (một vệt sáng màu hành chạy dọc theo cung sắp chém). Bùng nổ: vệt chém hình cung DÀY và nặng hơn đoản kiếm (dùng vet_chem, thickness lớn, lõi glow vừa, viền primary), có ít tia tóe khỏi mép. Tan biến: vệt tan thành hạt sáng.
- budget { low: 40, mid: 100, high: 220 }. Ghép từ khối vet_chem + toe_hat (tt_dk_attack.js không nhận opts nên đừng import nó).

2. `ds_rx_attack` – Rìu xéo (rìu đồng lưỡi xéo, cán lim dài; bổ mạnh xuống đất).
- aimType nón, ctx.angle = 120, ctx.range = ctx.radius = 3,5. Chậm: 0,9 đòn/giây.
- Timing đề xuất 80 / 150 / 500 ms.
- Tụ lực: lưỡi rìu rực sáng, bụi đất bốc quanh chân. Bùng nổ: sóng chấn HÌNH QUẠT 120° trên mặt đất theo direction (song_chan, angle 120, maxRadius = range), vết nứt đất, đá vụn bật lên; trả về { shake: 0.25 }. Tan biến: bụi và vết nứt mờ dần trong khoảng 0,5 s.
- budget { low: 40, mid: 90, high: 200 }.

3. `ds_gi_attack` – Giáo (giáo đồng mũi lá dài, tua đỏ; đâm thẳng).
- aimType đường thẳng: từ origin theo direction, dài ctx.range = 4 m, rộng 1 m (ctx.radius = 4; độ rộng cố định 1 m). Xuyên mọi quái trên đường. 1,6 đòn/giây.
- Timing đề xuất 60 / 120 / 200 ms.
- Tụ lực: mũi giáo lóe sáng màu hành ở khoảng 0,6 m trước người, cao khoảng 1,1 m. Bùng nổ: luồng kình đâm thẳng như mũi khoan, mảnh và nhọn ở đầu, dài hết 4 m, vài vệt gió xoắn quanh trục, cuối đường có một chớp nhỏ. Tan biến: vệt thẳng mờ dần, co về phía đầu.
- budget { low: 20, mid: 50, high: 120 }.

Chung cho skill vũ khí phụ: ctx.direction = hướng nhân vật đang quay.

4. `ds_dg_skill` – Dao găm: lao tới quái gần nhất, 2 nhát nhanh.
- Game phát hiệu ứng tại quái: ctx.origin = CHÂN quái (quái cao 0,8–1,2 m), ctx.radius = 1,2, ctx.direction = hướng từ người chơi tới quái. Hai nhát cách nhau 0,18 s, nằm gọn trong burst.
- Timing đề xuất 40 / 300 / 250 ms.
- Tụ lực: chớp nhỏ màu hành. Bùng nổ: HAI vệt chém ngắn hình chữ X đan chéo nhau (nhát 1 ngay khi vào burst, nhát 2 sau 180 ms), sắc và nhanh, kèm tia tóe. Tan biến: tắt nhanh.
- budget { low: 20, mid: 50, high: 100 }.

5. `ds_kh_skill` – Khiên đồng: hộ thuẫn quanh thân trong 5 s (tăng thủ, quái đánh trúng bị phản hiệu ứng hành). DUY TRÌ và BÁM.
- ctx.origin = CHÂN nhân vật (Vector3 sống, đổi mỗi khung), ctx.radius = 1,2, timing game truyền: charge 100, burst 5000, fade 200.
- Tụ lực: các mảnh đồng xanh rỉ có khắc chim Lạc bay vào quây thành vòng. Bùng nổ (giữ 5 s): một vòng khiên trong mờ hình trụ thấp quanh thân (cao khoảng 1,6 m), sáng nhẹ màu hành, hoa văn trống đồng chạy chậm quanh vòng, dưới chân có vòng hoa văn mờ; nhịp thở chậm, KHÔNG che mặt nhân vật (mặt trước phía camera rất trong). Tan biến: mảnh đồng tách ra, rơi và tắt.
- budget { low: 10, mid: 24, high: 48 }. Tối đa 3 draw call.

6. `ds_tv_skill` – Tù và: thổi tù và, hút quái con trong bán kính 9 m về phía mình trong khoảng 1,2 s; đồng thời tăng thủ ngắn.
- ctx.origin = CHÂN nhân vật, ctx.radius = 9.
- Timing đề xuất 300 / 900 / 400 ms.
- Tụ lực: luồng khí cuộn quanh nhân vật (như hít hơi). Bùng nổ: 3 vòng sóng âm hình tròn lan ra tới 9 m trên mặt đất (vòng mảnh, không phải đĩa đặc), đồng thời các vệt gió màu hành từ mép vòng CHẠY NGƯỢC vào tâm (thể hiện lực hút); trả về { shake: 0.15 }. Tan biến: vòng mờ dần.
- budget { low: 20, mid: 60, high: 140 }.

## Khi xong, trả về

1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ds_kd_attack.js. Khối ví dụ minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức, số draw call.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

---
## Nhật ký (Claude ghi, không gửi)
- 2026-12-12: gửi trong cuộc trò chuyện mới https://gemini.google.com/app/f3dcf7a40e882ba3 (tài khoản Nhật Di Vũ Trần, 4 Neon). Gemini trả đủ 6 file, không câu hỏi. Chép nguyên văn (độ dài khớp), build qua, không lỗi console.
- Thử vfx-lab: ĐẠT ds_rx_attack, ds_gi_attack, ds_tv_skill (ảnh `docs/anh-chup/vfx19/`). ds_kh_skill đạt nhưng mảnh đồng là ô vuông trắng. KHÔNG ĐẠT ds_kd_attack, ds_dg_skill: vet_chem gần như không thấy (lỗi đơn: đoản kiếm đã chuyển sang chem_rong). Lỗi chung: spreadAngle/verticalSpread của toe_hat truyền radian thay vì độ.
- Đã góp ý lần 1 (gửi kèm tt_dk_attack.js làm mẫu), chờ Gemini sửa 5 file.
- Gemini sửa lần 1 (5 file: kd, dg sang chem_rong; kh mảnh đồng; spreadAngle sang độ). Thử lại vfx-lab: ĐẠT cả 6. Bản lần đầu lưu ở scratchpad, không đưa vào repo.
- Game: Đấu sĩ tự dùng hiệu ứng thật (BasicAttack.baseVfx chỉ mượn khi chưa có file thật). Claude sửa SubSkill.js: Khiên truyền origin p.pos (sống) để bám người; Dao găm truyền direction người → quái. Ảnh `docs/anh-chup/vfx19/`.
- Còn nhỏ: vệt chữ X của Dao găm bị thân quái to (hổ) che một phần; quái thường nhỏ hơn nên tạm chấp nhận.

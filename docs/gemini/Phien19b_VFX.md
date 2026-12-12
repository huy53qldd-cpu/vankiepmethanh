# GEMINI – PHIÊN 19b: làm lại hiệu ứng đâm Giáo (ds_gi_attack) và thêm đòn 3 (ds_gi_attack3)

> HUY yêu cầu 2026-12-13 sau khi xem động tác giáo mới (`src/render/weapons/can_dai.js`): "khi đâm mũi giáo sáng lên theo màu hệ, hiệu ứng xé gió đâm về phía trước, đòn 3 sẽ mạnh hơn và sáng hơn". Đòn 1 đâm chếch lên, đòn 2 đâm chếch xuống, đòn 3 đâm ngang giữa.
> Bản phiên 19 (`ds_gi_attack.js`) là luồng kình ngang cố định ở độ cao 1,1 m, không theo mũi giáo thật. Phiên này làm lại để bám mũi giáo và thêm đòn 3 riêng.
> Cuộc trò chuyện MỚI, model 4 Neon. Khi gửi, Claude dán thêm toàn văn `src/vfx/effects/ds_gi_attack.js` hiện có vào cuối mục "Bản cũ".
> Hiệu ứng tạm Claude dựng trong `can_dai.js` (quả cầu sáng ở mũi + 3 tấm vệt gió) sẽ BỎ khi có bản thật.
> Phía game Claude làm sau khi có bản thật: truyền origin là mũi giáo (Vector3 sống), direction 3D theo cán giáo, thêm chuỗi nhịp riêng của giáo trong `combo.json` để nhịp 3 phát `ds_gi_attack3` (hiện giáo mượn nhịp đoản kiếm nên nhịp 3 đang phát vệt chém kiếm `tt_dk_attack3`).
> Số tầm và độ rộng lấy từ dữ liệu sẵn có: giáo đường thẳng dài 4 m, rộng 1 m (`main_weapons.json`); nhịp 3 nhân `finisher.hitbox` 1,25 (`combo.json`) thành 5 m × 1,25 m. Timing đề xuất của ds_gi_attack3 do Claude đề xuất theo tt_dk_attack3 (75 / 220 / 260), HUY duyệt khi xem đơn.

=====
Chỉ cần mã nguồn dạng văn bản (JavaScript, GLSL), không tạo ảnh hay video.

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành", thời Văn Lang, đồ đồng Đông Sơn. Camera chéo từ trên cao kiểu Diablo, góc cố định: camera ở phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40. Chơi trên điện thoại màn hình ngang (máy chuẩn iPhone 13 Pro Max, Safari). Three.js 0.187, Vite, ES modules. Game CÓ bloom (lớp sáng lan tự viết, lọc phần sáng rồi làm nhòe) nên màu sáng dễ cháy trắng: lõi dùng palette.glow vừa phải, phần lớn dùng primary/secondary.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối qua hợp đồng giao diện dưới đây, phải tuân thủ tuyệt đối.

## Hợp đồng giao diện

Mỗi hiệu ứng là 1 file `src/vfx/effects/<vfxId>.js`, xuất đúng dạng:

export default {
  id: 'ds_gi_attack',                         // trùng tên file
  budget: { low: 20, mid: 50, high: 120 },    // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette:{primary,secondary,glow,dark} (THREE.Color),
    //         origin (Vector3), direction (Vector3 chuẩn hóa), targetPoint (Vector3),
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
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Không đủ ngân sách thì hiệu ứng bị bỏ qua.
- Rung màn hình, khựng hình do VfxManager làm.
- File nào bắt đầu bằng _ hoặc nằm trong `_khoi/` thì không phải hiệu ứng (khối dùng chung).

Quy tắc:
- Chỉ tạo/sửa file trong `src/vfx/effects/` và `src/vfx/shaders/`. Chỉ import 'three' và file trong 2 thư mục đó.
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ ctx.timing, màu lấy từ ctx.palette. Không viết cứng màu, thời gian. Hiệu ứng người chơi KHÔNG dùng màu tím (dành cho cảnh báo của quái).
- Không vượt budget. Mức Thấp vẫn phải đẹp.
- Geometry / material / texture dùng chung tạo 1 lần ở cấp module; dispose() không dispose đồ dùng chung. Không tạo geometry/material mới mỗi khung.
- Đủ 3 nhịp (tụ lực → bùng nổ → tan biến), nhiều lớp (lõi, viền sáng, hạt). Không máu me.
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

- `./_khoi/toe_hat.js`: createToeHat(scene, { origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax, coreColor, color, spawnRadius }) → { update(dt), isFinished(), dispose() }. Tóe tia / hạt (InstancedMesh dùng chung). Lưu ý: spreadAngle và verticalSpread tính bằng ĐỘ.
- `./_khoi/vong_no.js`: createVongNo(scene, { origin, radius, color, coreColor, rayCount, flashSize, ground, maxParticles, particleLife, gravity, quality }) → vòng nổ.
- `./_khoi/khi_than.js`: createKhiThan(scene, { origin, direction, radius, height, mode 'glow'|'smoke', maxParticles, riseSpeed, particleSize, opacity, color, coreColor, ... }) → khí / hạt bốc, lặp không giật.
- `./_khoi/camera_facing.js`: CAMERA_YAW, CAMERA_PITCH, faceFixedCamera(obj, roll) → quay tấm phẳng về camera.
Nếu thấy cần tham số chưa có, hãy hỏi thay vì sửa khối (khối đang được nhiều hiệu ứng khác dùng).

## PHIÊN 19b: Giáo đồng (Đấu sĩ), đâm thẳng có lực

Giáo đồng mũi lá dài khoảng 0,3 m, tua đỏ, cán dài 2 m. Nhân vật cầm hai tay, lao người đâm tới. Ba đòn liên tiếp, 1,6 đòn/giây, hai đòn có thể chồng lên nhau nên mỗi đòn phải gọn.

KHÁC phiên 19 (quan trọng):
- ctx.origin = MŨI GIÁO (đầu nhọn của lưỡi), là Vector3 SỐNG: game cập nhật mỗi khung theo mũi giáo thật trong tay nhân vật (lúc tụ lực mũi giáo lùi về sau, lúc bùng nổ phóng tới trước khoảng 0,5 m). Hiệu ứng phải đọc lại ctx.origin trong update, KHÔNG chép một lần lúc create.
- ctx.direction = hướng cán giáo lúc đâm, đã chuẩn hóa, CÓ THỂ chếch lên hoặc xuống (không nằm ngang): đòn 1 chếch lên khoảng 11°, đòn 2 chếch xuống khoảng 11°, đòn 3 gần như ngang. Dùng đúng vector 3D này để dựng hướng luồng gió (không ép y = 0). Game truyền sẵn hướng lúc bùng nổ; trong lúc tụ lực có thể lệch vài độ, không cần bám.
- Độ cao mũi giáo: đòn 1 khoảng 1,5 m, đòn 2 khoảng 0,9 m, đòn 3 khoảng 1,2 m so với mặt đất.

1. `ds_gi_attack` – đòn 1 và đòn 2 (làm lại từ bản phiên 19).
- Đường đâm: từ ctx.origin theo ctx.direction, dài ctx.range = 4 m, rộng 1 m. ctx.radius = 4.
- Timing: game truyền 60 / 120 / 200 ms (giữ như cũ).
- Tụ lực: MŨI GIÁO SÁNG DẦN theo màu hành: một điểm sáng thon dài bọc lưỡi giáo (dài khoảng 0,3 m, dọc theo direction, phía sau ctx.origin), lõi glow nhỏ, viền primary. Bám theo ctx.origin mỗi khung.
- Bùng nổ: mũi giáo bừng sáng mạnh, rồi VỆT XÉ GIÓ phóng từ mũi giáo về phía trước hết 4 m: vài sợi gió mảnh, nhọn, chạy nhanh dọc trục (như không khí bị xé toạc), thêm 1 vòng sóng khí hình nón mỏng bật ra quanh mũi giáo ngay lúc đâm (sóng nén, mở rộng nhanh rồi tắt). Cuối đường đâm có chớp nhỏ và vài tia tóe theo hướng đâm. Không che nhân vật.
- Tan biến: vệt gió mờ dần, co về phía đầu đường đâm; điểm sáng ở mũi giáo tắt dần.
- budget { low: 20, mid: 50, high: 120 }.

2. `ds_gi_attack3` – đòn 3, MẠNH và SÁNG hơn rõ rệt (file mới).
- Đường đâm: dài ctx.range = 5 m, rộng 1,25 m. ctx.radius = 5.
- Timing đề xuất 75 / 220 / 260 ms (dài hơn đòn 1, 2).
- Tụ lực: mũi giáo sáng lên RỰC hơn đòn 1, 2, kèm vài hạt sáng màu hành bị hút vào mũi giáo (như gom lực).
- Bùng nổ: mũi giáo chớp sáng lớn; vệt xé gió DÀY và dài hơn (cả 5 m), có lõi sáng dọc trục và 2–3 vòng sóng khí hình nón nối tiếp nhau dọc đường đâm (cách nhau khoảng 1,2 m, vòng sau to hơn vòng trước); cuối đường đâm nổ một chớp rõ (có thể dùng vong_no cỡ nhỏ, đứng thẳng theo direction hoặc nằm trên đất tùy bạn thấy đẹp), tia tóe nhiều hơn. Trả về { shake: 0.15 } khi vào burst.
- Tan biến: vệt gió tan thành hạt sáng trôi theo hướng đâm, mờ trong khoảng 0,26 s.
- budget { low: 30, mid: 70, high: 160 }.

Chung cho cả hai: đòn 3 phải nhìn ra ngay là mạnh hơn (sáng hơn, dày hơn, dài hơn) nhưng vẫn dùng cùng ngôn ngữ hình ảnh với đòn 1, 2. Mỗi đòn tối đa 5 draw call.

## Bản cũ (phiên 19) để tham khảo

Đây là `src/vfx/effects/ds_gi_attack.js` hiện có. Được viết lại toàn bộ; giữ những phần thấy hợp (ví dụ shader luồng kình) nhưng phải đổi để bám ctx.origin sống và ctx.direction 3D như trên.

(Claude dán toàn văn file vào đây khi gửi)

## Khi xong, trả về

1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ // src/vfx/effects/ds_gi_attack.js. Khối ví dụ minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức, số draw call.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

---
## Nhật ký (Claude ghi, không gửi)
- 2026-12-13: soạn đơn, chờ HUY duyệt.

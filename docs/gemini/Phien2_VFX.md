# GEMINI – PHIÊN 2: VÒNG CẢNH BÁO TÍM (tròn, đường thẳng, nón)

> Claude gửi file này cho Gemini 4 Neon trên web (skill `vfx-gemini`), cuộc trò chuyện MỚI. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang; máy kiểm tra chuẩn iPhone 13 Pro Max, Safari.
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40; tức camera nhìn về hướng −X −Z.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối. Đây là phiên 2; phiên 1 bạn đã làm vệt chém và tia tóe (các khối dùng chung có sẵn liệt kê ở cuối).

## Việc của phiên này (4 file)

1. Khối dùng chung `src/vfx/effects/_khoi/vong_canh_bao.js`: vùng cảnh báo tím có tham số hình (tròn / đường / nón), kích thước, tiến độ lấp đầy.
2. `src/vfx/effects/canh_bao_tron.js`
3. `src/vfx/effects/canh_bao_duong.js`
4. `src/vfx/effects/canh_bao_non.js`
Shader dùng chung (nếu cần) để trong `src/vfx/shaders/`.

## Vai trò của vòng cảnh báo trong lối chơi (GDD 9.2, 9.3) – QUAN TRỌNG NHẤT
- Mọi đòn của quái và boss đều có vùng cảnh báo trên đất trước khi đánh. Người chơi nhìn vùng này để NÉ. Đọc được rõ ràng quan trọng hơn đẹp.
- Màu TÍM `ctx.warningColor` (#b04cff) dành RIÊNG cho cảnh báo của quái; không lớp nào dùng màu hành (`ctx.palette`).
- Đơn giản, sạch, dễ đọc: viền nét + phần trong lấp đầy dần. Không hạt rườm rà, không khói che. Phải nhìn ra ngay MÉP vùng (ranh giới an toàn).
- Vùng cảnh báo phải nằm TRÊN mọi hiệu ứng dưới đất của người chơi (vẽ sau, renderOrder cao) và không nhấp nháy z-fighting với sàn: sàn ở y = 0, hoa văn trang trí trên sàn ở y = 0,015; đặt cảnh báo khoảng y = 0,03–0,05, depthWrite false.
- Trên sàn đá màu nâu (#6e5a3e) dưới ánh sáng ấm, nên tím cần đủ đậm để nổi.

## Nhịp và thời gian (chung cho cả 3)
- Tụ lực = thời gian cảnh báo của đòn (`ctx.timing.charge`, từ 800 ms đến khoảng 1500 ms, mỗi đòn khác nhau, KHÔNG viết cứng): viền hiện ngay từ đầu; phần trong lấp đầy dần (tròn: từ tâm ra ngoài; đường: từ điểm đầu tới điểm cuối; nón: từ gốc ra ngoài). Lấp đầy 100% đúng lúc hết `charge` = lúc đòn đánh xuống. Nên có nhịp "dồn gấp" ở 20% cuối (ví dụ viền sáng lên / nháy nhanh) để người chơi biết sắp đánh.
- Bùng nổ (`burst`, khoảng 100 ms): chớp sáng một lần.
- Tan biến (`fade`, khoảng 150 ms): mờ nhanh.
- Quái có thể chết hoặc bị ngắt giữa lúc cảnh báo: VfxManager khi đó nhảy thẳng sang `onPhase('fade')` (không qua burst). Hiệu ứng phải mờ đi gọn gàng từ bất kỳ trạng thái lấp đầy nào, KHÔNG chớp sáng.
- Budget hạt (Thấp / Trung / Cao), mỗi cái: **0 / 10 / 20** (chủ yếu là mặt phẳng, gần như không cần hạt).
- Có thể có nhiều cảnh báo cùng lúc (đông quái; boss mưa đồng 3–5 vòng liên tiếp): dùng chung geometry / material ở cấp module, mỗi lần phát chỉ clone material hoặc dùng uniform riêng.

## Tham số game truyền vào (đọc đúng trường)
- `canh_bao_tron` – aimType `area`: tâm = `ctx.targetPoint` (y = 0), bán kính = `ctx.radius` (1,5 – 5 m).
- `canh_bao_duong` – aimType `direction`: điểm đầu = `ctx.origin` (vị trí quái, y = 0), hướng = `ctx.direction` (đã chuẩn hóa, nằm ngang), NỬA bề rộng = `ctx.radius` (ví dụ 0,6 → rộng 1,2 m), chiều dài = `ctx.range` (ví dụ 4–5 m). Dùng cho đòn lao / vồ.
- `canh_bao_non` – aimType `direction`: gốc = `ctx.origin`, hướng = `ctx.direction`, TẦM (bán kính nón) = `ctx.radius`, góc nón = `ctx.angle` (độ, ví dụ 90 hoặc 120). Dùng cho đòn gầm / chém rộng.
- Hướng: góc yaw = `Math.atan2(direction.x, direction.z)`; hướng +Z cục bộ = phía trước.

## Hợp đồng giao diện (GDD mục 11.5) – tuân thủ tuyệt đối

Mỗi hiệu ứng là 1 file `src/vfx/effects/<vfxId>.js`, xuất đúng dạng:

```js
export default {
  id: 'tt_dk_attack',                       // trùng tên file
  budget: { low: 40, mid: 100, high: 250 }, // số hạt tối đa theo mức đồ họa
  create(ctx) {
    // ctx = { scene, quality: 'low'|'mid'|'high', element, palette:{primary,secondary,glow,dark} (THREE.Color),
    //         warningColor, origin (Vector3), direction (Vector3 đã chuẩn hóa), targetPoint (Vector3),
    //         radius (m), timing:{charge,burst,fade} (ms), angle (độ), range (m), swing (1 | -1) }
    return {
      update(dt, phase, tMs) {},  // gọi mỗi khung hình; dt tính bằng GIÂY; phase và tMs (ms từ lúc phát) là thông tin thêm
      onPhase(phase) {},          // 'charge' | 'burst' | 'fade'; có thể trả về { shake: số 0..1 }
      isDone() { return false; }, // trả true nếu muốn kết thúc sớm
      dispose() {}                // gỡ khỏi scene, giải phóng tài nguyên RIÊNG của lần phát này
    };
  }
};
```

Cách VfxManager (do Claude viết, bạn KHÔNG sửa) chạy hiệu ứng:
- Tìm file thật bằng `import.meta.glob(['./effects/*.js', '!./effects/_*.js'], { eager: true })`. Nghĩa là: chỉ file nằm TRỰC TIẾP trong `effects/` và tên không bắt đầu bằng `_` mới được coi là hiệu ứng. Thư mục `_khoi/` được bỏ qua, hiệu ứng tự `import` khối từ `./_khoi/vet_chem.js`.
- Khi phát: gọi `create(ctx)`, rồi `onPhase('charge')` ngay. Khi hết `timing.charge` thì gọi `onPhase('burst')`, hết `charge + burst` thì gọi `onPhase('fade')`, hết `charge + burst + fade` thì gọi `dispose()` và bỏ đi.
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Nếu không còn đủ ngân sách cho `budget` của hiệu ứng thì hiệu ứng đó bị bỏ qua, không phát.
- Rung màn hình và khựng hình (hit-stop) do VfxManager làm. Trong lúc khựng hình (khoảng 55 ms khi trúng), VfxManager VẪN gọi `update` bình thường.
- Hiện CHƯA có bloom (hậu xử lý) trong game. Để tạo cảm giác phát sáng, dùng `AdditiveBlending`, `depthWrite: false`, màu glow, lớp viền mờ. Viết sao cho khi sau này bật bloom vẫn đẹp.

Quy tắc:
- Không sửa file nào ngoài `src/vfx/effects/` và `src/vfx/shaders/`. Không dùng thư viện ngoài Three.js (import `* as THREE from 'three'`).
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ `ctx.timing`, màu lấy từ `ctx.palette`. Không viết cứng.
- Không vượt `budget`. Mức Thấp vẫn phải đẹp, chỉ bớt hạt và bớt lớp phụ.
- Dùng lại geometry / material / texture giữa các lần phát (tạo 1 lần ở cấp module). `dispose()` chỉ giải phóng thứ riêng của lần phát đó, KHÔNG dispose đồ dùng chung.
- Nếu cần material riêng cho mỗi lần phát (để chỉnh độ mờ riêng), dùng `material.clone()` có kiểm soát hoặc truyền giá trị qua thuộc tính instance; ghi rõ cách làm.
- Mỗi hiệu ứng đủ 3 nhịp (tụ lực → bùng nổ → tan biến) và nhiều lớp (lõi, viền phát sáng, tia/hạt; dấu trên đất nếu hợp).
- Văn hóa: hành Kim mang chất kiếm khí, hoa văn trống đồng Đông Sơn. Không máu me.
- Nhìn rõ từ camera chéo trên cao, trên màn hình điện thoại 6,7 inch nằm ngang. Hiệu ứng không được che kín nhân vật.

## Khối dùng chung đã có từ phiên 1 (dùng lại nếu hợp, KHÔNG viết lại)
- `src/vfx/effects/_khoi/camera_facing.js`: `CAMERA_YAW`, `CAMERA_PITCH`, `faceFixedCamera(obj, roll)` – xoay mặt phẳng quay về camera cố định.
- `src/vfx/effects/_khoi/vet_chem.js`: `createVetChem(scene, opts)` – vệt chém hình cung (ShaderMaterial, AdditiveBlending).
- `src/vfx/effects/_khoi/toe_hat.js`: `createToeHat(scene, opts)` – tóe tia / hạt (InstancedMesh dùng chung).
Lưu ý từ phiên 1: với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu thêm lần nữa; `smoothstep` luôn để edge0 < edge1 (GLSL ES). Với cảnh báo tím, NormalBlending thường dễ đọc hơn Additive trên nền sáng; bạn tự chọn và giải thích.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ `// src/vfx/effects/canh_bao_tron.js`. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa.
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

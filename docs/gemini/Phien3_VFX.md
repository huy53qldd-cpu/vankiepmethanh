# GEMINI – PHIÊN 3: HÀO QUANG + PHÁ GIÁP KIM + QUÁI CHẾT

> Claude gửi file này cho Gemini trên web (skill `vfx-gemini`), cuộc trò chuyện MỚI. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang; máy kiểm tra chuẩn iPhone 13 Pro Max, Safari.
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40; tức camera nhìn về hướng −X −Z.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối. Đây là phiên 3; các phiên trước đã làm vệt chém, tia tóe, vòng cảnh báo (các khối dùng chung có sẵn liệt kê ở cuối).

## Việc của phiên này (3 file)

1. Khối dùng chung `src/vfx/effects/_khoi/hao_quang.js`: hào quang quanh thân một đối tượng. Tham số: điểm neo (Vector3, có thể đang di chuyển), bán kính thân, chiều cao thân, màu, kiểu (`'boc_len'` hạt / hơi bốc lên, `'xoay'` vòng / mảnh xoay quanh thân, `'chop'` chớp sáng nhịp), cường độ 0..1, mức đồ họa, số hạt tối đa. Có hàm `pulse()` để chớp một nhịp từ bên ngoài. Khối này sau này dùng cho 5 thuộc tính tinh anh (cuồng bạo, phản đòn, hút máu, tách đôi…) và boss cuồng nộ, nên thiết kế tổng quát, đổi màu / kiểu bằng tham số.
2. `src/vfx/effects/hieu_ung_kim.js` (Phá giáp – hành Kim).
3. `src/vfx/effects/quai_chet.js` (Quái chết).
Shader dùng chung (nếu cần) để trong `src/vfx/shaders/`.

## 1. `hieu_ung_kim` – Phá giáp (giảm 20% giáp trong 2 giây) · DUY TRÌ · BÁM
- Phát trên quái bị đánh thường hành Kim trúng. Màu: `ctx.palette` (game luôn truyền palette hành Kim: trắng bạc / vàng kim).
- Tham số: `ctx.origin` = vị trí quái. **Đây là Vector3 SỐNG của quái (quái vẫn chạy), KHÔNG clone; mỗi khung hình đọc lại `ctx.origin` để hiệu ứng bám theo.** `ctx.radius` = bán kính thân quái (0,55–0,6 m). `ctx.range` = chiều cao thân quái tính từ chân (hổ xám 1,1 m, tinh linh cây 2,4 m).
- Timing **150 / 1650 / 200**. Budget **15 / 40 / 80**.
- Tụ lực (150 ms): vết nứt kim loại vàng trắng lóe lên trên thân quái.
- Bùng nổ (LẶP, xem cách chạy bên dưới): vết nứt lấp lánh, mảnh kim loại nhỏ bong ra rơi xuống; trên đỉnh đầu quái (`origin.y + range + 0,3`) có biểu tượng khiên vỡ nhỏ quay về camera.
- Tan biến (200 ms): vết nứt mờ đi, khiên tan.
- Cùng lúc có thể có tới 5 quái bị phá giáp (một nhát chém trúng 5 quái). Đừng che kín thân quái; người chơi vẫn phải thấy quái và vòng cảnh báo tím dưới đất.

## 2. `quai_chet` – Quái chết
- `ctx.origin` = vị trí quái lúc chết (đã clone, đứng yên). `ctx.direction` = hướng từ người chơi tới quái (nằm ngang, chuẩn hóa) → hạt hơi bay về hướng này. `ctx.radius` = bán kính thân. `ctx.range` = chiều cao thân (như trên). Màu: `ctx.palette` = palette hành của map (map 1 là Kim).
- Timing **50 / 200 / 600**. Budget **20 / 50 / 120**.
- Tụ lực (50 ms): thân quái chớp sáng (một khối sáng ôm thân, kích thước theo radius × range).
- Bùng nổ (200 ms): thân tan thành hạt sáng bay lên (dùng lại khối `toe_hat` nếu hợp, hoặc hạt riêng).
- Tan biến (600 ms): hạt tắt dần.
- Không máu me (GDD 10.1). Claude tự thu nhỏ và ẩn model quái trong 350 ms; hiệu ứng chỉ vẽ phần sáng / hạt.
- Có thể nhiều quái chết cùng lúc (tối đa 5 trong một nhát).

## Cách chạy hiệu ứng DUY TRÌ (loop) – đọc kỹ
- `hieu_ung_kim` có `loop: true`. VfxManager: `onPhase('charge')` → hết 150 ms gọi `onPhase('burst')` → GIỮ NGUYÊN nhịp burst vô thời hạn (không tự sang fade sau 1650 ms) cho tới khi game gọi `release()` (hết 2 giây phá giáp, hoặc quái chết) → `onPhase('fade')` → sau 200 ms thì `dispose()`.
- Khi quái bị dính phá giáp lần nữa lúc đang burst, game gọi `refresh()`: phase VẪN là `'burst'` nhưng `tMs` bị kéo lùi về 150. Nghĩa là `tMs` có thể GIẢM. Hãy tự tính thời gian bằng `dt` cộng dồn cho chuyển động; có thể dùng việc `tMs` giảm để lóe lại vết nứt một nhịp (không bắt buộc).
- Hiệu ứng lặp (lấp lánh, mảnh rơi) phải lặp mượt, không giật khi chạy 5–10 giây liền.
- Quái có thể chết giữa lúc phá giáp: game gọi `release()` (sang fade) rồi phát `quai_chet`. Hai hiệu ứng chồng nhau phải vẫn đẹp.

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
- Tìm file thật bằng `import.meta.glob(['./effects/*.js', '!./effects/_*.js'], { eager: true })`. Nghĩa là: chỉ file nằm TRỰC TIẾP trong `effects/` và tên không bắt đầu bằng `_` mới được coi là hiệu ứng. Thư mục `_khoi/` được bỏ qua, hiệu ứng tự `import` khối từ `./_khoi/...`.
- Khi phát: gọi `create(ctx)`, rồi `onPhase('charge')` ngay. Khi hết `timing.charge` thì gọi `onPhase('burst')`, hết `charge + burst` thì gọi `onPhase('fade')` (trừ hiệu ứng loop, xem trên), hết `charge + burst + fade` thì gọi `dispose()` và bỏ đi.
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Nếu không còn đủ ngân sách cho `budget` của hiệu ứng thì hiệu ứng đó bị bỏ qua, không phát.
- Rung màn hình và khựng hình (hit-stop) do VfxManager làm. Trong lúc khựng hình (khoảng 55 ms khi trúng), VfxManager VẪN gọi `update` bình thường.
- Hiện CHƯA có bloom (hậu xử lý) trong game. Để tạo cảm giác phát sáng, dùng `AdditiveBlending`, `depthWrite: false`, màu glow, lớp viền mờ. Viết sao cho khi sau này bật bloom vẫn đẹp.

Quy tắc:
- Không sửa file nào ngoài `src/vfx/effects/` và `src/vfx/shaders/`. Không dùng thư viện ngoài Three.js (import `* as THREE from 'three'`).
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ `ctx.timing`, màu lấy từ `ctx.palette`. Không viết cứng.
- Không vượt `budget`. Mức Thấp vẫn phải đẹp, chỉ bớt hạt và bớt lớp phụ.
- Dùng lại geometry / material / texture giữa các lần phát (tạo 1 lần ở cấp module). `dispose()` chỉ giải phóng thứ riêng của lần phát đó, KHÔNG dispose đồ dùng chung (kể cả buffer attribute dùng chung).
- Nếu cần material riêng cho mỗi lần phát (để chỉnh độ mờ riêng), dùng `material.clone()` có kiểm soát hoặc truyền giá trị qua thuộc tính instance; ghi rõ cách làm.
- Mỗi hiệu ứng đủ 3 nhịp (tụ lực → bùng nổ → tan biến) và nhiều lớp (lõi, viền phát sáng, tia/hạt).
- Văn hóa: hành Kim mang chất kiếm khí, hoa văn trống đồng Đông Sơn. Không máu me.
- Nhìn rõ từ camera chéo trên cao, trên màn hình điện thoại 6,7 inch nằm ngang. Hiệu ứng không được che kín nhân vật hay quái.

## Khối dùng chung đã có (dùng lại nếu hợp, KHÔNG viết lại, KHÔNG sửa)
- `src/vfx/effects/_khoi/camera_facing.js`: `CAMERA_YAW`, `CAMERA_PITCH`, `faceFixedCamera(obj, roll)` – xoay mặt phẳng quay về camera cố định.
- `src/vfx/effects/_khoi/vet_chem.js`: `createVetChem(scene, opts)` – vệt chém hình cung.
- `src/vfx/effects/_khoi/toe_hat.js`: `createToeHat(scene, opts)` – tóe tia / hạt (InstancedMesh dùng chung). opts: `{ origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }`; trả về `{ update(dt), isFinished(), dispose() }`. Hạt sinh MỘT LẦN lúc tạo (không phát liên tục).
- `src/vfx/effects/_khoi/vong_canh_bao.js`: vùng cảnh báo tím (NormalBlending, y 0,035, renderOrder 20).
Lưu ý từ các phiên trước: với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu thêm lần nữa; `smoothstep` luôn để edge0 < edge1 (GLSL ES). Với ShaderMaterial dùng trên InstancedMesh, `instanceColor` chỉ có khi đã gọi `setColorAt` trước lần vẽ đầu.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ `// src/vfx/effects/quai_chet.js`. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa. Với khối `hao_quang`: ghi rõ API (tham số, hàm trả về).
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

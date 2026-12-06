# GEMINI – PHIÊN 1: VỆT CHÉM ĐOẢN KIẾM + TIA TÓE KHI TRÚNG

> Từ 2026-12-07 Claude tự gửi file này qua Gemini API (skill `vfx-gemini`). Cách làm tay dưới đây chỉ dùng khi API lỗi.
>
> **Hướng dẫn làm tay cho anh Huy:**
> 1. Mở Gemini, tạo cuộc trò chuyện MỚI.
> 2. Chép TOÀN BỘ phần bên dưới đường kẻ `=====`, dán vào Gemini rồi gửi. Không cần đính kèm file nào.
> 3. Gemini trả lời xong: chép toàn bộ câu trả lời, dán lại cho Claude. Claude sẽ đặt file vào đúng chỗ, chạy thử, chụp ảnh và báo anh.
> 4. Nếu Gemini hỏi lại: chép câu hỏi gửi Claude, Claude soạn câu trả lời cho anh.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Camera chéo từ trên cao kiểu Diablo (góc nhìn xuống 55°, cách nhân vật 18 m, fov 40), góc cố định. Chơi trên điện thoại màn hình ngang. Máy kiểm tra chuẩn: iPhone 13 Pro Max, Safari. Three.js bản 0.187, Vite, JavaScript ES modules.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối.

## Việc của phiên này (4 file)

1. Khối dùng chung `src/vfx/effects/_khoi/vet_chem.js`: vệt chém hình cung, có tham số.
2. Khối dùng chung `src/vfx/effects/_khoi/toe_hat.js`: tóe tia / hạt, có tham số.
3. Hiệu ứng `src/vfx/effects/tt_dk_attack.js`: ghép từ khối `vet_chem`.
4. Hiệu ứng `src/vfx/effects/tia_trung_don.js`: ghép từ khối `toe_hat`.

Nếu cần shader dùng chung, để trong `src/vfx/shaders/` (ví dụ `src/vfx/shaders/vet_chem.glsl.js` xuất chuỗi GLSL).

### Khối 1: `vet_chem` – vệt chém hình cung
- Tham số: góc cung (độ), bán kính (m), độ dày, màu (lõi, viền), chiều chém (1 = phải → trái, -1 = trái → phải).
- Sau này dùng lại cho: đòn vồ của hổ, đòn chém của boss Đồng Nhân (cung 120°, bán kính 4 m), và mọi vũ khí cận chiến khác. Vì vậy phải cấu hình được kích thước lớn nhỏ.
- Gợi ý xuất ra: một hàm hoặc class, ví dụ `createVetChem(scene, opts)` trả về đối tượng có `update(dt)`, `setProgress(...)` hoặc tương tự, và `dispose()`. Bạn tự chọn API, nhưng ghi chú rõ ở đầu file.

### Khối 2: `toe_hat` – tóe tia / hạt
- Tham số: số hạt, hướng phun, góc quạt, tốc độ, màu, trọng lực, kích thước hạt.
- Sau này dùng lại cho: quái chết tan thành hạt sáng, mọi đòn trúng khác.
- Hạt phải dùng chung geometry/material giữa các lần phát (pool hoặc InstancedMesh / Points), không tạo mới mỗi lần.

### Hiệu ứng 3: `tt_dk_attack` – đánh thường đoản kiếm (nhân vật hành Kim)
- aimType `direction`, nón 60°, tầm 2,5 m.
- Game truyền: `ctx.origin` = vị trí CHÂN nhân vật (y = 0; người cao khoảng 1,6 m, nên đặt vệt chém ở độ cao khoảng 0,8–1 m), `ctx.direction` = hướng chém (vector đã chuẩn hóa, nằm ngang), `ctx.angle` = 60, `ctx.range` = 2,5, `ctx.radius` = 2,5, `ctx.swing` = 1 hoặc -1 (đổi luân phiên mỗi đòn).
- Tốc đánh 2 đòn/giây: hai đòn liền nhau có thể chồng lên nhau, phải trông gọn, không rối.
- Timing đề xuất **60 / 120 / 200 ms** (tụ lực / bùng nổ / tan biến). Phải trông ổn nếu số này đổi ±50%.
- Budget hạt (Thấp / Trung / Cao): **40 / 100 / 250**.
- Tụ lực: lưỡi kiếm lóe sáng màu hành.
- Bùng nổ: vệt chém hình cung quét theo `swing` (khối `vet_chem`), lõi sáng trắng, viền màu hành.
- Tan biến: vệt chém mờ dần, vài hạt rơi.
- Trả về `{ shake: 0.05 }` hoặc nhỏ hơn ở onPhase 'burst' nếu muốn rung nhẹ (game đã tự rung khi trúng quái, nên có thể không cần).

### Hiệu ứng 4: `tia_trung_don` – tia tóe khi đòn trúng quái
- Phát tại MỖI quái bị trúng (một đòn trúng tối đa 5 quái, tức có thể 5 bản cùng lúc).
- Game truyền: `ctx.origin` = vị trí CHÂN quái (y = 0; quái cao khoảng 0,8–1,2 m, nên đặt tia ở độ cao khoảng 0,6–0,8 m), `ctx.direction` = hướng đòn (từ người chơi tới quái). Màu theo hành người đánh (`ctx.palette`).
- Timing đề xuất **20 / 80 / 150 ms**. Budget hạt mỗi lần: **10 / 25 / 60**.
- Tụ lực: chấm sáng nhỏ. Bùng nổ: tia tóe hình quạt theo hướng đòn (khối `toe_hat`). Tan biến: tia rơi xuống và tắt.
- Hiệu ứng nhỏ nhưng phải đủ sáng để thấy rõ trên màn hình điện thoại nhìn từ trên cao.

## Bảng màu (ctx.palette đã là THREE.Color, đọc từ JSON; KHÔNG viết cứng màu trong code)

| Hành | primary | secondary | glow | dark |
|---|---|---|---|---|
| kim | #f4e3a8 | #d9a441 | #fffbe6 | #6b5320 |
| moc | #3fd7a0 | #1f8f5f | #c8ffe8 | #14432f |
| thuy | #55aaff | #2366c9 | #d8efff | #122a55 |
| hoa | #ff7a2e | #d6311b | #fff0c8 | #5a160c |
| tho | #d2a45a | #8c6430 | #fff1cf | #43301a |

Bản thử chỉ dùng hành Kim (vàng trắng, kiếm khí, hoa văn trống đồng Đông Sơn), nhưng hiệu ứng phải đổi đúng màu khi đổi hành vì trang thử có nút đổi hành.
Màu TÍM dành riêng cho vòng cảnh báo của quái: hiệu ứng của người chơi KHÔNG dùng tím.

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

## File mẫu đang có trong dự án (tham khảo cách viết)

```js
import * as THREE from 'three';
const sharedGeo = new THREE.RingGeometry(0.85, 1, 48); // dùng chung giữa các lần phát

export default {
  id: '_mau_hieu_ung',
  budget: { low: 0, mid: 0, high: 0 },
  create(ctx) {
    const mat = new THREE.MeshBasicMaterial({
      color: ctx.palette.primary, transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(sharedGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(ctx.origin);
    ring.position.y = 0.05;
    ctx.scene.add(ring);
    let phase = 'charge';
    let t = 0;
    return {
      update(dt) {
        t += dt * 1000;
        const { charge, burst, fade } = ctx.timing;
        if (phase === 'charge') mat.opacity = Math.min(1, t / charge) * 0.4;
        if (phase === 'burst') ring.scale.setScalar(ctx.radius * Math.min(1, (t - charge) / burst));
        if (phase === 'fade') mat.opacity = 1 - Math.min(1, (t - charge - burst) / fade);
      },
      onPhase(p) {
        phase = p;
        if (p === 'burst') { mat.opacity = 1; return { shake: 0.2 }; }
        return null;
      },
      isDone() { return false; },
      dispose() { ring.removeFromParent(); mat.dispose(); },
    };
  },
};
```

Lưu ý hệ trục: Three.js, trục Y hướng lên, mặt đất là mặt phẳng XZ. `ctx.direction` nằm ngang (y = 0). Góc yaw của hướng: `Math.atan2(direction.x, direction.z)`.

## Khi xong, trả về

1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ `// src/vfx/effects/tt_dk_attack.js`. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ước tính ở 3 mức đồ họa.
3. Cách thử: mở trang `vfx-lab.html`, chọn hiệu ứng nào, cần chú ý gì.
4. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

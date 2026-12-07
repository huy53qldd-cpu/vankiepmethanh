# GEMINI – PHIÊN 4: SÓNG CHẤN + HỔ XÁM VỒ + TINH LINH CÂY GỌI RỄ + HỔ TINH GẦM

> Claude gửi file này cho Gemini trên web (skill `vfx-gemini`), cuộc trò chuyện MỚI, model 4 Neon. Phần dưới đường kẻ `=====` là nội dung gửi đi.

=====

Bạn là chuyên gia VFX real-time cho Three.js, chuyên hiệu ứng game trên điện thoại.

Dự án: game nhập vai web 3D tiên hiệp Việt "Vạn Kiếp Mê Thành". Three.js 0.187, Vite, JavaScript ES modules. Chơi trên điện thoại màn hình ngang; máy kiểm tra chuẩn iPhone 13 Pro Max, Safari.
Camera CỐ ĐỊNH, không xoay: nằm phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40; tức camera nhìn về hướng −X −Z.

Vai trò của bạn: CHỈ làm hiệu ứng hình ảnh. Game logic do AI khác (Claude) làm. Hai bên nối với nhau qua "hợp đồng giao diện" bên dưới, phải tuân thủ tuyệt đối. Đây là phiên 4; các phiên trước đã làm vệt chém, tia tóe, vòng cảnh báo, hào quang (các khối dùng chung có sẵn liệt kê ở cuối).

## QUY TẮC ĐỊNH DẠNG CODE (bắt buộc, sai là không dùng được)
- KHÔNG dùng dấu backtick (dấu huyền đơn) ở bất cứ đâu trong code, kể cả trong comment. Không dùng template literal.
- Shader viết bằng mảng chuỗi nháy đơn: `['dòng 1', 'dòng 2'].join('\n')`.
- Comment chỉ dùng `//`, không dùng `/* */`.

## Việc của phiên này (4 file)

1. Khối dùng chung `src/vfx/effects/_khoi/song_chan.js`: sóng chấn lan trên mặt đất. Tham số: tâm, hướng, góc mở (360 = vòng tròn đủ, nhỏ hơn = hình nón / quạt), bán kính tối đa, độ cao sóng, số vòng sóng nối nhau, màu sóng, màu bụi / đá vụn, số hạt tối đa, mức đồ họa. Có hàm đặt tiến độ 0..1 và độ mờ. Sau này dùng cho boss dậm đất (vòng tròn 4 m, đá vụn bắn lên) và rìu của người chơi, nên thiết kế tổng quát.
2. `src/vfx/effects/ho_xam_vo.js` (Hổ xám vồ).
3. `src/vfx/effects/tinh_linh_cay_goi_re.js` (Tinh linh cây gọi rễ).
4. `src/vfx/effects/ho_tinh_gam.js` (Hổ thành tinh gầm).
Shader dùng chung (nếu cần) để trong `src/vfx/shaders/`.

Cả 3 là đòn của QUÁI, phát NGAY SAU khi vòng cảnh báo tím lấp đầy. Vùng cảnh báo tím còn hiện thêm khoảng 250 ms rồi tan, nên hai bên chồng nhau một lúc ngắn. Hiệu ứng KHÔNG dùng màu tím.

## 1. `ho_xam_vo` – Hổ xám vồ
- Đi sau cảnh báo đường thẳng (rộng 1,2 m, dài tối đa 4 m).
- `ctx.origin` = điểm hổ DỪNG (mặt đất, y = 0, đã clone, đứng yên). `ctx.direction` = hướng lao (nằm ngang, chuẩn hóa). `ctx.radius` = cỡ: hổ xám 1; tinh anh Hổ thành tinh 1,5 → mọi kích thước nhân theo `radius`. `ctx.angle` = 90 (góc cung vuốt), `ctx.range` = 1,2 m (tầm vuốt trước mặt hổ; KHÔNG phải chiều cao).
- Lúc phát, hổ bắt đầu lao và tới `origin` sau 150 ms. Vuốt nên hiện rõ nhất quanh mốc 100–200 ms. Thân hổ cao khoảng 1,1 m, dài khoảng 1,6 m.
- Timing **50 / 150 / 200**. Budget **15 / 40 / 80**.
- Tụ lực (50 ms): bụi tung phía sau chân hổ (ngược `direction`).
- Bùng nổ (150 ms): 3 vệt vuốt cào song song, trắng xám, ở trước mặt hổ tại điểm dừng (dùng khối `vet_chem`, mỗi vệt mảnh, lệch nhau).
- Tan biến (200 ms): vệt mờ, bụi lắng.
- Có thể 5 hổ vồ cùng lúc. Vuốt của quái phải khác rõ vệt chém vàng kim của người chơi.

## 2. `tinh_linh_cay_goi_re` – Tinh linh cây gọi rễ
- Đi sau cảnh báo tròn bán kính 1,5 m. Dùng `ctx.targetPoint` (mặt đất, y = 0) và `ctx.radius` = 1,5. `ctx.direction` không có ý nghĩa ở đây, bỏ qua.
- Timing **100 / 400 / 400**. Budget **20 / 50 / 120**.
- Tụ lực (100 ms): đất nứt nhẹ trong vòng tròn.
- Bùng nổ (400 ms): 4–6 rễ cây nhọn, cong, trồi lên nhanh (khoảng 100 ms đầu) rồi giữ; đất đá văng. Rễ là KHỐI ĐẶC nhìn ra chất gỗ (NormalBlending, có ghi depth), không phải khối sáng. Rễ cao khoảng 1,0–1,6 m, nằm gọn trong `radius`, chừa giữa để thấy người chơi (cao khoảng 1,7 m).
- Tan biến (400 ms): rễ rút xuống đất, vết nứt mờ, bụi lắng.
- Màu: nâu gỗ, xanh rêu.

## 3. `ho_tinh_gam` – Hổ thành tinh gầm
- Đi sau cảnh báo nón 90°, tầm 5 m. `ctx.origin` = vị trí hổ (mặt đất, y = 0), `ctx.direction` = hướng gầm, `ctx.angle` = 90, `ctx.range` = `ctx.radius` = 5 (tầm nón, m). Hổ thành tinh to gấp 1,5 hổ xám: miệng ở độ cao khoảng 1,2 m, cách tâm khoảng 1,1 m về phía trước.
- Timing **150 / 300 / 300**. Budget **20 / 60 / 150**.
- Tụ lực (150 ms): hổ hít vào, vòng gợn không khí và hạt bụi hút về trước miệng.
- Bùng nổ (300 ms): 2–3 lớp sóng âm hình nón lan từ miệng ra hết tầm (khối `song_chan` dạng nón), cỏ lá bay theo hướng gầm. `onPhase('burst')` trả về `{ shake: 0.2 }`.
- Tan biến (300 ms): sóng tan, lá rơi.
- Mép sóng phải khớp đúng vùng nón (không vẽ ra ngoài góc 90° và tầm 5 m), vì người chơi dựa vào đó để né.
- Không dùng kỹ thuật méo hình cần đọc lại khung hình (không render target); gợn không khí vẽ bằng vòng mờ.

## Màu của đòn quái (ngoại lệ của quy tắc màu)
Ba hiệu ứng này mang màu riêng của quái, KHÔNG theo `ctx.palette` (palette hành Kim trùng màu đòn người chơi). Khai báo màu thành hằng số ở đầu mỗi file để dễ chỉnh. Khối `song_chan` thì nhận màu qua tham số, không viết cứng.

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
- Khi phát: gọi `create(ctx)`, rồi `onPhase('charge')` ngay. Khi hết `timing.charge` thì gọi `onPhase('burst')`, hết `charge + burst` thì gọi `onPhase('fade')` (cả 3 hiệu ứng phiên này đều chạy MỘT LẦN, không lặp), hết `charge + burst + fade` thì gọi `dispose()` và bỏ đi.
- Giới hạn hạt toàn cục: Thấp 600, Trung 1500, Cao 4000. Nếu không còn đủ ngân sách cho `budget` của hiệu ứng thì hiệu ứng đó bị bỏ qua, không phát.
- Rung màn hình và khựng hình (hit-stop) do VfxManager làm. Trong lúc khựng hình (khoảng 55 ms khi trúng), VfxManager VẪN gọi `update` bình thường.
- Hiện CHƯA có bloom (hậu xử lý) trong game. Để tạo cảm giác phát sáng, dùng `AdditiveBlending`, `depthWrite: false`, màu glow, lớp viền mờ. Viết sao cho khi sau này bật bloom vẫn đẹp.

Quy tắc:
- Không sửa file nào ngoài `src/vfx/effects/` và `src/vfx/shaders/`. Không dùng thư viện ngoài Three.js (import `* as THREE from 'three'`).
- Không tính sát thương, không đọc/ghi trạng thái game. Chỉ vẽ.
- Thời gian lấy từ `ctx.timing`, không viết cứng; hiệu ứng phải ổn khi timing đổi ±50%. Màu: xem mục "Màu của đòn quái" ở trên.
- Không vượt `budget`. Mức Thấp vẫn phải đẹp, chỉ bớt hạt và bớt lớp phụ.
- Dùng lại geometry / material / texture giữa các lần phát (tạo 1 lần ở cấp module). `dispose()` chỉ giải phóng thứ riêng của lần phát đó, KHÔNG dispose đồ dùng chung (kể cả buffer attribute dùng chung).
- Nếu cần material riêng cho mỗi lần phát (để chỉnh độ mờ riêng), dùng `material.clone()` có kiểm soát hoặc truyền giá trị qua thuộc tính instance; ghi rõ cách làm.
- Mỗi hiệu ứng đủ 3 nhịp (tụ lực → bùng nổ → tan biến) và nhiều lớp (lõi, viền phát sáng, tia/hạt).
- Văn hóa: tiên hiệp Việt, rừng núi cổ. Không máu me.
- Nhìn rõ từ camera chéo trên cao, trên màn hình điện thoại 6,7 inch nằm ngang. Hiệu ứng không được che kín nhân vật hay quái.

## Khối dùng chung đã có (dùng lại nếu hợp, KHÔNG viết lại, KHÔNG sửa)
- `src/vfx/effects/_khoi/camera_facing.js`: `CAMERA_YAW`, `CAMERA_PITCH`, `faceFixedCamera(obj, roll)` – xoay mặt phẳng quay về camera cố định.
- `src/vfx/effects/_khoi/vet_chem.js`: `createVetChem(scene, opts)` – vệt chém hình cung.
- `src/vfx/effects/_khoi/toe_hat.js`: `createToeHat(scene, opts)` – tóe tia / hạt (InstancedMesh dùng chung). opts: `{ origin, direction, count, spreadAngle (độ), verticalSpread (độ), speedMin, speedMax, gravity, drag, sizeMin, sizeMax, stretch, lifeMin, lifeMax (giây), coreColor, color, spawnRadius }`; trả về `{ update(dt), isFinished(), dispose() }`. Hạt sinh MỘT LẦN lúc tạo (không phát liên tục).
- `src/vfx/effects/_khoi/vong_canh_bao.js`: vùng cảnh báo tím (NormalBlending, y 0,035, renderOrder 20).
- `src/vfx/effects/_khoi/hao_quang.js`: `createHaoQuang(scene, opts)` – hào quang quanh thân (phiên này không cần).
API khối `vet_chem`: `createVetChem(scene, { origin (tâm, mặt đất), direction, angle (độ), radius (bán kính ngoài, m), thickness (m), swing (1 | -1), height (độ cao Y, m), tilt (rad), trailLength (0.4..1.0), coreColor, edgeColor, trailColor, quality })`; trả về `{ setProgress(0..1), setOpacity(0..1), setRadius(r, thickness), update(dt), dispose() }`.
Khối `toe_hat` dùng AdditiveBlending (hợp tia sáng). Bụi, đất đá, lá cần NormalBlending thì làm hạt riêng bằng InstancedMesh.
Lưu ý từ các phiên trước: với AdditiveBlending (SrcAlpha, One) đừng nhân alpha vào màu thêm lần nữa; `smoothstep` luôn để edge0 < edge1 (GLSL ES). Với ShaderMaterial dùng trên InstancedMesh, `instanceColor` chỉ có khi đã gọi `setColorAt` trước lần vẽ đầu.

## Khi xong, trả về
1. Code ĐẦY ĐỦ từng file (không rút gọn, không "..."), mỗi file trong MỘT khối code riêng, dòng ĐẦU TIÊN của khối là comment ghi đường dẫn, ví dụ `// src/vfx/effects/ho_xam_vo.js`. Code tự động tách theo dòng này. Khối code ví dụ / minh họa thì KHÔNG ghi đường dẫn.
2. Với mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt ở 3 mức đồ họa. Với khối `song_chan`: ghi rõ API (tham số, hàm trả về).
3. Chỗ nào chưa rõ thì liệt kê thành câu hỏi, không tự đoán.

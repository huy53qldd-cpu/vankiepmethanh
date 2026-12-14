# PHIÊN 23: làm lại VFX của 9 vũ khí phụ (giao cho Antigravity, model Carbon)

> **TẠM DỪNG 2026-12-14, AI nào đọc tới đây thì KHÔNG làm đơn này.** Làm động tác ra chiêu trước, VFX sau cùng: `docs/hinh-dich/DonHang_DongTac.md`.

> HUY yêu cầu 2026-12-14. Claude không ra lệnh cho Antigravity được, nên HUY mở Antigravity, chọn model Carbon rồi dán phần ở mục "Câu lệnh cho HUY dán".
> Phần từ dấu `=====` trở xuống là đơn hàng, Antigravity tự đọc trong repo.

## Câu lệnh cho HUY dán vào Antigravity

```
Đọc CLAUDE.md và docs/gemini/Phien23_VFX_VuKhiPhu.md trong repo này, rồi làm đúng đơn hàng đó. Bạn là AI VFX. Trước khi sửa, làm mục 1 (lấy code mới về mà không mất file đang dở). Làm xong mỗi nhóm nghề thì dừng lại, đưa ảnh cho tôi duyệt rồi mới làm nhóm sau. Không commit khi tôi chưa nói "đạt".
```

=====

# ĐƠN HÀNG: làm lại hình ảnh 9 skill vũ khí phụ

Bạn là AI VFX của game 3D tiên hiệp Việt "Vạn Kiếp Mê Thành" (thời Văn Lang, đồ đồng Đông Sơn). Three.js 0.187, Vite, chạy trên điện thoại màn ngang. Lối chơi đã xong, bạn chỉ làm phần nhìn.

## 1. Lấy code mới (bắt buộc, làm trước)

Bản trên máy công ty đang ở commit cũ 33e86ec và có 2 thứ chưa commit: `tools/nen_do_vat.mjs` (thêm dòng `dai_kiem_dong`) và `src/assets/vu-khi/dai_kiem_dong.glb`. Không được làm mất hai thứ này.

1. `git status` để xem còn đúng 2 thứ trên không. Có thêm thứ khác thì dừng và hỏi HUY.
2. `git stash push -u -m "dai kiem dong"`
3. `git pull --ff-only origin main`
4. `git stash pop`. Nếu báo xung đột ở `tools/nen_do_vat.mjs` thì giữ cả dòng mới của `main` lẫn dòng `dai_kiem_dong`.
5. `npm install`, rồi `npm run dev`.

## 2. Được sửa file nào

- 9 file `src/vfx/effects/`: `ds_dg_skill.js`, `ds_kh_skill.js`, `ds_tv_skill.js`, `xt_pt_skill.js`, `xt_lc_skill.js`, `xt_at_skill.js`, `ps_qb_skill.js`, `ps_bu_skill.js`, `ps_mt_skill.js`.
- Shader mới: tạo file mới `src/vfx/shaders/vu_khi_phu_shaders.js`.
- KHÔNG sửa `_khoi/`, `xa_tien_shaders.js`, `phap_su_shaders.js` (đòn đánh thường đã duyệt đang dùng chung), `VfxManager.js`, `SubSkill.js`, `vfx_timing.json` và mọi file ngoài `src/vfx/effects/`, `src/vfx/shaders/`. Cần đổi thì ghi vào câu hỏi cuối báo cáo.

## 3. Vì sao làm lại

Ảnh bản hiện tại, chụp trên vfx-lab hệ Hỏa, tham số như game: `docs/anh-chup/3.11_vfx_vu_khi_phu_truoc.jpg` (mỗi hàng một skill, 4 thời điểm). Nhận xét dưới đây là của Claude khi xem ảnh, không phải lời HUY:

- **HUY chốt 2026-12-14: hướng "rõ vũ khí 3D".** Không làm theo hướng phép hoành tráng che mất món vũ khí.
- Lỗi chung: đa số là một đĩa hoa văn phẳng nằm trên đất. Quả bầu, Bùa và Hình nhân dùng cùng một hình xoáy, nhìn không phân biệt được skill nào. Món vũ khí (dao, tù và, bầu, bùa, hình nhân) gần như không thấy.
- Mục tiêu: nhìn 0,3 giây là biết đang dùng món nào. Món vũ khí phải là hình chủ đạo, có khối 3D và chiều cao, không chỉ là vòng trên đất.

### Hình mẫu từng món (bắt buộc giống, HUY đã duyệt)

Ảnh chung: `docs/hinh-dich/vu_khi_18_mon_tach_rieng.jpg`. Ảnh lớn: `nguon-hinh/vu-khi-nghe/`.

| id | Ảnh lớn | Model 3D | Đặc điểm phải nhận ra |
|---|---|---|---|
| ds_dg | dao gam.png | CÓ, cao 0,40 m | lưỡi đồng xanh rỉ, cán gỗ quấn dây |
| ds_kh | khien.png | chưa | khiên tròn đồng, sao giữa, các vòng hoa văn |
| ds_tv | tu va.png | chưa | sừng cong, miệng loe, đai đồng, quai dây |
| xt_pt | phi tien.png | chưa | mũi giáo đồng cán ngắn, đuôi có vòng buộc cuộn dây thừng |
| xt_lc | phich lich.png | chưa | quả đất nung đỏ bọc lưới dây, có ngòi |
| xt_at | ao toi.png | CÓ, cao 1,0 m | áo choàng nhiều lớp lá khô màu rơm |
| ps_qb | ho lo.png | chưa | hồ lô vàng nâu, dây đỏ thắt eo |
| ps_bu | bua chu.png | CÓ, cao 0,30 m (3 lá xòe) | giấy vàng, nét son đỏ |
| ps_mt | hinh nhan.png | chưa | rơm bó, dây đỏ, bùa vàng trước ngực, cọc tre |

- Lấy model: `import { monPhu } from '../../render/mon_phu.js'`, gọi `monPhu('ds_dg')` trong `create()`. Trả về `{ geometry, map }` (đáy ở y = 0, dựng đứng, đơn vị mét) hoặc `null`. Đây là file duy nhất ngoài `src/vfx/` được import. Geometry và map dùng chung: không sửa, không dispose.
- Món đã có model: dùng model thật, tự làm material (có `map`, viền sáng màu hành), phóng to 2 đến 3 lần để thấy từ camera xa. Lá bùa to cỡ người của Bùa thì tự vẽ, vì model là 3 lá nhỏ.
- `monPhu` trả về `null`: tự dựng bằng geometry đơn giản (Lathe, Tube, Cylinder...), dưới 600 mặt mỗi món, đúng đặc điểm ở bảng. HUY đang dựng thêm model; viết sẵn để khi có model thì tự dùng model thay hình tự dựng.
- Vật liệu phải có sáng tối để ra khối, không tô một màu phẳng và không dùng AdditiveBlending cho thân vũ khí.

## 4. Hợp đồng giao diện (GDD mục 11.5)

```js
export default {
  id: 'ds_dg_skill',                       // trùng tên file
  budget: { low: 20, mid: 50, high: 100 }, // số hạt tối đa
  create(ctx) {
    return {
      update(dt, phase, tMs) {}, // dt tính bằng giây
      onPhase(phase) {},         // 'charge' | 'burst' | 'fade'; có thể trả về { shake: 0..1 }
      isDone() { return false; },
      dispose() {},              // chỉ giải phóng tài nguyên riêng của lần phát này
    };
  },
};
```

- `ctx`: scene, quality ('low' | 'mid' | 'high'), element, palette {primary, secondary, glow, dark} (THREE.Color), origin, direction, targetPoint, radius (m), range, timing {charge, burst, fade} (ms), kind, host.
- Màu chỉ lấy từ `ctx.palette` (trừ màu vật liệu thật như rơm, đồng, giấy, lá). Thời gian chỉ lấy từ `ctx.timing`. Skill nào cũng phải đúng ở cả 5 hành.
- Không dùng màu tím (dành cho cảnh báo của quái). Không máu me.
- Hiệu ứng ghi BÁM: `ctx.origin` là Vector3 sống, đọc lại trong mỗi `update`. Không ghi đè vào `origin`, `direction`, `targetPoint`.
- Không tính sát thương, không đọc hay ghi trạng thái game. Chỉ import `three`, file trong `src/vfx/` và `mon_phu.js` (mục 3).
- Geometry, material, texture dùng chung tạo một lần ở cấp module. Mỗi khung không tạo đối tượng mới. `InstancedMesh` riêng phải `dispose()`.
- Không thêm thư viện, không tải ảnh ngoài. Hình vẽ bằng shader hoặc geometry.
- Camera cố định: phía +X +Z của nhân vật (yaw 45°), nhìn xuống 55°, cách 18 m, fov 40. Nhân vật cao 1,75 m. Y lên, đất là y = 0.
- Game có bloom: diện tích lớn mà sáng thì cháy trắng. Chỉ lõi nhỏ dùng `glow`, phần lớn dùng `primary`, `secondary`.
- Shader: `smoothstep` phải có edge0 < edge1; AdditiveBlending không nhân alpha hai lần; kết thúc bằng `#include <colorspace_fragment>`.

Khối có sẵn trong `src/vfx/effects/_khoi/`, đọc chú thích đầu file rồi dùng lại:
- Vệt chém: `chem_rong.js`. Không dùng `vet_chem.js` (gần như không thấy).
- Tia, hạt: `toe_hat.js`. `spreadAngle`, `verticalSpread` tính bằng ĐỘ.
- `khi_than.js` (khí quanh thân), `song_chan.js` (sóng trên đất), `vong_no.js` (nổ), `camera_facing.js` (quay tấm phẳng về camera).

## 5. Chín hiệu ứng

Ghi "ms" theo thứ tự tụ lực / bùng nổ / tan. Ngân sách hạt theo thứ tự Thấp / Trung / Cao, không vượt.

### Nhóm 1: Đấu sĩ (nặng, đồng Đông Sơn)

**ds_dg_skill, Dao găm** (40/300/250 ms; hạt 20/50/100)
- Game: lao tới quái gần nhất, đâm 2 nhát. Sát thương ở 0,12 giây và 0,30 giây tính từ lúc phát.
- ctx: `origin` = chân quái, `targetPoint` = chỗ người chơi đứng trước khi lao, `direction` = từ người tới quái, `radius` 1,2.
- Hiện tại: vệt chém nhỏ, bị thân quái che gần hết.
- Cần: bóng mờ và vệt gió kéo từ `targetPoint` tới `origin`; con dao thật phóng to đi đầu mỗi nhát; hai nhát chéo chữ X trùng đúng hai mốc sát thương, to hơn thân quái và luôn vẽ phía trước thân quái khi nhìn từ camera; tia lửa đồng tóe theo hướng đâm.

**ds_kh_skill, Khiên đồng** (100/5000/200 ms; hạt 10/24/48) BÁM, DUY TRÌ
- Game: tăng thủ 5 giây. Quái đánh trúng thì game gọi lại `onPhase('burst')`.
- ctx: `origin` = chân nhân vật (sống), `radius` 1,2.
- Hiện tại: một ống lưới màu cam như cái lồng, không ra khiên.
- Cần: 3 tấm khiên đồng tròn có khối như ảnh mẫu, xoay chậm quanh thân ngang ngực, cách thân khoảng 1 m. Tấm ở phía camera phải trong hơn để thấy nhân vật. Khi bị đánh (onPhase 'burst' gọi lại): tấm gần nhất lóe sáng, gợn sóng màu hành, không phát lại từ đầu. Hết giờ: khiên vỡ thành mảnh đồng rơi xuống.

**ds_tv_skill, Tù và** (300/900/400 ms; hạt 20/60/140)
- Game: thổi tù và, kéo quái con trong 9 m về phía mình.
- ctx: `origin` = chân nhân vật, `direction` = hướng mặt, `radius` 9.
- Hiện tại: vòng lớn cháy trắng, ô vuông rời rạc, không thấy tù và.
- Cần: tù và sừng dài khoảng 0,8 m hiện trước mặt nhân vật, miệng loe hướng theo `direction`; hơi tụ ở miệng loe (khoảng 1,5 m trên đất, 0,5 m trước mặt); các vòng sóng âm dựng đứng phát ra theo `direction`; sóng trên đất chạy từ mép 9 m VỀ tâm, kéo bụi theo, để hiểu là hút vào. Vòng mảnh, không phủ kín màn hình.

### Nhóm 2: Xạ tiễn (nhanh, gọn, rừng núi)

**xt_pt_skill, Phi tiễn** (game truyền 80/3000/300 ms, boss ngắn hơn; hạt 14/32/64) BÁM
- Game: trói 1 mục tiêu, hút quái con trong 6 m về nó.
- ctx: `origin` = chân mục tiêu (sống), `targetPoint` = tay người ném lúc ném, `radius` 6.
- Hiện tại: vòng hoa văn trên đất và 6 sợi chỉ mảnh, không thấy phi tiễn bay, không thấy bị trói.
- Cần: phi tiễn bay từ `targetPoint` tới mục tiêu trong nhịp tụ lực; dây thừng phát sáng nối từ đuôi phi tiễn, quấn 2 đến 3 vòng quanh thân mục tiêu (cao 0,3 đến 1 m), siết lại rồi giữ suốt nhịp bùng nổ; vệt gió từ mép 6 m chạy vào trong. Tan: dây đứt, phi tiễn rơi. Không vẽ dây tới từng quái (hợp đồng không cho biết vị trí quái khác).

**xt_lc_skill, Lôi châu** (450/280/420 ms; hạt 20/52/120)
- Game: ném viên châu, nảy 2 lần, nổ ở 0,45 giây. Chạm quái sớm thì nhịp tụ lực ngắn lại, phải theo `ctx.timing.charge`.
- ctx: `origin` = chân người ném (ném từ độ cao khoảng 1,2 m), `targetPoint` = điểm nổ, `radius` 3.
- Hiện tại: vụ nổ là quả cầu lưới cháy trắng, che hết quái.
- Cần: quả đất nung bọc lưới, ngòi đang cháy và có tia điện, nảy 2 lần, mỗi lần chạm đất tóe tia. Nổ: chớp ngắn dưới 80 ms, rồi sét nhiều nhánh tỏa từ tâm ra mép 3 m và một vòng chấn mảnh trên đất chỉ đúng vùng trúng. Không vẽ vỏ cầu. Sau 0,1 giây kể từ lúc nổ phải thấy lại quái.

**xt_at_skill, Áo tơi lá** (100/3000/260 ms; hạt 10/22/40) BÁM
- Game: tàng hình tối đa 3 giây, ra đòn thì lộ diện sớm. Game tự làm nhân vật mờ còn 35%, bạn không đổi vật liệu của nhân vật.
- ctx: `origin` = chân nhân vật (sống), `radius` 1.
- Hiện tại: nhỏ, nhạt, vài chiếc lá.
- Cần: áo tơi thật (model) xoay một vòng trùm lên người, lá cuốn theo, rồi áo tan thành lá; suốt 3 giây chỉ còn vài lá bay và vệt gió sát chân, vì đang tàng hình nên phải kín đáo; lộ diện thì lá bung ra dứt khoát.

### Nhóm 3: Pháp sư (bùa chú, dân gian)

**ps_qb_skill, Quả bầu** (120/520/460 ms; hạt 18/44/90)
- Game: hút quái con trong 7 m về mình, tới nơi choáng 1 giây.
- ctx: `origin` = chân nhân vật, `direction` = hướng mặt, `radius` 7.
- Hiện tại: đĩa xoáy khổng lồ như kẹo mút, bầu che mất người.
- Cần: quả bầu hồ lô buộc dây đỏ lơ lửng trước mặt (lệch sang một bên, không che người), nghiêng miệng ra ngoài; luồng khí hình phễu có chiều cao, rộng ở ngoài và thắt lại ở miệng bầu. Cuối: khí chui hết vào bầu, nắp đậy lại, một chớp nhỏ.

**ps_bu_skill, Bùa** (50/180/320 ms; hạt 12/26/52) HAI BIẾN THỂ
- Game: dịch chuyển 5 m. Hiệu ứng phát 2 lần cùng lúc.
- `kind: 'roi_di'`: `origin` = chỗ cũ, `targetPoint` = chỗ mới, `radius` 1. `kind: 'hien_ra'`: `origin` = chỗ mới, `targetPoint` = chỗ cũ, `radius` 2, là chỗ gây sát thương.
- Hiện tại: hai lần phát giống nhau, đều là vòng xoáy; lá bùa rất nhỏ.
- Cần: 'roi_di' là lá bùa giấy vàng cao cỡ người, chữ son đỏ, bốc cháy từ dưới lên, để lại tàn giấy và vệt khói hướng về `targetPoint`. 'hien_ra' là các lá bùa xoáy ngược thành hình người rồi bung ra, kèm vòng nổ nhỏ đúng 2 m. Chữ trên bùa chỉ là nét phù trang trí, không viết chữ có nghĩa.

**ps_mt_skill, Hình nhân thế mạng** (hạt 14/34/72) HAI BIẾN THỂ
- Game: đặt bẫy dưới chân, chờ tối đa 15 giây, quái bước vào thì nổ. Tối đa 2 bẫy cùng lúc.
- `kind: 'bay'`: `radius` 1,5 (vùng kích), game truyền 100/15000/200 ms. `kind: 'no'`: `radius` 3 (vùng nổ), 80/260/420 ms.
- Hiện tại: chỉ thấy vòng xoáy, không thấy hình nhân.
- Cần: 'bay' là hình nhân rơm cao khoảng 0,8 m, buộc dây đỏ, dán bùa trước ngực, cắm xuống đất; nửa trong suốt nhưng người chơi vẫn nhận ra, đung đưa nhẹ, vòng mảnh 1,5 m trên đất. Hết giờ thì cháy thành tro. 'no' là hình nhân bốc cháy màu hành rồi nổ, rơm cháy bay tứ phía, vòng chấn đúng 3 m.

## 6. Tự kiểm tra trước khi đưa HUY

0. Nhìn ảnh thu nhỏ cỡ màn hình điện thoại: người chưa biết game phải đọc được tên món vũ khí. Không đọc được thì làm lại.
1. Mở `http://localhost:5173/vfx-lab.html`. Trang này đã truyền đúng tham số như game. Bùa và Hình nhân có thêm nút `ps_bu_skill#hien_ra` và `ps_mt_skill#no`.
2. Mỗi hiệu ứng: thử đủ 5 hành và 3 mức Thấp, Trung, Cao. Console không có lỗi.
3. Skill BÁM: vào game, vừa chạy vừa dùng, hiệu ứng không trễ và không đứng lại chỗ cũ.
4. Phát liên tiếp 20 lần rồi chờ tan hết: `__lab.renderer.info.memory.geometries` không tăng dần.
5. `npm run build` chạy không lỗi.

## 7. Báo cáo sau mỗi nhóm nghề

- Ảnh từng hiệu ứng ở 4 thời điểm, lưu `docs/anh-chup/3.11_p23_<id>.jpg`.
- Mỗi hiệu ứng: gồm những lớp nào, số draw call, số hạt ở 3 mức.
- Chỗ chưa rõ: liệt kê thành câu hỏi, không tự đoán.
- Ghi tiến độ vào `docs/BAN_GIAO.md`. Chỉ commit và push khi HUY nói "đạt".

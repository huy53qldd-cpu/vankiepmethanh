# Kiểm tra động tác hiện có theo QUY_TAC_ANIMATION.md (2026-12-25)

## Đã sửa bốn lỗi máy tính dáng (HUY đồng ý 2026-12-25, chờ HUY xem)

Đo 13 món, cả Nam và Nữ (không tính Kiếm, Đoản kiếm: không đụng tới). Ảnh trước/sau: `docs/anh-chup/sua_bon_loi_dang.jpg`. Nhịp đánh và sát thương giữ nguyên.

| Lỗi | Trước | Sau |
|---|---|---|
| Cẳng chân lệch bàn chân, đứng thủ và nghỉ | tới 166 độ | tối đa 32 độ |
| Cẳng tay xoay quá 78 độ: thủ / nghỉ / chạy / đánh (% số khung) | 64 / 54 / 50 / 52 | 0 / 0 / 0 / 7 |
| Khuỷu nhảy hơn 60 độ một khung lúc đánh (Nam / Nữ, trên 5.200 lượt đo) | 41 / 37 | 18 / 18 |
| Xương đòn vượt 26 độ: thủ / đánh (% số khung) | 49 / 51 | 0 / 0 |
| Cổ tay gập lớn nhất | 42 độ | 44 độ (đúng mức) |

- Chân: `getLimbBind` trong `src/render/bodyIk.js`, đầu gối luôn hướng ra trước.
- Tay và vai: `src/render/khop_tay.js` (mới), chạy cuối mỗi khung sau khi tay đã nắm vũ khí. Tốn khoảng 0,15 mili giây mỗi khung trên PC. Tay được lăn quanh cán tối đa 115 độ, cán nằm chéo trong lòng bàn tay tối đa 40 độ.
- Song đao lúc chạy: đổi hướng lưỡi từ chĩa ra sau sang chếch xuống, ra ngoài (`chay.ds_sd` trong `bien_dao.js`). Hướng cũ bắt cẳng tay xoay 199 độ, không khớp nào làm được.

**Còn lại, máy tính dáng không chữa được vì bộ dáng gõ tay đòi hỏi vậy; phải dựng lại từng món từ người thật:**
- Bắp tay xoay quá 80 độ lúc đánh: trung bình 13% số khung (trước 17%), nhưng Cung và Cung gỗ xấu đi, từ khoảng 0 lên khoảng 20%; Song đao từ 2 lên 18%.
- Cổ tay nghiêng phía ngón út quá 30 độ (tối đa 38) lúc đứng thủ: Giáo, Gậy thần Nữ, Song đao Nữ, Chuỗi cườm nhiều hơn trước.
- Khuỷu hoặc cẳng tay áp vào thân hơn 4 cm: 153 lượt (Nam), 198 (Nữ), trước là 216 và 233. Dễ thấy ở Phi châm khoảng 1,5 giây, Rìu khoảng 1 giây.
- Cẳng chân lệch bàn chân lúc đánh: còn 8 đến 9% số khung ở Gậy thần, Song đao; 5% ở Giáo, Rìu, Phi luân.
- `audit_anatomy.mjs`: 9 lỗi (trước 8). Lỗi thêm: Cung gỗ Nam, bàn tay xoay 152 độ ở một khung.
- Trượt chân khi chạy, sức nặng, chuỗi lực: chưa sửa, ngoài phạm vi lần này.

Phần từ đây xuống là số đo TRƯỚC khi sửa. Đo 15 vũ khí, cả Nam và Nữ, 60 khung mỗi giây: thế thủ, nghỉ, chạy, lùi, lướt, ba nhịp đánh. Công cụ: `tools/do_quy_tac_animation.js` (mới) và `tools/audit_anatomy.mjs` (có sẵn).

**Kết luận: chưa món nào tuân theo đủ quy tắc.** Kiếm và Đoản kiếm sát nhất vì chạy clip người thật.

## Bảng đo từng món (số lớn nhất của Nam và Nữ, đơn vị độ, trừ cột trượt chân)

| Món | Cẳng chân lệch bàn chân: đứng / đánh | Cẳng tay xoay: đứng / đánh (tối đa 78) | Khuỷu gập (142) | Cổ tay gập (44) | Cổ tay nghiêng ngón cái / út (20 / 30) | Vai ra sau (45) | Thắt lưng / thân quay (10 / 40) | Chân trụ trượt, cm (2) | Nhịp đúng chuỗi lực |
|---|---|---|---|---|---|---|---|---|---|
| Kiếm | 26 / 45 | 41 / 137 | 149 | 37 | 10 / 42 | 64 | 53 / 82 | 100 | 1/3 |
| Đoản kiếm | 26 / 46 | 41 / 138 | 151 | 37 | 11 / 42 | 66 | 53 / 83 | 88 | 2/3 |
| Giáo | 32 / 177 | 132 / 180 | 153 | 42 | 41 / 34 | 35 | 14 / 50 | 20 | 0/3 |
| Rìu | 166 / 175 | 178 / 180 | 155 | 42 | 42 / 42 | 87 | 13 / 46 | 24 | 0/3 |
| Song đao | 157 / 142 | 118 / 180 | 164 | 42 | 42 / 42 | 80 | 12 / 45 | 15 | 1/3 |
| Gậy thần | 155 / 168 | 128 / 180 | 154 | 42 | 42 / 42 | 29 | 10 / 35 | 39 | 1/3 |
| Quạt | 137 / 152 | 88 / 180 | 138 | 42 | 42 / 42 | 63 | 10 / 36 | 9 | 0/3 |
| Chuỗi cườm | 127 / 154 | 162 / 180 | 140 | 41 | 41 / 41 | 57 | 13 / 28 | 20 | 2/3 |
| Mảnh ngọc | 130 / 176 | 162 / 180 | 123 | 41 | 41 / 41 | 76 | 9 / 33 | 8 | 3/3 |
| Đàn | 136 / 163 | 91 / 180 | 135 | 42 | 42 / 42 | 44 | 9 / 33 | 9 | 1/3 |
| Cung | 149 / 171 | 153 / 180 | 169 | 42 | 14 / 42 | 85 | 10 / 34 | 9 | 1/3 |
| Cung gỗ | 149 / 171 | 153 / 180 | 170 | 42 | 15 / 42 | 83 | 10 / 34 | 9 | 1/3 |
| Nỏ | 148 / 168 | 85 / 77 | 115 | 12 | 31 / 10 | 9 | 6 / 20 | 18 | 2/3 |
| Phi châm | 143 / 175 | 80 / 180 | 132 | 42 | 42 / 42 | 78 | 10 / 34 | 13 | 1/3 |
| Phi luân | 141 / 176 | 65 / 166 | 123 | 42 | 40 / 39 | 52 | 9 / 33 | 12 | 1/1 |

Cổ quay chạm 72 ở mọi món trừ Kiếm và Đoản kiếm (88), tối đa cho phép 60. Mức 72 do `vo_thuat.js` đặt sẵn. Cẳng tay ghi 180 là đã quay quá nửa vòng.

## Lỗi trong máy tính dáng (một chỗ hỏng, nhiều món dính)

1. **Cẳng chân bị vặn ngược ra sau** ở 13 món (Giáo chỉ bị lúc đánh). Ảnh: `docs/anh-chup/loi_cang_chan.jpg`. Nguyên nhân: `getLimbBind` trong `src/render/bodyIk.js` đoán hướng đầu gối từ dáng gốc, mà ở dáng gốc chân gần như thẳng nên đoán ra phía sau. Gối gập ngang, hông xoay và cổ chân đo vượt mức ở 13 món này đều do đây.
2. **Cẳng tay xoay quá mức** ở mọi món trừ Nỏ lúc đánh. Bàn tay được đặt đúng cán rồi phần xoay còn thừa dồn hết vào cẳng tay, không có chốt 78 độ. `audit_anatomy.mjs` báo đạt vì chỉ đo phần bàn tay so với cẳng tay.
3. **Khuỷu lật hướng giữa hai khung hình** ở hầu hết món (tới 173 độ).
4. **Xương đòn không nâng** khi tay giơ quá vai, ở mọi món trừ Kiếm và Đoản kiếm.
5. **Chạy bị trượt chân**: bàn chân lùi 3,6 mét mỗi giây (Nam), 4,0 (Nữ), trong khi người đi 5 mét mỗi giây.

## Sức nặng (bảng 5.1)

| Món | Bấm tới trúng, giây (cần) | Hông hạ, cm (cần) | Đảo chiều nhanh nhất, giây (tối thiểu) | Khác |
|---|---|---|---|---|
| Rìu | 0,17 / 0,18 / 0,44 (0,45-0,6 / 0,45-0,6 / 1,0-1,2) | 9 / 5 / 19 (15-25 / 15-25 / 30-40) | 0,07 (0,25) | Không treo ở đỉnh. Thu thế 0,6 giây, cần 0,8. Thế thủ hai tay đưa rìu trước người |
| Giáo | 0,11 / 0,14 / 0,40 (0,3-0,45) | 53 / 42 / 38 (10-20) | 0,03 (0,12) | |
| Kiếm | 0,10 / 0,10 / 0,17 (0,25-0,35) | 20 / 23 / 22 (5-10) | 0,03 (0,08) | |
| Đoản kiếm | 0,10 / 0,10 / 0,17 (0,12-0,2) | 19 / 23 / 22 (0-5) | 0,03 (0,05) | Dùng chung clip với Kiếm, mục 8 cấm |

- Khựng khi trúng: mọi món như nhau (52, 78 hoặc 42 mili giây), quy tắc đòi theo từng món.
- Trúng và trượt: người và vũ khí diễn y hệt nhau, chỉ khác khựng hình và rung.
- Đầu rìu lúc bổ nhanh gấp 4,8 lần lúc nhấc: đúng quy tắc.

## Nguồn và quy trình

- Chỉ Kiếm, Đoản kiếm và nền Chạy / đứng dùng thẳng clip người thật. Rìu dựng lại từ số đo trích ở clip người thật. 12 món còn lại là bộ dáng gõ tay trong `src/render/bien_dao.js`: trái mục 1.
- Trong kho đã có sẵn clip người thật cho rìu, giáo, cung, nỏ, ném, phép (các clip `mx_...`). Chưa có cho song đao, đàn.
- Chưa có `src/data/weapon_weight.json`, chưa có thư mục `clip-mau/`, chưa có video đặt cạnh clip mẫu.

## Những gì đang đúng

Cổ tay gập, chiều dài xương, ngón tay (đo ngón trỏ và ngón giữa), boss Chiến Thần Trống Đồng (tay nắm cán, cổ tay 38 độ, kiếm không xuyên người).

## Chỗ số đo chưa chắc hoặc chưa đo

- Khuỷu gập ngang: ngay clip người thật cũng lệch tới 30 độ do cách chuyển xương, nên không kết luận.
- Clip người thật gốc cũng vượt mức ở nhiều khớp (ví dụ thắt lưng 53, xương đòn 34 ở `Alert`). Vì vậy Kiếm và Đoản kiếm có vượt mức, nhưng HUY đã khen, không tự sửa.
- Chuỗi lực đo theo lúc đạt tốc độ cao nhất, sai số một khung hình (0,017 giây).
- Lật hướng và chân trụ trượt lấy khung tệ nhất; đòn có xoay người thì phần trượt gồm cả lúc bàn chân xoay tại chỗ.
- Chưa đo các khớp khác của boss, dân làng, thầy địa lý, và quái dáng người. Chưa làm bài thử ẩn vũ khí. Chưa có động tác trúng đòn riêng cho nhân vật.

## Đề nghị thứ tự sửa

1. Máy tính dáng: đầu gối, chốt cẳng tay, khuỷu lật, xương đòn. Không đổi nhịp đánh, mọi món cùng đỡ.
2. Từng món một, từ clip người thật, HUY duyệt từng đòn: Rìu trước.
3. Hồ sơ sức nặng, khựng theo món, trúng khác trượt. Rìu và Giáo muốn đúng thì phải đánh chậm lại: HUY chọn (mục 5.7).

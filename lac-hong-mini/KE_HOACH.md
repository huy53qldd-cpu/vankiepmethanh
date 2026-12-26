# Kế hoạch bản 2: Lạc Hồng Diễn Ca mini, bản chibi

Ngày lập: 2026-12-25. HUY giao: viết xong làm luôn 4 tới 5 chặng đầu.
Bản 1 cất ở [KE_HOACH_ban1.md](KE_HOACH_ban1.md). Lý do sửa ở [CHAM_DIEM_KE_HOACH.md](CHAM_DIEM_KE_HOACH.md).

## 1. Làm cái gì

Game né quái 2D, một ngón tay, một trận khoảng 7 phút đồng hồ, thêm vài phút chọn thẻ. Nhân vật chibi, chiêu hoành tráng, truyện Lạc Hồng Diễn Ca.

**Bản gọn, làm trước:** 3 nhân vật, 5 map, 10 quái, 5 tinh anh và trùm, đủ 14 vũ khí. Chưa có làng, linh thú, Hồi 2 mới. Xong bản gọn đã là một game chơi trọn, dừng được.

Ba điều người chơi phải thấy:

1. **Nhân vật nhìn là thương, quái nhìn là gờm.** (HUY chốt 2026-12-25: quái không cần dễ thương.)
2. **Mạnh lên thấy rõ.** Cấp 1, 3, 5 và thần binh có hình khác nhau. Cấp 2 và 4 chỉ thêm số hoặc thêm đạn.
3. **Biết vì sao mình chết.** Đòn quái luôn nhìn ra được.

## 2. Bảy lỗi của bản 1, bản 2 sửa thế nào

| Lỗi bị chấm | Cách sửa trong bản 2 |
|---|---|
| Đòn quái lẫn màu, lẫn hình | Hồng tím `#e0119d`, viền trắng, đầu nhọn, vẽ trên cùng. Không thứ gì khác trong trận dùng màu này |
| Nhân vật nhỏ trên iPhone | Kéo gần, nhân vật cao từ 80 điểm ảnh khi cầm dọc. Trong trận chỉ cần nét mặt thường, hăng, đau |
| Tay chibi rời cán | Vẽ sẵn nhân vật **đang nắm vũ khí** trong từng dáng, xem mục 4 |
| Số cân bằng rút từ 12 trận | Mọi số trong mục 6 đo từ 180 trận mỗi bộ số |
| Đếm thiếu hình | Bản gọn cần khoảng 40 hình, đếm đủ ở mục 8 |
| Không có kiểm thử | Mục 9, máy tự chơi nằm luôn trong dự án |
| Chặng 1 gánh sáu thứ | Tách thành các chặng nhỏ, mỗi chặng trả lời một câu hỏi |

## 3. Năm map của bản gọn

Mỗi map giữ 2 cọc, tổng 10 cọc. Năm map đủ năm hành, mỗi hành một map, nên không mệnh nào bị thiệt.

| Cọc | Map | Hành | Quái | Giữ cọc |
|---|---|---|---|---|
| 1, 2 | Bìa rừng Cúc Phương | Kim | Mãnh Hổ Xám, Ma Cây Cổ Thụ | Hổ thành tinh |
| 3, 4 | Hang Con Moong | Thổ | Thạch Giáp Khôi Lỗi, Dơi Huyết Cổ | Cự Thạch Khôi Lỗi |
| 5, 6 | Thủy động Hàm Rồng, Tràng An | Thủy | Ngạc Ngư Cổ Động, Ma Trơi Hoa Đăng | Hắc Đầm Ngạc Vương |
| 7, 8 | Thung lũng Mai Châu | Mộc | Bù Nhìn Hắc Hóa, Đom Đóm Ma | Đom Đóm Chúa |
| 9, 10 | Đỉnh Đầu Rồng | Hỏa | Khỉ Đá Gọi Sấm, Vân Lôi Điểu Tinh | Khỉ Đá Đầu Đàn, rồi Cự Thần Lôi Ấn |

Quái đủ loài: thú, cây, đá, dơi, cá sấu, ma, bù nhìn, côn trùng, khỉ, chim. Không dồn hải sản, không dồn lính giáp.

## 4. Nhân vật: vẽ sẵn tay nắm vũ khí

Bản 1 định dựng 3D rồi gắn xương. Thử thật thì tay lệch cán 10 tới 14 cm. Bản 2 đổi cách:

- Gemini vẽ **một tờ nhiều dáng của cùng một nhân vật**, dáng nào tay cũng đang nắm vũ khí. Vẽ chung một tờ nên mặt mũi, áo quần giống nhau.
- Code lo phần cử động: nhún, nghiêng, nén, giãn theo nhịp.
- **Tay chỉ cầm món của nghề:** Đấu sĩ cầm kiếm, Xạ tiễn cầm cung, Pháp sư cầm gậy. Chiêu của món này rời tay đúng lúc tay vung tới.
- Ba món còn lại **bay quanh người như pháp bảo**, tự ra chiêu.

Dáng cần có: đứng, chạy (2 bước), lấy đà, ra đòn, trúng đòn, ăn mừng, xỉu.

Nếu tờ dáng không đồng nhất: vẽ lại tối đa 3 lượt, sau đó quay về một dáng đẹp nhất và cử động bằng code.

## 5. Chiêu thức

- **HUY chốt 2026-12-25: làm lại toàn bộ hiệu ứng.** Bỏ bộ chụp từ 3D. Vẽ tay 2D, trắng xám trên nền đen, máy nhuộm ra 5 mệnh. Hướng vẽ, dáng từng món và lời đặt ở `DON_HANG_VFX.md`.
- Chỉ nạp dải hình của mệnh đang chọn và món đang có.
- Mỗi chiêu đủ nhịp: tụ, bung, trúng, tan. Chiêu lớn thêm khựng hình và rung nhẹ.
- Chiêu của mình mờ bớt khi màn hình quá dày. Có nút giảm hiệu ứng.

### Long Khí

Hạ quái thì thanh đầy dần, khoảng 1 phút một lần, khoảng 5 lần mỗi trận. Đầy là **tự bung** 4 giây, đánh mọi quái trong tầm nhìn và cho 1 giây không mất máu. Chiếm khoảng 6% tổng sát thương, đủ sướng mà không làm hỏng độ khó.

### Bảy cặp hợp kích

Có đủ hai món trong cặp thì cả hai đánh đau hơn 25%, và hiện tên cặp.

| Cặp | Tên |
|---|---|
| Kiếm đồng, Song đao | Song Long |
| Rìu xéo, Giáo | Phá Trận |
| Cung, Phi châm | Mưa Sao |
| Nỏ, Phi luân | Thần Cơ |
| Quạt lông, Gậy thần | Phong Lôi |
| Đàn, Chuỗi cườm | Thiên Âm |
| Lôi châu, Hình nhân | Sấm Động |

## 6. Bộ số cân bằng đã chạy thử

| Máy tự chơi, 90 trận mỗi nhóm | Bản cũ | Bộ số mới, cầm ngang | Bộ số mới, cầm dọc | Mục tiêu |
|---|---|---|---|---|
| Chơi khéo | 74% | 82% | 83% | 67 tới 83% |
| Chơi vụng | 27% | 38% | 38% | 33 tới 42% |

Chơi vụng theo nghề (30 trận mỗi nghề): Đấu sĩ 37%, Xạ tiễn 30%, Pháp sư 47%. Bản cũ là 38, 22 và 20.

Những con số đã đổi:

- Quái thường ngừng bắn khi đã có 12 viên đạn cùng bay.
- Máu ban đầu: cả ba nghề 105. Khác nhau ở lối đánh, không ở máu.
- Pháp sư đỡ 20% sát thương thay vì 10%.
- Quái máu nhiều hơn 12%, đánh đau hơn 10%, bù cho Long Khí và hợp kích.
- Mỗi vũ khí có hệ số riêng theo cấp. Mạnh nhất so với yếu nhất: cấp 1 từ 5,5 còn 2,8 lần, cấp 5 từ 2,3 còn 2,1, thần binh từ 1,9 còn 1,6.
- Bảng chọn thẻ cách nhau ít nhất 9 giây. Dồn hai lần lên tầng thì thẻ được chọn lên thẳng 2 cấp.
- Hạ xong cọc 10 thì không bắt chọn thẻ nữa.

**Đo lại sau chặng 5** (`kiem/can_vu_khi.cjs`): cấp 1 lệch 1,8 lần, cấp 5 lệch 1,5 lần, thần binh 2,25 lần. Trận thật cầm dọc 60 trận: khéo 77%, vụng 37%; cầm ngang 30 trận: 80% và 33%.

**Chưa đạt:** thần binh vẫn lệch 2,25 lần, mục tiêu là dưới 2. Thẻ cách nhau dưới 5 giây vẫn còn 43%, vì quà của cọc và đợt lên tầng đi liền nhau.

Máy nhìn thấy mọi viên đạn, người thì không. Người thật sẽ thấy khó hơn.

## 7. Các chặng

HUY đã cho chạy liền, không dừng giữa chặng. Chỗ nào cần HUY chọn thì Claude chọn tạm, ghi vào mục 11.

| Chặng | Làm gì | Xong khi |
|---|---|---|
| **1. Vá bản đang chơi** | Sửa 11 lỗi, đưa số ra JSON, ghép bộ số mục 6, đưa máy tự chơi vào dự án | Máy chơi 300 trận không lỗi, 5 cỡ màn hình không gì đè nhau |
| **2. Chốt gu** | Gemini vẽ 3 kiểu. Đặt vào đúng cảnh trận, đúng cỡ iPhone rồi mới chọn | Có một kiểu mẫu, thu nhỏ 80 điểm ảnh vẫn rõ mặt |
| **3. Phép thử khó** | Tờ dáng nhân vật nắm vũ khí. Chụp hiệu ứng Gemini thành dải hình | Mọi dáng tay nắm cán. Cảnh 200 quái đo được thời gian vẽ |
| **4. Ba phút thật đẹp** | Pháp sư, Cúc Phương, 2 quái, 1 tinh anh, Long Khí, hợp kích | Chơi được đủ hình đủ tiếng |
| **5. Bản gọn** | Đủ 3 nhân vật, 5 map, 10 quái, trùm riêng, 14 chiêu | Chơi trọn cọc 1 tới cọc 10, có mở đầu và kết |
| 6. Người lạ chơi thử | 5 người, HUY đo trên iPhone | 3 trong 5 người tự bấm chơi lại |
| 7. Mở rộng | Làng, thợ rèn, linh thú, Hồi 2 | Chỉ làm khi chặng 6 đạt |
| **8 tới 16. Bản 3** | Trang bị, ghép đồ, ngũ hành, Hóa Thần, 12 vũ khí, 50 map | HUY duyệt 2026-12-26. Chặng 8 xong phần máy đo, chờ thử iPhone. Xem [KE_HOACH_ban3.md](KE_HOACH_ban3.md) mục 12, 13, 15 |

## 8. Khối lượng hình bản gọn

| Loại | Số hình |
|---|---|
| Tờ dáng nhân vật | 3 |
| Quái | 10 |
| Trùm Cự Thần Lôi Ấn | 1 |
| Nền đất | 5 |
| Điểm nhấn mỗi map | 5 |
| Cây cỏ, đồ phụ | 10 |
| Cọc trấn yểm | 1 |
| Hình bìa, thắng, thua | 3 |
| Chân dung Sư phụ | 1 |
| **Cộng** | **39** |

Gom nhiều món vào một tờ nên chỉ khoảng 10 lượt vẽ. Tinh anh dùng hình quái cùng loài, phóng to và thêm hào quang. Biểu tượng vũ khí giữ như cũ.

## 9. Kiểm thử

| Kiểm gì | Cách kiểm | Đạt khi |
|---|---|---|
| Độ khó | `node lac-hong-mini/kiem/chay.mjs` | Khéo 67 tới 83%, vụng 33 tới 42% |
| Không lỗi | Cùng lệnh trên | 0 lỗi trong 300 trận |
| Giao diện | 6 cỡ màn hình, chỉ dọc (HUY chốt 2026-12-26: game cầm dọc) | Không đè nhau, nút từ 44 điểm ảnh |
| Đòn quái dễ thấy | Ảnh lúc đông nhất | Chỉ được ngay đâu là đạn |
| Tay nắm vũ khí | Soi từng dáng, phóng to | Dáng nào cũng nắm cán |
| Độ mượt | iPhone của HUY, 10 phút | Từ 45 khung hình mỗi giây |

Độ mượt trên iPhone, tiếng và cảm giác người thật: chỉ HUY kiểm được.

## 10. Kỹ thuật

- Canvas 2D, không thư viện. Nằm trọn trong `lac-hong-mini/`, không sửa game chính.
- Số cân bằng ở `so-lieu.json`.
- Tổng dung lượng tải lần đầu dưới 12 MB.

## 11. Claude đã chọn tạm, chờ HUY duyệt

1. **Chibi được miễn `docs/QUY_TAC_ANIMATION.md`** vì cần nảy, nén, giãn. QUY TẮC VÀNG tay nắm vũ khí vẫn giữ nguyên.
2. **Tay chỉ cầm món của nghề**, ba món kia bay quanh người.
3. **Làm bản gọn trước**, để làng và Hồi 2 lại sau.
4. **Hai hồi cũ vẫn giữ** trong menu. Từ 2026-12-26 cả 20 map đã dùng hình mực mới.
5. **Không đưa lên GitHub** cho tới khi HUY đồng ý, vì repo đang công khai.
6. (Đã bỏ, thay bằng phong cách Mực và Vàng, xem `THIET_KE_MUC_VANG.md`.) **Kiểu vẽ 1**: viền nâu sẫm dày đều, tô mảng phẳng. Hình mẫu `nguon-hinh/0_kieu_mau.jpg`, ba kiểu để so ở `nguon-hinh/0_ba_kieu_ve.png`.
7. **Mỗi nghề một nhân vật cố định** ở bản gọn: Đấu sĩ nam, Xạ tiễn nữ, Pháp sư nữ. Nút Nam, Nữ tạm ẩn.

## 12. Nhật ký

- 2026-12-25: viết bản 2, chạy thử 1.260 trận để chốt bộ số.
- 2026-12-25 (tối), chặng 1 xong: 360 trận không lỗi.
- 2026-12-25 (tối), chặng 2 xong: chọn tạm kiểu 1, đã đặt vào trận cỡ iPhone. Gemini vẽ 3 tờ dáng (24 dáng, dáng nào tay cũng nắm vũ khí), 10 quái, trùm, cọc, rồng, Sư phụ. Đơn hàng ở `DON_HANG_HINH.md`.
- 2026-12-25 (tối), chặng 3 xong phần đo trên máy tính: 125 dải hiệu ứng chụp từ hiệu ứng Gemini của game chính. Cảnh 200 quái vẽ 15 tới 23 phần nghìn giây trên máy không có chip đồ họa. **Chưa đo trên iPhone.**
- 2026-12-25 (tối), chặng 4 và 5: chơi trọn cọc 1 tới 10, có mở đầu, kết, nhạc, Long Khí có rồng, máy yếu tự hạ độ nét. **Còn nợ hình:** 5 nền đất đang là bản tạm làm từ nền game chính (`cong-cu/nen_tam.py`), 15 món cảnh vật đang dùng hình cũ. Gemini hết lượt vẽ, mở lại 22:12.
- Hai dáng chạy của Pháp sư và Xạ tiễn gần giống nhau, bù bằng nhún và nghiêng.
- Sửa hình xong chạy: `python lac-hong-mini/cong-cu/cat_hinh.py`, rồi `node lac-hong-mini/cong-cu/dong_goi.mjs` để đóng gói bản đăng.
- Ảnh: `anh-kiem/ban2_tong_hop.jpg`, `anh-kiem/ban2_man_ngang.jpg`.
- 2026-12-25 (21:00), HUY xem ảnh: quái không cần dễ thương; làm lại toàn bộ hiệu ứng. Đã soạn `DON_HANG_VFX.md`, viết `cong-cu/cat_vfx.py`, nối vào game và thử bằng hình khối giả (đã xóa), 30 trận không lỗi. **Chưa có hình thật**, chờ Gemini mở lại lượt lúc 22:12. Vẽ tờ mẫu 3 chiêu trước, HUY duyệt rồi mới vẽ tiếp.
- 2026-12-25 (22:00): HUY duyệt tờ hiệu ứng mẫu (kiếm, gậy thần, cung) và tờ 10 quái dữ, đã ghép vào game, 30 trận không lỗi. Ảnh `anh-kiem/hieu_ung_moi_quai_du.jpg`. Tờ quái cũ giữ ở `nguon-hinh/4_quai_de_thuong.png`. Còn 11 món và các thần binh dùng hiệu ứng cũ.
- 2026-12-25 (22:05): HUY bỏ ba nhân vật chibi cũ, chọn ý số 5 "cậu bé mực đen xăm hoa văn vàng". Gemini đã vẽ bộ ba cùng chất mực: https://gemini.google.com/app/92659c20e933a00f (tài khoản thứ hai của HUY, model Helium). **Chờ HUY duyệt rồi mới tải về và vẽ 8 dáng.**
- 2026-12-25 (22:10): HUY duyệt bộ ba mực đen, chọn phong cách này cho cả hai game (`docs/PHONG_CACH_HINH.md`). Thử Đấu sĩ xăm bản đồ Việt Nam: HUY chọn giữ hoa văn cũ. Đã vẽ mặt sau cả ba, chờ HUY duyệt.
- 2026-12-26 (đêm): HUY bảo tự duyệt hết, làm xuyên đêm. Đã vẽ và ghép **toàn bộ** theo phong cách Mực và Vàng: 24 dáng nhân vật, 40 quái, 4 trùm, hiệu ứng 14 vũ khí và 14 thần binh nhuộm 5 mệnh, 28 hình vũ khí, 10 món phụ, 20 nền map, cảnh vật 20 map, tranh bìa. Không còn hình 3D cũ trong trận.
  - Sửa: nhân vật luôn nằm trên hiệu ứng của mình; nền map không còn đường nối; hiệu ứng dày thì tự nhạt bớt; máy khóa 30 hình/giây (iPhone tiết kiệm pin) không còn bị tưởng là máy yếu; chữ trên thẻ chọn thẳng cột; hình quái to thêm 12%, vùng va chạm giữ nguyên.
  - Đã chạy: máy tự chơi 180 trận sau khi đổi hình, dọc và ngang, cả ba hồi, 0 lỗi. Chơi khéo thắng 60 tới 93%, chơi vụng 40 tới 53% (mỗi lượt chỉ 15 trận nên số còn dao động).
  - Lệnh vẽ cảnh đông nhất 2 tới 3 phần nghìn giây trên máy tính. **Chưa đo trên iPhone.**
  - Ảnh: `anh-kiem/mv_8` (Hồi 1), `mv_9` (Hồi 2), `mv_10` (24 dáng, tay nắm vũ khí), `mv_11` (bốn trùm).
  - **Soát lỗi độc lập (02:00):** chơi trọn 3 hồi, không lỗi hỏng ván, 19 điểm cần chỉnh. Đã sửa: mũi tên báo quái lao vẽ trên mọi chiêu; bảng thua ghi đúng số cọc; màn ngang thấp vẫn thấy nút chính; tên kẻ giữ cọc 2 và 7 khớp hình (Cua Đá Chúa, Đom Đóm Chúa); giữ tay không nhấc vẫn chạy tiếp sau khi chọn thẻ; cọc vỡ trong tầm mắt; lời Sư phụ hiện lại trên thẻ quà; tên map nằm dưới chân nhân vật; tranh màn thắng cân giữa; kiếm cấp 6 khựng 0,06 giây thay vì 0,16; ô đồ thần binh nền sáng; số kiểu thẳng; chừa tai thỏ; iPhone cũ hơn iOS 16.4 không còn kẹt màn tải; bật lại tiếng sau khi khóa máy.
  - 05:10: vẽ lại túi Nam dược (`10b_tui.png`), vì ở tờ cũ dấu Gemini nằm đè lên thân túi.
  - 05:10: vẽ xong tờ cảnh vật map 16 tới 20 (`6d_canh.png`), ảnh `anh-kiem/mv_14`. Hình đã đủ. **Chờ HUY:** chơi thử trên iPhone (độ mượt, âm thanh, tai thỏ).
- 2026-12-26: **HUY chốt: đây là game CẦM DỌC máy.** Đã xếp lại toàn bộ, bỏ bố cục ngang.
  - Trong trận: thanh kinh nghiệm có ghi tầng, tên map, việc cần làm, đồng hồ, nút dừng và một hàng ô vũ khí nằm gọn phía trên. Lời Sư phụ và máu trùm dùng chung một chỗ ngay dưới. Nửa dưới màn để trống cho ngón cái.
  - Thẻ lên tầng, tạm dừng, kết quả: trượt từ đáy lên, nút chính ở dưới cùng. Nút tắt tiếng dời vào bảng tạm dừng. Cú chạm đặt xuống trong 0,4 giây đầu bị bỏ qua để khỏi chọn nhầm thẻ.
  - Menu: tờ bìa dọc, tên game xếp hai tầng, tranh ở giữa, phần chọn ở dưới, nút Xuất chiến rộng hết khung.
  - Luật chơi theo khổ dọc: quái ra sát ngoài bốn mép màn, một nửa từ trên và dưới (`raTrenDuoi` trong `so-lieu.json`); vũ khí chỉ nhắm con đang thấy; trùm và quái bắn xa chỉ ra đòn khi đã vào màn; mạch rồng lúc vỡ cọc chạy dọc; camera lùi nhẹ (`tamNhin.doc` 0,78 xuống 0,72, nhân vật cao khoảng 84 điểm ảnh).
  - Máy tính: chơi trong khung dọc ở giữa. Điện thoại nằm ngang: hiện nhắc "Dựng máy lên để chơi" và tự dừng trận.
  - Độ khó đo lại ở màn 390x760: khổ dọc làm game dễ hơn (vụng thắng 46%), nên `quai.sat` 1,1 lên 1,17; Xạ tiễn không còn bắn quái ngoài màn nên yếu đi, cho `nghe.xt.giam` 1 xuống 0,9. Sau khi chỉnh, theo nghề (50 trận mỗi ô, khéo / vụng): Đấu sĩ 86 / 28%, Xạ tiễn 72 / 43%, Pháp sư 84 / 46%; chung khoảng 80 / 39%.
  - Đã chạy: máy tự chơi 1.110 trận ở 4 cỡ màn dọc, 0 lỗi. Xem bằng mắt ở 320x568, 375x553, 390x760, 430x840, 768x1024, 1280x760, 667x331. Ảnh `anh-kiem/mv_15_bo_cuc_doc.jpg`. **Chưa thử trên iPhone thật.**
  - `kiem/chay.cjs` nhận cỡ màn `vua|nho|to|bang`; `kiem/dung.js` dựng nhanh một cảnh giữa trận để chụp.
- 2026-12-26: **HUY yêu cầu học Zombie Waves** về tỉ lệ HUD, tốc độ hình và cách chọn kỹ năng. Đo từ video người chơi quay, không lấy hình của họ.
  - HUD trong trận: thanh kinh nghiệm mảnh trên cùng, nút dừng nhỏ góc trái, một dòng giờ, số quái hạ, số cọc góc phải. Máu trùm là thanh mảnh. Ô vũ khí và tên map chỉ hiện khi chọn kỹ năng hoặc tạm dừng.
  - Chọn kỹ năng: nền tối, một khung mô tả có cây ghép Thần Binh, ba ô hình thoi, nút Chọn. Chạm ô để xem, bấm Chọn (hoặc chạm lại ô đó) để lấy. Phím 1 tới 3 rồi Enter. Hàm `moTa`, `openLevel` trong `game.js`.
  - Tốc độ hình: nhắm 60 hình/giây. Màn 120 lần/giây thì vẽ cách một lần; dưới 50 thì tự hạ độ nét và hiệu ứng; chọn kỹ năng, tạm dừng thì vẽ một lần rồi đứng yên; HUD chỉ ghi khi giá trị đổi; hình quái thu sẵn khi vào map. Bảng tạm dừng có nút hiện số hình/giây.
  - Đã chạy: máy tự chơi 150 trận, 0 lỗi; xem bằng mắt ở 320x568, 375x553, 390x760, 768x1024, 1280x760. Ảnh `anh-kiem/mv_16_theo_zombie_waves.jpg`. **Chưa đo được số hình/giây thật:** khung xem thử tự giới hạn 30 tới 40 cả với trang trống. Cần HUY bật số đo trên iPhone.
- 2026-12-26: **HUY giao thêm hệ trang bị, cách tính sát thương, 50 map, vũ khí** và nhờ nhóm đánh giá, sửa lại. Đã viết `KE_HOACH_ban3.md`, chưa code.
  - Đo được: Bộ công kích đúng số HUY ghi cộng Hóa Thần nhân sát thương 16 lần (vụng thắng 91%), sửa còn 4,2 lần. Đủ 5 món giáp Cực Phẩm cần 2.725 trận, nâng bảng rơi theo vùng còn 224 trận.
  - Công cụ mới: `kiem/tinh_ghep_do.mjs`, `kiem/do_bo_giap.cjs`. Bảy câu chờ HUY quyết ở mục 13.
- 2026-12-26: **HUY duyệt cả 7 câu của bản 3 và cho làm.** Xong chặng 8 (nền móng), chi tiết và số đo ở `KE_HOACH_ban3.md` mục 15.
  - Một map một trận khoảng 3 phút rưỡi: hai Tinh Anh giữ ấn triện, đủ hai ấn thì trùm ra, trùm còn nửa máu đổi hành. Bản đồ mạch rồng chọn map 1 tới 10. Ba nút hồi cũ bỏ.
  - Sát thương nhỏ, một rổ % duy nhất, chí mạng x1,5 trần 50%, có Giáp và Kháng phép. Nút Hóa Thần (hoặc chạm hai lần) thay Long Khí.
  - Tiến độ lưu trên máy và mã sao lưu. Bản cũ đã nhổ cọc nào ở Hồi 1 thì mở sẵn tới map đó.
  - Đã xem bằng mắt ở 320x568, 375x553, 390x760, 430x840, 768x1024, 1280x760. Ảnh `anh-kiem/mv_17_chang_8_nen_mong.jpg`. **Chưa thử trên iPhone thật:** tắt máy mở lại còn tiến độ không, chép và dán mã, chạm hai lần, số hình/giây.
- 2026-12-26: **HUY bỏ Hóa Thần, thay bằng Nhập Ma và Tiên Hóa** (luật ở `KE_HOACH_ban3.md` mục 8), và giao làm lại toàn bộ hình lúc đánh: dáng chạy, quái cử động, đạn, chiêu.
  - Nhân vật: chu kỳ chạy 8 khung, thêm 8 khung Nhập Ma cho cả ba nghề, 8 khung Tiên Hóa cho Đấu sĩ. Hai nghề kia tạm lơ lửng bằng dáng đứng.
  - Quái map 1 tới 9: 4 khung đi và 1 khung đánh mỗi con. Trùm và quái map 10 tạm uốn thân bằng mã (`uon` trong `ve.js`).
  - Hiệu ứng: bộ `hieu-ung-3/` vẽ có khối, thay chém, đâm, tia sáng, trận pháp, nổ, tên, kim, đạn quái, lửa bắn đầu nòng, tia khi trúng đòn. Món chưa có tờ riêng mượn món cùng kiểu (bảng `MUON`). Nền đất tối đi một chút cho chiêu nổi lên.
  - Công cụ: `cong-cu/cat_hinh.py` (dải khung nhân vật, quái), `cong-cu/cat_vfx2.py` (hiệu ứng, nhuộm 5 mệnh và 3 màu ma, tiên, đòn), `kiem/do_ve.js` (đo thời gian vẽ).
  - Đã chạy: 780 trận ở bốn cỡ màn dọc (300 ở 390x760, 300 ở 430x840, 90 ở 375x553, 90 ở 768x1024), 0 lỗi. Xem bằng mắt ở 320x568, 390x760, 430x932, 768x1024, 1280x760. Ảnh `anh-kiem/hieu_ung_moi.jpg`.
  - Độ mượt: đánh thường nặng ngang bản cũ, lúc Nhập Ma và Tiên Hóa nặng hơn. **Chưa đo được số hình/giây trên iPhone.** Lần tải đầu khoảng 12 MB.
- 2026-12-26 (chiều): **HUY giao: tỉ lệ nhân vật, khung hình, quái, đạn theo Zombie Waves; cách sinh quái theo cả Zombie Waves và Đại Hiệp Chạy Đi.** Đo từ video chơi thật rồi làm theo, số nằm ở `so-lieu.json` mục `tiLe` và `raQuai`.
  - Tỉ lệ (phần bề ngang màn, Zombie Waves / bản mini cũ / bây giờ): người 9% / 21% / 10%; quái 10% / 14% / 10%; con to 16% / không có / 16%; Tinh Anh 21% / 25% / 22%; trùm 35% / 34% / 35 tới 39%; mũi tên 6% / 27% / 10%. Bề ngang màn 390 thấy 645 đơn vị thay vì 541.
  - Ra quái: một bầy 12 con lúc đầu, 64 con lúc đông, 6 tới 7,5 giây một bầy, mỗi bầy một loài, có con to đi đầu. Cứ ba bầy thì một bầy ép từ trên và dưới (Đại Hiệp). Các bầy khác ra từ một phía, phần lớn đón đầu hướng đang chạy. Giữa hai bầy có con đi lẻ. Đông nhất khoảng 200 con.
  - Đánh gần và đánh xa: 35 giây đầu toàn đánh gần; sau đó cùng lúc chỉ 2 tới 6 con bắn xa, đi cuối bầy, lóe hồng tím nửa giây trước khi bắn. Mỗi lúc nhiều nhất 3 con được lao.
  - Cân lại: người khéo thắng 89%, người vụng 41% (300 trận ở 390x760), trận dài 3,2 tới 5 phút, 0 lỗi; thêm 150 trận ở 375x553, 430x840, 768x1024 cũng 0 lỗi.
  - **Hình từ Gemini đã đủ:** chém, tên, thiên thạch, vòng đĩa, chim Lạc, trúng đòn, quái tan, khí Nhập Ma, sét, lên cấp, quái map 10, hai trùm biết đi và ra đòn. Tay nắm vũ khí soi bằng mắt ở 9 bộ dáng x 6 thời điểm và 10 khung trùm, không khung nào rời tay; chưa có số đo. Trùm map 14 và 20 còn ẩn, vẫn uốn thân bằng mã.
  - Đo vẽ trên máy không card đồ họa: 149 con mất 19 phần nghìn giây một khung. **Chưa đo trên iPhone.** Ảnh `anh-kiem/ti_le_va_bay_quai.jpg`.

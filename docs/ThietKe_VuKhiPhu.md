# Thiết kế lại 9 vũ khí phụ (HUY duyệt 2026-12-24)

**Trạng thái: ĐÃ DUYỆT, ĐÃ LÀM VÀO GAME 2026-12-24.** Ảnh: `docs/anh-chup/vu_khi_phu_moi.jpg`.

HUY yêu cầu: bảng cũ dựng lúc chưa có lướt, phải cân lại toàn bộ. Lướt chốt: 2 điểm, mỗi điểm hồi 4,5 giây, đi 5,4 m, bất tử 0,28 giây.

## Ba luật khi thiết kế

1. Món phụ phải làm được việc mà lướt không làm được. Món nào chỉ để chạy đi chỗ khác thì bỏ, vì lướt đã lo.
2. Món nào cũng phải có tác dụng lên trùm. Không khống chế được trùm thì phải đổi thành tác dụng khác.
3. Món gây sát thương thì cộng thêm khoảng 25–45% sức đánh của đòn thường, không thay được vũ khí chính.

## Bảng cũ hỏng ở đâu

| Món | Lỗi |
|---|---|
| Khiên đồng, Tù và | Ghi "+60% thủ", "+20% thủ" nhưng thủ gốc quá thấp: 10 thủ mà tăng 60% thì chỉ bớt khoảng 5% sát thương. Bấm như không |
| Bùa giấy dó | Tốc biến 5 m, trong khi lướt đi 5,4 m và không tốn linh lực |
| Dao găm | Lao vào rồi hết, trùng việc với lướt |
| Tù và, Quả bầu | Không tác dụng gì lên tinh anh và trùm |
| Áo tơi lá | 3 giây ẩn thân để chạy, lướt chạy nhanh hơn |

## Bảng mới

"x" là số lần sức đánh gốc của nhân vật. MP là linh lực.

| Nghề | Món | Vai trò | Bấm vào thì sao | Với trùm | Hồi chiêu | MP |
|---|---|---|---|---|---|---|
| Đấu sĩ | Dao găm | Kết liễu | Lao tới một mục tiêu trong 6 m, đâm 2 nhát, mỗi nhát 1,0x. Mục tiêu còn dưới 30% máu thì mỗi nhát 1,5x. **Giết được thì hồi chiêu chỉ còn 1 giây** | Đủ sát thương | 5 s | 8 |
| Đấu sĩ | Khiên đồng | Đỡ đòn, trả đòn | **Bớt thẳng 40% sát thương nhận vào** trong 4 giây. Hết giờ thì khiên nổ, tầm 2,5 m, 1,0x cộng một nửa lượng máu vừa đỡ được (tối đa 3,0x), đẩy lùi quái | Đủ, trùm không bị đẩy | 12 s | 12 |
| Đấu sĩ | Tù và | Gom quái | Kéo quái **trong 14 m** về sát mình. Quái bị kéo **nhận thêm 25% sát thương** trong 4 giây | Không kéo được, vẫn nhận thêm 15% sát thương | 11 s | 12 |
| Xạ tiễn | Phi tiễn | Trói từ xa | Ném lưới tầm 10 m, **hút mọi quái trong 10 m quanh điểm trúng** vào giữa, trói 2,5 giây, 1,0x | Không trói, chậm 30% trong 3 giây | 9 s | 16 |
| Xạ tiễn | Lôi châu | Nổ mạnh | Ném tầm 8 m, nổ vùng 3 m, 2,6x, **hất quái văng ra** để giữ khoảng cách | Đủ sát thương, không bị hất | 6 s | 14 |
| Xạ tiễn | Áo tơi lá | Thoát rồi đánh lén | Tàng hình 3 giây, chạy nhanh 30%, **trả lại ngay 1 điểm lướt**. Đòn đầu tiên khi hiện ra gây gấp đôi sát thương | Đủ, trùm mất dấu mình | 14 s | 14 |
| Pháp sư | Quả bầu | Hút | Hút quái **trong 13 m** về trước mặt, choáng 1 giây, 0,8x. **Nuốt luôn đạn và chưởng của quái** đang bay trong vùng | Không hút được, vẫn trúng 0,8x và nuốt đạn của trùm | 10 s | 18 |
| Pháp sư | Bùa giấy dó | Đổi chỗ | Bấm lần 1: phóng bùa ra 8 m. Bấm lần 2 trong 4 giây: **đổi chỗ sang lá bùa**, nổ cả hai đầu, mỗi đầu 0,9x trong 2,5 m. Không bấm lần 2 thì bùa tự nổ | Đủ sát thương | 7 s | 12 |
| Pháp sư | Hình nhân | Bẫy | Đặt bẫy tàng hình, tối đa 2 con, sống 15 giây. Quái giẫm vào thì nổ vùng 3 m, 2,8x (giữ như HUY chốt 2026-12-12) | Đủ sát thương | 8 s | 20 |

## Tầm gom quái (sửa 2026-12-24)

HUY: gom trong 4 m không có ý nghĩa gì, Phi tiễn và Quả bầu phải gom xa hơn nữa. Theo `src/data/spawning.json`, quái lẻ cách nhau ít nhất 6,5 m, tốp 2 tới 4 con cách nhau ít nhất 11 m, bãi lớn cách nhau ít nhất 22 m. Vì vậy tầm 10 tới 14 m gom được quái lẻ và tốp xung quanh vào một chỗ mà chưa kéo cả hai bãi lớn về cùng lúc.

- Phi tiễn 4 → 10 m, Quả bầu 7 → 13 m: theo ý HUY, con số do Claude đề xuất.
- Tù và 9 → 14 m: HUY chưa nói tới, Claude đề xuất để món chuyên gom quái không thua Quả bầu.
- Không hút xuyên tường.

## Mỗi nghề có ba hướng chơi

- **Đấu sĩ:** Dao găm để săn từng con · Khiên đồng để đứng đánh trùm · Tù và để cày bãi đông.
- **Xạ tiễn:** Phi tiễn để giữ quái ở xa · Lôi châu để dọn đám · Áo tơi lá để săn trùm.
- **Pháp sư:** Quả bầu để an toàn trước quái bắn xa · Bùa để ra vào liên tục · Hình nhân để dàn trận trước.

## Số đo sau khi làm (máy đo, đánh 12 giây, sát thương mỗi giây nhân với công)

"Bầy": 8 con rải trong vòng 3 tới 12 m, người chơi đứng yên. "Trùm": một con đứng sát.

| Món (đi với vũ khí) | Bầy: chưa bấm → có bấm | Trùm: chưa bấm → có bấm |
|---|---|---|
| Dao găm (Kiếm) | 4,66 → 5,23 | 1,35 → 1,92 (+42%) |
| Khiên đồng (Kiếm) | 4,68 → 4,78 | 1,35 → 1,50 (+12%) |
| Tù và (Kiếm) | 4,53 → 6,08 | 1,41 → 1,42 |
| Tù và (Rìu) | 3,95 → 5,00 | 1,04 → 1,18 |
| Phi tiễn (Cung) | 0,82 → 2,68 | 0,82 → 0,90 (+10%) |
| Phi tiễn (Phi luân) | 3,05 → 3,95 | 0,62 → 0,76 |
| Lôi châu (Cung) | 0,77 → 2,77 | 0,74 → 1,20 (+63%) |
| Áo tơi lá (Cung) | 1,41 → 1,37 | 0,77 → 0,78 |
| Quả bầu (Gậy thần) | 0,85 → 1,43 | 0,85 → 0,99 (+16%) |
| Quả bầu (Chuỗi cườm) | 0,59 → 1,83 | 0,62 → 0,82 (+32%) |
| Bùa (Gậy thần) | 0,85 → 1,54 | 0,90 → 0,94 |
| Hình nhân (Gậy thần) | 0,84 → 3,18 | 0,90 → 1,32 (+46%) |

Mỗi số đo một lần, chênh vài phần trăm là nhiễu. Lôi châu đánh trùm vượt mốc 25 tới 45% ở luật 3. Khiên nổ chưa có hiệu ứng nổ riêng, đang dùng mảnh khiên vỡ có sẵn.

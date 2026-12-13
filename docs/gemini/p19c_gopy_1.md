# Phiên 19c – góp ý lượt 1 (gửi trong cùng cuộc trò chuyện)

Ghi chú cho người:
- HUY xem bản 19c lượt 1 (2026-12-13) thấy QUÁ BÉ; bản 19b thì quá to. HUY muốn: giống bản 19b nhưng nhỏ hơn 20%.
- HUY chọn thêm:
  - vệt gió dài đúng tới hết tầm đâm, không vượt chỗ trúng đòn;
  - thời gian ở giữa hai bản, khoảng 0,3 giây (nhịp 3 khoảng 0,42 giây).
- Game đã đổi `vfx_timing.json` thành 45/100/155 và 60/160/200.

=====

Chủ dự án xem bản 19c vừa rồi: QUÁ BÉ. Bản 19b trước đó thì QUÁ TO. Yêu cầu mới: BỎ bản 19c, quay lại đúng bản 19b (2 file bạn đã gửi trong cuộc trò chuyện này; ds_gi_attack3 là bản đã sửa dispose, có chargeDots.dispose() và ringsInstanced.dispose()), giữ nguyên toàn bộ ngôn ngữ hình ảnh, shader, màu, số lớp của bản 19b, chỉ đổi 3 điểm:

1. THU NHỎ 20%: mọi kích thước của bản 19b nhân 0,8. Gồm:
   - bọc lưỡi giáo (bán kính, chiều dài 0,32 m);
   - bán kính vệt xé gió;
   - vòng sóng khí (bán kính, chiều dài, quãng bay ra);
   - chớp cuối;
   - hạt gom lực (bán kính quỹ đạo, cỡ hạt);
   - tia tóe (sizeMin/Max, spawnRadius, tốc độ).
   Số hạt và budget giữ như 19b.
2. CHIỀU DÀI VỆT GIÓ theo điểm cuối đường đâm: thay range trong bản 19b bằng streakLen = khoảng cách từ vị trí mũi giáo lúc vào burst (burstOrigin) tới ctx.targetPoint, tối thiểu 0,6 m.
   - Game truyền ctx.targetPoint = điểm cuối đường đâm, đã ở đúng độ cao. Đọc 1 lần lúc create, như bản 19c của bạn.
   - Mọi chỗ bản 19b nhân theo range (độ dài vệt, vị trí chớp cuối, tia tóe ở 0,72 range, co vệt khi fade) đổi sang streakLen.
   - Chớp cuối và tia tóe đặt ở ctx.targetPoint.
   - Dự kiến streakLen khoảng 0,6–1 m (đòn 1, 2) và 1–1,4 m (đòn 3). Không dùng ctx.range nữa vì đó là tầm tính từ chân nhân vật.
3. TIMING mới (game đã đặt): ds_gi_attack 45 / 100 / 155 ms; ds_gi_attack3 60 / 160 / 200 ms. Mặc định trong code (khi ctx.timing thiếu) đổi theo. Mọi lớp phải tắt hết trong fade.

Giữ nguyên: hợp đồng giao diện, ctx.origin là mũi giáo sống, ctx.direction 3D, { shake: 0.15 } ở burst đòn 3, quy tắc định dạng (không backtick, shader bằng mảng chuỗi nháy đơn, #include <colorspace_fragment>, geometry/material dùng chung cấp module, dispose đủ).

Trả về: code ĐẦY ĐỦ 2 file, mỗi file một khối code, dòng đầu là comment đường dẫn. Kèm 2–3 dòng liệt kê các số đã nhân 0,8.

# Phiên 19c – góp ý lượt 2

Ghi chú cho người:
- Bản lượt 2 (19b × 0,8) đã khớp checksum: `ds_gi_attack` 5f2dd55e:14316, `ds_gi_attack3` fe33fdb9:19411.
- Chạy trong game thấy đúng kiểu, nhưng chớp cuối lệch khỏi đường đâm khoảng 20 cm. Lý do: targetPoint bị chép lúc create, khi giáo còn đang thu về.
- Game đã đổi: `targetPoint` truyền kiểu live, `BasicAttack.tipEnd` cập nhật mỗi khung theo mũi giáo thật.

=====

Bản vừa rồi chạy trong game đúng ý (giống 19b, nhỏ 20%). Còn 1 lỗi: chớp cuối và tia tóe lệch khỏi đường đâm khoảng 20 cm.

Lý do: cả 2 file chép ctx.targetPoint lúc create (var targetPoint = ctx.targetPoint ? ctx.targetPoint.clone() : null;). Lúc đó giáo còn đang thu về, điểm cuối chưa đúng.

Phía game đã đổi: ctx.targetPoint giờ là vector SỐNG giống ctx.origin, game cập nhật mỗi khung theo mũi giáo thật (luôn nằm trên đường đâm, cách mũi giáo ít nhất 0,6 m).

Cần sửa ở cả 2 file:
- Lúc create chỉ giữ tham chiếu, không clone: var targetPoint = ctx.targetPoint || null;
- Trong onPhase('burst'), đoạn tính streakLen và endPos như hiện tại là đúng: nó đọc targetPoint đúng lúc vào burst. Từ burst trở đi vẫn dùng endPos, streakLen đã chốt; không đọc lại targetPoint mỗi khung.
- Không đổi gì khác.

Trả về code ĐẦY ĐỦ 2 file như lần trước.

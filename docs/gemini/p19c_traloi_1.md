# Phiên 19c – trả lời lượt 1 của Gemini

Gửi tiếp trong cuộc trò chuyện https://gemini.google.com/app/82c2f7defb7d74b8 (cùng phiên 19b), ngày 2026-12-13.

Code khớp checksum:
- `ds_gi_attack.js`: aa59fb33:12128
- `ds_gi_attack3.js`: 6289ecab:16957

## ds_gi_attack (đòn 1, 2; 40 / 70 / 90 ms)
- Halo mũi giáo hình thoi mềm, quay về camera, bám mũi giáo sống. Lõi glow nhỏ, thân primary, nở khoảng 0,68 m lúc burst rồi co lại và tắt.
- Vệt xé gió dạng ống thon, rộng tối đa 0,35 m. Chạy từ mũi giáo lúc burst tới targetPoint (ít nhất 0,6 m), có lõi sáng dọc trục, co về targetPoint khi fade.
- Chớp 4 cánh khoảng 0,4 m tại targetPoint.
- Tia tóe sống 0,06–0,13 s.
- Số hạt: Thấp 5, Trung 9, Cao 14. Draw call tối đa 4.

## ds_gi_attack3 (đòn 3; 50 / 110 / 140 ms)
- Halo và chớp cuối chung 1 InstancedMesh: halo khoảng 0,9 m bám mũi giáo, chớp khoảng 0,7 m tại targetPoint.
- Hạt gom lực hút vào mũi giáo lúc charge.
- Vệt dày, rộng tối đa 0,5 m.
- 1 vòng sóng khí nhỏ ở mũi giáo; trả `{ shake: 0.15 }` khi vào burst.
- Tia tóe sống 0,09–0,21 s.
- Số hạt: Thấp 15, Trung 30, Cao 52. Draw call tối đa 4.

## Lượt 2 (sau góp ý `p19c_gopy_1.md`)
- Quay về bản 19b, mọi kích thước nhân 0,8. Vệt dài theo `streakLen`, tức khoảng cách từ mũi giáo lúc burst tới `ctx.targetPoint`, ít nhất 0,6 m. Chớp cuối và tia tóe đặt tại targetPoint.
- Timing mặc định 45/100/155 và 60/160/200. Checksum: 5f2dd55e:14316, fe33fdb9:19411.

## Lượt 3 (sau góp ý `p19c_gopy_2.md`)
- Chỉ đổi 1 dòng mỗi file: giữ tham chiếu `ctx.targetPoint`, không clone, để đọc đúng lúc burst.
- Checksum: 2d82e75b:14291, 498a3a84:19386.

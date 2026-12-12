# Đơn hàng: cảnh thiên kiếp (việc 3.8)

Trạng thái: **CHỜ HUY DUYỆT ĐƠN**. GDD: "Thiên kiếp là cảnh VFX đẹp nhất game".

## Đã làm tạm bằng code (2026-12-12)
- Lối chơi đủ: tầng 10 + có Đột phá đan, ở làng chạm thanh tu vi → lên đỉnh núi → 3 đợt lôi kiếp (8, 12, 16 tia), vòng cảnh báo trước khi sét giáng → sống sót lên Tụ Khí tầng 1 (mất 1 đan), thua giữ đan về làng (không mất tiền).
- Cảnh tạm: đĩa đá tròn, biển mây phẳng, vòng sáng mờ trên trời thay mặt trống đồng; sét là cột sáng tạm (`loi_kiep_giang`).
- Số ở `src/data/tribulation.json` (chưa chốt, câu G9, G10).
- Ảnh: `docs/anh-chup/3.8_thien_kiep_tam.jpg`.

## Cần Gemini làm
### A. Hình đích cảnh (16:9, góc camera như trong game)
> Top-down 3/4 view, a small round rocky mountain summit above a sea of clouds at night, inspired by Fansipan and Quan Ba Heaven Gate (Vietnam). In the storm clouds above: a gigantic Dong Son bronze drum face glowing, and the shadowy silhouette of Lôi Công (Vietnamese thunder god) half-hidden in clouds. Lightning everywhere. Epic, readable floor for gameplay. No characters on the summit, no UI, no text.

### B. Bóng Lôi Công (hình phẳng trong suốt, đặt trên trời, không phải boss)

### C. VFX (AI VFX, giao diện GDD 11.5)
| vfxId | Mô tả |
|---|---|
| loi_kiep_giang | Tia sét từ mây đánh xuống vùng tròn bán kính `radius`, chớp sáng, vết cháy trên đá |
| canh_bao_tron | Đã có, dùng lại làm vòng báo trước |

### D. Âm thanh
- Trống đồng dồn dập trong lúc lôi kiếp (GDD 11.4). Tiếng sét tạm `loi_kiep` đang tổng hợp bằng code.

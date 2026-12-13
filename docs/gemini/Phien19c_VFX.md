# Phiên 19c – VFX Giáo: ngắn gọn, glow đậm (gửi tiếp trong cuộc trò chuyện phiên 19b)

Ghi chú cho người:
- Ngày 2026-12-13. HUY thấy giáo quá mạnh, tầm quá xa, VFX quá dài, muốn nhiều glow hơn. Giáo được làm lại thành kiểu đâm gần, xiên liên tục.
- HUY chọn phương án A:
  - tầm 2,5 m (nhịp 3 là 3,1 m);
  - 2,4 đòn/giây;
  - mỗi đòn 25% công;
  - xuyên tối đa 3 quái.
- Kiểu VFX HUY chọn: "Ngắn gọn, glow đậm".
- Gửi trong cuộc trò chuyện https://gemini.google.com/app/82c2f7defb7d74b8 (Gemini đã có hợp đồng giao diện và 2 file phiên 19b).
- Việc phía game:
  - truyền `ctx.targetPoint` là điểm cuối đường đâm;
  - đổi timing trong `vfx_timing.json` thành 40/70/90 và 50/110/140.

=====

PHIÊN 19c: làm lại `ds_gi_attack` và `ds_gi_attack3` theo hướng NGẮN GỌN, GLOW ĐẬM. Giữ nguyên hợp đồng giao diện và mọi quy tắc định dạng ở tin nhắn đầu (không backtick, shader bằng mảng chuỗi nháy đơn, #include <colorspace_fragment>, geometry/material dùng chung ở cấp module, dispose đủ cả InstancedMesh).

Lý do: chủ dự án đổi lối chơi của giáo thành kiểu đâm gần, tốc độ rất nhanh, xiên xọc liên tục (như phái Thiên Vương cầm thương trong game kiếm hiệp). Hiện tại vệt gió quá dài và kéo quá lâu, lại thiếu sáng.

Số mới phía game:
- Tầm đâm tính từ chân nhân vật: đòn 1, 2 là 2,5 m; đòn 3 là 3,1 m. Mũi giáo lúc đâm hết đã cách chân nhân vật khoảng 2 m, nên vệt gió phía trước mũi giáo chỉ còn ngắn.
- 2,4 đòn/giây, nghĩa là cứ khoảng 0,42 s lại có một đòn mới, nhiều đòn sẽ chồng lên nhau.
- Timing mới: ds_gi_attack 40 / 70 / 90 ms (tổng 200 ms); ds_gi_attack3 50 / 110 / 140 ms (tổng 300 ms).

Thay đổi ctx (quan trọng):
- ctx.origin vẫn là MŨI GIÁO SỐNG như phiên 19b (đọc lại mỗi khung).
- ctx.direction vẫn là hướng 3D của cán lúc đâm (đòn 1 chếch lên khoảng 11°, đòn 2 chếch xuống khoảng 11°, đòn 3 gần ngang).
- MỚI: ctx.targetPoint = điểm cuối đường đâm (đã ở đúng độ cao mũi giáo). Chiều dài vệt gió = khoảng cách từ vị trí mũi giáo lúc vào burst tới ctx.targetPoint, tối thiểu 0,6 m. Dự kiến khoảng 0,5–0,8 m với đòn 1, 2 và khoảng 1,1–1,4 m với đòn 3. KHÔNG dùng ctx.range làm chiều dài vệt nữa (ctx.range là tầm tính từ chân nhân vật).

Yêu cầu hình ảnh:
1. GLOW ĐẬM ở mũi giáo: lõi palette.glow nhỏ nhưng sáng hơn bản 19b, quầng sáng (halo) mềm hình thoi hoặc tròn dẹt quanh mũi giáo, quay về camera, màu primary, to khoảng 0,5–0,7 m lúc burst. Đây là điểm nhấn chính, nhìn rõ trên màn 6,7 inch. Vẫn nhớ game có bloom: lõi glow nhỏ, phần lớn dùng primary, đừng để cháy trắng cả mảng.
2. Vệt xé gió NGẮN, MẢNH, SẮC: 2–3 sợi sáng nhọn đâm thẳng theo ctx.direction từ mũi giáo tới targetPoint, rộng tối đa 0,35 m (thay cho hình nón rộng hiện tại, nón rộng ở gốc đang che người). Có lõi sáng dọc trục.
3. Chớp sáng ở điểm cuối (targetPoint): nhỏ, gọn (khoảng 0,4 m), chớp nhanh, kèm vài tia tóe ít (Thấp 4–6, Cao 10–15).
4. BỎ vòng sóng khí hình nón ở đòn 1, 2 (đâm liên tục sẽ rối). Đòn 3 giữ 1 vòng sóng khí nhỏ, mỏng ngay ở mũi giáo.
5. Đòn 3: cùng ngôn ngữ hình ảnh, nhưng halo to hơn (khoảng 0,9 m), sáng hơn, vệt dày hơn (tối đa 0,5 m), chớp cuối to hơn (khoảng 0,7 m), có thêm vài hạt sáng hút vào mũi giáo lúc tụ lực như bản 19b. Vẫn trả { shake: 0.15 } khi vào burst.
6. Tan biến NHANH: mọi lớp tắt hết trong thời gian fade, vệt co về phía targetPoint, halo co lại và tắt. Không để vật thể nào sống quá timing.
7. Tối đa 4 draw call mỗi đòn (vì nhiều đòn chồng nhau).
8. budget: ds_gi_attack { low: 12, mid: 24, high: 40 }; ds_gi_attack3 { low: 20, mid: 40, high: 70 }. Số hạt thực tế không vượt budget.

Trả về:
1. Code ĐẦY ĐỦ 2 file, mỗi file một khối code riêng, dòng đầu là comment đường dẫn (// src/vfx/effects/ds_gi_attack.js và // src/vfx/effects/ds_gi_attack3.js).
2. Mỗi hiệu ứng: mô tả ngắn từng lớp, số hạt 3 mức, số draw call.
3. Chỗ nào chưa rõ thì hỏi, không tự đoán.

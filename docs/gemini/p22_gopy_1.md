Đã chạy thử trong game, đủ 5 hệ. Cảm ơn, ds_rx_attack ĐẠT (vệt mảnh, quét dần, thoáng quanh người), giữ góc 300° cố định, không cần co giãn.

ds_rx_attack3 CHƯA ĐẠT, cần sửa. Nhìn từ camera cách 18 m:

1. Khe nứt trông như con bạch tuộc phát sáng: 7 cánh tay cong mềm, đầu cong móc câu, đặc màu sáng, tỏa từ một chấm trắng. Không ai nghĩ là đất vỡ. Nguyên nhân: bẻ góc bằng noise mượt trong tọa độ cực. Đề nghị BỎ cách vẽ khe bằng shader tọa độ cực. Dựng hình học khe ở cấp module: 8 đến 10 đường GẤP KHÚC, mỗi đường 5 đến 7 đoạn thẳng, góc gãy rõ 15° đến 45°, bề rộng thắt mở thất thường (0,05 đến 0,22 m), thon nhọn ở đầu, 2 đến 3 nhánh con mỗi đường, vài đường nối ngang hai khe để mặt đất vỡ thành MẢNH. Ghi khoảng cách từ điểm cắm vào một attribute để shader cho lan ra và tắt vào. Số ngẫu nhiên dùng hạt giống cố định, mỗi lần phát xoay một góc khác (lấy từ origin hoặc Math.random lúc create).
2. Khe phải TỐI là chính: phần lớn bề rộng là màu dark rất đậm như hố sâu, chỉ một sợi mảnh ở giữa (khoảng 25 đến 35% bề rộng) sáng màu primary, không trắng. Hiện giờ cả khe cháy trắng, 5 hệ nhìn giống nhau.
3. Bỏ đốm trắng tròn mềm ở tâm còn nằm lại tới hết fade. Tâm thay bằng một hố vỡ tối, mép lởm chởm, bán kính khoảng 0,45 m. Chớp trắng chỉ 80 ms.
4. Thứ trồi lên theo hệ QUÁ NHỎ và lẻ loi, từ xa chỉ là chấm màu; hệ Kim và Mộc gần như không thấy. Cần: cao 0,9 đến 1,4 m, rộng gấp 2 đến 2,5 lần hiện tại, và mọc theo CỤM 2 đến 3 cái to nhỏ khác nhau ở mỗi điểm (instance 12 đến 18 ở mức Trung, 8 đến 10 ở mức Thấp; hạt toe_hat giảm bù để giữ budget). Dáng từng hệ:
   - kim: lưỡi đồng dài nhọn như lá lúa, nghiêng ra ngoài 25° đến 35°, có mặt sáng mặt tối.
   - moc: rễ to, cong hình móc, gốc dày, quật ra ngoài; nhìn từ trên phải thấy đường cong.
   - thuy: hiện trông như cục đá xanh. Làm cột nước phun hình loa (gốc hẹp, ngọn xòe, mép ngọn rách), trong suốt, vài giọt rời ở trên.
   - hoa: hiện là hạt nước màu cam. Làm 2 đến 3 lưỡi dung nham nhọn chụm gốc, gốc sáng ngọn tối.
   - tho: các khối đá ong xếp bậc so le cạnh nhau, ngả ra ngoài, to bằng nửa người.
5. LỖI TỌA ĐỘ: slabData và elemData đặt theo (cos a, +sin a) trên trục (x, z), còn góc khe trong shader tính với p.y = -z, nên đá và thứ trồi lên nằm SOI GƯƠNG, không trúng khe. Khi đã có hình học khe thì lấy luôn điểm gãy của các đường khe làm chỗ đặt.
6. Tảng đất (slab) quá chìm và tối, không thấy bật lên. Cho to hơn 1,6 lần, nghiêng 35° đến 55°, mặt trên sáng hơn màu nền (trộn secondary), nhô lên ít nhất 0,25 m, nằm sát hai mép khe.
7. Vòng sáng lúc tụ lực hơi dày, giảm bề dày một nửa và mờ hơn 40%.

Giữ nguyên: timing, shake 0.4, vòng sóng chấn, tia bắn, tối đa 7 draw call, budget { low: 40, mid: 100, high: 220 }, không dùng dấu backtick.

Một sửa nhỏ ở ds_rx_attack: tia văng hiện đứng yên giữa cung, hãy cho điểm sinh tia nằm ở đúng đầu vệt lúc sinh. Hệ kim và tho đang cháy trắng giống nhau: giảm uGlow ở mép, để màu primary rõ hơn.

Trả về đầy đủ các file đã sửa, mỗi file một khối code, dòng đầu ghi đường dẫn như lần trước.

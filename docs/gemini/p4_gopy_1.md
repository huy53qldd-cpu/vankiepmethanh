Đã ghép và chạy thử. Nhịp và dọn dẹp tốt, định dạng code sạch. Cần sửa các điểm sau (đã chẩn đoán trên game thật, camera thật):

A. song_chan_shader.js – LỖI, sóng không hiện
Console: "Program Info Log: Precisions of uniform 'uProgress' differ between VERTEX and FRAGMENT shaders."
Vertex là highp, fragment ghi 'precision mediump float;'. Bỏ dòng đó (Three.js tự thêm precision) ở cả song_chan_shader.js và dat_nut_shader.js. Trong dat_nut_shader.js bỏ luôn hàm hash không dùng.
Đã thử đổi sang highp: sóng hiện đúng hình nón.

B. song_chan – sóng và hạt
1. Sóng mờ mất trước khi tới mép (khoảng 4,3 m trên tầm 5 m) vì lifeFade và outerClip. Vòng đầu phải còn thấy rõ (alpha từ 0,5) khi chạm r = 1, rồi mới tan bằng uOpacity.
2. Số hạt bị giảm 2 lần: ho_tinh_gam đã chia theo quality, khối lại nhân 0,35 / 0,7. Mức Thấp chỉ còn 4 lá. Khối phải dùng đúng maxParticles được truyền vào.
3. Thêm tham số edgeLine (0..1, mặc định 1) cho độ sáng 2 cạnh nón.

C. ho_tinh_gam
1. Lớp sóng trên cao (y = 0,95) nhìn từ camera chéo bị lệch khỏi lớp dưới đất, thành 2 đường mép. Lớp này phải nhỏ hơn: góc khoảng 65°, tầm 0,8 × range, edgeLine 0, mờ hơn.
2. Vòng hít vào là vành trắng đặc, cứng như cái nhẫn. Đổi thành vành mềm, mờ dần 2 phía, alpha tối đa khoảng 0,35.

D. ho_xam_vo – vuốt quá mảnh và nhỏ, trên điện thoại gần như không thấy
1. Mũi hổ cách origin khoảng 0,9 m, nên cung bán kính 1,2 m dính sát mặt hổ. Dời tâm cung về trước 0,5 × scale.
2. Ba vệt lệch nhau theo độ cao thì từ camera nghiêng 55° chồng thành một. Tách theo bán kính: khoảng 0,85 / 1,15 / 1,45 × scale tính từ tâm mới, cùng độ cao khoảng 0,6.
3. Mỗi vệt dày 0,2–0,24 × scale, đuôi dài hơn (trailLength khoảng 0,9), để thấy rõ 3 vết cào song song trong khoảng 100–220 ms.

E. tinh_linh_cay_goi_re – rễ gầy và chìm vào nền đất nâu
1. Rễ to gấp khoảng 2 lần ở gốc (bán kính gốc 0,2–0,24 m), vẫn nhọn ở ngọn, cong rõ và chúc vào tâm như móng vuốt.
2. Màu sáng hơn nền (nền khoảng 0x3f2d1c): gỗ khoảng 0x9a7448, rêu khoảng 0x7f9a48 ở nửa trên. Gốc tối, ngọn sáng.
3. Vết nứt đất: vòng tròn khép kín trông như sợi dây. Bỏ vòng, chỉ giữ các vết nứt tỏa từ giữa ra, dày ở gốc và nhọn ở đầu.

F. Bụi và đất đá (cả ho_xam_vo và tinh_linh_cay_goi_re)
Hiện là các cục lục giác phẳng một màu, trông như kẹo. Bụi: tấm quay về camera với shader / texture tròn mềm, alpha thấp (0,25–0,4), nở to dần rồi tan. Đất đá: khối nhỏ hơn (0,03–0,06 m), MeshLambertMaterial để có sáng tối, màu đất, không dùng xanh lá tươi. Tổng hạt vẫn trong budget.

G. Thời gian sống của hạt tính theo ctx.timing, không viết cứng.

Gửi lại ĐẦY ĐỦ các file có sửa, cùng định dạng như trước (không backtick, dòng đầu là đường dẫn, comment chỉ dùng //). File không sửa thì không gửi.

Cảm ơn bạn. Mình đã đặt 5 file vào dự án, build không lỗi, chạy trên vfx-lab (Chrome, 60 FPS). Kết quả:

## tia_trung_don: ĐẠT
Chấm sáng, vòng xung kích, tia quạt đúng hướng đòn, đủ sáng. Chỉ một chỉnh nhỏ: vòng xung kích và chấm lõi đang chỉ nghiêng quanh trục X nên nhìn từ camera chéo thành hình elip lệch (xem câu trả lời về camera bên dưới).

## tt_dk_attack: CHƯA ĐẠT – vệt chém gần như không nhìn thấy
Chỉ thấy hạt và một mẩu sáng nhỏ gần đầu mũi chém. Mình đã kiểm tra:
1. Hình học đúng: thay fragment shader bằng màu đặc thì thấy đủ dải cung 60°, đúng vị trí, đúng chiều swing.
2. Uniform đúng lúc giữa nhịp bùng nổ: uProgress 0.9, uOpacity 0.95, uInner 1.45, uOuter 2.5, màu đúng palette.
3. Lỗi 1 – alpha bị nhân hai lần: `gl_FragColor = vec4(col * alpha, alpha)` trong khi material dùng `AdditiveBlending` (SrcAlpha, One) và `premultipliedAlpha` mặc định false, nên độ sáng thực tế ≈ col × alpha². Đổi thành `vec4(col, alpha)` thì sáng hơn rõ, nhưng vẫn chỉ hiện một mẩu nhỏ.
4. Lỗi 2 – vùng hiện quá hẹp: tích các mặt nạ (pow(along,1.45) × headSoft × outerCut × innerFade × endTaper × pattern) làm gần hết dải cung có alpha < 0.01 và bị discard. Mong muốn: giữa nhịp bùng nổ thấy rõ một hình lưỡi liềm sáng phủ phần lớn cung đã quét; lõi trắng sắc ở mép ngoài, viền màu hành, đuôi mờ dần về phía sau.
5. Lỗi 3 – `smoothstep(1.0, 0.90, vUv.x)` và `smoothstep(1.0, 0.86, vUv.y)`: edge0 > edge1, theo chuẩn GLSL ES kết quả không xác định (Safari/Metal có thể khác Chrome). Dùng `1.0 - smoothstep(0.90, 1.0, x)`.

Yêu cầu: sửa shader / tham số để vệt chém nhìn rõ trên nền đất tối, nhìn từ camera trên cao, ở cả 3 mức đồ họa; giữ gọn khi đánh 2 đòn/giây.

## Trả lời câu hỏi của bạn
1. Camera: cố định, không xoay. Vị trí camera = vị trí nhân vật + (sin45°·cos55°·18, sin55°·18, cos45°·cos55°·18), tức camera nằm phía +X +Z, nhìn xuống về hướng −X −Z, góc nghiêng 55°. Các mặt phẳng lóe sáng muốn quay mặt về camera thì dùng yaw cố định π/4 (45°) cộng góc nghiêng; để góc này thành 1 hằng số đặt đầu file (hoặc trong 1 file dùng chung trong `_khoi/`) kèm chú thích, vì sau này có thể đổi góc camera.
2. Đòn vồ của hổ: chưa cần làm bây giờ (để phiên 4). Hướng đi: ghép 3 bản vet_chem lệch nhau, không thêm clawCount vào shader, để shader đơn giản.

## Trả về
Code ĐẦY ĐỦ của những file bạn sửa (không sửa thì không cần gửi lại), mỗi file một khối code, dòng đầu là comment đường dẫn như lần trước. Kèm 2–3 dòng giải thích đã sửa gì.

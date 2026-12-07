# Phiên 8 – góp ý lượt 3 (Claude gửi Gemini)

GÓP Ý PHIÊN 8, LƯỢT 3 (lượt cuối). boss_cuong_no: hết tấm phẳng rồi, nhưng giờ là vài giọt lửa hình chiếc lá, rời rạc, thưa, đếm được từng cái; chưa ra khí cuồng nộ bao quanh boss. Hãy bỏ hẳn hình giọt lửa và dùng khối có sẵn của dự án, đã được duyệt là đẹp ở tinh anh cuồng bạo:

import { createKhiThan } from './_khoi/khi_than.js';
createKhiThan(scene, opts) trả về { setIntensity(0..1), pulse(), update(dt), dispose() }. Hạt tự lặp vô hạn, sinh trong khối bầu dục quanh origin (đọc origin và direction sống mỗi khung), trôi lên.
opts: origin, direction, radius, height, lengthBack, lengthFront, halfWidth (mét, theo hướng mặt và ngang), yStartMin, yStartMax (độ cao sinh hạt), color, coreColor (số hex), maxParticles, mode 'smoke' (khói mềm, NormalBlending) hoặc 'glow' (đốm sáng, AdditiveBlending), riseSpeed, particleSize (mét), opacity, minLife, maxLife (giây). Mỗi khối là 1 draw call.

Ghép 4 khối, boss cao H = range (3 m), R = radius (1 m):
1. Khói đỏ sẫm bao thân: smoke, color 0x5a080c, coreColor 0xb01a14, lengthBack = lengthFront = halfWidth = 1,15R, yStart 0,1H–0,75H, particleSize 1,1, riseSpeed 1,5, opacity 0,6, đời 0,7–1,2 giây. Nhiều hạt nhất.
2. Lửa khí sáng hơn: smoke, color 0xc41c12, coreColor 0xff5a2a, bầu dục 0,95R, yStart 0,3H–0,95H, particleSize 0,75, riseSpeed 2,2, opacity 0,55.
3. Khí bốc trên đầu và vai: smoke, color 0x3a0508, coreColor 0x8c1210, bầu dục 0,6R, yStart 0,85H–1,05H, particleSize 0,9, riseSpeed 1,8.
4. Tàn lửa: glow, color 0xff3a14, coreColor 0xffc07a, bầu dục 1,3R, yStart 0–0,9H, particleSize 0,12, riseSpeed 2,6.
Tổng hạt theo mức low / mid / high khoảng 40 / 75 / 130, đừng vượt budget cũ của hiệu ứng.

Thêm: quầng đỏ mềm dưới chân (1 quad nằm sát đất, bán kính 1,8R, tròn, mờ dần về 0 ở rìa, nhịp đập khoảng 0,8 giây), và hai mắt đỏ giữ như cũ. Cứ 0,8 giây gọi pulse() cho khối 1 và 2. charge: intensity 0 lên 1 trong cả nhịp, bung một vòng đỏ mảnh trên đất khi vào burst; burst giữ 1; fade về 0.

Chỉ gửi lại boss_cuong_no.js ĐẦY ĐỦ, đúng quy tắc định dạng cũ (dòng đầu là đường dẫn, không backtick, không precision).

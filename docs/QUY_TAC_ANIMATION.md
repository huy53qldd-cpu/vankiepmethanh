# QUY TẮC ANIMATION NHÂN VẬT

Đọc hết file này trước khi tạo hoặc sửa bất kỳ động tác nào của nhân vật hình người (Hero nam, nữ, NPC, boss dáng người). Với việc animation, file này đứng trước mọi quy tắc khác, trừ QUY TẮC VÀNG trong `CLAUDE.md` (tay luôn nắm vũ khí) có hiệu lực ngang nhau.

## 0. Thứ tự ưu tiên khi các yêu cầu đá nhau

1. Giới hạn khớp (mục 2) và QUY TẮC VÀNG: không bao giờ được phá.
2. Clip mẫu HUY gửi: nhịp, dáng, đường đi của vũ khí phải theo clip.
3. Chuỗi lực và sức nặng (mục 3, 5).
4. Thời gian trong `combo.json`, VFX, âm thanh: phải chỉnh theo động tác. Không ép động tác theo số cũ.

Clip mẫu có dáng vượt giới hạn khớp thì làm dáng gần nhất còn trong giới hạn và báo HUY biết chỗ đó.

## 1. Nguồn động tác

- **Có clip mẫu của HUY thì chỉ làm theo clip đó.** Không tự lên mạng tìm clip khác, không tự nghĩ động tác thay thế.
- **Không thấy file clip thì DỪNG và hỏi HUY.** Clip để trong thư mục `clip-mau/` ở máy, có trong `.gitignore`, không đẩy lên GitHub vì repo công khai.
- **Trước khi dựng, phải ghi bảng mốc của clip** và gửi HUY xem: giây bắt đầu lấy đà, giây vũ khí lên cao nhất, giây trúng, thời gian khựng, giây thu thế xong, chân nào bước lúc nào. Chỗ nào bị che trong clip thì ghi rõ là đoán.
- **Chuyển động toàn thân phải bắt đầu từ mocap** (người thật diễn) gần clip mẫu nhất đang có trong project, rồi chỉnh nhịp theo bảng mốc. Không gõ tay cả bộ tư thế toàn thân bằng số.
- Không có mocap nào đủ gần thì dừng, nói rõ thiếu động tác gì, đưa HUY 2 đến 3 cách kèm giá và giấy phép.
- Không ghi đè làm mất chuyển động của mocap, ví dụ khóa cứng cánh tay, khóa hông, xóa đoạn lấy đà.

## 2. Giới hạn khớp xương

Cách tính: 0 độ là tư thế đứng thẳng, tay buông, lòng bàn tay hướng vào đùi. Khuỷu và gối 0 độ là duỗi thẳng. Đo theo trục của khớp so với xương cha, không đo bằng mắt.

| Khớp | Hướng | Người thật (khoảng) | Tối đa trong game |
|---|---|---|---|
| Cổ tay | Gập xuống, ngửa lên | 60 mỗi hướng | 44 (giữ mức đang có) |
| Cổ tay | Nghiêng về phía ngón cái / ngón út | 20 / 30 | 20 / 30 |
| Cổ tay | Tự xoay quanh trục cẳng tay | gần như không | 0, phải xoay bằng cẳng tay |
| Cẳng tay | Xoay sấp, xoay ngửa | 80 mỗi hướng | 78 (giữ mức đang có) |
| Khuỷu | Gập | 140 | 8 đến 142 (giữ mức đang có) |
| Khuỷu | Bẻ ngược quá thẳng | 0 | cấm |
| Khuỷu | Gập sang ngang | 0 | cấm, khuỷu chỉ gập một trục |
| Vai | Đưa ra trước lên cao | 180 | 170 |
| Vai | Đưa ra sau | 50 | 45 |
| Vai | Dang ngang lên cao | 180 | 170 |
| Vai | Xoay bắp tay trong, ngoài | 90 mỗi hướng | 80 |
| Xương đòn | Lệch so với dáng gốc | - | 26 (giữ mức đang có) |
| Cổ | Quay trái, phải | 80 mỗi bên | 60 |
| Cổ | Cúi / ngửa | 45 đến 60 / 45 đến 75 | 40 / 40 |
| Cổ | Nghiêng | 45 mỗi bên | 30 |
| Thân (ngực và thắt lưng cộng lại) | Quay so với hông | 30 đến 45 mỗi bên | 40 |
| Riêng đốt thắt lưng (`Spine`) | Quay | rất ít | 10 |
| Thân | Ngửa ra sau | 30 | 20 |
| Thân | Nghiêng | 30 mỗi bên | 25 |
| Thân | Gập trước, chỉ tính cột sống | tùy cách đo | 45, cúi sâu hơn phải gập ở hông |
| Hông | Co đùi ra trước | 100, hơn khi gối gập | 115 |
| Hông | Đưa đùi ra sau | 30 | 25 |
| Hông | Dang / khép | 40 / 20 | 40 / 20 |
| Hông | Xoay trong / ngoài | 40 / 50 | 35 / 45 |
| Gối | Gập | 150 | 145 |
| Gối | Bẻ ngược hoặc gập ngang | 0 | cấm |
| Cổ chân | Kéo mũi lên / duỗi mũi xuống | 20 / 40 | 20 / 40 |
| Ngón tay | Gập đốt gốc / giữa / ngọn | 90 / 100 / 70 | 90 / 100 / 70 |

Quy tắc đi kèm:
- Quay người 90 độ trở lên thì **chân và hông phải quay hoặc bước theo**. Không vặn ở eo.
- Góc quay thân chia dần từ `Spine` lên `Spine1`, `Spine2`. Không dồn vào một đốt.
- Tay giơ quá ngang vai thì **xương đòn phải nâng theo**, khoảng 1 phần xương đòn và bả vai cho 2 phần bắp tay.
- Không để nhiều khớp cùng chạm mức tối đa trong một dáng. Trong dáng thường, dùng dưới 80 phần trăm mức tối đa.
- **Chiều dài xương không đổi.** Tay không với tới cán thì đưa vai, xoay thân, bước chân. Không kéo dài tay.
- Khuỷu và gối không được lật hướng đột ngột giữa hai khung hình.
- Mocap đo ra vượt mức thì kiểm tra lại cách đo trước, sau đó mới chỉnh.

## 3. Cả người chuyển động theo chuỗi

- **Không khớp nào chuyển động một mình.** Tay đánh thì chân, hông, thân, vai, đầu và tay còn lại đều phải tham gia.
- **Lực đi từ đất lên:** bàn chân đạp, hông xoay, ngực xoay, vai, khuỷu, cổ tay, cuối cùng là đầu vũ khí. Lúc tung đòn, mỗi khâu đạt tốc độ cao nhất **sau** khâu trước nó. Mức gợi ý để bắt đầu: lệch 0,02 đến 0,06 giây mỗi khâu.
- **Lấy đà ngược hướng** trước mọi đòn mạnh. Hông đổi hướng trước, tay và vũ khí còn đang đi ra sau.
- **Dừng cũng theo chuỗi:** hông dừng trước, ngực, tay, vũ khí dừng sau. Không đứng khựng cả người cùng một khung, trừ lúc khựng khi trúng.
- **Giữ thăng bằng:** trọng tâm chung của người và vũ khí nằm trên vùng chân trụ. Vũ khí nặng ở phía trước thì hông lùi lại, ở phía sau thì hông đưa tới. Ngoại lệ: lúc nhảy, lúc lao, và phải có chân đón.
- **Bàn chân đang trụ không trượt** quá 2 cm. Muốn đổi chỗ thì nhấc chân lên và bước.
- **Mắt và đầu** hướng về mục tiêu trước khi thân quay tới.
- Tay không cầm vũ khí vẫn phải giữ thăng bằng hoặc đưa ngược hướng, không treo cứng.

## 4. Cơ bắp và bề mặt da

- **Xoắn cẳng tay phải chia đều** dọc cẳng tay qua xương phụ, không dồn ở cổ tay. Tương tự với bắp tay ở vai. Không để da thắt lại như vỏ kẹo.
- Vai, nách, khuỷu, háng, gối không được xẹp hoặc xuyên vào nhau ở dáng gập sâu nhất.
- Lúc gồng (nhấc nặng, trúng đòn): vai nâng nhẹ, cổ rụt, ngực và lưng căng, tay siết. Lúc thả: vai hạ, khuỷu chùng, có một nhịp thở.
- Khuỷu và gối giữ hơi chùng khi chịu lực, không duỗi khóa cứng.
- Không mô phỏng từng bó cơ. Máy điện thoại không cần và camera xa không thấy. Chỉ làm bắp phồng khi HUY yêu cầu cho cảnh cận.

## 5. Mô phỏng sức nặng của vũ khí

Mục tiêu: **che vũ khí đi, chỉ nhìn người, vẫn đoán được món đang cầm nặng hay nhẹ.** Có clip mẫu thì lấy nhịp theo clip, bảng 5.1 chỉ dùng cho chỗ clip không đo được.

### 5.1 Hồ sơ trọng lượng

Mỗi vũ khí có một hồ sơ trong `src/data/weapon_weight.json`, không viết cứng trong code. "Nặng" ở đây là cảm giác muốn tạo ra, không phải cân thật. Các số là mức khởi đầu, HUY duyệt từng món rồi mới chốt.

| Vũ khí | Nặng (kg) | Trọng tâm | Lấy đà tới trúng (giây) | Khựng khi trúng (giây) | Hông hạ (cm) | Thu thế (giây) |
|---|---|---|---|---|---|---|
| Dao găm | 0,5 | ngay tay cầm | 0,12 đến 0,2 | 0,03 | 0 đến 5 | 0,15 |
| Kiếm | 1,5 | gần tay cầm | 0,25 đến 0,35 | 0,05 | 5 đến 10 | 0,3 |
| Giáo, Thương | 2,5 | giữa cán | 0,3 đến 0,45 | 0,06 | 10 đến 20 | 0,4 |
| Đại đao | 5 | gần lưỡi | 0,45 đến 0,6 | 0,08 | 20 đến 30 | 0,6 |
| Rìu, nhịp 1 và 2 | 8 | ở đầu rìu | 0,45 đến 0,6 | 0,08 | 15 đến 25 | nối thẳng sang nhịp sau |
| Rìu, đòn kết | 8 | ở đầu rìu | 1,0 đến 1,2 | 0,1 | 30 đến 40 | 0,8 trở lên |
| Côn, Gậy sắt | 6 | giữa hoặc đầu nặng | 0,45 đến 0,6 | 0,08 | 15 đến 25 | 0,6 |
| Roi sắt | 3 | chia đều theo thân roi | 0,35 đến 0,5 | 0,04 | 5 đến 10 | 0,5 |
| Khiên | 4 | sát cẳng tay | 0,25 đến 0,35 | 0,08 | 10 đến 15 | 0,4 |

Vũ khí bắn xa không có cú chạm, nên sức nặng thể hiện ở chỗ khác:
- **Nỏ (4 kg):** hai tay đỡ, thân hơi ngửa để cân, bắn xong giật lùi vai và ngực.
- **Cung (1 kg):** nhẹ khi cầm, nặng khi kéo. Lưng và vai căng dần, tay kéo chậm lại ở cuối, buông ra thì bật.
- **Gậy thần (2 kg):** chống hoặc tựa khi nghỉ, vung thì thân đưa theo.
- **Phi châm, phi luân, quạt, chuỗi hạt, ngọc:** gần như không nặng. Dùng tốc độ và cổ tay trong giới hạn khớp, không làm dáng gồng.

### 5.2 Quán tính

- **Khó nhúc nhích, khó dừng, khó đổi hướng.** Vũ khí càng nặng và trọng tâm càng xa tay thì tăng tốc càng chậm.
- **Không đổi hướng tức thời.** Thời gian tối thiểu để đầu vũ khí đảo chiều: dao 0,05 giây, kiếm 0,08, giáo 0,12, đại đao và côn 0,2, rìu 0,25.
- **Người đi trước, vũ khí theo sau.** Tay căng ra rồi vũ khí nặng mới bắt đầu chuyển động. Đầu rìu trễ hơn hông khoảng 0,08 đến 0,15 giây lúc khởi động.
- **Đường đi của đầu vũ khí là cung tròn liền mạch**, không gấp khúc.
- **Tận dụng đà:** nhịp 2 của vũ khí nặng nối vào đà của nhịp 1, vòng tiếp chứ không dừng lại rồi vung mới.

### 5.3 Trọng lực

- Nhấc lên phải chậm và tốn sức: gối và hông đẩy lên trước, tay kéo theo sau. Không nhấc rìu chỉ bằng tay.
- Bổ xuống nhanh dần. Đầu rìu lúc bổ nhanh gấp ít nhất 4 lần lúc nhấc, tốc độ cao nhất nằm ngay trước lúc trúng.
- Lên tới đỉnh thì chậm lại, treo 0,1 đến 0,2 giây rồi mới rơi.
- Không giữ vũ khí nặng nằm ngang bằng tay duỗi thẳng. Phải tì vào vai, vào hông, hoặc chống xuống đất.

### 5.4 Vũ khí kéo người

- Hông lệch về phía ngược với vũ khí. Rìu càng xa người, hông càng lệch nhiều. Dao găm thì không lệch.
- Vai bên cầm vũ khí nặng thấp hơn vai kia, thân hơi nghiêng để cân.
- **Tay cầm:** vũ khí nặng dùng hai tay. Lúc nhấc thì một tay trượt lên gần đầu vũ khí, lúc bổ thì trượt về gần đuôi cán. Lòng bàn tay vẫn ôm cán theo QUY TẮC VÀNG.
- **Đứng nghỉ:** rìu tì vai hoặc chống đất, người thở và vũ khí nhấp nhô theo.
- **Chạy:** vũ khí nặng nảy trễ hơn bước chân, tay cầm ít vung, thân nghiêng bù. Không đổi tốc độ chạy trong game.

### 5.5 Trúng và trượt phải khác nhau

- **Trúng:** vũ khí dừng hẳn hoặc chậm hẳn, khựng theo bảng 5.1, lực dội ngược lên tay, vai, thân. Rung camera, bụi, tiếng đúng khung chạm.
- **Trượt:** không khựng. Vũ khí nặng văng quá đà, kéo người theo thêm nửa bước rồi mới ghìm lại.
- **Cắm xuống đất:** nằm lại ít nhất 0,3 giây, phải giật mới rút lên được, thân ngửa ra sau khi giật. Kéo về chậm, không được nhẹ bẫng ở đoạn thu thế.

### 5.6 Phụ kiện

Dải vải, tua, dây trên vũ khí và áo đi trễ hơn vũ khí, dừng sau cùng. Cán giáo rung nhẹ khi dừng gấp, cán rìu gần như không cong. Roi sắt thì đầu roi đi sau cùng và nhanh nhất.

### 5.7 Khi đụng tới tốc độ đánh

Làm đúng sức nặng thì rìu sẽ đánh chậm hơn số hiện có trong `combo.json` (trúng sau 0,12 đến 0,17 giây). Không tự đổi cân bằng. Đưa HUY chọn: giữ tốc độ và chấp nhận kém nặng, hoặc đánh chậm lại và tăng sát thương mỗi nhát để sát thương mỗi giây không đổi.

## 6. Quy trình bắt buộc

Làm từng đòn một. Không làm cả chuỗi trước khi đòn đầu được duyệt.

1. Gửi HUY bảng mốc của clip mẫu (mục 1).
2. Dựng một đòn, chưa làm VFX.
3. Chạy `tools/audit_anatomy.mjs`. Khớp nào trong mục 2 mà công cụ chưa đo thì bổ sung phép đo, không bỏ qua, không nới ngưỡng cho đạt.
4. Tự xem lại từng khung ở 3 góc: trước, bên, và góc camera trong game. Thử thêm một lần **ẩn vũ khí đi**: nhìn riêng người mà không đoán được nặng hay nhẹ thì làm lại.
5. Gửi HUY **video clip mẫu đặt cạnh bản dựng, khớp thời điểm trúng**, có bản tốc độ thật và bản chậm.
6. HUY duyệt rồi mới làm VFX, âm thanh và đòn tiếp theo.

**Giới hạn công sức:** sửa 2 lần mà HUY vẫn chê thì DỪNG. Nói rõ còn thiếu gì, đưa 2 đến 3 cách, chờ HUY chọn. Không tự làm lần thứ 3 theo cách cũ.

## 7. Báo cáo khi gửi duyệt

- Video ghép ở mục 6.
- Bảng số đo: góc lớn nhất của từng khớp, ở khung nào, so với mức tối đa.
- Độ lệch so với clip: thời điểm lấy đà, trúng, thu thế, tính bằng giây.
- Thời điểm đạt tốc độ cao nhất của hông, ngực, bắp tay, bàn tay, đầu vũ khí.
- Sức nặng: tốc độ đầu vũ khí lúc nhấc, lúc đánh, ngay sau khi trúng, thời gian đảo chiều, hông hạ và hông lệch bao nhiêu cm, so với hồ sơ ở mục 5.1.
- Chân trụ trượt bao nhiêu cm.
- Chỗ nào đoán, chỗ nào chưa đạt.

**Đo đạt hết KHÔNG có nghĩa là đẹp.** Số đo chỉ chứng minh dáng không sai. Không được viết "giống 100 phần trăm" hay "đã đạt" khi HUY chưa duyệt bằng mắt.

## 8. Cấm

- Báo xong khi chưa có video so sánh.
- Nới ngưỡng hoặc bỏ khung hình khỏi bài đo để được PASS.
- Cắt đoạn lấy đà cho đòn nhanh hơn. Muốn nhanh thì tăng tốc cả đoạn.
- Che động tác xấu bằng VFX, rung camera hay nhòe chuyển động.
- Dùng chung một nhịp hoặc một động tác cho hai món nặng nhẹ khác nhau.
- Sửa động tác đã được HUY duyệt khi không được yêu cầu.

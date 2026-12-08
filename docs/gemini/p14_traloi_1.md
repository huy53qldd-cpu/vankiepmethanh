# Phiên 14 – Gemini trả lời (lửa đèn trụ biểu)

Cuộc trò chuyện: https://gemini.google.com/app/75b3f75b01726e5e

**Mô hình: Gemini 4 Neon.** 2 lượt góp ý (`p14_gopy_1.md`, `p14_gopy_2.md`). Các file khớp checksum với trang. HUY duyệt 2026-12-08.

- File: `src/vfx/effects/lua_den.js`, `src/vfx/shaders/lua_den_shader.js`. Thời gian ở `vfx_timing.json`: 400 / 1000 / 600 ms, DUY TRÌ.
- Lượt 1: lưỡi lửa cong như cánh hoa, màu hồng da. Lượt 2: đúng màu nhưng quá cao, cứng. Lượt 3: đạt.
- Một tấm lửa quay về camera, gốc ở góc trước ô đèn, kéo độ sâu 0,6 m về phía camera để mái trụ không che.
- Mỗi ngọn: Thấp 2 lượt vẽ, 3 tàn lửa; Trung 3 và 6; Cao 3 và 12.
- Đo máy không có card đồ họa, phòng mẫu mức Trung, 1024 x 576, đang chạy nhiều việc khác: không lửa 78,9 ms, có 5 ngọn 79,9 ms (150 cặp khung hình xen kẽ). Chưa đo trên iPhone.
- Ảnh: `docs/anh-chup/2.5e_lua_den*.jpg`. Ảnh trong phòng mẫu bật tạm trên trang, đã ẩn khối sáng tạm trong ô đèn.

## Cách gọi

    const h = vfx.play('lua_den', { element: 'hoa', origin: new THREE.Vector3(x, 1.9, z), radius: 0.18, range: 0.36 });
    vfx.release(h); // tắt dần trong 0,6 giây
    vfx.stop(h);    // tắt ngay, dùng khi trụ ở quá xa

- origin: tâm đáy ô đèn. radius: nửa bề rộng ô đèn. range: chiều cao ô đèn. Trụ thật khác cỡ thì chỉ đổi 3 số này.
- Khi gắn, bỏ khối sáng tạm (hộp 0,36 m) trong `FireDecor.js`.
- Trong map nhiều trụ: chỉ bật ngọn gần nhân vật (như `NearVfx.js`).
- Đổi mức đồ họa thì tắt rồi bật lại mới đổi số lớp.

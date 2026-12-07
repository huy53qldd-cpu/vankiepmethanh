Chạy thử trong game: đẹp, đúng hướng chém, gần đạt. Sửa 3 điểm, giữ nguyên mọi thứ khác (không đổi chỗ khác, không đổi comment khác):

1. tt_dk_attack: khi mặt phẳng chém nghiêng gần song song với tia nhìn, vệt co lại rất mảnh (ví dụ direction = (0.707, 0, -0.707), swing = 1). Hãy giảm độ nghiêng theo hướng: const edgeOn = Math.max(0, -dirSign * Math.sin(Math.PI / 4 - yaw)); const mainTilt = THREE.MathUtils.lerp(-0.62, -0.28, edgeOn); và tilt của rimArc = mainTilt + 0.04.
2. tt_dk_attack3: tia lóe tụ lực quá to, gần bằng cả nhân vật. Giảm scale còn khoảng 60% (0.14 + ease * 0.62 lúc charge, 0.76 lúc burst).
3. tt_dk_attack3: dispose() phải gọi thêm qiMesh.dispose() sau qiMesh.removeFromParent(), để giải phóng buffer instance riêng của lần phát (không ảnh hưởng geometry / material dùng chung).

Gửi lại ĐẦY ĐỦ 2 file, mỗi file một khối code, dòng đầu là đường dẫn. Vẫn không dùng backtick.

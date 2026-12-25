// Cảnh ánh sáng sau lưng từng Thiên Thần Binh (GLSL). Mỗi đoạn nhận p (tọa độ -1..1), r, g (góc), t (giây);
// ghi o (ánh sáng cộng thêm) và toi (0..1, che cảnh phía sau). Lấy ý từ tranh HUY đã duyệt của từng món.
export const NEN = {
  // Đồ Thần Kích: nhật thực, vành lửa và sét đỏ
  nhatThuc: /* glsl */ `
    float d = r - 0.4;
    float lua = fbm(huong * 2.6 + vec2(0.0, 0.0) + r * 3.0 - t * 0.5);
    float ngoai = smoothstep(-0.01, 0.01, d);
    toi = max(1.0 - ngoai, 0.75 * smoothstep(1.0, 0.4, r)) * 0.96;
    o += mix(vec3(1.0, 0.16, 0.03), vec3(1.0, 0.72, 0.3), exp(-d * 9.0)) * exp(-max(d, 0.0) * 5.5) * pow(lua * 1.5, 2.0) * 1.5 * ngoai;
    o += vec3(1.0, 0.88, 0.62) * exp(-abs(d) * 55.0) * 1.3;
    o += vec3(1.0, 0.6, 0.2) * pow(nhieu(huong * 7.0 + 3.0 + t * 0.15), 5.0) * exp(-max(d, 0.0) * 2.4) * ngoai * 1.6;
    o += vec3(1.0, 0.12, 0.06) * (tiaSet(p, 0.9, 1.0) + tiaSet(p, -0.8, 2.0) + tiaSet(p, 3.7, 3.0)) * ngoai * 1.6;`,
  // Tản Viên Phủ: chỉ có những dòng dung nham chảy, không nền đen, không viền tròn (HUY 2026-12-24)
  dungNham: /* glsl */ `
    vec2 q = p * 4.2 + (vec2(nhieu(p * 5.0), nhieu(p * 5.0 + 9.0)) - 0.5) * 0.9;
    vec2 n = floor(q), f = fract(q);
    float a = 9.0, b = 9.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec2 k = vec2(float(i), float(j));
      float l = length(k + vec2(bam(n + k), bam(n + k + 17.0)) - f);
      if (l < a) { b = a; a = l; } else if (l < b) b = l;
    }
    float khe = b - a;
    // Chỗ có chỗ không, nhạt dần ra ngoài nên không thành hình tròn
    float dam = smoothstep(0.36, 0.62, fbm(p * 2.3 + 3.0) + 0.24 * (1.0 - r)) * smoothstep(1.0, 0.15, r);
    float chay = 0.45 + 1.1 * pow(nhieu(q * 1.6 + vec2(0.0, t * 0.7)), 2.0) + 0.5 * exp(-pow((r - fract(t * 0.2) * 1.2) / 0.16, 2.0));
    o += (vec3(1.0, 0.82, 0.38) * exp(-khe * 26.0) * 1.1 + vec3(1.0, 0.2, 0.01) * exp(-khe * 6.5) * 0.95) * dam * chay;`,
  // Nghịch Lân: vảy rồng xếp lớp cháy đỏ ở mép, sao lửa tóe ra chỗ hai lưỡi chạm nhau
  vayRong: /* glsl */ `
    float vay = 0.0, mepVay = 0.0;
    vec2 q = p * vec2(6.5, 9.5);
    for (int i = 1; i >= 0; i--) {
      float h = floor(q.y) + float(i);
      vec2 c = vec2(fract(q.x + mod(h, 2.0) * 0.5) - 0.5, (q.y - h) * 0.72);
      float l = length(c * vec2(1.0, 0.8) - vec2(0.0, 0.05));
      float trong_ = smoothstep(0.56, 0.54, l);
      mepVay = mix(mepVay, smoothstep(0.4, 0.55, l), trong_);
      vay = mix(vay, 1.0 - l, trong_);
    }
    float mep = smoothstep(1.0, 0.55, r);
    float song = pow(0.5 + 0.5 * sin(r * 11.0 - t * 2.2), 3.0);
    toi = mep * 0.9;
    o += vec3(0.02, 0.13, 0.12) * vay * mep + vec3(1.0, 0.13, 0.05) * mepVay * mep * (0.22 + 0.85 * song) * smoothstep(1.0, 0.2, r);
    float tia = pow(abs(cos(g * 2.0)), 90.0) * exp(-r * 2.6) + pow(abs(cos(g * 2.0 + 1.5708)), 60.0) * exp(-r * 5.0);
    o += vec3(1.0, 0.45, 0.18) * tia * (1.0 + 0.2 * sin(t * 5.0)) + vec3(1.0, 0.75, 0.5) * exp(-r * 11.0) * 1.4 + vec3(1.0, 0.2, 0.08) * exp(-r * 3.6) * 0.5;`,
  // Hồng Bàng Cung: mặt trời của buổi dựng nước, lửa bốc quanh vành
  matTroi: /* glsl */ `
    float R = 0.54, d = r - R;
    float hat = fbm(p * 5.0 + vec2(t * 0.06, -t * 0.12));
    float lua = fbm(vec2(p.x * 5.0, p.y * 3.4 - t * 1.0) + 4.0);
    float trong_ = smoothstep(0.012, -0.012, d);
    toi = max(trong_, smoothstep(1.0, 0.45, r)) * 0.9;
    o += trong_ * mix(vec3(0.5, 0.05, 0.0), vec3(1.0, 0.42, 0.06), hat * 1.2) * (0.35 + 0.65 * smoothstep(0.0, R, r));
    o += vec3(1.0, 0.8, 0.4) * exp(-abs(d) * 42.0) * 1.1;
    o += (1.0 - trong_) * mix(vec3(1.0, 0.1, 0.0), vec3(1.0, 0.6, 0.16), exp(-d * 8.0)) * exp(-d * 4.2) * pow(lua * 1.55, 2.6) * (1.0 + p.y * 0.8) * 1.5;`,
  // Táng Tinh Châm: tinh vân tím quanh hố chôn sao
  tinhVan: /* glsl */ `
    float x = g + 1.4 * log(r + 0.12) + t * 0.12;
    vec2 q = vec2(cos(x), sin(x)) * r;
    float may = fbm(q * 3.4 + 2.0), may2 = fbm(q * 5.0 - 7.0);
    float mep = smoothstep(1.0, 0.3, r);
    toi = mep * 0.88;
    o += (vec3(0.42, 0.16, 0.95) * pow(may * 1.5, 3.0) + vec3(0.9, 0.3, 0.75) * pow(may2 * 1.4, 4.0) * 0.55) * mep * 0.8;
    o += vec3(0.85, 0.8, 1.0) * saoNho(p * 17.0, t) * mep;`,
  // Thái Sơ: tia sáng của giây đầu tiên, vòng sóng nở ra mãi
  khoiNguyen: /* glsl */ `
    float mep = smoothstep(1.0, 0.3, r);
    float tia = pow(nhieu(huong * 5.0 + t * 0.12), 3.0) + 0.8 * pow(nhieu(huong * 11.0 - t * 0.2), 5.0);
    float n = fract(t * 0.24), n2 = fract(t * 0.24 + 0.5);
    float vong = exp(-pow((r - n) / 0.025, 2.0)) * (1.0 - n) + exp(-pow((r - n2) / 0.025, 2.0)) * (1.0 - n2);
    toi = mep * 0.85;
    o += vec3(1.0, 0.86, 0.56) * tia * mep * 1.5 + vec3(1.0, 0.95, 0.82) * exp(-r * 5.5) * 0.85;
    o += vec3(0.6, 0.72, 1.0) * vong * 0.75 + vec3(0.35, 0.3, 0.9) * pow(fbm(p * 3.0 + t * 0.05) * 1.3, 3.0) * mep * 0.45;`,
  // Thiên Phạt Trượng: mắt bão mở trên đầu trượng, mây cuộn, sét đánh ra
  matBao: /* glsl */ `
    float x = g + 2.3 * log(r + 0.08) + t * 0.55;
    vec2 q = vec2(cos(x), sin(x)) * (0.35 + r);
    float may = fbm(q * 3.0) * 0.65 + 0.35 * fbm(q * 7.0 + 3.0);
    float mep = smoothstep(1.0, 0.45, r + (may - 0.5) * 0.35);
    float loe = step(0.8, bam(vec2(floor(t * 6.0), 4.0)));
    toi = mep * 0.92;
    o += mix(vec3(0.05, 0.08, 0.2), vec3(0.42, 0.5, 0.95), smoothstep(0.35, 0.75, may)) * mep * (0.55 + 0.55 * loe) * smoothstep(0.1, 0.4, r);
    o += vec3(0.55, 0.75, 1.0) * exp(-r * 6.0) * 0.8;
    float s = 0.0;
    for (int i = 0; i < 5; i++) s += tiaSet(p, float(i) * 1.257 + 0.5 + floor(t * 1.3 + float(i) * 0.37) * 0.9, float(i) + 1.0);
    o += vec3(0.72, 0.78, 1.0) * s * 1.5;`,
  // Vô Vi: làn khói sáng nửa vàng nửa tím lặng lẽ tan ra, không có vòng quanh thân (HUY 2026-12-24)
  voVi: /* glsl */ `
    float nua = smoothstep(-0.5, 0.5, p.x * 1.6 + (nhieu(p * 2.0 + t * 0.1) - 0.5) * 1.4);
    float khoi = fbm(vec2(p.x * 2.4, p.y * 2.0 - t * 0.12) + fbm(p * 3.0 + t * 0.07) * 1.5);
    float mo = smoothstep(1.0, 0.0, r);
    toi = mo * 0.7;
    vec3 mau = mix(vec3(0.42, 0.26, 1.0), vec3(1.0, 0.8, 0.44), 1.0 - nua);
    o += mau * pow(khoi * 1.5, 3.0) * mo * 0.75 + mau * mo * mo * 0.3;`,
  // Tinh Hà Phiến: dải ngân hà hai nhánh xoay sau quạt
  nganHa: /* glsl */ `
    vec2 e = vec2(p.x, p.y * 1.35);
    float l = length(e), h = atan(e.y, e.x);
    float x = h + 2.6 * log(l + 0.05) - t * 0.14;
    float nhanh = pow(0.5 + 0.5 * cos(2.0 * x), 2.0);
    float may = fbm(vec2(cos(x), sin(x)) * (1.0 + l * 5.0));
    float mep = smoothstep(1.0, 0.35, l);
    toi = mep * 0.9;
    o += mix(vec3(0.9, 0.86, 1.0), vec3(0.18, 0.4, 1.0), smoothstep(0.05, 0.6, l)) * nhanh * pow(may * 1.6, 2.0) * mep * 0.95;
    o += vec3(1.0, 0.9, 0.75) * exp(-l * 7.0) * 0.7 + vec3(0.32, 0.16, 0.7) * may * mep * 0.3;
    o += vec3(0.9, 0.95, 1.0) * saoNho(p * 19.0, t) * mep * (0.4 + nhanh);`,
  // Nhật Di: trời quang sau đêm dài. Mây tan, luồng sáng thiên thanh dịu, vài sợi khói sáng uốn lững lờ (không thành hình rồng)
  thienThanh: /* glsl */ `
    float mep = smoothstep(1.0, 0.1, r);
    toi = mep * 0.8;
    float may = fbm(p * 2.2 + vec2(t * 0.04, -t * 0.03) + fbm(p * 3.0 + 4.0) * 1.2);
    o += vec3(0.12, 0.3, 0.44) * pow(may * 1.5, 3.0) * mep * 0.7;
    float tia = pow(nhieu(huong * 4.5 + t * 0.05), 3.0) + 0.5 * pow(nhieu(huong * 10.0 - t * 0.07), 4.0);
    o += vec3(0.46, 0.68, 0.8) * tia * mep * smoothstep(0.0, 0.35, r) * 0.85;
    // Sợi khói: ba dải uốn mềm vắt ngang, mỗi dải đậm nhạt từng khúc rồi tan
    for (int i = 0; i < 3; i++) {
      float k = float(i), x = p.x * 0.94 + p.y * 0.34, y = p.y * 0.94 - p.x * 0.34;
      y += 0.16 * sin(x * 4.2 + k * 2.1 + t * 0.35) + 0.07 * sin(x * 9.0 - k * 1.7 - t * 0.5) + (k - 1.0) * 0.2;
      float day = 0.02 + 0.05 * nhieu(vec2(x * 2.5 + k * 5.0, t * 0.15));
      float khuc = smoothstep(0.38, 0.8, nhieu(vec2(x * 2.2 - t * 0.16, k * 7.0 + 2.0)));
      o += vec3(0.72, 0.88, 0.96) * (exp(-abs(y) / day) * 0.5 + exp(-abs(y) / (day * 0.16)) * 0.24) * khuc * mep * smoothstep(1.0, 0.6, abs(x));
    }
    o += vec3(0.42, 0.66, 0.8) * exp(-r * 2.6) * 0.5;
    o *= 1.3 / (1.0 + 0.5 * o.b); // chỗ sáng chồng nhau không bị chói trắng`,
};

// src/vfx/shaders/vet_chem.glsl.js
// Shader GLSL dùng chung cho khối vệt chém hình cung (vet_chem).
// Đã sửa: chuẩn GLSL ES (edge0 < edge1 cho smoothstep), bỏ nhân đôi alpha với AdditiveBlending,
// và tạo dáng lưỡi liềm sáng rõ trên nền đất tối.

export const VET_CHEM_VERTEX = /* glsl */ `
  uniform float uAngleRad;
  uniform float uInnerRadius;
  uniform float uOuterRadius;
  uniform float uSwing;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    // uv.x: 0..1 dọc theo cung chém (0 = điểm bắt đầu, 1 = điểm kết thúc)
    // uv.y: 0..1 theo phương bán kính (0 = mép trong, 1 = mép ngoài lưỡi chém)
    float theta = (uv.x - 0.5) * uAngleRad * uSwing;
    float r = mix(uInnerRadius, uOuterRadius, uv.y);

    // Mặt phẳng XZ, hướng +Z là phía trước nhân vật
    vec3 pos = vec3(sin(theta) * r, 0.0, cos(theta) * r);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const VET_CHEM_FRAGMENT = /* glsl */ `
  precision mediump float;

  uniform float uProgress;     // 0..1 tiến độ quét đầu vệt chém
  uniform float uTrailLength;  // độ dài đuôi chuẩn hóa (0.5..1.0)
  uniform float uOpacity;      // độ mờ tổng (0..1)
  uniform float uTime;         // thời gian chạy (giây) để tạo gợn khí
  uniform float uDetail;       // 0.0 (low) | 1.0 (mid/high) bật vân kiếm khí
  uniform vec3 uCoreColor;     // màu lõi (palette.glow)
  uniform vec3 uEdgeColor;     // màu viền chính (palette.primary)
  uniform vec3 uTrailColor;    // màu đuôi/nền (palette.secondary)

  varying vec2 vUv;

  void main() {
    // Đầu mũi chém quét từ 0 -> ~1.12 để phủ trọn cung ở cuối nhịp burst
    float head = uProgress * (1.0 + uTrailLength * 0.15);
    float distBehind = head - vUv.x;

    if (distBehind < 0.0 || distBehind > uTrailLength) {
      discard;
    }

    // Hệ số dọc cung: 1 tại đầu mũi, giảm mượt về 0 ở cuối đuôi (mũ 0.75 giữ thân cung sáng rõ)
    float along = 1.0 - (distBehind / uTrailLength);
    float headSoft = smoothstep(0.0, 0.04, distBehind);
    float arcMask = pow(along, 0.75) * headSoft;

    // Thuôn nhọn 2 đầu cung (đúng chuẩn GLSL ES: luôn edge0 < edge1)
    float endTaper = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));

    // Dáng lưỡi liềm: mép ngoài sắc, mép trong vát dần về phía đuôi
    float outerEdge = 1.0 - smoothstep(0.88, 1.0, vUv.y);
    float innerStart = mix(0.55, 0.08, along);
    float innerEdge = smoothstep(innerStart, innerStart + 0.35, vUv.y);
    float radialMask = outerEdge * innerEdge;

    // Lõi trắng sáng sắc nét chạy sát sống lưỡi ngoài (vUv.y ~ 0.82)
    float coreBand = exp(-pow((vUv.y - 0.82) * 8.0, 2.0)) * smoothstep(0.10, 0.65, along);

    // Vân kiếm khí nhẹ ở mức mid/high
    float pattern = 1.0;
    if (uDetail > 0.5) {
      float wave1 = sin(vUv.x * 36.0 - uTime * 18.0) * 0.5 + 0.5;
      float wave2 = sin(vUv.y * 20.0 + vUv.x * 12.0) * 0.5 + 0.5;
      float rimNotch = smoothstep(0.30, 0.85, wave1 * 0.65 + wave2 * 0.35);
      pattern = mix(0.85, 1.15, rimNotch);
    }

    // Pha màu: đuôi (secondary) -> viền (primary) -> lõi sáng (glow)
    vec3 col = mix(uTrailColor, uEdgeColor, smoothstep(0.10, 0.70, vUv.y * (0.4 + 0.6 * along)));
    col = mix(col, uCoreColor, clamp(coreBand * 1.25, 0.0, 1.0));

    float bodyAlpha = clamp(arcMask * radialMask * endTaper * pattern, 0.0, 1.0);
    float alpha = clamp((bodyAlpha * 0.85 + coreBand * 0.65 * endTaper) * uOpacity, 0.0, 1.0);

    if (alpha < 0.01) discard;
    // AdditiveBlending (SrcAlpha, One) tự nhân col với alpha, không nhân thêm ở đây
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

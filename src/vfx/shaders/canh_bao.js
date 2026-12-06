// src/vfx/shaders/canh_bao.js
export const CANH_BAO_VERT = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const CANH_BAO_FRAG = /* glsl */ `
precision highp float;

uniform int uShape;        // 0 = tron, 1 = duong, 2 = non
uniform vec3 uColor;       // ctx.warningColor (#b04cff)
uniform float uDim1;       // tron/non: radius (m); duong: halfWidth (m)
uniform float uDim2;       // duong: range (m)
uniform float uAngleRad;   // non: goc non day du (rad)
uniform float uProgress;   // 0.0 -> 1.0 tien do lap day
uniform float uUrgency;    // 0.0 -> 1.0 nhip don gap 20% cuoi
uniform float uFlash;      // 0.0 -> 1.0 chop sang luc burst
uniform float uOpacity;    // 0.0 -> 1.0 do mo tong (dung cho fade)
uniform float uTime;       // thoi gian troi (giay)

varying vec2 vUv;

void main() {
  float sdf = 1.0;
  float curDist = 0.0;
  float maxDist = 1.0;
  float guideMask = 0.0;

  if (uShape == 0) {
    // Hinh tron: quad [-1, 1] x [-1, 1] scale theo (radius, 1, radius)
    vec2 pos = vec2((vUv.x - 0.5) * 2.0 * uDim1, (0.5 - vUv.y) * 2.0 * uDim1);
    float dist = length(pos);
    sdf = dist - uDim1;
    curDist = dist;
    maxDist = max(uDim1, 0.001);

    // Hoa van vong trong manh kieu trong dong Dong Son (khong che mep)
    float midRing = 1.0 - smoothstep(0.0, 0.016, abs(dist - uDim1 * 0.52));
    float ang = atan(pos.y, pos.x);
    float ticks = smoothstep(0.92, 0.99, cos(ang * 12.0))
                * (1.0 - smoothstep(0.0, 0.07, abs(dist - (uDim1 - 0.16))));
    guideMask = max(midRing * 0.45, ticks * 0.65);
  } else if (uShape == 1) {
    // Hinh duong: quad X in [-0.5, 0.5], Z in [0, 1] scale theo (halfWidth * 2, 1, range)
    float halfW = max(uDim1, 0.001);
    float rangeLen = max(uDim2, 0.001);
    float posX = (vUv.x - 0.5) * 2.0 * halfW;
    float posZ = (1.0 - vUv.y) * rangeLen;

    vec2 halfBox = vec2(halfW, rangeLen * 0.5);
    vec2 q = abs(vec2(posX, posZ - halfBox.y)) - halfBox;
    sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);

    curDist = posZ;
    maxDist = rangeLen;

    // Duong truc giua & vach dan huong lao toi
    float centerLine = 1.0 - smoothstep(0.0, 0.014, abs(posX));
    float chevronCoord = abs(posZ - mod(posZ, 1.0) - 0.5 + abs(posX) * 0.55);
    float chevron = (1.0 - smoothstep(0.0, 0.02, chevronCoord)) * step(0.35, posZ);
    guideMask = max(centerLine * 0.4, chevron * 0.45);
  } else {
    // Hinh non: quad [-1, 1] x [-1, 1] scale theo (radius, 1, radius), goc tai (0, 0), huong +Z
    float radius = max(uDim1, 0.001);
    vec2 pos = vec2((vUv.x - 0.5) * 2.0 * radius, (0.5 - vUv.y) * 2.0 * radius);
    vec2 p = vec2(abs(pos.x), pos.y);

    float halfAngle = clamp(uAngleRad * 0.5, 0.02, 3.12);
    vec2 c = vec2(sin(halfAngle), cos(halfAngle));

    float l = length(p) - radius;
    float tProj = clamp(dot(p, c), 0.0, radius);
    float m = length(p - c * tProj);
    float sideSign = sign(p.x * c.y - p.y * c.x);
    sdf = max(l, m * sideSign);

    curDist = length(p);
    maxDist = radius;

    // Vong cung chia tam va truc giua manh
    float midArc = 1.0 - smoothstep(0.0, 0.016, abs(curDist - radius * 0.55));
    float centerRay = 1.0 - smoothstep(0.0, 0.014, abs(pos.x));
    guideMask = max(midArc * 0.45, centerRay * 0.35);
  }

  // Mat na ben trong vung nguy hiem (anti-aliased theo met)
  float insideMask = 1.0 - smoothstep(-0.005, 0.018, sdf);
  float outerHalo = (1.0 - smoothstep(0.0, 0.07, max(sdf, 0.0))) * (1.0 - insideMask);

  if (insideMask <= 0.001 && outerHalo <= 0.001) {
    discard;
  }

  // Tien do lap day tu tam/goc ra ngoai
  float frontDist = uProgress * maxDist;
  float activeFill = smoothstep(0.0, 0.02, uProgress);
  float fillMask = (1.0 - smoothstep(frontDist - 0.025, frontDist + 0.01, curDist))
                 * insideMask * activeFill;

  // Dai song sang dan dau mep lap day
  float distToFront = abs(curDist - frontDist);
  float waveBand = (1.0 - smoothstep(0.0, 0.16, distToFront))
                 * insideMask * activeFill * (1.0 - smoothstep(0.96, 1.0, uProgress));

  // Nhip don gap 20% cuoi: vien day len va nhay nhanh
  float pulse = 0.5 + 0.5 * sin(uTime * 34.0);
  float urgentBoost = uUrgency * (0.45 + 0.55 * pulse);

  // Vien mep ngoai sac net (ranh gioi an toan)
  float distInside = max(-sdf, 0.0);
  float rimCoreWidth = mix(0.085, 0.135, urgentBoost);
  float rimCore = (1.0 - smoothstep(rimCoreWidth - 0.02, rimCoreWidth + 0.01, distInside)) * insideMask;
  float rimInnerGlow = (1.0 - smoothstep(0.08, 0.30, distInside)) * insideMask;

  // Mau tim sam nen giup tach bach tren san da nau am (#6e5a3e)
  vec3 deepViolet = uColor * 0.18;
  vec3 brightRimColor = mix(uColor, vec3(0.97, 0.90, 1.0), 0.58 + 0.28 * urgentBoost);
  vec3 waveColor = mix(uColor, vec3(0.95, 0.86, 1.0), 0.50);
  vec3 burstColor = mix(uColor, vec3(1.0, 0.96, 1.0), 0.80);

  // Tong hop lop mau
  vec3 col = deepViolet;
  float alpha = insideMask * 0.34;

  // Hoa van dan huong nhe ben trong
  col = mix(col, uColor * 1.15, guideMask * insideMask * 0.35);
  alpha = max(alpha, guideMask * insideMask * 0.42);

  // Phan fill tim dam dan len
  col = mix(col, uColor, fillMask * 0.72);
  alpha = mix(alpha, 0.56, fillMask);

  // Song dan dau
  col = mix(col, waveColor, waveBand * 0.85);
  alpha = max(alpha, waveBand * 0.78);

  // Vien trong + vien loi mep ngoai
  col = mix(col, uColor, rimInnerGlow * 0.45);
  alpha = max(alpha, rimInnerGlow * 0.55);

  col = mix(col, brightRimColor, rimCore);
  alpha = max(alpha, rimCore * (0.92 + 0.08 * urgentBoost));

  // Quanh sang mem sat mep ngoai
  col = mix(col, uColor, outerHalo);
  alpha = max(alpha, outerHalo * (0.36 + 0.18 * urgentBoost));

  // Chop sang duy nhat khi vao pha burst (uFlash = 0 neu bi ngat sang fade)
  if (uFlash > 0.001) {
    col = mix(col, burstColor, uFlash * 0.92);
    alpha = max(alpha, insideMask * uFlash * 0.95);
  }

  gl_FragColor = vec4(col, clamp(alpha * uOpacity, 0.0, 1.0));
}
`;

export const HAT_CANH_BAO_VERT = /* glsl */ `
attribute float aAlpha;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vUv = uv;
  vColor = instanceColor;
  vAlpha = aAlpha;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

export const HAT_CANH_BAO_FRAG = /* glsl */ `
precision highp float;

varying vec2 vUv;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  // Hat tia tim hinh thoi sac net, khong khoi mo
  float diamond = abs(p.x) * 1.35 + abs(p.y) * 0.85;
  float core = 1.0 - smoothstep(0.0, 0.42, diamond);
  float glow = 1.0 - smoothstep(0.25, 0.95, diamond);

  float alpha = (core * 0.95 + glow * 0.40) * vAlpha;
  if (alpha <= 0.01) {
    discard;
  }

  vec3 col = mix(vColor, vec3(1.0, 0.96, 1.0), core * 0.65);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;

// src/vfx/shaders/mui_ten_shader.js
// Shader cho mui ten cung go: than ten, quang dau ten, vet sang duoi, hat sang

export const MUI_TEN_THAN_VERT = [
  'attribute float aGlow;',
  'varying vec3 vColor;',
  'varying vec3 vWorldNormal;',
  'varying float vGlow;',
  'void main() {',
  '  vColor = color;',
  '  vGlow = aGlow;',
  '  vWorldNormal = normalize(mat3(modelMatrix) * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const MUI_TEN_THAN_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uTipCharge;',
  'uniform float uAlpha;',
  'varying vec3 vColor;',
  'varying vec3 vWorldNormal;',
  'varying float vGlow;',
  'void main() {',
  '  vec3 n = normalize(vWorldNormal);',
  '  vec3 lightDir = normalize(vec3(0.41, 0.82, 0.41));',
  '  float ndl = dot(n, lightDir) * 0.5 + 0.5;',
  '  float shade = mix(0.55, 1.05, ndl);',
  '  vec3 bodyCol = vColor * shade;',
  '  vec3 tipCol = mix(bodyCol, mix(uPrimary, uGlow, 0.45), uTipCharge * 0.85);',
  '  tipCol += uGlow * (0.28 * uTipCharge);',
  '  vec3 finalCol = mix(bodyCol, tipCol, vGlow);',
  '  gl_FragColor = vec4(finalCol, uAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const MUI_TEN_QUANG_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const MUI_TEN_QUANG_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv * 2.0 - 1.0;',
  '  float d = length(p);',
  '  float outer = 1.0 - smoothstep(0.05, 1.0, d);',
  '  float core = 1.0 - smoothstep(0.0, 0.45, d);',
  '  float alpha = (outer * outer * 0.55 + core * core * 0.45) * uOpacity;',
  '  if (alpha < 0.005) discard;',
  '  vec3 col = mix(uPrimary, uGlow, core);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const MUI_TEN_VET_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const MUI_TEN_VET_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'uniform float uTailRatio;',
  'varying vec2 vUv;',
  'void main() {',
  '  // vUv.x: 0 o dau ten, uTailRatio o sau long vu, 1 o cuoi vet',
  '  // vUv.y: 0..1 ngang dai',
  '  float along = vUv.x;',
  '  float tr = clamp(uTailRatio, 0.05, 0.98);',
  '  float tailT = clamp((along - tr) / max(1.0 - tr, 0.001), 0.0, 1.0);',
  '  float halfWidth = mix(0.5, 0.02, tailT);',
  '  float distCenter = abs(vUv.y - 0.5) / max(halfWidth, 0.001);',
  '  float crossMask = 1.0 - smoothstep(0.15, 1.0, distCenter);',
  '  float coreMask = 1.0 - smoothstep(0.0, 0.36, distCenter);',
  '  // Doan doc than ten chi la vien sang nhe de than ten ro',
  '  float headIn = smoothstep(0.0, 0.08, along);',
  '  float bodyRim = smoothstep(0.25, 0.85, distCenter) * (1.0 - smoothstep(0.85, 1.0, distCenter));',
  '  float bodyAlpha = (crossMask * 0.16 + bodyRim * 0.24) * headIn;',
  '  // Doan sau long vu sang nhat ngay sau duoi roi mo va nhon dan',
  '  float tailFade = 1.0 - smoothstep(0.04, 1.0, tailT);',
  '  float tailAlpha = crossMask * tailFade * tailFade;',
  '  float behindMask = smoothstep(max(0.0, tr - 0.04), min(1.0, tr + 0.04), along);',
  '  float shimmer = 0.90 + 0.10 * sin(along * 16.0 - uTime * 24.0);',
  '  float alpha = mix(bodyAlpha, tailAlpha, behindMask) * shimmer * uOpacity;',
  '  if (alpha < 0.005) discard;',
  '  float glowMix = coreMask * behindMask * (1.0 - tailT * 0.55);',
  '  vec3 col = mix(uPrimary, uGlow, glowMix);',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const MUI_TEN_HAT_VERT = [
  'attribute float aSize;',
  'attribute float aAlpha;',
  'uniform float uPixelRatio;',
  'varying float vAlpha;',
  'void main() {',
  '  vAlpha = aAlpha;',
  '  if (aAlpha <= 0.005 || aSize <= 0.005) {',
  '    gl_PointSize = 0.0;',
  '    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);',
  '    return;',
  '  }',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  float cssSize = clamp(aSize * (14.5 / max(-mvPos.z, 1.0)), 0.0, 6.0);',
  '  gl_PointSize = cssSize * uPixelRatio;',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const MUI_TEN_HAT_FRAG = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uGlow;',
  'varying float vAlpha;',
  'void main() {',
  '  if (vAlpha <= 0.005) discard;',
  '  vec2 p = gl_PointCoord * 2.0 - 1.0;',
  '  float d = length(p);',
  '  float mask = 1.0 - smoothstep(0.1, 1.0, d);',
  '  float core = 1.0 - smoothstep(0.0, 0.45, d);',
  '  vec3 col = mix(uPrimary, uGlow, core);',
  '  gl_FragColor = vec4(col, mask * mask * vAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

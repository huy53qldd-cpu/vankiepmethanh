// src/vfx/shaders/tinh_anh_shaders.js
// Shader dung chung cho khi_than va 4 hao quang tinh anh

export const KHI_THAN_VERT = [
  'attribute float aAlpha;',
  'attribute float aSeed;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vSeed;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  vSeed = aSeed;',
  '  vec3 center = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);',
  '  float sx = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));',
  '  float sy = length(vec3(instanceMatrix[1][0], instanceMatrix[1][1], instanceMatrix[1][2]));',
  '  vec3 camRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);',
  '  vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);',
  '  vec3 worldPos = center + camRight * (position.x * sx) + camUp * (position.y * sy);',
  '  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);',
  '}'
].join('\n');

export const KHI_THAN_SMOKE_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vSeed;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float ang = vSeed * 6.28318 + uTime * 0.45;',
  '  float c = cos(ang);',
  '  float s = sin(ang);',
  '  vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);',
  '  float wisp = 0.08 * sin(rp.x * 9.0 + vSeed * 12.0) * cos(rp.y * 9.0 - uTime * 1.4);',
  '  float r = length(p) + wisp;',
  '  float soft = 1.0 - smoothstep(0.14, 0.48, r);',
  '  float core = 1.0 - smoothstep(0.0, 0.28, r);',
  '  vec3 col = mix(uColor, uCoreColor, core * 0.72);',
  '  float alpha = soft * vAlpha * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const KHI_THAN_GLOW_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'varying float vSeed;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float r = length(p);',
  '  float halo = 1.0 - smoothstep(0.06, 0.48, r);',
  '  float core = 1.0 - smoothstep(0.0, 0.22, r);',
  '  vec3 col = mix(uColor, uCoreColor, core);',
  '  float alpha = halo * halo * vAlpha * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const AURA_FLAME_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const AURA_FLAME_FRAG = [
  'uniform vec3 uOuterColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uSeed;',
  'varying vec2 vUv;',
  'void main() {',
  '  float x = vUv.x - 0.5;',
  '  float y = vUv.y;',
  '  float sway = 0.09 * sin(y * 7.5 - uTime * 3.8 + uSeed * 6.28) + 0.05 * cos(y * 13.0 - uTime * 5.6);',
  '  float dx = abs(x + sway * (0.3 + y * 0.7));',
  '  float n1 = sin((vUv.x * 11.0 + uSeed * 4.0) + sin(y * 6.0 - uTime * 3.2)) * 0.5 + 0.5;',
  '  float n2 = cos((vUv.x * 19.0 - uTime * 1.3) - y * 9.5 + uTime * 4.7) * 0.5 + 0.5;',
  '  float wisps = n1 * 0.6 + n2 * 0.4;',
  '  float widthLimit = mix(0.46, 0.16, y);',
  '  float sideMask = 1.0 - smoothstep(widthLimit * 0.25, widthLimit, dx);',
  '  float botFade = smoothstep(0.0, 0.18, y);',
  '  float topCut = 1.0 - smoothstep(0.42 + wisps * 0.46, 0.98, y);',
  '  float mask = sideMask * botFade * topCut * (0.55 + 0.45 * wisps);',
  '  float coreMask = (1.0 - smoothstep(0.0, widthLimit * 0.48, dx)) * (1.0 - smoothstep(0.15, 0.72, y));',
  '  vec3 col = mix(uOuterColor, uCoreColor, clamp(coreMask + wisps * 0.35, 0.0, 1.0));',
  '  float alpha = mask * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const EYE_GLOW_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const EYE_GLOW_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'uniform float uPulse;',
  'varying vec2 vUv;',
  'void main() {',
  '  vec2 p = vUv - 0.5;',
  '  float r = length(p);',
  '  float halo = 1.0 - smoothstep(0.08, 0.48, r);',
  '  float core = 1.0 - smoothstep(0.0, 0.18, r);',
  '  float streak = (1.0 - smoothstep(0.0, 0.09, abs(p.y))) * (1.0 - smoothstep(0.05, 0.48, abs(p.x)));',
  '  float mask = clamp(halo * halo + streak * 0.55, 0.0, 1.0);',
  '  vec3 col = mix(uColor, uCoreColor, clamp(core + streak * 0.3, 0.0, 1.0));',
  '  float alpha = mask * uOpacity * (0.85 + 0.15 * uPulse);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const SPIKE_VERT = [
  'attribute float aPhase;',
  'varying float vY;',
  'varying float vPhase;',
  'varying vec3 vNormalWorld;',
  'varying vec3 vNormalView;',
  'void main() {',
  '  vY = clamp(position.y, 0.0, 1.0);',
  '  vPhase = aPhase;',
  '  mat3 instRot = mat3(instanceMatrix);',
  '  vNormalWorld = normalize(instRot * normal);',
  '  vNormalView = normalize(normalMatrix * instRot * normal);',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const SPIKE_FRAG = [
  'uniform vec3 uDarkColor;',
  'uniform vec3 uMidColor;',
  'uniform vec3 uLightColor;',
  'uniform vec3 uFlashColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uFlash;',
  'varying float vY;',
  'varying float vPhase;',
  'varying vec3 vNormalWorld;',
  'varying vec3 vNormalView;',
  'void main() {',
  '  vec3 lightDir = normalize(vec3(0.45, 0.82, 0.35));',
  '  float ndl = dot(normalize(vNormalWorld), lightDir) * 0.5 + 0.5;',
  '  float facet = smoothstep(0.25, 0.85, ndl);',
  '  float rim = pow(1.0 - clamp(abs(normalize(vNormalView).z), 0.0, 1.0), 2.0);',
  '  float sweepPos = fract(uTime * 0.38 + vPhase);',
  '  float sweep = 1.0 - smoothstep(0.0, 0.2, abs(vY - sweepPos));',
  '  vec3 steel = mix(uDarkColor, uMidColor, facet);',
  '  steel = mix(steel, uLightColor, smoothstep(0.45, 0.98, vY) * 0.72 + facet * 0.28);',
  '  steel += uLightColor * (sweep * 0.45 + rim * 0.35);',
  '  vec3 col = mix(steel, uFlashColor, uFlash * 0.88);',
  '  float baseFade = smoothstep(0.0, 0.16, vY);',
  '  float alpha = mix(0.55, 0.96, baseFade) * uOpacity;',
  '  alpha = clamp(alpha + uFlash * 0.18, 0.0, 1.0);',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const SHELL_GLOW_VERT = [
  'varying vec3 vNormalView;',
  'varying vec3 vViewPos;',
  'void main() {',
  '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
  '  vViewPos = -mvPos.xyz;',
  '  vNormalView = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

export const SHELL_GLOW_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uRimColor;',
  'uniform float uOpacity;',
  'varying vec3 vNormalView;',
  'varying vec3 vViewPos;',
  'void main() {',
  '  float ndotv = clamp(abs(dot(normalize(vNormalView), normalize(vViewPos))), 0.0, 1.0);',
  '  float rim = pow(1.0 - ndotv, 1.8);',
  '  vec3 col = mix(uColor, uRimColor, rim);',
  '  float alpha = mix(0.14, 0.85, rim) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const RIBBON_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const RIBBON_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uOpacity;',
  'uniform float uTime;',
  'uniform float uHeadBoost;',
  'varying vec2 vUv;',
  'void main() {',
  '  float dist = abs(vUv.y - 0.5);',
  '  float body = 1.0 - smoothstep(0.18, 0.5, dist);',
  '  float core = 1.0 - smoothstep(0.0, 0.24, dist);',
  '  float edge = smoothstep(0.26, 0.38, dist) * (1.0 - smoothstep(0.38, 0.5, dist));',
  '  float along = smoothstep(0.0, 0.55, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));',
  '  float shimmer = 0.88 + 0.12 * sin(vUv.x * 14.0 - uTime * 5.2);',
  '  float head = smoothstep(0.62, 0.94, vUv.x) * uHeadBoost;',
  '  vec3 col = mix(uColor, uCoreColor, clamp(core * 0.75 + edge * 0.65 + head, 0.0, 1.0));',
  '  float alpha = clamp(body + edge * 0.4, 0.0, 1.0) * along * shimmer * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const BOX_CLONE_VERT = [
  'varying vec3 vLocalPos;',
  'varying vec2 vUv;',
  'void main() {',
  '  vLocalPos = position;',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const BOX_CLONE_DEPTH_FRAG = [
  'void main() {',
  '  gl_FragColor = vec4(0.0);',
  '}'
].join('\n');

export const BOX_CLONE_FRAG = [
  'uniform vec3 uBaseColor;',
  'uniform vec3 uTopColor;',
  'uniform vec3 uEdgeColor;',
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uFlash;',
  'varying vec3 vLocalPos;',
  'varying vec2 vUv;',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
  'float valueNoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  f = f * f * (3.0 - 2.0 * f);',
  '  float a = hash21(i);',
  '  float b = hash21(i + vec2(1.0, 0.0));',
  '  float c = hash21(i + vec2(0.0, 1.0));',
  '  float d = hash21(i + vec2(1.0, 1.0));',
  '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
  '}',
  'void main() {',
  '  float h = clamp(vLocalPos.y / 1.65, 0.0, 1.0);',
  '  vec2 nUv = vec2(vLocalPos.x * 2.2 + vLocalPos.z * 1.6, vLocalPos.y * 2.6 - uTime * 1.15);',
  '  float n1 = valueNoise(nUv);',
  '  float n2 = valueNoise(nUv * 2.1 + vec2(3.7, -uTime * 0.7));',
  '  float smoke = n1 * 0.65 + n2 * 0.35;',
  '  float bandCoord = vLocalPos.y * 9.0 - uTime * 2.4;',
  '  float glitch = smoothstep(0.76, 0.94, valueNoise(vec2(floor(bandCoord), floor(uTime * 6.0)))) * 0.12;',
  '  float ex = min(vUv.x, 1.0 - vUv.x);',
  '  float ey = min(vUv.y, 1.0 - vUv.y);',
  '  float dEdge = min(ex, ey);',
  '  float thinEdge = 1.0 - smoothstep(0.008, 0.04, dEdge);',
  '  vec3 bodyCol = mix(uBaseColor, uTopColor, smoothstep(0.12, 0.95, h) * 0.8 + smoke * 0.2);',
  '  vec3 col = mix(bodyCol, uEdgeColor, clamp(thinEdge * 0.75 + glitch + uFlash * 0.5, 0.0, 1.0));',
  '  float topAlpha = mix(0.42, 0.55, smoke);',
  '  float bodyAlpha = mix(0.12, topAlpha, smoothstep(0.04, 0.72, h));',
  '  float alpha = mix(bodyAlpha, 0.6, thinEdge * 0.85) + glitch * 0.25 + uFlash * 0.2;',
  '  alpha = clamp(alpha, 0.0, 0.95) * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

export const SPLIT_SLASH_VERT = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

export const SPLIT_SLASH_FRAG = [
  'uniform vec3 uColor;',
  'uniform vec3 uCoreColor;',
  'uniform float uProgress;',
  'uniform float uOpacity;',
  'varying vec2 vUv;',
  'void main() {',
  '  float xDist = abs(vUv.x - 0.5);',
  '  float blade = 1.0 - smoothstep(0.03, 0.38, xDist);',
  '  float core = 1.0 - smoothstep(0.0, 0.14, xDist);',
  '  float topY = 1.0 - uProgress;',
  '  float cutMask = smoothstep(topY - 0.16, topY + 0.06, vUv.y);',
  '  float endFade = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));',
  '  vec3 col = mix(uColor, uCoreColor, core);',
  '  float alpha = blade * cutMask * endFade * uOpacity;',
  '  if (alpha < 0.01) discard;',
  '  gl_FragColor = vec4(col, alpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

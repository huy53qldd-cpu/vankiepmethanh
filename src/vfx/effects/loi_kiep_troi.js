import * as THREE from 'three';
import renderCfg from '../../data/render.json';
import { CAMERA_YAW } from './_khoi/camera_facing.js';

// Thong so camera thuc te cua CameraRig (render.json: yaw = 45 deg, pitch = 36 deg, distance = 15.1 m, lookUpY = 1.05 m, fov = 42 deg):
// CameraRig dat camera tai lookPoint + offset - (0, lookUpY, 0), nen tia quang hoc CAM_FWD huong tu camera toi lookPoint
// co chieu dai thuc CAM_DIST ~ 14.51 m va goc chuc thuc ~ 32.66 deg.
var _cfgCam = (renderCfg && renderCfg.camera) || {};
var _rawDist = typeof _cfgCam.distance === 'number' ? _cfgCam.distance : 15.1;
var _rawPitch = ((typeof _cfgCam.pitch === 'number' ? _cfgCam.pitch : 36.0) * Math.PI) / 180.0;
var _lookUpY = typeof _cfgCam.lookUpY === 'number' ? _cfgCam.lookUpY : 1.05;
var _offH = Math.cos(_rawPitch) * _rawDist;
var _offY = Math.sin(_rawPitch) * _rawDist - _lookUpY;
var CAM_DIST = Math.hypot(_offH, _offY);
var EFF_PITCH = Math.atan2(_offY, _offH);
var CAM_FOV_RAD = ((typeof _cfgCam.fov === 'number' ? _cfgCam.fov : 42.0) * Math.PI) / 180.0;
var TAN_HALF_FOV = Math.tan(CAM_FOV_RAD * 0.5);
var CAM_ASPECT = 16.0 / 9.0;

// He co so truc giao cua tia quang hoc camera (tinh 1 lan o cap module):
var COS_P = Math.cos(EFF_PITCH);
var SIN_P = Math.sin(EFF_PITCH);
var COS_Y = Math.cos(CAMERA_YAW);
var SIN_Y = Math.sin(CAMERA_YAW);

var CAM_FWD = new THREE.Vector3(-COS_P * SIN_Y, -SIN_P, -COS_P * COS_Y);
var CAM_RIGHT = new THREE.Vector3(COS_Y, 0.0, -SIN_Y);
var CAM_UP = new THREE.Vector3(-SIN_P * SIN_Y, COS_P, -SIN_P * COS_Y);
var CAM_FACE_BASIS = new THREE.Matrix4().makeBasis(CAM_RIGHT, CAM_UP, CAM_FWD.clone().negate());
var CAM_FACE_QUAT = new THREE.Quaternion().setFromRotationMatrix(CAM_FACE_BASIS);
var INV_CAM_FACE_QUAT = CAM_FACE_QUAT.clone().invert();

// Cong thuc chieu nguoc tu NDC (u, v) o chieu sau view-space zc (tinh tu camera):
// P_local(u, v, zc) = (zc - D) * F
//                   + (u * zc * aspect * tan(fov/2)) * R
//                   + (v * zc * tan(fov/2)) * U
// Voi C_local = -D * F = (+5.881, +11.878, +5.881) m.
function ndcToLocal(u, v, zc, out) {
  var dF = zc - CAM_DIST;
  var dR = u * zc * CAM_ASPECT * TAN_HALF_FOV;
  var dU = v * zc * TAN_HALF_FOV;
  out.set(
    dF * CAM_FWD.x + dR * CAM_RIGHT.x + dU * CAM_UP.x,
    dF * CAM_FWD.y + dR * CAM_RIGHT.y + dU * CAM_UP.y,
    dF * CAM_FWD.z + dR * CAM_RIGHT.z + dU * CAM_UP.z
  );
  return out;
}

// Bo cuc va toan chieu phoi canh 3D cua mat trong dong Dong Son treo nghieng trong may:
// 1. Tam 3D cua mat trong (mat troi 12 tia) dat tai NDC (u0, v0) = (0.0, +0.51),
//    chieu sau zc0 = 12.4 m => P_local = (-0.082, +3.040, -0.082) m (cao ~3.04 m tren san).
// 2. Tia nhin tu camera toi tam trong lech len so voi truc quang hoc CAM_FWD mot goc:
//    psi = atan(v0 * tan(fov/2)) = atan(0.51 * tan(20 deg)) = 10.5156 deg.
// 3. Xoay mat phang trong quanh truc CAM_RIGHT mot goc alpha = 33.0 deg (ngua mat trong
//    len troi ve phia +CAM_UP):
//    - DRUM_AXIS_X = CAM_RIGHT
//    - DRUM_AXIS_Y = cos(alpha) * CAM_UP + sin(alpha) * CAM_FWD
//    - DRUM_NORMAL = cos(alpha) * (-CAM_FWD) + sin(alpha) * CAM_UP
//    Khi do phap tuyen mat trong nghieng 55 + 33 = 88 deg so voi phuong ngang the gioi
//    (ngua len troi), va lech khoi tia nhin thuc tu camera toi tam trong mot goc:
//    alpha_view = alpha + psi = 33.0 + 10.5156 = 43.5156 deg (nam giua 38..45 deg).
// 4. Phuong trinh chinh xac cua hinh chieu phoi canh duong tron ban kinh R_w nghieng alpha:
//    Dat kv = tan(fov/2), rho_v = R_w / (zc0 * kv), m = (R_w / zc0) * sin(alpha),
//    ca = rho_v * cos(alpha). Moi diem P(phi) = P_c + R_w*cos(phi)*X + R_w*sin(phi)*Y
//    chieu thanh o-van chinh xac tren NDC:
//    (u / A_u)^2 + ((v - v_oval) / B_v)^2 = 1, trong do:
//    - A_u    = (rho_v / aspect) / sqrt(1 - m^2)           (ban truc ngang NDC)
//    - B_v    = (ca - m * v0) / (1 - m^2)                  (ban truc doc NDC)
//    - v_oval = (v0 - m * ca) / (1 - m^2)                  (tam hinh hoc o-van NDC)
//    - ratio  = B_v / (A_u * aspect)
//             = (cos(alpha) - v0 * kv * sin(alpha)) / sqrt(1 - m^2)
// 5. Chon rho_v = r_target / sqrt(1 + (r_target * kv * sin(alpha))^2) voi r_target = 0.39
//    de giu nguyen chinh xac duong kinh ngang chieu nhu truoc (A_u = 0.39 / (16/9) = 0.219375):
//    - R_w = 1.7549 m, ti le o-van = 0.7398 (nam chinh giua 0.70..0.78)
//    - NDC mep tren = +0.7763 (<= +0.92), mep duoi = +0.1993 (>= +0.10)
//    - NDC mep trai = -0.2194, mep phai = +0.2194, truc dai nam ngang man hinh.
var DRUM_NDC_X = 0.0;
var DRUM_NDC_Y = 0.75;
var DRUM_NDC_R = 0.29;
var DRUM_ZC = 12.4;
var DRUM_QUAD_PAD = 1.12;

var DRUM_TILT_DEG = 35.0;
var DRUM_TILT_RAD = DRUM_TILT_DEG * Math.PI / 180.0;
var COS_DRUM_TILT = Math.cos(DRUM_TILT_RAD);
var SIN_DRUM_TILT = Math.sin(DRUM_TILT_RAD);

var DRUM_AXIS_X = CAM_RIGHT.clone();
var DRUM_AXIS_Y = new THREE.Vector3(
  COS_DRUM_TILT * CAM_UP.x + SIN_DRUM_TILT * CAM_FWD.x,
  COS_DRUM_TILT * CAM_UP.y + SIN_DRUM_TILT * CAM_FWD.y,
  COS_DRUM_TILT * CAM_UP.z + SIN_DRUM_TILT * CAM_FWD.z
).normalize();
var DRUM_NORMAL = new THREE.Vector3(
  -COS_DRUM_TILT * CAM_FWD.x + SIN_DRUM_TILT * CAM_UP.x,
  -COS_DRUM_TILT * CAM_FWD.y + SIN_DRUM_TILT * CAM_UP.y,
  -COS_DRUM_TILT * CAM_FWD.z + SIN_DRUM_TILT * CAM_UP.z
).normalize();
var DRUM_BASIS_MAT = new THREE.Matrix4().makeBasis(DRUM_AXIS_X, DRUM_AXIS_Y, DRUM_NORMAL);
var DRUM_QUAT = new THREE.Quaternion().setFromRotationMatrix(DRUM_BASIS_MAT);

var DRUM_TILT_K = DRUM_NDC_R * TAN_HALF_FOV * SIN_DRUM_TILT;
var DRUM_RHO_V = DRUM_NDC_R / Math.sqrt(1.0 + DRUM_TILT_K * DRUM_TILT_K);
var DRUM_WORLD_R = DRUM_RHO_V * DRUM_ZC * TAN_HALF_FOV;
var DRUM_PERSP_M = (DRUM_WORLD_R / DRUM_ZC) * SIN_DRUM_TILT;
var DRUM_CA = DRUM_RHO_V * COS_DRUM_TILT;
var DRUM_ONE_MINUS_M2 = 1.0 - DRUM_PERSP_M * DRUM_PERSP_M;

var DRUM_OVAL_NDC_X = DRUM_NDC_X;
var DRUM_OVAL_NDC_Y = (DRUM_NDC_Y - DRUM_PERSP_M * DRUM_CA) / DRUM_ONE_MINUS_M2;
var DRUM_OVAL_RX_NDC = (DRUM_RHO_V / CAM_ASPECT) / Math.sqrt(DRUM_ONE_MINUS_M2);
var DRUM_OVAL_RY_NDC = (DRUM_CA - DRUM_PERSP_M * DRUM_NDC_Y) / DRUM_ONE_MINUS_M2;
var DRUM_OVAL_RATIO = DRUM_OVAL_RY_NDC / (DRUM_OVAL_RX_NDC * CAM_ASPECT);

// Mat phang may bao hau canh o zc = 10.6 m (giu o mat phang camera):
// Nua chieu cao frustum = 10.6 * tan(20 deg) = 3.858 m (day van co y = +1.06 m > 0).
// Overscan 1.32x de phu kin ca man hinh dien thoai 19.5:9 khong lo vien.
var CLOUD_BACK_ZC = 10.6;
var CLOUD_FRONT_ZC = 10.2;
var CLOUD_OVERSCAN = 1.32;
var CLOUD_BACK_H = 2.0 * CLOUD_BACK_ZC * TAN_HALF_FOV * CLOUD_OVERSCAN;
var CLOUD_BACK_W = CLOUD_BACK_H * CAM_ASPECT;
var CLOUD_FRONT_H = 2.0 * CLOUD_FRONT_ZC * TAN_HALF_FOV * CLOUD_OVERSCAN;
var CLOUD_FRONT_W = CLOUD_FRONT_H * CAM_ASPECT;

// Chieu sau tia set ngang trang tri (giu o mat phang camera, truoc trong)
var ARC_ZC = 11.4;
var ARC_SEGS = 14;
var VERTS_PER_ARC = (ARC_SEGS + 1) * 2;
var INDICES_PER_ARC = ARC_SEGS * 6;

// Tai nguyen dung chung tao 1 lan o cap module
var SHARED = null;

function getShared() {
  if (SHARED) return SHARED;
  SHARED = {
    unitPlane: new THREE.PlaneGeometry(1.0, 1.0)
  };
  return SHARED;
}

// Vertex shader cho mat phang may va trong
var BASIC_QUAD_VS = [
  'varying vec2 vUv;',
  'void main() {',
  '  vUv = uv;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

// Fragment shader may bao hau canh + chop loe cuc bo (3 khe chop doc lap)
// Vung may day phia sau trong va anh sang hat len may doi sang o-van khop trong nghieng.
function buildCloudBackFS(octaves) {
  return [
    'uniform float uTime;',
    'uniform float uCharge;',
    'uniform float uFade;',
    'uniform float uBurst;',
    'uniform float uKick;',
    'uniform float uOverscan;',
    'uniform float uDrumOvalRatio;',
    'uniform vec2 uDrumNdc;',
    'uniform vec3 uPrimary;',
    'uniform vec3 uSecondary;',
    'uniform vec3 uGlow;',
    'uniform vec3 uDark;',
    'uniform vec4 uFlash0;',
    'uniform vec4 uFlash1;',
    'uniform vec4 uFlash2;',
    'varying vec2 vUv;',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  float a = hash21(i);',
    '  float b = hash21(i + vec2(1.0, 0.0));',
    '  float c = hash21(i + vec2(0.0, 1.0));',
    '  float d = hash21(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);',
    '}',
    '',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.52;',
    '  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);',
    '  for (int i = 0; i < ' + octaves + '; i++) {',
    '    v += a * vnoise(p);',
    '    p = rot * p * 2.05 + vec2(1.7, 9.2);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',
    '',
    'vec2 swirlCoord(vec2 ndc, float t) {',
    '  vec2 d = ndc - uDrumNdc;',
    '  d.x *= 1.7778;',
    '  d.y /= mix(1.0, uDrumOvalRatio, 0.72);',
    '  float r = length(d);',
    '  float twist = 1.45 / (0.45 + r) - t * 0.22;',
    '  float ca = cos(twist);',
    '  float sa = sin(twist);',
    '  vec2 rd = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);',
    '  return rd * 2.15 + vec2(t * 0.08, -t * 0.05);',
    '}',
    '',
    'float evalFlash(vec2 ndc, vec4 fl) {',
    '  if (fl.w <= 0.001) return 0.0;',
    '  vec2 d = ndc - fl.xy;',
    '  d.x *= 1.7778;',
    '  float dist = length(d);',
    '  float fall = exp(-(dist * dist) / max(fl.z * fl.z, 0.01));',
    '  return fall * fl.w;',
    '}',
    '',
    'void main() {',
    '  vec2 ndc = (vUv - 0.5) * 2.0 * uOverscan;',
    '',
    '  // Vung cua so trong rong giua san (bao ve 100% nhan vat va toan bo mat dan da 9m khong bi may/trong che)',
    '  vec2 floorCenter = vec2(0.0, -0.15);',
    '  vec2 fd = (ndc - floorCenter) / vec2(0.76, 0.58);',
    '  float floorClear = smoothstep(0.58, 1.14, length(fd));',
    '',
    '  // Tang may giong day dac phu kin bau troi phia tren (ndc.y > +0.26) va om day o-van phia sau trong de lam noi 6 chim Lac duc xuyen',
    '  float topBand = smoothstep(0.06, 0.44, ndc.y);',
    '  float rimBand = smoothstep(0.62, 1.06, length(ndc * vec2(0.86, 0.94))) * smoothstep(-0.18, 0.32, ndc.y);',
    '  vec2 ddDrum = vec2((ndc.x - uDrumNdc.x) * 1.7778, (ndc.y - uDrumNdc.y) / uDrumOvalRatio);',
    '  float drumBack = 1.0 - smoothstep(0.14, 0.80, length(ddDrum));',
    '  float canopyMask = clamp(max(topBand * 0.99, rimBand * 0.94), 0.0, 1.0);',
    '  canopyMask = max(canopyMask, drumBack * 0.99);',
    '  canopyMask *= mix(floorClear, 1.0, smoothstep(0.04, 0.30, ndc.y));',
    '',
    '  // Cuon may tu ria vao trong pha charge, tan ra trong pha fade',
    '  float gatherRad = mix(1.35, 0.0, uCharge);',
    '  float edgeDist = length(ndc * vec2(0.82, 0.95));',
    '  float phaseMask = smoothstep(gatherRad - 0.35, gatherRad + 0.32, edgeDist + topBand * 0.55);',
    '  phaseMask *= (1.0 - smoothstep(0.0, 0.95, uFade));',
    '',
    '  // FBM khoi may bao xoan nhieu lop day hon, khong lo luoi san o nua tren',
    '  vec2 p1 = swirlCoord(ndc, uTime);',
    '  float n1 = fbm(p1);',
    '  float n2 = fbm(p1 * 1.95 + vec2(n1 * 1.5 - uTime * 0.16, n1 * 1.2 + uTime * 0.10));',
    '  float density = smoothstep(0.10, 0.72, n1 * 0.58 + n2 * 0.56);',
    '',
    '  // Tinh hinh khoi may (gradient do day tao vung bung may toi sam va ria may bat sang)',
    '  float nShift = fbm(p1 + vec2(0.14, 0.16));',
    '  float ridge = clamp((n1 - nShift) * 2.55 + 0.36, 0.0, 1.0);',
    '  float drumGlowProx = exp(-dot(ddDrum, ddDrum) * 3.0);',
    '',
    '  // Mau may hoan toan tu palette (khong viet cung, khong tim)',
    '  vec3 deepStorm = uDark * 0.042;',
    '  vec3 midStorm = uDark * 0.155;',
    '  vec3 litRidge = mix(uDark * 0.44, uSecondary * 0.70, 0.46);',
    '  vec3 col = mix(deepStorm, midStorm, density);',
    '  col = mix(col, litRidge, ridge * (0.26 + 0.44 * drumGlowProx) * (0.4 + 0.6 * uBurst));',
    '',
    '  // Anh vang nhe hat tu trong dong len ria may o-van gan trong',
    '  col += uSecondary * drumGlowProx * (0.13 + 0.24 * uKick) * (0.25 + 0.75 * uBurst) * (1.0 - density * 0.32);',
    '',
    '  // Chop loe cuc bo trong may (khong qua 3 lan/giay)',
    '  float flSum = evalFlash(ndc, uFlash0) + evalFlash(ndc, uFlash1) + evalFlash(ndc, uFlash2);',
    '  float flashCloud = flSum * (0.45 + 0.85 * ridge) * (0.35 + 0.65 * density);',
    '  vec3 flashCol = mix(uPrimary, uGlow, 0.65);',
    '  col += flashCol * flashCloud * 1.55;',
    '',
    '  float baseOpacity = mix(0.70, 0.98, density);',
    '  baseOpacity = max(baseOpacity, drumBack * 0.96);',
    '  float alpha = canopyMask * phaseMask * baseOpacity;',
    '  alpha *= mix(0.82, 1.0, uBurst);',
    '  alpha = clamp(alpha + flashCloud * 0.22 * canopyMask * (1.0 - uFade), 0.0, 0.985);',
    '  if (alpha < 0.005) discard;',
    '  gl_FragColor = vec4(col, alpha);',
    '  #include <colorspace_fragment>',
    '}'
  ].join('\n');
}

// Fragment shader lop may suong mong tien canh om ria ngoai o-van trong (khong che chim Lac)
var CLOUD_FRONT_FS = [
  'uniform float uTime;',
  'uniform float uAlpha;',
  'uniform float uOverscan;',
  'uniform float uDrumOvalRatio;',
  'uniform vec2 uDrumNdc;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uDark;',
  'varying vec2 vUv;',
  '',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(127.1, 311.7));',
  '  p += dot(p, p + 34.2);',
  '  return fract(p.x * p.y);',
  '}',
  '',
  'float vnoise(vec2 p) {',
  '  vec2 i = floor(p);',
  '  vec2 f = fract(p);',
  '  vec2 u = f * f * (3.0 - 2.0 * f);',
  '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
  '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);',
  '}',
  '',
  'void main() {',
  '  vec2 ndc = (vUv - 0.5) * 2.0 * uOverscan;',
  '  vec2 dd = vec2((ndc.x - uDrumNdc.x) * 1.7778, (ndc.y - uDrumNdc.y) / uDrumOvalRatio);',
  '  float rDrum = length(dd);',
  '  // Chi ve lop suong may luot qua vanh ngoai o-van trong va goc tren, chua ro mat trong',
  '  float ringZone = smoothstep(0.32, 0.45, rDrum) * (1.0 - smoothstep(0.46, 0.92, rDrum));',
  '  float cornerZone = smoothstep(0.48, 1.02, abs(ndc.x)) * smoothstep(-0.02, 0.62, ndc.y);',
  '  float mask = max(ringZone * 0.78, cornerZone * 0.92);',
  '  if (mask < 0.01) discard;',
  '',
  '  float ang = atan(dd.y, dd.x) - uTime * 0.25;',
  '  vec2 sp = vec2(cos(ang), sin(ang)) * rDrum * 4.2 + vec2(uTime * 0.14, -uTime * 0.09);',
  '  float n = vnoise(sp) * 0.65 + vnoise(sp * 2.3 + 4.1) * 0.35;',
  '  float wisp = smoothstep(0.34, 0.80, n);',
  '  vec3 col = mix(uDark * 0.12, uSecondary * 0.38, wisp * 0.42);',
  '  float a = mask * wisp * uAlpha * 0.56;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Fragment shader MAT TRONG DONG DONG SON (tu chua 100% GLSL, khong import file ngoai)
// 6 chim Lac kieu Ngoc Lu lon (~29% duong kinh trong), duc xuyen hoan toan (alpha = 0),
// vien sang va hao quang ngoai vanh tinh truc tiep trong khong gian mat trong p truoc khi chieu
// de meo thanh o-van dong bo tuyet doi voi chim Lac va vanh trong.
var DRUM_FS = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uPulse;',
  'uniform float uKick;',
  'uniform float uQuadPad;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'uniform vec3 uDark;',
  'varying vec2 vUv;',
  '',
  'float tdRing(float r, float c, float w) {',
  '  return 1.0 - smoothstep(w * 0.25, w, abs(r - c));',
  '}',
  '',
  'float tdSmin(float a, float b, float k) {',
  '  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);',
  '  return mix(b, a, h) - k * h * (1.0 - h);',
  '}',
  '',
  'float tdTaper(vec2 p, vec2 a, vec2 b, float r1, float r2) {',
  '  vec2 pa = p - a;',
  '  vec2 ba = b - a;',
  '  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);',
  '  return length(pa - ba * h) - mix(r1, r2, h);',
  '}',
  '',
  '// SDF 6 chim Lac kieu trong dong Ngoc Lu bay nguoc chieu kim dong ho',
  '// Tinh trong khong gian mat trong p; cac net manh (mo, mao, chot long duoi, chan) du do day',
  '// de van sac net ro rang khi mat trong bi nen doc thanh o-van ti le ~0.74.',
  'float lacSdf(vec2 p, float t) {',
  '  float r = length(p);',
  '  if (r < 0.42 || r > 0.88) return 0.25;',
  '  float sec = 1.04719755;',
  '  float ang = atan(p.y, p.x) - t * 0.14;',
  '  float la = mod(ang + sec * 0.5, sec) - sec * 0.5;',
  '  vec2 q = vec2(la * 0.65, r - 0.65);',
  '',
  '  // 1. Than thon khi dong hoc',
  '  float d = tdTaper(q, vec2(0.036, -0.004), vec2(-0.022, -0.013), 0.0245, 0.0215);',
  '  d = tdSmin(d, tdTaper(q, vec2(-0.022, -0.013), vec2(-0.086, -0.005), 0.0215, 0.0148), 0.014);',
  '',
  '  // 2. Co dai cong chu S thanh thoat + dau chim',
  '  float dNeck = tdTaper(q, vec2(0.032, -0.004), vec2(0.082, -0.010), 0.0175, 0.0132);',
  '  dNeck = tdSmin(dNeck, tdTaper(q, vec2(0.082, -0.010), vec2(0.132, 0.010), 0.0132, 0.0118), 0.012);',
  '  dNeck = tdSmin(dNeck, tdTaper(q, vec2(0.132, 0.010), vec2(0.172, 0.033), 0.0118, 0.0136), 0.012);',
  '  float dHead = length(q - vec2(0.176, 0.034)) - 0.0190;',
  '  d = tdSmin(d, tdSmin(dNeck, dHead, 0.010), 0.012);',
  '',
  '  // 3. Mo dai thanh manh hoi cong xuong (dac trung Ngoc Lu)',
  '  float dBeak = tdTaper(q, vec2(0.186, 0.035), vec2(0.242, 0.026), 0.0118, 0.0078);',
  '  dBeak = tdSmin(dBeak, tdTaper(q, vec2(0.242, 0.026), vec2(0.292, 0.008), 0.0078, 0.0046), 0.006);',
  '  d = tdSmin(d, dBeak, 0.008);',
  '',
  '  // 4. Mao cong vuot ra sau (2 nhanh thanh thoat)',
  '  float dCrest = tdTaper(q, vec2(0.166, 0.044), vec2(0.130, 0.072), 0.0102, 0.0082);',
  '  dCrest = tdSmin(dCrest, tdTaper(q, vec2(0.130, 0.072), vec2(0.088, 0.074), 0.0082, 0.0048), 0.007);',
  '  float dCrest2 = tdTaper(q, vec2(0.158, 0.042), vec2(0.118, 0.055), 0.0074, 0.0044);',
  '  dCrest = tdSmin(dCrest, dCrest2, 0.006);',
  '  d = tdSmin(d, dCrest, 0.008);',
  '',
  '  // 5. Canh tren dang rong vuot cong ra sau',
  '  float dWu = tdTaper(q, vec2(0.018, 0.010), vec2(0.042, 0.082), 0.0235, 0.0205);',
  '  dWu = tdSmin(dWu, tdTaper(q, vec2(0.042, 0.082), vec2(-0.022, 0.145), 0.0205, 0.0155), 0.016);',
  '  dWu = tdSmin(dWu, tdTaper(q, vec2(-0.022, 0.145), vec2(-0.118, 0.168), 0.0155, 0.0054), 0.012);',
  '  float dWu2 = tdTaper(q, vec2(-0.004, 0.056), vec2(-0.068, 0.116), 0.0145, 0.0084);',
  '  dWu2 = tdSmin(dWu2, tdTaper(q, vec2(-0.068, 0.116), vec2(-0.115, 0.130), 0.0084, 0.0048), 0.008);',
  '  dWu = tdSmin(dWu, dWu2, 0.010);',
  '  d = tdSmin(d, dWu, 0.012);',
  '',
  '  // 6. Canh duoi dang rong vuot cong ra sau',
  '  float dWl = tdTaper(q, vec2(0.012, -0.016), vec2(0.024, -0.084), 0.0215, 0.0185);',
  '  dWl = tdSmin(dWl, tdTaper(q, vec2(0.024, -0.084), vec2(-0.045, -0.140), 0.0185, 0.0142), 0.016);',
  '  dWl = tdSmin(dWl, tdTaper(q, vec2(-0.045, -0.140), vec2(-0.132, -0.156), 0.0142, 0.0054), 0.012);',
  '  float dWl2 = tdTaper(q, vec2(-0.010, -0.060), vec2(-0.075, -0.110), 0.0135, 0.0080);',
  '  dWl2 = tdSmin(dWl2, tdTaper(q, vec2(-0.075, -0.110), vec2(-0.122, -0.120), 0.0080, 0.0048), 0.008);',
  '  dWl = tdSmin(dWl, dWl2, 0.010);',
  '  d = tdSmin(d, dWl, 0.012);',
  '',
  '  // 7. Duoi xoe nan quat dai (3 long duoi tach ro rang)',
  '  float dT1 = tdTaper(q, vec2(-0.082, 0.002), vec2(-0.185, 0.036), 0.0115, 0.0086);',
  '  dT1 = tdSmin(dT1, tdTaper(q, vec2(-0.185, 0.036), vec2(-0.278, 0.062), 0.0086, 0.0050), 0.007);',
  '  float dT2 = tdTaper(q, vec2(-0.085, -0.004), vec2(-0.195, 0.006), 0.0125, 0.0090);',
  '  dT2 = tdSmin(dT2, tdTaper(q, vec2(-0.195, 0.006), vec2(-0.288, 0.014), 0.0090, 0.0050), 0.007);',
  '  float dT3 = tdTaper(q, vec2(-0.084, -0.010), vec2(-0.182, -0.022), 0.0115, 0.0082);',
  '  dT3 = tdSmin(dT3, tdTaper(q, vec2(-0.182, -0.022), vec2(-0.270, -0.032), 0.0082, 0.0048), 0.007);',
  '  float dTail = min(dT1, min(dT2, dT3));',
  '  d = tdSmin(d, dTail, 0.010);',
  '',
  '  // 8. Chan dai duoi thang ra sau kem ngon chan xoe',
  '  float dL1 = tdTaper(q, vec2(-0.062, -0.024), vec2(-0.148, -0.052), 0.0076, 0.0060);',
  '  dL1 = tdSmin(dL1, tdTaper(q, vec2(-0.148, -0.052), vec2(-0.228, -0.066), 0.0060, 0.0048), 0.005);',
  '  dL1 = min(dL1, tdTaper(q, vec2(-0.228, -0.066), vec2(-0.252, -0.056), 0.0044, 0.0038));',
  '  dL1 = min(dL1, tdTaper(q, vec2(-0.228, -0.066), vec2(-0.250, -0.080), 0.0044, 0.0038));',
  '  float dL2 = tdTaper(q, vec2(-0.054, -0.028), vec2(-0.135, -0.068), 0.0072, 0.0056);',
  '  dL2 = tdSmin(dL2, tdTaper(q, vec2(-0.135, -0.068), vec2(-0.212, -0.092), 0.0056, 0.0046), 0.005);',
  '  dL2 = min(dL2, tdTaper(q, vec2(-0.212, -0.092), vec2(-0.236, -0.104), 0.0042, 0.0038));',
  '  d = tdSmin(d, min(dL1, dL2), 0.007);',
  '',
  '  return d;',
  '}',
  '',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0 * uQuadPad;',
  '  float r = length(p);',
  '  float ang = atan(p.y, p.x);',
  '',
  '  // Quang sang hao quang nhe ben ngoai vanh trong (r = 1.0 .. 1.10, nam tren cung mat phang trong)',
  '  if (r > 1.004) {',
  '    float halo = exp(-(r - 1.0) * 25.0) * (1.0 - smoothstep(1.0, 1.11, r));',
  '    float aHalo = halo * uOpacity * (0.38 + 0.34 * uPulse + 0.30 * uKick);',
  '    if (aHalo < 0.003) discard;',
  '    vec3 haloCol = mix(uSecondary, uGlow, halo * 0.65);',
  '    gl_FragColor = vec4(haloCol * (0.92 + 0.4 * uKick), aHalo);',
  '    #include <colorspace_fragment>',
  '    return;',
  '  }',
  '',
  '  // 1. Tinh khoang cach SDF chim Lac trong khong gian mat trong p de duc xuyen va ve vien sang',
  '  float dLac = lacSdf(p, uTime);',
  '  float aa = clamp(fwidth(dLac) * 0.78, 0.0028, 0.0054);',
  '  float solidMask = smoothstep(-aa, aa, dLac);',
  '  if (solidMask < 0.005) discard;',
  '',
  '  // 2. Hoa van Dong Son (khong de hoa van khac chong len vung chim 0.445..0.855)',
  '  float pattern = 0.0;',
  '',
  '  // Tam mat troi 12 tia (r = 0.0 .. 0.305)',
  '  float sunCore = 1.0 - smoothstep(0.132, 0.148, r);',
  '  float sunBossRing = tdRing(r, 0.145, 0.012);',
  '  float rayAng = mod(ang - uTime * 0.04, 0.52359878) - 0.26179939;',
  '  float rayHalfW = mix(0.115, 0.004, clamp((r - 0.135) / 0.168, 0.0, 1.0));',
  '  float sunRay = (1.0 - smoothstep(rayHalfW - 0.014, rayHalfW + 0.014, abs(rayAng)))',
  '               * smoothstep(0.132, 0.146, r) * (1.0 - smoothstep(0.294, 0.306, r));',
  '  // Hoa tiet long cong xen giua cac tia mat troi',
  '  float interAng = abs(abs(rayAng) - 0.26179939);',
  '  float chevron = (1.0 - smoothstep(0.006, 0.022, abs(fract((r - 0.15) * 26.0 - interAng * 2.2) - 0.5) * 0.08))',
  '                * smoothstep(0.17, 0.19, r) * (1.0 - smoothstep(0.278, 0.292, r)) * (1.0 - sunRay);',
  '  pattern = max(pattern, max(sunCore * 0.92, max(sunBossRing, max(sunRay * 0.98, chevron * 0.45))));',
  '',
  '  // Vanh cham trong (r = 0.312 .. 0.376)',
  '  pattern = max(pattern, tdRing(r, 0.314, 0.009));',
  '  float dotStepIn = 6.2831853 / 44.0;',
  '  float dotInA = mod(ang + dotStepIn * 0.5, dotStepIn) - dotStepIn * 0.5;',
  '  float dotInD = length(vec2(dotInA * 0.345, r - 0.345));',
  '  pattern = max(pattern, (1.0 - smoothstep(0.0065, 0.0125, dotInD)) * 0.92);',
  '  pattern = max(pattern, tdRing(r, 0.374, 0.008));',
  '',
  '  // Vanh rang cua trong (r = 0.384 .. 0.436)',
  '  float toothInStep = 6.2831853 / 48.0;',
  '  float toothInU = abs(mod(ang, toothInStep) / toothInStep - 0.5) * 2.0;',
  '  float toothInR = mix(0.386, 0.424, 1.0 - toothInU);',
  '  float sawIn = smoothstep(0.382, 0.390, r) * (1.0 - smoothstep(toothInR - 0.006, toothInR + 0.006, r));',
  '  pattern = max(pattern, sawIn * 0.88);',
  '  pattern = max(pattern, tdRing(r, 0.436, 0.009));',
  '',
  '  // Vanh bao ngoai chim Lac (r = 0.862 .. 1.000)',
  '  pattern = max(pattern, tdRing(r, 0.864, 0.009));',
  '  float toothOutStep = 6.2831853 / 64.0;',
  '  float toothOutU = abs(mod(ang, toothOutStep) / toothOutStep - 0.5) * 2.0;',
  '  float toothOutR = mix(0.876, 0.914, 1.0 - toothOutU);',
  '  float sawOut = smoothstep(0.872, 0.880, r) * (1.0 - smoothstep(toothOutR - 0.006, toothOutR + 0.006, r));',
  '  pattern = max(pattern, sawOut * 0.88);',
  '  pattern = max(pattern, tdRing(r, 0.924, 0.008));',
  '',
  '  // Vanh cham ngoai (r = 0.948) va vien dong ngoai (r = 0.975 .. 1.000)',
  '  float dotStepOut = 6.2831853 / 68.0;',
  '  float dotOutA = mod(ang + dotStepOut * 0.5, dotStepOut) - dotStepOut * 0.5;',
  '  float dotOutD = length(vec2(dotOutA * 0.948, r - 0.948));',
  '  pattern = max(pattern, (1.0 - smoothstep(0.0065, 0.013, dotOutD)) * 0.92);',
  '  float outerRim = smoothstep(0.968, 0.980, r) * (1.0 - smoothstep(0.992, 1.004, r));',
  '  pattern = max(pattern, outerRim);',
  '',
  '  // 3. To bong dong co + anh kim phat sang + vien glow quanh chim Lac',
  '  float sheen = 0.5 + 0.5 * cos(ang * 2.0 - uTime * 0.45 - 0.8);',
  '  vec3 bronzeBase = mix(uDark * 0.68, uSecondary * 0.92, 0.42 + 0.28 * sheen);',
  '  vec3 bronzeRaised = mix(uSecondary, uPrimary, 0.68 + 0.20 * sheen);',
  '  vec3 col = mix(bronzeBase, bronzeRaised, pattern);',
  '',
  '  // Vanh chim Lac (0.44..0.86) co nen dong dam min de tuong phan cao voi vien glow va lo duc',
  '  float inBirdBand = smoothstep(0.436, 0.452, r) * (1.0 - smoothstep(0.848, 0.864, r));',
  '  col = mix(col, mix(uDark * 0.54, uSecondary * 0.76, 0.34 + 0.24 * sheen), inBirdBand * 0.48);',
  '',
  '  // Vien sang quanh mep chim Lac tinh trong khong gian mat trong truoc khi chieu de meo cung chim',
  '  float dPos = max(dLac, 0.0);',
  '  float edgeCore = exp(-dPos / 0.0098) * (1.0 - smoothstep(0.0, 0.048, dPos));',
  '  float edgeHalo = exp(-dPos / 0.0310) * (1.0 - smoothstep(0.0, 0.052, dPos));',
  '  float birdRimGlow = (edgeCore * 1.26 + edgeHalo * 0.62) * solidMask;',
  '',
  '  // Nhip sang don dap + kich sang moi lan onPhase(burst)',
  '  float energy = 0.82 + 0.38 * uPulse + 0.65 * uKick;',
  '  col *= energy;',
  '  col += mix(uPrimary, uGlow, 0.80) * birdRimGlow * (1.02 + 0.56 * uPulse + 0.85 * uKick);',
  '  col += uGlow * (sunCore * 0.30 + sunRay * 0.28 + outerRim * 0.25) * (0.45 + 0.55 * uPulse + 0.60 * uKick);',
  '',
  '  float aaRim = clamp(fwidth(r) * 0.78, 0.0035, 0.0075);',
  '  float discEdge = 1.0 - smoothstep(1.0 - aaRim, 1.0 + aaRim, r);',
  '  float finalAlpha = discEdge * solidMask * uOpacity;',
  '  if (finalAlpha < 0.005) discard;',
  '  gl_FragColor = vec4(col, finalAlpha);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Shader tia set ngang trang tri (giu o mat phang camera)
var ARC_VS = [
  'attribute float aAlpha;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  vUv = uv;',
  '  vAlpha = aAlpha;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var ARC_FS = [
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'varying vec2 vUv;',
  'varying float vAlpha;',
  'void main() {',
  '  if (vAlpha <= 0.004) discard;',
  '  float d = abs(vUv.y);',
  '  float core = 1.0 - smoothstep(0.0, 0.32, d);',
  '  float halo = exp(-d * 3.6);',
  '  float endFade = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));',
  '  vec3 col = mix(uSecondary, uPrimary, halo) + uGlow * core * 1.4;',
  '  float a = (halo * 0.65 + core * 0.95) * endFade * vAlpha;',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

// Shader InstancedMesh cho hat khi bao/hat quanh vanh (kind=0) va tia tinh dien quanh vanh trong (kind=1)
var PARTICLE_VS = [
  'attribute vec4 aMeta;',
  'varying vec2 vUv;',
  'varying vec4 vMeta;',
  'void main() {',
  '  vUv = uv;',
  '  vMeta = aMeta;',
  '  vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(position, 1.0);',
  '  gl_Position = projectionMatrix * mvPos;',
  '}'
].join('\n');

var PARTICLE_FS = [
  'uniform float uTime;',
  'uniform float uOpacity;',
  'uniform float uKick;',
  'uniform vec3 uPrimary;',
  'uniform vec3 uSecondary;',
  'uniform vec3 uGlow;',
  'varying vec2 vUv;',
  'varying vec4 vMeta;',
  'void main() {',
  '  vec2 p = (vUv - 0.5) * 2.0;',
  '  float kind = vMeta.x;',
  '  float phase = vMeta.y;',
  '  float freq = vMeta.z;',
  '  float alphaMul = vMeta.w;',
  '  float a = 0.0;',
  '  vec3 col = uPrimary;',
  '  if (kind < 0.5) {',
  '    // Hat quanh vanh trong va hat khi bao tren troi',
  '    float r2 = dot(p, p);',
  '    if (r2 > 1.0) discard;',
  '    float soft = exp(-r2 * 3.2);',
  '    float pulse = 0.55 + 0.45 * sin(uTime * freq + phase);',
  '    col = mix(uSecondary, uPrimary, soft);',
  '    a = soft * pulse * alphaMul * uOpacity * 0.58;',
  '  } else {',
  '    // Tia tinh dien sac net quay quanh vanh trong dong nghieng',
  '    float zig = sin(p.x * 11.0 + uTime * 28.0 + phase) * 0.16;',
  '    float dLine = abs(p.y - zig);',
  '    float core = 1.0 - smoothstep(0.0, 0.24, dLine);',
  '    float glow = exp(-dLine * 5.2);',
  '    float ends = 1.0 - smoothstep(0.45, 1.0, abs(p.x));',
  '    float flick = step(0.32, fract(sin(floor(uTime * freq + phase) * 91.7) * 43758.5));',
  '    flick = max(flick, uKick * 0.85);',
  '    col = mix(uPrimary, uGlow, core * 0.85);',
  '    a = (core * 0.95 + glow * 0.45) * ends * flick * alphaMul * uOpacity * (0.78 + 0.55 * uKick);',
  '  }',
  '  if (a < 0.004) discard;',
  '  gl_FragColor = vec4(col, a);',
  '  #include <colorspace_fragment>',
  '}'
].join('\n');

function createArcGeometry(maxArcs) {
  var geo = new THREE.BufferGeometry();
  var vertCount = maxArcs * VERTS_PER_ARC;
  var idxCount = maxArcs * INDICES_PER_ARC;
  var positions = new Float32Array(vertCount * 3);
  var uvs = new Float32Array(vertCount * 2);
  var alphas = new Float32Array(vertCount);
  var indices = new Uint16Array(idxCount);

  for (var a = 0; a < maxArcs; a++) {
    var vBase = a * VERTS_PER_ARC;
    var iBase = a * INDICES_PER_ARC;
    for (var s = 0; s <= ARC_SEGS; s++) {
      var u = s / ARC_SEGS;
      var vi = vBase + s * 2;
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = -1.0;
      uvs[(vi + 1) * 2] = u;
      uvs[(vi + 1) * 2 + 1] = 1.0;
    }
    for (var seg = 0; seg < ARC_SEGS; seg++) {
      var q0 = vBase + seg * 2;
      var q1 = q0 + 1;
      var q2 = q0 + 2;
      var q3 = q0 + 3;
      var ii = iBase + seg * 6;
      indices[ii] = q0;
      indices[ii + 1] = q2;
      indices[ii + 2] = q1;
      indices[ii + 3] = q1;
      indices[ii + 4] = q2;
      indices[ii + 5] = q3;
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.0, 2.5, 0.0), 18.0);
  return geo;
}

export default {
  id: 'loi_kiep_troi',
  budget: { low: 50, mid: 110, high: 240 },

  create: function create(ctx) {
    var shared = getShared();
    var quality = ctx.quality || 'mid';
    var isLow = quality === 'low';
    var isHigh = quality === 'high';
    var octaves = isLow ? 3 : (isHigh ? 5 : 4);
    var maxArcs = isLow ? 1 : 2;
    var particleCount = isLow ? 48 : (isHigh ? 236 : 108);
    var sparkCount = Math.floor(particleCount * 0.38);
    var rimMoteCount = Math.floor((particleCount - sparkCount) * 0.48);

    var pal = ctx.palette;
    var cPrimary = pal.primary.clone();
    var cSecondary = pal.secondary.clone();
    var cGlow = pal.glow.clone();
    var cDark = pal.dark.clone();

    var timing = ctx.timing || {};
    var chargeMs = timing.charge > 0 ? timing.charge : 3000;
    var fadeMs = timing.fade > 0 ? timing.fade : 2500;

    var root = new THREE.Group();
    root.name = 'loi_kiep_troi';
    if (ctx.origin) {
      root.position.copy(ctx.origin);
    }

    // 1. Lop may bao hau canh giu o mat phang camera, vung may day sau trong la o-van khop trong (1 draw call)
    var cloudBackMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_QUAD_VS,
      fragmentShader: buildCloudBackFS(octaves),
      uniforms: {
        uTime: { value: 0.0 },
        uCharge: { value: 0.0 },
        uFade: { value: 0.0 },
        uBurst: { value: 0.0 },
        uKick: { value: 0.0 },
        uOverscan: { value: CLOUD_OVERSCAN },
        uDrumOvalRatio: { value: DRUM_OVAL_RATIO },
        uDrumNdc: { value: new THREE.Vector2(DRUM_OVAL_NDC_X, DRUM_OVAL_NDC_Y) },
        uPrimary: { value: cPrimary },
        uSecondary: { value: cSecondary },
        uGlow: { value: cGlow },
        uDark: { value: cDark },
        uFlash0: { value: new THREE.Vector4(0.0, 0.52, 0.32, 0.0) },
        uFlash1: { value: new THREE.Vector4(-0.55, 0.45, 0.28, 0.0) },
        uFlash2: { value: new THREE.Vector4(0.55, 0.48, 0.28, 0.0) }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true
    });
    var cloudBackMesh = new THREE.Mesh(shared.unitPlane, cloudBackMat);
    ndcToLocal(0.0, 0.0, CLOUD_BACK_ZC, cloudBackMesh.position);
    cloudBackMesh.scale.set(CLOUD_BACK_W, CLOUD_BACK_H, 1.0);
    cloudBackMesh.quaternion.copy(CAM_FACE_QUAT);
    cloudBackMesh.renderOrder = 10;
    cloudBackMesh.frustumCulled = false;
    root.add(cloudBackMesh);

    // 2. Mat trong dong Dong Son treo nghieng trong may (xoay quanh CAM_RIGHT 33 deg => o-van ~0.74, 1 draw call)
    var drumMat = new THREE.ShaderMaterial({
      vertexShader: BASIC_QUAD_VS,
      fragmentShader: DRUM_FS,
      uniforms: {
        uTime: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uPulse: { value: 0.0 },
        uKick: { value: 0.0 },
        uQuadPad: { value: DRUM_QUAD_PAD },
        uPrimary: { value: cPrimary },
        uSecondary: { value: cSecondary },
        uGlow: { value: cGlow },
        uDark: { value: cDark }
      },
      transparent: true,
      depthWrite: false,
      depthTest: true
    });
    var drumMesh = new THREE.Mesh(shared.unitPlane, drumMat);
    var drumPos = ndcToLocal(DRUM_NDC_X, DRUM_NDC_Y, DRUM_ZC, new THREE.Vector3());
    drumMesh.position.copy(drumPos);
    var drumQuadSize = DRUM_WORLD_R * 2.0 * DRUM_QUAD_PAD;
    drumMesh.scale.set(drumQuadSize, drumQuadSize, 1.0);
    drumMesh.quaternion.copy(DRUM_QUAT);
    drumMesh.renderOrder = 12;
    drumMesh.frustumCulled = false;
    root.add(drumMesh);

    // Tam phang nghieng cho tia tinh dien quanh vanh trong (nhich nhe +0.02 m theo phap tuyen trong)
    var drumSparkCenter = drumPos.clone().addScaledVector(DRUM_NORMAL, 0.02);

    // 3. Lop suong may tien canh giu o mat phang camera, om vanh ngoai o-van trong (mid/high, 1 draw call)
    var cloudFrontMat = null;
    var cloudFrontMesh = null;
    if (!isLow) {
      cloudFrontMat = new THREE.ShaderMaterial({
        vertexShader: BASIC_QUAD_VS,
        fragmentShader: CLOUD_FRONT_FS,
        uniforms: {
          uTime: { value: 0.0 },
          uAlpha: { value: 0.0 },
          uOverscan: { value: CLOUD_OVERSCAN },
          uDrumOvalRatio: { value: DRUM_OVAL_RATIO },
          uDrumNdc: { value: new THREE.Vector2(DRUM_OVAL_NDC_X, DRUM_OVAL_NDC_Y) },
          uSecondary: { value: cSecondary },
          uDark: { value: cDark }
        },
        transparent: true,
        depthWrite: false,
        depthTest: true
      });
      cloudFrontMesh = new THREE.Mesh(shared.unitPlane, cloudFrontMat);
      ndcToLocal(0.0, 0.0, CLOUD_FRONT_ZC, cloudFrontMesh.position);
      cloudFrontMesh.scale.set(CLOUD_FRONT_W, CLOUD_FRONT_H, 1.0);
      cloudFrontMesh.quaternion.copy(CAM_FACE_QUAT);
      cloudFrontMesh.renderOrder = 13;
      cloudFrontMesh.frustumCulled = false;
      root.add(cloudFrontMesh);
    }

    // 4. Tia set ngang trang tri giu o mat phang camera (gop chung 1 BufferGeometry => 1 draw call)
    var arcGeo = createArcGeometry(maxArcs);
    var arcMat = new THREE.ShaderMaterial({
      vertexShader: ARC_VS,
      fragmentShader: ARC_FS,
      uniforms: {
        uPrimary: { value: cPrimary },
        uSecondary: { value: cSecondary },
        uGlow: { value: cGlow }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide
    });
    var arcMesh = new THREE.Mesh(arcGeo, arcMat);
    arcMesh.renderOrder = 14;
    arcMesh.frustumCulled = false;
    root.add(arcMesh);

    // 5. InstancedMesh tia tinh dien quanh vanh trong + hat quanh vanh (tren mat phang trong nghieng)
    //    va hat khi bao tren troi (1 draw call)
    var particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VS,
      fragmentShader: PARTICLE_FS,
      uniforms: {
        uTime: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uKick: { value: 0.0 },
        uPrimary: { value: cPrimary },
        uSecondary: { value: cSecondary },
        uGlow: { value: cGlow }
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true
    });
    var particleMesh = new THREE.InstancedMesh(shared.unitPlane, particleMat, particleCount);
    particleMesh.renderOrder = 15;
    particleMesh.frustumCulled = false;

    var metaArray = new Float32Array(particleCount * 4);
    var pData = [];
    var seed = 1337;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (var i = 0; i < particleCount; i++) {
      var isSpark = i < sparkCount;
      var isRimMote = !isSpark && (i < sparkCount + rimMoteCount);
      var idx4 = i * 4;
      metaArray[idx4] = isSpark ? 1.0 : 0.0;
      metaArray[idx4 + 1] = rand() * 6.2831853;
      metaArray[idx4 + 2] = isSpark ? (7.0 + rand() * 9.0) : (1.6 + rand() * 2.2);
      metaArray[idx4 + 3] = isSpark ? (0.65 + rand() * 0.35) : (isRimMote ? (0.50 + rand() * 0.42) : (0.38 + rand() * 0.42));

      if (isSpark) {
        pData.push({
          kind: 1,
          angle: (i / sparkCount) * 6.2831853 + (rand() - 0.5) * 0.25,
          speed: 0.14 + rand() * 0.22,
          radMul: 0.96 + rand() * 0.13,
          len: 0.24 + rand() * 0.32,
          wid: 0.058 + rand() * 0.046,
          rollOff: (rand() - 0.5) * 0.45
        });
      } else if (isRimMote) {
        // Hat quanh vanh trong: nam truc tiep trong mat phang trong nghieng va quay quanh vanh
        var rimIndex = i - sparkCount;
        pData.push({
          kind: 0,
          onRim: true,
          angle: (rimIndex / Math.max(rimMoteCount, 1)) * 6.2831853 + (rand() - 0.5) * 0.4,
          orbitRate: (rand() < 0.75 ? 1.0 : -1.0) * (0.12 + rand() * 0.20),
          radMul: 0.90 + rand() * 0.34,
          normOff: (rand() - 0.5) * 0.14,
          size: 0.10 + rand() * 0.14
        });
      } else {
        // Hat khi bao o nua tren va ria man hinh (tranh vung giua san)
        var angleM = rand() * 6.2831853;
        var bandTop = rand() < 0.62;
        var uInit = bandTop ? ((rand() - 0.5) * 2.1) : (Math.cos(angleM) * (0.72 + rand() * 0.38));
        var vInit = bandTop ? (0.14 + rand() * 0.88) : (Math.sin(angleM) * (0.55 + rand() * 0.45));
        pData.push({
          kind: 0,
          onRim: false,
          u: uInit,
          v: vInit,
          zc: 10.7 + rand() * 1.1,
          orbitRate: 0.12 + rand() * 0.16,
          size: 0.11 + rand() * 0.16
        });
      }
    }
    var metaAttr = new THREE.InstancedBufferAttribute(metaArray, 4);
    particleMesh.geometry = shared.unitPlane.clone();
    particleMesh.geometry.setAttribute('aMeta', metaAttr);
    root.add(particleMesh);

    if (ctx.scene) {
      ctx.scene.add(root);
    }

    // Trang thai dong
    var currentPhase = 'charge';
    var totalTime = 0.0;
    var chargeElapsed = 0.0;
    var burstElapsed = 0.0;
    var fadeElapsed = 0.0;
    var burstKick = 0.0;
    var burstCount = 0;
    var done = false;

    // 3 khe chop cuc bo trong may (gioi han <= 3 lan/giay => khoang cach toi thieu 0.36s)
    var flashes = [
      { x: 0.0, y: 0.49, r: 0.33, age: 1.0, dur: 0.28, amp: 0.0 },
      { x: -0.58, y: 0.54, r: 0.30, age: 1.0, dur: 0.26, amp: 0.0 },
      { x: 0.56, y: 0.50, r: 0.30, age: 1.0, dur: 0.26, amp: 0.0 }
    ];
    var flashCursor = 0;
    var nextFlashTimer = 0.42;

    function triggerFlash(behindDrum, boost) {
      var fl = flashes[flashCursor];
      flashCursor = (flashCursor + 1) % flashes.length;
      if (behindDrum) {
        fl.x = DRUM_OVAL_NDC_X + (rand() - 0.5) * 0.24;
        fl.y = DRUM_OVAL_NDC_Y + (rand() - 0.5) * 0.22 * DRUM_OVAL_RATIO;
        fl.r = 0.32 + rand() * 0.11;
      } else {
        fl.x = (rand() - 0.5) * 1.65;
        fl.y = 0.22 + rand() * 0.68;
        fl.r = 0.26 + rand() * 0.14;
      }
      fl.age = 0.0;
      fl.dur = 0.20 + rand() * 0.14;
      fl.amp = boost ? 1.25 : (0.72 + rand() * 0.35);
    }

    // Trang thai tia set ngang trang tri
    var arcs = [];
    for (var ai = 0; ai < maxArcs; ai++) {
      arcs.push({
        active: false,
        age: 1.0,
        dur: 0.28,
        u0: -0.8,
        v0: 0.5,
        u1: 0.8,
        v1: 0.55,
        width: 0.11,
        seed: 1.0 + ai * 7.3
      });
    }
    var arcCursor = 0;
    var nextArcTimer = 1.1;

    var tmpP0 = new THREE.Vector3();
    var tmpP1 = new THREE.Vector3();
    var tmpCur = new THREE.Vector3();
    var tmpDir = new THREE.Vector3();
    var tmpPerp = new THREE.Vector3();
    var tmpPos = new THREE.Vector3();
    var tmpQuat = new THREE.Quaternion();
    var tmpScale = new THREE.Vector3();
    var tmpMat = new THREE.Matrix4();
    var baseCamQuat = CAM_FACE_QUAT.clone();
    var rollQuat = new THREE.Quaternion();
    var zAxis = new THREE.Vector3(0.0, 0.0, 1.0);
    var ovalNdcScale = CAM_ASPECT * DRUM_OVAL_RATIO;
    var invOvalNdcScale = 1.0 / ovalNdcScale;

    function rebuildArcBuffer(arcIndex, arc, alphaVal) {
      var posAttr = arcGeo.attributes.position;
      var alphaAttr = arcGeo.attributes.aAlpha;
      var posArr = posAttr.array;
      var alpArr = alphaAttr.array;
      var vBase = arcIndex * VERTS_PER_ARC;

      if (!arc.active || alphaVal <= 0.002) {
        for (var k = 0; k < VERTS_PER_ARC; k++) {
          alpArr[vBase + k] = 0.0;
        }
        return;
      }

      ndcToLocal(arc.u0, arc.v0, ARC_ZC, tmpP0);
      ndcToLocal(arc.u1, arc.v1, ARC_ZC, tmpP1);
      tmpDir.subVectors(tmpP1, tmpP0).normalize();
      tmpPerp.crossVectors(CAM_FWD, tmpDir).normalize();

      for (var s = 0; s <= ARC_SEGS; s++) {
        var f = s / ARC_SEGS;
        var env = Math.sin(f * Math.PI);
        var j1 = Math.sin(f * 19.0 + arc.seed * 3.1) * 0.42;
        var j2 = Math.sin(f * 37.0 + arc.seed * 7.7) * 0.24;
        var j3 = Math.cos(f * 53.0 + arc.seed * 2.3) * 0.14;
        var offset = (j1 + j2 + j3) * env * 0.65;

        tmpCur.lerpVectors(tmpP0, tmpP1, f);
        tmpCur.addScaledVector(tmpPerp, offset);

        var hw = arc.width * (0.35 + 0.65 * env);
        var vi = vBase + s * 2;
        var p3 = vi * 3;
        posArr[p3] = tmpCur.x - tmpPerp.x * hw;
        posArr[p3 + 1] = tmpCur.y - tmpPerp.y * hw;
        posArr[p3 + 2] = tmpCur.z - tmpPerp.z * hw;
        posArr[p3 + 3] = tmpCur.x + tmpPerp.x * hw;
        posArr[p3 + 4] = tmpCur.y + tmpPerp.y * hw;
        posArr[p3 + 5] = tmpCur.z + tmpPerp.z * hw;

        alpArr[vi] = alphaVal;
        alpArr[vi + 1] = alphaVal;
      }
    }

    function triggerArc(strong) {
      var arc = arcs[arcCursor];
      arcCursor = (arcCursor + 1) % maxArcs;
      var leftToRight = rand() < 0.5;
      var uLeft = -0.95 + rand() * 0.45;
      var uRight = 0.50 + rand() * 0.45;
      arc.u0 = leftToRight ? uLeft : uRight;
      arc.u1 = leftToRight ? uRight : uLeft;
      arc.v0 = 0.30 + rand() * 0.54;
      arc.v1 = 0.30 + rand() * 0.54;
      arc.age = 0.0;
      arc.dur = strong ? (0.28 + rand() * 0.12) : (0.20 + rand() * 0.10);
      arc.width = strong ? 0.145 : 0.105;
      arc.seed = rand() * 100.0;
      arc.active = true;
    }

    function onPhase(phase) {
      if (phase === 'charge') {
        currentPhase = 'charge';
        chargeElapsed = 0.0;
        done = false;
      } else if (phase === 'burst') {
        currentPhase = 'burst';
        burstCount += 1;
        burstKick = 1.0;
        done = false;
        // Moi lan game goi onPhase('burst'): kich 1 tia set ngang + chop sang sau trong
        triggerArc(true);
        triggerFlash(true, true);
      } else if (phase === 'fade') {
        currentPhase = 'fade';
        fadeElapsed = 0.0;
      }
    }

    function updateParticles(dt, opacity) {
      for (var i = 0; i < particleCount; i++) {
        var d = pData[i];
        if (d.kind === 1) {
          // Vanh tia tinh dien quay quanh vanh trong trong mat phang trong nghieng
          d.angle += dt * (d.speed + burstKick * 0.35);
          var rW = DRUM_WORLD_R * d.radMul;
          var ca = Math.cos(d.angle);
          var sa = Math.sin(d.angle);
          tmpPos.copy(drumSparkCenter);
          tmpPos.addScaledVector(DRUM_AXIS_X, ca * rW);
          tmpPos.addScaledVector(DRUM_AXIS_Y, sa * rW);

          rollQuat.setFromAxisAngle(zAxis, d.angle + 1.5707963 + d.rollOff);
          tmpQuat.copy(DRUM_QUAT).multiply(rollQuat);
          var sBoost = 1.0 + burstKick * 0.45;
          tmpScale.set(d.len * sBoost, d.wid * sBoost, 1.0);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          particleMesh.setMatrixAt(i, tmpMat);
        } else if (d.onRim) {
          // Hat quanh vanh trong: chuyen dong va nghieng theo cung mat phang trong
          d.angle += dt * (d.orbitRate + (d.orbitRate >= 0.0 ? 1.0 : -1.0) * burstKick * 0.18);
          var rRim = DRUM_WORLD_R * d.radMul;
          var cr = Math.cos(d.angle);
          var sr = Math.sin(d.angle);
          tmpPos.copy(drumPos);
          tmpPos.addScaledVector(DRUM_AXIS_X, cr * rRim);
          tmpPos.addScaledVector(DRUM_AXIS_Y, sr * rRim);
          tmpPos.addScaledVector(DRUM_NORMAL, d.normOff);

          rollQuat.setFromAxisAngle(zAxis, totalTime * 0.5 + i);
          tmpQuat.copy(DRUM_QUAT).multiply(rollQuat);
          var szRim = d.size * (0.72 + 0.28 * opacity) * (1.0 + burstKick * 0.22);
          tmpScale.set(szRim, szRim, 1.0);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          particleMesh.setMatrixAt(i, tmpMat);
        } else {
          // Hat khi bao tren troi: xoay nhe theo quy dao o-van quanh tam trong, ne vung giua san
          var du = d.u - DRUM_OVAL_NDC_X;
          var dv = d.v - DRUM_OVAL_NDC_Y;
          var stepA = dt * d.orbitRate;
          var cs = Math.cos(stepA);
          var sn = Math.sin(stepA);
          var nu = du * cs - dv * sn * invOvalNdcScale;
          var nv = du * sn * ovalNdcScale + dv * cs;
          d.u = DRUM_OVAL_NDC_X + nu;
          d.v = DRUM_OVAL_NDC_Y + nv;
          if (Math.abs(d.u) > 1.25 || Math.abs(d.v) > 1.15) {
            d.u = (rand() - 0.5) * 2.0;
            d.v = 0.18 + rand() * 0.85;
          }
          ndcToLocal(d.u, d.v, d.zc, tmpPos);
          rollQuat.setFromAxisAngle(zAxis, totalTime * 0.5 + i);
          tmpQuat.copy(baseCamQuat).multiply(rollQuat);
          var sz = d.size * (0.7 + 0.3 * opacity);
          tmpScale.set(sz, sz, 1.0);
          tmpMat.compose(tmpPos, tmpQuat, tmpScale);
          particleMesh.setMatrixAt(i, tmpMat);
        }
      }
      particleMesh.instanceMatrix.needsUpdate = true;
    }

    function update(dt, phase) {
      if (done) return;
      var safeDt = dt > 0.0 ? Math.min(dt, 0.1) : 0.0;
      totalTime += safeDt;

      // Neo chinh xac he truc root theo quaternion & vi tri camera that (neu co ctx.camera):
      // Mat Trong Dong 3D treo cao tren bau troi (NDC y = +0.61, mep duoi +0.37, cao han tren dau nhan vat),
      // khong bao gio che nhan vat va khong bi lech khi chinh cu ly camera (11.0m - 19.0m) hay luot nhanh.
      if (ctx.camera && ctx.camera.position) {
        root.quaternion.copy(ctx.camera.quaternion).multiply(INV_CAM_FACE_QUAT);
        tmpPos.copy(CAM_FWD).multiplyScalar(CAM_DIST).applyQuaternion(root.quaternion);
        root.position.copy(ctx.camera.position).add(tmpPos);
      } else if (ctx.origin) {
        root.position.copy(ctx.origin);
      }

      if (phase && phase !== currentPhase) {
        onPhase(phase);
      }

      var chargeProg = 0.0;
      var burstWeight = 0.0;
      var fadeProg = 0.0;

      if (currentPhase === 'charge') {
        chargeElapsed += safeDt * 1000.0;
        chargeProg = Math.min(chargeElapsed / chargeMs, 1.0);
        burstWeight = chargeProg * 0.35;
      } else if (currentPhase === 'burst') {
        burstElapsed += safeDt * 1000.0;
        chargeProg = 1.0;
        burstWeight = 1.0;
      } else if (currentPhase === 'fade') {
        fadeElapsed += safeDt * 1000.0;
        chargeProg = 1.0;
        fadeProg = Math.min(fadeElapsed / fadeMs, 1.0);
        burstWeight = 1.0 - fadeProg;
        if (fadeProg >= 1.0) {
          done = true;
        }
      }

      burstKick = Math.max(0.0, burstKick - safeDt * 1.55);

      // Nhip sang don dap cua mat trong, manh va nhanh hon moi lan onPhase('burst')
      var urgency = Math.min(burstCount, 6);
      var pulseFreq = 3.2 + urgency * 0.65;
      var pulseWave = 0.5 + 0.5 * Math.sin(totalTime * pulseFreq);
      pulseWave = pulseWave * pulseWave;
      var drumOpacity = 0.0;
      if (currentPhase === 'charge') {
        drumOpacity = Math.pow(chargeProg, 1.35) * 0.62;
      } else if (currentPhase === 'burst') {
        drumOpacity = 0.94;
      } else {
        drumOpacity = 0.94 * (1.0 - fadeProg) * (1.0 - fadeProg);
      }

      // Lich chop cuc bo trong may (<= 3 lan/giay)
      if (currentPhase === 'burst' || (currentPhase === 'charge' && chargeProg > 0.45)) {
        nextFlashTimer -= safeDt;
        if (nextFlashTimer <= 0.0) {
          triggerFlash(rand() < 0.42, false);
          // 0.38s .. 0.82s => toi da ~2.6 lan/giay (khong bao gio qua 3 lan/giay)
          nextFlashTimer = 0.38 + rand() * 0.44;
        }
      }

      // Lich tia set ngang trang tri trong pha burst
      if (currentPhase === 'burst') {
        nextArcTimer -= safeDt;
        if (nextArcTimer <= 0.0) {
          triggerArc(false);
          nextArcTimer = 1.25 + rand() * 1.45;
        }
      }

      // Cap nhat 3 khe chop may
      var flUniforms = [
        cloudBackMat.uniforms.uFlash0.value,
        cloudBackMat.uniforms.uFlash1.value,
        cloudBackMat.uniforms.uFlash2.value
      ];
      for (var fi = 0; fi < flashes.length; fi++) {
        var fl = flashes[fi];
        fl.age += safeDt;
        var flInt = 0.0;
        if (fl.age < fl.dur) {
          var nf = fl.age / fl.dur;
          var attack = Math.min(nf / 0.14, 1.0);
          var decay = Math.pow(1.0 - nf, 1.7);
          var flicker = 0.72 + 0.28 * Math.sin(nf * 28.0);
          flInt = attack * decay * flicker * fl.amp * (1.0 - fadeProg);
        }
        flUniforms[fi].set(fl.x, fl.y, fl.r, flInt);
      }

      // Cap nhat uniform may hau canh
      cloudBackMat.uniforms.uTime.value = totalTime;
      cloudBackMat.uniforms.uCharge.value = chargeProg;
      cloudBackMat.uniforms.uFade.value = fadeProg;
      cloudBackMat.uniforms.uBurst.value = burstWeight;
      cloudBackMat.uniforms.uKick.value = burstKick;

      // Cap nhat uniform trong dong
      drumMat.uniforms.uTime.value = totalTime;
      drumMat.uniforms.uOpacity.value = drumOpacity;
      drumMat.uniforms.uPulse.value = pulseWave * burstWeight;
      drumMat.uniforms.uKick.value = burstKick;

      // Cap nhat may tien canh (mid/high)
      if (cloudFrontMat) {
        cloudFrontMat.uniforms.uTime.value = totalTime;
        cloudFrontMat.uniforms.uAlpha.value = chargeProg * (1.0 - fadeProg);
      }

      // Cap nhat tia set ngang
      for (var ai = 0; ai < maxArcs; ai++) {
        var arc = arcs[ai];
        var arcAlpha = 0.0;
        if (arc.active) {
          arc.age += safeDt;
          if (arc.age >= arc.dur) {
            arc.active = false;
          } else {
            var an = arc.age / arc.dur;
            var flickA = 0.7 + 0.3 * Math.sin(an * 42.0);
            arcAlpha = Math.pow(1.0 - an, 1.4) * flickA * (1.0 - fadeProg);
          }
        }
        rebuildArcBuffer(ai, arc, arcAlpha);
      }
      arcGeo.attributes.position.needsUpdate = true;
      arcGeo.attributes.aAlpha.needsUpdate = true;

      // Cap nhat hat khi bao, hat quanh vanh va tia tinh dien
      var pOpacity = chargeProg * (1.0 - fadeProg);
      particleMat.uniforms.uTime.value = totalTime;
      particleMat.uniforms.uOpacity.value = pOpacity;
      particleMat.uniforms.uKick.value = burstKick;
      updateParticles(safeDt, pOpacity);
    }

    function isDone() {
      return done;
    }

    function dispose() {
      if (root.parent) {
        root.parent.remove(root);
      }
      cloudBackMat.dispose();
      drumMat.dispose();
      if (cloudFrontMat) {
        cloudFrontMat.dispose();
      }
      arcGeo.dispose();
      arcMat.dispose();
      particleMesh.geometry.dispose();
      particleMesh.dispose();
      particleMat.dispose();
    }

    return {
      update: update,
      onPhase: onPhase,
      isDone: isDone,
      dispose: dispose
    };
  }
};

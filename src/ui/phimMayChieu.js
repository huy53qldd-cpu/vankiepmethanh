// Máy chiếu của phim mở đầu: một tấm hình phủ màn, tranh có gần xa, mây trôi, lửa bập bùng, đổi dần từ tranh này sang tranh kia.
const DINH = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const MAU = `precision highp float;
varying vec2 v;
uniform sampler2D A, B, M, T;
uniform float uMan, uAnh, uZoom, uXoay, uT, uHien, uMem, uMo, uSang, uMau, uTho, uChay, uTroi, uMat, uLo, uVet, uNhieu, uCoB, uNhip;
uniform vec2 uCam, uGan, uHuong;
uniform vec3 uNhuom, uMep, uSongMau;
uniform vec4 uSong;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float mây(vec2 p){ return n(p)*.55 + n(p*2.1+7.)*.3 + n(p*4.3+3.)*.15; }
vec3 lay(sampler2D s, vec2 u, vec2 d, float a, float b, float w){ return mix(texture2D(s, u-d*a).rgb, texture2D(s, u-d*b).rgb, w); }
void main(){
  vec2 p = (v-.5)*vec2(uMan,1.);
  float c = cos(uXoay), s = sin(uXoay);
  p = mat2(c,-s,s,c)*p/(uZoom*max(uMan/uAnh, 1.));
  vec2 u = uCam + p/vec2(uAnh,1.);
  vec2 g = u;
  for(int i=0;i<2;i++) g = u + (texture2D(M,g).r-.45)*uGan;
  u = clamp(g, .002, .998);
  vec3 m = texture2D(M,u).rgb;
  // Lửa: hình rung nhẹ theo hơi nóng
  float ch = m.b*uChay;
  u += vec2(sin(u.y*70.-uT*7.)+sin(u.y*41.-uT*4.3), cos(u.x*50.+uT*5.)*.5)*.0011*ch*vec2(1./uAnh,1.);
  // Mây, khói, nước trôi: hai lượt lệch pha trộn vào nhau nên không thấy chỗ lặp
  vec2 d = (uHuong + (vec2(n(u*5.+uT*.05), n(u*5.+9.))-.5)*1.4)*uTroi*m.g*vec2(1./uAnh,1.);
  float a = fract(uT*.16), b = fract(a+.5), w = abs(1.-2.*a);
  vec3 mau = lay(A, u, d, a-.5, b-.5, w);
  float vien = 0.;
  if(uCoB > .5){
    float o = texture2D(T,u).r;
    float k = uHien;
    if(o > .03){
      float q = o + (mây(u*vec2(uAnh,1.)*11.)-.5)*uNhieu;
      k = clamp((uHien*(1.+2.*uMem+uNhieu)-uMem-uNhieu*.5 - q)/(2.*uMem)+.5, 0., 1.);
      k = k*k*(3.-2.*k);
      vien = 4.*k*(1.-k);
      k = max(k, uTho*(o > .84 ? .22 : 1.)*pow(.5+.5*sin(uT*1.5-o*14.), 3.));
    }
    mau = mix(mau, lay(B, u, d, a-.5, b-.5, w), k);
    mau += uMep*vien*(.35+mau);
    if(o > .84) mau *= 1.+uLo*2.2;
  }
  mau *= 1.+ch*(.22+.3*sin(uT*9.+u.x*30.)*n(vec2(uT*5.,u.x*9.)));
  if(uNhip > 0.) { float x = fract(uT*uNhip); mau += mau*m.b*(exp(-x*7.)+.6*exp(-abs(x-.28)*16.))*1.3; }
  // Vết nứt trên lưỡi Tịch Diệt sáng dần
  if(uVet < 1.) mau *= mix(1., smoothstep(-.12, .1, uVet*1.1-(u.y-.4)*1.8), m.b);
  // Vòng sáng lan
  vec2 e = (u-uSong.xy)*vec2(uAnh,1.);
  if(uSong.z > 0.) { float r = length(e), f = r*1.6-uT/uSong.w; f = fract(f); mau += uSongMau*uSong.z*exp(-r*2.6)*(pow(f,9.)+pow(1.-f,20.))*(.3+mau*1.6); mau += uSongMau*uSong.z*.35*exp(-r*r*34.); }
  float sg = dot(mau, vec3(.3,.55,.15));
  mau = mix(vec3(sg), mau, uMau)*uNhuom*uSang;
  // Mí mắt mở ra trong bóng tối
  if(uMat < 1.) { vec2 q = (v-.5)*vec2(uMan,1.); float r = 1.-q.x*q.x/.42; float he = uMat*.5*max(r,0.)*max(r,0.) - abs(q.y); mau *= smoothstep(0., .02+.12*uMat, he); }
  vec2 z = v-.5; mau *= 1.-smoothstep(.35,.95,length(z*vec2(1.15,1.)))*.6;
  mau += (h(v*917.+fract(uT))-.5)*.012;
  gl_FragColor = vec4(max(mau,0.), 1.)*uMo;
}`.replaceAll('mây', 'may');

const TEN = ['uMan', 'uAnh', 'uZoom', 'uXoay', 'uT', 'uHien', 'uMem', 'uMo', 'uSang', 'uMau', 'uTho', 'uChay', 'uTroi', 'uMat', 'uLo', 'uVet', 'uNhieu', 'uCoB', 'uNhip', 'uCam', 'uGan', 'uHuong', 'uNhuom', 'uMep', 'uSongMau', 'uSong', 'A', 'B', 'M', 'T'];

const tron = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k);
// Số cố định | [đầu, cuối] | {k: [[giây, giá trị], ...]}
export function gia(x, t, dai, macDinh) {
  if (x === undefined) return macDinh;
  if (typeof x === 'number') return x;
  if (Array.isArray(x)) {
    const k = Math.min(1, Math.max(0, t / dai));
    return tron(x[0], x[1], k);
  }
  const q = x.k;
  if (t <= q[0][0]) return q[0][1];
  for (let i = 1; i < q.length; i++) {
    if (t <= q[i][0]) {
      const k = (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]);
      return tron(q[i - 1][1], q[i][1], k * k * (3 - 2 * k));
    }
  }
  return q[q.length - 1][1];
}

export class MayChieu {
  constructor(canvas) {
    const gl = (this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }));
    if (!gl) throw new Error('Không có WebGL');
    const dich = (loai, ma) => {
      const s = gl.createShader(loai);
      gl.shaderSource(s, ma);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, dich(gl.VERTEX_SHADER, DINH));
    gl.attachShader(pr, dich(gl.FRAGMENT_SHADER, MAU));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    this.o = Object.fromEntries(TEN.map((n) => [n, gl.getUniformLocation(pr, n)]));
    ['A', 'B', 'M', 'T'].forEach((n, i) => gl.uniform1i(this.o[n], i));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.anh = new Map();
    this.trong = this.tao(null);
  }

  tao(im) {
    const gl = this.gl;
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, x);
    if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    return { x, ti: im ? im.width / im.height : 1 };
  }

  nap(ten, im) {
    this.anh.set(ten, this.tao(im));
  }

  bo(ten) {
    const a = this.anh.get(ten);
    if (a) this.gl.deleteTexture(a.x);
    this.anh.delete(ten);
  }

  xoa() {
    const gl = this.gl;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  // Vẽ cảnh c tại giây t trong cảnh, mo: độ hiện
  ve(c, t, mo, man, tChung) {
    const { gl, o } = this;
    const lay = (n) => this.anh.get(n) || this.trong;
    const A = lay(c.anh);
    [A, lay(c.sau || c.anh), lay(c.mask), lay(c.order)].forEach((a, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, a.x);
    });
    const d = c.dai;
    const g = (x, m) => gia(x, t, d, m);
    const xoay = (g(c.xoay, 0) * Math.PI) / 180;
    // Máy quay đi êm: vào chậm, ra chậm
    const k = Math.min(1.12, Math.max(0, t / d));
    const e = k < 1 ? k * 0.55 + k * k * (3 - 2 * k) * 0.45 : 1 + (k - 1) * 0.55;
    let [x, y, z] = c.may ? tron(c.may[0], c.may[1], e) : [0.5, 0.5, 1.05];
    const gan = c.gan ? [c.gan[0] + (c.gan[1] - c.gan[0]) * e, 0] : [0, 0];
    for (const [luc, manh] of c.rung || []) {
      const u = t - luc;
      if (u < 0 || u > 1.1) continue;
      const r = manh * Math.exp(-u * 4.5);
      x += Math.sin(u * 61) * r * 0.6;
      y += Math.cos(u * 47) * r;
    }
    // Không để lộ mép tranh
    const cs = Math.abs(Math.cos(xoay));
    const sn = Math.abs(Math.sin(xoay));
    const cao = 1 / Math.max(man / A.ti, 1);
    const canZ = Math.max((man * cs + sn) * cao / A.ti, (man * sn + cs) * cao) * 1.03;
    z = Math.max(z, canZ);
    const nx = Math.min(0.5, ((man * cs + sn) * cao) / z / A.ti / 2 + 0.006);
    const ny = Math.min(0.5, ((man * sn + cs) * cao) / z / 2 + 0.003);
    x = Math.min(1 - nx, Math.max(nx, x));
    y = Math.min(1 - ny, Math.max(ny, y));
    const f = (n, val) => gl.uniform1f(o[n], val);
    f('uMan', man);
    f('uAnh', A.ti);
    f('uZoom', z);
    f('uXoay', xoay);
    f('uT', tChung);
    f('uHien', g(c.hien, 0));
    f('uMem', c.mem ?? 0.05);
    f('uMo', mo);
    f('uSang', g(c.sangChung, 1));
    f('uMau', g(c.mau, 1));
    f('uTho', g(c.tho, 0));
    f('uChay', c.chay ?? 0);
    f('uTroi', c.troi ?? 0);
    f('uMat', g(c.mat, 1));
    f('uLo', g(c.lo, 0));
    f('uVet', g(c.vet, 1));
    f('uNhieu', c.nhieu ?? 0);
    f('uCoB', c.sau ? 1 : 0);
    f('uNhip', c.nhip ?? 0);
    gl.uniform2f(o.uCam, x, y);
    gl.uniform2f(o.uGan, ...gan);
    gl.uniform2f(o.uHuong, ...(c.huong || [0, 0]));
    gl.uniform3f(o.uNhuom, ...g(c.nhuom, [1, 1, 1]));
    gl.uniform3f(o.uMep, ...(c.mep || [0, 0, 0]));
    gl.uniform3f(o.uSongMau, ...(c.songMau || [0, 0, 0]));
    gl.uniform4f(o.uSong, ...(c.song || [0, 0, 0, 1]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  huy() {
    for (const n of [...this.anh.keys()]) this.bo(n);
    this.gl.getExtension('WEBGL_lose_context')?.loseContext(); // trả bộ nhớ ngay cho game
  }
}

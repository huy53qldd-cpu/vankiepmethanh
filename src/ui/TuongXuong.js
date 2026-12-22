import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { taiHieuUng, Vong, Rong, DanHac, tiaMat } from './TuongHieuUng.js';
import { VaiNhe } from './VaiNhe.js';
import urlNam from '../assets/thien-than-binh/ttb_nam_xuong.glb?url';
import urlNu from '../assets/thien-than-binh/ttb_nu_xuong.glb?url';
import { makeHero, loadArm } from '../render/hero.js';
import combo from '../data/combo.json';
import vuKhi from '../data/skills/main_weapons.json';

// Hai nhân vật của màn chọn tướng, chuyển động bằng khung xương (HUY chốt 2026-12-21, bỏ clip AI).
// Kịch bản: tượng xám nhắm mắt → mở mắt sáng → rồng, vòng vàng (Nam) / tay trái giơ, đàn hạc (Nữ) → bay lên →
// múa bằng đúng bộ động tác diễn viên thật của game (Nam: Thương ds_gi, Nữ: Chuỗi Cườm ps_cc) → bay lơ lửng tới khi sang màn sau.
// Dáng tượng và dáng lơ lửng dựng bằng code (Khung), lúc múa thì hero.js lái xương, hai bên hòa vào nhau.
// Tọa độ trong bảng dáng tính theo người (mét): x dương là bên TRÁI của nhân vật, y lên, z ra trước mặt.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const loader = new GLTFLoader();
const v1 = V(), v2 = V(), v3 = V(), v4 = V();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
const eu = new THREE.Euler();
const smooth = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x));
const lerp = THREE.MathUtils.lerp;

// ===== Bộ xương: xoay từng khớp quanh trục của người ở dáng gốc, tính ngược tay theo điểm nắm =====
class Khung {
  constructor(scene) {
    this.root = scene;
    this.b = {};
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (o.isSkinnedMesh) {
        this.skin = o;
        o.frustumCulled = false;
      }
      if (!o.isBone) return;
      const n = o.name.replace(/^mixamorig:?/, '');
      this.b[n] = Object.assign(o, { g: { l: o.quaternion.clone(), lp: o.position.clone(), w: o.getWorldQuaternion(new THREE.Quaternion()), p: o.getWorldPosition(V()) } });
    });
    for (const o of Object.values(this.b)) o.g.cha = o.parent.getWorldQuaternion(new THREE.Quaternion());
    this.tay = { L: this._tay('Left', 'Bone_030', 1), R: this._tay('Right', 'Bone_028', -1) };
  }

  _tay(s, van, dau) {
    const p = (n) => this.b[s + n].g.p;
    const h = p('Hand');
    const y = p('HandIndex1').clone().add(p('HandMiddle1')).multiplyScalar(0.5).sub(h).normalize();
    const z = p('HandIndex1').clone().sub(p('HandMiddle1'));
    z.addScaledVector(y, -z.dot(y)).normalize();
    const f = new THREE.Quaternion().setFromRotationMatrix(m1.makeBasis(v1.crossVectors(y, z), y, z));
    return {
      s, dau,
      vai: this.b[s + 'Arm'], khuyu: this.b[s + 'ForeArm'], ban: this.b[s + 'Hand'], van: this.b[van],
      l1: p('Arm').distanceTo(p('ForeArm')), l2: p('ForeArm').distanceTo(h),
      khungGoc: f.invert().multiply(this.b[s + 'Hand'].g.w).normalize(), // khung bàn tay → xoay của xương bàn tay
      huong: V(0, -1, 0),
    };
  }

  veGoc() {
    for (const o of Object.values(this.b)) {
      o.quaternion.copy(o.g.l);
      o.position.copy(o.g.lp);
    }
  }

  // Xoay thêm (rx, ry, rz) quanh trục của người, đi theo xương mẹ
  xoay(n, rx = 0, ry = 0, rz = 0) {
    const o = this.b[n];
    q1.setFromEuler(eu.set(rx, ry, rz, 'YXZ'));
    q2.copy(o.g.cha).invert().multiply(q1).multiply(o.g.cha);
    o.quaternion.premultiply(q2);
  }

  // Vị trí, hướng xoay của xương trong hệ của người (this.root)
  cho(o, out) {
    return this.root.worldToLocal(o.getWorldPosition(out));
  }

  datXoay(o, q) {
    // q: xoay mong muốn trong hệ của người
    this.root.getWorldQuaternion(q3).multiply(q);
    o.parent.getWorldQuaternion(q2).invert();
    o.quaternion.copy(q2.multiply(q3));
    o.updateMatrixWorld(true);
  }

  layXoay(o, out) {
    this.root.getWorldQuaternion(out).invert();
    return out.multiply(o.getWorldQuaternion(q3));
  }

  _quay(o, tu, den) {
    // xoay xương o sao cho hướng `tu` (đang có) trùng hướng `den`
    const q = this.layXoay(o, new THREE.Quaternion());
    this.datXoay(o, q.premultiply(q1.setFromUnitVectors(tu.normalize(), den.normalize())));
  }

  // Đưa cổ tay tới `co`, khuỷu nghiêng về phía `cuc`
  ik(t, co, cuc) {
    const S = this.cho(t.vai, V());
    const d = v1.subVectors(co, S);
    const L = Math.min(d.length(), (t.l1 + t.l2) * 0.995);
    d.normalize();
    const a = (t.l1 * t.l1 - t.l2 * t.l2 + L * L) / (2 * L);
    const h = Math.sqrt(Math.max(0, t.l1 * t.l1 - a * a));
    const n = v2.copy(cuc).addScaledVector(d, -cuc.dot(d)).normalize();
    const E = V().copy(S).addScaledVector(d, a).addScaledVector(n, h);
    const W = V().copy(S).addScaledVector(d, L);
    this._quay(t.vai, this.cho(t.khuyu, V()).sub(S), E.clone().sub(S));
    const E2 = this.cho(t.khuyu, V());
    this._quay(t.khuyu, this.cho(t.ban, V()).sub(E2), W.sub(E2));
    return E2;
  }

  // Bàn tay theo khung: y = hướng ngón, z = phía ngón cái
  _ban(t, y, z) {
    m1.makeBasis(v1.crossVectors(y, z), y, z);
    q1.setFromRotationMatrix(m1).multiply(t.khungGoc);
    this.datXoay(t.ban, q1.clone());
    // Xương chống vặn cẳng tay nhận nửa góc xoắn của cổ tay
    const o = t.van;
    o.quaternion.copy(o.g.l);
    const lech = t.ban.quaternion.clone().multiply(t.ban.g.l.clone().invert());
    const truc = v3.copy(t.ban.g.lp).normalize();
    const c = v4.set(lech.x, lech.y, lech.z).dot(truc);
    const goc = 2 * Math.atan2(c, lech.w);
    o.quaternion.premultiply(q1.setFromAxisAngle(truc, Math.atan2(Math.sin(goc), Math.cos(goc)) * 0.5));
  }

  // Nắm vào cán: `cho` điểm nắm, `can` hướng cán (về phía mũi, ngón cái luôn chỉ về mũi), `cuc` hướng khuỷu
  nam(t, cho, can, cuc) {
    const y = t.huong;
    const S = this.cho(t.vai, V());
    for (let i = 0; i < 5; i++) {
      const long = V().crossVectors(y, can).multiplyScalar(t.dau); // mặt lòng bàn tay
      const co = V().copy(cho).addScaledVector(y, -0.082).addScaledVector(long, -0.03);
      const E = i ? this.ik(t, co, cuc) : S;
      const f = co.sub(E);
      f.addScaledVector(can, -f.dot(can));
      if (f.lengthSq() > 1e-4) y.lerp(f.normalize(), i ? 0.6 : 1).normalize();
      y.addScaledVector(can, -y.dot(can)).normalize();
    }
    this._ban(t, y, can);
    this.gap(t, 1);
  }

  gap(t, k) {
    // Gập ngón quanh trục ngón cái của bàn tay
    const truc = V(0, 0, -t.dau).applyQuaternion(t.khungGoc.clone().invert());
    const banW = t.ban.g.w.clone();
    truc.applyQuaternion(banW); // trục gập trong hệ của người ở dáng gốc
    for (const [n, g] of [['Index1', 1.15], ['Index2', 1.35], ['Index3', 0.8], ['Middle1', 1.2], ['Middle2', 1.4], ['Middle3', 0.8], ['Thumb1', 0.3], ['Thumb2', -0.75], ['Thumb3', -1.0]]) {
      const o = this.b[t.s + 'Hand' + n];
      const x = truc.clone().applyQuaternion(o.g.cha.clone().invert());
      o.quaternion.copy(o.g.l).premultiply(q1.setFromAxisAngle(x, g * k));
    }
  }
}

// ===== Dáng tượng và dáng lơ lửng của Nam =====
// lung, dau: [gập trước, xoay, nghiêng]; duiT/duiP: [ra sau (+), xoay, dạng]; goiT/goiP: gập gối; muiT/muiP: duỗi mũi chân
// tay: chỗ tay phải nắm cán; huong: hướng cán (về mũi); nam: tay cách đốc bao nhiêu mét
const DUNG = {
  lung: [0, 0, 0], dau: [0, 0, 0], duiT: [0, 0, 0], duiP: [0, 0, 0], goiT: 0, goiP: 0, muiT: 0, muiP: 0,
  tay: [-0.44, 1.1, 0.16], huong: [0, 1, 0.02], nam: 1.08, khuyuP: [-0.7, -0.5, -0.4],
};
const BAY = { ...DUNG, duiT: [-0.12, 0, 0.03], duiP: [0.05, 0, -0.03], goiT: 0.3, goiP: 0.18, muiT: 0.6, muiP: 0.65, lung: [-0.05, 0, 0], dau: [0.04, 0, 0] };
const tronDang = (a, b, k) => Object.fromEntries(Object.entries(a).map(([n, x]) => [n, Array.isArray(x) ? x.map((y, i) => lerp(y, b[n][i], k)) : lerp(x, b[n], k)]));

// ===== Bài múa: nhịp đánh thật của game, chạy chậm lại một chút cho dễ ngắm =====
// nhip: giây mỗi đòn (Thương lấy đúng tốc độ đánh thật); toc: tốc độ chiếu; vong: múa mấy lượt
const MUA = {
  ds_gi: { nhip: 1 / vuKhi.data.find((w) => w.id === 'ds_gi').attackSpeed, toc: 0.72, vong: 2 },
  ps_cc: { nhip: 0.95, toc: 0.85, vong: 2, ra: 0.44 }, // ra: giây đưa chưởng, chậm mà có lực
};
const VAO = 0.3, RA = 0.55; // giây hòa vào, hòa ra
function baiMua(id) {
  const { nhip: goc, toc, vong, ra } = MUA[id];
  const buoc = combo.weapons[id];
  const ds = [];
  let t = 0;
  for (let i = 0; i < buoc.length * vong; i++) {
    const s = buoc[i % buoc.length];
    const da = goc * ((s.time || s.finisher?.time || 1) - 1);
    const until = goc + da;
    ds.push({ t, pose: s.pose, windup: da, until, release: da + Math.min(ra || s.contact, goc * 0.48), sau: buoc[(i + 1) % buoc.length].pose });
    t += until;
  }
  return { ds, toc, dai: t / toc };
}

// ===== Chất liệu: tượng đá xám <-> màu thật =====
// Mắt vẽ thẳng trong vật liệu theo tọa độ gốc của mặt: nhắm (mí da, hàng mi cong) khi là tượng, rực sáng khi thức tỉnh
function daXam(mat, u, coMat) {
  mat.customProgramCacheKey = () => `tuong${coMat}`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    if (coMat) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGoc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGoc = position;');
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uXam, uToi, uDa;
        ${coMat ? `varying vec3 vGoc; uniform float uMo; uniform vec4 uMat; uniform vec3 uMi; uniform float uXech;
        vec2 toaMat() { float x = abs(vGoc.x) - uMat.x; return vec2(x, vGoc.y - uMat.y - x * uXech) / uMat.zw; }` : ''}`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - uXam; roughnessFactor = mix(roughnessFactor, 0.85, uXam);')
      .replace('#include <map_fragment>', `#include <map_fragment>
        ${coMat ? `if (vGoc.z > 0.02) {
          vec2 e = toaMat();
          float mi = smoothstep(1.35, 0.95, length(e * vec2(0.85, 0.8))) * (1.0 - uMo);
          float mep = e.y + 0.55 - 0.5 * e.x * e.x;
          float hang = smoothstep(0.24, 0.06, abs(mep)) * smoothstep(1.12, 0.85, abs(e.x));
          diffuseColor.rgb = mix(diffuseColor.rgb, uMi * (1.0 - 0.8 * hang) * (1.0 - 0.12 * smoothstep(0.3, 1.0, e.y)), mi);
        }` : ''}
        float xamL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 1.0) * (0.10 + 0.42 * pow(xamL, 0.6)) * uDa, uXam) * uToi;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${coMat ? `if (vGoc.z > 0.02) {
          vec2 e = toaMat();
          float hanh = abs(e.y) - 0.85 * (1.0 - e.x * e.x);
          float d = smoothstep(0.12, -0.35, hanh) * step(abs(e.x), 1.0);
          totalEmissiveRadiance += (vec3(1.0, 0.86, 0.55) * 5.0 * d + vec3(1.0, 0.5, 0.12) * 0.35 * exp(-dot(e, e) * 0.7)) * uMo;
        }` : ''}`);
  };
}

export async function taiTuong() {
  const [nam, nu, fx] = await Promise.all([...[urlNam, urlNu].map((u) => loader.loadAsync(u)), taiHieuUng(), loadArm('ttb_kich'), loadArm('ps_cc')]);
  return { nam, nu, fx };
}

class Tuong {
  // mat: { tam: [x, y, nửa rộng, nửa cao], xech, mi: màu mí, z: mặt trước con mắt } đo trên lưới gốc
  constructor(g, gltf, envMap, da, mat, vu) {
    this.nhom = new THREE.Group();
    this.hero = makeHero(g, { gltf, chi: [vu.mon] });
    this.hero.setWeapon(vu.id, vu.mon);
    const goc = this.hero.root;
    this.than = new THREE.Group(); // bay lên, xoay người
    this.than.scale.setScalar(1 / goc.scale.x);
    const cu = goc.scale.x;
    goc.scale.setScalar(1);
    goc.updateMatrixWorld(true);
    this.k = new Khung(goc.children.find((o) => o.getObjectByProperty('isSkinnedMesh', true)));
    goc.scale.setScalar(cu);
    this.than.add(goc);
    this.nhom.add(this.than);
    this.vk = goc.getObjectByName(vu.ten);
    this.vkMua = { p: V(), q: new THREE.Quaternion() };
    this.bai = baiMua(vu.id);
    this.xuong = this.hero.bones;
    this.dangA = this.xuong.map((b) => ({ q: new THREE.Quaternion(), p: V() }));
    this.u = { uXam: { value: 1 }, uToi: { value: 1 }, uDa: { value: da },
      uMo: { value: 0 }, uMat: { value: new THREE.Vector4(...mat.tam) }, uXech: { value: mat.xech }, uMi: { value: new THREE.Color(mat.mi) } };
    this.lop(this.k.root, envMap, 1);
    this.lop(this.vk, envMap);
    this.tia = [1, -1].map((d) => {
      const s = tiaMat();
      const h = this.k.b.Head;
      this.k.veGoc();
      goc.updateMatrixWorld(true);
      s.position.copy(h.worldToLocal(this.k.root.localToWorld(V(d * mat.tam[0], mat.tam[1], mat.z))));
      h.add(s);
      return s;
    });
    this.t = 0;
    this.dong = 0; // giây trôi chung cho hơi thở, vải
    this.buoc = -1;
  }

  // Độ hòa của bài múa ở giây t (0 dáng tượng / lơ lửng, 1 đang múa)
  doMua(t) {
    const s = t - this.batDau;
    return smooth(s / VAO) * (1 - smooth((s - this.bai.dai + 0.15) / RA));
  }

  // Cho hero.js đánh tiếp dt giây của bài múa
  mua(t, dt) {
    const s = (t - this.batDau) * this.bai.toc;
    let i = -1;
    this.bai.ds.forEach((b, n) => { if (s >= b.t) i = n; });
    if (i !== this.buoc) {
      const b = this.bai.ds[i];
      if (b) this.hero.play(b.pose, b.windup, b.until, i + 1 < this.bai.ds.length ? b.sau : null, b.release);
      this.buoc = i;
    }
    if (this.vkMua.co) {
      this.vk.position.copy(this.vkMua.p);
      this.vk.quaternion.copy(this.vkMua.q);
    }
    this.hero.update(dt * this.bai.toc, { speed: 0, run: 0, calm: false, glow: '#d9a441' });
    this.vkMua.p.copy(this.vk.position);
    this.vkMua.q.copy(this.vk.quaternion);
    this.vkMua.co = true;
  }

  luuDang() {
    this.xuong.forEach((b, i) => {
      this.dangA[i].q.copy(b.quaternion);
      this.dangA[i].p.copy(b.position);
    });
  }

  // Hòa từ dáng đã lưu (0) sang dáng đang có (1)
  hoaDang(w) {
    this.xuong.forEach((b, i) => {
      b.quaternion.copy(q1.copy(this.dangA[i].q).slerp(b.quaternion, w));
      b.position.copy(v1.copy(this.dangA[i].p).lerp(b.position, w));
    });
    this.hero.root.updateMatrixWorld(true);
  }

  // Mắt mở dần (0 nhắm, 1 rực sáng)
  mat(k) {
    this.u.uMo.value = k;
    const nhay = 0.92 + 0.08 * Math.sin(this.dong * 7);
    for (const s of this.tia) {
      s.visible = k > 0.01;
      s.material.opacity = k * 0.8 * nhay;
      s.scale.setScalar((0.13 + 0.07 * Math.exp(-((this.t - 0.9) ** 2) * 6)) * k * nhay / this.k.b.Head.getWorldScale(v1).x * this.nhom.getWorldScale(v2).x);
    }
  }

  lop(goc, envMap, coMat = 0) {
    goc.traverse((o) => {
      if (!o.isMesh) return;
      if (coMat && !o.isSkinnedMesh) return;
      if (o.material.type === 'ShaderMaterial' || o.material.blending === THREE.AdditiveBlending) return;
      o.castShadow = true;
      o.material.color.set('#fff');
      if (coMat) o.material.emissive.set('#000');
      if (coMat) o.material.emissiveMap = null;
      o.material.envMap = envMap || null;
      o.material.envMapIntensity = 0.7;
      daXam(o.material, this.u, coMat);
    });
  }
}

export class TuongNam extends Tuong {
  constructor(tai, envMap) {
    super('nam', tai.nam, envMap, 1.5, { tam: [0.0345, 1.6565, 0.0175, 0.0062], xech: 0.18, mi: '#a8735a', z: 0.16 }, { id: 'ds_gi', mon: 'ttb_kich', ten: 'can_ttb_kich' });
    this.batDau = 3.6;
    this.het = this.batDau + this.bai.dai + RA;
    this.vong = new Vong(tai.fx.vong);
    this.rong = new Rong(tai.fx.rong);
    this.nhom.add(this.vong.mesh, this.rong.mesh);
    this.dat(0);
  }

  // Dáng tượng (k = 0) tới dáng lơ lửng (k = 1), tay phải cầm kích dựng đứng
  dang(e) {
    const { k } = this;
    const d = tronDang(DUNG, BAY, e);
    const tho = Math.sin(this.dong * 1.7);
    k.veGoc();
    for (const n of ['Spine', 'Spine1', 'Spine2']) k.xoay(n, d.lung[0] / 3 + e * tho * 0.006, d.lung[1] / 3, d.lung[2] / 3);
    for (const n of ['Neck', 'Head']) k.xoay(n, d.dau[0] / 2, d.dau[1] / 2, d.dau[2] / 2);
    const lac = e * 0.03 * Math.sin(this.dong * 1.2 + 0.7);
    k.xoay('LeftUpLeg', ...d.duiT);
    k.xoay('RightUpLeg', ...d.duiP);
    k.xoay('LeftLeg', d.goiT + lac);
    k.xoay('RightLeg', d.goiP - lac);
    k.xoay('LeftFoot', d.muiT);
    k.xoay('RightFoot', d.muiP);
    k.gap(k.tay.L, 0.25);
    this.hero.root.updateMatrixWorld(true);
    // Cán kích đặt trước, tay phải tìm tới cán
    const can = V(...d.huong).normalize();
    const R = k.tay.R;
    R.huong.set(0.3, -0.1, 1);
    k.nam(R, V(...d.tay).add(v1.set(0, tho * 0.004 * e, 0)), can, V(...d.khuyuP).normalize());
    const long = V().crossVectors(R.huong, can).multiplyScalar(R.dau);
    const cho = k.cho(R.ban, V()).addScaledVector(R.huong, 0.082).addScaledVector(long, 0.03);
    this.vk.position.copy(cho).addScaledVector(can, this.vk.userData.buttLen - d.nam);
    this.vk.quaternion.setFromUnitVectors(v1.set(0, 1, 0), can);
  }

  dat(t, dt = 0, ve = 0) {
    this.dong += dt;
    const con = 1 - ve;
    const bay = smooth((t - 2.3) / 1.2) * con;
    const w = this.doMua(t) * con;
    const R = this.k.tay.R.ban;
    if (w > 0.001) this.mua(t, dt);
    if (w < 0.999) {
      if (w > 0.001) {
        // Nhớ dáng đang múa và cách kích nằm trong tay phải, rồi hòa cả hai: tay phải không lúc nào rời cán
        this.hero.root.updateMatrixWorld(true);
        const tayB = m1.copy(R.matrixWorld).invert().multiply(this.vk.matrixWorld).clone();
        this.luuDang();
        this.dang(bay);
        this.vk.updateMatrixWorld(true);
        const tayA = m1.copy(R.matrixWorld).invert().multiply(this.vk.matrixWorld).clone();
        this.hoaDang(1 - w);
        const pA = V(), qA = new THREE.Quaternion(), pB = V(), qB = new THREE.Quaternion(), s = V();
        tayA.decompose(pA, qA, s);
        tayB.decompose(pB, qB, s);
        const M = new THREE.Matrix4().compose(pA.lerp(pB, w), qA.slerp(qB, w), s);
        M.premultiply(R.matrixWorld).premultiply(m1.copy(this.hero.root.matrixWorld).invert());
        M.decompose(this.vk.position, this.vk.quaternion, s);
      } else {
        this.buoc = -1;
        this.vkMua.co = false;
        this.dang(bay);
      }
    }
    // Lúc múa xoay người sang trái màn hình cho thấy trọn đường thương
    this.than.position.set(0.12 * w, bay * (0.2 + 0.03 * Math.sin(this.dong * 1.2)) + 0.1 * smooth((t - this.het + 0.4) / 1.4) * con, 0);
    this.than.rotation.y = QUAY_NAM * w;
    this.nhom.updateMatrixWorld(true);
  }

  hieuUng(t, mo, mat) {
    this.mat(smooth((t - 0.35) / 0.4) * mo);
    this.vong.dat(((t - 1) / 1.1) * mo, this.dong);
    this.rong.dat((t - 1.1) / 2.6, mo, this.dong, mat);
    const y = this.than.position.y * 0.8; // vòng, rồng bay lên cùng người
    this.vong.mesh.position.y = 1.32 + y;
    this.rong.mesh.position.y = y;
  }
}
const QUAY_NAM = -0.75;

export class TuongNu extends Tuong {
  constructor(tai, envMap) {
    super('nu', tai.nu, envMap, 0.8, { tam: [0.0365, 1.5885, 0.0175, 0.0066], xech: 0.08, mi: '#d9ae9c', z: 0.1 }, { id: 'ps_cc', mon: 'ps_cc', ten: 'ngoc_ps_cc' });
    this.batDau = 4.7;
    this.het = this.batDau + this.bai.dai + RA;
    this.vay = new VaiNhe(this.hero.skin, this.k, ['VayTruoc', 'VaySau', 'VayTrai', 'VayPhai']);
    this.doi = -1;
    // Mẫu gốc không có cẳng chân dưới váy: thêm ống quần lụa để bàn chân không lơ lửng khi váy bay
    this.ong = [];
    const lua = new THREE.MeshStandardMaterial({ color: 0x8a6a3e, roughness: 0.75, metalness: 0 });
    for (const s of ['Left', 'Right']) {
      for (const [tu, den, r1, r2, du] of [['Leg', 'Foot', 0.04, 0.034, 0.02]]) {
        const o = this.k.b[s + tu];
        const a = o.g.p, h = V().subVectors(this.k.b[s + den].g.p, a);
        const dai = h.length() + du;
        h.normalize();
        const g = new THREE.CapsuleGeometry(1, 0.001, 6, 14).scale(1, 1, 1);
        const P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const u = (1 - P.getY(i)) / 2; // 0 ở trên, 1 ở dưới
          const v = Math.hypot(P.getX(i), P.getZ(i)) || 1;
          const day = (r1 + (r2 - r1) * u) * (u < 0.02 || u > 0.98 ? 0.55 : 1);
          P.setXYZ(i, (P.getX(i) / v) * day, -u * dai, (P.getZ(i) / v) * day);
        }
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), h));
        g.translate(a.x, a.y, a.z);
        g.applyMatrix4(new THREE.Matrix4().compose(o.g.p, o.g.w, V(1, 1, 1)).invert());
        g.computeVertexNormals();
        const ong = new THREE.Mesh(g, lua);
        ong.visible = false;
        o.add(ong);
        this.ong.push(ong);
      }
    }
    this.hac = new DanHac(tai.fx.hac);
    this.nhom.add(this.hac.mesh);
    this.dat(0);
  }

  hieuUng(t, mo) {
    this.mat(smooth((t - 0.35) / 0.4) * mo);
    this.hac.dat(t - 2.2, mo);
    this.hac.mesh.position.y = this.than.position.y;
  }

  dang(gio, gio2, bay, w) {
    const { k } = this;
    k.veGoc();
    k.xoay('Spine1', -0.02 * bay + w(1.5, 0, 0.008), 0.05 * gio2);
    k.xoay('Spine2', w(1.5, 0.4, 0.008), 0.05 * gio2);
    k.xoay('Head', -0.03 * bay, 0.05 * gio2 + w(0.5, 0, 0.03), w(0.6, 1, 0.015));
    this.chanBay(bay, this.doi);
    k.xoay('RightArm', 0, 0, w(1.1, 0, 0.012));
    this.hero.root.updateMatrixWorld(true);
    // Tay trái giơ nhẹ, lòng bàn tay ngửa
    const L = k.tay.L;
    if (gio2 > 0) {
      const goc = [L.vai, L.khuyu, L.ban].map((o) => o.quaternion.clone());
      k.ik(L, V(0.4, 1.2 + w(1.1, 0.5, 0.012), 0.3), V(0.6, -0.8, -0.3).normalize());
      const y = V(0.62, 0.22, 0.75).normalize();
      const z = V().crossVectors(V(-0.1, 1, -0.15), y).normalize();
      k._ban(L, y, z);
      [L.vai, L.khuyu, L.ban].forEach((o, i) => o.quaternion.copy(goc[i].slerp(o.quaternion, gio2)));
      k.gap(L, 0.12 * gio2);
      this.hero.root.updateMatrixWorld(true);
    }
  }

  // Phong thái nữ vương: diễn viên hay khom lưng cúi đầu, dựng lưng thẳng, ngẩng mặt, giữ nguyên tay và bước chân
  uyNghi() {
    const { k } = this;
    this.hero.root.updateMatrixWorld(true);
    const ng = k.b.Spine2;
    const cuom = ng.worldToLocal(this.hero.root.localToWorld(v4.copy(this.vkMua.p)).clone());
    for (const [n, muc, ngang] of [['Hips', 0.55, 0], ['Spine1', 0.6, -0.03], ['Spine2', 0.65, -0.05], ['Head', 0.75, -0.06]]) {
      const o = k.b[n];
      const q = k.layXoay(o, new THREE.Quaternion());
      const quay = q.clone().multiply(q2.copy(o.g.w).invert());
      quay.set(0, quay.y, 0, quay.w).normalize();
      const dich = quay.multiply(q2.setFromEuler(eu.set(ngang, 0, 0))).multiply(o.g.w);
      k.datXoay(o, q.slerp(dich, muc));
      this.hero.root.updateMatrixWorld(true);
    }
    this.cuomP = this.hero.root.worldToLocal(ng.localToWorld(cuom)); // chuỗi cườm đi theo ngực đã dựng thẳng
  }

  // Chân tiên nữ đang bay: một đùi co lên khép sát chân kia, chân kia duỗi thẳng, chúc mũi, nhón gót.
  // e: độ bay; doi: -1 co chân trái, 1 co chân phải (ở giữa là hai chân khép lại lúc đổi)
  chanBay(e, doi) {
    const { k } = this;
    const s = this.dong;
    for (const n of CHAN) k.b[n].quaternion.copy(k.b[n].g.l);
    for (const [ben, dau] of [['Left', 1], ['Right', -1]]) {
      const co = smooth(-doi * dau) * (0.94 + 0.06 * Math.sin(s * 1.3)); // co đùi bao nhiêu
      const du = Math.sin(s * 1.1 + dau) * 0.03;
      k.xoay(`${ben}UpLeg`, e * (0.07 - 1.28 * co + du), e * -0.1 * dau * co, e * -dau * (0.075 + 0.13 * co));
      k.xoay(`${ben}Leg`, e * (0.1 + 1.85 * co - du));
      k.xoay(`${ben}Foot`, e * (0.85 - 0.1 * co), 0, e * dau * 0.04);
      k.xoay(`${ben}ToeBase`, e * 0.3);
    }
  }

  // Tóc, váy, tay áo: tính sau cùng, đè lên cả lúc múa
  vai(bay, w, m) {
    const { k } = this;
    for (const n of ['Toc', 'TayAoTrai', 'TayAoPhai']) k.b[n].quaternion.copy(k.b[n].g.l);
    this.hero.root.updateMatrixWorld(true);
    // Tóc buông theo trọng lực khi cúi, ngả; tóc và tay áo chỉ xoay ngang theo thân
    const huong = k.layXoay(k.b.Spine2, new THREE.Quaternion()).multiply(q1.copy(k.b.Spine2.g.w).invert());
    huong.set(0, huong.y, 0, huong.w).normalize();
    k.datXoay(k.b.Toc, k.layXoay(k.b.Toc, new THREE.Quaternion()).slerp(q1.copy(huong).multiply(q2.setFromEuler(eu.set(0.05 * bay + w(1.2, 0.6, 0.04), 0, w(0.8, 0, 0.04)))), 0.75));
    // Tay áo rộng luôn buông thẳng xuống dù tay giơ, vung nhanh thì bay trễ theo
    for (const [n, p, i] of [['TayAoTrai', 0, 0], ['TayAoPhai', 1.7, 1]]) {
      const o = k.b[n];
      const day = k.layXoay(o, new THREE.Quaternion());
      q1.setFromEuler(eu.set(w(1.2, p, 0.05), 0, w(1.0, p + 1, 0.05)));
      const muon = day.slerp(q1.premultiply(huong), 0.8 - 0.3 * m);
      const cu = (this.aoCu ??= [])[i];
      if (cu && m > 0.01) muon.copy(cu.slerp(muon, 1 - Math.exp(-(this.dtVai || 0) * 11)));
      this.aoCu[i] = muon.clone();
      k.datXoay(o, muon);
    }
  }

  dat(t, dt = 0, ve = 0) {
    this.dong += dt;
    this.dtVai = dt;
    const con = 1 - ve;
    const gio = smooth((t - 1) / 1.5) * con; // vải động dần sau khi thức tỉnh
    const gio2 = smooth((t - 1.4) / 1.3) * con; // tay trái
    const bay = smooth((t - 3.2) / 1.4) * con;
    const s = this.dong;
    const w = (tan, pha, bien) => gio * bien * Math.sin(s * tan + pha);
    const m = this.doMua(t) * con;
    this.doi = -1 + 2 * smooth((t - this.batDau - this.bai.dai / 2 + 0.3) / 1); // đổi chân lúc xoay vòng
    // Lướt theo vòng cung, giữa bài xoay trọn một vòng cho tà váy bung
    const pha = Math.min(1, Math.max(0, (t - this.batDau) / this.bai.dai));
    this.than.position.set(0.17 * Math.sin(pha * Math.PI * 2) * m, bay * (0.2 + 0.02 * Math.sin(s * 1.1)) + 0.07 * Math.sin(pha * Math.PI) * m, 0.2 * Math.sin(pha * Math.PI) * m);
    this.than.rotation.y = 0.25 * m - 0.5 * bay * (1 - m) + (t > this.batDau ? con * Math.PI * 2 * smooth((t - this.batDau - this.bai.dai / 2 + 0.55) / 1.5) : 0);
    this.nhom.updateMatrixWorld(true);
    if (m > 0.001) {
      this.mua(t, dt);
      this.uyNghi();
      this.chanBay(1, this.doi);
    }
    const cuom = this.vkMua;
    if (m < 0.999) {
      if (m > 0.001) {
        this.luuDang();
        this.dang(gio, gio2, bay, w);
        this.hoaDang(1 - m);
      } else {
        this.buoc = -1;
        cuom.co = false;
        this.dang(gio, gio2, bay, w);
      }
    }
    this.vai(bay, w, m);
    // Chuỗi cườm lơ lửng trên lòng bàn tay trái, hiện dần lúc giơ tay
    const cho = this.hero.root.worldToLocal(k_tam(this.k, v3));
    cho.y += 0.17 + 0.012 * Math.sin(s * 1.9);
    this.vk.position.copy(m > 0.001 ? cho.lerp(this.cuomP, m) : cho);
    q1.setFromEuler(eu.set(0, Math.sin(s * 1.4) * 0.3, -s * 0.5));
    this.vk.quaternion.copy(m > 0.001 ? q1.slerp(cuom.q, m) : q1);
    const hien = smooth((t - 2) / 0.9) * con;
    this.vk.visible = hien > 0.001;
    this.vk.scale.setScalar(Math.max(0.001, hien));
    this.nhom.updateMatrixWorld(true);
    // Chỉ chân đang duỗi mới có cổ chân; chân co giấu hẳn trong váy
    this.ong.forEach((o, i) => (o.visible = bay > 0.05 && (i ? this.doi < -0.6 : this.doi > 0.6)));
    this.vay.update(dt, this.nhom, t > 0 ? gio : 0);
  }
}
const CHAN = ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
// Giữa lòng bàn tay trái (tọa độ thế giới)
const k_tam = (k, out) => k.b.LeftHand.getWorldPosition(out).lerp(k.b.LeftHandMiddle1.getWorldPosition(v2), 0.8);

// Chờ màn hình vẽ xong một khung (trang bị ẩn thì không có khung nào, đi tiếp sau 60 ms)
const nhuong = () => new Promise((r) => {
  requestAnimationFrame(() => setTimeout(r));
  setTimeout(r, 60);
});

// ===== Cặp tượng trên sân khấu chọn tướng =====
const CHO = { nam: { x: -1.12, quay: 0.12, sang: 1 }, nu: { x: 1.12, quay: -0.12, sang: 0.36 } }; // chỗ đứng hai bên, hơi xoay vào giữa; sang: độ sáng màu thật (áo trắng của Nữ dễ chói)
const CO = 0.86; // cỡ người so với thật
const VE_TUONG = 0.8; // giây trở về dáng tượng khi bị bỏ chọn

export class CapTuong {
  constructor(renderer) {
    this.renderer = renderer;
    this.nhom = new THREE.Group();
    this.chon = null;
    this.tuong = null;
  }

  // Tải một lần, gọi lại không sao; lỗi mạng thì lần gọi sau tải lại
  tai() {
    this.dang ??= taiTuong().then(async (tai) => {
      const pm = new THREE.PMREMGenerator(this.renderer);
      this.env = pm.fromScene(new RoomEnvironment(), 0.04);
      pm.dispose();
      // Dựng từng người, nhường màn hình ở giữa để nút bấm không bị đơ
      await nhuong();
      const tuong = { nam: new TuongNam(tai, this.env.texture) };
      await nhuong();
      tuong.nu = new TuongNu(tai, this.env.texture);
      await nhuong();
      this.tuong = tuong;
      for (const [g, h] of Object.entries(this.tuong)) {
        h.nhom.position.x = CHO[g].x;
        h.nhom.rotation.y = CHO[g].quay;
        h.nhom.scale.setScalar(CO);
        h.u.uToi.value = 0;
        h.mo = 0;
        h.ve = 0;
        this.nhom.add(h.nhom);
      }
      if (this.chon) this.phat(this.chon);
    }).catch((e) => {
      this.dang = null;
      throw e;
    });
    return this.dang;
  }

  // Bỏ hai tượng khỏi bộ nhớ trước khi dựng map (iPhone hết bộ nhớ thì trang tự tải lại). Mở lại sảnh thì tải lại
  huy() {
    if (!this.tuong) return;
    const anh = new Set();
    this.nhom.traverse((o) => {
      o.geometry?.dispose();
      o.skeleton?.dispose();
      for (const m of [].concat(o.material || [])) {
        for (const t of Object.values(m)) if (t?.isTexture) anh.add(t);
        m.dispose();
      }
    });
    for (const t of anh) t.dispose();
    this.env.dispose();
    this.nhom.clear();
    this.tuong = this.dang = this.env = null;
  }

  phat(g) {
    this.chon = g;
    if (this.tuong) this.tuong[g].t = this.tuong[g].ve = 0;
  }

  xoaChon() {
    this.chon = null;
    for (const h of Object.values(this.tuong || {})) {
      h.t = h.ve = h.mo = 0;
      h.u.uXam.value = 1;
    }
  }

  update(dt, camera) {
    if (!this.tuong || !this.nhom.visible) return;
    for (const [g, h] of Object.entries(this.tuong)) {
      const on = this.chon === g;
      const e = 1 - Math.exp(-dt * 5);
      h.u.uXam.value += ((on ? 0 : 1) - h.u.uXam.value) * e;
      h.u.uToi.value += ((on ? CHO[g].sang : this.chon ? 0.55 : 1) - h.u.uToi.value) * e;
      h.mo += ((on ? 1 : 0) - h.mo) * (1 - Math.exp(-dt * (on ? 12 : 6)));
      if (on) h.t += dt;
      else if (h.t > 0) {
        h.ve += dt / VE_TUONG;
        if (h.ve >= 1) h.t = h.ve = 0;
      }
      h.dat(h.t, on || h.t ? dt : 0, smooth(h.ve));
      h.hieuUng(h.t, h.mo, h.nhom.worldToLocal(v4.copy(camera.position)));
    }
  }
}

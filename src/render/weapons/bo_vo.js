import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlNghichLan from '../../assets/thien-than-binh/ttb_nghich_lan.glb?url';
import urlThaiSo from '../../assets/thien-than-binh/ttb_thai_so.glb?url';
import { arrowScale } from '../../data/combo.json';
import { VO } from '../bien_dao.js';
import { taoDien, taoNghi, taoThan } from '../vo_thuat.js';
import { boTay } from '../tay_nam.js';
import { DAN, dungDan, napDan } from '../dan_nhat_di.js';
import { loadBow, makeBow } from './cung_go.js';
import { buildCrossbowModel, buildFeatherFanModel, buildSilverNeedlesModel, loadProfWeapons } from './vu_khi_nghe_moi.js';

// Bộ diễn chung (HUY 2026-12-24: "làm lại toàn bộ animation tất cả các vũ khí"). Vũ khí cán dài ở can_dai.js, chuỗi cườm và mảnh ngọc ở ngoc_tho.js, cùng một bảng bien_dao.js.
// - Đứng, đánh, nối nhịp đều do một "người diễn" đọc bảng, nên tốc độ và chỗ đứng không bao giờ gãy giữa hai nhịp.
// - Lúc chạy: thân và chân theo clip chạy thật, tay giữ vũ khí theo bảng chạy và đánh nhịp theo bước.
// - Tay luôn nắm vũ khí: xương tay đặt xong rồi vũ khí mới gắn vào lòng bàn tay.
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => x * x * (3 - 2 * x);
const RAD = Math.PI / 180;

const MON = {
  ds_sd: { kieu: 'song', cao: 0.82, nam: 0.178, dai: 0.72 },
  xt_pl: { kieu: 'luan', cao: 0.6, vanh: 0.268 },
  ps_nd: { kieu: 'dan' },
  ps_ql: { kieu: 'quat', dai: 0.5 },
  xt_pc: { kieu: 'cham', dai: 0.25 },
  tt_cg: { kieu: 'cung' },
  xt_cu: { kieu: 'cung' },
  xt_no: { kieu: 'no' },
};
const ARROW = (0.9 * arrowScale) / 1.12;

const luoi = {};
async function napGlb(id, url) {
  if (luoi[id]) return;
  const { scene } = await new GLTFLoader().loadAsync(url);
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || luoi[id]) return;
    luoi[id] = { geo: o.geometry.clone().applyMatrix4(o.matrixWorld), map: o.material.map, normalMap: o.material.normalMap };
  });
}
const vatLieu = (id, sang = 0.3) =>
  new THREE.MeshLambertMaterial({ map: luoi[id].map, normalMap: luoi[id].normalMap, emissiveMap: luoi[id].map, emissive: new THREE.Color(sang, sang, sang), color: new THREE.Color(1.3, 1.26, 1.2) });

let geoBay = null;
// Phi luân lúc rời tay: nằm trong mặt phẳng XY, tâm ở gốc
export function taoLuanBay() {
  if (!luoi.xt_pl) return null;
  geoBay ||= luoi.xt_pl.geo.clone().center().scale(MON.xt_pl.cao, MON.xt_pl.cao, MON.xt_pl.cao);
  const mat = vatLieu('xt_pl', 0.55);
  const mesh = new THREE.Mesh(geoBay, mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}

function make(id, { root, bones, bone, isFemale = false, mocap }) {
  const cfg = MON[id];
  const { kieu } = cfg;
  root.updateMatrixWorld(true);
  const tay = boTay({ root, bone });
  const { ik, here, phai, trai } = tay;
  const than = taoThan({ root, bones, bone, mocap, ik });
  const dien = taoDien(VO.truoc?.[id]);
  const nguc = bone('Spine2');
  const [v1, v2, v3, v4, at, dir, mu, chi, ngucP, giua, canh, ngang, mat] = Array.from({ length: 13 }, () => new THREE.Vector3());
  const [q, q1, q2, ngucQ, huongQ] = [0, 0, 0, 0, 0].map(() => new THREE.Quaternion());
  const m4 = new THREE.Matrix4();

  // ---- vũ khí: khung tay Y dọc cán về phía lưỡi, Z là phía các đốt ngón
  const vat = []; // [nhóm, tay]
  const nhom = (ten, h = null) => {
    const g = new THREE.Group();
    g.name = `${ten}_${id}`;
    root.add(g);
    vat.push([g, h]);
    return g;
  };
  let vatLieuChung = null;
  let mau = null; // bộ hình dựng sẵn (quạt, kim, nỏ)
  let cung = null;
  let dan = null;
  if (kieu === 'song') {
    vatLieuChung = vatLieu(id);
    const geo = luoi[id].geo.clone().scale(cfg.cao, cfg.cao, cfg.cao).translate(0, -cfg.nam * cfg.cao, 0).rotateY(-Math.PI / 2); // cạnh sắc quay về +Z
    for (const [t, h] of [['dao_phai', phai], ['dao_trai', trai]]) {
      const m = new THREE.Mesh(geo, vatLieuChung);
      m.castShadow = true;
      nhom(t, h).add(m);
    }
  } else if (kieu === 'luan') {
    vatLieuChung = vatLieu(id, 0.36);
    // Tay nắm vành trong: ngón cái dọc theo vành, tâm bánh xe ở phía trước các đốt ngón
    const k = cfg.cao;
    const m = new THREE.Mesh(luoi[id].geo.clone().center().scale(k, k, k).rotateY(Math.PI / 2).translate(0, 0, cfg.vanh * k), vatLieuChung);
    m.castShadow = true;
    nhom('luan', phai).add(m);
  } else if (kieu === 'dan') {
    dan = dungDan();
    vatLieuChung = dan.mat;
    nhom('dan', trai).add(dan.mesh);
  } else if (kieu === 'cung') {
    cung = dungCung(nhom('cung', trai));
  } else {
    mau = kieu === 'quat' ? buildFeatherFanModel() : kieu === 'cham' ? buildSilverNeedlesModel() : buildCrossbowModel();
    nhom(kieu, phai).add(mau.group);
  }
  const vk = vat[0][0];

  function dungCung(g) {
    const { fit, tips } = makeBow(id);
    const canhCung = new THREE.Group();
    canhCung.add(fit);
    g.add(canhCung);
    const gai = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, emissive: 0x6b6250, roughness: 0.9 });
    const soi = new THREE.CylinderGeometry(0.007, 0.007, 1, 4, 1, true);
    const day = tips.map(() => {
      const m = new THREE.Mesh(soi, gai);
      g.add(m);
      return m;
    });
    const nghi = tips[0].z; // dây lúc thả lỏng, sau báng
    const nut = new THREE.Vector3(0, 0, nghi);
    return {
      nut,
      nghi,
      dauDuoi: tips[1],
      // keo: đầu dây lùi về sau bao xa tính từ báng; rung: dây bật sau khi buông
      cang(keo, rung) {
        const k = keo > -nghi ? (keo + nghi) / 0.5 : -0.5 * rung;
        canhCung.scale.set(1, 1 - 0.11 * k, 1 + 0.55 * k);
        nut.set(0, 0, keo > -nghi ? -keo : nghi * canhCung.scale.z + 0.065 * rung);
        day.forEach((m, i) => {
          v1.copy(tips[i]).multiply(canhCung.scale);
          v2.subVectors(v1, nut);
          m.scale.y = v2.length();
          m.position.copy(nut).addScaledVector(v2, 0.5);
          m.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, v2.normalize());
        });
      },
    };
  }

  // ---- trạng thái
  const theNghi = taoNghi(() => VO.dung[id]);
  let hien = dien.hien;
  let lastMove = null;
  let lastT = 999;
  let dangDanh = false;
  let wThan = 0; // phần thân theo bảng
  let danhW = 0; // đang trong nhịp đánh
  let mo = 1; // độ hiện của món đã rời tay
  let sang = 0;
  let cuoiT = 9; // giây từ lúc buông tên
  let nay = 0; // nỏ giật

  function nghi(s) {
    const kNghi = theNghi(s);
    const t = s.idleT || 0;
    if (kieu === 'dan') {
      // Đứng yên thì gảy khẽ: tay phải lướt qua dây từng nhịp, người đung đưa nhẹ, mặt hơi nghiêng nghe đàn
      const n = (t % 2.6) / 2.6;
      const gay = n < 0.5 ? smooth(clamp01(n / 0.18)) - smooth(clamp01((n - 0.22) / 0.28)) : 0;
      kNghi.gay[1] += gay * 0.13;
      kNghi.gay[2] += Math.sin(clamp01(n / 0.5) * Math.PI) * 0.035;
      kNghi.hy += Math.sin(t * 0.8) * 3;
      kNghi.sz += Math.sin(t * 0.8) * 2;
      kNghi.dh[1] += Math.sin(t * 0.8) * 2.5;
    }
    if (isFemale) nuTinh(kNghi);
    return kNghi;
  }
  // Nữ: tấn cao và gọn hơn, lưng thẳng hơn
  function nuTinh(k) {
    k.h[1] *= 0.86;
    k.sx *= 0.8;
    k.l[0] *= 0.86;
    k.r[0] *= 0.86;
  }

  function applyBodyMocap(cur, base, s) {
    const dt = s.dt || 1 / 60;
    const het = s.until || 0.5;
    const bang = s.move && s.t <= het + dt * 0.5 ? VO.don[id][s.move] : null;
    const chay = s.run;
    let moi;
    if (bang) {
      moi = !dangDanh || s.move !== lastMove || s.t < lastT;
      lastMove = s.move;
      lastT = s.t;
      const cham = s.release > 0 ? s.release : 0.1;
      hien = dien.buoc(dt, dien.don(bang, cham, VO.quet[id][s.move] || 0.15, het), s.t, moi, Math.max(20, Math.min(48, 4.6 / cham)));
      if (isFemale) {
        hien.h[1] = Math.min(hien.h[1], hien.h[1] * 0.86);
        hien.sx *= 0.8;
      }
    } else {
      moi = dangDanh;
      hien = dien.buoc(dt, dien.the(nghi(s)), 0, moi, 9.5);
    }
    dangDanh = !!bang;
    danhW = clamp01(danhW + (bang ? dt / 0.07 : -dt / 0.22));
    const muon = bang ? 1 : 1 - chay;
    if (moi && bang && wThan < 0.05 && chay > 0.5) dien.quen();
    wThan += Math.max(-dt / 0.13, Math.min(dt / 0.08, muon - wThan));
    if (wThan < 0.01) {
      than.thoi();
      return;
    }
    than.dien(cur, base, hien, { w: smooth(clamp01(wThan)), run: chay });
  }

  const theoNguc = ([x, y, z], out, diem) => {
    out.set(x, y, z).applyQuaternion(ngucQ);
    return diem ? out.add(ngucP) : out.normalize();
  };

  // Lưỡi, vành không cắm xuống đất
  function tranhDat(a, d, dai, san) {
    if (a.y + d.y * dai >= san) return;
    const y = Math.max(-0.95, Math.min(0.95, (san - a.y) / dai));
    const k = Math.sqrt(1 - y * y) / (Math.hypot(d.x, d.z) || 1e-5);
    d.set(d.x * k, y, d.z * k);
  }

  const buocChan = (s) => Math.sin(((s.phase || 0) / (mocap.clips.Running?.duration || 0.7)) * Math.PI * 2);

  // Một tay nắm một món. k: chỗ nắm; kw: hướng món; c: thế chạy
  function namTay(h, k, kw, c, wChay, lac, chat = 1) {
    than.quanhThan(k, at);
    than.huong(kw, dir);
    const goc = k[0] * RAD;
    // Khuỷu mở ra ngoài sườn, theo hướng ngực
    theoNguc([-0.8 * h.dau, -0.5, -0.1], chi, false);
    if (c && wChay > 0.001) {
      theoNguc([c[0][0], c[0][1] + Math.abs(lac) * 0.25, c[0][2] + lac], v1, true);
      at.lerp(v1, wChay);
      theoNguc([c[1][0], c[1][1] + lac * 1.2, c[1][2]], v1, false);
      dir.lerp(v1, wChay).normalize();
      theoNguc(c[2], v1, false);
      chi.lerp(v1, wChay).normalize();
    }
    if (cfg.dai) tranhDat(at, dir, cfg.dai, 0.05);
    mu.set(Math.sin(goc), 0, Math.cos(goc));
    h.ngon(chat);
    tay.nam(h, at, dir, chi, mu);
  }

  function gan([g, h], chinh) {
    tay.doc(h, g.position, g.quaternion);
    // Cán xoay trong lòng tay một chút cho đúng hướng biên đạo, không quá 26 độ
    v1.set(0, 1, 0).applyQuaternion(g.quaternion);
    const lech = v1.angleTo(chinh);
    if (lech > 1e-3) {
      q.setFromUnitVectors(v1, chinh);
      q1.identity().slerp(q, Math.min(1, 0.46 / lech));
      g.quaternion.premultiply(q1);
    }
    g.updateMatrixWorld(true);
  }

  // Tay trái không cầm gì: kiếm chỉ hoặc bàn tay mở
  function tayRanh(h, k, b, wChay, ngon) {
    if (wChay > 0.5) return;
    than.quanhThan(k, at);
    theoNguc([-0.8 * h.dau, -0.5, -0.1], chi, false);
    h.ngon(ngon);
    tay.cham(h, at, than.huong([b[0], b[1]], v3).clone(), than.huong([b[2], b[3]], v2).clone(), chi, 0.1, 0);
  }

  // Khung nhìn dọc theo hướng bắn, nghiêng quanh trục bắn
  function khungBan(d, nghieng, out) {
    v3.copy(d).normalize();
    v2.set(0, 1, 0).addScaledVector(v3, -v3.y).normalize();
    v1.crossVectors(v2, v3);
    return out.setFromRotationMatrix(m4.makeBasis(v1, v2, v3)).multiply(q.setFromAxisAngle(v4.set(0, 0, 1), nghieng * RAD));
  }

  function update(dt, s) {
    root.updateMatrixWorld(true);
    if (s.dead) {
      for (const v of vat) {
        tay.doc(v[1], v[0].position, v[0].quaternion);
        if (dan) v[0].position.sub(v1.fromArray(DAN.nam).applyQuaternion(v[0].quaternion));
        if (v[0].position.y < 0.08) v[0].position.y = 0.08;
      }
      return;
    }
    if (wThan > 0.01) than.datChan(hien, { w: smooth(clamp01(wThan)), run: s.run, groundN: s.groundN, dt });
    else than.hongTai(here(bone('Hips'), v1));
    here(nguc, ngucP);
    ngucQ.copy(root.getWorldQuaternion(q)).invert().multiply(nguc.getWorldQuaternion(q1));
    const wC = s.run * (1 - smooth(danhW));
    const c = VO.chay[id] || {};
    const nhun = (c.lac || 0) * buocChan(s);
    const release = s.release > 0 ? s.release : 0.1;
    const sac = s.move && s.release > 0 ? clamp01(1 - Math.abs(s.t - release) / 0.22) : 0;
    sang += (sac - sang) * (1 - Math.exp(-dt * 20));
    cuoiT = s.move && s.t >= release ? s.t - release : cuoiT + dt;

    if (kieu === 'song') {
      namTay(phai, hien.t, hien.w, c.p, wC, nhun);
      gan(vat[0], dir);
      namTay(trai, hien.tl, hien.wl, c.t, wC, -nhun);
      gan(vat[1], dir);
    } else if (kieu === 'luan' || kieu === 'quat' || kieu === 'cham') {
      namTay(phai, hien.t, hien.w, c.p, wC, nhun, kieu === 'cham' ? 0.66 : 1);
      gan(vat[0], dir);
      tayRanh(trai, hien.tl, hien.bl, wC, 0.25);
      if (kieu !== 'quat') {
        // Rời tay lúc ném. Bánh xe bay về tay ở cuối nhịp; kim thì rút chùm mới bên hông
        const ve = kieu === 'luan' ? Math.max(release + 0.16, (s.until || 0.8) - 0.14) : release + (cfg.rut || 0.34);
        const di = s.move && s.t >= release && s.t < ve;
        mo = di ? 0 : Math.min(1, mo + dt / 0.1);
        vk.visible = hienThi && mo > 0.01;
        vk.scale.setScalar(0.4 + 0.6 * mo);
        if (di) phai.ngon(0.2);
      }
    } else if (kieu === 'dan') {
      datDan(wC, c);
    } else if (kieu === 'cung') {
      datCung(s, wC, c, nhun, release, dt);
    } else {
      datNo(s, wC, c, nhun, release, dt);
    }
    ik.gioiHanXoan(phai.arm, 1.15);
    ik.gioiHanXoan(trai.arm, 1.15);
    const mauSang = s.glow || '#d9a441';
    if (vatLieuChung) vatLieuChung.emissive.set(mauSang).multiplyScalar(0.12 + sang * 0.75).addScalar(dan ? 0.34 : 0.26);
    dan?.sang(sang);
    if (mau) {
      mau.glowMat.emissive.set(mauSang);
      if (kieu !== 'no') mau.glowMat.emissiveIntensity = 0.78 + sang * 0.95;
      if (mau.pbrMat) {
        mau.pbrMat.emissive.set(mauSang).multiplyScalar(0.18);
        mau.pbrMat.emissive.r += 0.28;
        mau.pbrMat.emissive.g += 0.25;
        mau.pbrMat.emissive.b += 0.22;
      }
    }
  }

  // Đàn ôm chéo trước người, đầu đàn chếch qua vai trái (HUY chọn 2026-12-25). Dựng cây đàn trước; tay trái nắm mép dưới, bốn ngón vòng lên
  // mặt đàn, ngón cái đỡ lưng đàn; tay phải gảy trên dây
  function datDan(wC) {
    than.quanhThan(hien.dn, giua);
    than.huong(hien.dh, canh);
    than.huong(hien.dm, mat);
    if (wC > 0.001) {
      theoNguc(VO.chay.ps_nd.dn, v1, true);
      giua.lerp(v1, wC);
      theoNguc(VO.chay.ps_nd.dh, v1, false);
      canh.lerp(v1, wC).normalize();
      theoNguc(VO.chay.ps_nd.dm, v1, false);
      mat.lerp(v1, wC).normalize();
    }
    mat.addScaledVector(canh, -mat.dot(canh)).normalize();
    ngang.crossVectors(canh, mat).normalize(); // từ sống đàn ra mép tay trái nắm
    vk.quaternion.setFromRotationMatrix(m4.makeBasis(ngang, canh, mat));
    theoNguc([0.7, -0.7, -0.1], chi, false);
    v2.fromArray(DAN.nam).applyQuaternion(vk.quaternion).add(giua);
    trai.ngon(0.55);
    tay.nam(trai, v2, canh, chi, mu.copy(mat));
    tay.doc(trai, v2, q);
    vk.position.copy(v2).sub(v1.fromArray(DAN.nam).applyQuaternion(vk.quaternion));
    vk.updateMatrixWorld(true);
    if (wC < 0.55) {
      const [du, dv, nhac] = hien.gay; // dọc dây, ngang qua các dây (dương là gảy xuống), nhấc khỏi dây
      at.copy(vk.position).addScaledVector(canh, du).addScaledVector(ngang, dv).addScaledVector(mat, DAN.mat + nhac);
      v3.copy(canh).multiplyScalar(0.55).addScaledVector(ngang, 0.6).addScaledVector(mat, -0.35).normalize();
      // Rời dây thì bàn tay duỗi theo cánh tay đang văng, khuỷu hạ xuống dưới
      v1.copy(at).sub(here(phai.arm[0], v2));
      const roi = Math.hypot(Math.max(0, Math.abs(dv) - 0.1), Math.max(0, Math.abs(du) - 0.3), nhac) - 0.04;
      const vang = smooth(clamp01(Math.max(roi / 0.26, (v1.length() - 0.44) / 0.12)));
      v3.lerp(v1.normalize(), vang).normalize();
      theoNguc([-0.82, -0.42, 0.05], chi, false).lerp(theoNguc([-0.3, -0.85, -0.45], v1, false), vang);
      phai.ngon(0.3);
      tay.cham(phai, at, v3.clone(), v2.copy(mat).multiplyScalar(-1).addScaledVector(ngang, 0.25).clone(), chi, 0.15, 0.02);
    } else {
      // Lúc chạy tay phải vung bên sườn, không quệt vào đuôi đàn
      here(phai.arm[2], at);
      v1.copy(at).sub(ngucP).applyQuaternion(q.copy(ngucQ).invert());
      const lan = v1.x + 0.35;
      if (lan > 0) {
        at.addScaledVector(theoNguc([1, 0, 0], v3, false), -lan * smooth(clamp01((wC - 0.55) / 0.35)));
        ik.reach(phai.arm, at, theoNguc([-0.7, -0.3, -0.7], chi, false), 1);
      }
    }
  }

  // Cung: tay trái (tl) cầm báng, wl là hướng tên; moc: tay phải bám dây; keo: kéo dây 0..1; rời dây thì tay phải theo t
  function datCung(s, wC, c, nhun, release) {
    than.quanhThan(hien.tl, at);
    than.huong(hien.wl, dir);
    khungBan(dir, hien.can, huongQ);
    const e = VO.cungChay;
    if (wC > 0.001) {
      theoNguc([c.t[0][0], c.t[0][1] + Math.abs(nhun) * 0.25, c.t[0][2] - nhun], v1, true);
      at.lerp(v1, wC);
      theoNguc(c.t[1], v1, false);
      khungBan(v1, e.can, q2);
      huongQ.slerp(q2, wC);
      dir.set(0, 0, 1).applyQuaternion(huongQ);
    }
    const keo = clamp01(hien.keo) * (1 - wC);
    canh.set(0, 1, 0).applyQuaternion(huongQ); // dọc cánh cung
    theoNguc([0.62, -0.62, -0.15], chi, false);
    trai.ngon(1);
    tay.nam(trai, at, canh, chi, mu.copy(dir).applyAxisAngle(canh, -0.5));
    tay.doc(trai, vk.position, q2);
    vk.quaternion.copy(huongQ);
    v1.copy(cung.dauDuoi).applyQuaternion(vk.quaternion).add(vk.position);
    if (v1.y < 0.1) vk.position.y += 0.1 - v1.y;
    const rung = cuoiT < 0.6 ? Math.exp(-cuoiT * 13) * Math.cos(cuoiT * 85) : 0;
    const bam = s.move && s.t >= release && cuoiT < 0.1 ? 0 : clamp01(hien.moc) * (1 - wC);
    cung.cang(bam > 0.6 ? -cung.nghi + 0.5 * keo : -9, rung);
    vk.updateMatrixWorld(true);
    if (wC < 0.55) {
      than.quanhThan(hien.t, giua);
      v2.copy(cung.nut).applyQuaternion(vk.quaternion).add(vk.position);
      at.lerpVectors(giua, v2, smooth(bam));
      than.huong(hien.w, v3).lerp(canh, smooth(bam)).normalize();
      canh.copy(v3);
      theoNguc([-0.72, 0.1 - 0.5 * (1 - bam), -0.6], chi, false);
      phai.ngon(0.35 + 0.45 * bam);
      tay.nam(phai, at, canh, chi, mu.copy(dir));
      if (bam > 0.92) {
        // Dây đi đúng theo các đốt ngón đang có thật
        tay.doc(phai, v2, q2);
        v2.sub(vk.position).applyQuaternion(q.copy(vk.quaternion).invert());
        cung.cang(Math.max(-cung.nghi, -v2.z), 0);
      }
    }
    muzzleL.copy(cung.nut).applyQuaternion(vk.quaternion).add(vk.position).addScaledVector(dir, ARROW);
  }

  // Nỏ: tay phải (t) nắm cò, w là hướng nòng, can nghiêng; hai = 1 tay trái đỡ báng trước, 0 tay trái ở dây; moc = 0 tay trái thả theo tl
  const giat = (t) => (t <= 0 ? 0 : clamp01(t / 0.026) * Math.exp(-Math.max(0, t - 0.034) * 6.2));
  function datNo(s, wC, c, nhun, release, dt) {
    const banDi = s.move && s.t >= release;
    const muonNay = banDi ? giat(s.t - release) * (s.move === 'nhip_3' ? 1.5 : 1) : 0;
    nay = muonNay > nay ? muonNay : nay + (muonNay - nay) * (1 - Math.exp(-dt * 18));
    than.quanhThan(hien.t, at);
    than.huong(hien.w, dir);
    khungBan(dir, hien.can, huongQ);
    if (wC > 0.001) {
      theoNguc([c.p[0][0], c.p[0][1] + Math.abs(nhun) * 0.3, c.p[0][2] + nhun * 0.4], v1, true);
      at.lerp(v1, wC);
      theoNguc(c.p[1], v1, false);
      khungBan(v1, 14, q2);
      huongQ.slerp(q2, wC);
    }
    huongQ.multiply(q.setFromAxisAngle(v4.set(1, 0, 0), -nay * 0.36));
    dir.set(0, 0, 1).applyQuaternion(huongQ);
    canh.set(0, 1, 0).applyQuaternion(huongQ);
    at.addScaledVector(dir, -0.13 * nay);
    theoNguc([-0.42, -0.86, -0.2], chi, false);
    phai.ngon(1);
    tay.nam(phai, at, canh, chi, mu.copy(dir));
    tay.doc(phai, vk.position, q2);
    vk.quaternion.copy(huongQ);
    vk.updateMatrixWorld(true);
    const bam = clamp01(hien.moc) * (1 - wC) + wC;
    const do_ = clamp01(hien.hai) * (1 - wC) + wC;
    const keo = clamp01(hien.keo);
    // Dây nỏ: chỗ tay trái kéo về
    v2.set(0, 0.13, 0.36 - 0.16 * keo).lerp(v3.set(0, 0.032, 0.27), smooth(do_)).applyQuaternion(vk.quaternion).add(vk.position);
    than.quanhThan(hien.tl, giua);
    at.lerpVectors(giua, v2, smooth(bam));
    theoNguc([0.5, -0.82, -0.05], chi, false);
    trai.ngon(0.9);
    tay.nam(trai, at, canh, chi, mu.copy(dir));
    const rung = banDi ? Math.exp(-cuoiT * 14) * Math.cos(cuoiT * 105) : 0;
    mau.updateString(banDi && cuoiT < 0.05 ? 0 : 0.16 * keo, rung);
    mau.boltGroup.visible = !banDi || keo > 0.85;
    muzzleL.set(0, 0.13, 0.58).applyQuaternion(vk.quaternion).add(vk.position);
  }

  const muzzleL = new THREE.Vector3(0, 1.2, 0.6);
  let hienThi = false;
  const doanLuoi = (g, a, b, x0, x1, z0 = 0, z1 = 0) => {
    g.updateMatrixWorld(true);
    g.localToWorld(a.set(0, x0, z0));
    g.localToWorld(b.set(0, x1, z1));
    return true;
  };
  const LUOI = {
    // ben 0 là đao phải, 1 là đao trái
    song: (a, b, ben = 0) => doanLuoi(vat[ben][0], a, b, 0.24, 0.76, 0.02, -0.04),
    quat: (a, b) => doanLuoi(vk, a, b, 0.14, 0.54),
  };
  return {
    show(on) {
      hienThi = on;
      vat.forEach(([g]) => (g.visible = on));
      lastMove = null;
      dangDanh = false;
      wThan = 0;
      danhW = 0;
      dien.quen();
      than.thoi();
    },
    applyBodyMocap,
    idleMocapWeight: () => wThan,
    update,
    muzzle(out) {
      vk.updateMatrixWorld(true);
      if (kieu === 'song') return vk.localToWorld(out.set(0, 0.74, 0));
      if (kieu === 'luan') return vk.localToWorld(out.set(0, 0, cfg.vanh * cfg.cao));
      if (dan) return vk.localToWorld(out.set(0, -0.12, DAN.mat));
      if (kieu === 'quat' || kieu === 'cham') {
        root.worldToLocal(vk.localToWorld(out.set(0, kieu === 'quat' ? 0.36 : 0.2, 0.14)));
        if (out.y < 0.28) out.y = 0.28;
        return root.localToWorld(out);
      }
      return root.localToWorld(out.copy(muzzleL));
    },
    bladeSegment: LUOI[kieu] || (() => false),
  };
}

const NAP = {
  ds_sd: () => napGlb('ds_sd', urlNghichLan),
  xt_pl: () => napGlb('xt_pl', urlThaiSo),
  ps_nd: napDan,
  ps_ql: loadProfWeapons,
  xt_pc: loadProfWeapons,
  xt_no: loadProfWeapons,
  tt_cg: () => loadBow('tt_cg'),
  xt_cu: () => loadBow('xt_cu'),
};
// Món nào chưa có bảng thì để file cũ lo
export default Object.keys(MON).filter((id) => VO.don[id]).map((id) => ({ id, load: NAP[id], make: (a) => make(id, a) }));

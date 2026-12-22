import * as THREE from 'three';
import { SUBS } from '../skills/SubSkill.js';
import hanhVi from '../data/monster_behaviors.json';
import statusFx from '../data/element_effects.json';

// Chuẩn bị trước mọi thứ nặng của một tầng ngay trong màn chuyển tầng: đưa ảnh lên GPU, biên dịch chất liệu của cảnh,
// quái, boss và các hiệu ứng sẽ gặp. Không làm trước thì máy khựng 0,3 đến 2,6 giây đúng lúc boss thức dậy.

const CHUNG = ['tia_trung_don', 'quai_chet', 'quai_xuat_hien', 'boss_chet', 'boss_cuong_no', 'canh_bao_than', 'canh_bao_tron', 'canh_bao_non', 'canh_bao_duong', 'canh_bao_dat_troi', 'nhat_tien', 'len_tang', 'hoi_linh_luc', 'hoa_an_no', 'cong_qua_map', 'an_trien_roi', 'cot_sang_do_quy', 'kho_bao_mo', 'ket_gioi_phong_boss'];
const nhip = () => new Promise((r) => setTimeout(r, 0));

// Hiệu ứng của nhân vật: đòn thường, nhịp 3, vũ khí phụ
export function hieuUngNhanVat(game) {
  const ds = [];
  const s = game.attack?.skill;
  if (s?.vfxId) ds.push(s.vfxId, `${s.vfxId}3`);
  if (s?.finisher?.vfxId) ds.push(s.finisher.vfxId);
  if (SUBS[game.sub]?.vfxId) ds.push(SUBS[game.sub].vfxId);
  return ds;
}

export function hieuUngCuaTang(game) {
  const ds = new Set([...CHUNG, ...hieuUngNhanVat(game)]);
  for (const e of statusFx.data ? Object.values(statusFx.data) : []) if (e.vfxId) ds.add(e.vfxId);
  const trap = game.mapDef.traps?.vfxId || game.traps?.cfg?.vfxId;
  if (trap) ds.add(trap);
  for (const m of game.monsters) {
    for (const a of m.def.attacks) {
      ds.add(a.vfxId);
      ds.add(a.warningVfx);
      if (a.followUp) ds.add(a.followUp.vfxId).add(a.followUp.warningVfx);
    }
    if (m.affix?.vfxId) ds.add(m.affix.vfxId);
    if (m.def.wake) ds.add(m.def.wake.vfxId);
    if (m.def.phase2) ds.add(m.def.phase2.vfxId);
    if (m.def.backAura) ds.add(m.def.backAura);
  }
  for (const k of Object.values(hanhVi.kinds)) for (const id of [k.vfxId, k.attack?.vfxId, k.attack?.warningVfx]) ds.add(id);
  ds.delete(undefined);
  return [...ds];
}

function anhCua(goc) {
  const ds = new Set();
  goc.traverse((o) => {
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      for (const v of Object.values(m)) if (v?.isTexture) ds.add(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u?.value?.isTexture) ds.add(u.value);
    }
  });
  return ds;
}

// Dựng thử một loạt hiệu ứng rồi dọn, chương trình vẽ còn giữ lại. Trả về lời hứa xong khi máy biên dịch xong.
export async function napHieuUng(game, bloom, camera, ds) {
  const thieu = ds.filter((id) => !game.vfx.daNap?.has(id));
  if (!thieu.length) return;
  game.vfx.daNap ||= new Set();
  thieu.forEach((id) => game.vfx.daNap.add(id));
  const nhom = new THREE.Group();
  const host = new THREE.Object3D();
  const goc = new THREE.Vector3();
  const opts = { element: game.mapElement, origin: goc, direction: new THREE.Vector3(0, 0, 1), targetPoint: new THREE.Vector3(0, 0, 2), radius: 1.5, range: 2, angle: 90, host, kind: 'thien' };
  const don = game.vfx.rehearse(thieu.map((id) => [id, opts]), nhom);
  try {
    for (const t of anhCua(nhom)) bloom.renderer.initTexture(t);
    await bloom.compile(nhom, game.root, camera);
  } finally {
    don();
  }
}

// Đưa mọi ảnh của tầng lên GPU, nghỉ giữa chừng để màn hình không đứng
export async function napAnh(game, renderer, { bao = () => {}, het = Infinity } = {}) {
  const anh = [...anhCua(game.world)].filter((t) => t.image && !t.isRenderTargetTexture);
  let moc = performance.now();
  for (let i = 0; i < anh.length && performance.now() < het; i++) {
    renderer.initTexture(anh[i]);
    if (performance.now() - moc < 12) continue;
    bao(i / anh.length);
    await nhip();
    moc = performance.now();
  }
}

// bao(0..1): báo phần đã xong. Quá giay giây thì thôi, phần còn lại máy làm nốt lúc vẽ.
export async function chuanBiTang(game, bloom, camera, { bao = () => {}, giay = 9 } = {}) {
  const het = performance.now() + giay * 1000;
  const conGio = () => performance.now() < het;
  const cho = (viec) => Promise.race([viec, new Promise((r) => setTimeout(r, Math.max(0, het - performance.now())))]);
  await napAnh(game, bloom.renderer, { het, bao: (k) => bao(k * 0.4) });
  bao(0.4);
  await cho(bloom.compile(game.world, game.root, camera));
  bao(0.65);
  const ds = hieuUngCuaTang(game);
  for (let i = 0; i < ds.length && conGio(); i += 5) {
    await cho(napHieuUng(game, bloom, camera, ds.slice(i, i + 5)));
    bao(0.65 + (i / ds.length) * 0.35);
    await nhip();
  }
  bao(1);
}

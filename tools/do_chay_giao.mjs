import fs from 'node:fs';
import path from 'node:path';

// Đo dáng cầm giáo khi đứng và chạy (ảnh mẫu HUY 2026-12-20): mũi chúc chéo xuống đất bên phải, cán sau lưng, đốc sau vai trái, cổ tay thẳng.
const GAME_DIR = path.resolve(import.meta.dirname, '..');

if (process.argv[2]) globalThis.__GIAO = JSON.parse(process.argv[2]);
globalThis.window = globalThis;
globalThis.self = globalThis;
if (!globalThis.URL.createObjectURL) globalThis.URL.createObjectURL = () => 'blob:node';
if (!globalThis.URL.revokeObjectURL) globalThis.URL.revokeObjectURL = () => {};
globalThis.document = {
  createElementNS: (_ns, tag) => {
    if (tag === 'img') {
      return {
        style: {},
        addEventListener(ev, fn) {
          if (ev === 'load') setImmediate(() => fn());
        },
        removeEventListener() {},
      };
    }
    return {
      style: {},
      width: 64,
      height: 64,
      getContext: () => ({
        fillRect() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
        getImageData: () => ({ data: new Uint8ClampedArray(64 * 64 * 4) }),
        putImageData() {},
      }),
    };
  },
  createElement: (tag) => globalThis.document.createElementNS('', tag),
};

const THREE = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/build/three.module.js`);
const { GLTFLoader } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/three/examples/jsm/loaders/GLTFLoader.js`);

function resolveAssetPath(u) {
  let s = String(u).replace(/\?.*$/, '');
  if (s.startsWith('file:///')) s = s.slice(8);
  if (!path.isAbsolute(s)) s = path.resolve(GAME_DIR, s);
  return s;
}

globalThis.fetch = async (u) => {
  const buf = fs.readFileSync(resolveAssetPath(u));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return { ok: true, arrayBuffer: async () => ab, json: async () => JSON.parse(buf.toString('utf8')) };
};

GLTFLoader.prototype.loadAsync = function (u) {
  const buf = fs.readFileSync(resolveAssetPath(u));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return new Promise((res, rej) => this.parse(ab, '', res, rej));
};

// Loader Vite ?url hook via temporary loader registration isn't needed if we register a tiny node module loader or patch import
// Wait: hero.js uses `import urlNam from '../assets/do-mac/nhan_vat_do_mac.glb?url'`!
console.log('Bootstrapping Vite SSR module runner for exact hero.js execution...');
const { createServer } = await import(`file:///${GAME_DIR.replace(/\\/g, '/')}/node_modules/vite/dist/node/index.js`);
const vite = await createServer({
  root: GAME_DIR,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

try {
  // Rewrite asset URLs returned by Vite (`/@fs/...` or `/src/...`) so fs.readFileSync resolves them cleanly
  const origResolve = resolveAssetPath;
  const resolveViteUrl = (u) => {
    let s = String(u).replace(/\?.*$/, '');
    if (s.startsWith('/@fs/')) s = s.slice(5);
    else if (s.startsWith('/src/')) s = path.join(GAME_DIR, s.slice(1));
    else if (s.startsWith('src/')) s = path.join(GAME_DIR, s);
    return origResolve(s);
  };
  globalThis.fetch = async (u) => {
    const buf = fs.readFileSync(resolveViteUrl(u));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return { ok: true, arrayBuffer: async () => ab, json: async () => JSON.parse(buf.toString('utf8')) };
  };
  GLTFLoader.prototype.loadAsync = function (u) {
    const buf = fs.readFileSync(resolveViteUrl(u));
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return new Promise((res, rej) => this.parse(ab, '', res, rej));
  };

  const heroMod = await vite.ssrLoadModule('/src/render/hero.js');
  await heroMod.loadHero();
  const hero = heroMod.makeHero('nam');
  new THREE.Scene().add(hero.root);
  const V = () => new THREE.Vector3();
  const f = (v) => v.toArray().map((x) => x.toFixed(2)).join(',');
  const deg = THREE.MathUtils.radToDeg;
  for (const g of ['nam', 'nu']) for (const run of [1, 0]) {
    hero.setGender(g);
    hero.setWeapon('tt_dk', 'ds_gi');
    hero.stop();
    const B = (n) => hero.bones.find((b) => b.name === `mixamorig${n}` || b.name === `mixamorig:${n}`).getWorldPosition(V());
    const rows = { goc: [], docCan: [], mui: [], nam: [], coTay: [], khuyu: [], lung: [], dau: [], lech: [], tayTrai: [], dauXa: [], docCaoVai: [] };
    for (let i = 0; i < 150; i++) {
      hero.update(1 / 60, { speed: run * 6.2, run, backpedal: false, calm: false });
      if (i < 40) continue;
      hero.root.updateMatrixWorld(true);
      const rod = hero.root.getObjectByName('can_ds_gi');
      const sc = rod.getWorldScale(V()).y;
      const o = rod.getWorldPosition(V());
      const d = V().set(0, 1, 0).applyQuaternion(rod.getWorldQuaternion(new THREE.Quaternion()));
      const butt = o.clone().addScaledVector(d, -rod.userData.buttLen * sc);
      const tip = o.clone().addScaledVector(d, rod.userData.tipAt * sc);
      const palm = V();
      for (const n of ['Index1', 'Index2', 'Index3', 'Middle1', 'Middle2', 'Middle3']) palm.add(B(`RightHand${n}`));
      palm.divideScalar(6).sub(o);
      const sh = B('RightArm'), el = B('RightForeArm'), wr = B('RightHand'), md = B('RightHandMiddle1');
      const fa = wr.clone().sub(el);
      const hips = B('Hips'), neck = B('Neck');
      let clear = 9;
      for (let k = 0; k <= 60; k++) {
        const p = butt.clone().lerp(tip, k / 60);
        for (let j = 0; j <= 20; j++) clear = Math.min(clear, p.distanceTo(hips.clone().lerp(neck, j / 20)));
      }
      const seg = (a, b) => {
        let m = 9;
        for (let k = 0; k <= 60; k++) for (let j = 0; j <= 12; j++) m = Math.min(m, butt.clone().lerp(tip, k / 60).distanceTo(a.clone().lerp(b, j / 12)));
        return m * 100;
      };
      rows.tayTrai.push(Math.min(seg(B('LeftArm'), B('LeftForeArm')), seg(B('LeftForeArm'), B('LeftHand'))));
      rows.dauXa.push(seg(B('Head'), B('Head').add(V().set(0, 0.15, 0))));
      rows.docCaoVai.push((butt.y - B('LeftArm').y) * 100);
      rows.goc.push(deg(Math.asin(Math.abs(d.y))));
      rows.docCan.push(butt.y * 100);
      rows.mui.push(tip.y * 100);
      rows.nam.push(palm.addScaledVector(d, -palm.dot(d)).length() * 100);
      rows.coTay.push(deg(fa.angleTo(md.clone().sub(wr))));
      rows.khuyu.push(deg(el.clone().sub(sh).angleTo(fa)));
      rows.lung.push(clear * 100);
      rows.dau.push((B('Head').y + 0.2) * 100);
      rows.lech.push(deg(Math.acos(Math.min(1, Math.abs(fa.clone().normalize().dot(d))))));
      if (i % 27 === 0) console.log(g, i, 'sh', f(sh), 'el', f(el), 'wr', f(wr), 'hips', f(hips), 'neck', f(neck), 'head', f(B('Head')), 'butt', f(butt), 'tip', f(tip), 'L', butt.distanceTo(tip).toFixed(2));
    }
    console.log(`== ${g} ${run ? 'chay' : 'dung'}`);
    for (const [k, v] of Object.entries(rows)) console.log(k.padEnd(8), 'min', Math.min(...v).toFixed(1), 'max', Math.max(...v).toFixed(1));
  }
} finally {
  await vite.close();
}
process.exit(0);

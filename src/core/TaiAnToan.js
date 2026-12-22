import * as THREE from 'three';
import cfg from '../data/loading.json';

// Tải file chống kẹt. Lúc mở, game chờ hơn một trăm file; mạng di động chỉ cần treo một file là đứng mãi ở "Đang tải…".
// File này bọc fetch và ImageLoader của Three.js: file đứng im hoặc lỗi thì hủy rồi tải lại, hết lượt mới báo lỗi.
// main.js phải import file này đầu tiên.

const goc = window.fetch.bind(window);
const doi = (ms) => new Promise((r) => setTimeout(r, ms));
let byteCuoi = performance.now(); // lần cuối có dữ liệu về, tính chung mọi file
let batDau = 0;
let xong = 0;
let phanTram = 0;
let thuLai = 0;

function bao() {
  phanTram = Math.max(phanTram, Math.min(99, Math.floor((xong / Math.max(batDau, 1)) * 100)));
  const el = document.getElementById('loading');
  if (!el || el.dataset.giu) return; // giu: main.js hoặc index.html đang hiện chữ khác
  el.onclick = null;
  el.textContent = `${thuLai ? 'Mạng chậm, đang thử tải lại…' : 'Đang tải…'} ${phanTram}%`;
}

async function taiMotLan(input, init, lanDau) {
  const huy = new AbortController();
  const cu = init?.signal || (input instanceof Request ? input.signal : null);
  const huyTheo = () => huy.abort();
  if (cu?.aborted) huy.abort();
  cu?.addEventListener('abort', huyTheo);
  let cuaToi = performance.now();
  // Mạng chậm mà file khác vẫn về thì file này chỉ đang xếp hàng: chờ lâu hơn
  const canh = setInterval(() => {
    const now = performance.now();
    const im = (now - cuaToi) / 1000;
    if (im > cfg.maxWaitSec || (im > cfg.stallSec && (now - byteCuoi) / 1000 > cfg.stallSec)) huy.abort();
  }, 500);
  try {
    const res = await goc(input, { ...init, signal: huy.signal, ...(lanDau ? null : { cache: 'reload' }) });
    cuaToi = byteCuoi = performance.now();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!res.body?.getReader) return new Response(await res.arrayBuffer(), { headers: res.headers });
    const manh = [];
    for (const doc = res.body.getReader(); ; ) {
      const { done, value } = await doc.read();
      if (done) break;
      manh.push(value);
      cuaToi = byteCuoi = performance.now();
    }
    return new Response(new Blob(manh, { type: res.headers.get('content-type') || '' }), { headers: { 'content-type': res.headers.get('content-type') || '' } });
  } finally {
    clearInterval(canh);
    cu?.removeEventListener('abort', huyTheo);
  }
}

// Số file đã xong và đã gọi, để nơi khác hiện phần trăm của phần tải ngầm
export const demTai = () => ({ xong, batDau });

// Model vũ khí được hai nơi cùng cần lúc mở game: giữ bản đã tải một lúc để khỏi tải hai lần
const giu = new Map();
const GIU_MS = 30000;

window.fetch = async function (input, init) {
  const u = new URL(input instanceof Request ? input.url : input, location.href);
  if (u.origin !== location.origin || !/\.(glb|bin)$/.test(u.pathname)) return taiChacChan(input, init);
  let viec = giu.get(u.href);
  if (!viec) {
    viec = taiChacChan(u.href).then((r) => r.blob());
    giu.set(u.href, viec);
    const bo = () => giu.delete(u.href);
    viec.then(() => setTimeout(bo, GIU_MS), bo);
  }
  return new Response(await viec);
};

async function taiChacChan(input, init) {
  const url = new URL(input instanceof Request ? input.url : input, location.href);
  const method = init?.method || (input instanceof Request ? input.method : 'GET');
  if (url.origin !== location.origin || !url.protocol.startsWith('http') || method !== 'GET') return goc(input, init);
  batDau++;
  bao();
  for (let lan = 0; ; lan++) {
    try {
      const res = await taiMotLan(input, init, lan === 0);
      if (lan) thuLai--;
      xong++;
      bao();
      return res;
    } catch (e) {
      const nguoiGoiHuy = init?.signal?.aborted || (input instanceof Request && input.signal.aborted);
      if (lan === 0) thuLai++;
      if (nguoiGoiHuy || lan >= cfg.retries) {
        thuLai--;
        console.warn('Không tải được', url.pathname, e);
        throw e;
      }
      bao();
      await doi(cfg.retryDelayMs * (lan + 1));
    }
  }
}

// Ảnh của TextureLoader đi qua thẻ <img>, không biết khi nào bị treo: tải bằng fetch ở trên rồi mới đưa vào thẻ
const loadGoc = THREE.ImageLoader.prototype.load;
THREE.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
  const u = this.manager.resolveURL((this.path || '') + url);
  if (/^(data|blob):/.test(u) || new URL(u, location.href).origin !== location.origin) return loadGoc.call(this, url, onLoad, onProgress, onError);
  const img = document.createElement('img');
  this.manager.itemStart(u);
  (async () => {
    let tam;
    try {
      tam = URL.createObjectURL(await (await window.fetch(u)).blob());
      await new Promise((ok, loi) => {
        img.onload = ok;
        img.onerror = () => loi(new Error(`Ảnh hỏng: ${u}`));
        img.src = tam;
      });
    } catch (e) {
      this.manager.itemError(u);
      this.manager.itemEnd(u);
      if (onError) onError(e);
      return;
    } finally {
      if (tam) URL.revokeObjectURL(tam);
    }
    onLoad?.(img);
    this.manager.itemEnd(u);
  })();
  return img;
};

window.__daChay = true; // index.html hết canh chừng phần code
bao();

#!/usr/bin/env node
// Nối AI chính (Claude) với AI VFX (Gemini) qua Gemini API.
// Khóa API lấy từ biến môi trường GEMINI_API_KEY (không bao giờ lưu trong repo, không in ra màn hình).
//
// Cách dùng:
//   node scripts/gemini.mjs ping                         kiểm tra khóa + model có dùng được không
//   node scripts/gemini.mjs send <file.md> --session p1 --new
//                                                        mở phiên mới, gửi nội dung file
//   node scripts/gemini.mjs send <file.md> --session p1  gửi tiếp trong phiên cũ (Gemini nhớ lịch sử)
//   node scripts/gemini.mjs extract <traloi.md>          chỉ tách code từ một câu trả lời đã lưu
//   Thêm --dry-run để chỉ xem sẽ ghi file nào, không ghi.
//
// Nếu file gửi có một dòng chỉ gồm "=====", chỉ phần SAU dòng đó được gửi (phần trước là ghi chú cho người).
// Câu trả lời lưu ở docs/gemini/<session>_traloi_<n>.md. Code được tách ra và ghi vào đúng đường dẫn,
// nhưng CHỈ trong src/vfx/effects/ và src/vfx/shaders/ (GDD 11.5); đường dẫn khác bị từ chối.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/gemini.config.json'), 'utf8'));

function getKey() {
  let k = process.env.GEMINI_API_KEY;
  if (!k && process.platform === 'win32') {
    // Biến vừa đặt bằng SetEnvironmentVariable(...,'User') chưa có trong tiến trình đang chạy: đọc thẳng.
    try {
      k = execFileSync(
        'powershell',
        ['-NoProfile', '-Command', "[Environment]::GetEnvironmentVariable('GEMINI_API_KEY','User')"],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
      ).trim();
    } catch {
      /* bỏ qua */
    }
  }
  if (!k) {
    console.error('LỖI: chưa có khóa API. Đặt biến môi trường GEMINI_API_KEY (xem .claude/skills/vfx-gemini/SKILL.md).');
    process.exit(2);
  }
  return k;
}

async function api(method, url, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CFG.timeoutSec * 1000);
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': getKey() },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`LỖI API ${res.status}: ${text.slice(0, 800)}`);
      process.exit(3);
    }
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        out[key] = next;
        i++;
      } else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

function readPrompt(file) {
  const raw = fs.readFileSync(path.resolve(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');
  const cut = lines.findIndex((l) => l.trim() === '=====');
  return (cut >= 0 ? lines.slice(cut + 1) : lines).join('\n').trim();
}

// ---- Tách code từ câu trả lời ----
const PATH_RE = /((?:src|\.\/src)\/[\w./\-]+\.(?:js|glsl|vert|frag|mjs))/;

export function extractFiles(md) {
  const files = [];
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^\s*(`{3,})\s*([\w+-]*)\s*$/);
    if (!m) {
      i++;
      continue;
    }
    const fence = m[1];
    const start = i;
    let j = i + 1;
    while (j < lines.length && !lines[j].trim().startsWith(fence)) j++;
    const body = lines.slice(start + 1, j);
    // Đường dẫn: dòng đầu khối code (comment), hoặc 1–3 dòng ngay trước khối.
    let p = null;
    const first = (body[0] || '').trim();
    if (/^(\/\/|\/\*|\*)/.test(first)) p = first.match(PATH_RE)?.[1] || null;
    for (let k = start - 1; !p && k >= Math.max(0, start - 3); k--) p = lines[k].match(PATH_RE)?.[1] || null;
    if (p) files.push({ path: p.replace(/^\.\//, ''), content: body.join('\n').replace(/\s+$/, '') + '\n' });
    i = j + 1;
  }
  // Nếu một file xuất hiện nhiều lần, lấy lần cuối.
  const map = new Map();
  for (const f of files) map.set(f.path, f);
  return [...map.values()];
}

function writeFiles(files, dry) {
  const written = [];
  const rejected = [];
  for (const f of files) {
    const norm = path.posix.normalize(f.path);
    const ok = !norm.includes('..') && CFG.allowedWriteDirs.some((d) => norm.startsWith(d));
    if (!ok) {
      rejected.push(norm);
      continue;
    }
    const abs = path.join(ROOT, norm);
    if (!dry) {
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, f.content, 'utf8');
    }
    written.push(`${norm} (${f.content.split('\n').length} dòng)`);
  }
  console.log(dry ? '\n[thử] Sẽ ghi:' : '\nĐã ghi:');
  for (const w of written) console.log('  + ' + w);
  if (!written.length) console.log('  (không có file nào)');
  if (rejected.length) {
    console.log('TỪ CHỐI (ngoài thư mục VFX được phép):');
    for (const r of rejected) console.log('  x ' + r);
  }
}

// ---- Lệnh ----
const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];

if (cmd === 'ping') {
  const data = await api('GET', `${CFG.endpoint}/models?pageSize=200`);
  const names = (data.models || []).map((m) => m.name.replace('models/', ''));
  const has = names.includes(CFG.model);
  console.log(`Khóa API dùng được. Có ${names.length} model.`);
  console.log(`Model cấu hình "${CFG.model}": ${has ? 'CÓ' : 'KHÔNG CÓ'}`);
  if (!has) console.log('Các model gemini: ' + names.filter((n) => n.startsWith('gemini')).join(', '));
  process.exit(has ? 0 : 4);
} else if (cmd === 'send') {
  const file = args._[1];
  const session = args.session || 'phien';
  if (!file) {
    console.error('Thiếu file. Ví dụ: node scripts/gemini.mjs send docs/gemini/Phien1_VFX.md --session p1 --new');
    process.exit(1);
  }
  const histDir = path.join(ROOT, CFG.historyDir);
  fs.mkdirSync(histDir, { recursive: true });
  const histFile = path.join(histDir, `${session}.json`);
  let history = [];
  if (!args.new && fs.existsSync(histFile)) history = JSON.parse(fs.readFileSync(histFile, 'utf8'));
  if (args.new && fs.existsSync(histFile)) console.log(`Mở phiên mới "${session}" (xóa lịch sử cũ).`);

  const prompt = readPrompt(file);
  history.push({ role: 'user', parts: [{ text: prompt }] });
  console.log(`Gửi ${prompt.length} ký tự tới ${CFG.model} (phiên "${session}", lượt ${Math.ceil(history.length / 2)})...`);
  const t0 = Date.now();
  const data = await api('POST', `${CFG.endpoint}/models/${CFG.model}:generateContent`, {
    contents: history,
    generationConfig: { temperature: CFG.temperature, maxOutputTokens: CFG.maxOutputTokens },
  });
  const cand = data.candidates?.[0];
  const reply = (cand?.content?.parts || [])
    .filter((p) => !p.thought)
    .map((p) => p.text || '')
    .join('');
  if (!reply) {
    console.error('LỖI: Gemini không trả lời. ' + JSON.stringify(data).slice(0, 600));
    process.exit(5);
  }
  history.push({ role: 'model', parts: [{ text: reply }] });
  fs.writeFileSync(histFile, JSON.stringify(history, null, 1), 'utf8');

  const turn = Math.ceil(history.length / 2);
  const replyPath = path.join(ROOT, CFG.replyDir, `${session}_traloi_${turn}.md`);
  fs.mkdirSync(path.dirname(replyPath), { recursive: true });
  fs.writeFileSync(replyPath, reply, 'utf8');
  const u = data.usageMetadata || {};
  console.log(
    `Xong sau ${((Date.now() - t0) / 1000).toFixed(0)}s. Lý do dừng: ${cand.finishReason}. ` +
      `Token vào/ra: ${u.promptTokenCount ?? '?'}/${u.candidatesTokenCount ?? '?'}`,
  );
  if (cand.finishReason === 'MAX_TOKENS') console.log('CẢNH BÁO: câu trả lời bị cắt vì quá dài. Nên chia nhỏ phiên.');
  console.log(`Câu trả lời: ${path.relative(ROOT, replyPath).replace(/\\/g, '/')}`);
  writeFiles(extractFiles(reply), !!args['dry-run']);
} else if (cmd === 'extract') {
  const md = fs.readFileSync(path.resolve(ROOT, args._[1]), 'utf8');
  writeFiles(extractFiles(md), !!args['dry-run']);
} else {
  console.log('Lệnh: ping | send <file> --session <tên> [--new] [--dry-run] | extract <file> [--dry-run]');
  process.exit(1);
}

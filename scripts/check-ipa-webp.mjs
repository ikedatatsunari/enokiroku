// できあがったアプリ（.ipa）の中に、古い libwebp が入っていないかを確かめる（ios.yml から呼ぶ）。
// Podfile.lock だけでは足りない：作り置きの部品（prebuilt）が自分の libwebp を持ち込むことがある。
// アプリの中の各プログラムで WebPGetDecoderVersion を探し、その中身（版の数）を読む。
// 使い方: node scripts/check-ipa-webp.mjs <app.ipa>  →  古い版があれば理由を出して終了コード 1
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

import { LIBWEBP_MIN } from './check-libwebp.mjs';
import { compareVersions } from './native-versions.mjs';

const SYMBOL = '_WebPGetDecoderVersion';

/** arm64 の「mov w0 / movk w0, lsl #16」から版を読む。0x010100 → "1.1.0"。読めなければ null */
export function webpVersionFromDisasm(text) {
  let value = null;
  for (const line of text.split('\n')) {
    const m = line.match(/\bmov(k?)\s+w0,\s*#(0x[0-9a-f]+|\d+)(?:,\s*lsl\s*#(\d+))?/i);
    if (!m) continue;
    const n = Number(m[2]) * 2 ** Number(m[3] ?? 0);
    value = m[1] ? (value ?? 0) + n : n;
    if (/\bret\b/.test(line)) break;
  }
  if (value === null) return null;
  return `${(value >> 16) & 0xff}.${(value >> 8) & 0xff}.${value & 0xff}`;
}

/** アプリの中で libwebp を含むプログラムと、その版を返す */
export function findWebp(appDir, tools = { nm: 'nm', objdump: 'objdump' }) {
  const found = [];
  for (const file of walk(appDir)) {
    let syms;
    try {
      syms = execFileSync(tools.nm, ['--defined-only', file], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      continue; // プログラムでないファイル
    }
    const hit = syms.split('\n').find((l) => l.trim().endsWith(` ${SYMBOL}`));
    if (!hit) continue;
    const addr = parseInt(hit.trim().split(/\s+/)[0], 16);
    const disasm = execFileSync(
      tools.objdump,
      ['-d', `--start-address=0x${addr.toString(16)}`, `--stop-address=0x${(addr + 16).toString(16)}`, file],
      { encoding: 'utf8' },
    );
    found.push({ file: relative(appDir, file), version: webpVersionFromDisasm(disasm) });
  }
  return found;
}

/** 問題があれば理由の文、なければ null */
export function ipaWebpProblem(found) {
  const bad = found.filter((f) => !f.version || compareVersions(f.version, LIBWEBP_MIN) < 0);
  if (!bad.length) return null;
  return bad.map((f) => `${f.file} の libwebp が ${f.version ?? '読めない版'}（${LIBWEBP_MIN} より古い）`).join('\n');
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (st.isFile() && !name.includes('.') && st.size > 4096) yield p;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const ipa = process.argv[2];
  if (!ipa) {
    console.error('使い方: node scripts/check-ipa-webp.mjs <app.ipa>');
    process.exit(2);
  }
  const dir = mkdtempSync(join(tmpdir(), 'ipa-'));
  execFileSync('unzip', ['-q', ipa, '-d', dir]);
  const tools = { nm: process.env.NM ?? 'nm', objdump: process.env.OBJDUMP ?? 'objdump' };
  const found = findWebp(dir, tools);
  for (const f of found) console.log(`${f.file}: libwebp ${f.version ?? '?'}`);
  const problem = ipaWebpProblem(found);
  if (problem) {
    console.error(`アプリの中の libwebp の確認に失敗:\n${problem}`);
    process.exit(1);
  }
  console.log(found.length ? `アプリの中の libwebp はすべて ${LIBWEBP_MIN} 以上です` : 'アプリの中に見える libwebp はありません（本体に組み込み済み）');
}

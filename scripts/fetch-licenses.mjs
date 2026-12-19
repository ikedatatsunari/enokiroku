// iOS のネイティブ部品など、node_modules に全文がないライセンスを取ってくる（ネットが要る）。
// 使い方: node scripts/fetch-licenses.mjs  →  scripts/third-party-licenses/*.txt
import { readFileSync, writeFileSync } from 'node:fs';

const list = JSON.parse(readFileSync('scripts/third-party-licenses.json', 'utf8'));
const all = [...list.native, ...Object.values(list.monorepo)];
for (const e of all) {
  const res = await fetch(e.url);
  if (!res.ok) throw new Error(`${e.url} を取得できません (${res.status})`);
  writeFileSync(`scripts/third-party-licenses/${e.file}`, (await res.text()).trim() + '\n');
  console.log('取得', e.file);
}

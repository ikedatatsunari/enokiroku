// iOS のネイティブ部品など、node_modules に全文がないライセンスを取ってくる（ネットが要る）。
// 版は scripts/native-versions.mjs で決める（ios/Podfile.lock があればビルドで実際に入った版）。
// 使い方: node scripts/fetch-licenses.mjs  →  scripts/third-party-licenses/*.txt と versions.json
import { readFileSync, writeFileSync } from 'node:fs';

import { resolveNative } from './native-versions.mjs';

const DIR = 'scripts/third-party-licenses';
const list = JSON.parse(readFileSync('scripts/third-party-licenses.json', 'utf8'));
const versions = {};
const get = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} を取得できません (${res.status})`);
  return (await res.text()).trim() + '\n';
};
for (const e of resolveNative(list.native)) {
  writeFileSync(`${DIR}/${e.file}`, await get(e.url));
  versions[e.file] = e.version;
  console.log(`取得 ${e.file}  ${e.version}（${e.from}）`);
}
for (const e of Object.values(list.monorepo)) {
  writeFileSync(`${DIR}/${e.file}`, await get(e.url));
  console.log('取得', e.file);
}
writeFileSync(`${DIR}/versions.json`, JSON.stringify(versions, null, 2) + '\n');

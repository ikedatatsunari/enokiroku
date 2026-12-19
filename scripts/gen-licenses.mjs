// アプリ内「ライセンス・素材について」画面の元データを作る。
// アプリに実際に入る部品だけを集め、それぞれのライセンス全文（著作権表示を含む）を書き出す。
//   - JavaScript: iOS 向けに書き出したバンドルのソースマップに出てくるパッケージ（間接の依存も含む）
//   - ネイティブ: Expo と React Native の自動リンクで iOS に組み込まれるパッケージ
//   - node_modules の外から入る iOS 部品: scripts/third-party-licenses.json（全文は fetch-licenses.mjs で取得済み）
//     版は ios/Podfile.lock があればそこから読む（scripts/native-versions.mjs）。全文の版と合わなければ止まる
// 使い方: node scripts/gen-licenses.mjs [--lock ビルドの Podfile.lock]  →  src/lib/licenses-data.ts を上書き（ネット不要、1〜2分）
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { compareVersions, LOCK, readPodLock, resolveNative } from './native-versions.mjs';

const OK = /^\(?(MIT|ISC|Apache-2\.0|BSD-[23]-Clause|0BSD|BSL-1\.0|Unlicense|CC0-1\.0|BlueOak-1\.0\.0)((\s+(OR|AND)\s+)(MIT|ISC|Apache-2\.0|BSD-[23]-Clause|0BSD|CC0-1\.0|OFL-1\.1|GPL-2\.0))*\)?$/;
const env = { ...process.env, EXPO_OFFLINE: '1', CI: '1' };
const sh = (cmd) => execSync(cmd, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 });

// 1. JavaScript バンドルに入るパッケージ
const out = mkdtempSync(join(tmpdir(), 'enokiroku-licenses-'));
sh(`npx expo export -p ios --source-maps --output-dir ${out}`);
const mapDir = join(out, '_expo/static/js/ios');
const mapFile = readdirSync(mapDir).find((f) => f.endsWith('.map'));
const sources = JSON.parse(readFileSync(join(mapDir, mapFile), 'utf8')).sources;
rmSync(out, { recursive: true, force: true });
const names = new Set();
for (const s of sources) {
  const i = s.lastIndexOf('node_modules/');
  if (i < 0) continue;
  const p = s.slice(i + 'node_modules/'.length).split('/');
  names.add(p[0].startsWith('@') ? `${p[0]}/${p[1]}` : p[0]);
}

// 2. iOS に自動リンクされるネイティブのパッケージ（自作の modules/ は除く）
for (const m of JSON.parse(sh('npx expo-modules-autolinking resolve -p apple --json')).modules) {
  if (existsSync(join('node_modules', m.packageName))) names.add(m.packageName);
}
for (const n of Object.keys(JSON.parse(sh('npx expo-modules-autolinking react-native-config -p ios --json')).dependencies)) {
  names.add(n);
}

// 3. それぞれのライセンス全文
const extra = JSON.parse(readFileSync('scripts/third-party-licenses.json', 'utf8'));
const repoKey = (r) =>
  String(typeof r === 'object' ? r?.url : r ?? '')
    .replace(/^git\+/, '')
    .replace(/^git\+?ssh:\/\/git@github\.com\//, 'https://github.com/')
    .replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/')
    .replace(/\.git$/, '')
    .replace('github.com/react/', 'github.com/facebook/');
const texts = [];
const textIndex = new Map();
const addText = (t) => {
  const k = t.trim();
  if (!textIndex.has(k)) {
    textIndex.set(k, texts.length);
    texts.push(k);
  }
  return textIndex.get(k);
};
const bad = [];
const packages = [];
for (const name of [...names].sort()) {
  const dir = join('node_modules', name);
  const j = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const license = typeof j.license === 'string' ? j.license : (j.licenses ?? []).map((l) => l.type).join(' OR ');
  if (!OK.test(license)) bad.push({ name, license });
  const files = readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f)).sort();
  let text = files.map((f) => readFileSync(join(dir, f), 'utf8').trim()).join('\n\n');
  if (!text) {
    const mono = extra.monorepo[repoKey(j.repository)];
    if (!mono) bad.push({ name, license, reason: 'ライセンス全文が見つからない' });
    else text = readFileSync(join('scripts/third-party-licenses', mono.file), 'utf8');
  }
  packages.push({ name, version: j.version, license, text: addText(text) });
}
const lock = readPodLock();
const fetched = JSON.parse(readFileSync('scripts/third-party-licenses/versions.json', 'utf8'));
for (const e of resolveNative(extra.native, lock)) {
  if (!OK.test(e.license)) bad.push(e);
  if (e.minVersion && compareVersions(e.version, e.minVersion) < 0) {
    bad.push({ name: e.name, reason: `${e.version}（${e.from}）は ${e.minVersion} より古い。既知の脆弱性の修正が入っていない版` });
  }
  if (fetched[e.file] !== e.version) {
    bad.push({ name: e.name, reason: `全文は ${fetched[e.file]} の版、アプリに入るのは ${e.version}（${e.from}）。node scripts/fetch-licenses.mjs${lock ? ` --lock ${LOCK}` : ''} で取り直す` });
  }
  packages.push({ name: e.name, version: e.version, license: e.license, text: addText(readFileSync(join('scripts/third-party-licenses', e.file), 'utf8')) });
}
console.log(lock ? `iOS 部品の版は ${LOCK} から読みました` : `${LOCK} がないので、iOS 部品は推定の版を使います`);
if (bad.length) {
  console.error('商用利用を確認できない・全文がない・版が合わない・古すぎるもの:', bad);
  process.exit(1);
}

const ofl = readFileSync('node_modules/@expo-google-fonts/zen-maru-gothic/LICENSE_FONT', 'utf8').trim();
writeFileSync(
  'src/lib/licenses-data.ts',
  `// node scripts/gen-licenses.mjs で作るファイル。手で直さない。
export const OFL_ZEN_MARU_GOTHIC = ${JSON.stringify(ofl)};

/** ライセンス全文（同じ文面はまとめて1つ） */
export const LICENSE_TEXTS: string[] = ${JSON.stringify(texts)};

/** アプリに入っている部品。text は LICENSE_TEXTS の番号 */
export const LIBRARIES: { name: string; version: string; license: string; text: number }[] = ${JSON.stringify(packages, null, 1)};
`,
);
console.log(`部品 ${packages.length} 件、ライセンス全文 ${texts.length} 種類を書き出しました`);

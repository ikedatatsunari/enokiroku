// アプリ内「ライセンス・素材について」画面の元データを作る。
// 使い方: node scripts/gen-licenses.mjs  →  src/lib/licenses-data.ts を上書き
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const libs = Object.keys(pkg.dependencies)
  .filter((d) => !d.startsWith('@expo-google-fonts/'))
  .map((d) => {
    const j = JSON.parse(readFileSync(`node_modules/${d}/package.json`, 'utf8'));
    return { name: d, license: String(j.license ?? '') };
  });
const bad = libs.filter((l) => !/^(MIT|Apache-2\.0|BSD-[23]-Clause|ISC)$/.test(l.license));
if (bad.length) {
  console.error('商用利用を確認できないライセンス:', bad);
  process.exit(1);
}
const ofl = readFileSync('node_modules/@expo-google-fonts/zen-maru-gothic/LICENSE_FONT', 'utf8').trim();

const out = `// node scripts/gen-licenses.mjs で作るファイル。手で直さない。
export const OFL_ZEN_MARU_GOTHIC = ${JSON.stringify(ofl)};

export const LIBRARIES: { name: string; license: string }[] = ${JSON.stringify(libs, null, 2)};
`;
writeFileSync('src/lib/licenses-data.ts', out);
console.log(`ライブラリ ${libs.length} 件を書き出しました`);

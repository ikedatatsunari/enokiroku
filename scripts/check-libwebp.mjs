// iOS ビルドのあと、Podfile.lock に入った libwebp が古すぎないかを確かめる（ios.yml から呼ぶ）。
// libwebp 1.3.2 より前には、2023年の WebP 画像の脆弱性（CVE-2023-4863）がある。
// 使い方: node scripts/check-libwebp.mjs <Podfile.lock>  →  問題があれば理由を出して終了コード 1
import { pathToFileURL } from 'node:url';

import { compareVersions, readPodLock } from './native-versions.mjs';

export const LIBWEBP_MIN = '1.3.2';

/** 問題があれば理由の文、なければ null */
export function libwebpProblem(pods) {
  if (!pods) return 'Podfile.lock が見つかりません';
  const v = pods.get('libwebp');
  // expo-image が作り置き（prebuilt）のままだと libwebp は Podfile.lock に出ず、古い版が入る
  if (!v) return 'Podfile.lock に libwebp がありません（expo-image が元のコードから組み立てられていない可能性があります）';
  if (compareVersions(v, LIBWEBP_MIN) < 0) return `libwebp ${v} は ${LIBWEBP_MIN} より古い版です`;
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const path = process.argv[2];
  if (!path) {
    console.error('使い方: node scripts/check-libwebp.mjs <Podfile.lock>');
    process.exit(2);
  }
  let problem;
  try {
    problem = libwebpProblem(readPodLock(path));
  } catch (e) {
    problem = String(e instanceof Error ? e.message : e);
  }
  if (problem) {
    console.error(`libwebp の確認に失敗: ${problem}`);
    process.exit(1);
  }
  console.log(`libwebp ${readPodLock(path).get('libwebp')}（${LIBWEBP_MIN} 以上）`);
}

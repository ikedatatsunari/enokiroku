import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// @ts-expect-error 型のない .mjs（ライセンス生成スクリプトの部品）
import { compareVersions, readPodLock, resolveNative } from '../scripts/native-versions.mjs';

const LOCK = `PODS:
  - boost (1.84.0)
  - "RCT-Folly (2024.11.18.00)":
    - boost
  - SDWebImage (5.21.6):
    - SDWebImage/Core (= 5.21.6)
  - SDWebImage/Core (5.21.6)
  - libavif/core (1.1.1)
  - libwebp (1.5.0):
    - libwebp/demux (= 1.5.0)

DEPENDENCIES:
  - SocketRocket (= 9.9.9)

SPEC CHECKSUMS:
  libdav1d: 0123456789
`;

const write = (text: string) => {
  const f = join(mkdtempSync(join(tmpdir(), 'podlock-')), 'Podfile.lock');
  writeFileSync(f, text);
  return f;
};

test('Podfile.lock の PODS 欄から版を読む（subspec・引用符つきもまとめる。ほかの欄は読まない）', () => {
  const pods = readPodLock(write(LOCK));
  assert.equal(pods.get('SDWebImage'), '5.21.6');
  assert.equal(pods.get('libavif'), '1.1.1');
  assert.equal(pods.get('RCT-Folly'), '2024.11.18.00');
  assert.equal(pods.get('libwebp'), '1.5.0');
  assert.equal(pods.has('SocketRocket'), false);
  assert.equal(pods.has('libdav1d'), false);
});

test('Podfile.lock の版でタグと URL を作り、なければ推定の版のまま', () => {
  const list = [
    { name: 'SDWebImage', pod: 'SDWebImage', version: '5.21.7', tag: '{version}', url: 'https://x/SDWebImage/{tag}/LICENSE', license: 'MIT', file: 'a' },
    { name: 'libwebp', pod: 'libwebp', version: '1.6.0', tag: 'v{version}', url: 'https://x/libwebp/{tag}/COPYING', license: 'BSD-3-Clause', file: 'b' },
    { name: 'SocketRocket', pod: 'SocketRocket', version: '0.7.1', tag: '{version}', url: 'https://x/sr/{tag}/LICENSE', license: 'BSD-3-Clause', file: 'c' },
  ];
  const out = resolveNative(list, readPodLock(write(LOCK)));
  assert.deepEqual(
    out.map((e: { version: string; url: string; from: string }) => [e.version, e.url, e.from]),
    [
      ['5.21.6', 'https://x/SDWebImage/5.21.6/LICENSE', 'Podfile.lock'],
      ['1.5.0', 'https://x/libwebp/v1.5.0/COPYING', 'Podfile.lock'],
      ['0.7.1', 'https://x/sr/0.7.1/LICENSE', '推定'],
    ],
  );
  assert.equal(resolveNative(list, null)[0].version, '5.21.7');
});

test('expo-image を元のコードから組み立てる設定なら、作り置きの版ではなく Podfile.lock か推定の版を使う', () => {
  const entry = { name: 'libwebp', pod: 'libwebp', versionFrom: 'expo-image', spmProduct: 'libwebp', version: '1.6.0', tag: 'v{version}', url: 'https://x/{tag}', license: 'BSD-3-Clause', file: 'a' };
  assert.equal(resolveNative([entry], new Map())[0].from, '推定');
  assert.equal(resolveNative([entry], new Map([['libwebp', '1.6.0']]))[0].from, 'Podfile.lock');
});

test('版の比較（libwebp は 1.3.2 より古いと止める）', () => {
  assert.ok(compareVersions('1.1.0', '1.3.2') < 0);
  assert.ok(compareVersions('1.6.0', '1.3.2') > 0);
  assert.equal(compareVersions('1.3.2', '1.3.2'), 0);
  assert.ok(compareVersions('1.10.0', '1.9.9') > 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const lock = (pods: string) => {
  const f = join(mkdtempSync(join(tmpdir(), 'webp-')), 'Podfile.lock');
  writeFileSync(f, `PODS:\n${pods}\nCOCOAPODS: 1.16.2\n`);
  return f;
};
const check = (path: string) => spawnSync(process.execPath, ['scripts/check-libwebp.mjs', path], { encoding: 'utf8' });

test('libwebp が 1.3.2 以上なら通る', () => {
  const r = check(lock('  - libwebp (1.6.0):\n    - libwebp/demux (= 1.6.0)\n  - libwebp/demux (1.6.0)'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /libwebp 1\.6\.0/);
});

test('古い libwebp・libwebp なし・ファイルなしはビルドを失敗させる', () => {
  assert.equal(check(lock('  - libwebp (1.1.0)')).status, 1);
  assert.equal(check(lock('  - SDWebImage (5.21.6)')).status, 1);
  assert.equal(check('/nonexistent/Podfile.lock').status, 1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { isInside, withCleanup } from '../src/lib/temp-files.ts';

const CACHE = 'file:///var/mobile/Containers/Data/Application/ABC/Library/Caches/';

test('キャッシュの中のファイルだけを一時ファイルとみなす（保存済みの作品は含めない）', () => {
  assert.ok(isInside('file:///var/mobile/Containers/Data/Application/ABC/Library/Caches/ImagePicker/1.jpg', CACHE));
  assert.ok(isInside('file:///private/var/mobile/Containers/Data/Application/ABC/Library/Caches/scan/2.jpg', CACHE));
  assert.ok(!isInside('file:///var/mobile/Containers/Data/Application/ABC/Documents/art/3.jpg', CACHE));
  assert.ok(!isInside('file:///var/mobile/Containers/Data/Application/ABC/Library/CachesOther/4.jpg', CACHE));
  assert.ok(!isInside(CACHE, CACHE));
  assert.ok(!isInside(undefined, CACHE));
  assert.ok(!isInside('file:///x/1.jpg', ''));
});

test('失敗したら作りかけのファイルを消し、成功したら残す', async () => {
  const removed: string[] = [];
  const remove = (u: string) => void removed.push(u);
  await assert.rejects(
    withCleanup(async (track) => {
      track('art/a.jpg');
      track('thumb/a.jpg');
      throw new Error('途中で失敗');
    }, remove),
    /途中で失敗/,
  );
  assert.deepEqual(removed, ['art/a.jpg', 'thumb/a.jpg']);
  removed.length = 0;
  assert.equal(await withCleanup(async (track) => track('art/b.jpg'), remove), 'art/b.jpg');
  assert.deepEqual(removed, []);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { applyBulk, commonValues } from '../src/lib/bulk.ts';
import type { Artwork } from '../src/lib/types.ts';

const art = (id: string, childId: string, date: string, kind: Artwork['kind'] = 'drawing'): Artwork => ({ id, childId, date, kind, photoUri: '', thumbUri: '', createdAt: 0 });
const all = [art('a', 'yui', '2025-01-01'), art('b', 'yui', '2025-02-01', 'craft'), art('c', 'sora', '2025-03-01')];

test('選んだ作品だけ子どもを付け直す', () => {
  const out = applyBulk(all, ['a', 'b'], { childId: 'sora' });
  assert.deepEqual(out.map((x) => [x.id, x.childId]), [['a', 'sora'], ['b', 'sora']]);
});

test('日付と種類をまとめて変え、ほかの項目は残す', () => {
  const out = applyBulk(all, ['a', 'c'], { date: '2024-12-24', kind: 'letter' });
  assert.equal(out.length, 2);
  assert.ok(out.every((x) => x.date === '2024-12-24' && x.kind === 'letter'));
  assert.equal(out.find((x) => x.id === 'c')?.childId, 'sora');
});

test('変化のない作品は返さない', () => {
  assert.deepEqual(applyBulk(all, ['a'], { childId: 'yui' }), []);
  assert.deepEqual(applyBulk(all, ['a', 'b'], {}), []);
});

test('共通の値を初期値にする（ばらばらなら空）', () => {
  assert.deepEqual(commonValues(all, ['a', 'b']), { childId: 'yui', date: undefined, kind: undefined });
  assert.deepEqual(commonValues(all, []), { childId: undefined, date: undefined, kind: undefined });
});

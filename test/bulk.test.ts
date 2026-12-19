import { test } from 'node:test';
import assert from 'node:assert/strict';

import { allFavorite, applyBulk, commonValues, setFavorites, toggleGroup } from '../src/lib/bulk.ts';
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

test('まとめてお気に入り：変わる作品だけ返し、全部お気に入りなら外す側になる', () => {
  const list = [{ ...all[0], favorite: true }, all[1], all[2]];
  assert.equal(allFavorite(list, ['a', 'b']), false);
  assert.deepEqual(setFavorites(list, ['a', 'b'], true).map((x) => x.id), ['b']);
  const after = list.map((a) => (a.id === 'b' ? { ...a, favorite: true } : a));
  assert.equal(allFavorite(after, ['a', 'b']), true);
  assert.deepEqual(setFavorites(after, ['a', 'b'], false).map((x) => [x.id, x.favorite]), [['a', false], ['b', false]]);
  assert.equal(allFavorite(list, []), false);
});

test('この月を全部選ぶ：足りない分だけ足し、全部選んでいれば外す', () => {
  assert.deepEqual(toggleGroup(['x', 'a'], ['a', 'b']), ['x', 'a', 'b']);
  assert.deepEqual(toggleGroup(['x', 'a', 'b'], ['a', 'b']), ['x']);
  assert.deepEqual(toggleGroup([], []), []);
});

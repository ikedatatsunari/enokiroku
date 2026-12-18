import { test } from 'node:test';
import assert from 'node:assert/strict';

import { bookHtml, yearsWithWorks } from '../src/lib/book.ts';
import { canAddChild, FREE_CHILD_LIMIT, PLAN_ID, PLUS_ALL_IDS, TRIAL_DAYS } from '../src/lib/plus.ts';

test('無料ではお子さま2人まで、Plus なら何人でも', () => {
  assert.equal(FREE_CHILD_LIMIT, 2);
  assert.equal(canAddChild(0, false), true);
  assert.equal(canAddChild(1, false), true);
  assert.equal(canAddChild(2, false), false);
  assert.equal(canAddChild(2, true), true);
  assert.equal(canAddChild(9, true), true);
});

test('製品IDは3つで、プランと対応している', () => {
  assert.deepEqual(new Set(Object.values(PLAN_ID)), new Set(PLUS_ALL_IDS));
  assert.equal(PLUS_ALL_IDS.length, 3);
  for (const id of PLUS_ALL_IDS) assert.ok(id.startsWith('jp.kodomonoe.app.plus'));
});

test('作品集：表紙＋1作品1ページ、文字はエスケープする', () => {
  const html = bookHtml({
    title: 'ゆいの作品集 2026',
    sub: '2作品',
    cover: 'data:image/jpeg;base64,AAA',
    appName: 'えのきろく',
    pages: [
      { img: 'data:image/jpeg;base64,BBB', title: '<くじら>', date: '2026年11月18日', age: '6歳5ヶ月', words: 'わらってるの' },
      { img: 'data:image/jpeg;base64,CCC', date: '2026年11月25日' },
    ],
  });
  assert.equal(html.match(/class="page/g)?.length, 3);
  assert.ok(html.includes('&lt;くじら&gt;'));
  assert.ok(!html.includes('<くじら>'));
  assert.ok(html.includes('「わらってるの」'));
  assert.ok(html.includes('無題'));
});

test('作品のある年は新しい順・重複なし', () => {
  assert.deepEqual(yearsWithWorks(['2024-01-02', '2026-03-01', '2024-12-31', '2025-05-05']), ['2026', '2025', '2024']);
});

test('年額の無料体験は7日間', () => {
  assert.equal(TRIAL_DAYS, 7);
});

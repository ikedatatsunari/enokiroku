import { test } from 'node:test';
import assert from 'node:assert/strict';

import { compareSuggestion, monthsWithWorks, onThisDay, pickOfDay, stats, timeline, worksInMonth } from '../src/lib/art.ts';
import { ageAt, ageLabel, exifDate, prevMonthKey } from '../src/lib/dates.ts';
import type { Artwork, Child } from '../src/lib/types.ts';

let n = 0;
const art = (childId: string, date: string, extra: Partial<Artwork> = {}): Artwork => ({
  id: `a${++n}`,
  childId,
  date,
  kind: 'drawing',
  photoUri: '',
  thumbUri: '',
  createdAt: n,
  ...extra,
});

test('ageAt: counts months and handles day-of-month', () => {
  assert.deepEqual(ageAt('2020-05-10', '2023-05-10'), { y: 3, m: 0 });
  assert.deepEqual(ageAt('2020-05-10', '2023-05-09'), { y: 2, m: 11 });
  assert.deepEqual(ageAt('2020-05-10', '2020-07-15'), { y: 0, m: 2 });
  assert.equal(ageAt('2020-05-10', '2019-01-01'), null);
  assert.equal(ageAt(undefined, '2019-01-01'), null);
});

test('ageLabel', () => {
  assert.equal(ageLabel('2020-05-10', '2023-07-10'), '3歳2ヶ月');
  assert.equal(ageLabel('2020-05-10', '2023-05-10'), '3歳');
  assert.equal(ageLabel('2020-05-10', '2020-09-11'), '4ヶ月');
  assert.equal(ageLabel(undefined, '2020-09-11'), '');
});

test('exifDate', () => {
  assert.equal(exifDate('2024:05:03 10:22:11'), '2024-05-03');
  assert.equal(exifDate('0000:00:00 00:00:00'), undefined);
  assert.equal(exifDate(undefined), undefined);
});

test('prevMonthKey crosses years', () => {
  assert.equal(prevMonthKey(new Date(2027, 0, 1)), '2026-12');
  assert.equal(prevMonthKey(new Date(2026, 11, 11)), '2026-11');
});

test('timeline groups by age, oldest first; falls back to year without birthday', () => {
  const c: Child = { id: 'c1', name: 'ゆい', birthday: '2021-04-02', color: '#000', emoji: '🐻' };
  const list = [art('c1', '2025-04-01'), art('c1', '2024-04-02'), art('c1', '2025-04-02'), art('c2', '2025-01-01')];
  const t = timeline(c, list);
  assert.deepEqual(
    t.map((s) => [s.title, s.items.length]),
    [
      ['3歳', 2],
      ['4歳', 1],
    ],
  );
  const noBirth = timeline({ ...c, birthday: undefined }, list);
  assert.deepEqual(noBirth.map((s) => s.title), ['2024年', '2025年']);
});

test('worksInMonth and monthsWithWorks', () => {
  const list = [art('c1', '2026-12-01'), art('c2', '2026-12-05'), art('c1', '2026-11-30')];
  assert.equal(worksInMonth(list, '2026-12').length, 2);
  assert.equal(worksInMonth(list, '2026-12', 'c1').length, 1);
  assert.deepEqual(monthsWithWorks(list), ['2026-12', '2026-11']);
});

test('onThisDay picks same month-day in earlier years', () => {
  const list = [art('c1', '2024-12-11'), art('c1', '2025-12-11'), art('c1', '2026-12-11'), art('c1', '2025-12-10')];
  const r = onThisDay(list, new Date(2026, 11, 11));
  assert.deepEqual(r.map((x) => x.years), [1, 2]);
});

test('pickOfDay is stable for a day and prefers on-this-day', () => {
  const list = [art('c1', '2026-01-03'), art('c1', '2026-02-03'), art('c1', '2026-03-03', { favorite: true })];
  const d = new Date(2026, 5, 1);
  assert.equal(pickOfDay(list, d)?.art.id, pickOfDay(list, d)?.art.id);
  assert.equal(pickOfDay(list, new Date(2027, 1, 3))?.reason, '1年前の今日');
  assert.equal(pickOfDay(list, d, { mode: 'favorite' })?.art.favorite, true);
  assert.equal(pickOfDay([], d), null);
});

test('stats', () => {
  const list = [art('c1', '2026-12-01'), art('c1', '2026-12-01'), art('c1', '2025-01-01')];
  const s = stats(list, new Date(2026, 11, 11));
  assert.deepEqual([s.total, s.thisYear, s.thisMonth, s.days, s.since], [3, 2, 2, 2, '2025-01-01']);
});

test('compareSuggestion needs 2 drawings 3+ months apart', () => {
  assert.equal(compareSuggestion([art('c1', '2026-01-01'), art('c1', '2026-02-01')], 'c1'), null);
  const r = compareSuggestion([art('c1', '2026-06-01'), art('c1', '2024-01-01'), art('c1', '2025-01-01')], 'c1');
  assert.deepEqual(r?.map((a) => a.date), ['2024-01-01', '2026-06-01']);
});

import { planNotifications } from '../src/lib/notify-plan.ts';
import { EMPTY_FOR_TEST } from './fixtures.ts';

test('planNotifications: monthly + on-this-day, capped', () => {
  const data = { ...EMPTY_FOR_TEST, artworks: [art('c1', '2025-12-20'), art('c1', '2026-12-20')] };
  const p = planNotifications(data, new Date(2026, 11, 11, 12));
  assert.equal(p[0].title, '1年前の今日の作品があります');
  assert.equal(p[0].at.getDate(), 20);
  assert.ok(p.some((x) => x.title.startsWith('2026年12月の')));
  assert.ok(p.length <= 55);
  const off = planNotifications({ ...data, settings: { ...data.settings, monthlyReminder: false, onThisDayReminder: false } }, new Date());
  assert.equal(off.length, 0);
});

test('planNotifications: 作品のない月の「作品まとめ」は予約しない', () => {
  const now = new Date(2026, 11, 11, 12);
  const monthly = (artworks: ReturnType<typeof art>[]) =>
    planNotifications({ ...EMPTY_FOR_TEST, artworks, settings: { ...EMPTY_FOR_TEST.settings, monthlyReminder: true, onThisDayReminder: false } }, now).map((p) => p.title);
  assert.deepEqual(monthly([art('c1', '2026-11-03')]), []);
  assert.deepEqual(monthly([art('c1', '2026-12-03')]), ['2026年12月の作品まとめができました']);
});

test('planNotifications: 1日の朝に開いても、その日19時の「先月の作品まとめ」は消えない', () => {
  const settings = { ...EMPTY_FOR_TEST.settings, monthlyReminder: true, onThisDayReminder: false };
  const data = { ...EMPTY_FOR_TEST, artworks: [art('c1', '2026-12-20')], settings };
  const nye = planNotifications(data, new Date(2026, 11, 31, 23));
  const morning = planNotifications(data, new Date(2027, 0, 1, 8));
  for (const p of [nye, morning]) {
    assert.equal(p.length, 1);
    assert.equal(p[0].title, '2026年12月の作品まとめができました');
    assert.deepEqual(p[0].at, new Date(2027, 0, 1, 19, 0, 0));
  }
  assert.equal(planNotifications(data, new Date(2027, 0, 1, 20)).length, 0);
});

import { pickForSummary } from '../src/lib/art.ts';

test('pickForSummary keeps favorites and spreads the rest', () => {
  const list = Array.from({ length: 20 }, (_, i) => art('c1', `2026-12-${String(i + 1).padStart(2, '0')}`, { favorite: i === 19 }));
  const p = pickForSummary(list, 9);
  assert.equal(p.length, 9);
  assert.ok(p.some((a) => a.favorite));
  assert.equal(p[0].date, '2026-12-01');
  assert.deepEqual(pickForSummary(list.slice(0, 3), 9).length, 3);
});

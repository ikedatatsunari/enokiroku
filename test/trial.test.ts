import { test } from 'node:test';
import assert from 'node:assert/strict';

import { planNotifications } from '../src/lib/notify-plan.ts';
import { PLUS_MONTHLY_ID, PLUS_YEARLY_ID } from '../src/lib/plus.ts';
import { cancelBy, trialEndsAt, trialNoticeAt, trialNoticeText, type TrialPurchase } from '../src/lib/trial.ts';
import type { AppData } from '../src/lib/types.ts';

const DAY = 86_400_000;
const now = new Date(2026, 11, 18, 12, 0, 0).getTime();
const trial = (extra: Partial<TrialPurchase> = {}): TrialPurchase => ({
  productId: PLUS_YEARLY_ID,
  transactionDate: now,
  expirationDateIOS: now + 7 * DAY,
  offerIOS: { paymentMode: 'free-trial', type: 'introductory' },
  renewalInfoIOS: { willAutoRenew: true },
  ...extra,
});

test('年額の無料体験中なら終わる日時を返す', () => {
  assert.equal(trialEndsAt([trial()], now), now + 7 * DAY);
  assert.equal(trialEndsAt([trial({ offerIOS: { paymentMode: 'FreeTrial', type: 'introductory' } })], now), now + 7 * DAY);
});

test('終了日が記録にないときは購入から7日後', () => {
  assert.equal(trialEndsAt([trial({ expirationDateIOS: null })], now), now + 7 * DAY);
});

test('無料体験でない・自動更新を止めた・終わったあと・月額は対象外', () => {
  assert.equal(trialEndsAt([trial({ offerIOS: null })], now), undefined);
  assert.equal(trialEndsAt([trial({ renewalInfoIOS: { willAutoRenew: false } })], now), undefined);
  assert.equal(trialEndsAt([trial({ expirationDateIOS: now - DAY })], now), undefined);
  assert.equal(trialEndsAt([trial({ productId: PLUS_MONTHLY_ID })], now), undefined);
});

test('お知らせは終わる2日前の19時', () => {
  const ends = new Date(2026, 11, 25, 10, 30).getTime();
  assert.deepEqual(trialNoticeAt(ends, now), new Date(2026, 11, 23, 19, 0, 0));
  assert.equal(trialNoticeAt(new Date(2026, 11, 19, 10, 0).getTime(), now), undefined);
});

test('深夜に終わるときは、解約の締め切りまで半日以上あるよう1日早く知らせる', () => {
  const ends = new Date(2026, 11, 25, 0, 30).getTime();
  const at = trialNoticeAt(ends, now);
  assert.deepEqual(at, new Date(2026, 11, 22, 19, 0, 0));
  assert.ok(cancelBy(ends) - at!.getTime() >= 12 * 3_600_000);
});

test('文面に、料金がかかる日時と Apple の「24時間前まで」の締め切りを日時で書く', () => {
  const { title, body } = trialNoticeText(new Date(2026, 11, 25, 10, 30).getTime());
  assert.match(body, /12月25日 10:30から/);
  assert.match(body, /24時間前の12月24日 10:30までに/);
  assert.doesNotMatch(title + body, /才能|伸び/);
});

const base = (settings: Partial<AppData['settings']>, plus = true): AppData => ({
  version: 1,
  children: [],
  artworks: [],
  plus,
  settings: { widgetMode: 'shuffle', monthlyReminder: false, onThisDayReminder: false, ...settings },
});

test('通知の一覧に無料体験のお知らせが入る（ほかの通知がオフでも）', () => {
  const ends = new Date(2026, 11, 25, 10, 30).getTime();
  const plan = planNotifications(base({ trialEndsAt: ends }), new Date(now));
  assert.equal(plan.length, 1);
  assert.deepEqual(plan[0].at, new Date(2026, 11, 23, 19, 0, 0));
  assert.match(plan[0].body, /12月25日 10:30から/);
  assert.doesNotMatch(plan[0].title + plan[0].body, /才能|伸び/);
});

test('Plus でない・無料体験の記録がないときは出さない', () => {
  const ends = new Date(2026, 11, 25).getTime();
  assert.equal(planNotifications(base({ trialEndsAt: ends }, false), new Date(now)).length, 0);
  assert.equal(planNotifications(base({}), new Date(now)).length, 0);
});

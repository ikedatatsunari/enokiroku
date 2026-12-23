import { test } from 'node:test';
import assert from 'node:assert/strict';

import { watchUntil, withTimeout } from '../src/lib/purchase-watch.ts';

/** 時計を進めるだけの、待たない時計 */
const fakeClock = () => {
  let t = 0;
  return { now: () => t, advance: (ms: number) => (t += ms), sleep: async (ms: number) => void (t += ms) };
};

test('問い合わせが毎回打ち切られても、始めてから2分で終わる', async () => {
  const c = fakeClock();
  let calls = 0;
  const r = await watchUntil({
    // 問い合わせは15秒（残りがそれより短ければ残り時間）かかって、確かめられない
    check: async (remaining) => {
      calls++;
      c.advance(Math.min(15_000, remaining));
      return false;
    },
    stillWaiting: () => true,
    intervalMs: 5000,
    limitMs: 120_000,
    now: c.now,
    sleep: c.sleep,
  });
  assert.equal(r, 'timeout');
  assert.ok(c.now() <= 120_000, `${c.now()}ms かかった`);
  assert.equal(calls, 6);
});

test('Plus を確認できたら、結果が先に届いたらすぐやめる', async () => {
  const c = fakeClock();
  let n = 0;
  assert.equal(await watchUntil({ check: async () => ++n === 2, stillWaiting: () => true, intervalMs: 5000, limitMs: 120_000, now: c.now, sleep: c.sleep }), 'found');
  assert.equal(c.now(), 10_000);
  let waiting = true;
  const c2 = fakeClock();
  const r = await watchUntil({
    check: async () => {
      waiting = false;
      return false;
    },
    stillWaiting: () => waiting,
    intervalMs: 5000,
    limitMs: 120_000,
    now: c2.now,
    sleep: c2.sleep,
  });
  assert.equal(r, 'stopped');
});

test('withTimeout：時間内なら値、過ぎたら・失敗したら null', async () => {
  assert.equal(await withTimeout(Promise.resolve(1), 50), 1);
  assert.equal(await withTimeout(new Promise((r) => setTimeout(() => r(1), 100)), 10), null);
  assert.equal(await withTimeout(Promise.reject(new Error('x')), 50), null);
});

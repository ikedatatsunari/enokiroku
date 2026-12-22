import { test } from 'node:test';
import assert from 'node:assert/strict';

import { latestOnly } from '../src/lib/latest-only.ts';

const tick = () => new Promise((r) => setTimeout(r, 5));

test('走っている間の呼び出しは重ねず、最後の1回だけあとで走らせる', async () => {
  const seen: number[] = [];
  let active = 0;
  let maxActive = 0;
  const run = latestOnly(async (n: number) => {
    active++;
    maxActive = Math.max(maxActive, active);
    await tick();
    seen.push(n);
    active--;
  });
  run(1);
  run(2);
  run(3);
  await run(4);
  assert.deepEqual(seen, [1, 4]);
  assert.equal(maxActive, 1);
});

test('失敗しても次の呼び出しは走る', async () => {
  const seen: number[] = [];
  const run = latestOnly(async (n: number) => {
    await tick();
    if (n === 1) throw new Error('x');
    seen.push(n);
  });
  run(1);
  await run(2);
  await run(3);
  assert.deepEqual(seen, [2, 3]);
});

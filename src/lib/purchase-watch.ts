// 購入の確認に使う時間の区切り。React Native を読み込まないので、Node のテストからも使える

/** promise が ms のうちに終わらなければ null を返す（失敗したときも null） */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<null>((r) => {
      timer = setTimeout(() => r(null), Math.max(0, ms));
    });
    return await Promise.race([promise, timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type WatchResult = 'found' | 'stopped' | 'timeout';

/**
 * 始めてから limitMs のあいだ、intervalMs おきに check を呼ぶ。
 * check には残り時間を渡すので、問い合わせがその時間で打ち切られれば、全体が limitMs を超えない。
 * stillWaiting が false になったら（購入の結果が先に届いたら）やめる。
 */
export async function watchUntil(opts: {
  check: (remainingMs: number) => Promise<boolean>;
  stillWaiting: () => boolean;
  intervalMs: number;
  limitMs: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}): Promise<WatchResult> {
  const now = opts.now ?? Date.now;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const end = now() + opts.limitMs;
  for (;;) {
    const left = end - now();
    if (left <= 0) return 'timeout';
    await sleep(Math.min(opts.intervalMs, left));
    if (!opts.stillWaiting()) return 'stopped';
    const remaining = end - now();
    if (remaining <= 0) return 'timeout';
    if (await opts.check(remaining)) return 'found';
    if (!opts.stillWaiting()) return 'stopped';
  }
}

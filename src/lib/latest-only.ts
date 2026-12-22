/**
 * 非同期の処理を1本ずつ順に走らせる。走っている間に呼ばれたら、最後の引数だけを覚えておき、
 * 終わってからその1回だけ走らせる（途中の呼び出しは捨てる。重ねて走らせない）。
 */
export function latestOnly<T>(run: (arg: T) => Promise<void>): (arg: T) => Promise<void> {
  let running: Promise<void> | null = null;
  let next: { arg: T } | null = null;
  const loop = async () => {
    while (next) {
      const { arg } = next;
      next = null;
      try {
        await run(arg);
      } catch {
        // 失敗しても次の呼び出しは走らせる
      }
    }
    running = null;
  };
  return (arg: T) => {
    next = { arg };
    running ??= loop();
    return running;
  };
}

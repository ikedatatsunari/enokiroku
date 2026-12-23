// 一時ファイルの片づけに使う判定。React Native を読み込まないので、Node のテストからも使える

/** file:// と iOS の /private を外して、同じ場所を同じ文字列で比べられるようにする */
function plainPath(uri: string): string {
  let p = decodeURI(uri.replace(/^file:\/\//, ''));
  if (p.startsWith('/private/')) p = p.slice('/private'.length);
  return p.replace(/\/+$/, '');
}

/** uri が dir の中（dir そのものは含めない）にあるか */
export function isInside(uri: string | undefined, dir: string): boolean {
  if (!uri || !dir) return false;
  const d = plainPath(dir);
  return !!d && plainPath(uri).startsWith(`${d}/`);
}

/**
 * fn の中で作ったファイルを track で覚えておき、fn が失敗したら全部消してから失敗を返す。
 * 成功したときは何も消さない（できた作品のファイルは残す）。
 */
export async function withCleanup<T>(fn: (track: (uri: string) => string) => Promise<T>, remove: (uri: string) => void): Promise<T> {
  const made: string[] = [];
  try {
    return await fn((uri) => {
      made.push(uri);
      return uri;
    });
  } catch (e) {
    for (const uri of made) remove(uri);
    throw e;
  }
}

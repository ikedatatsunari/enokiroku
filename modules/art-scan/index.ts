import { requireOptionalNativeModule } from 'expo';

type Native = {
  isAvailable(): boolean;
  scan(): Promise<string[]>;
};

const native = requireOptionalNativeModule<Native>('ArtScan');

/** 書類スキャン（自動で紙の四隅を補正）が使えるか */
export function canScan(): boolean {
  try {
    return !!native?.isAvailable();
  } catch {
    return false;
  }
}

/** スキャン画面を開き、撮ったページの一時ファイルURIを返す（キャンセル時は空配列） */
export async function scanArtworks(): Promise<string[]> {
  if (!native) throw new Error('この端末ではスキャンを使えません');
  return native.scan();
}

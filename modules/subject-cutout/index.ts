import { requireOptionalNativeModule } from 'expo';

type Native = {
  isAvailable(): boolean;
  cutout(uri: string): Promise<{ uri: string; width: number; height: number }>;
  cutoutOnWhite(uri: string): Promise<{ uri: string; width: number; height: number }>;
};

const native = requireOptionalNativeModule<Native>('SubjectCutout');

/** この端末で自動切り抜きが使えるか（iOS 17 以上の実機） */
export function canCutout(): boolean {
  try {
    return !!native?.isAvailable();
  } catch {
    return false;
  }
}

/** 写真から主役（人・キャラ・グッズ）を切り抜いた透過PNGの一時ファイルを返す */
export async function cutoutSubject(uri: string) {
  if (!native) throw new Error('この端末では自動切り抜きを使えません');
  return native.cutout(uri);
}

/** 工作の写真の背景を白くした JPEG の一時ファイルを返す（主役のまわりに少し余白） */
export async function cutoutOnWhite(uri: string) {
  if (!native) throw new Error('この端末では背景を白くできません');
  return native.cutoutOnWhite(uri);
}

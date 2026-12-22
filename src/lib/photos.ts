import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { canScan, scanArtworks } from '../../modules/art-scan';
import { APP_GROUP } from './config';
import { exifDate } from './dates';
import { ILLUST } from './illust';
import type { Artwork } from './types';

export type Picked = { uri: string; date?: string };

/** 書類スキャンで紙の絵を何枚でも続けて取り込む（四隅を自動補正） */
export async function scanPhotos(): Promise<Picked[]> {
  if (!canScan()) return [];
  const uris = await scanArtworks();
  return uris.map((uri) => ({ uri }));
}

export { canScan };

/** 写真から選ぶ（複数可）。撮影日を EXIF から読んで、描いた日の初期値にする */
export async function pickPhotos(): Promise<Picked[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 30,
    orderedSelection: true,
    exif: true,
    quality: 0.9,
  });
  if (res.canceled || !res.assets?.length) return [];
  return res.assets.map((a) => ({
    uri: a.uri,
    date: exifDate(a.exif?.DateTimeOriginal ?? a.exif?.DateTimeDigitized ?? a.exif?.DateTime),
  }));
}

/** カメラで撮る（工作など立体物向け）。許可がなければ空 */
export async function takePhoto(): Promise<Picked[]> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return [];
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 });
  if (res.canceled || !res.assets?.[0]) return [];
  return [{ uri: res.assets[0].uri }];
}

function dir(name: string): Directory {
  const d = new Directory(Paths.document, name);
  if (!d.exists) d.create({ intermediates: true });
  return d;
}

/** ウィジェットから読める App Group 内のフォルダ。取れなければ null */
function widgetDir(): Directory | null {
  try {
    const container = Paths.appleSharedContainers?.[APP_GROUP];
    if (!container) return null;
    const d = new Directory(container, 'widget');
    if (!d.exists) d.create({ intermediates: true });
    return d;
  } catch {
    return null;
  }
}

async function resize(uri: string, longSide: number, compress: number, w?: number, h?: number) {
  const ctx = ImageManipulator.manipulate(uri);
  const landscape = (w ?? 1) >= (h ?? 0);
  if (w && h) {
    if (Math.max(w, h) > longSide) ctx.resize(landscape ? { width: longSide } : { height: longSide });
  } else {
    ctx.resize({ width: longSide });
  }
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ format: SaveFormat.JPEG, compress });
  return out;
}

/**
 * 取り込んだ画像を3サイズで保存する。
 * 本体1600px（拡大して見る用）、一覧480px、ウィジェット360px（大きいとウィジェットが真っ白になる）。
 */
/** fileId を変えると別名で保存する（画像を差し替えたとき、表示の古いキャッシュを使わないように） */
export async function storeArtwork(id: string, uri: string, fileId: string = id) {
  // まず原寸を読んで向きと大きさを確定させる
  const probe = await (await ImageManipulator.manipulate(uri).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.92 });
  const w = probe.width;
  const h = probe.height;
  const big = await resize(probe.uri, 1600, 0.86, w, h);
  const photo = new File(dir('art'), `${fileId}.jpg`);
  if (photo.exists) photo.delete();
  new File(big.uri).copy(photo);
  const small = await storeSmall(probe.uri, fileId, w, h);
  return { photoUri: photo.uri, width: big.width, height: big.height, ...small };
}

/** 一覧用とウィジェット用の小さい画像を作る */
async function storeSmall(srcUri: string, fileId: string, w: number, h: number) {
  const thumb = await resize(srcUri, 480, 0.8, w, h);
  const th = new File(dir('thumb'), `${fileId}.jpg`);
  if (th.exists) th.delete();
  new File(thumb.uri).copy(th);

  let widgetUri: string | undefined;
  const wdir = widgetDir();
  if (wdir) {
    const small = await resize(srcUri, 360, 0.8, w, h);
    const wf = new File(wdir, `${fileId}.jpg`);
    if (wf.exists) wf.delete();
    new File(small.uri).copy(wf);
    widgetUri = wf.uri;
  }
  return { thumbUri: th.uri, widgetUri };
}

/** 背景を白くする前の写真を、別の場所にそのまま（縮めずに）取っておく */
export function keepOriginal(photoUri: string): string {
  const name = photoUri.split('/').pop() ?? `${Date.now()}.jpg`;
  const f = new File(dir('orig'), name);
  if (!f.exists) new File(photoUri).copy(f);
  return f.uri;
}

/** 取っておいた元の写真に戻す。写真は再圧縮せずにそのまま使い、一覧用とウィジェット用だけ作り直す */
export async function restoreOriginal(originalUri: string, fileId: string) {
  const probe = await ImageManipulator.manipulate(originalUri).renderAsync();
  const photo = new File(dir('art'), `${fileId}.jpg`);
  if (photo.exists) photo.delete();
  new File(originalUri).copy(photo);
  const small = await storeSmall(originalUri, fileId, probe.width, probe.height);
  return { photoUri: photo.uri, width: probe.width, height: probe.height, ...small };
}

/** 作品の画像・声のファイルを全部消す（作品やお子さまを削除したとき） */
export function deleteArtworkFiles(a: Artwork) {
  for (const uri of [a.photoUri, a.thumbUri, a.widgetUri, a.voiceUri, a.originalUri]) deleteFileQuietly(uri);
}

/** ウィジェット用の小さい画像だけを作り直す（バックアップから戻したとき。写真そのものは再圧縮しない） */
export async function storeWidgetImage(photoUri: string, fileId: string): Promise<string | undefined> {
  const wdir = widgetDir();
  if (!wdir) return undefined;
  const probe = await ImageManipulator.manipulate(photoUri).renderAsync();
  const small = await resize(photoUri, 360, 0.8, probe.width, probe.height);
  const wf = new File(wdir, `${fileId}.jpg`);
  if (wf.exists) wf.delete();
  new File(small.uri).copy(wf);
  return wf.uri;
}

/** 作品がまだないときにウィジェットに出す絵を、ウィジェットから読める場所に置く。置けなければ undefined */
export async function widgetIllustUri(): Promise<string | undefined> {
  const wdir = widgetDir();
  if (!wdir) return undefined;
  // 絵を描き直したら名前の番号を上げる（古いファイルが残らないように）
  const f = new File(wdir, 'empty-illust-v1.png');
  if (!f.exists) {
    const [asset] = await Asset.loadAsync(ILLUST.widget);
    if (!asset.localUri) return undefined;
    new File(asset.localUri).copy(f);
  }
  return f.uri;
}

/** 声のメモを保存場所へ移す */
export function storeVoice(id: string, tmpUri: string): string {
  const f = new File(dir('voice'), `${id}-${Date.now()}.m4a`);
  new File(tmpUri).copy(f);
  return f.uri;
}

export function deleteFileQuietly(uri?: string) {
  if (!uri) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // 失敗しても致命的ではない
  }
}

/** 端末内の保存先（アプリを入れ直すとパスの先頭が変わるため、ファイル名から今のパスを作り直す） */
export function resolveUri(uri: string | undefined): string | undefined {
  if (!uri) return uri;
  const m = uri.match(/\/(art|thumb|voice|orig)\/([^/]+)$/);
  if (!m) return uri;
  return new File(dir(m[1]), m[2]).uri;
}

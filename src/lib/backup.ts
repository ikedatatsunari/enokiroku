import { Directory, File, FileMode, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { strToU8, strFromU8, Unzip, UnzipPassThrough, Zip, ZipPassThrough } from 'fflate';

import { APP_NAME } from './config';
import { formatYMD } from './dates';
import { deleteTempQuietly, storeWidgetImage } from './photos';
import type { AppData, Artwork } from './types';

const fileName = (uri?: string) => (uri ? uri.split('/').pop() : undefined);

/**
 * 全作品をひとつの zip にまとめて共有シートを開く（ファイルApp・iCloud Drive・Google Drive などに保存）。
 * 写真が数百枚でもメモリを使いすぎないよう、1ファイルずつ書き出す。
 */
export async function exportBackup(data: AppData, onProgress?: (done: number, total: number) => void): Promise<boolean> {
  const out = new File(Paths.cache, `${APP_NAME}-backup-${formatYMD(new Date())}.zip`);
  if (out.exists) out.delete();
  out.create();
  const handle = out.open(FileMode.WriteOnly);
  let failed: unknown = null;
  const zip = new Zip((err, chunk) => {
    if (err) failed = err;
    else if (chunk.length) handle.writeBytesSync(chunk);
  });
  const add = (path: string, bytes: Uint8Array) => {
    const f = new ZipPassThrough(path);
    zip.add(f);
    f.push(bytes, true);
  };
  try {
    const meta: AppData = {
      ...data,
      // Plus は購入した Apple ID にひもづくので、バックアップには入れない
      plus: undefined,
      plusTest: undefined,
      artworks: data.artworks.map((a) => ({
        ...a,
        photoUri: `art/${fileName(a.photoUri)}`,
        thumbUri: `thumb/${fileName(a.thumbUri)}`,
        widgetUri: undefined,
        voiceUri: a.voiceUri ? `voice/${fileName(a.voiceUri)}` : undefined,
        originalUri: a.originalUri ? `orig/${fileName(a.originalUri)}` : undefined,
      })),
    };
    add('data.json', strToU8(JSON.stringify(meta)));
    const total = data.artworks.length;
    for (let i = 0; i < total; i++) {
      const a = data.artworks[i];
      for (const [folder, uri] of [
        ['art', a.photoUri],
        ['thumb', a.thumbUri],
        ['voice', a.voiceUri],
        ['orig', a.originalUri],
      ] as const) {
        if (!uri) continue;
        const f = new File(uri);
        if (f.exists) add(`${folder}/${fileName(uri)}`, await f.bytes());
      }
      onProgress?.(i + 1, total);
    }
    zip.end();
  } finally {
    handle.close();
  }
  if (failed) throw failed;
  if (!(await Sharing.isAvailableAsync())) {
    deleteTempQuietly(out.uri);
    return false;
  }
  try {
    await Sharing.shareAsync(out.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive', dialogTitle: 'バックアップを保存' });
  } finally {
    // 共有し終えたら、キャッシュに作った zip は残さない
    deleteTempQuietly(out.uri);
  }
  return true;
}

/** バックアップ zip を選んで読み込み、今のデータと合わせる（同じ作品は上書き、ない作品は追加） */
export async function importBackup(current: AppData, onProgress?: (msg: string) => void): Promise<AppData | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'public.zip-archive'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const src = new File(res.assets[0].uri);

  let json = '';
  const writers: Promise<void>[] = [];
  const unzip = new Unzip((entry) => {
    const name = entry.name;
    if (name.endsWith('/') || name.includes('..')) return;
    const chunks: Uint8Array[] = [];
    entry.ondata = (err, chunk, final) => {
      if (err) return;
      chunks.push(chunk);
      if (!final) return;
      const size = chunks.reduce((s, c) => s + c.length, 0);
      const all = new Uint8Array(size);
      let o = 0;
      for (const c of chunks) {
        all.set(c, o);
        o += c.length;
      }
      if (name === 'data.json') {
        json = strFromU8(all);
        return;
      }
      const [folder, file] = name.split('/');
      if (!file || !['art', 'thumb', 'voice', 'orig'].includes(folder)) return;
      const d = new Directory(Paths.document, folder);
      if (!d.exists) d.create({ intermediates: true });
      const target = new File(d, file);
      writers.push(
        Promise.resolve().then(() => {
          if (target.exists) target.delete();
          target.create();
          return target.write(all);
        }),
      );
    };
    entry.start();
  });
  unzip.register(UnzipPassThrough);

  const h = src.open(FileMode.ReadOnly);
  try {
    const CHUNK = 1 << 20;
    const size = h.size ?? 0;
    let read = 0;
    for (;;) {
      const buf = await h.readBytes(CHUNK);
      read += buf.length;
      const last = buf.length < CHUNK || read >= size;
      unzip.push(buf, last);
      onProgress?.(`読み込み中… ${Math.round((read / Math.max(size, 1)) * 100)}%`);
      if (last) break;
    }
  } finally {
    h.close();
    // 選んだファイルのキャッシュへのコピーは、読み終えたら残さない
    deleteTempQuietly(src.uri);
  }
  await Promise.all(writers);
  if (!json) throw new Error('バックアップファイルではないようです');

  const incoming = JSON.parse(json) as AppData;
  const docs = Paths.document.uri.replace(/\/?$/, '/');
  const restored: Artwork[] = [];
  for (let i = 0; i < incoming.artworks.length; i++) {
    const a = incoming.artworks[i];
    const art: Artwork = {
      ...a,
      photoUri: docs + a.photoUri,
      thumbUri: docs + a.thumbUri,
      voiceUri: a.voiceUri ? docs + a.voiceUri : undefined,
      originalUri: a.originalUri ? docs + a.originalUri : undefined,
    };
    // ウィジェット用の小さな画像は作り直す（写真と一覧用の画像は zip のものをそのまま使う）
    try {
      art.widgetUri = await storeWidgetImage(art.photoUri, fileName(a.photoUri)?.replace(/\.jpg$/, '') ?? a.id);
    } catch {
      // 画像がない作品はそのまま
    }
    restored.push(art);
    onProgress?.(`作品を戻しています… ${i + 1}/${incoming.artworks.length}`);
  }

  const childIds = new Set(incoming.children.map((c) => c.id));
  const artIds = new Set(restored.map((a) => a.id));
  return {
    ...current,
    children: [...current.children.filter((c) => !childIds.has(c.id)), ...incoming.children],
    artworks: [...current.artworks.filter((a) => !artIds.has(a.id)), ...restored],
    settings: { ...current.settings, lastBackupAt: current.settings.lastBackupAt },
  };
}

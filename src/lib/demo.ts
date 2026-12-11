import type { AppData } from './types';

/** Web 確認・ストア画像用のサンプル（?demo=1 のときだけ使う。アプリには影響しない） */
export function demoData(): AppData {
  const yui = { id: 'yui', name: 'ゆい', birthday: '2020-06-14', color: '#F26B3A', emoji: '🐰' };
  const sora = { id: 'sora', name: 'そら', birthday: '2023-02-03', color: '#3FA7D6', emoji: '🦖' };
  const w = (n: number) => ({ photoUri: `/demo/d${n}.jpg`, thumbUri: `/demo/d${n}.jpg`, widgetUri: `/demo/d${n}.jpg`, width: n === 2 || n === 7 ? 900 : 1200, height: n === 2 || n === 7 ? 1200 : 900 });
  const list: [string, string, number, string, string?, boolean?][] = [
    ['yui', '2022-08-20', 8, 'ぐるぐる', 'これね、かぜ', false],
    ['yui', '2023-05-03', 6, 'にじ', 'にじのうえ あるくの', true],
    ['yui', '2023-12-11', 10, 'ねこのミーちゃん', undefined, false],
    ['yui', '2024-07-07', 2, 'おうち', 'ここに みんなですむの', false],
    ['yui', '2025-03-15', 7, 'おはなばたけ', undefined, true],
    ['yui', '2025-12-11', 9, 'わたし', 'ピンクのスカートはいてるの', false],
    ['yui', '2026-11-03', 1, 'かぞく', 'おおきいのがパパで、まんなかがママ', true],
    ['yui', '2026-11-18', 3, 'ママとくじら', 'くじらさん ないてないよ わらってるの', true],
    ['yui', '2026-11-25', 5, 'うちゅうにいくロケット', undefined, false],
    ['sora', '2026-11-08', 8, 'ぐるぐるパンチ', 'パーンチ！', false],
    ['sora', '2026-11-22', 4, 'あかいくるま', 'ブーブー はやいの', true],
    ['sora', '2026-12-05', 6, 'にじ', undefined, false],
  ];
  return {
    version: 1,
    children: [yui, sora],
    artworks: list.map(([childId, date, n, title, words, favorite], i) => ({
      id: `demo${i}`,
      childId,
      date,
      title,
      words,
      favorite: !!favorite,
      kind: 'drawing',
      voiceUri: i === 7 ? '/demo/none.m4a' : undefined,
      voiceSec: i === 7 ? 12 : undefined,
      createdAt: i,
      ...w(n),
    })),
    settings: { widgetMode: 'shuffle', monthlyReminder: true, onThisDayReminder: true, lastBackupAt: Date.UTC(2026, 11, 1) },
  };
}

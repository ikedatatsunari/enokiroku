import { ageAt, monthKey, parseYMD } from './dates.ts';
import type { Artwork, Child } from './types.ts';

/** icon は Ionicons（MIT）の名前 */
export type KindIcon = 'brush-outline' | 'cut-outline' | 'mail-outline' | 'school-outline' | 'star-outline';

export const KINDS: { id: Artwork['kind']; label: string; icon: KindIcon }[] = [
  { id: 'drawing', label: 'お絵かき', icon: 'brush-outline' },
  { id: 'craft', label: '工作', icon: 'cut-outline' },
  { id: 'letter', label: 'お手紙', icon: 'mail-outline' },
  { id: 'school', label: '園・学校', icon: 'school-outline' },
  { id: 'other', label: 'そのほか', icon: 'star-outline' },
];

export function kindOf(id: Artwork['kind']) {
  return KINDS.find((k) => k.id === id) ?? KINDS[0];
}

/** 新しい順（同じ日は登録が新しい順） */
export function sortNewest(list: Artwork[]): Artwork[] {
  return [...list].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export type TimelineSection = {
  key: string;
  /** 「3歳」や「2025年」 */
  title: string;
  /** 「2024.4〜2025.3」など補足 */
  sub: string;
  items: Artwork[];
};

/**
 * 成長の年表。誕生日がある子は「〇歳」ごと、ない子は年ごとにまとめる。
 * 古い順（成長の流れが読めるように）。
 */
export function timeline(child: Child, all: Artwork[]): TimelineSection[] {
  const mine = all.filter((a) => a.childId === child.id).sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
  const map = new Map<string, TimelineSection>();
  for (const a of mine) {
    const age = ageAt(child.birthday, a.date);
    const key = age ? `age-${age.y}` : `year-${a.date.slice(0, 4)}`;
    let sec = map.get(key);
    if (!sec) {
      sec = { key, title: age ? `${age.y}歳` : `${a.date.slice(0, 4)}年`, sub: '', items: [] };
      map.set(key, sec);
    }
    sec.items.push(a);
  }
  const out = [...map.values()];
  for (const s of out) {
    const first = s.items[0].date;
    const last = s.items[s.items.length - 1].date;
    s.sub = `${s.items.length}作品 · ${first.slice(0, 7).replace('-', '.')}〜${last.slice(0, 7).replace('-', '.')}`;
  }
  return out;
}

/** その月の作品（子どもで絞り込み可）。古い順 */
export function worksInMonth(all: Artwork[], key: string, childId?: string): Artwork[] {
  return all
    .filter((a) => monthKey(a.date) === key && (!childId || a.childId === childId))
    .sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
}

/** 作品がある月の一覧（新しい順） */
export function monthsWithWorks(all: Artwork[], childId?: string): string[] {
  const set = new Set(all.filter((a) => !childId || a.childId === childId).map((a) => monthKey(a.date)));
  return [...set].sort().reverse();
}

/** 〇年前の今日（同じ月日、今年より前）。年の新しい順 */
export function onThisDay(all: Artwork[], today: Date): { years: number; art: Artwork }[] {
  const md = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const y = today.getFullYear();
  return all
    .filter((a) => a.date.slice(5) === md && Number(a.date.slice(0, 4)) < y)
    .map((art) => ({ years: y - Number(art.date.slice(0, 4)), art }))
    .sort((a, b) => a.years - b.years);
}

/** 日付から決まる疑似乱数（同じ日は同じ作品、毎日入れ替わる） */
export function dayHash(d: Date, salt = 0): number {
  let h = 2166136261 ^ salt;
  const s = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 今日の1枚。〇年前の今日があればそれを優先、なければお気に入り→全体から日替わり */
export function pickOfDay(all: Artwork[], today: Date, opts: { mode?: 'shuffle' | 'favorite' | 'latest'; childId?: string } = {}) {
  const pool = all.filter((a) => !opts.childId || a.childId === opts.childId);
  if (!pool.length) return null;
  const otd = onThisDay(pool, today)[0];
  if (otd) return { art: otd.art, reason: `${otd.years}年前の今日` };
  if (opts.mode === 'latest') return { art: sortNewest(pool)[0], reason: 'さいしんの作品' };
  const favs = pool.filter((a) => a.favorite);
  const src = opts.mode === 'favorite' && favs.length ? favs : favs.length && dayHash(today, 7) % 2 === 0 ? favs : pool;
  const sorted = [...src].sort((a, b) => (a.id < b.id ? -1 : 1));
  return { art: sorted[dayHash(today) % sorted.length], reason: opts.mode === 'favorite' && favs.length ? 'お気に入り' : 'きょうの1枚' };
}

/** 今年・全体の数など、ホームの小さな集計 */
export function stats(all: Artwork[], today: Date, childId?: string) {
  const pool = all.filter((a) => !childId || a.childId === childId);
  const y = String(today.getFullYear());
  const thisMonth = monthKey(`${y}-${String(today.getMonth() + 1).padStart(2, '0')}-01`);
  const days = new Set(pool.map((a) => a.date));
  return {
    total: pool.length,
    thisYear: pool.filter((a) => a.date.startsWith(y)).length,
    thisMonth: pool.filter((a) => monthKey(a.date) === thisMonth).length,
    days: days.size,
    since: pool.length ? pool.reduce((m, a) => (a.date < m ? a.date : m), pool[0].date) : undefined,
  };
}

/** 同じ子の作品を、年齢の離れた2枚で「くらべる」候補にする（いちばん古い1枚といちばん新しい1枚） */
export function compareSuggestion(all: Artwork[], childId: string): [Artwork, Artwork] | null {
  const mine = all.filter((a) => a.childId === childId && a.kind === 'drawing');
  if (mine.length < 2) return null;
  const sorted = [...mine].sort((a, b) => (a.date < b.date ? -1 : 1));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (parseYMD(last.date).getTime() - parseYMD(first.date).getTime() < 90 * 86_400_000) return null;
  return [first, last];
}

/** 月まとめに載せる作品を選ぶ（お気に入り優先、残りは月の中で均等に）。日付順で返す */
export function pickForSummary(list: Artwork[], max = 9): Artwork[] {
  if (list.length <= max) return list;
  const favs = list.filter((a) => a.favorite).slice(0, max);
  const rest = list.filter((a) => !a.favorite);
  const need = max - favs.length;
  const picked: Artwork[] = [];
  for (let i = 0; i < need; i++) picked.push(rest[Math.floor((i * rest.length) / need)]);
  const ids = new Set([...favs, ...picked].map((a) => a.id));
  return list.filter((a) => ids.has(a.id));
}

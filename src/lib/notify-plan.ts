import { formatYMD, monthLabel, prevMonthKey } from './dates.ts';
import { trialNoticeAt } from './trial.ts';
import type { AppData } from './types.ts';

export type Planned = { at: Date; title: string; body: string; data: Record<string, string> };

const MAX = 55;

/**
 * これから届ける通知の一覧（純粋関数）。
 * ・毎月1日19時「先月の作品まとめ」（先月に作品がある月だけ…は未来の分からないので、毎月出す）
 * ・〇年前の今日 8時（過去に同じ月日の作品がある日）
 * ・年額の無料体験が終わる2日前の19時（ほかの通知の設定に関係なく、無料体験中だけ）
 */
export function planNotifications(data: AppData, now: Date): Planned[] {
  const out: Planned[] = [];
  const names = data.children.map((c) => c.name).filter(Boolean);
  const who = names.length === 1 ? `${names[0]}の` : '';

  const ends = data.settings.trialEndsAt;
  const notice = ends && data.plus ? trialNoticeAt(ends, now.getTime()) : undefined;
  if (ends && notice) {
    const d = new Date(ends);
    out.push({
      at: notice,
      title: 'えのきろく Plus の無料体験は、あと2日で終わります',
      body: `${d.getMonth() + 1}月${d.getDate()}日から年額プランの料金がかかります。続けない場合は、それまでに iPhone の「設定」から解約できます。`,
      data: { url: '/plus' },
    });
  }

  if (data.settings.monthlyReminder && data.artworks.length) {
    for (let i = 0; i < 12; i++) {
      const at = new Date(now.getFullYear(), now.getMonth() + 1 + i, 1, 19, 0, 0);
      const key = prevMonthKey(at);
      out.push({
        at,
        title: `${monthLabel(key)}の${who}作品まとめができました`,
        body: 'タップして、おじいちゃん・おばあちゃんに送ろう',
        data: { url: `/summary?month=${key}` },
      });
    }
  }

  if (data.settings.onThisDayReminder) {
    const byMd = new Map<string, number>();
    for (const a of data.artworks) {
      const md = a.date.slice(5);
      const y = Number(a.date.slice(0, 4));
      byMd.set(md, Math.min(byMd.get(md) ?? 9999, y));
    }
    for (let i = 0; i < 366 && out.length < MAX; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 8, 0, 0);
      if (day <= now) continue;
      const md = formatYMD(day).slice(5);
      const first = byMd.get(md);
      if (!first || first >= day.getFullYear()) continue;
      const years = day.getFullYear() - first;
      out.push({
        at: day,
        title: `${years}年前の今日の作品があります`,
        body: 'あのころの絵を見てみよう',
        data: { url: `/onthisday?date=${formatYMD(day)}` },
      });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX);
}

import { pickOfDay } from './art.ts';
import { ageLabel, formatShort } from './dates.ts';
import type { AppData } from './types.ts';

const DAYS = 14;

/** その日のウィジェットの中身（純粋関数） */
export function widgetPropsFor(data: AppData, on: Date) {
  const withWidget = data.artworks.filter((a) => a.widgetUri);
  const pick = pickOfDay(withWidget, on, { mode: data.settings.widgetMode, childId: data.settings.widgetChildId });
  if (!pick) {
    return { empty: true, imageUri: '', reason: '', caption: '', title: '', date: '', accent: '#F26B3A' };
  }
  const child = data.children.find((c) => c.id === pick.art.childId);
  const age = ageLabel(child?.birthday, pick.art.date);
  return {
    empty: false,
    imageUri: pick.art.widgetUri ?? '',
    reason: pick.reason,
    caption: [child?.name, age].filter(Boolean).join(' '),
    title: pick.art.title ?? '',
    date: formatShort(pick.art.date),
    accent: child?.color ?? '#F26B3A',
  };
}

/** 今日から2週間、毎日0時に絵が入れ替わる */
export function buildWidgetTimeline(data: AppData, now: Date) {
  const out: { date: Date; props: ReturnType<typeof widgetPropsFor> }[] = [];
  for (let i = 0; i < DAYS; i++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    out.push({ date: i === 0 ? now : day, props: widgetPropsFor(data, day) });
  }
  return out;
}

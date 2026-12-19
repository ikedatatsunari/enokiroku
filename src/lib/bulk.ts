import type { ArtKind, Artwork } from './types.ts';

/** まとめて付け直す内容（undefined の項目は変えない） */
export type BulkPatch = { childId?: string; date?: string; kind?: ArtKind };

/** 選んだ作品に同じ変更をあてる。変わった作品だけを返す */
export function applyBulk(all: Artwork[], ids: readonly string[], patch: BulkPatch): Artwork[] {
  const pick = new Set(ids);
  const out: Artwork[] = [];
  for (const a of all) {
    if (!pick.has(a.id)) continue;
    const next: Artwork = {
      ...a,
      ...(patch.childId ? { childId: patch.childId } : null),
      ...(patch.date ? { date: patch.date } : null),
      ...(patch.kind ? { kind: patch.kind } : null),
    };
    if (next.childId !== a.childId || next.date !== a.date || next.kind !== a.kind) out.push(next);
  }
  return out;
}

/** 選んだ作品の共通の値（ばらばらなら undefined）。画面の初期値に使う */
export function commonValues(all: Artwork[], ids: readonly string[]): BulkPatch {
  const pick = all.filter((a) => ids.includes(a.id));
  const same = <K extends keyof BulkPatch>(k: K) => (pick.length && pick.every((a) => a[k] === pick[0][k]) ? (pick[0][k] as BulkPatch[K]) : undefined);
  return { childId: same('childId'), date: same('date'), kind: same('kind') };
}

/** 選んだ作品が全部お気に入りなら true（ボタンを「外す」にするか決める） */
export function allFavorite(all: Artwork[], ids: readonly string[]): boolean {
  const pick = new Set(ids);
  const list = all.filter((a) => pick.has(a.id));
  return list.length > 0 && list.every((a) => a.favorite);
}

/** 選んだ作品のお気に入りをそろえる。変わった作品だけを返す */
export function setFavorites(all: Artwork[], ids: readonly string[], favorite: boolean): Artwork[] {
  const pick = new Set(ids);
  return all.filter((a) => pick.has(a.id) && !!a.favorite !== favorite).map((a) => ({ ...a, favorite }));
}

/** 月の作品を全部選ぶ／全部外す（すでに全部選んでいれば外す） */
export function toggleGroup(picked: readonly string[], group: readonly string[]): string[] {
  const set = new Set(picked);
  const allIn = group.length > 0 && group.every((id) => set.has(id));
  if (allIn) return picked.filter((id) => !group.includes(id));
  return [...picked, ...group.filter((id) => !set.has(id))];
}

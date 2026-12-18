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

/** 日付は端末のローカル時刻で YYYY-MM-DD として扱う */

export function formatYMD(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function parseYMD(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatJP(s: string): string {
  const d = parseYMD(s);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export function formatShort(s: string): string {
  const d = parseYMD(s);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

/** 誕生日から見た年齢（年・月）。誕生日より前の日付は null */
export function ageAt(birthday: string | undefined, on: string): { y: number; m: number } | null {
  if (!birthday) return null;
  const b = parseYMD(birthday);
  const d = parseYMD(on);
  if (d < b) return null;
  let months = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth());
  if (d.getDate() < b.getDate()) months -= 1;
  return { y: Math.floor(months / 12), m: months % 12 };
}

/** 「3歳2ヶ月」 */
export function ageLabel(birthday: string | undefined, on: string): string {
  const a = ageAt(birthday, on);
  if (!a) return '';
  if (a.y === 0) return `${a.m}ヶ月`;
  return a.m === 0 ? `${a.y}歳` : `${a.y}歳${a.m}ヶ月`;
}

/** EXIF の "2024:05:03 10:22:11" を YYYY-MM-DD に。読めなければ undefined */
export function exifDate(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const m = v.match(/^(\d{4})[:-](\d{2})[:-](\d{2})/);
  if (!m) return undefined;
  const y = Number(m[1]);
  if (y < 1990 || y > 2100) return undefined;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

export function monthKey(s: string): string {
  return s.slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${y}年${m}月`;
}

/** 前の月の YYYY-MM */
export function prevMonthKey(on: Date): string {
  const d = new Date(on.getFullYear(), on.getMonth() - 1, 1);
  return formatYMD(d).slice(0, 7);
}

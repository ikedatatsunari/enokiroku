// 作品集（PDF）の中身を作る。React Native を読み込まないので、Node のテストからも使える

export type BookPage = {
  /** data:image/jpeg;base64,... */
  img: string;
  title?: string;
  /** 「2026年11月18日」 */
  date: string;
  /** 「6歳5ヶ月」 */
  age?: string;
  words?: string;
};

export type BookInput = {
  title: string;
  sub?: string;
  cover?: string;
  pages: BookPage[];
  appName: string;
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A4 縦。表紙1ページ＋作品1点につき1ページ */
export function bookHtml(b: BookInput): string {
  const pages = b.pages
    .map(
      (p) => `<section class="page">
  <div class="art"><img src="${p.img}" /></div>
  <div class="cap">
    <div class="t">${esc(p.title || '無題')}</div>
    <div class="d">${esc(p.date)}${p.age ? `・${esc(p.age)}` : ''}</div>
    ${p.words ? `<div class="w">「${esc(p.words)}」</div>` : ''}
  </div>
</section>`,
    )
    .join('\n');
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8" />
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: "Hiragino Maru Gothic ProN", "Hiragino Sans", sans-serif; color: #2F2A24; background: #FFFBF3; }
.page { width: 210mm; height: 297mm; padding: 18mm 16mm; display: flex; flex-direction: column; page-break-after: always; break-after: page; }
.page:last-child { page-break-after: auto; break-after: auto; }
.cover { justify-content: center; align-items: center; text-align: center; gap: 10mm; }
.cover .img { width: 120mm; height: 120mm; background: #fff; border-radius: 4mm; padding: 4mm; box-shadow: 0 1mm 3mm rgba(0,0,0,.12); }
.cover img { width: 100%; height: 100%; object-fit: contain; }
.cover h1 { font-size: 30pt; font-weight: 900; }
.cover p { font-size: 14pt; color: #857B6E; }
.art { flex: 1; background: #fff; border-radius: 3mm; padding: 6mm; box-shadow: 0 1mm 3mm rgba(0,0,0,.12); display: flex; align-items: center; justify-content: center; min-height: 0; }
.art img { max-width: 100%; max-height: 100%; object-fit: contain; }
.cap { padding-top: 7mm; text-align: center; }
.t { font-size: 18pt; font-weight: 900; }
.d { font-size: 11pt; color: #857B6E; margin-top: 2mm; }
.w { font-size: 13pt; margin-top: 4mm; line-height: 1.6; }
.foot { font-size: 9pt; color: #B5AB9E; }
</style></head><body>
<section class="page cover">
  ${b.cover ? `<div class="img"><img src="${b.cover}" /></div>` : ''}
  <h1>${esc(b.title)}</h1>
  ${b.sub ? `<p>${esc(b.sub)}</p>` : ''}
  <p class="foot">${esc(b.appName)}</p>
</section>
${pages}
</body></html>`;
}

/** 作品のある年（新しい順） */
export function yearsWithWorks(dates: string[]): string[] {
  return [...new Set(dates.map((d) => d.slice(0, 4)))].sort().reverse();
}

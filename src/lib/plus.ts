// Plus（有料）の設定。React Native を読み込まないので、Node のテストからも使える

/** 買い切り（非消耗型） */
export const PLUS_PRODUCT_ID = 'jp.kodomonoe.app.plus';
/** 自動更新の購読（同じサブスクリプショングループに入れる） */
export const PLUS_YEARLY_ID = 'jp.kodomonoe.app.plus.yearly';
export const PLUS_MONTHLY_ID = 'jp.kodomonoe.app.plus.monthly';
export const PLUS_SUB_IDS = [PLUS_YEARLY_ID, PLUS_MONTHLY_ID];
export const PLUS_ALL_IDS = [PLUS_PRODUCT_ID, ...PLUS_SUB_IDS];

export type PlusPlan = 'yearly' | 'monthly' | 'lifetime';
export const PLAN_ID: Record<PlusPlan, string> = { yearly: PLUS_YEARLY_ID, monthly: PLUS_MONTHLY_ID, lifetime: PLUS_PRODUCT_ID };

/** ストアから値段が届かないとき（Web 確認など）の目安。承認済みの価格 */
export const FALLBACK_PRICE: Record<PlusPlan, string> = { yearly: '¥2,400', monthly: '¥300', lifetime: '¥4,800' };

/** 無料で登録できるお子さまの人数 */
export const FREE_CHILD_LIMIT = 2;

/** 新しくお子さまを登録できるか */
export function canAddChild(count: number, plus: boolean): boolean {
  return plus || count < FREE_CHILD_LIMIT;
}

/** 作品集（PDF）1冊に入れる作品の上限（端末のメモリを守るため） */
export const BOOK_MAX = 100;

/** 年額プランの無料体験の日数（App Store Connect の「お試しオファー」と必ず合わせる） */
export const TRIAL_DAYS = 7;

export const PLUS_FEATURES = [
  { title: '作品集（PDF）', body: '1年分の作品を、表紙つきの作品集にまとめます。印刷したり、祖父母に送ったりできます' },
  { title: 'お子さま3人以上', body: '無料では2人まで。きょうだいが多くても全員の記録を残せます' },
  { title: '月まとめのデザイン追加', body: 'クラフト・額縁・パステルの3種類が増えます' },
  { title: 'これからの追加機能', body: 'Plus向けの新機能も、追加料金なしで使えます' },
];

export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

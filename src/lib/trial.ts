import { PLUS_YEARLY_ID, TRIAL_DAYS } from './plus.ts';

/** 無料体験のお知らせに使う、購入記録の一部（expo-iap の Purchase と同じ名前） */
export type TrialPurchase = {
  productId: string;
  transactionDate: number;
  expirationDateIOS?: number | null;
  offerIOS?: { paymentMode: string; type: string } | null;
  renewalInfoIOS?: { willAutoRenew: boolean } | null;
};

/** 何日前に知らせるか */
export const TRIAL_NOTICE_DAYS = 2;

const isFreeTrial = (p: TrialPurchase) => !!p.offerIOS && /free/i.test(p.offerIOS.paymentMode.replace(/[-_ ]/g, ''));

/**
 * 年額の無料体験が終わる日時（ミリ秒）。無料体験中でなければ undefined。
 * ・自動更新をすでに止めている人には知らせない（料金はかからないため）
 * ・終了日が記録にないときは、購入日から TRIAL_DAYS 日後とみなす
 */
export function trialEndsAt(purchases: readonly TrialPurchase[], now: number): number | undefined {
  for (const p of purchases) {
    if (p.productId !== PLUS_YEARLY_ID || !isFreeTrial(p)) continue;
    if (p.renewalInfoIOS && p.renewalInfoIOS.willAutoRenew === false) continue;
    const end = p.expirationDateIOS ?? p.transactionDate + TRIAL_DAYS * 86_400_000;
    if (end > now) return end;
  }
  return undefined;
}

/** お知らせを出す日時：終わる2日前の19時（もう過ぎていれば undefined） */
export function trialNoticeAt(endsAt: number, now: number): Date | undefined {
  const end = new Date(endsAt);
  const at = new Date(end.getFullYear(), end.getMonth(), end.getDate() - TRIAL_NOTICE_DAYS, 19, 0, 0);
  return at.getTime() > now ? at : undefined;
}

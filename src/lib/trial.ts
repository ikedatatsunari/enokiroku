import { PLUS_YEARLY_ID, TRIAL_DAYS } from './plus.ts';

/** 無料体験のお知らせに使う、購入記録の一部（expo-iap の Purchase と同じ名前） */
export type TrialPurchase = {
  productId: string;
  transactionDate: number;
  expirationDateIOS?: number | null;
  offerIOS?: { paymentMode: string; type: string } | null;
  renewalInfoIOS?: { willAutoRenew: boolean } | null;
};

const HOUR = 3_600_000;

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

/**
 * お知らせを出す日時：終わる2日前の19時（もう過ぎていれば undefined）。
 * Apple の決まりで解約できるのは「終わる24時間前まで」なので、お知らせから解約の締め切りまでに
 * 半日もない（終わるのが深夜・早朝の）ときは、もう1日早く知らせる。
 */
export function trialNoticeAt(endsAt: number, now: number): Date | undefined {
  const end = new Date(endsAt);
  let at = new Date(end.getFullYear(), end.getMonth(), end.getDate() - TRIAL_NOTICE_DAYS, 19, 0, 0);
  if (cancelBy(endsAt) - at.getTime() < 12 * HOUR) at = new Date(at.getFullYear(), at.getMonth(), at.getDate() - 1, 19, 0, 0);
  return at.getTime() > now ? at : undefined;
}

/** 料金がかからないように解約できる締め切り（Apple の決まりで、終わる24時間前） */
export function cancelBy(endsAt: number): number {
  return endsAt - 24 * HOUR;
}

/** 「12月24日 10:30」の形 */
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** お知らせの文面 */
export function trialNoticeText(endsAt: number): { title: string; body: string } {
  return {
    title: 'えのきろく Plus の無料体験が、もうすぐ終わります',
    body: `${formatDateTime(endsAt)}から年額プランの料金がかかります。続けない場合は、終わる24時間前の${formatDateTime(cancelBy(endsAt))}までに、iPhone の「設定」→ Apple ID →「サブスクリプション」から解約できます。`,
  };
}

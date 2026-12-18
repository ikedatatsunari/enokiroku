import { FALLBACK_PRICE } from './plus';
import type { PlusShop } from './iap';

export type { PlusShop };

export function PlusSync() {
  return null;
}

/** Web（確認・ストア画像用）では購入しない。値段は承認済みの目安を出す */
export function usePlusShop(): PlusShop {
  return {
    available: false,
    plans: { yearly: { price: FALLBACK_PRICE.yearly, trial: false }, monthly: { price: FALLBACK_PRICE.monthly, trial: false }, lifetime: { price: FALLBACK_PRICE.lifetime, trial: false } },
    busy: false,
    message: null,
    buy: () => {},
    restore: () => {},
  };
}

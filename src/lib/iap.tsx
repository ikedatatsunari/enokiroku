import { getAvailablePurchases, useIAP, type Purchase } from 'expo-iap';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { isTestFlight } from '../../modules/app-env';
import { ensurePermission } from './notifications';
import { PLAN_ID, PLUS_ALL_IDS, PLUS_PRODUCT_ID, PLUS_SUB_IDS, type PlusPlan } from './plus';
import { watchUntil, withTimeout } from './purchase-watch';
import { useStore } from './store';
import { trialEndsAt } from './trial';

const owns = (list: Purchase[]) => list.some((p) => PLUS_ALL_IDS.includes(p.productId) && p.purchaseState !== 'pending');

/** Apple に今の権利（買い切り・有効な購読）を問い合わせる。確かめられない・時間内に返事がなければ null */
async function fetchActive(timeoutMs = 15_000): Promise<Purchase[] | null> {
  const list = await withTimeout(getAvailablePurchases({ onlyIncludeActiveItemsIOS: true }), timeoutMs);
  return list === null ? null : (list ?? []);
}

/** Plus を持っているか。確かめられなければ null */
async function fetchOwned(timeoutMs?: number): Promise<boolean | null> {
  const list = await fetchActive(timeoutMs);
  return list ? owns(list) : null;
}

const UNCHECKED = 'Apple の購入記録を確かめられませんでした。通信できる場所で、もう一度お試しください。';

/**
 * 起動時と、アプリに戻ったときに購入履歴を確認する。
 * 見つかれば Plus を有効に、確認できたうえで何もなければ（購読が切れた）無効に戻す。
 * 通信できないなど確認に失敗したときは変えない。
 */
export function PlusSync() {
  const { data, setPlus, revokePlus, setSettings } = useStore();
  const { connected } = useIAP();
  // 最新の値を、AppState の通知の中から読めるようにしておく
  const latest = useRef({ knownTrial: data.settings.trialEndsAt, setPlus, revokePlus, setSettings });
  useEffect(() => {
    latest.current = { knownTrial: data.settings.trialEndsAt, setPlus, revokePlus, setSettings };
  });
  useEffect(() => {
    if (!connected) return;
    let checking = false;
    let lastAt = 0;
    const check = () => {
      const t = Date.now();
      // アプリの切り替えを何度もくり返したときに問い合わせすぎないよう、30秒は空ける
      if (checking || t - lastAt < 30_000) return;
      checking = true;
      lastAt = t;
      fetchActive()
        .then((list) => {
          if (!list) return;
          const l = latest.current;
          if (owns(list)) l.setPlus(true);
          else l.revokePlus();
          // 無料体験中かどうかを Apple の記録で更新（解約したら終了前のお知らせも消える）
          const ends = trialEndsAt(list, Date.now());
          if (ends !== l.knownTrial) l.setSettings({ trialEndsAt: ends });
        })
        .finally(() => {
          checking = false;
        });
    };
    check();
    // 「設定」アプリで解約してから戻ってきたときなども、すぐ反映する
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [connected]);
  return null;
}

export type PlanInfo = { price: string | null; trial: boolean };

export type PlusShop = {
  available: boolean;
  plans: Record<PlusPlan, PlanInfo>;
  busy: boolean;
  message: string | null;
  buy: (plan: PlusPlan) => void;
  restore: () => void;
};

const THANKS = 'Plus が使えるようになりました。ありがとうございます！';

export function usePlusShop(): PlusShop {
  const { setPlus, setSettings } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // 購入画面を出してから結果が届くまでの間か（届いたら、記録の見直しをやめる）
  const waiting = useRef(false);
  const done = () => {
    waiting.current = false;
    setBusy(false);
  };

  /** 「購入を復元」や「すでに購入済み」のときに、Apple の記録から Plus を有効にする */
  const confirm = async (okMessage: string, notFoundMessage: string) => {
    const v = await fetchOwned();
    if (v) {
      setPlus(true);
      setMessage(okMessage);
    } else {
      // 見つからなかったのか、確かめられなかったのかを分けて伝える
      setMessage(v === false ? notFoundMessage : UNCHECKED);
    }
    done();
  };

  /**
   * 購入の結果が届かなかったときの保険：結果が届くまで、5秒おきに Apple の記録を見る。
   * 「処理中」は、結果が届くか Plus を確認できるまで出したままにする（始めてから2分でやめる）
   */
  const watchPurchase = async () => {
    const r = await watchUntil({
      check: async (remainingMs) => !!(await fetchOwned(Math.min(15_000, remainingMs))),
      stillWaiting: () => waiting.current,
      intervalMs: 5000,
      limitMs: 120_000,
    });
    if (!waiting.current) return;
    done();
    if (r === 'found') {
      setPlus(true);
      setMessage(THANKS);
    } else {
      setMessage('購入の結果をまだ確かめられていません。購入が済んでいれば、少しあとで Plus が使えるようになります。「購入を復元」でも確かめられます。');
    }
  };

  const iap = useIAP({
    onPurchaseSuccess: async (purchase) => {
      if (!PLUS_ALL_IDS.includes(purchase.productId)) return;
      if (purchase.purchaseState === 'pending') {
        done();
        setMessage('購入の承認を待っています。承認されると Plus が使えるようになります。');
        return;
      }
      setPlus(true);
      setMessage(THANKS);
      done();
      // 年額の無料体験なら、終わる2日前にお知らせする（通知の許可をここで聞く）
      const ends = trialEndsAt([purchase], purchase.transactionDate);
      if (ends) {
        setSettings({ trialEndsAt: ends });
        ensurePermission().catch(() => {});
      }
      await iap.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
    },
    onPurchaseError: (e) => {
      const code = String(e.code);
      if (code === 'user-cancelled') return done();
      // すでに持っている（前の購入が画面に反映されていなかった）ときは、記録から有効にする
      if (code === 'already-owned') return void confirm(THANKS, '購入済みですが、確認できませんでした。「購入を復元」をお試しください。');
      done();
      // TestFlight 版だけ、原因を調べるためにエラーの内容も出す
      const detail = isTestFlight() ? `（${code}: ${String(e.message ?? '').slice(0, 120)}）` : '';
      setMessage(`購入を完了できませんでした。時間をおいてもう一度お試しください。${detail}`);
    },
  });

  useEffect(() => {
    if (!iap.connected) return;
    iap.fetchProducts({ skus: [PLUS_PRODUCT_ID], type: 'in-app' }).catch(() => {});
    iap.fetchProducts({ skus: PLUS_SUB_IDS, type: 'subs' }).catch((e: unknown) => {
      if (isTestFlight()) setMessage(`年額・月額の情報を読み込めませんでした（${String((e as Error)?.message ?? e).slice(0, 120)}）`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iap.connected]);

  useEffect(() => {
    if (owns(iap.availablePurchases)) setPlus(true);
  }, [iap.availablePurchases, setPlus]);

  const all = [...iap.products, ...iap.subscriptions] as { id: string; displayPrice: string; introductoryPricePaymentModeIOS?: string }[];
  const info = (plan: PlusPlan): PlanInfo => {
    const p = all.find((x) => x.id === PLAN_ID[plan]);
    // 無料体験が使えるか（一度使った人には Apple が出さない）
    const trial = plan === 'yearly' && !!p && p.introductoryPricePaymentModeIOS === 'free-trial';
    return { price: p?.displayPrice ?? null, trial };
  };
  const plans = { yearly: info('yearly'), monthly: info('monthly'), lifetime: info('lifetime') };

  return {
    available: iap.connected,
    /** 値段がまだ届いていなくても購入は試せる（届かない理由は購入時のエラーでわかる） */
    plans,
    busy,
    message,
    buy: (plan) => {
      const sku = PLAN_ID[plan];
      setBusy(true);
      setMessage(null);
      waiting.current = true;
      const req =
        plan === 'lifetime'
          ? iap.requestPurchase({ request: { apple: { sku } }, type: 'in-app' })
          : iap.requestPurchase({ request: { apple: { sku } }, type: 'subs' });
      req
        .then(() => void watchPurchase())
        .catch((e: unknown) => {
          done();
          if (isTestFlight()) setMessage(`購入を始められませんでした（${String((e as { code?: string })?.code ?? '')}: ${String((e as Error)?.message ?? e).slice(0, 120)}）`);
        });
    },
    restore: () => {
      setBusy(true);
      setMessage(null);
      // 復元そのものも、通信が止まったら30秒で打ち切って記録の確認に進む
      withTimeout(iap.restorePurchases(), 30_000).then(() =>
        confirm('購入履歴を確認しました。Plus が使えます。', '有効な購入や購読が見つかりませんでした。購入した Apple ID でサインインしているか確かめてください。'),
      );
    },
  };
}

import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { isTestFlight } from '../../modules/app-env';
import { Icon, IconBadge } from '@/components/icon';
import { Button, Card } from '@/components/ui';
import { SITE_URL } from '@/lib/config';
import { usePlusShop } from '@/lib/iap';
import { FALLBACK_PRICE, PLUS_FEATURES, TERMS_URL, TRIAL_DAYS, type PlusPlan } from '@/lib/plus';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

/** 1か月あたりの目安（¥表記のときだけ） */
function perMonth(price: string | null): string {
  const n = price && /^¥[\d,]+$/.test(price) ? Number(price.replace(/[¥,]/g, '')) : NaN;
  return Number.isFinite(n) ? `1か月あたり約¥${Math.round(n / 12).toLocaleString('ja-JP')}` : '';
}

const PLANS: { id: PlusPlan; label: string; per: string; sub: (price: string | null) => string }[] = [
  { id: 'yearly', label: '年額', per: '/年', sub: (p) => [perMonth(p), 'いちばんお得'].filter(Boolean).join('・') },
  { id: 'monthly', label: '月額', per: '/月', sub: () => 'まずは1か月だけ' },
  { id: 'lifetime', label: '買い切り', per: '', sub: () => '一度の支払いでずっと使える' },
];

export default function PlusScreen() {
  const { data, setPlus } = useStore();
  const shop = usePlusShop();
  const [plan, setPlan] = useState<PlusPlan>('yearly');
  const owned = !!data.plus;
  const price = (p: PlusPlan) => shop.plans[p].price ?? FALLBACK_PRICE[p];
  const trial = plan === 'yearly' && shop.plans.yearly.trial;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}>
      <View style={{ alignItems: 'center', gap: 6, paddingTop: 8 }}>
        <IconBadge name="sparkles" size={72} />
        <Text style={{ fontSize: 26, fontFamily: F.black, color: T.text }}>えのきろく Plus</Text>
        <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>残した作品を、もっと形に。{'\n'}作品の保存は、無料のまま何枚でもできます。</Text>
      </View>

      <Card>
        {PLUS_FEATURES.map((f) => (
          <View key={f.title} style={{ gap: 2 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: T.text }}>・{f.title}</Text>
            <Text style={{ color: T.sub, fontSize: 13, lineHeight: 19 }}>{f.body}</Text>
          </View>
        ))}
      </Card>

      {owned ? (
        <Card style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: T.text }}>Plus をお使いいただいています</Text>
          <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>{data.plusTest ? 'TestFlight 版のテスト用に有効にしています。' : 'ありがとうございます。購読の確認や解約は、iPhone の「設定」→ Apple ID →「サブスクリプション」からできます。'}</Text>
          {data.plusTest ? <Button kind="secondary" title="テスト用の Plus をオフにする" onPress={() => setPlus(false)} /> : null}
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {PLANS.map((p) => {
            const selected = plan === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setPlan(p.id)}
                style={{ backgroundColor: T.card, borderRadius: 16, borderWidth: 2, borderColor: selected ? T.accent : T.line, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? T.accent : T.line, alignItems: 'center', justifyContent: 'center' }}>
                  {selected ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: T.accent }} /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 16, fontFamily: F.bold, color: T.text }}>{p.label}</Text>
                    {p.id === 'yearly' ? (
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF', backgroundColor: T.accent, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' }}>
                        {shop.plans.yearly.trial ? `おすすめ・${TRIAL_DAYS}日間無料` : 'おすすめ'}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={{ color: T.sub, fontSize: 12 }}>{p.sub(price(p.id))}</Text>
                </View>
                <Text style={{ fontSize: 17, fontFamily: F.black, color: T.text }}>{`${price(p.id)}${p.per}`}</Text>
              </Pressable>
            );
          })}
          <Button
            title={trial ? `${TRIAL_DAYS}日間の無料体験をはじめる` : plan === 'lifetime' ? '買い切りで購入' : plan === 'yearly' ? '年額ではじめる' : '月額ではじめる'}
            disabled={!shop.available || shop.busy}
            onPress={() => shop.buy(plan)}
          />
          {trial ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Icon name="notifications-outline" size={15} color={T.accent} />
              <Text style={{ color: T.text, fontSize: 13 }}>無料体験が終わる2日前に、アプリからお知らせします</Text>
            </View>
          ) : null}
          <Button kind="ghost" title="購入を復元" disabled={shop.busy} onPress={shop.restore} />
          {isTestFlight() ? <Button kind="secondary" title="テスト用：購入せずに Plus を試す（TestFlight 版のみ）" onPress={() => setPlus(true, true)} /> : null}
        </View>
      )}

      {shop.message ? <Text style={{ color: T.text, textAlign: 'center', lineHeight: 20 }}>{shop.message}</Text> : null}
      <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>
        お支払いは Apple ID に請求されます。{shop.plans.yearly.trial ? `年額プランは、はじめての方は${TRIAL_DAYS}日間無料で、無料期間が終わる24時間前までに解約しない限り、年額料金で自動的に開始します。通知を許可していると、無料期間が終わる2日前にアプリからお知らせします。` : ''}年額・月額は自動更新の購読で、期間が終わる24時間前までに解約しない限り、同じ料金で自動的に更新されます。解約は iPhone の「設定」→ Apple ID →「サブスクリプション」からいつでもできます。買い切りは一度の支払いで、自動更新はありません。機種変更後も、同じ Apple ID で「購入を復元」すると引き続き使えます。
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 20 }}>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(TERMS_URL)} hitSlop={8}>
          <Text style={{ color: T.sub, fontSize: 12, textDecorationLine: 'underline' }}>利用規約（EULA）</Text>
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_URL}/privacy/`)} hitSlop={8}>
          <Text style={{ color: T.sub, fontSize: 12, textDecorationLine: 'underline' }}>プライバシーポリシー</Text>
        </Pressable>
      </View>
      <Button kind="ghost" title="とじる" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </ScrollView>
  );
}

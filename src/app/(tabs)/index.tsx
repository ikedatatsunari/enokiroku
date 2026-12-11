import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { TabHeader } from '@/components/tab-header';
import { ArtThumb, Button, Card, ChildBadge, SectionTitle } from '@/components/ui';
import { compareSuggestion, monthsWithWorks, onThisDay, pickOfDay, sortNewest, stats } from '@/lib/art';
import { APP_NAME } from '@/lib/config';
import { ageLabel, formatJP, monthLabel, prevMonthKey } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';

export default function Home() {
  const { data, ready } = useStore();
  const { width } = useWindowDimensions();
  const [childId, setChildId] = useState<string | undefined>();
  const today = useMemo(() => new Date(), []);

  const pick = useMemo(() => pickOfDay(data.artworks, today, { childId }), [data.artworks, today, childId]);
  const st = useMemo(() => stats(data.artworks, today, childId), [data.artworks, today, childId]);
  const recent = useMemo(() => sortNewest(data.artworks.filter((a) => !childId || a.childId === childId)).slice(0, 12), [data.artworks, childId]);
  const otd = useMemo(() => onThisDay(data.artworks.filter((a) => !childId || a.childId === childId), today), [data.artworks, childId, today]);
  const months = useMemo(() => monthsWithWorks(data.artworks, childId), [data.artworks, childId]);
  const lastMonth = prevMonthKey(today);
  const summaryMonth = months.includes(lastMonth) && today.getDate() <= 10 ? lastMonth : months[0];
  const cmpChild = childId ?? data.children[0]?.id;
  const cmp = cmpChild ? compareSuggestion(data.artworks, cmpChild) : null;
  const needBackup = data.artworks.length >= 10 && (!data.settings.lastBackupAt || today.getTime() - data.settings.lastBackupAt > 30 * 86_400_000);

  if (!ready) return <View style={{ flex: 1, backgroundColor: T.bg }} />;

  const child = (id: string) => data.children.find((c) => c.id === id);
  const heroW = width - 32;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ paddingBottom: 120 }} contentInsetAdjustmentBehavior="never">
      <TabHeader
        title={APP_NAME}
        sub="うちの子の美術館"
        right={
          <Pressable accessibilityRole="button" accessibilityLabel="作品を残す" onPress={() => router.push('/add')} hitSlop={10}>
            <Text style={{ fontSize: 30, color: T.accent, fontWeight: '900' }}>＋</Text>
          </Pressable>
        }
      />
      <View style={{ paddingHorizontal: 16, gap: 16, paddingTop: 8 }}>
        {!data.children.length ? (
          <Welcome />
        ) : (
          <>
            <ChildFilter value={childId} onChange={setChildId} add />

            {pick ? (
              <Pressable accessibilityRole="button" onPress={() => router.push(`/art/${pick.art.id}`)} style={{ backgroundColor: '#fff', borderRadius: 24, padding: 14, gap: 10, borderWidth: 1, borderColor: T.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ color: child(pick.art.childId)?.color ?? T.accent, fontWeight: '900', fontSize: 13 }}>{pick.reason}</Text>
                  <Text style={{ color: T.sub, fontSize: 12 }}>{formatJP(pick.art.date)}</Text>
                </View>
                <View style={{ height: heroW * 0.75, backgroundColor: '#FAF6EE', borderRadius: 14, padding: 8 }}>
                  <Image source={{ uri: pick.art.photoUri }} style={{ flex: 1 }} contentFit="contain" transition={200} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ChildBadge child={child(pick.art.childId)} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 17, fontWeight: '900', color: T.text }} numberOfLines={1}>
                      {pick.art.title || 'むだい'}
                    </Text>
                    <Text style={{ color: T.sub, fontSize: 12 }}>
                      {child(pick.art.childId)?.name} {ageLabel(child(pick.art.childId)?.birthday, pick.art.date)}
                    </Text>
                  </View>
                </View>
                {pick.art.words ? <Text style={{ color: T.text, fontSize: 14, lineHeight: 20 }}>「{pick.art.words}」</Text> : null}
              </Pressable>
            ) : (
              <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
                <Text style={{ fontSize: 44 }}>🖼️</Text>
                <Text style={{ fontSize: 17, fontWeight: '900', color: T.text }}>最初の1枚を残そう</Text>
                <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>
                  紙の絵は「スキャン」がおすすめ。{'\n'}紙の四隅を自動で見つけて、まっすぐに整えます。
                </Text>
              </Card>
            )}

            <Button title="絵を残す" icon="📸" onPress={() => router.push(childId ? { pathname: '/add', params: { childId } } : '/add')} />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Stat label="今月" value={st.thisMonth} />
              <Stat label="今年" value={st.thisYear} />
              <Stat label="ぜんぶ" value={st.total} />
            </View>

            {otd.length ? (
              <Card>
                <SectionTitle right={<Link href="/onthisday" style={{ color: T.accent, fontWeight: '700' }}>ぜんぶ見る</Link>}>
                  {otd.length > 1 ? "むかしの今日" : `${otd[0].years}年前の今日`}
                </SectionTitle>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {otd.slice(0, 8).map((x) => (
                    <ArtThumb key={x.art.id} art={x.art} size={110} onPress={() => router.push(`/art/${x.art.id}`)} />
                  ))}
                </ScrollView>
              </Card>
            ) : null}

            {summaryMonth ? (
              <ActionCard
                emoji="💌"
                title={`${monthLabel(summaryMonth)}のまとめを送る`}
                body="1枚の画像にまとめて、LINEでおじいちゃん・おばあちゃんへ"
                onPress={() => router.push({ pathname: '/summary', params: { month: summaryMonth, childId: childId ?? '' } })}
              />
            ) : null}

            {cmp ? (
              <ActionCard
                emoji="🌱"
                title={`${child(cmp[0].childId)?.name}の成長をくらべる`}
                body={`${ageLabel(child(cmp[0].childId)?.birthday, cmp[0].date) || cmp[0].date.slice(0, 4)}の絵と、${ageLabel(child(cmp[1].childId)?.birthday, cmp[1].date) || cmp[1].date.slice(0, 4)}の絵を並べて`}
                onPress={() => router.push({ pathname: '/compare', params: { a: cmp[0].id, b: cmp[1].id } })}
              />
            ) : null}

            {recent.length ? (
              <View style={{ gap: 10 }}>
                <SectionTitle right={<Link href="/gallery" style={{ color: T.accent, fontWeight: '700' }}>作品集へ</Link>}>さいきんの作品</SectionTitle>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {recent.map((a) => (
                    <ArtThumb key={a.id} art={a} size={120} onPress={() => router.push(`/art/${a.id}`)} />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {needBackup ? (
              <ActionCard emoji="☁️" title="バックアップしておきましょう" body="機種変更や故障に備えて、作品をまとめてファイルに保存できます" onPress={() => router.push('/backup')} />
            ) : null}
          </>
        )}
      </View>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: T.line }}>
      <Text style={{ fontSize: 24, fontWeight: '900', color: T.text }}>{value}</Text>
      <Text style={{ fontSize: 12, color: T.sub, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

function ActionCard({ emoji, title, body, onPress }: { emoji: string; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: T.accentSoft, borderRadius: 18, padding: 16, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ fontSize: 30 }}>{emoji}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontWeight: '900', color: T.text, fontSize: 15 }}>{title}</Text>
        <Text style={{ color: T.sub, fontSize: 12, lineHeight: 17 }}>{body}</Text>
      </View>
      <Text style={{ color: T.accent, fontSize: 20, fontWeight: '900' }}>›</Text>
    </Pressable>
  );
}

function Welcome() {
  return (
    <Card style={{ gap: 14, paddingVertical: 24 }}>
      <Text style={{ fontSize: 46, textAlign: 'center' }}>🖍️🎨✂️</Text>
      <Text style={{ fontSize: 22, fontWeight: '900', color: T.text, textAlign: 'center' }}>捨てられない絵を、{'\n'}一生の作品集に。</Text>
      <View style={{ gap: 8 }}>
        <Point emoji="📄" text="紙の絵はスキャンで四隅を自動補正。何枚でも続けて撮れます" />
        <Point emoji="🌱" text="年齢つきで「成長の年表」に並びます" />
        <Point emoji="💌" text="月に1回、まとめ画像をおじいちゃん・おばあちゃんへ" />
        <Point emoji="🔒" text="広告なし。写真は端末の中だけに保存します" />
      </View>
      <Button title="お子さまを登録してはじめる" onPress={() => router.push('/child/edit')} />
    </Card>
  );
}

function Point({ emoji, text }: { emoji: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Text style={{ fontSize: 18 }}>{emoji}</Text>
      <Text style={{ flex: 1, color: T.text, fontSize: 14, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { Icon, IconBadge, type IconName } from '@/components/icon';
import { TabHeader } from '@/components/tab-header';
import { ArtThumb, Button, Card, ChildBadge, SectionTitle } from '@/components/ui';
import { compareSuggestion, monthsWithWorks, onThisDay, pickOfDay, sortNewest, stats } from '@/lib/art';
import { APP_NAME } from '@/lib/config';
import { ageLabel, formatJP, monthLabel, prevMonthKey } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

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
            <Icon name="add-circle" size={34} color={T.accent} />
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
                  <Text style={{ color: child(pick.art.childId)?.color ?? T.accent, fontFamily: F.bold, fontSize: 13 }}>{pick.reason}</Text>
                  <Text style={{ color: T.sub, fontSize: 12 }}>{formatJP(pick.art.date)}</Text>
                </View>
                <View style={{ height: heroW * 0.75, backgroundColor: '#FAF6EE', borderRadius: 14, padding: 8 }}>
                  <Image source={{ uri: pick.art.photoUri }} style={{ flex: 1 }} contentFit="contain" transition={200} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ChildBadge child={child(pick.art.childId)} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 17, fontFamily: F.black, color: T.text }} numberOfLines={1}>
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
                <IconBadge name="image-outline" size={76} />
                <Text style={{ fontSize: 17, fontFamily: F.black, color: T.text }}>最初の1枚を残そう</Text>
                <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>
                  紙の絵は「スキャン」がおすすめ。{'\n'}紙の四隅を自動で見つけて、まっすぐに整えます。
                </Text>
              </Card>
            )}

            <Button title="絵を残す" icon="camera" onPress={() => router.push(childId ? { pathname: '/add', params: { childId } } : '/add')} />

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
                icon="paper-plane-outline"
                title={`${monthLabel(summaryMonth)}のまとめを送る`}
                body="1枚の画像にまとめて、LINEでおじいちゃん・おばあちゃんへ"
                onPress={() => router.push({ pathname: '/summary', params: { month: summaryMonth, childId: childId ?? '' } })}
              />
            ) : null}

            {cmp ? (
              <ActionCard
                icon="git-compare-outline"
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
              <ActionCard icon="cloud-upload-outline" title="バックアップしておきましょう" body="機種変更や故障に備えて、作品をまとめてファイルに保存できます" onPress={() => router.push('/backup')} />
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
      <Text style={{ fontSize: 26, fontFamily: F.black, color: T.text }}>{value}</Text>
      <Text style={{ fontSize: 12, color: T.sub, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

function ActionCard({ icon, title, body, onPress }: { icon: IconName; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: T.accentSoft, borderRadius: 18, padding: 16, opacity: pressed ? 0.8 : 1 })}>
      <IconBadge name={icon} size={46} bg="#FFFFFF" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.bold, color: T.text, fontSize: 15 }}>{title}</Text>
        <Text style={{ color: T.sub, fontSize: 12, lineHeight: 17 }}>{body}</Text>
      </View>
      <Icon name="chevron-forward" size={20} color={T.accent} />
    </Pressable>
  );
}

function Welcome() {
  return (
    <Card style={{ gap: 14, paddingVertical: 24 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
        <IconBadge name="brush" size={56} color="#F26B3A" bg="#FDE6DA" />
        <IconBadge name="color-palette" size={56} color="#3FA7D6" bg="#DDF0F9" />
        <IconBadge name="cut" size={56} color="#5BAF5B" bg="#E1F2DF" />
      </View>
      <Text style={{ fontSize: 22, fontFamily: F.black, color: T.text, textAlign: 'center', lineHeight: 32 }}>捨てられない絵を、{'\n'}一生の作品集に。</Text>
      <View style={{ gap: 8 }}>
        <Point icon="scan-outline" text="紙の絵はスキャンで四隅を自動補正。何枚でも続けて撮れます" />
        <Point icon="trending-up-outline" text="年齢つきで「成長の年表」に並びます" />
        <Point icon="paper-plane-outline" text="月に1回、まとめ画像をおじいちゃん・おばあちゃんへ" />
        <Point icon="lock-closed-outline" text="広告なし。写真は端末の中だけに保存します" />
      </View>
      <Button title="お子さまを登録してはじめる" onPress={() => router.push('/child/edit')} />
    </Card>
  );
}

function Point({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Icon name={icon} size={20} color={T.accent} style={{ marginTop: 1 }} />
      <Text style={{ flex: 1, color: T.text, fontSize: 14, lineHeight: 20 }}>{text}</Text>
    </View>
  );
}

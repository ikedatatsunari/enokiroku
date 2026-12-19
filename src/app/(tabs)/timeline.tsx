import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { TabHeader } from '@/components/tab-header';
import { ArtThumb, Button, ChildBadge, Empty } from '@/components/ui';
import { compareSuggestion, timeline } from '@/lib/art';
import { ageLabel, formatYMD } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

export default function Timeline() {
  const { data } = useStore();
  const [sel, setSel] = useState<string | undefined>();
  const child = data.children.find((c) => c.id === sel) ?? data.children[0];
  const sections = useMemo(() => (child ? timeline(child, data.artworks) : []), [child, data.artworks]);
  const cmp = child ? compareSuggestion(data.artworks, child.id) : null;
  const nowAge = ageLabel(child?.birthday, formatYMD(new Date()));

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ paddingBottom: 120 }}>
      <TabHeader title="成長の年表" sub="GROWTH" />
      <View style={{ paddingHorizontal: 16, gap: 14, paddingTop: 8 }}>
        {!child ? (
          <Empty icon="trending-up-outline" art="timeline" title="お子さまを登録すると年表ができます" action={<Button title="お子さまを登録" onPress={() => router.push('/child/edit')} />} />
        ) : (
          <>
            {data.children.length > 1 ? <ChildFilter value={child.id} onChange={(v) => setSel(v)} all={false} /> : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/child/edit', params: { id: child.id } })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF', borderRadius: 20, padding: 14, borderWidth: 1, borderColor: T.line }}>
              <ChildBadge child={child} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 20, fontFamily: F.black, color: T.text }}>{child.name}</Text>
                <Text style={{ color: T.sub }}>
                  {nowAge ? `いま ${nowAge}・` : ''}
                  {sections.reduce((n, s) => n + s.items.length, 0)}作品
                </Text>
              </View>
              <Text style={{ color: T.sub }}>編集</Text>
            </Pressable>
            {cmp ? <Button title="最初の絵といまの絵をくらべる" icon="git-compare-outline" kind="secondary" onPress={() => router.push({ pathname: '/compare', params: { a: cmp[0].id, b: cmp[1].id } })} /> : null}

            {!sections.length ? (
              <Empty icon="brush-outline" art="firstArt" title={`${child.name}の作品はまだありません`} body="作品を残すと、年齢ごとにここへ並んでいきます" action={<Button title="絵を残す" icon="camera" onPress={() => router.push({ pathname: '/add', params: { childId: child.id } })} />} />
            ) : (
              <View>
                {sections.map((s, i) => (
                  <View key={s.key} style={{ flexDirection: 'row', gap: 12 }}>
                    {/* 年表の縦線と節目の丸 */}
                    <View style={{ width: 22, alignItems: 'center' }}>
                      <View style={{ width: 3, height: 10, backgroundColor: i === 0 ? 'transparent' : child.color + '66' }} />
                      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: child.color, borderWidth: 3, borderColor: '#FFF' }} />
                      <View style={{ width: 3, flex: 1, backgroundColor: i === sections.length - 1 ? 'transparent' : child.color + '66' }} />
                    </View>
                    <View style={{ flex: 1, paddingBottom: 22, gap: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
                        <Text style={{ fontSize: 26, fontFamily: F.black, color: child.color, lineHeight: 34 }}>{s.title}</Text>
                        <Text style={{ color: T.sub, fontSize: 12 }}>{s.sub}</Text>
                      </View>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 16 }}>
                        {s.items.map((a) => (
                          <View key={a.id} style={{ width: 128, gap: 4 }}>
                            <ArtThumb art={a} size={128} onPress={() => router.push(`/art/${a.id}`)} />
                            <Text style={{ fontSize: 12, fontWeight: '700', color: T.text }} numberOfLines={1}>
                              {a.title || 'むだい'}
                            </Text>
                            <Text style={{ fontSize: 11, color: T.sub }}>{ageLabel(child.birthday, a.date) || a.date.replace(/-/g, '.')}</Text>
                          </View>
                        ))}
                      </ScrollView>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { ArtThumb, Empty } from '@/components/ui';
import { onThisDay } from '@/lib/art';
import { ageLabel, parseYMD } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

export default function OnThisDay() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const { data } = useStore();
  const day = useMemo(() => (date ? parseYMD(date) : new Date()), [date]);
  const list = useMemo(() => onThisDay(data.artworks, day), [data.artworks, day]);
  const kid = (id: string) => data.children.find((c) => c.id === id);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}>
      <Text style={{ fontSize: 22, fontFamily: F.black, color: T.text }}>
        {day.getMonth() + 1}月{day.getDate()}日のあのころ
      </Text>
      {!list.length ? <Empty icon="calendar-outline" art="calendar" title="この日の作品はまだありません" body="作品が増えると、毎年この日に思い出が届きます" /> : null}
      {list.map(({ years, art }) => (
        <View key={art.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <ArtThumb art={art} size={120} onPress={() => router.push(`/art/${art.id}`)} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: kid(art.childId)?.color ?? T.accent, fontFamily: F.black }}>{years}年前</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: T.text }}>{art.title || 'むだい'}</Text>
            <Text style={{ color: T.sub }}>
              {kid(art.childId)?.name} {ageLabel(kid(art.childId)?.birthday, art.date)}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

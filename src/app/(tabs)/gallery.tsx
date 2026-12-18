import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, SectionList, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { TabHeader } from '@/components/tab-header';
import { ArtThumb, Button, Chip, Empty, s } from '@/components/ui';
import { KINDS, sortNewest } from '@/lib/art';
import { monthKey, monthLabel } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';
import type { ArtKind, Artwork } from '@/lib/types';

const COLS = 3;

export default function Gallery() {
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const [childId, setChildId] = useState<string | undefined>();
  const [kind, setKind] = useState<ArtKind | 'fav' | undefined>();
  const [q, setQ] = useState('');
  const size = Math.floor((width - 32 - 8 * (COLS - 1)) / COLS);

  const sections = useMemo(() => {
    const query = q.trim();
    const list = sortNewest(
      data.artworks.filter(
        (a) =>
          (!childId || a.childId === childId) &&
          (!kind || (kind === 'fav' ? a.favorite : a.kind === kind)) &&
          (!query || [a.title, a.words, a.note].some((t) => t?.includes(query))),
      ),
    );
    const map = new Map<string, Artwork[]>();
    for (const a of list) {
      const k = monthKey(a.date);
      map.set(k, [...(map.get(k) ?? []), a]);
    }
    return [...map.entries()].map(([k, items]) => {
      const rows: Artwork[][] = [];
      for (let i = 0; i < items.length; i += COLS) rows.push(items.slice(i, i + COLS));
      return { key: k, title: monthLabel(k), count: items.length, data: rows };
    });
  }, [data.artworks, childId, kind, q]);

  const total = sections.reduce((n, x) => n + x.count, 0);

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: T.bg }}
      contentContainerStyle={{ paddingBottom: 120 }}
      sections={sections}
      keyExtractor={(row) => row.map((a) => a.id).join('-')}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View>
          <TabHeader title="作品集" sub={`${total}作品`} />
          <View style={{ paddingHorizontal: 16, gap: 10, paddingTop: 8, paddingBottom: 4 }}>
            <TextInput value={q} onChangeText={setQ} placeholder="タイトル・ことばで探す" placeholderTextColor="#BDB3A5" style={[s.input, { paddingVertical: 10 }]} accessibilityLabel="作品を探す" clearButtonMode="while-editing" />
            <ChildFilter value={childId} onChange={setChildId} />
            {data.artworks.length ? (
              <Text accessibilityRole="button" onPress={() => router.push(data.plus ? '/book' : '/plus')} style={{ color: T.accent, fontWeight: '700', fontSize: 13 }}>
                📚 作品集（PDF）にまとめる{data.plus ? '' : '（Plus）'} ›
              </Text>
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              <Chip label="すべて" selected={!kind} onPress={() => setKind(undefined)} />
              <Chip label="♥ お気に入り" selected={kind === 'fav'} onPress={() => setKind('fav')} />
              {KINDS.map((k) => (
                <Chip key={k.id} label={`${k.emoji} ${k.label}`} selected={kind === k.id} onPress={() => setKind(k.id)} />
              ))}
            </ScrollView>
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
          <Text style={{ fontSize: 17, fontWeight: '900', color: T.text }}>{section.title}</Text>
          <Text style={{ color: T.sub, fontSize: 12 }}>{section.count}作品</Text>
          <View style={{ flex: 1 }} />
          <Text onPress={() => router.push({ pathname: '/summary', params: { month: section.key, childId: childId ?? '' } })} style={{ color: T.accent, fontWeight: '700', fontSize: 13 }}>
            まとめ画像 ›
          </Text>
        </View>
      )}
      renderItem={({ item }) => (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 }}>
          {item.map((a) => (
            <ArtThumb key={a.id} art={a} size={size} onPress={() => router.push(`/art/${a.id}`)} />
          ))}
        </View>
      )}
      ListEmptyComponent={
        data.artworks.length ? (
          <Empty emoji="🔍" title="見つかりませんでした" />
        ) : (
          <Empty emoji="🖼️" title="まだ作品がありません" body="冷蔵庫に貼ってある絵から、残してみませんか" action={<Button title="絵を残す" icon="📸" onPress={() => router.push('/add')} />} />
        )
      }
    />
  );
}

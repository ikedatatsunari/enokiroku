import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BulkEditSheet } from '@/components/bulk-edit';
import { ChildFilter } from '@/components/child-picker';
import { TabHeader } from '@/components/tab-header';
import { ArtThumb, Button, Chip, Empty, LinkText, s } from '@/components/ui';
import { KINDS, sortNewest } from '@/lib/art';
import { monthKey, monthLabel } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';
import type { ArtKind, Artwork } from '@/lib/types';

const COLS = 3;

export default function Gallery() {
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const [childId, setChildId] = useState<string | undefined>();
  const [kind, setKind] = useState<ArtKind | 'fav' | undefined>();
  const [q, setQ] = useState('');
  // まとめて選ぶモード（undefined のときは通常の表示）
  const [picked, setPicked] = useState<string[] | undefined>();
  const [sheet, setSheet] = useState(false);
  const insets = useSafeAreaInsets();
  const selecting = picked !== undefined;
  const toggle = (id: string) => setPicked((p) => (p?.includes(id) ? p.filter((x) => x !== id) : [...(p ?? []), id]));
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
    <View style={{ flex: 1 }}>
    <SectionList
      style={{ flex: 1, backgroundColor: T.bg }}
      contentContainerStyle={{ paddingBottom: 120 }}
      sections={sections}
      keyExtractor={(row) => row.map((a) => a.id).join('-')}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View>
          <TabHeader
            title="作品集"
            sub={selecting ? `${picked.length}点を選択中` : `${total}作品`}
            right={
              data.artworks.length ? (
                <Pressable accessibilityRole="button" onPress={() => setPicked(selecting ? undefined : [])} hitSlop={10}>
                  <Text style={{ color: T.accent, fontFamily: F.bold, fontSize: 16 }}>{selecting ? '終わる' : '選ぶ'}</Text>
                </Pressable>
              ) : null
            }
          />
          <View style={{ paddingHorizontal: 16, gap: 10, paddingTop: 8, paddingBottom: 4 }}>
            <TextInput value={q} onChangeText={setQ} placeholder="タイトル・ことばで探す" placeholderTextColor="#BDB3A5" style={[s.input, { paddingVertical: 10 }]} accessibilityLabel="作品を探す" clearButtonMode="while-editing" />
            <ChildFilter value={childId} onChange={setChildId} />
            {data.artworks.length ? (
              <LinkText icon="book-outline" title={`作品集（PDF）にまとめる${data.plus ? '' : '（Plus）'}`} onPress={() => router.push(data.plus ? '/book' : '/plus')} />
            ) : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              <Chip label="すべて" selected={!kind} onPress={() => setKind(undefined)} />
              <Chip icon="heart" color={T.heart} label="お気に入り" selected={kind === 'fav'} onPress={() => setKind('fav')} />
              {KINDS.map((k) => (
                <Chip key={k.id} icon={k.icon} label={k.label} selected={kind === k.id} onPress={() => setKind(k.id)} />
              ))}
            </ScrollView>
          </View>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
          <Text style={{ fontSize: 17, fontFamily: F.black, color: T.text }}>{section.title}</Text>
          <Text style={{ color: T.sub, fontSize: 12 }}>{section.count}作品</Text>
          <View style={{ flex: 1 }} />
          <LinkText title="まとめ画像" onPress={() => router.push({ pathname: '/summary', params: { month: section.key, childId: childId ?? '' } })} />
        </View>
      )}
      renderItem={({ item }) => (
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 8 }}>
          {item.map((a) => (
            <ArtThumb key={a.id} art={a} size={size} selected={selecting ? picked.includes(a.id) : undefined} onPress={() => (selecting ? toggle(a.id) : router.push(`/art/${a.id}`))} />
          ))}
        </View>
      )}
      ListEmptyComponent={
        data.artworks.length ? (
          <Empty icon="search" title="見つかりませんでした" />
        ) : (
          <Empty icon="images-outline" art="gallery" title="まだ作品がありません" body="冷蔵庫に貼ってある絵から、残してみませんか" action={<Button title="絵を残す" icon="camera" onPress={() => router.push('/add')} />} />
        )
      }
    />
      {selecting ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 72, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF', borderRadius: 20, padding: 10, paddingLeft: 16, borderWidth: 1, borderColor: T.line, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }}>
          <Text style={{ flex: 1, color: T.text, fontFamily: F.bold }}>{picked.length ? `${picked.length}点を選択中` : '作品をタップして選ぶ'}</Text>
          <Button title="まとめて変更" icon="create-outline" disabled={!picked.length} onPress={() => setSheet(true)} style={{ paddingHorizontal: 16, paddingVertical: 10 }} />
        </View>
      ) : null}
      <BulkEditSheet ids={picked ?? []} visible={sheet} onClose={() => setSheet(false)} onDone={() => { setSheet(false); setPicked(undefined); }} />
    </View>
  );
}

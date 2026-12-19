import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { ExportBar } from '@/components/export-bar';
import { Chip, Empty, Label } from '@/components/ui';
import { monthsWithWorks, pickForSummary, worksInMonth } from '@/lib/art';
import { APP_NAME } from '@/lib/config';
import { ageLabel, monthLabel } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

type Style = 'paper' | 'color' | 'night' | 'kraft' | 'frame' | 'pastel';
const STYLES: { id: Style; label: string; plus?: boolean }[] = [
  { id: 'paper', label: '画用紙' },
  { id: 'color', label: 'カラー' },
  { id: 'night', label: 'こくばん' },
  { id: 'kraft', label: 'クラフト', plus: true },
  { id: 'frame', label: '額縁', plus: true },
  { id: 'pastel', label: 'パステル', plus: true },
];

export default function Summary() {
  const params = useLocalSearchParams<{ month?: string; childId?: string }>();
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const [childId, setChildId] = useState<string | undefined>(params.childId || undefined);
  const months = useMemo(() => monthsWithWorks(data.artworks, childId), [data.artworks, childId]);
  const [month, setMonth] = useState(params.month || months[0]);
  const [style, setStyle] = useState<Style>('paper');
  const ref = useRef<ComponentRef<typeof View>>(null);

  const all = useMemo(() => (month ? worksInMonth(data.artworks, month, childId) : []), [data.artworks, month, childId]);
  const shown = pickForSummary(all, 9);
  const child = data.children.find((c) => c.id === childId);
  const kids = childId ? (child ? [child] : []) : data.children.filter((c) => all.some((a) => a.childId === c.id));
  const endOfMonth = month ? `${month}-28` : '';

  // 1080×1350（LINE・インスタで見やすい4:5）を画面幅に縮めて表示し、書き出し時に原寸へ
  const W = width - 32;
  const H = W * 1.25;
  const u = W / 360;
  const cols = shown.length <= 1 ? 1 : shown.length <= 4 ? 2 : 3;
  const gap = 8 * u;
  const cell = (W - 24 * u * 2 - gap * (cols - 1)) / cols;

  const pal =
    style === 'kraft'
      ? { bg: '#C9A57A', card: '#FFFDF7', text: '#3B2A1A', sub: '#5C4630', accent: '#FFFFFF' }
      : style === 'frame'
        ? { bg: '#1F1B18', card: '#F7F1E3', text: '#F2E6C9', sub: '#CDBF9E', accent: '#D9B45A' }
        : style === 'pastel'
          ? { bg: '#FDE8EF', card: '#FFFFFF', text: '#5A3E55', sub: '#8E7088', accent: '#8FB8E8' }
          : style === 'night'
      ? { bg: '#24392F', card: '#2F4A3D', text: '#F4F1E6', sub: '#C9D6C9', accent: '#F5D76E' }
      : style === 'color'
        ? { bg: child?.color ?? kids[0]?.color ?? T.accent, card: '#FFFFFF', text: '#FFFFFF', sub: '#FFFFFFDD', accent: '#FFFFFF' }
        : { bg: '#FFFBF3', card: '#FFFFFF', text: T.text, sub: T.sub, accent: child?.color ?? T.accent };
  const quote = all.find((a) => a.favorite && a.words) ?? all.find((a) => a.words);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}>
      <ChildFilter value={childId} onChange={setChildId} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {months.map((m) => (
          <Chip key={m} label={monthLabel(m)} selected={m === month} onPress={() => setMonth(m)} />
        ))}
      </ScrollView>

      {!all.length ? (
        <Empty icon="calendar-outline" art="calendar" title="この月の作品はありません" />
      ) : (
        <>
          <View ref={ref} collapsable={false} style={{ width: W, height: H, backgroundColor: pal.bg, borderRadius: 4, padding: 24 * u, gap: 12 * u }}>
            <View style={{ gap: 2 * u }}>
              <Text style={{ color: pal.accent, fontFamily: F.black, fontSize: 13 * u, letterSpacing: 1 }}>{month ? monthLabel(month) : ''}の作品</Text>
              <Text style={{ color: pal.text, fontFamily: F.black, fontSize: (kids.length > 1 ? 20 : 26) * u }} numberOfLines={2}>
                {kids.map((k) => `${k.name}${ageLabel(k.birthday, endOfMonth) ? `（${ageLabel(k.birthday, endOfMonth)}）` : ''}`).join('・')}
              </Text>
              <Text style={{ color: pal.sub, fontSize: 12 * u }}>
                今月は {all.length} 作品{all.length > shown.length ? `（ここに ${shown.length} 点）` : ''}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
              {shown.map((a) => (
                <View key={a.id} style={{ width: cell, height: cols === 1 ? cell * 0.9 : cell, backgroundColor: pal.card, borderRadius: style === 'frame' ? 0 : style === 'pastel' ? 14 * u : 6 * u, padding: (style === 'frame' ? 6 : 4) * u, borderWidth: style === 'frame' ? 3 * u : 0, borderColor: pal.accent, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }}>
                  <Image source={{ uri: cols === 1 ? a.photoUri : a.thumbUri }} style={{ flex: 1 }} contentFit="contain" />
                </View>
              ))}
            </View>
            <View style={{ flex: 1 }} />
            {quote ? (
              <Text style={{ color: pal.text, fontSize: 13 * u, lineHeight: 19 * u }} numberOfLines={2}>
                「{quote.words}」{quote.title ? ` ― ${quote.title}` : ''}
              </Text>
            ) : null}
            <Text style={{ color: pal.sub, fontSize: 9 * u, textAlign: 'right' }}>{APP_NAME}</Text>
          </View>

          <View style={{ gap: 6 }}>
            <Label>デザイン</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {STYLES.map((x) => (
                <Chip
                  key={x.id}
                  icon={x.plus && !data.plus ? 'lock-closed' : undefined}
                  label={x.label}
                  selected={style === x.id}
                  onPress={() => (x.plus && !data.plus ? router.push('/plus') : setStyle(x.id))}
                />
              ))}
            </View>
          </View>
          <ExportBar target={ref} width={1080} height={1350} />
          <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>
            9点を超える月は、お気に入り（ハート）を優先して選びます。載せたい作品はハートをつけてください。
          </Text>
        </>
      )}
    </ScrollView>
  );
}

import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ExportBar } from '@/components/export-bar';
import { ArtThumb, Label } from '@/components/ui';
import { APP_NAME } from '@/lib/config';
import { ageAt, ageLabel, formatShort, parseYMD } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';
import type { Artwork, Child } from '@/lib/types';

/** 2つの作品の間の時間を「1年8ヶ月」のように */
function between(a: Artwork, b: Artwork): string {
  const [x, y] = a.date < b.date ? [a, b] : [b, a];
  const diff = ageAt(x.date, y.date);
  if (!diff) return '';
  if (diff.y === 0 && diff.m === 0) return `${Math.round((parseYMD(y.date).getTime() - parseYMD(x.date).getTime()) / 86_400_000)}日`;
  return `${diff.y ? `${diff.y}年` : ''}${diff.m ? `${diff.m}ヶ月` : ''}`;
}

function Side({ art, half, u, child }: { art?: Artwork; half: number; u: number; child?: Child }) {
  return (
    <View style={{ width: half, gap: 6 * u, alignItems: 'center' }}>
      <Text style={{ fontSize: 22 * u, fontWeight: '900', color: child?.color ?? T.accent }}>{art ? ageLabel(child?.birthday, art.date) || formatShort(art.date) : '？'}</Text>
      <View style={{ width: half, height: half * 1.2, backgroundColor: '#FFF', borderRadius: 6 * u, padding: 5 * u, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } }}>
        {art ? <Image source={{ uri: art.photoUri }} style={{ flex: 1 }} contentFit="contain" /> : null}
      </View>
      <Text style={{ fontSize: 11 * u, color: T.sub }} numberOfLines={1}>
        {art ? `${art.title ? `${art.title}・` : ''}${formatShort(art.date)}` : 'したから選んでね'}
      </Text>
    </View>
  );
}

export default function Compare() {
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const [aId, setA] = useState(params.a);
  const [bId, setB] = useState(params.b);
  const [slot, setSlot] = useState<'a' | 'b'>(params.b ? 'a' : 'b');
  const ref = useRef<ComponentRef<typeof View>>(null);

  const a = data.artworks.find((x) => x.id === aId);
  const b = data.artworks.find((x) => x.id === bId);
  const child = data.children.find((c) => c.id === (a ?? b)?.childId);
  const choices = useMemo(
    () => data.artworks.filter((x) => x.childId === child?.id).sort((p, q) => (p.date < q.date ? -1 : 1)),
    [data.artworks, child?.id],
  );
  const [first, second] = a && b ? (a.date <= b.date ? [a, b] : [b, a]) : [a, b];

  const W = width - 32;
  const u = W / 360;
  const half = (W - 20 * u * 2 - 12 * u) / 2;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}>
      <View ref={ref} collapsable={false} style={{ width: W, height: W, backgroundColor: '#FFFBF3', padding: 20 * u, gap: 10 * u, borderRadius: 4 }}>
        <Text style={{ fontSize: 13 * u, fontWeight: '900', color: T.sub, letterSpacing: 1 }}>{child?.name}の成長</Text>
        <Text style={{ fontSize: 22 * u, fontWeight: '900', color: T.text }}>{first && second ? `${between(first, second)}で、こんなに！` : 'くらべてみよう'}</Text>
        <View style={{ flexDirection: 'row', gap: 12 * u, flex: 1, alignItems: 'center' }}>
          <Side art={first} half={half} u={u} child={child} />
          <Side art={second} half={half} u={u} child={child} />
        </View>
        <Text style={{ fontSize: 9 * u, color: T.sub, textAlign: 'right' }}>{APP_NAME}</Text>
      </View>

      {first && second ? <ExportBar target={ref} width={1080} height={1080} /> : null}

      <View style={{ gap: 8 }}>
        <Label>入れかえる作品をタップ（{slot === 'a' ? '左' : '右'}）</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Text onPress={() => setSlot('a')} style={{ fontWeight: '800', color: slot === 'a' ? T.accent : T.sub }}>
            ◀ 左を選ぶ
          </Text>
          <Text onPress={() => setSlot('b')} style={{ fontWeight: '800', color: slot === 'b' ? T.accent : T.sub }}>
            右を選ぶ ▶
          </Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {choices.map((x) => (
            <ArtThumb key={x.id} art={x} size={92} onPress={() => (slot === 'a' ? setA(x.id) : setB(x.id))} />
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

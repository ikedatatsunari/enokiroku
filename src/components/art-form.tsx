import { Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Chip, Field } from '@/components/ui';
import { KINDS } from '@/lib/art';
import type { ArtKind } from '@/lib/types';

export type ArtDraft = { date: string; title: string; words: string; note: string; kind: ArtKind };

/** 作品の情報（描いた日・タイトル・本人のことば・種類） */
export function ArtForm({ value, onChange, age, compact }: { value: ArtDraft; onChange: (v: ArtDraft) => void; age?: string; compact?: boolean }) {
  const set = (p: Partial<ArtDraft>) => onChange({ ...value, ...p });
  return (
    <View style={{ gap: 12 }}>
      <DateField label={age ? `描いた日（${age}）` : '描いた日'} value={value.date} onChange={(date) => set({ date })} max={new Date()} />
      <Field label="タイトル" value={value.title} onChangeText={(title) => set({ title })} placeholder="ママとくじら" maxLength={30} />
      <Field label="本人のことば" value={value.words} onChangeText={(words) => set({ words })} placeholder="「おおきいのがママで、ちいさいのがわたし」" multiline maxLength={200} />
      {!compact ? <Field label="メモ（親から）" value={value.note} onChangeText={(note) => set({ note })} placeholder="保育園で描いてきた。初めて顔に目と口がついた" multiline maxLength={300} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {KINDS.map((k) => (
          <Chip key={k.id} label={`${k.emoji} ${k.label}`} selected={value.kind === k.id} onPress={() => set({ kind: k.id })} />
        ))}
      </View>
      {compact ? <Text style={{ color: '#A89E90', fontSize: 11 }}>あとから詳しく書き足せます</Text> : null}
    </View>
  );
}

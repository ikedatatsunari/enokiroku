import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { Chip } from '@/components/ui';
import { canAddChild } from '@/lib/plus';
import { useStore } from '@/lib/store';

/** 子どもの切り替え（「みんな」つき） */
export function ChildFilter({ value, onChange, all = true, add = false }: { value?: string; onChange: (id?: string) => void; all?: boolean; add?: boolean }) {
  const { data } = useStore();
  if (!data.children.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {all ? <Chip label="みんな" selected={!value} onPress={() => onChange(undefined)} /> : null}
      {data.children.map((c) => (
        <Chip key={c.id} label={`${c.emoji} ${c.name}`} color={c.color} selected={value === c.id} onPress={() => onChange(c.id)} />
      ))}
      {add ? <Chip icon="add" label="追加" selected={false} onPress={() => router.push(canAddChild(data.children.length, !!data.plus) ? '/child/edit' : '/plus')} /> : null}
    </ScrollView>
  );
}

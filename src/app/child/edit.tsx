import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { Button, Card, ChildBadge, Field, Label } from '@/components/ui';
import { formatYMD } from '@/lib/dates';
import { canAddChild } from '@/lib/plus';
import { newId, useStore } from '@/lib/store';
import { CHILD_COLORS, CHILD_EMOJIS, T } from '@/lib/theme';

export default function ChildEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, saveChild, deleteChild } = useStore();
  const nav = useNavigation();
  const existing = data.children.find((c) => c.id === id);
  const used = data.children.length;

  const [name, setName] = useState(existing?.name ?? '');
  const [hasBirthday, setHasBirthday] = useState(existing ? !!existing.birthday : true);
  const [birthday, setBirthday] = useState(existing?.birthday ?? formatYMD(new Date(new Date().getFullYear() - 4, 3, 1)));
  const [emoji, setEmoji] = useState(existing?.emoji ?? CHILD_EMOJIS[used % CHILD_EMOJIS.length]);
  const [color, setColor] = useState(existing?.color ?? CHILD_COLORS[used % CHILD_COLORS.length]);
  const count = data.artworks.filter((a) => a.childId === id).length;

  useEffect(() => {
    nav.setOptions({ title: existing ? `${existing.name}` : 'お子さまを登録' });
  }, [nav, existing]);

  const save = () => {
    const n = name.trim();
    if (!n) {
      Alert.alert('名前（呼び名）を入れてください');
      return;
    }
    // 無料では2人まで（3人目からは Plus）
    if (!existing && !canAddChild(data.children.length, !!data.plus)) {
      router.replace('/plus');
      return;
    }
    saveChild({ id: existing?.id ?? newId(), name: n, birthday: hasBirthday ? birthday : undefined, emoji, color });
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert(`${existing.name}を削除しますか？`, count ? `${count}点の作品も一緒に削除されます。元に戻せません。` : '元に戻せません。', [
      { text: 'やめる', style: 'cancel' },
      {
        text: '削除する',
        style: 'destructive',
        onPress: () => {
          deleteChild(existing.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <ChildBadge child={{ emoji, color, name }} size={84} />
      </View>
      <Card>
        <Field label="名前（呼び名）" value={name} onChangeText={setName} placeholder="ゆいちゃん" maxLength={16} returnKeyType="done" />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Label>誕生日を入れる</Label>
            <Text style={{ color: T.sub, fontSize: 12, marginTop: 2 }}>作品に「3歳2ヶ月」のように年齢がつきます</Text>
          </View>
          <Switch value={hasBirthday} onValueChange={setHasBirthday} trackColor={{ true: T.accent }} accessibilityLabel="誕生日を入れる" />
        </View>
        {hasBirthday ? <DateField label="誕生日" value={birthday} onChange={setBirthday} max={new Date()} /> : null}
      </Card>
      <Card>
        <Label>マーク</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CHILD_EMOJIS.map((e) => (
            <Pressable
              key={e}
              accessibilityRole="button"
              accessibilityState={{ selected: e === emoji }}
              onPress={() => setEmoji(e)}
              style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: e === emoji ? color + '33' : '#F7F2E9', borderWidth: 2, borderColor: e === emoji ? color : 'transparent' }}>
              <Text style={{ fontSize: 24 }}>{e}</Text>
            </Pressable>
          ))}
        </View>
        <Label>カラー</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {CHILD_COLORS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={`色 ${c}`}
              accessibilityState={{ selected: c === color }}
              onPress={() => setColor(c)}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, borderWidth: 3, borderColor: c === color ? T.text : '#fff' }}
            />
          ))}
        </View>
      </Card>
      <Button title={existing ? '保存する' : '登録する'} onPress={save} />
      {existing ? <Button title="このお子さまを削除" kind="danger" onPress={remove} /> : null}
    </ScrollView>
  );
}

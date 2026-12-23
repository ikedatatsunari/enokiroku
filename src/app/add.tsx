import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { ArtForm, type ArtDraft } from '@/components/art-form';
import { Icon, type IconName } from '@/components/icon';
import { ChildFilter } from '@/components/child-picker';
import { Button, Card, Label } from '@/components/ui';
import { VoiceRecorder, type Voice } from '@/components/voice';
import { ageLabel, formatYMD } from '@/lib/dates';
import { canScan, deleteArtworkFiles, deleteTempQuietly, pickPhotos, scanPhotos, storeArtwork, storeVoice, takePhoto, type Picked } from '@/lib/photos';
import { newId, stamp, useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';
import type { Artwork } from '@/lib/types';

type Item = ArtDraft & { key: string; uri: string; voice?: Voice };

export default function Add() {
  const params = useLocalSearchParams<{ childId?: string }>();
  const { data, saveArtworks } = useStore();
  const [childId, setChildId] = useState<string | undefined>(params.childId || data.children[0]?.id);
  const [items, setItems] = useState<Item[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const child = data.children.find((c) => c.id === childId);
  const scanOk = canScan();

  useEffect(() => {
    if (!data.children.length) {
      router.replace('/child/edit');
    }
  }, [data.children.length]);

  // 保存せずに画面を閉じたら、取り込んだ写真・スキャン・録音の一時ファイルを片づける
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(
    () => () => {
      for (const it of itemsRef.current) dropTemp(it);
    },
    [],
  );

  const addPicked = (list: Picked[]) => {
    if (!list.length) return;
    const today = formatYMD(new Date());
    setItems((cur) => [...cur, ...list.map((p) => ({ key: newId(), uri: p.uri, date: p.date ?? today, title: '', words: '', note: '', kind: 'drawing' as const }))]);
  };

  const run = async (fn: () => Promise<Picked[]>) => {
    try {
      addPicked(await fn());
    } catch (e) {
      Alert.alert('取り込めませんでした', e instanceof Error ? e.message : '');
    }
  };

  const save = async () => {
    if (!child) {
      Alert.alert('お子さまを選んでください');
      return;
    }
    const out: Artwork[] = [];
    try {
      for (let i = 0; i < items.length; i++) {
        setSaving(`${i + 1} / ${items.length} を保存中…`);
        const it = items[i];
        const id = newId();
        const st = await storeArtwork(id, it.uri);
        let voiceUri: string | undefined;
        try {
          voiceUri = it.voice ? storeVoice(id, it.voice.uri) : undefined;
        } catch (e) {
          // 声を保存できなければ、この作品の画像も残さない（作りかけを残さない）
          deleteArtworkFiles({ ...st, id, childId: child.id, date: it.date, kind: it.kind, createdAt: 0 });
          throw e;
        }
        deleteTempQuietly(it.uri);
        out.push({
          id,
          childId: child.id,
          date: it.date,
          title: it.title.trim() || undefined,
          words: it.words.trim() || undefined,
          note: it.note.trim() || undefined,
          kind: it.kind,
          ...st,
          voiceUri,
          voiceSec: it.voice?.sec,
          createdAt: stamp() + i,
        });
      }
      itemsRef.current = [];
      saveArtworks(out);
      if (out.length === 1) router.replace(`/art/${out[0].id}`);
      else router.back();
    } catch (e) {
      if (out.length) {
        saveArtworks(out);
        // 保存できた分は一覧から外す（もう一度「残す」を押しても二重にならないように）
        setItems((cur) => cur.slice(out.length));
      }
      Alert.alert('保存できませんでした', `${out.length}点は保存しました。残りはもう一度「残す」で保存できます。${e instanceof Error ? e.message : ''}`);
    } finally {
      setSaving(null);
    }
  };

  const update = (key: string, p: Partial<Item>) => setItems((cur) => cur.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const remove = (key: string) =>
    setItems((cur) => {
      const it = cur.find((x) => x.key === key);
      if (it) dropTemp(it);
      return cur.filter((x) => x.key !== key);
    });

  if (saving) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: T.bg }}>
        <ActivityIndicator color={T.accent} size="large" />
        <Text style={{ color: T.text, fontWeight: '700' }}>{saving}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 8 }}>
        <Label>だれの作品？</Label>
        <ChildFilter value={childId} onChange={(v) => v && setChildId(v)} all={false} add />
      </View>

      {!items.length ? (
        <View style={{ gap: 12 }}>
          {scanOk ? (
            <Source icon="scan-outline" title="紙の絵をスキャン" sub="おすすめ。紙の四隅を自動で見つけて、まっすぐ明るく整えます。何枚でも続けて撮れます" onPress={() => run(scanPhotos)} highlight />
          ) : null}
          <Source icon="images-outline" title="写真から選ぶ" sub="まとめて30枚まで。撮影日を「描いた日」に自動で入れます" onPress={() => run(pickPhotos)} highlight={!scanOk} />
          <Source icon="camera-outline" title="カメラで撮る" sub="工作や立体の作品はこちら" onPress={() => run(takePhoto)} />
          <Text style={{ color: T.sub, fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
            写真はこの端末の中だけに保存されます。{'\n'}どこにも送信されません。
          </Text>
        </View>
      ) : (
        <>
          {items.map((it, i) => (
            <Card key={it.key}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 96, height: 96, backgroundColor: '#FAF6EE', borderRadius: 10, padding: 4 }}>
                  <Image source={{ uri: it.uri }} style={{ flex: 1 }} contentFit="contain" />
                </View>
                <View style={{ flex: 1, justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: F.black, color: T.text }}>
                    {items.length > 1 ? `${i + 1}枚目` : '作品'}
                    {child ? `・${child.name}` : ''}
                  </Text>
                  <Pressable accessibilityRole="button" onPress={() => remove(it.key)} hitSlop={8}>
                    <Text style={{ color: T.danger, fontWeight: '700' }}>はずす</Text>
                  </Pressable>
                </View>
              </View>
              <ArtForm value={it} onChange={(v) => update(it.key, v)} age={ageLabel(child?.birthday, it.date)} compact={items.length > 1} />
              {items.length === 1 ? <VoiceRecorder value={it.voice} onChange={(voice) => update(it.key, { voice })} /> : null}
            </Card>
          ))}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {scanOk ? <Button title="スキャン" icon="scan-outline" kind="secondary" style={{ flex: 1 }} onPress={() => run(scanPhotos)} /> : null}
            <Button title="写真" icon="images-outline" kind="secondary" style={{ flex: 1 }} onPress={() => run(pickPhotos)} />
            <Button title="カメラ" icon="camera-outline" kind="secondary" style={{ flex: 1 }} onPress={() => run(takePhoto)} />
          </View>
          <Button title={items.length > 1 ? `${items.length}点をまとめて残す` : '残す'} onPress={save} />
        </>
      )}
    </ScrollView>
  );
}

/** 取り込んだけれど保存しなかった写真・録音の一時ファイルを消す（キャッシュの中のものだけ） */
function dropTemp(it: Item) {
  deleteTempQuietly(it.uri);
  if (it.voice?.temp) deleteTempQuietly(it.voice.uri);
}

function Source({ icon, title, sub, onPress, highlight }: { icon: IconName; title: string; sub: string; onPress: () => void; highlight?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 14,
        alignItems: 'center',
        padding: 18,
        borderRadius: 20,
        backgroundColor: highlight ? T.accent : '#FFF',
        borderWidth: 1,
        borderColor: highlight ? T.accent : T.line,
        opacity: pressed ? 0.8 : 1,
      })}>
      <Icon name={icon} size={34} color={highlight ? '#FFF' : T.accent} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.black, fontSize: 17, color: highlight ? '#FFF' : T.text }}>{title}</Text>
        <Text style={{ fontSize: 12, lineHeight: 17, color: highlight ? '#FFF' : T.sub }}>{sub}</Text>
      </View>
    </Pressable>
  );
}

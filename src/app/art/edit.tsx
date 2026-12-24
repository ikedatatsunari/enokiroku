import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { ArtForm, type ArtDraft } from '@/components/art-form';
import { ChildFilter } from '@/components/child-picker';
import { Button, Card, Label } from '@/components/ui';
import { VoiceRecorder, type Voice } from '@/components/voice';
import { ageLabel } from '@/lib/dates';
import { deleteFileQuietly, deleteTempQuietly, storeVoice } from '@/lib/photos';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';
import { applyVoiceChange, removesSavedVoice, savedVoice } from '@/lib/voice-file';

export default function ArtEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, saveArtworks } = useStore();
  const art = data.artworks.find((a) => a.id === id);
  const [childId, setChildId] = useState(art?.childId);
  const [draft, setDraft] = useState<ArtDraft>({
    date: art?.date ?? '',
    title: art?.title ?? '',
    words: art?.words ?? '',
    note: art?.note ?? '',
    kind: art?.kind ?? 'drawing',
  });
  const [voice, setVoice] = useState<Voice | undefined>(art ? savedVoice(art) : undefined);
  const child = data.children.find((c) => c.id === childId);
  // 保存せずに閉じたら、録っただけの声（一時ファイル）を片づける
  const voiceRef = useRef(voice);
  useEffect(() => {
    voiceRef.current = voice;
  }, [voice]);
  useEffect(
    () => () => {
      if (voiceRef.current?.temp) deleteTempQuietly(voiceRef.current.uri);
    },
    [],
  );
  if (!art) return null;

  const save = () => {
    // 録り直しを押したまま録音していなければ、声のメモを消してよいか先に確かめる
    if (removesSavedVoice(art, voice)) {
      Alert.alert('声のメモを消しますか？', '録り直しの録音がないまま保存すると、前の声のメモは消えます。', [
        // キャンセルなら前の声を録音欄に戻す（次に保存しても同じ確認が出ないように）
        { text: 'キャンセル', style: 'cancel', onPress: () => setVoice(savedVoice(art)) },
        { text: '消して保存', style: 'destructive', onPress: commit },
      ]);
      return;
    }
    commit();
  };

  const commit = () => {
    // 新しい声を保存してから古い声を消す（保存に失敗しても古い声は残る）
    let changed: { voiceUri?: string; voiceSec?: number };
    try {
      changed = applyVoiceChange(art, voice, { store: (tmp) => storeVoice(art.id, tmp), remove: deleteFileQuietly });
    } catch (e) {
      Alert.alert('声を保存できませんでした', `前の声はそのまま残っています。${e instanceof Error ? e.message : ''}`);
      return;
    }
    const { voiceUri, voiceSec } = changed;
    saveArtworks([
      {
        ...art,
        childId: childId ?? art.childId,
        date: draft.date,
        title: draft.title.trim() || undefined,
        words: draft.words.trim() || undefined,
        note: draft.note.trim() || undefined,
        kind: draft.kind,
        voiceUri,
        voiceSec,
      },
    ]);
    router.back();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 8 }}>
        <Label>だれの作品？</Label>
        <ChildFilter value={childId} onChange={(v) => v && setChildId(v)} all={false} />
      </View>
      <Card>
        <ArtForm value={draft} onChange={setDraft} age={ageLabel(child?.birthday, draft.date)} />
        <VoiceRecorder value={voice} onChange={setVoice} />
      </Card>
      <Button title="保存する" onPress={save} />
    </ScrollView>
  );
}

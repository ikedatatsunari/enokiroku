import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ArtForm, type ArtDraft } from '@/components/art-form';
import { ChildFilter } from '@/components/child-picker';
import { Button, Card, Label } from '@/components/ui';
import { VoiceRecorder, type Voice } from '@/components/voice';
import { ageLabel } from '@/lib/dates';
import { deleteFileQuietly, storeVoice } from '@/lib/photos';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';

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
  const [voice, setVoice] = useState<Voice | undefined>(art?.voiceUri ? { uri: art.voiceUri, sec: art.voiceSec ?? 0 } : undefined);
  const child = data.children.find((c) => c.id === childId);
  if (!art) return null;

  const save = () => {
    let voiceUri = art.voiceUri;
    let voiceSec = art.voiceSec;
    if (voice?.temp) {
      deleteFileQuietly(art.voiceUri);
      voiceUri = storeVoice(art.id, voice.uri);
      voiceSec = voice.sec;
    } else if (!voice && art.voiceUri) {
      deleteFileQuietly(art.voiceUri);
      voiceUri = undefined;
      voiceSec = undefined;
    }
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

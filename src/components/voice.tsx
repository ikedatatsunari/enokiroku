import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { deleteTempQuietly } from '@/lib/photos';
import { F, T } from '@/lib/theme';

export type Voice = { uri: string; sec: number; temp?: boolean };

const MAX_SEC = 60;

/** 本人の「これはね…」を録音する（最長60秒） */
export function VoiceRecorder({ value, onChange }: { value?: Voice; onChange: (v?: Voice) => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const st = useAudioRecorderState(recorder, 250);
  const [busy, setBusy] = useState(false);
  const sec = Math.floor((st.durationMillis ?? 0) / 1000);

  const stop = async () => {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (recorder.uri) onChange({ uri: recorder.uri, sec: Math.max(1, Math.round((st.durationMillis ?? 0) / 1000)), temp: true });
  };

  useEffect(() => {
    if (st.isRecording && sec >= MAX_SEC) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sec, st.isRecording]);

  const start = async () => {
    setBusy(true);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('マイクを使えません', '設定アプリ → このアプリ → マイク をオンにしてください。');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert('録音を始められませんでした');
    } finally {
      setBusy(false);
    }
  };

  if (st.isRecording) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="録音を止める" onPress={stop} style={[box, { backgroundColor: '#FFE7E7', borderColor: '#F7B3B3' }]}>
        <Icon name="stop-circle" size={26} color={T.danger} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '900', color: T.danger }}>録音中… {sec}秒</Text>
          <Text style={{ color: T.sub, fontSize: 12 }}>タップで止める（最長{MAX_SEC}秒）</Text>
        </View>
      </Pressable>
    );
  }

  if (value) {
    return (
      <View style={[box, { backgroundColor: '#FFF' }]}>
        <VoicePlayer uri={value.uri} sec={value.sec} />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            // 保存前の録音（一時ファイル）なら消す。保存済みの声は、編集を保存するときに扱う
            if (value.temp) deleteTempQuietly(value.uri);
            onChange(undefined);
          }}
          hitSlop={8}>
          <Text style={{ color: T.sub, fontWeight: '700' }}>録り直す</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="声を録る" disabled={busy} onPress={start} style={[box, { backgroundColor: '#FFF' }]}>
      <Icon name="mic-outline" size={24} color={T.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.bold, color: T.text }}>本人の声を残す</Text>
        <Text style={{ color: T.sub, fontSize: 12 }}>「これはね、〇〇なの」の声は今しか録れません</Text>
      </View>
    </Pressable>
  );
}

export function VoicePlayer({ uri, sec }: { uri: string; sec?: number }) {
  const player = useAudioPlayer(uri);
  const st = useAudioPlayerStatus(player);
  const toggle = async () => {
    if (st.playing) {
      player.pause();
      return;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
    if (st.didJustFinish || (st.duration && st.currentTime >= st.duration - 0.1)) player.seekTo(0);
    player.play();
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={st.playing ? '声を止める' : '声を聞く'} onPress={toggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: T.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={st.playing ? 'pause' : 'play'} size={18} color="#FFF" />
      </View>
      <View>
        <Text style={{ fontFamily: F.bold, color: T.text }}>本人の声</Text>
        <Text style={{ color: T.sub, fontSize: 12 }}>{sec ? `${sec}秒` : ''}</Text>
      </View>
    </Pressable>
  );
}

const box = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 12,
  padding: 12,
  borderRadius: 14,
  borderWidth: 1,
  borderColor: T.line,
};

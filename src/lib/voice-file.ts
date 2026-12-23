// 作品の声のメモを差し替える順番。React Native を読み込まないので、Node のテストからも使える

export type VoiceDraft = { uri: string; sec: number; temp?: boolean };

/**
 * 編集を保存するときの声の扱いを決めて実行する。
 * 新しい声は、先に保存してから古い声を消す（保存に失敗したとき、古い声まで消えないように）。
 */
export function applyVoiceChange(
  old: { voiceUri?: string; voiceSec?: number },
  next: VoiceDraft | undefined,
  io: { store: (tmpUri: string) => string; remove: (uri?: string) => void },
): { voiceUri?: string; voiceSec?: number } {
  if (next?.temp) {
    const voiceUri = io.store(next.uri);
    io.remove(old.voiceUri);
    return { voiceUri, voiceSec: next.sec };
  }
  if (!next && old.voiceUri) {
    io.remove(old.voiceUri);
    return { voiceUri: undefined, voiceSec: undefined };
  }
  return { voiceUri: old.voiceUri, voiceSec: old.voiceSec };
}

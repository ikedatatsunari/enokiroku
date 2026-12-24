// 作品の声のメモを差し替える順番。React Native を読み込まないので、Node のテストからも使える

export type VoiceDraft = { uri: string; sec: number; temp?: boolean };

/** 保存済みの声を、録音欄に出す形にする（声がなければ undefined） */
export function savedVoice(art: { voiceUri?: string; voiceSec?: number }): VoiceDraft | undefined {
  return art.voiceUri ? { uri: art.voiceUri, sec: art.voiceSec ?? 0 } : undefined;
}

/** 保存すると、保存済みの声が消えるか（「録り直す」を押して録音しなかったとき） */
export function removesSavedVoice(old: { voiceUri?: string }, next: VoiceDraft | undefined): boolean {
  return !!old.voiceUri && !next;
}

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

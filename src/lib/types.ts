export type Child = {
  id: string;
  name: string;
  /** YYYY-MM-DD。年齢表示に使う（任意） */
  birthday?: string;
  color: string;
  emoji: string;
};

export type ArtKind = 'drawing' | 'craft' | 'letter' | 'school' | 'other';

export type Artwork = {
  id: string;
  childId: string;
  /** 描いた日（YYYY-MM-DD） */
  date: string;
  title?: string;
  /** 本人のことば（「これはママとくじら」など） */
  words?: string;
  /** 親のメモ */
  note?: string;
  kind: ArtKind;
  /** アプリ内の画像（長辺1600px） */
  photoUri: string;
  /** 一覧用の小さい画像（長辺480px） */
  thumbUri: string;
  /** 背景を白くする前の元の写真（白くしたときだけ。戻すときに使う） */
  originalUri?: string;
  /** ウィジェット用（App Group 内、長辺360px） */
  widgetUri?: string;
  /** 本人の声のメモ */
  voiceUri?: string;
  voiceSec?: number;
  favorite?: boolean;
  width?: number;
  height?: number;
  createdAt: number;
};

export type WidgetMode = 'shuffle' | 'favorite' | 'latest';

export type Settings = {
  widgetMode: WidgetMode;
  /** ウィジェットに出す子（未指定ならみんな） */
  widgetChildId?: string;
  /** 毎月1日の「先月のまとめ」通知 */
  monthlyReminder: boolean;
  /** 「〇年前の今日」通知 */
  onThisDayReminder: boolean;
  onboardingDone?: boolean;
  /** 最後にバックアップした日時 */
  lastBackupAt?: number;
  /** 年額の無料体験が終わる日時（無料体験中だけ。終わる2日前に通知する） */
  trialEndsAt?: number;
};

export type AppData = {
  version: 1;
  children: Child[];
  artworks: Artwork[];
  settings: Settings;
  /** Plus が使える（Apple の購入記録で確認したもの） */
  plus?: boolean;
  /** TestFlight 版の「購入せずに試す」でオンにした */
  plusTest?: boolean;
};

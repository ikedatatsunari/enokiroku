// App Group ID は app.json の expo-widgets 設定と必ず一致させる（不一致だとウィジェットが無言で空になる）
export const BUNDLE_ID = 'jp.kodomonoe.app';
export const APP_GROUP = `group.${BUNDLE_ID}`;
// アプリ名は仮（ユーザーが10案から選定中）。決まったらここと app.json の name を差し替える
export const APP_NAME = 'えのきろく';
// Netlify のサイト名は公開時に確定（まだ作っていない。名前が取れなければここを直す）
export const SITE_URL = 'https://enokiroku.netlify.app';

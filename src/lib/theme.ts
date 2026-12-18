/** 画用紙とクレヨンをイメージした、やさしい配色 */
export const T = {
  bg: '#FFFBF3',
  card: '#FFFFFF',
  text: '#2F2A24',
  sub: '#857B6E',
  line: '#EFE6D6',
  accent: '#F26B3A',
  accentSoft: '#FFE9DE',
  danger: '#E5484D',
  heart: '#F0457A',
  radius: 18,
};

/**
 * 見出し・数字・ボタンに使う丸ゴシック（Zen Maru Gothic、SIL Open Font License 1.1）。
 * 本文は読みやすさを優先して iPhone 標準の書体のまま。
 * 独自の書体では fontWeight を重ねると iOS で別の書体に置き換わることがあるので、太さは書体名で選ぶ。
 */
export const F = {
  black: 'ZenMaruGothic_900Black',
  bold: 'ZenMaruGothic_700Bold',
  medium: 'ZenMaruGothic_500Medium',
};

/** 子どもごとの色（クレヨン12色から） */
export const CHILD_COLORS = ['#F26B3A', '#F5B700', '#5BB65B', '#3FA7D6', '#8A6FE8', '#F06DA8', '#2EB8A6', '#A0703C'];

/** お子さまのアイコン（本人を表す目印として、ここだけは絵文字を使う） */
export const CHILD_EMOJIS = ['🐻', '🐰', '🐱', '🐶', '🦁', '🐼', '🐸', '🐥', '🦄', '🐳', '🦖', '🌷'];

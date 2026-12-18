import Ionicons from '@expo/vector-icons/Ionicons';
import type { StyleProp, TextStyle } from 'react-native';
import { View } from 'react-native';

import { T } from '@/lib/theme';

/** Ionicons（MIT ライセンス）の名前 */
export type IconName = keyof typeof Ionicons.glyphMap;

/** 画面のアイコン。線の太さと形がそろった Ionicons に統一する（iPhone と Web で同じ見た目） */
export function Icon({ name, size = 20, color = T.text, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Ionicons name={name} size={size} color={color} style={style} accessibilityElementsHidden importantForAccessibility="no" />;
}

/** 丸の中にアイコン（空の画面や案内カードの目印） */
export function IconBadge({ name, size = 56, color = T.accent, bg = T.accentSoft }: { name: IconName; size?: number; color?: string; bg?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={color} />
    </View>
  );
}

import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { Icon, IconBadge, type IconName } from '@/components/icon';
import { ILLUST, ILLUST_RATIO, type IllustName } from '@/lib/illust';
import { F, T } from '@/lib/theme';
import type { Artwork, Child } from '@/lib/types';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  style,
  icon,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
}) {
  const bg = kind === 'primary' ? T.accent : kind === 'danger' ? '#FFF0F0' : kind === 'ghost' ? 'transparent' : T.accentSoft;
  const fg = kind === 'primary' ? '#FFFFFF' : kind === 'danger' ? T.danger : T.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <Icon name={icon} size={20} color={fg} /> : null}
        <Text style={[s.btnText, { color: fg }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor="#BDB3A5" style={[s.input, props.multiline ? { minHeight: 72, textAlignVertical: 'top' } : null]} {...props} />
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Chip({ label, selected, onPress, color, icon }: { label: string; selected: boolean; onPress: () => void; color?: string; icon?: IconName }) {
  const c = color ?? T.accent;
  const fg = selected ? '#FFF' : T.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, selected ? { backgroundColor: c, borderColor: c } : null]}>
      {icon ? <Icon name={icon} size={14} color={selected ? '#FFF' : c} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function ChildBadge({ child, size = 40 }: { child?: Pick<Child, 'emoji' | 'color' | 'name'>; size?: number }) {
  return (
    <View
      accessible
      accessibilityLabel={child?.name ?? ''}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: (child?.color ?? T.accent) + '33',
        borderWidth: 2,
        borderColor: child?.color ?? T.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontSize: size * 0.5 }}>{child?.emoji ?? '🖍️'}</Text>
    </View>
  );
}

/** 一覧の作品サムネイル。絵は切らずに全体を見せる（画用紙の余白つき） */
export function ArtThumb({
  art,
  size,
  onPress,
  showFav = true,
  fill = false,
  selected,
}: {
  art: Artwork;
  size: number;
  onPress?: () => void;
  showFav?: boolean;
  fill?: boolean;
  /** まとめて選ぶときの選択状態（undefined なら選択モードではない） */
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={art.title || '作品'}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      style={({ pressed }) => [s.thumb, { width: size, height: size, opacity: pressed ? 0.8 : 1 }, selected ? { borderColor: T.accent, borderWidth: 3 } : null]}>
      <Image source={{ uri: art.thumbUri }} style={{ flex: 1, borderRadius: 8 }} contentFit={fill ? 'cover' : 'contain'} transition={150} recyclingKey={art.id} />
      {showFav && art.favorite ? (
        <View style={[s.mark, { top: 6, right: 6 }]}>
          <Icon name="heart" size={12} color={T.heart} />
        </View>
      ) : null}
      {art.voiceUri ? (
        <View style={[s.mark, { bottom: 6, right: 6 }]}>
          <Icon name="mic" size={12} color={T.accent} />
        </View>
      ) : null}
      {selected !== undefined ? (
        <View style={{ position: 'absolute', top: 6, left: 6 }}>
          <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={selected ? T.accent : '#FFFFFF'} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function Empty({ icon, art, title, body, action }: { icon: IconName; art?: IllustName; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', padding: 28, gap: 8 }}>
      {art ? <Illust name={art} width={220} /> : <IconBadge name={icon} size={72} />}
      <Text style={{ fontSize: 17, fontFamily: F.bold, color: T.text, textAlign: 'center', marginTop: 4 }}>{title}</Text>
      {body ? <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>{body}</Text> : null}
      {action}
    </View>
  );
}

/** 自作のクレヨンの絵（飾りなので読み上げない） */
export function Illust({ name, width }: { name: IllustName; width: number }) {
  return <Image source={ILLUST[name]} style={{ width, aspectRatio: ILLUST_RATIO[name] }} contentFit="contain" accessible={false} />;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
      <Text accessibilityRole="header" style={{ fontSize: 18, fontFamily: F.black, color: T.text }}>
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Row({ title, sub, onPress, right, icon, iconColor = T.accent }: { title: string; sub?: string; onPress?: () => void; right?: ReactNode; icon?: IconName; iconColor?: string }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={({ pressed }) => [s.row, { opacity: pressed && onPress ? 0.7 : 1 }]}>
      {icon ? (
        <View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: iconColor + '22', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={17} color={iconColor} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: T.text }}>{title}</Text>
        {sub ? <Text style={{ fontSize: 12, color: T.sub }}>{sub}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron-forward" size={18} color="#C9BFB1" /> : null)}
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: T.card, borderRadius: T.radius, padding: 16, gap: 12, borderWidth: 1, borderColor: T.line },
  btn: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontFamily: F.bold },
  label: { fontSize: 13, fontWeight: '700', color: T.sub },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: T.text },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: T.line, backgroundColor: '#FFF' },
  thumb: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 5, borderWidth: 1, borderColor: T.line },
  mark: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFFE6', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 12, backgroundColor: T.card },
});

/** カードの見出し（アイコン＋丸ゴシック） */
export function Heading({ icon, children, color = T.accent }: { icon?: IconName; children: ReactNode; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <Text accessibilityRole="header" style={{ fontSize: 17, fontFamily: F.black, color: T.text, flexShrink: 1 }}>
        {children}
      </Text>
    </View>
  );
}

/** 文字だけの小さなリンク（先頭アイコン＋末尾の矢印） */
export function LinkText({ title, icon, onPress }: { title: string; icon?: IconName; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}>
      {icon ? <Icon name={icon} size={15} color={T.accent} /> : null}
      <Text style={{ color: T.accent, fontFamily: F.bold, fontSize: 13 }}>{title}</Text>
      <Icon name="chevron-forward" size={13} color={T.accent} />
    </Pressable>
  );
}

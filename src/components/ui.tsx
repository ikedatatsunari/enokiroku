import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { T } from '@/lib/theme';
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
  icon?: string;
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
      <Text style={[s.btnText, { color: fg }]}>{icon ? `${icon} ${title}` : title}</Text>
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

export function Chip({ label, selected, onPress, color }: { label: string; selected: boolean; onPress: () => void; color?: string }) {
  const c = color ?? T.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, selected ? { backgroundColor: c, borderColor: c } : null]}>
      <Text style={{ color: selected ? '#FFF' : T.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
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
}: {
  art: Artwork;
  size: number;
  onPress?: () => void;
  showFav?: boolean;
  fill?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={art.title || '作品'}
      onPress={onPress}
      style={({ pressed }) => [s.thumb, { width: size, height: size, opacity: pressed ? 0.8 : 1 }]}>
      <Image source={{ uri: art.thumbUri }} style={{ flex: 1, borderRadius: 8 }} contentFit={fill ? 'cover' : 'contain'} transition={150} recyclingKey={art.id} />
      {showFav && art.favorite ? <Text style={s.fav}>♥</Text> : null}
      {art.voiceUri ? <Text style={s.voice}>🎙</Text> : null}
    </Pressable>
  );
}

export function Empty({ emoji, title, body, action }: { emoji: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', padding: 28, gap: 8 }}>
      <Text style={{ fontSize: 48 }}>{emoji}</Text>
      <Text style={{ fontSize: 17, fontWeight: '800', color: T.text, textAlign: 'center' }}>{title}</Text>
      {body ? <Text style={{ color: T.sub, textAlign: 'center', lineHeight: 20 }}>{body}</Text> : null}
      {action}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: T.text }}>{children}</Text>
      {right}
    </View>
  );
}

export function Row({ title, sub, onPress, right }: { title: string; sub?: string; onPress?: () => void; right?: ReactNode }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={({ pressed }) => [s.row, { opacity: pressed && onPress ? 0.7 : 1 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: T.text }}>{title}</Text>
        {sub ? <Text style={{ fontSize: 12, color: T.sub }}>{sub}</Text> : null}
      </View>
      {right ?? (onPress ? <Text style={{ color: T.sub, fontSize: 18 }}>›</Text> : null)}
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: T.card, borderRadius: T.radius, padding: 16, gap: 12, borderWidth: 1, borderColor: T.line },
  btn: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 16, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '700', color: T.sub },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: T.text },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: T.line, backgroundColor: '#FFF' },
  thumb: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 5, borderWidth: 1, borderColor: T.line },
  fav: { position: 'absolute', top: 6, right: 8, color: '#F0457A', fontSize: 14, fontWeight: '900' },
  voice: { position: 'absolute', bottom: 6, right: 6, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: 12, backgroundColor: T.card },
});

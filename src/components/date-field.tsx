import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform, Text, TextInput, View } from 'react-native';

import { s } from '@/components/ui';
import { formatYMD, parseYMD } from '@/lib/dates';
import { T } from '@/lib/theme';

/** 日付の入力（iOS はコンパクトなカレンダー、Web は文字入力） */
export function DateField({ label, value, onChange, max }: { label: string; value: string; onChange: (v: string) => void; max?: Date }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Text style={s.label}>{label}</Text>
      {Platform.OS === 'web' ? (
        <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} style={[s.input, { minWidth: 150 }]} placeholder="2025-04-01" placeholderTextColor="#BDB3A5" />
      ) : (
        <DateTimePicker
          value={parseYMD(value)}
          mode="date"
          display="compact"
          locale="ja-JP"
          maximumDate={max}
          accentColor={T.accent}
          onValueChange={(_e, d) => d && onChange(formatYMD(d))}
        />
      )}
    </View>
  );
}

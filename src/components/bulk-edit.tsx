import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { DateField } from '@/components/date-field';
import { Button, Card, Chip, Label } from '@/components/ui';
import { KINDS } from '@/lib/art';
import { applyBulk, commonValues } from '@/lib/bulk';
import { formatYMD } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';
import type { ArtKind } from '@/lib/types';

/** 選んだ作品の「お子さま・描いた日・種類」をまとめて付け直す */
export function BulkEditSheet({ ids, visible, onClose, onDone }: { ids: string[]; visible: boolean; onClose: () => void; onDone: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible ? <Body ids={ids} onClose={onClose} onDone={onDone} /> : null}
    </Modal>
  );
}

function Body({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const { data, saveArtworks } = useStore();
  const init = commonValues(data.artworks, ids);
  const [childId, setChildId] = useState(init.childId);
  const [changeDate, setChangeDate] = useState(false);
  const [date, setDate] = useState(init.date ?? formatYMD(new Date()));
  const [kind, setKind] = useState<ArtKind | undefined>(init.kind);

  const save = () => {
    const changed = applyBulk(data.artworks, ids, { childId, date: changeDate ? date : undefined, kind });
    if (!changed.length) {
      onClose();
      return;
    }
    saveArtworks(changed);
    onDone();
    Alert.alert(`${changed.length}点を付け直しました`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 8 }}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10}>
          <Text style={{ color: T.sub, fontFamily: F.bold, fontSize: 16 }}>やめる</Text>
        </Pressable>
        <Text accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 17, color: T.text }}>
          {ids.length}点をまとめて変更
        </Text>
        <View style={{ width: 48 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}>
        <Card>
          <Label>お子さま</Label>
          <ChildFilter value={childId} onChange={(v) => setChildId(v)} all={false} />
          <Text style={{ color: T.sub, fontSize: 12 }}>{init.childId ? '' : '選んだ作品のお子さまがばらばらです。選ぶと全部そろいます。'}</Text>
        </Card>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Label>描いた日をそろえる</Label>
            <Switch value={changeDate} onValueChange={setChangeDate} trackColor={{ true: T.accent }} accessibilityLabel="描いた日をそろえる" />
          </View>
          {changeDate ? <DateField label="描いた日" value={date} onChange={setDate} max={new Date()} /> : <Text style={{ color: T.sub, fontSize: 12 }}>オフのときは、それぞれの日付のままです。</Text>}
        </Card>
        <Card>
          <Label>種類</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {KINDS.map((k) => (
              <Chip key={k.id} icon={k.icon} label={k.label} selected={kind === k.id} onPress={() => setKind((v) => (v === k.id ? undefined : k.id))} />
            ))}
          </View>
          <Text style={{ color: T.sub, fontSize: 12 }}>{kind ? '選んだ種類をもう一度押すと「変えない」に戻ります。' : '選ばないときは、それぞれの種類のままです。'}</Text>
        </Card>
        <Button title="この内容で付け直す" icon="checkmark" onPress={save} />
      </ScrollView>
    </View>
  );
}

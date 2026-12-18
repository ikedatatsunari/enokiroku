import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';

import { TabHeader } from '@/components/tab-header';
import { Chip, ChildBadge, Label, Row } from '@/components/ui';
import { APP_NAME } from '@/lib/config';
import { ageLabel, formatYMD } from '@/lib/dates';
import { ensurePermission } from '@/lib/notifications';
import { canAddChild, FREE_CHILD_LIMIT } from '@/lib/plus';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';
import type { WidgetMode } from '@/lib/types';

const MODES: { id: WidgetMode; label: string }[] = [
  { id: 'shuffle', label: '日替わり' },
  { id: 'favorite', label: 'お気に入りから' },
  { id: 'latest', label: 'さいしん' },
];

export default function Settings() {
  const { data, setSettings } = useStore();
  const st = data.settings;
  const today = formatYMD(new Date());

  const toggleNotify = async (key: 'monthlyReminder' | 'onThisDayReminder', v: boolean) => {
    if (v && !(await ensurePermission())) {
      Alert.alert('通知がオフになっています', '設定アプリ → このアプリ → 通知 をオンにしてください。');
      return;
    }
    setSettings({ [key]: v });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ paddingBottom: 120 }}>
      <TabHeader title="設定" />
      <View style={{ padding: 16, gap: 20 }}>
        <Group title="Plus">
          <Row icon="sparkles" title="えのきろく Plus" sub={data.plus ? 'ご利用中です。ありがとうございます' : '作品集（PDF）・お子さま3人以上・まとめデザイン追加'} onPress={() => router.push('/plus')} />
          <Row icon="book-outline" title="作品集（PDF）を作る" sub="1年分の作品を、表紙つきの1冊に" onPress={() => router.push(data.plus ? '/book' : '/plus')} />
        </Group>

        <Group title="お子さま">
          {data.children.map((c) => (
            <Row
              key={c.id}
              title={c.name}
              sub={`${ageLabel(c.birthday, today) || '誕生日なし'}・${data.artworks.filter((a) => a.childId === c.id).length}作品`}
              onPress={() => router.push({ pathname: '/child/edit', params: { id: c.id } })}
              right={<ChildBadge child={c} size={28} />}
            />
          ))}
          <Row
            icon="add-circle-outline"
            title="お子さまを追加"
            sub={canAddChild(data.children.length, !!data.plus) ? undefined : `無料では${FREE_CHILD_LIMIT}人まで。3人目からは Plus で登録できます`}
            onPress={() => router.push(canAddChild(data.children.length, !!data.plus) ? '/child/edit' : '/plus')}
          />
        </Group>

        <Group title="ウィジェット">
          <View style={{ padding: 16, gap: 10, backgroundColor: T.card }}>
            <Label>表示する作品</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {MODES.map((m) => (
                <Chip key={m.id} label={m.label} selected={st.widgetMode === m.id} onPress={() => setSettings({ widgetMode: m.id })} />
              ))}
            </View>
            {data.children.length > 1 ? (
              <>
                <Label>お子さま</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <Chip label="みんな" selected={!st.widgetChildId} onPress={() => setSettings({ widgetChildId: undefined })} />
                  {data.children.map((c) => (
                    <Chip key={c.id} label={c.name} color={c.color} selected={st.widgetChildId === c.id} onPress={() => setSettings({ widgetChildId: c.id })} />
                  ))}
                </View>
              </>
            ) : null}
            <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>
              ホーム画面を長押し →「＋」→「{APP_NAME}」で追加できます。〇年前の今日の作品があれば、その日はそれを表示します。
            </Text>
          </View>
        </Group>

        <Group title="通知">
          <Row icon="calendar-outline" title="毎月1日に「先月のまとめ」" sub="祖父母に送る画像の準備ができたらお知らせ" right={<Switch value={st.monthlyReminder} onValueChange={(v) => toggleNotify('monthlyReminder', v)} trackColor={{ true: T.accent }} />} />
          <Row icon="time-outline" title="〇年前の今日" sub="昔の同じ日に作品があれば朝にお知らせ" right={<Switch value={st.onThisDayReminder} onValueChange={(v) => toggleNotify('onThisDayReminder', v)} trackColor={{ true: T.accent }} />} />
        </Group>

        <Group title="データ">
          <Row icon="cloud-upload-outline" title="バックアップ・機種変更" sub={st.lastBackupAt ? `最後：${new Date(st.lastBackupAt).toLocaleDateString('ja-JP')}` : 'まだバックアップしていません'} onPress={() => router.push('/backup')} />
        </Group>

        <Group title="このアプリについて">
          <Row icon="shield-checkmark-outline" iconColor="#5BAF5B" title="広告なし・端末内保存" sub="作品の写真や声はこの iPhone の中だけに保存され、外部に送信されません。" />
          <Row icon="document-text-outline" iconColor={T.sub} title="ライセンス・素材について" sub="書体やアイコンの著作権表示" onPress={() => router.push('/licenses')} />
          <Row icon="information-circle-outline" iconColor={T.sub} title="バージョン" right={<Text style={{ color: T.sub }}>{Constants.expoConfig?.version}</Text>} />
        </Group>
      </View>
    </ScrollView>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: T.sub, fontWeight: '800', fontSize: 13, marginLeft: 4 }}>{title}</Text>
      <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: T.line, gap: 1, backgroundColor: T.line }}>{children}</View>
    </View>
  );
}

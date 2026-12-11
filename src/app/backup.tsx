import { useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import { exportBackup, importBackup } from '@/lib/backup';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';

export default function Backup() {
  const { data, setSettings, replaceAll } = useStore();
  const [msg, setMsg] = useState<string | null>(null);
  const last = data.settings.lastBackupAt;

  const doExport = async () => {
    setMsg('準備中…');
    try {
      const ok = await exportBackup(data, (d, t) => setMsg(`まとめています… ${d}/${t}`));
      if (ok) setSettings({ lastBackupAt: Date.now() });
    } catch (e) {
      Alert.alert('バックアップを作れませんでした', e instanceof Error ? e.message : '');
    } finally {
      setMsg(null);
    }
  };

  const doImport = async () => {
    setMsg('ファイルを選んでください');
    try {
      const next = await importBackup(data, setMsg);
      if (next) {
        replaceAll(next);
        Alert.alert('戻しました', `${next.artworks.length}作品になりました。`);
      }
    } catch (e) {
      Alert.alert('読み込めませんでした', e instanceof Error ? e.message : '');
    } finally {
      setMsg(null);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}>
      <Card>
        <Text style={{ fontSize: 17, fontWeight: '900', color: T.text }}>☁️ 作品をまとめて保存</Text>
        <Text style={{ color: T.sub, lineHeight: 20 }}>
          全作品（画像・声・ことば）を1つのファイルにまとめます。「ファイル」アプリの iCloud Drive や、Google ドライブなどに保存してください。機種変更のときは、新しい iPhone でこのファイルを読み込むと元に戻ります。
        </Text>
        <Text style={{ color: T.sub, fontSize: 12 }}>
          {data.artworks.length}作品・最後のバックアップ：{last ? new Date(last).toLocaleDateString('ja-JP') : 'まだ'}
        </Text>
        <Button title={msg ?? 'バックアップを作る'} disabled={!!msg || !data.artworks.length} onPress={doExport} />
      </Card>
      <Card>
        <Text style={{ fontSize: 17, fontWeight: '900', color: T.text }}>📥 バックアップから戻す</Text>
        <Text style={{ color: T.sub, lineHeight: 20 }}>今ある作品は消えません。同じ作品は上書きし、ない作品を追加します。</Text>
        <Button title="ファイルを選ぶ" kind="secondary" disabled={!!msg} onPress={doImport} />
      </Card>
    </ScrollView>
  );
}

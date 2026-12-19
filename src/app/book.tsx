import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import { Redirect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, Switch, Text, View } from 'react-native';

import { ChildFilter } from '@/components/child-picker';
import { Button, Card, Chip, Empty, Label } from '@/components/ui';
import { sortNewest } from '@/lib/art';
import { bookHtml, yearsWithWorks, type BookPage } from '@/lib/book';
import { APP_NAME } from '@/lib/config';
import { ageLabel, formatJP } from '@/lib/dates';
import { BOOK_MAX } from '@/lib/plus';
import { useStore } from '@/lib/store';
import { T } from '@/lib/theme';
import type { Artwork } from '@/lib/types';

/** Plus：1年分の作品を、表紙つきの作品集（PDF）にまとめる */
export default function Book() {
  const { data } = useStore();
  const [childId, setChildId] = useState<string | undefined>(data.children.length === 1 ? data.children[0].id : undefined);
  const years = useMemo(() => yearsWithWorks(data.artworks.filter((a) => !childId || a.childId === childId).map((a) => a.date)), [data.artworks, childId]);
  const [year, setYear] = useState<string | undefined>(years[0]);
  const [favOnly, setFavOnly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const y = year && years.includes(year) ? year : years[0];
  const works = useMemo(
    () => sortNewest(data.artworks.filter((a) => (!childId || a.childId === childId) && a.date.startsWith(y ?? '') && (!favOnly || a.favorite))).reverse(),
    [data.artworks, childId, y, favOnly],
  );
  const child = data.children.find((c) => c.id === childId);

  if (!data.plus) return <Redirect href="/plus" />;

  const make = async () => {
    if (!works.length || !y) return;
    if (works.length > BOOK_MAX) {
      Alert.alert(`1冊に入るのは${BOOK_MAX}点までです`, '「お気に入りだけ」にするか、お子さまを選んでから作ってください。');
      return;
    }
    setBusy('準備しています…');
    try {
      const pages: BookPage[] = [];
      for (let i = 0; i < works.length; i++) {
        const a: Artwork = works[i];
        setBusy(`作品を読み込んでいます（${i + 1}/${works.length}）`);
        const f = new File(a.photoUri);
        if (!f.exists) continue;
        const kid = data.children.find((c) => c.id === a.childId);
        pages.push({
          img: `data:image/jpeg;base64,${await f.base64()}`,
          title: a.title,
          date: formatJP(a.date),
          age: [childId ? '' : kid?.name, ageLabel(kid?.birthday, a.date)].filter(Boolean).join(' '),
          words: a.words,
        });
      }
      if (!pages.length) throw new Error('no pages');
      setBusy('PDFを作っています…');
      const cover = works.find((a) => a.favorite) ?? works[works.length - 1];
      const coverPage = pages[works.indexOf(cover)] ?? pages[0];
      const html = bookHtml({
        title: `${child ? `${child.name}の` : ''}作品集 ${y}`,
        sub: `${pages.length}作品`,
        cover: coverPage.img,
        pages,
        appName: APP_NAME,
      });
      // A4（72dpi のポイント）
      const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
      setBusy(null);
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: '作品集を送る・保存する' });
    } catch {
      Alert.alert('作品集を作れませんでした', '作品の数を減らして、もう一度お試しください。');
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}>
      <Text style={{ color: T.sub, lineHeight: 20 }}>1年分の作品を、表紙つきの作品集（PDF）にまとめます。1作品が1ページになり、タイトル・日付・年齢・本人のことばが入ります。</Text>
      <ChildFilter value={childId} onChange={setChildId} />
      {!years.length ? (
        <Empty icon="book-outline" art="gallery" title="まだ作品がありません" />
      ) : (
        <>
          <Card>
            <Label>年</Label>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {years.map((x) => (
                <Chip key={x} label={`${x}年`} selected={x === y} onPress={() => setYear(x)} />
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Label>お気に入り（ハート）だけ</Label>
              <Switch value={favOnly} onValueChange={setFavOnly} trackColor={{ true: T.accent }} accessibilityLabel="お気に入りだけ" />
            </View>
            <Text style={{ color: T.text, fontWeight: '800' }}>
              {works.length}作品（表紙をふくめて{works.length ? works.length + 1 : 0}ページ）
            </Text>
            {works.length > BOOK_MAX ? <Text style={{ color: T.danger, fontSize: 12 }}>1冊に入るのは{BOOK_MAX}点までです。お気に入りだけにするか、お子さまを選んでください。</Text> : null}
          </Card>
          <Button title={busy ?? '作品集（PDF）を作る'} icon={busy ? undefined : 'book-outline'} disabled={!!busy || !works.length || works.length > BOOK_MAX || Platform.OS === 'web'} onPress={make} />
          <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>できたPDFは、LINEで送ったり、「ファイル」に保存したり、コンビニのプリントサービスで印刷したりできます。</Text>
        </>
      )}
    </ScrollView>
  );
}

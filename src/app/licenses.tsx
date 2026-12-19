import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Card, Heading } from '@/components/ui';
import { LIBRARIES, LICENSE_TEXTS, OFL_ZEN_MARU_GOTHIC } from '@/lib/licenses-data';
import { F, T } from '@/lib/theme';

/** 書体・アイコン・画像・ライブラリの著作権表示 */
export default function Licenses() {
  const [showOfl, setShowOfl] = useState(false);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}>
      <Card>
        <Heading icon="text-outline">書体</Heading>
        <Item title="Zen Maru Gothic" body="Copyright 2021 The Zen Maru Gothic Project Authors。SIL Open Font License 1.1 で配布されている書体です。" />
        <Pressable accessibilityRole="button" onPress={() => setShowOfl((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ color: T.accent, fontFamily: F.bold, fontSize: 13 }}>{showOfl ? 'ライセンス全文を閉じる' : 'ライセンス全文を見る'}</Text>
          <Icon name={showOfl ? 'chevron-up' : 'chevron-down'} size={14} color={T.accent} />
        </Pressable>
        {showOfl ? <Text style={{ color: T.sub, fontSize: 11, lineHeight: 16 }}>{OFL_ZEN_MARU_GOTHIC}</Text> : null}
      </Card>

      <Card>
        <Heading icon="shapes-outline">アイコン</Heading>
        <Item title="Ionicons" body="Copyright (c) 2015-present Ionic。MIT License。" />
        <Item title="@expo/vector-icons" body="Copyright (c) 2015 Joel Arvidsson, (c) 2020 650 Industries。MIT License。" />
      </Card>

      <Card>
        <Heading icon="image-outline">画像</Heading>
        <Text style={{ color: T.text, lineHeight: 20 }}>
          アプリのアイコン、見本の絵、アプリの中のクレヨンの絵は、えのきろくの開発者がプログラムで描いたものです。
        </Text>
      </Card>

      <Card>
        <Heading icon="code-slash-outline">オープンソースソフトウェア</Heading>
        <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>このアプリは次のソフトウェアを使っています。</Text>
        <Text style={{ color: T.sub, fontSize: 12, lineHeight: 18 }}>名前を押すと、著作権表示とライセンスの全文を見られます。</Text>
        <View style={{ gap: 2 }}>
          {LIBRARIES.map((l) => (
            <Library key={l.name} name={l.name} version={l.version} license={l.license} text={LICENSE_TEXTS[l.text]} />
          ))}
        </View>
      </Card>
    </ScrollView>
  );
}

function Library({ name, version, license, text }: { name: string; version: string; license: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint="ライセンスの全文を開きます"
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <Text style={{ color: T.text, fontSize: 13, flexShrink: 1, flexGrow: 1 }}>
          {name}
          {version ? <Text style={{ color: T.sub, fontSize: 11 }}>{`  ${version}`}</Text> : null}
        </Text>
        <Text style={{ color: T.sub, fontSize: 12 }}>{license}</Text>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} color={T.sub} />
      </Pressable>
      {open ? (
        <Text selectable style={{ color: T.sub, fontSize: 11, lineHeight: 16, paddingBottom: 8 }}>
          {text}
        </Text>
      ) : null}
    </View>
  );
}

function Item({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ color: T.text, fontFamily: F.bold }}>{title}</Text>
      <Text style={{ color: T.sub, fontSize: 13, lineHeight: 19 }}>{body}</Text>
    </View>
  );
}

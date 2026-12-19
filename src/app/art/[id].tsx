import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { canCutout, cutoutOnWhite } from '../../../modules/subject-cutout';
import { Icon, type IconName } from '@/components/icon';
import { Button, ChildBadge } from '@/components/ui';
import { VoicePlayer } from '@/components/voice';
import { kindOf } from '@/lib/art';
import { ageLabel, formatJP } from '@/lib/dates';
import { deleteFileQuietly, keepOriginal, restoreOriginal, storeArtwork } from '@/lib/photos';
import { saveToPhotos, shareImage } from '@/lib/share';
import { useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

export default function ArtDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, toggleFavorite, deleteArtwork, saveArtworks } = useStore();
  // 工作の写真の背景を白くする（プレビューを見てから保存）
  const [white, setWhite] = useState<{ uri: string; width: number; height: number } | 'busy' | undefined>();
  const { width, height } = useWindowDimensions();
  const art = data.artworks.find((a) => a.id === id);
  const child = data.children.find((c) => c.id === art?.childId);

  // 同じ子の作品を日付順に並べ、前後へ移動できるようにする
  const siblings = useMemo(
    () => data.artworks.filter((a) => a.childId === art?.childId).sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1)),
    [data.artworks, art?.childId],
  );
  const idx = siblings.findIndex((a) => a.id === id);
  const prev = idx > 0 ? siblings[idx - 1] : undefined;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : undefined;

  if (!art) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg }}>
        <Text style={{ color: T.sub }}>この作品は削除されました</Text>
      </View>
    );
  }

  const ratio = art.width && art.height ? art.height / art.width : 0.75;
  const imgW = width - 32;
  const imgH = Math.min(imgW * ratio, height * 0.6);
  const age = ageLabel(child?.birthday, art.date);
  const kind = kindOf(art.kind);

  const remove = () =>
    Alert.alert('この作品を削除しますか？', '元に戻せません。', [
      { text: 'やめる', style: 'cancel' },
      {
        text: '削除する',
        style: 'destructive',
        onPress: () => {
          router.back();
          deleteArtwork(art.id);
        },
      },
    ]);

  const makeWhite = async () => {
    setWhite('busy');
    try {
      // 2回目以降も元の写真から切り抜く（白くした写真をさらに加工して画質が落ちないように）
      setWhite(await cutoutOnWhite(art.originalUri ?? art.photoUri));
    } catch (e) {
      setWhite(undefined);
      Alert.alert('背景を白くできませんでした', e instanceof Error ? e.message : '');
    }
  };

  const saveWhite = async () => {
    if (!white || white === 'busy') return;
    const tmp = white.uri;
    setWhite('busy');
    try {
      // 元の写真は別に取っておき、あとで「元の写真に戻す」で戻せるようにする
      const originalUri = art.originalUri ?? keepOriginal(art.photoUri);
      const stored = await storeArtwork(art.id, tmp, `${art.id}-w${Date.now().toString(36)}`);
      const old = art;
      saveArtworks([{ ...art, ...stored, originalUri }]);
      deleteFileQuietly(old.photoUri);
      deleteFileQuietly(old.thumbUri);
      deleteFileQuietly(old.widgetUri);
      setWhite(undefined);
    } catch (e) {
      setWhite(undefined);
      Alert.alert('保存できませんでした', e instanceof Error ? e.message : '');
    } finally {
      deleteFileQuietly(tmp);
    }
  };

  const restore = () => {
    const originalUri = art.originalUri;
    if (!originalUri) return;
    Alert.alert('元の写真に戻しますか？', '背景を白くする前の写真に戻します。', [
      { text: 'やめる', style: 'cancel' },
      {
        text: '元に戻す',
        onPress: async () => {
          setWhite('busy');
          try {
            const stored = await restoreOriginal(originalUri, `${art.id}-o${Date.now().toString(36)}`);
            const old = art;
            saveArtworks([{ ...art, ...stored, originalUri: undefined }]);
            deleteFileQuietly(old.photoUri);
            deleteFileQuietly(old.thumbUri);
            deleteFileQuietly(old.widgetUri);
            deleteFileQuietly(originalUri);
          } catch (e) {
            Alert.alert('元に戻せませんでした', e instanceof Error ? e.message : '');
          } finally {
            setWhite(undefined);
          }
        },
      },
    ]);
  };

  const closeWhite = () => {
    if (white && white !== 'busy') deleteFileQuietly(white.uri);
    setWhite(undefined);
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: art.title || 'むだい',
          headerRight: () => (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/art/edit', params: { id: art.id } })} hitSlop={10}>
              <Text style={{ color: T.accent, fontFamily: F.bold, fontSize: 16 }}>編集</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView style={{ flex: 1, backgroundColor: T.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 60 }}>
        <ScrollView
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          style={{ width: imgW, height: imgH, backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: T.line }}>
          <Image source={{ uri: art.photoUri }} style={{ width: imgW, height: imgH }} contentFit="contain" accessibilityLabel={art.title || '作品'} />
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Nav label="まえ" dir="back" disabled={!prev} onPress={() => prev && router.replace(`/art/${prev.id}`)} />
          <Text style={{ color: T.sub, fontSize: 12, alignSelf: 'center' }}>
            {idx + 1} / {siblings.length}
          </Text>
          <Nav label="つぎ" dir="forward" disabled={!next} onPress={() => next && router.replace(`/art/${next.id}`)} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <ChildBadge child={child} size={44} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontFamily: F.black, color: T.text }}>{art.title || 'むだい'}</Text>
            <Text style={{ color: T.sub }}>
              {child?.name}
              {age ? `・${age}` : ''}・{formatJP(art.date)}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={art.favorite ? 'お気に入りをはずす' : 'お気に入り'} onPress={() => toggleFavorite(art.id)} hitSlop={10}>
            <Icon name={art.favorite ? 'heart' : 'heart-outline'} size={30} color={art.favorite ? T.heart : '#D8CFC2'} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name={kind.icon} size={14} color={T.sub} />
          <Text style={{ color: T.sub, fontSize: 12 }}>{kind.label}</Text>
        </View>

        {art.words ? (
          <View style={{ backgroundColor: '#FFF', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: T.line, gap: 4 }}>
            <Text style={{ color: T.sub, fontSize: 12, fontWeight: '700' }}>本人のことば</Text>
            <Text style={{ fontSize: 16, lineHeight: 24, color: T.text }}>「{art.words}」</Text>
          </View>
        ) : null}
        {art.voiceUri ? (
          <View style={{ backgroundColor: '#FFF', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: T.line }}>
            <VoicePlayer uri={art.voiceUri} sec={art.voiceSec} />
          </View>
        ) : null}
        {art.note ? <Text style={{ color: T.text, lineHeight: 21 }}>{art.note}</Text> : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Action label="共有" icon="share-outline" onPress={() => shareImage(art.photoUri)} />
          <Action label="写真に保存" icon="download-outline" onPress={() => saveToPhotos(art.photoUri)} />
          <Action label="くらべる" icon="git-compare-outline" onPress={() => router.push({ pathname: '/compare', params: { a: art.id } })} />
          <Action label="削除" icon="trash-outline" onPress={remove} />
        </View>
        {art.kind === 'craft' && canCutout() ? (
          <Button title={white === 'busy' ? '背景を白くしています…' : '背景を白くする'} icon="color-wand-outline" kind="secondary" disabled={white === 'busy'} onPress={makeWhite} />
        ) : null}
        {art.originalUri ? <Button title="元の写真に戻す" icon="arrow-undo-outline" kind="ghost" disabled={white === 'busy'} onPress={restore} /> : null}
      </ScrollView>
      <Modal visible={!!white && white !== 'busy'} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeWhite}>
        {white && white !== 'busy' ? (
          <View style={{ flex: 1, backgroundColor: T.bg, padding: 16, gap: 14 }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.black, fontSize: 18, color: T.text, textAlign: 'center', marginTop: 8 }}>
              背景を白くしました
            </Text>
            <View style={{ flex: 1, backgroundColor: '#FFF', borderRadius: 16, borderWidth: 1, borderColor: T.line, padding: 8 }}>
              <Image source={{ uri: white.uri }} style={{ flex: 1 }} contentFit="contain" accessibilityLabel="背景を白くした作品" />
            </View>
            <Text style={{ color: T.sub, fontSize: 12, textAlign: 'center' }}>保存すると、この作品の写真がこちらに置きかわります。元の写真は残るので、あとで戻せます。</Text>
            <Button title="この写真にする" icon="checkmark" onPress={saveWhite} />
            <Button title="やめる" kind="ghost" onPress={closeWhite} />
          </View>
        ) : null}
      </Modal>
      {white === 'busy' ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00000022' }}>
          <ActivityIndicator size="large" color={T.accent} />
        </View>
      ) : null}
    </>
  );
}

function Nav({ label, dir, disabled, onPress }: { label: string; dir: 'back' | 'forward'; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={{ opacity: disabled ? 0.25 : 1, padding: 6, flexDirection: dir === 'back' ? 'row' : 'row-reverse', alignItems: 'center', gap: 2 }}>
      <Icon name={dir === 'back' ? 'chevron-back' : 'chevron-forward'} size={16} color={T.accent} />
      <Text style={{ color: T.accent, fontFamily: F.bold }}>{label}</Text>
    </Pressable>
  );
}

function Action({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flexGrow: 1, minWidth: '22%', alignItems: 'center', gap: 4, backgroundColor: '#FFF', borderRadius: 14, paddingVertical: 12, borderWidth: 1, borderColor: T.line, opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={22} color={T.accent} />
      <Text style={{ fontSize: 12, fontWeight: '700', color: T.text }}>{label}</Text>
    </Pressable>
  );
}

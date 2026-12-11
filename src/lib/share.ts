import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

export async function shareImage(uri: string) {
  try {
    if (!(await Sharing.isAvailableAsync())) return;
    await Sharing.shareAsync(uri, { mimeType: uri.endsWith('.png') ? 'image/png' : 'image/jpeg', UTI: uri.endsWith('.png') ? 'public.png' : 'public.jpeg' });
  } catch {
    // キャンセル
  }
}

/** 写真アプリへ保存（「追加のみ」の許可。ライブラリ全体の閲覧は求めない） */
export async function saveToPhotos(uri: string): Promise<boolean> {
  try {
    const perm = await MediaLibrary.requestPermissionsAsync(true);
    if (!perm.granted) {
      Alert.alert('写真に保存できません', '設定アプリ → このアプリ → 写真 で「追加のみ」を許可してください。');
      return false;
    }
    await MediaLibrary.Asset.create(uri);
    Alert.alert('写真に保存しました');
    return true;
  } catch {
    Alert.alert('保存に失敗しました', 'もう一度お試しください。');
    return false;
  }
}

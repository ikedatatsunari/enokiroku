// 使う太さだけを読み込む（1つ約3.7MB。全部入れるとアプリが重くなる）
import { ZenMaruGothic_700Bold } from '@expo-google-fonts/zen-maru-gothic/700Bold';
import { ZenMaruGothic_900Black } from '@expo-google-fonts/zen-maru-gothic/900Black';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { IconBadge } from '@/components/icon';
import { PlusSync } from '@/lib/iap';
import { useNotificationRouting } from '@/lib/notification-routing';
import { StoreProvider, useStore } from '@/lib/store';
import { F, T } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

function Root() {
  const { ready: storeReady } = useStore();
  // 丸ゴシックとアイコンの書体を読み込み終えてから画面を出す（失敗してもシステム書体で続ける）
  const [fontsLoaded, fontError] = useFonts({
    ZenMaruGothic_700Bold,
    ZenMaruGothic_900Black,
    ...Ionicons.font,
  });
  const ready = storeReady && (fontsLoaded || !!fontError);
  useNotificationRouting();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  return (
    <>
      <StatusBar style="dark" />
      {ready ? <PlusSync /> : null}
      <Stack
        screenOptions={{
          headerTintColor: T.accent,
          headerTitleStyle: { color: T.text, fontFamily: F.bold },
          headerStyle: { backgroundColor: T.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: T.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="add" options={{ title: '作品を残す', presentation: 'modal' }} />
        <Stack.Screen name="art/[id]" options={{ title: '' }} />
        <Stack.Screen name="art/edit" options={{ title: '作品の情報', presentation: 'modal' }} />
        <Stack.Screen name="child/edit" options={{ title: 'お子さま', presentation: 'modal' }} />
        <Stack.Screen name="summary" options={{ title: '月のまとめ' }} />
        <Stack.Screen name="compare" options={{ title: 'くらべる' }} />
        <Stack.Screen name="onthisday" options={{ title: '〇年前の今日' }} />
        <Stack.Screen name="backup" options={{ title: 'バックアップ' }} />
        <Stack.Screen name="plus" options={{ title: '', presentation: 'modal' }} />
        <Stack.Screen name="book" options={{ title: '作品集（PDF）' }} />
        <Stack.Screen name="licenses" options={{ title: 'ライセンス・素材' }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StoreProvider>
        <Root />
      </StoreProvider>
    </GestureHandlerRootView>
  );
}

// 予期しないエラーで真っ白にならないよう、やり直し画面を出す（データは端末に残る）
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <IconBadge name="refresh" size={64} />
      <Text style={{ fontSize: 18, fontWeight: '800', color: T.text }}>うまく表示できませんでした</Text>
      <Text style={{ color: T.sub, textAlign: 'center' }}>残した作品は消えていません。もう一度お試しください。</Text>
      <Text style={{ color: T.sub, fontSize: 11 }} numberOfLines={2}>
        {error.message}
      </Text>
      <Pressable accessibilityRole="button" onPress={retry} style={{ backgroundColor: T.accent, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '700' }}>やり直す</Text>
      </Pressable>
    </View>
  );
}

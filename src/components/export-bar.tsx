import type { ComponentRef, RefObject } from 'react';
import { useState } from 'react';
import { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { Button } from '@/components/ui';
import { saveToPhotos, shareImage } from '@/lib/share';

/** 画像として書き出して共有（LINEなど）／写真に保存 */
export function ExportBar({ target, width, height, shareLabel = 'LINEなどで送る' }: { target: RefObject<ComponentRef<typeof View> | null>; width: number; height: number; shareLabel?: string }) {
  const [busy, setBusy] = useState(false);
  const capture = () => captureRef(target, { format: 'jpg', quality: 0.92, width, height, result: 'tmpfile' });
  const run = async (fn: (uri: string) => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn(await capture());
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <Button title={shareLabel} icon="paper-plane-outline" disabled={busy} onPress={() => run(shareImage)} />
      <Button title="写真に保存" kind="secondary" disabled={busy} onPress={() => run(saveToPhotos)} />
    </View>
  );
}

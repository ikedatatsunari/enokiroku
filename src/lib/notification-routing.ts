import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

/** 通知をタップしたら、その通知の画面（月まとめ・〇年前の今日）を開く */
export function useNotificationRouting() {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = (last?.notification.request.content.data as { url?: string } | undefined)?.url;
    if (url) router.push(url as never);
  }, [last]);
}

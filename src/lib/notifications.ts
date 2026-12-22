import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { latestOnly } from './latest-only';
import { planNotifications } from './notify-plan';
import type { AppData } from './types';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

let last = '';

/**
 * 予約を全部作り直す（許可がなければ何もしない）。
 * 作品の保存が続くと何度も呼ばれるので、1本ずつ順に走らせ、途中の呼び出しは最新の1回にまとめる
 * （重ねて走ると、取り消しと予約が入り混じって同じ通知が二重に残るため）。
 */
export const rescheduleNotifications = latestOnly(async (data: AppData) => {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  const plan = planNotifications(data, new Date());
  const sig = JSON.stringify(plan.map((p) => [p.at.getTime(), p.title]));
  if (sig === last) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: p.data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
    });
  }
  // 全部予約できてから覚える（途中で失敗したら、次の呼び出しでやり直す）
  last = sig;
});

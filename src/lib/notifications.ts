import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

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

/** 予約を全部作り直す（許可がなければ何もしない） */
export async function rescheduleNotifications(data: AppData) {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  const plan = planNotifications(data, new Date());
  const sig = JSON.stringify(plan.map((p) => [p.at.getTime(), p.title]));
  if (sig === last) return;
  last = sig;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: p.data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
    });
  }
}

import type { AppData } from '../src/lib/types.ts';

export const EMPTY_FOR_TEST: AppData = {
  version: 1,
  children: [],
  artworks: [],
  settings: { widgetMode: 'shuffle', monthlyReminder: true, onThisDayReminder: true },
};

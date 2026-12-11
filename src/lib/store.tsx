import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { demoData } from './demo';
import { rescheduleNotifications } from './notifications';
import { deleteFileQuietly, resolveUri } from './photos';
import type { AppData, Artwork, Child, Settings } from './types';
import { syncWidget } from './widget-sync';

const KEY = 'kodomonoe/data/v1';
export const EMPTY: AppData = {
  version: 1,
  children: [],
  artworks: [],
  settings: { widgetMode: 'shuffle', monthlyReminder: true, onThisDayReminder: true },
};

/** 現在時刻（ミリ秒） */
export const stamp = () => Date.now();

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** 保存データを読み込み、足りない項目を補い、画像の場所を今の端末のパスに合わせる */
export function normalize(raw: Partial<AppData>): AppData {
  return {
    ...EMPTY,
    ...raw,
    settings: { ...EMPTY.settings, ...raw.settings },
    children: raw.children ?? [],
    artworks: (raw.artworks ?? []).map((a) => ({
      ...a,
      photoUri: resolveUri(a.photoUri) ?? a.photoUri,
      thumbUri: resolveUri(a.thumbUri) ?? a.thumbUri,
      voiceUri: resolveUri(a.voiceUri),
    })),
  };
}

type Store = {
  ready: boolean;
  data: AppData;
  saveChild: (c: Child) => void;
  deleteChild: (id: string) => void;
  saveArtworks: (list: Artwork[]) => void;
  deleteArtwork: (id: string) => void;
  toggleFavorite: (id: string) => void;
  setSettings: (p: Partial<Settings>) => void;
  replaceAll: (d: AppData) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (Platform.OS === 'web' && typeof location !== 'undefined' && location.search.includes('demo')) {
          setData(demoData());
          return;
        }
        if (raw) setData(normalize(JSON.parse(raw)));
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  // 変更のたびに保存し、通知とウィジェットを作り直す
  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
    rescheduleNotifications(data).catch(() => {});
    try {
      syncWidget(data);
    } catch {
      // ウィジェット未対応環境（Web 等）
    }
  }, [data]);

  const saveChild = useCallback((c: Child) => {
    setData((d) => {
      const exists = d.children.some((x) => x.id === c.id);
      return { ...d, children: exists ? d.children.map((x) => (x.id === c.id ? c : x)) : [...d.children, c] };
    });
  }, []);

  const deleteChild = useCallback((id: string) => {
    setData((d) => {
      for (const a of d.artworks.filter((x) => x.childId === id)) {
        deleteFileQuietly(a.photoUri);
        deleteFileQuietly(a.thumbUri);
        deleteFileQuietly(a.widgetUri);
        deleteFileQuietly(a.voiceUri);
      }
      return {
        ...d,
        children: d.children.filter((x) => x.id !== id),
        artworks: d.artworks.filter((x) => x.childId !== id),
        settings: d.settings.widgetChildId === id ? { ...d.settings, widgetChildId: undefined } : d.settings,
      };
    });
  }, []);

  const saveArtworks = useCallback((list: Artwork[]) => {
    setData((d) => {
      const ids = new Set(list.map((x) => x.id));
      return { ...d, artworks: [...d.artworks.filter((x) => !ids.has(x.id)), ...list] };
    });
  }, []);

  const deleteArtwork = useCallback((id: string) => {
    setData((d) => {
      const a = d.artworks.find((x) => x.id === id);
      deleteFileQuietly(a?.photoUri);
      deleteFileQuietly(a?.thumbUri);
      deleteFileQuietly(a?.widgetUri);
      deleteFileQuietly(a?.voiceUri);
      return { ...d, artworks: d.artworks.filter((x) => x.id !== id) };
    });
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setData((d) => ({ ...d, artworks: d.artworks.map((x) => (x.id === id ? { ...x, favorite: !x.favorite } : x)) }));
  }, []);

  const setSettings = useCallback((p: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...p } }));
  }, []);

  const replaceAll = useCallback((d: AppData) => setData(normalize(d)), []);

  const value = useMemo(
    () => ({ ready, data, saveChild, deleteChild, saveArtworks, deleteArtwork, toggleFavorite, setSettings, replaceAll }),
    [ready, data, saveChild, deleteChild, saveArtworks, deleteArtwork, toggleFavorite, setSettings, replaceAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider missing');
  return v;
}

export function useChild(id: string | undefined) {
  const { data } = useStore();
  return data.children.find((c) => c.id === id);
}

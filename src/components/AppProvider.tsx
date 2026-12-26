'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, type AppSettings, type UiLanguage } from '@/lib/types';

interface AppContextValue {
  settings: AppSettings;
  lang: UiLanguage;
  setLang: (lang: UiLanguage) => void;
  refreshSettings: () => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  loaded: boolean;
}

const AppContext = createContext<AppContextValue>({
  settings: DEFAULT_SETTINGS,
  lang: 'hi',
  setLang: () => {},
  refreshSettings: async () => {},
  updateSettings: async () => {},
  loaded: false,
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
      }
    } catch {
      // keep defaults if offline boot hiccup
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const updateSettings = useCallback(async (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partial),
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
      }
    } catch {
      // ignore
    }
  }, []);

  const setLang = useCallback(
    (newLang: UiLanguage) => {
      updateSettings({ uiLanguage: newLang });
    },
    [updateSettings]
  );

  return (
    <AppContext.Provider
      value={{
        settings,
        lang: settings.uiLanguage,
        setLang,
        refreshSettings,
        updateSettings,
        loaded,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}

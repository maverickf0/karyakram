import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { settings } from '@/db/schema';
import { DEFAULT_SETTINGS, type AppSettings } from './types';

export function getAppSettings(): AppSettings {
  const db = getDb();
  const rows = db.select().from(settings).all();
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const merged: AppSettings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof AppSettings>) {
    const raw = map.get(key);
    if (raw === undefined) continue;
    try {
      (merged as unknown as Record<string, unknown>)[key] = JSON.parse(raw);
    } catch {
      (merged as unknown as Record<string, unknown>)[key] = raw;
    }
  }
  return merged;
}

export function updateAppSettings(partial: Partial<AppSettings>): AppSettings {
  const db = getDb();
  const entries = Object.entries(partial).filter(([k]) => k in DEFAULT_SETTINGS);
  for (const [key, value] of entries) {
    const serialized = JSON.stringify(value);
    const existing = db.select().from(settings).where(eq(settings.key, key)).get();
    if (existing) {
      db.update(settings).set({ value: serialized }).where(eq(settings.key, key)).run();
    } else {
      db.insert(settings).values({ key, value: serialized }).run();
    }
  }
  return getAppSettings();
}

export function touchLastUpdated(): void {
  updateAppSettings({ lastUpdatedAt: new Date().toISOString() });
}

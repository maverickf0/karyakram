import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import * as schema from './schema';

export const DATA_DIR = process.env.KARYAKRAM_DATA_DIR
  ? path.resolve(process.env.KARYAKRAM_DATA_DIR)
  : path.join(process.cwd(), 'data');
export const DB_PATH = path.join(DATA_DIR, 'karyakram-suchi.db');
export const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
export const LIST_SNAPSHOTS_DIR = path.join(BACKUPS_DIR, 'lists');

function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  fs.mkdirSync(LIST_SNAPSHOTS_DIR, { recursive: true });
}

const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER,
  name_hi TEXT NOT NULL,
  name_en TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'town',
  aliases TEXT NOT NULL DEFAULT '[]',
  latitude REAL,
  longitude REAL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS program_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name_hi TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_hinglish TEXT NOT NULL,
  color_hex TEXT NOT NULL DEFAULT '#3B82F6',
  sort_order INTEGER NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program_type_id INTEGER REFERENCES program_types(id) ON DELETE SET NULL,
  location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE RESTRICT,
  city_group_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
  title_hi TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  host_prefix TEXT NOT NULL DEFAULT '',
  host_name_hi TEXT NOT NULL DEFAULT '',
  host_name_en TEXT NOT NULL DEFAULT '',
  host_role TEXT NOT NULL DEFAULT '',
  contact_person TEXT NOT NULL DEFAULT '',
  phone_numbers TEXT NOT NULL DEFAULT '[]',
  venue_hi TEXT NOT NULL DEFAULT '',
  venue_en TEXT NOT NULL DEFAULT '',
  address_detail TEXT NOT NULL DEFAULT '',
  ward_no TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  start_time TEXT NOT NULL DEFAULT '',
  end_time TEXT NOT NULL DEFAULT '',
  time_mode TEXT NOT NULL DEFAULT 'unspecified',
  time_note_hi TEXT NOT NULL DEFAULT '',
  time_note_en TEXT NOT NULL DEFAULT '',
  is_highlighted INTEGER NOT NULL DEFAULT 0,
  priority TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'pending',
  delegated_to TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  search_blob TEXT NOT NULL DEFAULT '',
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS location_distances (
  from_location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  to_location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  distance_km REAL NOT NULL,
  duration_min INTEGER,
  source TEXT NOT NULL DEFAULT 'manual',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (from_location_id, to_location_id)
);

CREATE TABLE IF NOT EXISTS list_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope_key TEXT NOT NULL,
  label TEXT NOT NULL,
  trigger TEXT NOT NULL DEFAULT 'manual',
  item_count INTEGER NOT NULL DEFAULT 0,
  file_path TEXT NOT NULL,
  date_from TEXT NOT NULL DEFAULT '',
  date_to TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mobile_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_note_id TEXT NOT NULL UNIQUE,
  device_label TEXT NOT NULL DEFAULT 'PA Phone',
  raw_text TEXT NOT NULL DEFAULT '',
  title_hi TEXT NOT NULL DEFAULT '',
  host_name_hi TEXT NOT NULL DEFAULT '',
  venue_hi TEXT NOT NULL DEFAULT '',
  location_text TEXT NOT NULL DEFAULT '',
  matched_location_id INTEGER,
  phone_numbers TEXT NOT NULL DEFAULT '[]',
  event_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  start_time TEXT NOT NULL DEFAULT '',
  end_time TEXT NOT NULL DEFAULT '',
  time_mode TEXT NOT NULL DEFAULT 'unspecified',
  is_highlighted INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_review',
  linked_program_id INTEGER,
  created_on_phone_at TEXT NOT NULL,
  received_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_programs_dates ON programs(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_programs_location ON programs(location_id);
CREATE INDEX IF NOT EXISTS idx_programs_archived ON programs(is_archived);
CREATE INDEX IF NOT EXISTS idx_snapshots_created ON list_snapshots(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mobile_notes_status ON mobile_notes(status);
`;

declare global {
  // eslint-disable-next-line no-var
  var __karyakramSqlite: Database.Database | undefined;
  // eslint-disable-next-line no-var
  var __karyakramDb: ReturnType<typeof drizzle<typeof schema>> | undefined;
}

export function getSqlite(): Database.Database {
  if (!global.__karyakramSqlite) {
    ensureDirectories();
    const sqlite = new Database(DB_PATH);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    sqlite.exec(CREATE_TABLES_SQL);
    global.__karyakramSqlite = sqlite;
  }
  return global.__karyakramSqlite;
}

export function getDb() {
  if (!global.__karyakramDb) {
    global.__karyakramDb = drizzle(getSqlite(), { schema });
  }
  return global.__karyakramDb;
}

export function closeSqlite() {
  if (global.__karyakramSqlite) {
    global.__karyakramSqlite.close();
    global.__karyakramSqlite = undefined;
    global.__karyakramDb = undefined;
  }
}

export function resetSqliteConnection() {
  closeSqlite();
  return getDb();
}

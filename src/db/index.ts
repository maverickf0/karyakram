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

CREATE TABLE IF NOT EXISTS venues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  location_id INTEGER NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  name_hi TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  name_hinglish TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_venues_location ON venues(location_id);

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

const STARTER_PROGRAM_TYPES = [
  { nameHi: 'लड़के की शादी (वर की शादी)', nameEn: 'Groom Wedding', nameHinglish: 'ladke ki shaadi shadi var marriage', colorHex: '#DB2777', sortOrder: 1 },
  { nameHi: 'लड़की की शादी (वधू की शादी)', nameEn: 'Bride Wedding', nameHinglish: 'ladki ki shaadi shadi vadhu marriage', colorHex: '#EC4899', sortOrder: 2 },
  { nameHi: 'श्रीमद् भागवत कथा', nameEn: 'Shrimad Bhagwat Katha', nameHinglish: 'bhagwat katha shrimad', colorHex: '#D97706', sortOrder: 3 },
  { nameHi: 'शिव महापुराण कथा', nameEn: 'Shiv Mahapuran Katha', nameHinglish: 'shiv mahapuran katha', colorHex: '#EA580C', sortOrder: 4 },
  { nameHi: 'रसोई / शोक सभा', nameEn: 'Rasoi / Condolence', nameHinglish: 'rasoi shok sabha terahvin', colorHex: '#64748B', sortOrder: 5 },
  { nameHi: 'भण्डारा', nameEn: 'Bhandara', nameHinglish: 'bhandara prasad langar', colorHex: '#16A34A', sortOrder: 6 },
  { nameHi: 'महोत्सव / खेल', nameEn: 'Festival / Sports', nameHinglish: 'mahotsav khel cricket tournament', colorHex: '#2563EB', sortOrder: 7 },
  { nameHi: 'बैठक / मीटिंग', nameEn: 'Meeting', nameHinglish: 'baithak meeting sabha', colorHex: '#0F766E', sortOrder: 8 },
  { nameHi: 'गृह प्रवेश / भूमि पूजन', nameEn: 'Griha Pravesh / Bhoomi Pujan', nameHinglish: 'griha pravesh bhoomi pujan pooja', colorHex: '#9333EA', sortOrder: 9 },
  { nameHi: 'अन्य कार्यक्रम', nameEn: 'Other Program', nameHinglish: 'anya other', colorHex: '#475569', sortOrder: 10 },
];

const STARTER_MP_LOCATIONS = [
  { nameHi: 'नर्मदापुरम', nameEn: 'Narmadapuram', type: 'city', aliases: ['Narmadapuram', 'Hoshangabad', 'होशंगाबाद'], sortOrder: 10 },
  { nameHi: 'इटारसी', nameEn: 'Itarsi', type: 'city', aliases: ['Itarsi', 'Etarsi'], sortOrder: 20 },
  { nameHi: 'माखननगर', nameEn: 'Makhan Nagar', type: 'town', aliases: ['Makhan Nagar', 'Makhannagar', 'Babai', 'Barbi', 'बाबई'], sortOrder: 30 },
  { nameHi: 'सोहागपुर', nameEn: 'Sohagpur', type: 'town', aliases: ['Sohagpur', 'Suhagpur'], sortOrder: 40 },
  { nameHi: 'पिपरिया', nameEn: 'Pipariya', type: 'town', aliases: ['Pipariya', 'Piparia'], sortOrder: 50 },
  { nameHi: 'बनखेड़ी', nameEn: 'Bankhedi', type: 'town', aliases: ['Bankhedi'], sortOrder: 60 },
  { nameHi: 'पचमढ़ी', nameEn: 'Pachmarhi', type: 'town', aliases: ['Pachmarhi', 'Pachmari'], sortOrder: 70 },
  { nameHi: 'सिवनी मालवा', nameEn: 'Seoni Malwa', type: 'town', aliases: ['Seoni Malwa', 'Banapura', 'बानापुरा'], sortOrder: 80 },
  { nameHi: 'भोपाल', nameEn: 'Bhopal', type: 'city', aliases: ['Bhopal'], sortOrder: 90 },
];

function ensureStarterData(sqlite: Database.Database) {
  const locCount = (sqlite.prepare('SELECT COUNT(*) as c FROM locations').get() as { c: number }).c;
  if (locCount === 0) {
    const insertLoc = sqlite.prepare(
      'INSERT INTO locations (parent_id, name_hi, name_en, type, aliases, latitude, longitude, sort_order, is_active) VALUES (NULL, ?, ?, ?, ?, NULL, NULL, ?, 1)'
    );
    const txLoc = sqlite.transaction(() => {
      for (const l of STARTER_MP_LOCATIONS) {
        insertLoc.run(l.nameHi, l.nameEn, l.type, JSON.stringify(l.aliases), l.sortOrder);
      }
    });
    txLoc();
  }

  const typeCount = (sqlite.prepare('SELECT COUNT(*) as c FROM program_types').get() as { c: number }).c;
  if (typeCount === 0) {
    const insertType = sqlite.prepare(
      'INSERT INTO program_types (name_hi, name_en, name_hinglish, color_hex, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    const txType = sqlite.transaction(() => {
      for (const pt of STARTER_PROGRAM_TYPES) {
        insertType.run(pt.nameHi, pt.nameEn, pt.nameHinglish, pt.colorHex, pt.sortOrder);
      }
    });
    txType();
  } else {
    // Ensure shaadi templates exist nicely even on existing DBs
    const hasLadki = (
      sqlite
        .prepare("SELECT COUNT(*) as c FROM program_types WHERE name_hi LIKE '%लड़की%'")
        .get() as { c: number }
    ).c;
    const hasLadke = (
      sqlite
        .prepare("SELECT COUNT(*) as c FROM program_types WHERE name_hi LIKE '%लड़के%'")
        .get() as { c: number }
    ).c;
    const ins = sqlite.prepare(
      'INSERT INTO program_types (name_hi, name_en, name_hinglish, color_hex, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    if (hasLadke === 0) {
      ins.run('लड़के की शादी (वर की शादी)', 'Groom Wedding', 'ladke ki shaadi shadi var marriage', '#DB2777', 1);
    }
    if (hasLadki === 0) {
      ins.run('लड़की की शादी (वधू की शादी)', 'Bride Wedding', 'ladki ki shaadi shadi vadhu marriage', '#EC4899', 2);
    }
  }
}

export function getSqlite(): Database.Database {
  if (!global.__karyakramSqlite) {
    ensureDirectories();
    const sqlite = new Database(DB_PATH);
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    sqlite.exec(CREATE_TABLES_SQL);
    ensureStarterData(sqlite);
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

import fs from 'node:fs';
import path from 'node:path';
import { desc, eq } from 'drizzle-orm';
import {
  BACKUPS_DIR,
  DB_PATH,
  LIST_SNAPSHOTS_DIR,
  getDb,
  getSqlite,
  resetSqliteConnection,
} from '@/db';
import { listSnapshots, locations, programTypes, programs } from '@/db/schema';
import type { DbBackupFileDTO, ProgramDTO, SnapshotDTO } from './types';

export const MAX_LIST_SNAPSHOTS = 1;
export const MAX_DB_BACKUPS = 1;
export const WEEKLY_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

export const WEEKLY_DB_BACKUP_FILE = 'full_history_backup.sqlite';

const OLD_LEGACY_BACKUP_FILES = [
  'db_prev_1.sqlite',
  'db_prev_2.sqlite',
  'pre_restore_safety.sqlite',
  'weekly_backup.sqlite',
];

export interface SnapshotPayload {
  meta: {
    label: string;
    scopeKey: string;
    trigger: SnapshotDTO['trigger'];
    dateFrom: string;
    dateTo: string;
    createdAt: string;
  };
  locations: Array<typeof locations.$inferSelect>;
  programTypes: Array<typeof programTypes.$inferSelect>;
  programs: Array<typeof programs.$inferSelect>;
}

function ensureDirs() {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  fs.mkdirSync(LIST_SNAPSHOTS_DIR, { recursive: true });
}

function removeLegacyBackupFiles() {
  for (const name of OLD_LEGACY_BACKUP_FILES) {
    const full = path.join(BACKUPS_DIR, name);
    if (fs.existsSync(full)) {
      try {
        fs.unlinkSync(full);
      } catch {
        // ignore locked files
      }
    }
  }
}

export async function rotateDatabaseBackup(): Promise<DbBackupFileDTO[]> {
  ensureDirs();
  const weeklyPath = path.join(BACKUPS_DIR, WEEKLY_DB_BACKUP_FILE);

  // Overwrite single weekly backup copy safely via SQLite backup API
  if (fs.existsSync(DB_PATH)) {
    const sqlite = getSqlite();
    await sqlite.backup(weeklyPath);
  }

  // Delete any old legacy copies so only 1 backup remains
  removeLegacyBackupFiles();

  return getDbBackupFiles();
}

export function getDbBackupFiles(): DbBackupFileDTO[] {
  ensureDirs();
  const full = path.join(BACKUPS_DIR, WEEKLY_DB_BACKUP_FILE);
  if (!fs.existsSync(full)) {
    return [
      {
        slot: 1,
        fileName: WEEKLY_DB_BACKUP_FILE,
        exists: false,
        sizeBytes: 0,
        updatedAt: null,
      },
    ];
  }
  const st = fs.statSync(full);
  return [
    {
      slot: 1,
      fileName: WEEKLY_DB_BACKUP_FILE,
      exists: true,
      sizeBytes: st.size,
      updatedAt: st.mtime.toISOString(),
    },
  ];
}

export async function ensureWeeklyBackupIfDue(): Promise<{ refreshed: boolean }> {
  ensureDirs();
  removeLegacyBackupFiles();
  pruneOldListSnapshots(MAX_LIST_SNAPSHOTS);

  const weeklyPath = path.join(BACKUPS_DIR, WEEKLY_DB_BACKUP_FILE);
  let isDue = !fs.existsSync(weeklyPath);
  if (!isDue) {
    const ageMs = Date.now() - fs.statSync(weeklyPath).mtime.getTime();
    if (ageMs >= WEEKLY_INTERVAL_MS) isDue = true;
  }

  if (isDue) {
    await rotateDatabaseBackup();
    await createListSnapshot({
      label: `पूरे इतिहास का बैकअप (${new Date().toLocaleDateString('en-IN')})`,
      scopeKey: 'full_history',
      trigger: 'manual',
    });
    return { refreshed: true };
  }

  return { refreshed: false };
}

export async function restoreDatabaseFromSlot(slot: 1 | 2): Promise<void> {
  ensureDirs();
  if (slot !== 1) throw new Error('Only weekly backup slot 1 is available');
  const backupFile = path.join(BACKUPS_DIR, WEEKLY_DB_BACKUP_FILE);
  if (!fs.existsSync(backupFile)) {
    throw new Error(`Backup file ${WEEKLY_DB_BACKUP_FILE} does not exist`);
  }

  const { closeSqlite } = await import('@/db');
  closeSqlite();
  fs.copyFileSync(backupFile, DB_PATH);
  for (const ext of ['-wal', '-shm']) {
    if (fs.existsSync(DB_PATH + ext)) {
      fs.unlinkSync(DB_PATH + ext);
    }
  }
  resetSqliteConnection();
}

export async function createListSnapshot(params: {
  label: string;
  scopeKey?: string;
  trigger: SnapshotDTO['trigger'];
  dateFrom?: string;
  dateTo?: string;
}): Promise<SnapshotDTO> {
  ensureDirs();
  const db = getDb();
  const createdAt = new Date().toISOString();
  const scopeKey = params.scopeKey ?? 'full_history';
  const dateFrom = params.dateFrom ?? '';
  const dateTo = params.dateTo ?? '';

  const allLocations = db.select().from(locations).all();
  const allTypes = db.select().from(programTypes).all();
  const allPrograms = db
    .select()
    .from(programs)
    .all()
    .filter((p) => {
      if (p.isArchived) return false;
      if (dateFrom && p.endDate < dateFrom) return false;
      if (dateTo && p.startDate > dateTo) return false;
      return true;
    });

  const fileName = 'full_history_snapshot.json';
  const filePath = path.join(LIST_SNAPSHOTS_DIR, fileName);

  const payload: SnapshotPayload = {
    meta: {
      label: params.label,
      scopeKey,
      trigger: params.trigger,
      dateFrom,
      dateTo,
      createdAt,
    },
    locations: allLocations,
    programTypes: allTypes,
    programs: allPrograms,
  };

  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');

  // Keep strictly 1 row in list_snapshots (replace older rows)
  const existing = db.select().from(listSnapshots).all();
  for (const row of existing) {
    db.delete(listSnapshots).where(eq(listSnapshots.id, row.id)).run();
  }

  const inserted = db
    .insert(listSnapshots)
    .values({
      scopeKey,
      label: params.label,
      trigger: params.trigger,
      itemCount: allPrograms.length,
      filePath: fileName,
      dateFrom,
      dateTo,
      createdAt,
    })
    .returning()
    .get();

  pruneOldListSnapshots(MAX_LIST_SNAPSHOTS);

  // Always keep single weekly DB copy in sync on manual/import/restore
  if (params.trigger === 'manual' || params.trigger === 'pre_import' || params.trigger === 'pre_restore') {
    await rotateDatabaseBackup();
  }

  return mapSnapshotRow(inserted);
}

export function pruneOldListSnapshots(maxKeep = MAX_LIST_SNAPSHOTS) {
  ensureDirs();
  const db = getDb();
  const rows = db
    .select()
    .from(listSnapshots)
    .orderBy(desc(listSnapshots.id))
    .all();

  const keepFiles = new Set<string>(rows.slice(0, maxKeep).map((r) => r.filePath));

  if (rows.length > maxKeep) {
    const toDelete = rows.slice(maxKeep);
    for (const row of toDelete) {
      db.delete(listSnapshots).where(eq(listSnapshots.id, row.id)).run();
    }
  }

  // Delete every old / orphan snapshot file on disk except the active one
  for (const file of fs.readdirSync(LIST_SNAPSHOTS_DIR)) {
    if (!keepFiles.has(file)) {
      try {
        fs.unlinkSync(path.join(LIST_SNAPSHOTS_DIR, file));
      } catch {
        // ignore locked files
      }
    }
  }
}

export function listAllSnapshots(): SnapshotDTO[] {
  const db = getDb();
  const rows = db
    .select()
    .from(listSnapshots)
    .orderBy(desc(listSnapshots.id))
    .limit(MAX_LIST_SNAPSHOTS)
    .all();
  return rows.map(mapSnapshotRow);
}

export function readSnapshotPayload(
  id: number
): { snapshot: SnapshotDTO; payload: SnapshotPayload; hydratedPrograms: ProgramDTO[] } | null {
  const db = getDb();
  const row = db.select().from(listSnapshots).where(eq(listSnapshots.id, id)).get();
  if (!row) return null;

  const full = path.join(LIST_SNAPSHOTS_DIR, row.filePath);
  if (!fs.existsSync(full)) return null;

  const payload = JSON.parse(fs.readFileSync(full, 'utf8')) as SnapshotPayload;
  const locMap = new Map(
    payload.locations.map((l) => [
      l.id,
      {
        ...l,
        type: l.type as 'city' | 'town' | 'tehsil' | 'village' | 'ward',
        aliases: safeParseJsonArray(l.aliases),
      },
    ])
  );
  const typeMap = new Map(payload.programTypes.map((pt) => [pt.id, pt]));

  const hydratedPrograms: ProgramDTO[] = payload.programs.map((p) => ({
    ...p,
    phoneNumbers: safeParseJsonArray(p.phoneNumbers),
    timeMode: p.timeMode as ProgramDTO['timeMode'],
    priority: p.priority as ProgramDTO['priority'],
    status: p.status as ProgramDTO['status'],
    location: locMap.get(p.locationId),
    cityGroup: p.cityGroupId ? locMap.get(p.cityGroupId) ?? null : null,
    programType: p.programTypeId ? typeMap.get(p.programTypeId) ?? null : null,
  }));

  return {
    snapshot: mapSnapshotRow(row),
    payload,
    hydratedPrograms,
  };
}

export async function restoreFromListSnapshot(id: number): Promise<{ restoredCount: number }> {
  const data = readSnapshotPayload(id);
  if (!data) throw new Error('Snapshot not found');

  const db = getDb();
  const sqlite = getSqlite();
  const { payload } = data;

  const tx = sqlite.transaction(() => {
    const existing = db.select().from(programs).all();
    for (const p of existing) {
      const inScope =
        (!payload.meta.dateFrom || p.endDate >= payload.meta.dateFrom) &&
        (!payload.meta.dateTo || p.startDate <= payload.meta.dateTo);
      if (inScope) {
        db.delete(programs).where(eq(programs.id, p.id)).run();
      }
    }

    for (const p of payload.programs) {
      db.insert(programs)
        .values({
          ...p,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoNothing()
        .run();
    }
  });
  tx();

  return { restoredCount: payload.programs.length };
}

function safeParseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function mapSnapshotRow(row: typeof listSnapshots.$inferSelect): SnapshotDTO {
  return {
    id: row.id,
    scopeKey: row.scopeKey,
    label: row.label,
    trigger: row.trigger as SnapshotDTO['trigger'],
    itemCount: row.itemCount,
    filePath: row.filePath,
    dateFrom: row.dateFrom,
    dateTo: row.dateTo,
    createdAt: row.createdAt,
  };
}

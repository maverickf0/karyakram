import { and, eq, lt } from 'drizzle-orm';
import { getDb } from '@/db';
import { programs } from '@/db/schema';

export const TRASH_RETENTION_DAYS = 30;

export function purgeExpiredTrash(): number {
  const cutoffIso = new Date(
    Date.now() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const db = getDb();
  const deleted = db
    .delete(programs)
    .where(and(eq(programs.isArchived, true), lt(programs.updatedAt, cutoffIso)))
    .returning({ id: programs.id })
    .all();
  return deleted.length;
}

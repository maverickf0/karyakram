import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { programs } from '@/db/schema';
import {
  getAllLocations,
  getAllProgramTypes,
  hydrateProgramRow,
} from '@/lib/programs-service';
import { touchLastUpdated } from '@/lib/settings-service';
import { purgeExpiredTrash, TRASH_RETENTION_DAYS } from '@/lib/trash';

export async function GET() {
  try {
    const purgedCount = purgeExpiredTrash();
    const db = getDb();
    const locMap = new Map(getAllLocations().map((l) => [l.id, l]));
    const typeMap = new Map(getAllProgramTypes().map((t) => [t.id, t]));

    const rows = db
      .select()
      .from(programs)
      .where(eq(programs.isArchived, true))
      .orderBy(desc(programs.updatedAt))
      .all();

    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const items = rows.map((row) => {
      const hydrated = hydrateProgramRow(row, locMap, typeMap);
      const deletedMs = Date.parse(row.updatedAt || row.createdAt || '') || nowMs;
      const elapsedDays = Math.max(0, Math.floor((nowMs - deletedMs) / dayMs));
      const daysLeft = Math.max(0, TRASH_RETENTION_DAYS - elapsedDays);
      return {
        ...hydrated,
        deletedAt: row.updatedAt,
        daysLeft,
      };
    });

    return NextResponse.json({
      items,
      purgedCount,
      retentionDays: TRASH_RETENTION_DAYS,
    });
  } catch (err) {
    console.error('GET /api/trash failed:', err);
    return NextResponse.json({ error: 'कचरा पेटी लोड नहीं हो पाई' }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const db = getDb();
    const deleted = db
      .delete(programs)
      .where(eq(programs.isArchived, true))
      .returning({ id: programs.id })
      .all();
    touchLastUpdated();
    return NextResponse.json({ ok: true, deletedCount: deleted.length });
  } catch (err) {
    console.error('DELETE /api/trash failed:', err);
    return NextResponse.json({ error: 'कचरा पेटी खाली नहीं हो पाई' }, { status: 500 });
  }
}

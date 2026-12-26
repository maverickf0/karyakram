import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { BACKUPS_DIR, DB_PATH } from '@/db';
import { WEEKLY_DB_BACKUP_FILE, restoreDatabaseFromSlot } from '@/lib/backup';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slot: string }> }
) {
  const { slot } = await context.params;
  const filePath =
    slot === 'current'
      ? DB_PATH
      : slot === '1' || slot === 'weekly'
        ? path.join(BACKUPS_DIR, WEEKLY_DB_BACKUP_FILE)
        : '';

  if (!filePath || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Backup file not found' }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const fileName =
    slot === 'current'
      ? 'karyakram-suchi-current.sqlite'
      : 'karyakram-suchi-full-history-backup.sqlite';

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    },
  });
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slot: string }> }
) {
  try {
    const { slot } = await context.params;
    if (slot !== '1' && slot !== 'weekly') {
      return NextResponse.json({ error: 'Only weekly backup slot 1 exists' }, { status: 400 });
    }
    await restoreDatabaseFromSlot(1);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/backups/db/[slot] failed:', err);
    return NextResponse.json({ error: 'Failed to restore database backup' }, { status: 500 });
  }
}

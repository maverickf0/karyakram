import { NextRequest, NextResponse } from 'next/server';
import {
  createListSnapshot,
  ensureWeeklyBackupIfDue,
  getDbBackupFiles,
  listAllSnapshots,
  rotateDatabaseBackup,
} from '@/lib/backup';

export async function GET() {
  try {
    await ensureWeeklyBackupIfDue();
    return NextResponse.json({
      snapshots: listAllSnapshots(),
      dbBackups: getDbBackupFiles(),
    });
  } catch (err) {
    console.error('GET /api/backups failed:', err);
    return NextResponse.json({ error: 'Failed to load backups' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.type === 'db') {
      const dbBackups = await rotateDatabaseBackup();
      return NextResponse.json({ dbBackups }, { status: 201 });
    }

    const label =
      typeof body.label === 'string' && body.label.trim()
        ? body.label.trim()
        : `पूरे इतिहास का बैकअप (${new Date().toLocaleDateString('en-IN')})`;

    const snapshot = await createListSnapshot({
      label,
      scopeKey: 'full_history',
      trigger: body.trigger || 'manual',
      dateFrom: body.dateFrom || '',
      dateTo: body.dateTo || '',
    });

    return NextResponse.json(
      {
        snapshot,
        snapshots: listAllSnapshots(),
        dbBackups: getDbBackupFiles(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/backups failed:', err);
    return NextResponse.json({ error: 'Failed to create backup' }, { status: 500 });
  }
}

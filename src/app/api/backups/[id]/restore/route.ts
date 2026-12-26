import { NextRequest, NextResponse } from 'next/server';
import { listAllSnapshots, restoreFromListSnapshot } from '@/lib/backup';
import { touchLastUpdated } from '@/lib/settings-service';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    const result = await restoreFromListSnapshot(numId);
    touchLastUpdated();
    return NextResponse.json({
      ok: true,
      restoredCount: result.restoredCount,
      snapshots: listAllSnapshots(),
    });
  } catch (err) {
    console.error('POST /api/backups/[id]/restore failed:', err);
    return NextResponse.json({ error: 'Failed to restore snapshot' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { readSnapshotPayload } from '@/lib/backup';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }
  const data = readSnapshotPayload(numId);
  if (!data) {
    return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
  }
  return NextResponse.json({
    snapshot: data.snapshot,
    items: data.hydratedPrograms,
  });
}

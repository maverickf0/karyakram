import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { mobileNotes } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const pendingCount = db
      .select({ id: mobileNotes.id })
      .from(mobileNotes)
      .where(eq(mobileNotes.status, 'pending_review'))
      .all().length;

    const latest = db
      .select({
        id: mobileNotes.id,
        titleHi: mobileNotes.titleHi,
        rawText: mobileNotes.rawText,
        deviceLabel: mobileNotes.deviceLabel,
        status: mobileNotes.status,
        receivedAt: mobileNotes.receivedAt,
      })
      .from(mobileNotes)
      .orderBy(desc(mobileNotes.id))
      .limit(1)
      .get();

    return NextResponse.json({
      pendingCount,
      latestId: latest?.id ?? 0,
      latestTitle: latest?.titleHi || latest?.rawText || '',
      latestDevice: latest?.deviceLabel ?? '',
      latestStatus: latest?.status ?? '',
      latestReceivedAt: latest?.receivedAt ?? '',
    });
  } catch (err) {
    console.error('GET /api/mobile/status failed:', err);
    return NextResponse.json({
      pendingCount: 0,
      latestId: 0,
      latestTitle: '',
      latestDevice: '',
      latestStatus: '',
      latestReceivedAt: '',
    });
  }
}

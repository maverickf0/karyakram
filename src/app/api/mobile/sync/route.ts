import { NextRequest, NextResponse } from 'next/server';
import { getMobileCatalog } from '@/lib/mobile-catalog';
import { ensureSyncPin, ingestMobileNotes, type IncomingMobileNote } from '@/lib/sync-service';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const providedPin = String(body.pin ?? '').trim();
    const serverPin = ensureSyncPin();

    if (providedPin !== serverPin) {
      return NextResponse.json(
        { error: 'गलत 6-अंकीय PIN / Invalid Pairing PIN' },
        { status: 401 }
      );
    }

    const notes: IncomingMobileNote[] = Array.isArray(body.notes) ? body.notes : [];
    const deviceLabel = String(body.deviceLabel || 'PA Phone');

    const result = ingestMobileNotes(notes, deviceLabel);
    return NextResponse.json({
      ok: true,
      ...result,
      catalog: getMobileCatalog(),
    });
  } catch (err) {
    console.error('POST /api/mobile/sync failed:', err);
    return NextResponse.json({ error: 'Sync failed on PC server' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getSyncInfo, regenerateSyncPin } from '@/lib/sync-service';
import { updateAppSettings } from '@/lib/settings-service';

export async function GET() {
  try {
    const info = await getSyncInfo(3000);
    return NextResponse.json(info);
  } catch (err) {
    console.error('GET /api/sync/info failed:', err);
    return NextResponse.json({ error: 'Failed to load sync info' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'regenerate_pin') {
      regenerateSyncPin();
    }
    if (typeof body.autoImportMobileNotes === 'boolean') {
      updateAppSettings({ autoImportMobileNotes: body.autoImportMobileNotes });
    }
    const info = await getSyncInfo(3000);
    return NextResponse.json(info);
  } catch (err) {
    console.error('POST /api/sync/info failed:', err);
    return NextResponse.json({ error: 'Failed to update sync settings' }, { status: 500 });
  }
}

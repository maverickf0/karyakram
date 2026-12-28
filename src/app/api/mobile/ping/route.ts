import { NextRequest, NextResponse } from 'next/server';
import { getMobileCatalog } from '@/lib/mobile-catalog';
import { ensureSyncPin } from '@/lib/sync-service';

export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get('pin') || '';
  const serverPin = ensureSyncPin();
  const pinValid = pin.length > 0 ? pin === serverPin : undefined;

  return NextResponse.json({
    ok: true,
    app: 'कार्यक्रम सूची',
    pinValid,
    ...getMobileCatalog(),
  });
}

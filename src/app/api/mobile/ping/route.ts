import { NextRequest, NextResponse } from 'next/server';
import { getAllLocations, getAllProgramTypes } from '@/lib/programs-service';
import { ensureSyncPin } from '@/lib/sync-service';

export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get('pin') || '';
  const serverPin = ensureSyncPin();
  const pinValid = pin.length > 0 ? pin === serverPin : undefined;

  const locations = getAllLocations().map((l) => ({
    id: l.id,
    nameHi: l.nameHi,
    nameEn: l.nameEn,
    aliases: l.aliases,
  }));

  return NextResponse.json({
    ok: true,
    app: 'कार्यक्रम सूची',
    pinValid,
    locations,
    programTypes: getAllProgramTypes(),
  });
}

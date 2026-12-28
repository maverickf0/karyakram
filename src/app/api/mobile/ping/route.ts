import { NextRequest, NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { getDb } from '@/db';
import { programs, venues as venuesTable } from '@/db/schema';
import { transliterateDevanagariToLatin } from '@/lib/connectors/transliteration';
import { getAllLocations, getAllProgramTypes } from '@/lib/programs-service';
import { ensureSyncPin } from '@/lib/sync-service';
import type { VenueDTO } from '@/lib/types';

export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get('pin') || '';
  const serverPin = ensureSyncPin();
  const pinValid = pin.length > 0 ? pin === serverPin : undefined;

  const allLocs = getAllLocations();
  const locMap = new Map(allLocs.map((l) => [l.id, l.nameHi]));
  const locations = allLocs.map((l) => ({
    id: l.id,
    nameHi: l.nameHi,
    nameEn: l.nameEn,
    aliases: l.aliases,
  }));

  const db = getDb();
  const savedVenues = db
    .select()
    .from(venuesTable)
    .orderBy(asc(venuesTable.locationId), asc(venuesTable.nameHi))
    .all();

  const venues: VenueDTO[] = savedVenues.map((r) => ({
    id: r.id,
    locationId: r.locationId,
    locationNameHi: locMap.get(r.locationId),
    nameHi: r.nameHi,
    nameEn: r.nameEn,
    nameHinglish: r.nameHinglish,
    createdAt: r.createdAt,
  }));

  // Also include previously used venues from programs so mobile suggests real local places immediately
  const seen = new Set(venues.map((v) => `${v.locationId}::${v.nameHi.trim().toLowerCase()}`));
  const progRows = db
    .select({
      locationId: programs.locationId,
      venueHi: programs.venueHi,
      venueEn: programs.venueEn,
    })
    .from(programs)
    .all();
  let syntheticId = -1;
  for (const p of progRows) {
    const cleanHi = (p.venueHi || '').trim();
    if (!cleanHi || cleanHi.length < 3) continue;
    const key = `${p.locationId}::${cleanHi.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    venues.push({
      id: syntheticId--,
      locationId: p.locationId,
      locationNameHi: locMap.get(p.locationId),
      nameHi: cleanHi,
      nameEn: (p.venueEn || '').trim(),
      nameHinglish: [p.venueEn || '', transliterateDevanagariToLatin(cleanHi)]
        .filter(Boolean)
        .join(' ')
        .trim(),
      createdAt: '',
    });
  }

  return NextResponse.json({
    ok: true,
    app: 'कार्यक्रम सूची',
    pinValid,
    locations,
    programTypes: getAllProgramTypes(),
    venues,
  });
}

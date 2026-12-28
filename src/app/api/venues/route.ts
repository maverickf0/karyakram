import { NextRequest, NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { locations, programs, venues } from '@/db/schema';
import { transliterateDevanagariToLatin } from '@/lib/connectors/transliteration';
import type { VenueDTO } from '@/lib/types';

function mapVenue(
  row: typeof venues.$inferSelect,
  locMap?: Map<number, string>
): VenueDTO {
  return {
    id: row.id,
    locationId: row.locationId,
    locationNameHi: locMap?.get(row.locationId),
    nameHi: row.nameHi,
    nameEn: row.nameEn,
    nameHinglish: row.nameHinglish,
    createdAt: row.createdAt,
  };
}

export async function GET(req: NextRequest) {
  try {
    const locationIdParam = req.nextUrl.searchParams.get('locationId');
    const includeHistory = req.nextUrl.searchParams.get('includeHistory') !== '0';
    const db = getDb();
    const allLocs = db.select().from(locations).all();
    const locMap = new Map(allLocs.map((l) => [l.id, l.nameHi]));

    const filterLocId =
      locationIdParam && /^\d+$/.test(locationIdParam) ? Number(locationIdParam) : null;

    const rows =
      filterLocId !== null
        ? db
            .select()
            .from(venues)
            .where(eq(venues.locationId, filterLocId))
            .orderBy(asc(venues.nameHi))
            .all()
        : db.select().from(venues).orderBy(asc(venues.locationId), asc(venues.nameHi)).all();

    const items: VenueDTO[] = rows.map((r) => mapVenue(r, locMap));

    // Also surface previously used venue names from programs in that city
    // so autocomplete immediately shows real local places with zero fake data.
    if (includeHistory) {
      const seen = new Set(
        items.map((v) => `${v.locationId}::${v.nameHi.trim().toLowerCase()}`)
      );
      const progRows =
        filterLocId !== null
          ? db
              .select({
                locationId: programs.locationId,
                venueHi: programs.venueHi,
                venueEn: programs.venueEn,
              })
              .from(programs)
              .where(eq(programs.locationId, filterLocId))
              .all()
          : db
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
        items.push({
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
    }

    return NextResponse.json({ items });
  } catch (err) {
    console.error('GET /api/venues failed:', err);
    return NextResponse.json({ error: 'Failed to load venues' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const locationId = Number(body.locationId);
    const nameHi = String(body.nameHi ?? '').trim();
    const nameEn = String(body.nameEn ?? '').trim();
    const rawHinglish = String(body.nameHinglish ?? '').trim();

    if (!Number.isInteger(locationId) || locationId <= 0) {
      return NextResponse.json({ error: 'पहले शहर / कस्बा चुनें।' }, { status: 400 });
    }
    if (!nameHi) {
      return NextResponse.json({ error: 'स्थान / गार्डन का नाम लिखें।' }, { status: 400 });
    }

    const db = getDb();
    const loc = db.select().from(locations).where(eq(locations.id, locationId)).get();
    if (!loc) {
      return NextResponse.json({ error: 'चयनित शहर मौजूद नहीं है।' }, { status: 404 });
    }

    // Deduplicate within same city (case-insensitive)
    const existing = db
      .select()
      .from(venues)
      .where(eq(venues.locationId, locationId))
      .all()
      .find((v) => v.nameHi.trim().toLowerCase() === nameHi.toLowerCase());
    if (existing) {
      return NextResponse.json({
        item: mapVenue(existing, new Map([[loc.id, loc.nameHi]])),
      });
    }

    const nameHinglish =
      rawHinglish ||
      [nameEn, transliterateDevanagariToLatin(nameHi)].filter(Boolean).join(' ').trim();

    const created = db
      .insert(venues)
      .values({
        locationId,
        nameHi,
        nameEn,
        nameHinglish,
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();

    return NextResponse.json(
      { item: mapVenue(created, new Map([[loc.id, loc.nameHi]])) },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/venues failed:', err);
    return NextResponse.json({ error: 'Failed to save venue' }, { status: 500 });
  }
}

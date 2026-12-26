import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { locations } from '@/db/schema';
import { getAllLocations, mapLocationRow } from '@/lib/programs-service';
import { locationInputSchema } from '@/lib/validation';

export async function GET() {
  try {
    return NextResponse.json({ items: getAllLocations() });
  } catch (err) {
    console.error('GET /api/locations failed:', err);
    return NextResponse.json({ error: 'Failed to load locations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = locationInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const created = db
      .insert(locations)
      .values({
        parentId: d.parentId ?? null,
        nameHi: d.nameHi,
        nameEn: d.nameEn,
        type: d.type,
        aliases: JSON.stringify(d.aliases),
        latitude: d.latitude ?? null,
        longitude: d.longitude ?? null,
        sortOrder: d.sortOrder,
        isActive: d.isActive,
      })
      .returning()
      .get();

    return NextResponse.json({ item: mapLocationRow(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/locations failed:', err);
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}

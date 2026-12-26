import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { locationDistances } from '@/db/schema';
import { getAllDistances } from '@/lib/programs-service';
import { distanceInputSchema } from '@/lib/validation';

export async function GET() {
  return NextResponse.json({ items: getAllDistances() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = distanceInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const db = getDb();
    const now = new Date().toISOString();

    const existing = db
      .select()
      .from(locationDistances)
      .where(
        and(
          eq(locationDistances.fromLocationId, d.fromLocationId),
          eq(locationDistances.toLocationId, d.toLocationId)
        )
      )
      .get();

    if (existing) {
      db.update(locationDistances)
        .set({
          distanceKm: d.distanceKm,
          durationMin: d.durationMin ?? null,
          source: 'manual',
          updatedAt: now,
        })
        .where(
          and(
            eq(locationDistances.fromLocationId, d.fromLocationId),
            eq(locationDistances.toLocationId, d.toLocationId)
          )
        )
        .run();
    } else {
      db.insert(locationDistances)
        .values({
          fromLocationId: d.fromLocationId,
          toLocationId: d.toLocationId,
          distanceKm: d.distanceKm,
          durationMin: d.durationMin ?? null,
          source: 'manual',
          updatedAt: now,
        })
        .run();
    }

    return NextResponse.json({ items: getAllDistances() });
  } catch (err) {
    console.error('POST /api/distances failed:', err);
    return NextResponse.json({ error: 'Failed to save distance' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { locations } from '@/db/schema';
import { mapLocationRow } from '@/lib/programs-service';
import { locationInputSchema } from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const db = getDb();
    const existing = db.select().from(locations).where(eq(locations.id, numId)).get();
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await req.json();
    const merged = {
      parentId: body.parentId !== undefined ? body.parentId : existing.parentId,
      nameHi: body.nameHi ?? existing.nameHi,
      nameEn: body.nameEn ?? existing.nameEn,
      type: body.type ?? existing.type,
      aliases: body.aliases ?? JSON.parse(existing.aliases || '[]'),
      latitude: body.latitude !== undefined ? body.latitude : existing.latitude,
      longitude: body.longitude !== undefined ? body.longitude : existing.longitude,
      sortOrder: body.sortOrder ?? existing.sortOrder,
      isActive: body.isActive ?? existing.isActive,
    };

    const parsed = locationInputSchema.safeParse(merged);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = db
      .update(locations)
      .set({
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
      .where(eq(locations.id, numId))
      .returning()
      .get();

    return NextResponse.json({ item: mapLocationRow(updated) });
  } catch (err) {
    console.error('PATCH /api/locations/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }
    const db = getDb();
    db.delete(locations).where(eq(locations.id, numId)).run();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: 'Cannot delete location while programs reference it.' },
      { status: 409 }
    );
  }
}

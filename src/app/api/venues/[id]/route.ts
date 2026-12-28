import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { venues } from '@/db/schema';
import { transliterateDevanagariToLatin } from '@/lib/connectors/transliteration';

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
    const existing = db.select().from(venues).where(eq(venues.id, numId)).get();
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await req.json();
    const nameHi = String(body.nameHi ?? existing.nameHi).trim();
    if (!nameHi) {
      return NextResponse.json({ error: 'नाम खाली नहीं हो सकता।' }, { status: 400 });
    }
    const nameEn = body.nameEn !== undefined ? String(body.nameEn).trim() : existing.nameEn;
    const locationId =
      body.locationId !== undefined && Number.isInteger(Number(body.locationId))
        ? Number(body.locationId)
        : existing.locationId;
    const nameHinglish =
      body.nameHinglish !== undefined
        ? String(body.nameHinglish).trim()
        : [nameEn, transliterateDevanagariToLatin(nameHi)].filter(Boolean).join(' ').trim();

    const updated = db
      .update(venues)
      .set({ locationId, nameHi, nameEn, nameHinglish })
      .where(eq(venues.id, numId))
      .returning()
      .get();

    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('PATCH /api/venues/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update venue' }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }
  const db = getDb();
  db.delete(venues).where(eq(venues.id, numId)).run();
  return NextResponse.json({ ok: true });
}

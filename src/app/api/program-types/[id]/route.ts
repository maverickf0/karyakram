import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { programTypes } from '@/db/schema';
import { transliterateDevanagariToLatin } from '@/lib/connectors/transliteration';
import { mapProgramTypeRow } from '@/lib/programs-service';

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
    const existing = db.select().from(programTypes).where(eq(programTypes.id, numId)).get();
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await req.json();
    const nameHi = String(body.nameHi ?? existing.nameHi).trim();
    if (!nameHi) {
      return NextResponse.json({ error: 'नाम खाली नहीं हो सकता' }, { status: 400 });
    }
    const nameEn = String(body.nameEn ?? existing.nameEn).trim() || nameHi;
    const nameHinglish =
      body.nameHinglish !== undefined
        ? String(body.nameHinglish).trim()
        : existing.nameHinglish || transliterateDevanagariToLatin(nameHi);

    const updated = db
      .update(programTypes)
      .set({ nameHi, nameEn, nameHinglish })
      .where(eq(programTypes.id, numId))
      .returning()
      .get();

    return NextResponse.json({ item: mapProgramTypeRow(updated) });
  } catch (err) {
    console.error('PATCH /api/program-types/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update option' }, { status: 500 });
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
  db.delete(programTypes).where(eq(programTypes.id, numId)).run();
  return NextResponse.json({ ok: true });
}

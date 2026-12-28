import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { programTypes } from '@/db/schema';
import { transliterateDevanagariToLatin } from '@/lib/connectors/transliteration';
import { getAllProgramTypes, mapProgramTypeRow } from '@/lib/programs-service';

export async function GET() {
  return NextResponse.json({ items: getAllProgramTypes() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const nameHi = String(body.nameHi ?? '').trim();
    if (!nameHi) {
      return NextResponse.json({ error: 'कार्यक्रम का नाम आवश्यक है' }, { status: 400 });
    }

    const nameEn = String(body.nameEn ?? '').trim() || nameHi;
    const autoHinglish = transliterateDevanagariToLatin(nameHi);
    const nameHinglish = String(body.nameHinglish ?? '').trim() || autoHinglish || nameEn;
    const colorHex = String(body.colorHex ?? '#1E3A5F');

    const db = getDb();
    const all = getAllProgramTypes();
    const existing = all.find((p) => p.nameHi.trim().toLowerCase() === nameHi.toLowerCase());
    if (existing) {
      return NextResponse.json({ item: existing, existed: true });
    }

    const created = db
      .insert(programTypes)
      .values({
        nameHi,
        nameEn,
        nameHinglish,
        colorHex,
        sortOrder: all.length + 1,
      })
      .returning()
      .get();

    return NextResponse.json({ item: mapProgramTypeRow(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/program-types failed:', err);
    return NextResponse.json({ error: 'विकल्प सेव नहीं हो सका' }, { status: 500 });
  }
}

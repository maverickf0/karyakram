import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { programTypes } from '@/db/schema';
import { getAllProgramTypes, mapProgramTypeRow } from '@/lib/programs-service';

const createProgramTypeSchema = z.object({
  nameHi: z.string().trim().min(1, 'Type name is required / प्रकार लिखें').max(100),
  nameEn: z.string().trim().max(100).optional(),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export async function GET() {
  return NextResponse.json({ items: getAllProgramTypes() });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createProgramTypeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const nameHi = parsed.data.nameHi;
    const nameEn = parsed.data.nameEn?.trim() || nameHi;
    const existing = getAllProgramTypes().find(
      (pt) =>
        pt.nameHi.trim().toLowerCase() === nameHi.toLowerCase() ||
        pt.nameEn.trim().toLowerCase() === nameEn.toLowerCase()
    );
    if (existing) {
      return NextResponse.json({ item: existing }, { status: 200 });
    }

    const db = getDb();
    const created = db
      .insert(programTypes)
      .values({
        nameHi,
        nameEn,
        nameHinglish: nameEn,
        colorHex: parsed.data.colorHex || '#64748B',
        sortOrder: 999,
      })
      .returning()
      .get();

    return NextResponse.json({ item: mapProgramTypeRow(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/program-types failed:', err);
    return NextResponse.json({ error: 'Failed to save program type' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { mobileNotes } from '@/db/schema';
import { listMobileNotes, promoteMobileNoteToProgram } from '@/lib/sync-service';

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
    const body = await req.json();

    if (body.action === 'import') {
      const res = promoteMobileNoteToProgram(numId, {
        cityNameHi: typeof body.cityNameHi === 'string' ? body.cityNameHi : undefined,
      });
      return NextResponse.json({ ok: true, ...res, items: listMobileNotes() });
    }

    if (body.action === 'dismiss') {
      const db = getDb();
      db.update(mobileNotes)
        .set({ status: 'dismissed' })
        .where(eq(mobileNotes.id, numId))
        .run();
      return NextResponse.json({ ok: true, items: listMobileNotes() });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/mobile/notes/[id] failed:', err);
    return NextResponse.json({ error: 'Action failed' }, { status: 500 });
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
  db.delete(mobileNotes).where(eq(mobileNotes.id, numId)).run();
  return NextResponse.json({ ok: true, items: listMobileNotes() });
}

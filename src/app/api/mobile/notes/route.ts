import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { mobileNotes } from '@/db/schema';
import { listMobileNotes, promoteMobileNoteToProgram } from '@/lib/sync-service';

export async function GET() {
  try {
    return NextResponse.json({ items: listMobileNotes() });
  } catch (err) {
    console.error('GET /api/mobile/notes failed:', err);
    return NextResponse.json({ error: 'Failed to load mobile notes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'import_all') {
      const db = getDb();
      const pending = db
        .select()
        .from(mobileNotes)
        .where(eq(mobileNotes.status, 'pending_review'))
        .all();

      let importedCount = 0;
      for (const note of pending) {
        promoteMobileNoteToProgram(note.id);
        importedCount += 1;
      }
      return NextResponse.json({ ok: true, importedCount, items: listMobileNotes() });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/mobile/notes failed:', err);
    return NextResponse.json({ error: 'Batch import failed' }, { status: 500 });
  }
}

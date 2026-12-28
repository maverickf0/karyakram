import fs from 'node:fs';
import { NextRequest, NextResponse } from 'next/server';
import { DB_PATH, closeSqlite, resetSqliteConnection } from '@/db';
import { rotateDatabaseBackup } from '@/lib/backup';

const SQLITE_HEADER = Buffer.from('SQLite format 3\0', 'ascii');

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'कृपया एक .sqlite / .db फ़ाइल चुनें' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    if (buf.length < 100 || !buf.subarray(0, 16).equals(SQLITE_HEADER)) {
      return NextResponse.json(
        { error: 'यह सही SQLite डेटाबेस फ़ाइल नहीं है।' },
        { status: 400 }
      );
    }

    // Save current DB into single backup copy before replacing
    await rotateDatabaseBackup();

    closeSqlite();
    fs.writeFileSync(DB_PATH, buf);
    for (const ext of ['-wal', '-shm']) {
      if (fs.existsSync(DB_PATH + ext)) {
        fs.unlinkSync(DB_PATH + ext);
      }
    }
    resetSqliteConnection();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/backups/db/upload failed:', err);
    return NextResponse.json({ error: 'डेटाबेस फ़ाइल रिस्टोर करने में त्रुटि' }, { status: 500 });
  }
}

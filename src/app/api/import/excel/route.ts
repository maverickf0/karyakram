import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { getDb } from '@/db';
import { programs } from '@/db/schema';
import { createListSnapshot } from '@/lib/backup';
import {
  computeProgramSearchBlob,
  getAllLocations,
  getAllProgramTypes,
} from '@/lib/programs-service';
import { matchesLocationQuery } from '@/lib/search';
import { touchLastUpdated } from '@/lib/settings-service';
import { isValidIsoDate, normalizeIndianPhone } from '@/lib/validation';
import { getTodayIso } from '@/lib/i18n';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Upload an .xlsx file' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(arrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) {
      return NextResponse.json({ error: 'Empty workbook' }, { status: 400 });
    }

    // Auto-snapshot current list before importing
    await createListSnapshot({
      label: `Auto-backup before import (${file.name})`,
      trigger: 'pre_import',
    });

    const allLocs = getAllLocations();
    const allTypes = getAllProgramTypes();
    const locMap = new Map(allLocs.map((l) => [l.id, l]));
    const typeMap = new Map(allTypes.map((t) => [t.id, t]));
    const defaultLoc = allLocs[0];
    if (!defaultLoc) {
      return NextResponse.json({ error: 'Create at least one location first' }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const today = getTodayIso();

    let importedCount = 0;
    const skipped: string[] = [];

    // Expect header row 1: title | host | location | venue | start_date | end_date | start_time | phone | highlight
    ws.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const val = (col: number) => String(row.getCell(col).text ?? '').trim();

      const title = val(1);
      if (!title) return;

      const host = val(2);
      const locationText = val(3);
      const venue = val(4);
      const startRaw = val(5);
      const endRaw = val(6);
      const timeRaw = val(7);
      const phoneRaw = val(8);
      const highlightRaw = val(9).toLowerCase();

      const matchedLoc =
        allLocs.find((l) => matchesLocationQuery(l, locationText)) ?? defaultLoc;

      const startDate = isValidIsoDate(startRaw) ? startRaw : today;
      const endDate = isValidIsoDate(endRaw) && endRaw >= startDate ? endRaw : startDate;
      const phones = phoneRaw
        .split(/[,;/\s]+/)
        .map(normalizeIndianPhone)
        .filter((p) => /^[6-9]\d{9}$/.test(p));

      const hasDevanagari = /[\u0900-\u097F]/.test(title);
      const startTime = /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeRaw) ? timeRaw : '';
      const isHighlighted = ['yes', 'y', 'true', '1', 'हां', 'हाँ'].includes(highlightRaw);

      const cityGroupId = matchedLoc.parentId ?? matchedLoc.id;
      const item = {
        programTypeId: null as number | null,
        locationId: matchedLoc.id,
        cityGroupId,
        titleHi: hasDevanagari ? title : title,
        titleEn: hasDevanagari ? '' : title,
        hostPrefix: '',
        hostNameHi: host,
        hostNameEn: /[\u0900-\u097F]/.test(host) ? '' : host,
        hostRole: '',
        contactPerson: '',
        phoneNumbers: phones,
        venueHi: venue,
        venueEn: /[\u0900-\u097F]/.test(venue) ? '' : venue,
        addressDetail: '',
        wardNo: '',
        notes: '',
      };

      try {
        db.insert(programs)
          .values({
            ...item,
            phoneNumbers: JSON.stringify(phones),
            startDate,
            endDate,
            startTime,
            endTime: '',
            timeMode: startTime ? 'open_ended' : 'unspecified',
            timeNoteHi: startTime ? '' : timeRaw,
            timeNoteEn: '',
            isHighlighted,
            priority: 'normal',
            status: 'pending',
            delegatedTo: '',
            searchBlob: computeProgramSearchBlob(item, locMap, typeMap),
            isArchived: false,
            createdAt: now,
            updatedAt: now,
          })
          .run();
        importedCount += 1;
      } catch (e) {
        skipped.push(`Row ${rowNumber}: ${String(e)}`);
      }
    });

    touchLastUpdated();
    return NextResponse.json({ ok: true, importedCount, skipped });
  } catch (err) {
    console.error('POST /api/import/excel failed:', err);
    return NextResponse.json({ error: 'Failed to import Excel file' }, { status: 500 });
  }
}

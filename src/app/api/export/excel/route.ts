import { NextRequest, NextResponse } from 'next/server';
import { createListSnapshot, readSnapshotPayload } from '@/lib/backup';
import { generateScheduleWorkbook } from '@/lib/excel';
import { queryPrograms } from '@/lib/programs-service';
import { getAppSettings } from '@/lib/settings-service';
import type {
  PrintLanguage,
  PrintLayout,
  PrintOrientation,
  SortMode,
} from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const settings = getAppSettings();
    const snapshotIdRaw = sp.get('snapshotId');

    const orientation = (sp.get('orientation') as PrintOrientation) || settings.defaultPrintOrientation;
    const layout = (sp.get('layout') as PrintLayout) || settings.defaultPrintLayout;
    const language = (sp.get('lang') as PrintLanguage) || settings.defaultPrintLanguage;
    const groupByCity = sp.get('groupByCity') !== 'false';
    const showPhones = sp.get('showPhones') !== 'false';
    const showDistance = sp.get('showDistance') === 'true';
    const showStatus = sp.get('showStatus') === 'true';
    const showNotes = sp.get('showNotes') === 'true';
    const showHighlightFill = sp.get('highlightFill') !== 'false';
    const dateFrom = sp.get('dateFrom') || undefined;
    const dateTo = sp.get('dateTo') || undefined;

    let items;
    if (snapshotIdRaw) {
      const snap = readSnapshotPayload(Number(snapshotIdRaw));
      if (!snap) return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
      items = snap.hydratedPrograms;
    } else {
      const cityIdRaw = sp.get('cityId');
      const typeIdRaw = sp.get('typeId');
      const fromLocRaw = sp.get('fromLocationId');
      items = await queryPrograms({
        dateFrom,
        dateTo,
        expandDays: sp.get('expandDays') !== 'false',
        q: sp.get('q') || undefined,
        cityId: cityIdRaw && cityIdRaw !== 'all' ? Number(cityIdRaw) : null,
        typeId: typeIdRaw && typeIdRaw !== 'all' ? Number(typeIdRaw) : null,
        timeSlot: (sp.get('timeSlot') as 'all' | 'morning' | 'afternoon' | 'evening' | 'night' | 'unspecified') || 'all',
        highlightedOnly: sp.get('highlightedOnly') === 'true',
        status: sp.get('status') || 'all',
        sort: (sp.get('sort') as SortMode) || 'city',
        fromLocationId: fromLocRaw ? Number(fromLocRaw) : null,
      });

      // Auto-snapshot previous list before export (unless explicitly disabled)
      if (sp.get('skipSnapshot') !== 'true') {
        await createListSnapshot({
          label: `Excel Export (${dateFrom || 'all'}${dateTo && dateTo !== dateFrom ? ' – ' + dateTo : ''})`,
          scopeKey: dateFrom && dateTo ? `${dateFrom}_${dateTo}` : 'full',
          trigger: 'export',
          dateFrom: dateFrom || '',
          dateTo: dateTo || '',
        });
      }
    }

    const buffer = await generateScheduleWorkbook({
      programs: items,
      settings,
      orientation,
      layout,
      language,
      groupByCity,
      showPhones,
      showDistance,
      showStatus,
      showNotes,
      showHighlightFill,
      dateFrom,
      dateTo,
    });

    const stamp = dateFrom ? `${dateFrom}${dateTo && dateTo !== dateFrom ? '_to_' + dateTo : ''}` : 'all';
    const fileName = `karyakram-suchi_${stamp}_${orientation}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (err) {
    console.error('GET /api/export/excel failed:', err);
    return NextResponse.json({ error: 'Failed to export Excel' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { programs } from '@/db/schema';
import {
  computeProgramSearchBlob,
  findPossibleDuplicates,
  getAllLocations,
  getAllProgramTypes,
  queryPrograms,
} from '@/lib/programs-service';
import { touchLastUpdated } from '@/lib/settings-service';
import type { SortMode } from '@/lib/types';
import { normalizeIndianPhone, programInputSchema } from '@/lib/validation';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const cityIdRaw = sp.get('cityId');
    const typeIdRaw = sp.get('typeId');
    const fromLocRaw = sp.get('fromLocationId');

    const items = await queryPrograms({
      dateFrom: sp.get('dateFrom') || undefined,
      dateTo: sp.get('dateTo') || undefined,
      expandDays: sp.get('expandDays') === 'true',
      q: sp.get('q') || undefined,
      cityId: cityIdRaw && cityIdRaw !== 'all' ? Number(cityIdRaw) : null,
      typeId: typeIdRaw && typeIdRaw !== 'all' ? Number(typeIdRaw) : null,
      timeSlot: (sp.get('timeSlot') as 'all' | 'morning' | 'afternoon' | 'evening' | 'night' | 'unspecified') || 'all',
      highlightedOnly: sp.get('highlightedOnly') === 'true',
      status: sp.get('status') || 'all',
      includeArchived: sp.get('includeArchived') === 'true',
      sort: (sp.get('sort') as SortMode) || 'city',
      fromLocationId: fromLocRaw ? Number(fromLocRaw) : null,
    });

    return NextResponse.json({ items, count: items.length });
  } catch (err) {
    console.error('GET /api/programs failed:', err);
    return NextResponse.json({ error: 'Failed to load programs' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const force = Boolean(body.force);
    const parsed = programInputSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedPhones = data.phoneNumbers.map(normalizeIndianPhone).filter(Boolean);

    if (!force) {
      const duplicates = findPossibleDuplicates({
        phoneNumbers: normalizedPhones,
        hostNameHi: data.hostNameHi,
        locationId: data.locationId,
        startDate: data.startDate,
        endDate: data.endDate,
      });
      if (duplicates.length > 0) {
        return NextResponse.json(
          { warning: 'duplicate', duplicates },
          { status: 409 }
        );
      }
    }

    const allLocs = getAllLocations();
    const allTypes = getAllProgramTypes();
    const locMap = new Map(allLocs.map((l) => [l.id, l]));
    const typeMap = new Map(allTypes.map((t) => [t.id, t]));

    const loc = locMap.get(data.locationId);
    const resolvedCityGroupId = data.cityGroupId ?? loc?.parentId ?? data.locationId;

    const now = new Date().toISOString();
    const searchBlob = computeProgramSearchBlob(
      {
        ...data,
        phoneNumbers: normalizedPhones,
        cityGroupId: resolvedCityGroupId,
      },
      locMap,
      typeMap
    );

    const db = getDb();
    const created = db
      .insert(programs)
      .values({
        programTypeId: data.programTypeId ?? null,
        locationId: data.locationId,
        cityGroupId: resolvedCityGroupId,
        titleHi: data.titleHi,
        titleEn: data.titleEn,
        hostPrefix: data.hostPrefix,
        hostNameHi: data.hostNameHi,
        hostNameEn: data.hostNameEn,
        hostRole: data.hostRole,
        contactPerson: data.contactPerson,
        phoneNumbers: JSON.stringify(normalizedPhones),
        venueHi: data.venueHi,
        venueEn: data.venueEn,
        addressDetail: data.addressDetail,
        wardNo: data.wardNo,
        startDate: data.startDate,
        endDate: data.endDate,
        startTime: data.startTime,
        endTime: data.endTime,
        timeMode: data.timeMode,
        timeNoteHi: data.timeNoteHi,
        timeNoteEn: data.timeNoteEn,
        isHighlighted: data.isHighlighted,
        priority: data.priority,
        status: data.status,
        delegatedTo: data.delegatedTo,
        notes: data.notes,
        searchBlob,
        isArchived: data.isArchived,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .get();

    touchLastUpdated();
    return NextResponse.json({ id: created.id, item: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/programs failed:', err);
    return NextResponse.json({ error: 'Failed to save program' }, { status: 500 });
  }
}

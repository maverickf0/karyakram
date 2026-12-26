import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { programs } from '@/db/schema';
import {
  computeProgramSearchBlob,
  getAllLocations,
  getAllProgramTypes,
  hydrateProgramRow,
} from '@/lib/programs-service';
import { touchLastUpdated } from '@/lib/settings-service';
import { normalizeIndianPhone, programInputSchema } from '@/lib/validation';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }
  const db = getDb();
  const row = db.select().from(programs).where(eq(programs.id, numId)).get();
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const locMap = new Map(getAllLocations().map((l) => [l.id, l]));
  const typeMap = new Map(getAllProgramTypes().map((t) => [t.id, t]));
  return NextResponse.json({ item: hydrateProgramRow(row, locMap, typeMap) });
}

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
    const existing = db.select().from(programs).where(eq(programs.id, numId)).get();
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await req.json();

    // Allow partial quick-toggles (highlight, status, archive)
    const mergedRaw = {
      programTypeId: body.programTypeId !== undefined ? body.programTypeId : existing.programTypeId,
      locationId: body.locationId !== undefined ? body.locationId : existing.locationId,
      cityGroupId: body.cityGroupId !== undefined ? body.cityGroupId : existing.cityGroupId,
      titleHi: body.titleHi !== undefined ? body.titleHi : existing.titleHi,
      titleEn: body.titleEn !== undefined ? body.titleEn : existing.titleEn,
      hostPrefix: body.hostPrefix !== undefined ? body.hostPrefix : existing.hostPrefix,
      hostNameHi: body.hostNameHi !== undefined ? body.hostNameHi : existing.hostNameHi,
      hostNameEn: body.hostNameEn !== undefined ? body.hostNameEn : existing.hostNameEn,
      hostRole: body.hostRole !== undefined ? body.hostRole : existing.hostRole,
      contactPerson: body.contactPerson !== undefined ? body.contactPerson : existing.contactPerson,
      phoneNumbers:
        body.phoneNumbers !== undefined
          ? body.phoneNumbers
          : JSON.parse(existing.phoneNumbers || '[]'),
      venueHi: body.venueHi !== undefined ? body.venueHi : existing.venueHi,
      venueEn: body.venueEn !== undefined ? body.venueEn : existing.venueEn,
      addressDetail: body.addressDetail !== undefined ? body.addressDetail : existing.addressDetail,
      wardNo: body.wardNo !== undefined ? body.wardNo : existing.wardNo,
      startDate: body.startDate !== undefined ? body.startDate : existing.startDate,
      endDate: body.endDate !== undefined ? body.endDate : existing.endDate,
      startTime: body.startTime !== undefined ? body.startTime : existing.startTime,
      endTime: body.endTime !== undefined ? body.endTime : existing.endTime,
      timeMode: body.timeMode !== undefined ? body.timeMode : existing.timeMode,
      timeNoteHi: body.timeNoteHi !== undefined ? body.timeNoteHi : existing.timeNoteHi,
      timeNoteEn: body.timeNoteEn !== undefined ? body.timeNoteEn : existing.timeNoteEn,
      isHighlighted: body.isHighlighted !== undefined ? body.isHighlighted : existing.isHighlighted,
      priority: body.priority !== undefined ? body.priority : existing.priority,
      status: body.status !== undefined ? body.status : existing.status,
      delegatedTo: body.delegatedTo !== undefined ? body.delegatedTo : existing.delegatedTo,
      notes: body.notes !== undefined ? body.notes : existing.notes,
      isArchived: body.isArchived !== undefined ? body.isArchived : existing.isArchived,
    };

    const parsed = programInputSchema.safeParse(mergedRaw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedPhones = data.phoneNumbers.map(normalizeIndianPhone).filter(Boolean);
    const allLocs = getAllLocations();
    const allTypes = getAllProgramTypes();
    const locMap = new Map(allLocs.map((l) => [l.id, l]));
    const typeMap = new Map(allTypes.map((t) => [t.id, t]));
    const loc = locMap.get(data.locationId);
    const resolvedCityGroupId = data.cityGroupId ?? loc?.parentId ?? data.locationId;

    const searchBlob = computeProgramSearchBlob(
      { ...data, phoneNumbers: normalizedPhones, cityGroupId: resolvedCityGroupId },
      locMap,
      typeMap
    );

    const updated = db
      .update(programs)
      .set({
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
        updatedAt: new Date().toISOString(),
      })
      .where(eq(programs.id, numId))
      .returning()
      .get();

    touchLastUpdated();
    return NextResponse.json({ item: hydrateProgramRow(updated, locMap, typeMap) });
  } catch (err) {
    console.error('PATCH /api/programs/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update program' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  const hard = req.nextUrl.searchParams.get('hard') === 'true';
  const db = getDb();

  if (hard) {
    db.delete(programs).where(eq(programs.id, numId)).run();
  } else {
    db.update(programs)
      .set({ isArchived: true, updatedAt: new Date().toISOString() })
      .where(eq(programs.id, numId))
      .run();
  }

  touchLastUpdated();
  return NextResponse.json({ ok: true });
}

import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { locationDistances, locations, programTypes, programs } from '@/db/schema';
import { getDistanceConnector } from './connectors/registry';
import { listDatesBetween } from './i18n';
import { buildSearchBlob, filterProgramsByQuery } from './search';
import { getAppSettings } from './settings-service';
import type {
  DistanceDTO,
  LocationDTO,
  LocationType,
  ProgramDTO,
  ProgramStatus,
  ProgramTypeDTO,
  SortMode,
} from './types';

function safeParseArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function mapLocationRow(row: typeof locations.$inferSelect): LocationDTO {
  return {
    id: row.id,
    parentId: row.parentId,
    nameHi: row.nameHi,
    nameEn: row.nameEn,
    type: row.type as LocationType,
    aliases: safeParseArray(row.aliases),
    latitude: row.latitude,
    longitude: row.longitude,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
  };
}

export function mapProgramTypeRow(row: typeof programTypes.$inferSelect): ProgramTypeDTO {
  return {
    id: row.id,
    nameHi: row.nameHi,
    nameEn: row.nameEn,
    nameHinglish: row.nameHinglish,
    colorHex: row.colorHex,
    sortOrder: row.sortOrder,
  };
}

export function mapDistanceRow(row: typeof locationDistances.$inferSelect): DistanceDTO {
  return {
    fromLocationId: row.fromLocationId,
    toLocationId: row.toLocationId,
    distanceKm: row.distanceKm,
    durationMin: row.durationMin,
    source: row.source,
    updatedAt: row.updatedAt,
  };
}

export function getAllLocations(): LocationDTO[] {
  const db = getDb();
  return db
    .select()
    .from(locations)
    .orderBy(asc(locations.sortOrder), asc(locations.nameEn))
    .all()
    .map(mapLocationRow);
}

export function getAllProgramTypes(): ProgramTypeDTO[] {
  const db = getDb();
  return db
    .select()
    .from(programTypes)
    .orderBy(asc(programTypes.sortOrder), asc(programTypes.id))
    .all()
    .map(mapProgramTypeRow);
}

export function getAllDistances(): DistanceDTO[] {
  const db = getDb();
  return db.select().from(locationDistances).all().map(mapDistanceRow);
}

export function computeProgramSearchBlob(
  input: {
    titleHi: string;
    titleEn: string;
    hostNameHi: string;
    hostNameEn: string;
    hostPrefix: string;
    hostRole: string;
    contactPerson: string;
    phoneNumbers: string[];
    venueHi: string;
    venueEn: string;
    addressDetail: string;
    wardNo: string;
    notes: string;
    locationId: number;
    cityGroupId?: number | null;
    programTypeId?: number | null;
  },
  locMap: Map<number, LocationDTO>,
  typeMap: Map<number, ProgramTypeDTO>
): string {
  const loc = locMap.get(input.locationId);
  const city = input.cityGroupId ? locMap.get(input.cityGroupId) : undefined;
  const pType = input.programTypeId ? typeMap.get(input.programTypeId) : undefined;
  return buildSearchBlob(
    [
      input.titleHi,
      input.titleEn,
      input.hostNameHi,
      input.hostNameEn,
      input.hostPrefix,
      input.hostRole,
      input.contactPerson,
      input.phoneNumbers.join(' '),
      input.venueHi,
      input.venueEn,
      input.addressDetail,
      input.wardNo,
      input.notes,
      loc?.nameHi,
      loc?.nameEn,
      city?.nameHi,
      city?.nameEn,
      pType?.nameHi,
      pType?.nameEn,
      pType?.nameHinglish,
    ],
    [...(loc?.aliases ?? []), ...(city?.aliases ?? [])]
  );
}

export function hydrateProgramRow(
  row: typeof programs.$inferSelect,
  locMap: Map<number, LocationDTO>,
  typeMap: Map<number, ProgramTypeDTO>
): ProgramDTO {
  return {
    id: row.id,
    programTypeId: row.programTypeId,
    locationId: row.locationId,
    cityGroupId: row.cityGroupId,
    titleHi: row.titleHi,
    titleEn: row.titleEn,
    hostPrefix: row.hostPrefix,
    hostNameHi: row.hostNameHi,
    hostNameEn: row.hostNameEn,
    hostRole: row.hostRole,
    contactPerson: row.contactPerson,
    phoneNumbers: safeParseArray(row.phoneNumbers),
    venueHi: row.venueHi,
    venueEn: row.venueEn,
    addressDetail: row.addressDetail,
    wardNo: row.wardNo,
    startDate: row.startDate,
    endDate: row.endDate,
    startTime: row.startTime,
    endTime: row.endTime,
    timeMode: row.timeMode as ProgramDTO['timeMode'],
    timeNoteHi: row.timeNoteHi,
    timeNoteEn: row.timeNoteEn,
    isHighlighted: row.isHighlighted,
    priority: row.priority as ProgramDTO['priority'],
    status: row.status as ProgramStatus,
    delegatedTo: row.delegatedTo,
    notes: row.notes,
    isArchived: row.isArchived,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    location: locMap.get(row.locationId),
    cityGroup: row.cityGroupId ? locMap.get(row.cityGroupId) ?? null : null,
    programType: row.programTypeId ? typeMap.get(row.programTypeId) ?? null : null,
  };
}

export interface ProgramQueryParams {
  dateFrom?: string;
  dateTo?: string;
  expandDays?: boolean;
  q?: string;
  cityId?: number | null;
  typeId?: number | null;
  timeSlot?: 'all' | 'morning' | 'afternoon' | 'evening' | 'night' | 'unspecified';
  highlightedOnly?: boolean;
  status?: string;
  includeArchived?: boolean;
  sort?: SortMode;
  fromLocationId?: number | null;
}

export async function queryPrograms(params: ProgramQueryParams = {}): Promise<ProgramDTO[]> {
  const db = getDb();
  const appSettings = getAppSettings();
  const allLocs = getAllLocations();
  const allTypes = getAllProgramTypes();
  const allDists = getAllDistances();

  const locMap = new Map(allLocs.map((l) => [l.id, l]));
  const typeMap = new Map(allTypes.map((t) => [t.id, t]));

  const rawRows = db.select().from(programs).all();
  let items = rawRows
    .filter((r) => (params.includeArchived ? true : !r.isArchived))
    .map((r) => hydrateProgramRow(r, locMap, typeMap));

  // Filter by date window (multi-day overlap)
  if (params.dateFrom) {
    items = items.filter((p) => p.endDate >= params.dateFrom!);
  }
  if (params.dateTo) {
    items = items.filter((p) => p.startDate <= params.dateTo!);
  }

  // City / Location filter (matches locationId, cityGroupId, or parent town)
  if (params.cityId) {
    const cid = params.cityId;
    items = items.filter(
      (p) =>
        p.locationId === cid ||
        p.cityGroupId === cid ||
        p.location?.parentId === cid
    );
  }

  // Program type filter
  if (params.typeId) {
    items = items.filter((p) => p.programTypeId === params.typeId);
  }

  // Highlight filter
  if (params.highlightedOnly) {
    items = items.filter((p) => p.isHighlighted);
  }

  // Status filter
  if (params.status && params.status !== 'all') {
    items = items.filter((p) => p.status === params.status);
  }

  // Time slot filter
  if (params.timeSlot && params.timeSlot !== 'all') {
    items = items.filter((p) => {
      if (params.timeSlot === 'unspecified') {
        return p.timeMode === 'unspecified' || !p.startTime;
      }
      if (!p.startTime) return false;
      const hour = Number(p.startTime.split(':')[0]);
      if (params.timeSlot === 'morning') return hour < 12;
      if (params.timeSlot === 'afternoon') return hour >= 12 && hour < 16;
      if (params.timeSlot === 'evening') return hour >= 16 && hour < 20;
      if (params.timeSlot === 'night') return hour >= 20;
      return true;
    });
  }

  // Search query (cross-script HI / EN / Hinglish / aliases / phone / fuzzy)
  if (params.q && params.q.trim()) {
    items = filterProgramsByQuery(items, params.q, locMap);
  }

  // Expand multi-day events into active dates inside the requested window
  let expanded: ProgramDTO[] = [];
  if (params.expandDays && params.dateFrom && params.dateTo) {
    const windowDates = listDatesBetween(params.dateFrom, params.dateTo);
    for (const activeDate of windowDates) {
      for (const p of items) {
        if (p.startDate <= activeDate && p.endDate >= activeDate) {
          const allEventDates = listDatesBetween(p.startDate, p.endDate);
          const dayIdx = allEventDates.indexOf(activeDate);
          expanded.push({
            ...p,
            activeDate,
            dayNumber: dayIdx >= 0 ? dayIdx + 1 : 1,
            totalDays: allEventDates.length,
            isClosingDay: p.endDate === activeDate && allEventDates.length > 1,
          });
        }
      }
    }
  } else {
    expanded = items.map((p) => {
      const totalDays = listDatesBetween(p.startDate, p.endDate).length;
      return {
        ...p,
        activeDate: params.dateFrom && p.startDate < params.dateFrom ? params.dateFrom : p.startDate,
        dayNumber: 1,
        totalDays,
        isClosingDay: totalDays > 1 && p.endDate === (params.dateFrom ?? p.startDate),
      };
    });
  }

  // Distance enrichment via active DistanceConnector
  const fromLocId = params.fromLocationId ?? appSettings.baseLocationId;
  if (fromLocId && locMap.has(fromLocId)) {
    const fromLoc = locMap.get(fromLocId)!;
    const distConnector = getDistanceConnector(appSettings.distanceConnector);
    const manualLookup = (a: number, b: number) => {
      const hit = allDists.find(
        (d) =>
          (d.fromLocationId === a && d.toLocationId === b) ||
          (d.fromLocationId === b && d.toLocationId === a)
      );
      return hit ? { distanceKm: hit.distanceKm, durationMin: hit.durationMin } : null;
    };

    for (const p of expanded) {
      const targetLoc = locMap.get(p.locationId) ?? (p.cityGroupId ? locMap.get(p.cityGroupId) : undefined);
      if (!targetLoc) continue;
      const dist = await distConnector.calculate(fromLoc, targetLoc, manualLookup);
      if (dist) {
        p.distanceKm = dist.distanceKm;
        p.durationMin = dist.durationMin;
        p.distanceSource = dist.source;
      } else {
        p.distanceKm = null;
        p.durationMin = null;
        p.distanceSource = null;
      }
    }
  }

  // Sort items
  const sortMode: SortMode = params.sort ?? 'city';
  expanded.sort((a, b) => comparePrograms(a, b, sortMode));
  return expanded;
}

export function comparePrograms(a: ProgramDTO, b: ProgramDTO, sort: SortMode): number {
  const dateA = a.activeDate || a.startDate;
  const dateB = b.activeDate || b.startDate;
  const dateCmp = sort === 'date_desc' ? dateB.localeCompare(dateA) : dateA.localeCompare(dateB);
  if (dateCmp !== 0) return dateCmp;

  const cityOrder = (p: ProgramDTO) =>
    p.cityGroup?.sortOrder ?? p.location?.sortOrder ?? 999;

  const cityName = (p: ProgramDTO) =>
    (p.cityGroup?.nameHi ?? p.location?.nameHi ?? '').trim();

  const personSortKey = (p: ProgramDTO) => {
    const raw = (p.hostNameHi || p.hostNameEn || p.contactPerson || p.titleHi || p.titleEn || '').trim();
    return raw
      .replace(/^(स्व\.?\s*श्री|स्व\.?|शोका\.?|द्वारा|आयोजक|श्री|श्रीमती|सुश्री|पं\.?|डॉ\.?|late\s+shri|shri|smt\.?|dr\.?|mr\.?|mrs\.?)\s+/i, '')
      .replace(/^[\s–\-.,:]+/, '')
      .trim();
  };

  const timeKey = (p: ProgramDTO) =>
    p.timeMode === 'unspecified' || !p.startTime ? '99:99' : p.startTime;

  if (sort === 'city_alpha') {
    const nc = cityName(a).localeCompare(cityName(b), 'hi');
    if (nc !== 0) return nc;
    if (a.isHighlighted !== b.isHighlighted) return a.isHighlighted ? -1 : 1;
    return timeKey(a).localeCompare(timeKey(b));
  }

  if (sort === 'person' || sort === 'person_desc') {
    const pa = personSortKey(a);
    const pb = personSortKey(b);
    if (!pa && pb) return 1;
    if (pa && !pb) return -1;
    const pc = pa.localeCompare(pb, 'hi');
    if (pc !== 0) return sort === 'person_desc' ? -pc : pc;
    return timeKey(a).localeCompare(timeKey(b));
  }

  if (sort === 'time') {
    const tc = timeKey(a).localeCompare(timeKey(b));
    if (tc !== 0) return tc;
    return cityOrder(a) - cityOrder(b);
  }

  if (sort === 'time_desc') {
    const aUnset = a.timeMode === 'unspecified' || !a.startTime;
    const bUnset = b.timeMode === 'unspecified' || !b.startTime;
    if (aUnset !== bUnset) return aUnset ? 1 : -1;
    const tc = (b.startTime || '').localeCompare(a.startTime || '');
    if (tc !== 0) return tc;
    return cityOrder(a) - cityOrder(b);
  }

  if (sort === 'date_desc') {
    return timeKey(a).localeCompare(timeKey(b));
  }

  if (sort === 'distance') {
    const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
    const db = b.distanceKm ?? Number.POSITIVE_INFINITY;
    if (da !== db) return da - db;
    return timeKey(a).localeCompare(timeKey(b));
  }

  if (sort === 'highlight') {
    if (a.isHighlighted !== b.isHighlighted) return a.isHighlighted ? -1 : 1;
    const cc = cityOrder(a) - cityOrder(b);
    if (cc !== 0) return cc;
    return timeKey(a).localeCompare(timeKey(b));
  }

  if (sort === 'ending_soon') {
    const aClosing = a.isClosingDay ? 0 : 1;
    const bClosing = b.isClosingDay ? 0 : 1;
    if (aClosing !== bClosing) return aClosing - bClosing;
    const endCmp = a.endDate.localeCompare(b.endDate);
    if (endCmp !== 0) return endCmp;
    return timeKey(a).localeCompare(timeKey(b));
  }

  // Default: Classic city-grouped route order, starred items on top inside each city, then time, then id
  const cc = cityOrder(a) - cityOrder(b);
  if (cc !== 0) return cc;
  if (a.isHighlighted !== b.isHighlighted) return a.isHighlighted ? -1 : 1;
  const tc = timeKey(a).localeCompare(timeKey(b));
  if (tc !== 0) return tc;
  return a.id - b.id;
}

export function findPossibleDuplicates(input: {
  phoneNumbers: string[];
  hostNameHi: string;
  locationId: number;
  startDate: string;
  endDate: string;
  excludeId?: number;
}): ProgramDTO[] {
  const db = getDb();
  const locMap = new Map(getAllLocations().map((l) => [l.id, l]));
  const typeMap = new Map(getAllProgramTypes().map((t) => [t.id, t]));
  const rows = db.select().from(programs).where(eq(programs.isArchived, false)).all();

  const matches: ProgramDTO[] = [];
  for (const r of rows) {
    if (input.excludeId && r.id === input.excludeId) continue;
    const dateOverlap = r.endDate >= input.startDate && r.startDate <= input.endDate;
    if (!dateOverlap) continue;
    const rPhones = safeParseArray(r.phoneNumbers);
    const sharedPhone =
      input.phoneNumbers.length > 0 &&
      input.phoneNumbers.some((ph) => ph && rPhones.includes(ph));
    const sameHostAndLoc =
      r.locationId === input.locationId &&
      input.hostNameHi.trim().length > 2 &&
      r.hostNameHi.includes(input.hostNameHi.trim());

    if (sharedPhone || sameHostAndLoc) {
      matches.push(hydrateProgramRow(r, locMap, typeMap));
    }
  }
  return matches.slice(0, 3);
}

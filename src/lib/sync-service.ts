import crypto from 'node:crypto';
import os from 'node:os';
import QRCode from 'qrcode';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { locations, mobileNotes, programs } from '@/db/schema';
import { transliterateDevanagariToLatin } from './connectors/transliteration';
import { getTodayIso } from './i18n';
import { OFFLINE_CITIES } from './india-cities';
import { parseQuickNote } from './note-parser';
import {
  computeProgramSearchBlob,
  findPossibleDuplicates,
  getAllLocations,
  getAllProgramTypes,
} from './programs-service';
import { matchesLocationQuery, normalizeSearchToken } from './search';
import { getAppSettings, touchLastUpdated, updateAppSettings } from './settings-service';
import type { LocationDTO, MobileNoteDTO, MobileNoteStatus, SyncInfoDTO, TimeMode } from './types';
import { isValidIsoDate, normalizeIndianPhone } from './validation';
import Sanscript from '@indic-transliteration/sanscript';

export interface ResolvedCity {
  matchedLocationId: number | null;
  nameHi: string;
  nameEn: string;
  aliases: string[];
  source: 'db' | 'offline_dict' | 'transliterated' | 'raw';
}

export function resolveCityFromText(input: string, allLocs: LocationDTO[]): ResolvedCity | null {
  const raw = input.trim();
  if (!raw) return null;
  const norm = normalizeSearchToken(raw);
  const hasDevanagari = /[\u0900-\u097F]/.test(raw);

  // 1. Exact or alias match inside existing database locations
  const exactDb = allLocs.find(
    (l) =>
      normalizeSearchToken(l.nameHi) === norm ||
      normalizeSearchToken(l.nameEn) === norm ||
      l.aliases.some((a) => normalizeSearchToken(a) === norm)
  );
  if (exactDb) {
    return {
      matchedLocationId: exactDb.id,
      nameHi: exactDb.nameHi,
      nameEn: exactDb.nameEn,
      aliases: exactDb.aliases,
      source: 'db',
    };
  }

  // Substring/alias check inside DB (min 3 chars)
  if (norm.length >= 3) {
    const partialDb = allLocs.find((l) => matchesLocationQuery(l, raw));
    if (partialDb) {
      return {
        matchedLocationId: partialDb.id,
        nameHi: partialDb.nameHi,
        nameEn: partialDb.nameEn,
        aliases: partialDb.aliases,
        source: 'db',
      };
    }
  }

  // 2. Curated offline MP/India cities dictionary (e.g. "Pipariya" -> "पिपरिया")
  const dictHit = OFFLINE_CITIES.find(
    (c) =>
      normalizeSearchToken(c.nameHi) === norm ||
      normalizeSearchToken(c.nameEn) === norm ||
      (c.aliases ?? []).some((a) => normalizeSearchToken(a) === norm)
  );
  if (dictHit) {
    // Maybe Hindi name already exists in DB even if English alias didn't
    const dbByHi = allLocs.find(
      (l) => normalizeSearchToken(l.nameHi) === normalizeSearchToken(dictHit.nameHi)
    );
    if (dbByHi) {
      return {
        matchedLocationId: dbByHi.id,
        nameHi: dbByHi.nameHi,
        nameEn: dbByHi.nameEn,
        aliases: Array.from(new Set([...dbByHi.aliases, raw])),
        source: 'db',
      };
    }
    return {
      matchedLocationId: null,
      nameHi: dictHit.nameHi,
      nameEn: dictHit.nameEn,
      aliases: Array.from(new Set([dictHit.nameEn, raw, ...(dictHit.aliases ?? [])])),
      source: 'offline_dict',
    };
  }

  // 3. Unknown English village/city name -> offline phonetic transliteration fallback
  if (!hasDevanagari) {
    let hiGuess = raw;
    try {
      const hint = raw
        .toLowerCase()
        .replace(/ee/g, 'I')
        .replace(/oo/g, 'U')
        .replace(/aa/g, 'A');
      const conv = Sanscript.t(hint, 'itrans', 'devanagari');
      if (conv) hiGuess = conv;
    } catch {
      // keep raw
    }
    return {
      matchedLocationId: null,
      nameHi: hiGuess,
      nameEn: raw,
      aliases: [raw],
      source: 'transliterated',
    };
  }

  // 4. Unknown Hindi name -> auto-generate English/romanized alias
  return {
    matchedLocationId: null,
    nameHi: raw,
    nameEn: transliterateDevanagariToLatin(raw) || raw,
    aliases: [raw],
    source: 'raw',
  };
}

export function getLocalLanIps(): string[] {
  const ifaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const name of Object.keys(ifaces)) {
    for (const info of ifaces[name] ?? []) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  // Prefer typical Wi-Fi/LAN ranges (192.168.*, 10.*, 172.16-31.*)
  ips.sort((a, b) => {
    const score = (ip: string) =>
      ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : ip.startsWith('172.') ? 2 : 3;
    return score(a) - score(b);
  });
  return ips;
}

export function ensureSyncPin(): string {
  const s = getAppSettings();
  if (/^\d{6}$/.test(s.syncPin)) return s.syncPin;
  const generated = String(crypto.randomInt(100000, 999999));
  updateAppSettings({ syncPin: generated });
  return generated;
}

export function regenerateSyncPin(): string {
  const generated = String(crypto.randomInt(100000, 999999));
  updateAppSettings({ syncPin: generated });
  return generated;
}

export async function getSyncInfo(port = 3000): Promise<SyncInfoDTO> {
  const settings = getAppSettings();
  const syncPin = ensureSyncPin();
  const lanIps = getLocalLanIps();
  const host = lanIps[0] ?? '127.0.0.1';
  const primaryUrl = `http://${host}:${port}/mobile?pin=${syncPin}`;
  const qrDataUrl = await QRCode.toDataURL(primaryUrl, {
    width: 240,
    margin: 2,
    color: { dark: '#1E3A5F', light: '#FFFFFF' },
  });

  const db = getDb();
  const pendingCount = db
    .select()
    .from(mobileNotes)
    .where(eq(mobileNotes.status, 'pending_review'))
    .all().length;

  return {
    lanIps,
    port,
    primaryUrl,
    syncPin,
    autoImportMobileNotes: settings.autoImportMobileNotes,
    pendingCount,
    qrDataUrl,
  };
}

export function mapMobileNoteRow(row: typeof mobileNotes.$inferSelect): MobileNoteDTO {
  let phones: string[] = [];
  try {
    const parsed = JSON.parse(row.phoneNumbers || '[]');
    if (Array.isArray(parsed)) phones = parsed.map(String);
  } catch {
    phones = [];
  }

  let hasDuplicateWarning = false;
  if (row.status === 'pending_review' && row.matchedLocationId && row.eventDate) {
    const dupes = findPossibleDuplicates({
      phoneNumbers: phones,
      hostNameHi: row.hostNameHi,
      locationId: row.matchedLocationId,
      startDate: row.eventDate,
      endDate: row.endDate || row.eventDate,
    });
    hasDuplicateWarning = dupes.length > 0;
  }

  return {
    id: row.id,
    clientNoteId: row.clientNoteId,
    deviceLabel: row.deviceLabel,
    rawText: row.rawText,
    titleHi: row.titleHi,
    hostNameHi: row.hostNameHi,
    venueHi: row.venueHi,
    locationText: row.locationText,
    matchedLocationId: row.matchedLocationId,
    phoneNumbers: phones,
    eventDate: row.eventDate,
    endDate: row.endDate,
    startTime: row.startTime,
    endTime: row.endTime,
    timeMode: row.timeMode as TimeMode,
    isHighlighted: row.isHighlighted,
    status: row.status as MobileNoteStatus,
    linkedProgramId: row.linkedProgramId,
    hasDuplicateWarning,
    createdOnPhoneAt: row.createdOnPhoneAt,
    receivedAt: row.receivedAt,
  };
}

export function listMobileNotes(): MobileNoteDTO[] {
  const db = getDb();
  return db
    .select()
    .from(mobileNotes)
    .orderBy(desc(mobileNotes.id))
    .limit(150)
    .all()
    .map(mapMobileNoteRow);
}

export interface IncomingMobileNote {
  clientNoteId: string;
  deviceLabel?: string;
  rawText: string;
  titleHi?: string;
  hostNameHi?: string;
  venueHi?: string;
  locationText?: string;
  phoneNumbers?: string[];
  eventDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  timeMode?: TimeMode;
  isHighlighted?: boolean;
  createdOnPhoneAt?: string;
}

export function promoteMobileNoteToProgram(
  noteId: number,
  options?: { cityNameHi?: string }
): { programId: number; createdCityName?: string } {
  const db = getDb();
  const note = db.select().from(mobileNotes).where(eq(mobileNotes.id, noteId)).get();
  if (!note) throw new Error('Mobile note not found');
  if (note.linkedProgramId) {
    return { programId: note.linkedProgramId };
  }

  let allLocs = getAllLocations();
  const allTypes = getAllProgramTypes();
  const fallbackLoc = allLocs[0];
  if (!fallbackLoc) throw new Error('No location exists in database');

  let createdCityName: string | undefined;
  let loc = note.matchedLocationId
    ? allLocs.find((l) => l.id === note.matchedLocationId)
    : undefined;

  // Never silently dump an unknown city under Narmadapuram — resolve or auto-create it!
  if (!loc) {
    const candidateText = options?.cityNameHi?.trim() || note.locationText.trim();
    if (candidateText) {
      const resolved = resolveCityFromText(candidateText, allLocs);
      if (resolved?.matchedLocationId) {
        loc = allLocs.find((l) => l.id === resolved.matchedLocationId);
      } else if (resolved) {
        const finalNameHi = options?.cityNameHi?.trim() || resolved.nameHi;
        const origAliases = Array.from(
          new Set([
            ...resolved.aliases,
            ...(note.locationText.trim() ? [note.locationText.trim()] : []),
          ])
        );
        const insertedLoc = db
          .insert(locations)
          .values({
            parentId: null,
            nameHi: finalNameHi,
            nameEn: resolved.nameEn,
            type: 'town',
            aliases: JSON.stringify(origAliases),
            latitude: null,
            longitude: null,
            sortOrder: 90,
            isActive: true,
          })
          .returning()
          .get();
        allLocs = getAllLocations();
        loc = allLocs.find((l) => l.id === insertedLoc.id);
        createdCityName = finalNameHi;
      }
    }
  }

  if (!loc) loc = fallbackLoc;
  const locMap = new Map(allLocs.map((l) => [l.id, l]));
  const typeMap = new Map(allTypes.map((t) => [t.id, t]));
  const cityGroupId = loc.parentId ?? loc.id;

  let phones: string[] = [];
  try {
    phones = JSON.parse(note.phoneNumbers || '[]');
  } catch {
    phones = [];
  }

  const today = getTodayIso();
  const startDate = isValidIsoDate(note.eventDate) ? note.eventDate : today;
  const endDate =
    isValidIsoDate(note.endDate) && note.endDate >= startDate ? note.endDate : startDate;

  const titleHi = note.titleHi.trim() || note.rawText.trim().slice(0, 100) || 'नया कार्यक्रम';
  const venueHi = note.venueHi.trim() || note.locationText.trim() || loc.nameHi;
  const now = new Date().toISOString();

  const searchBlob = computeProgramSearchBlob(
    {
      titleHi,
      titleEn: '',
      hostNameHi: note.hostNameHi,
      hostNameEn: '',
      hostPrefix: '',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: phones,
      venueHi,
      venueEn: '',
      addressDetail: '',
      wardNo: '',
      notes: note.rawText,
      locationId: loc.id,
      cityGroupId,
      programTypeId: null,
    },
    locMap,
    typeMap
  );

  const inserted = db
    .insert(programs)
    .values({
      programTypeId: null,
      locationId: loc.id,
      cityGroupId,
      titleHi,
      titleEn: '',
      hostPrefix: '',
      hostNameHi: note.hostNameHi,
      hostNameEn: '',
      hostRole: '',
      contactPerson: '',
      phoneNumbers: JSON.stringify(phones),
      venueHi,
      venueEn: '',
      addressDetail: '',
      wardNo: '',
      startDate,
      endDate,
      startTime: note.startTime,
      endTime: note.endTime,
      timeMode: note.timeMode,
      timeNoteHi: '',
      timeNoteEn: '',
      isHighlighted: note.isHighlighted,
      priority: 'normal',
      status: 'pending',
      delegatedTo: '',
      notes: note.rawText,
      searchBlob,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .get();

  db.update(mobileNotes)
    .set({ status: 'imported', linkedProgramId: inserted.id })
    .where(eq(mobileNotes.id, noteId))
    .run();

  touchLastUpdated();
  return { programId: inserted.id, createdCityName };
}

export function ingestMobileNotes(
  notes: IncomingMobileNote[],
  defaultDeviceLabel = 'PA Phone'
): {
  syncedIds: string[];
  createdCount: number;
  duplicateSkipped: number;
  autoImportedCount: number;
} {
  const db = getDb();
  const settings = getAppSettings();
  const allLocs = getAllLocations();
  const now = new Date().toISOString();

  const syncedIds: string[] = [];
  let createdCount = 0;
  let duplicateSkipped = 0;
  let autoImportedCount = 0;

  for (const incoming of notes) {
    const clientNoteId = String(incoming.clientNoteId || '').trim();
    const incomingTitle = String(incoming.titleHi || '').trim();
    const rawText = String(incoming.rawText || '').trim();
    if (!clientNoteId || (!rawText && !incomingTitle)) continue;

    // Idempotent check: already synced before? Return as synced without duplicating!
    const existing = db
      .select()
      .from(mobileNotes)
      .where(eq(mobileNotes.clientNoteId, clientNoteId))
      .get();
    if (existing) {
      syncedIds.push(clientNoteId);
      duplicateSkipped += 1;
      continue;
    }

    const parsed = parseQuickNote(rawText || incomingTitle, allLocs);
    const manualPhones = (incoming.phoneNumbers ?? [])
      .map(normalizeIndianPhone)
      .filter((p) => /^[6-9]\d{9}$/.test(p));
    const finalPhones = manualPhones.length > 0 ? manualPhones : parsed.phoneNumbers;

    // Smart multi-layer city resolution (DB aliases -> OFFLINE_CITIES -> transliteration)
    let matchedLocationId = parsed.matchedLocationId;
    let locationText = incoming.locationText?.trim() || parsed.locationText;
    if (locationText) {
      const resolved = resolveCityFromText(locationText, allLocs);
      if (resolved) {
        matchedLocationId = resolved.matchedLocationId;
        locationText = resolved.nameHi;
      }
    }

    const eventDate =
      incoming.eventDate && isValidIsoDate(incoming.eventDate)
        ? incoming.eventDate
        : parsed.eventDate;
    const endDate =
      incoming.endDate && isValidIsoDate(incoming.endDate) && incoming.endDate >= eventDate
        ? incoming.endDate
        : eventDate;

    const inserted = db
      .insert(mobileNotes)
      .values({
        clientNoteId,
        deviceLabel: incoming.deviceLabel?.trim() || defaultDeviceLabel,
        rawText,
        titleHi: incomingTitle || parsed.titleHi,
        hostNameHi: incoming.hostNameHi?.trim() || '',
        venueHi: incoming.venueHi?.trim() || parsed.venueHi,
        locationText,
        matchedLocationId,
        phoneNumbers: JSON.stringify(finalPhones),
        eventDate,
        endDate,
        startTime: incoming.startTime ?? parsed.startTime,
        endTime: incoming.endTime ?? parsed.endTime,
        timeMode: incoming.timeMode ?? parsed.timeMode,
        isHighlighted:
          incoming.isHighlighted !== undefined ? incoming.isHighlighted : parsed.isHighlighted,
        status: 'pending_review',
        linkedProgramId: null,
        createdOnPhoneAt: incoming.createdOnPhoneAt || now,
        receivedAt: now,
      })
      .returning()
      .get();

    syncedIds.push(clientNoteId);
    createdCount += 1;

    if (settings.autoImportMobileNotes) {
      promoteMobileNoteToProgram(inserted.id);
      autoImportedCount += 1;
    }
  }

  return { syncedIds, createdCount, duplicateSkipped, autoImportedCount };
}

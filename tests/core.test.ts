import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import {
  HaversineConnector,
  ManualDistanceConnector,
  calculateHaversineKm,
} from '@/lib/connectors/distance';
import { OfflineGlossaryConnector } from '@/lib/connectors/translation';
import { OfflinePhoneticConnector } from '@/lib/connectors/transliteration';
import { generateScheduleWorkbook } from '@/lib/excel';
import { formatDayHeading, formatTimeDisplay, listDatesBetween } from '@/lib/i18n';
import { parseQuickNote } from '@/lib/note-parser';
import { resolveCityFromText } from '@/lib/sync-service';
import { comparePrograms } from '@/lib/programs-service';
import { filterProgramsByQuery } from '@/lib/search';
import { DEFAULT_SETTINGS, type LocationDTO, type ProgramDTO } from '@/lib/types';
import { isValidIsoDate, programInputSchema, validatePhoneList } from '@/lib/validation';

const locNarmadapuram: LocationDTO = {
  id: 1,
  parentId: null,
  nameHi: 'नर्मदापुरम',
  nameEn: 'Narmadapuram',
  type: 'city',
  aliases: ['Narmadapuram', 'Hoshangabad', 'होशंगाबाद'],
  latitude: 22.7524,
  longitude: 77.7241,
  sortOrder: 10,
  isActive: true,
};

const locMakhanNagar: LocationDTO = {
  id: 2,
  parentId: null,
  nameHi: 'माखननगर',
  nameEn: 'Makhan Nagar (Babai)',
  type: 'town',
  aliases: ['Makhan Nagar', 'Babai', 'Barbi', 'बाबई', 'माखननग'],
  latitude: 22.7073,
  longitude: 77.9355,
  sortOrder: 30,
  isActive: true,
};

const samplePrograms: ProgramDTO[] = [
  {
    id: 1,
    programTypeId: null,
    locationId: 2,
    cityGroupId: 2,
    titleHi: 'भण्डारा',
    titleEn: 'Bhandara',
    hostPrefix: '',
    hostNameHi: 'श्री नीतेश राजपूत',
    hostNameEn: 'Shri Nitesh Rajput',
    hostRole: '',
    contactPerson: '',
    phoneNumbers: ['9926723048'],
    venueHi: 'ग्राम मारागांव',
    venueEn: 'Village Maragaon',
    addressDetail: '',
    wardNo: '',
    startDate: '2026-12-26',
    endDate: '2026-12-26',
    startTime: '12:00',
    endTime: '',
    timeMode: 'open_ended',
    timeNoteHi: 'दोप. 12 से।',
    timeNoteEn: '',
    isHighlighted: true,
    priority: 'normal',
    status: 'pending',
    delegatedTo: '',
    notes: '',
    isArchived: false,
    createdAt: '',
    updatedAt: '',
    location: locMakhanNagar,
    cityGroup: locMakhanNagar,
    activeDate: '2026-12-26',
    distanceKm: 28,
    durationMin: 45,
    distanceSource: 'manual',
  },
  {
    id: 2,
    programTypeId: null,
    locationId: 1,
    cityGroupId: 1,
    titleHi: 'श्रीमद् भागवत कथा',
    titleEn: 'Shrimad Bhagwat Katha',
    hostPrefix: '',
    hostNameHi: 'श्री रेवा सेवा समिति',
    hostNameEn: 'Shri Reva Seva Samiti',
    hostRole: '',
    contactPerson: 'श्री दिनेश',
    phoneNumbers: ['9098636841'],
    venueHi: 'मंगलवारा घाट नर्मदापुरम',
    venueEn: 'Mangalwara Ghat',
    addressDetail: '',
    wardNo: '',
    startDate: '2026-12-20',
    endDate: '2026-12-26',
    startTime: '14:00',
    endTime: '17:00',
    timeMode: 'exact',
    timeNoteHi: 'दोप. 02 से 5 तक।',
    timeNoteEn: '',
    isHighlighted: false,
    priority: 'high',
    status: 'pending',
    delegatedTo: '',
    notes: '',
    isArchived: false,
    createdAt: '',
    updatedAt: '',
    location: locNarmadapuram,
    cityGroup: locNarmadapuram,
    activeDate: '2026-12-26',
    distanceKm: 0,
    durationMin: 0,
    distanceSource: 'manual',
    isClosingDay: true,
  },
];

describe('Validation (catching manual sheet typos)', () => {
  it('rejects impossible date like 2026-13-26', () => {
    expect(isValidIsoDate('2026-13-26')).toBe(false);
    expect(isValidIsoDate('2026-12-26')).toBe(true);
  });

  it('rejects 11-digit phone typo like 91794288448', () => {
    const res = validatePhoneList(['91794288448', '9575861077', '7479449442']);
    expect(res.valid).toEqual(['9575861077', '7479449442']);
    expect(res.invalid).toEqual(['91794288448']);
  });

  it('rejects end date before start date', () => {
    const parsed = programInputSchema.safeParse({
      locationId: 1,
      titleHi: 'कथा',
      startDate: '2026-12-27',
      endDate: '2026-12-26',
    });
    expect(parsed.success).toBe(false);
  });
});

describe('Cross-script alias search', () => {
  const locMap = new Map<number, LocationDTO>([
    [1, locNarmadapuram],
    [2, locMakhanNagar],
  ]);

  it('matches Barbi, Babai, बाबई, and माखननगर to the same town', () => {
    for (const q of ['Barbi', 'Babai', 'बाबई', 'माखननगर']) {
      const hits = filterProgramsByQuery(samplePrograms, q, locMap);
      expect(hits.map((h) => h.id)).toContain(1);
      expect(hits.map((h) => h.id)).not.toContain(2);
    }
  });
});

describe('Sorting & Multi-day projection', () => {
  it('expands multi-day event across dates', () => {
    expect(listDatesBetween('2026-12-25', '2026-12-28')).toEqual([
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
    ]);
  });

  it('sorts properly by city, time, distance, and highlight', () => {
    const byCity = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'city'));
    expect(byCity[0].id).toBe(2); // Narmadapuram (10) before Makhan Nagar (30)

    const byTime = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'time'));
    expect(byTime[0].id).toBe(1); // 12:00 before 14:00

    const byDist = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'distance'));
    expect(byDist[0].id).toBe(2); // 0 km before 28 km

    const byHighlight = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'highlight'));
    expect(byHighlight[0].id).toBe(1); // highlighted first

    const byPerson = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'person'));
    // Strips 'श्री ' prefix: 'नीतेश राजपूत' (id 1) comes before 'रेवा सेवा समिति' (id 2)
    expect(byPerson[0].id).toBe(1);
    const byPersonDesc = [...samplePrograms].sort((a, b) => comparePrograms(a, b, 'person_desc'));
    expect(byPersonDesc[0].id).toBe(2);
  });

  it('formats Hindi & English headings and times cleanly', () => {
    expect(formatDayHeading('2026-12-26', 'hi')).toBe('कार्यक्रम 26.12.26 शनिवार');
    expect(formatTimeDisplay(samplePrograms[1], 'en')).toBe('2:00 PM – 5:00 PM');
  });
});

describe('Offline Connectors (Translation, Transliteration, Distance)', () => {
  it('translates known Hindi program terms offline', async () => {
    const c = new OfflineGlossaryConnector();
    const res = await c.translate('श्रीमद् भागवत कथा', 'hi', 'en');
    expect(res.text).toBe('Shrimad Bhagwat Katha');
    expect(res.provider).toBe('offline_glossary');
  });

  it('transliterates Hinglish words like babai & bhandara offline', async () => {
    const c = new OfflinePhoneticConnector();
    expect(await c.transliterateWord('bhandara', 'hi')).toContain('भण्डारा');
    expect(await c.transliterateWord('barbi', 'hi')).toContain('बाबई');
  });

  it('uses manual distance first, then Haversine estimate when enabled', async () => {
    const manual = new ManualDistanceConnector();
    expect(await manual.calculate(locNarmadapuram, locMakhanNagar)).toBeNull();

    const withLookup = await manual.calculate(locNarmadapuram, locMakhanNagar, () => ({
      distanceKm: 28,
      durationMin: 45,
    }));
    expect(withLookup?.distanceKm).toBe(28);

    const approx = new HaversineConnector();
    const est = await approx.calculate(locNarmadapuram, locMakhanNagar);
    expect(est?.source).toBe('haversine');
    expect(est?.isApproximate).toBe(true);
    expect(calculateHaversineKm(22.7524, 77.7241, 22.7073, 77.9355)).toBeGreaterThan(20);
  });
});

describe('Excel Export (A4 Portrait & Landscape)', () => {
  it('generates valid .xlsx with Hindi text, summary sheet, and landscape A4 pageSetup', async () => {
    const buf = await generateScheduleWorkbook({
      programs: samplePrograms,
      settings: DEFAULT_SETTINGS,
      orientation: 'landscape',
      layout: 'detailed',
      language: 'hi',
      groupByCity: true,
      showPhones: true,
      showDistance: true,
      showStatus: true,
      showNotes: true,
      showHighlightFill: true,
      dateFrom: '2026-12-26',
      dateTo: '2026-12-26',
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    expect(wb.worksheets.length).toBe(2);
    expect(wb.worksheets[0].name).toBe('कार्यक्रम सूची');
    expect(wb.worksheets[0].pageSetup.orientation).toBe('landscape');
    expect(wb.worksheets[0].pageSetup.paperSize).toBe(9);
    expect(wb.worksheets[1].name).toBe('सारांश');
  });
});

describe('Mobile Quick Note Parser (offline)', () => {
  it('extracts date, Hindi time, Indian phone, and alias city (Barbi -> माखननगर)', () => {
    const parsed = parseQuickNote(
      'भण्डारा 28.12.26 दोप. 2 से 5 बजे Barbi नीतेश राजपूत 9926723048',
      [locNarmadapuram, locMakhanNagar],
      '2026-12-26'
    );
    expect(parsed.eventDate).toBe('2026-12-28');
    expect(parsed.startTime).toBe('14:00');
    expect(parsed.endTime).toBe('17:00');
    expect(parsed.timeMode).toBe('exact');
    expect(parsed.phoneNumbers).toEqual(['9926723048']);
    expect(parsed.matchedLocationId).toBe(2);
    expect(parsed.locationText).toBe('माखननगर');
  });

  it('resolves English city names via DB aliases, offline MP dictionary, and transliteration', () => {
    const dbMatch = resolveCityFromText('Barbi', [locNarmadapuram, locMakhanNagar]);
    expect(dbMatch?.matchedLocationId).toBe(2);
    expect(dbMatch?.nameHi).toBe('माखननगर');

    const dictMatch = resolveCityFromText('Pipariya', [locNarmadapuram, locMakhanNagar]);
    expect(dictMatch?.source).toBe('offline_dict');
    expect(dictMatch?.nameHi).toBe('पिपरिया');
    expect(dictMatch?.aliases).toContain('Pipariya');

    const unknownMatch = resolveCityFromText('Kherkhedi', [locNarmadapuram]);
    expect(unknownMatch?.source).toBe('transliterated');
    expect(/[\u0900-\u097F]/.test(unknownMatch?.nameHi ?? '')).toBe(true);
    expect(unknownMatch?.nameEn).toBe('Kherkhedi');
  });
});

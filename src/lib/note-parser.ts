import { addDaysIso, getTodayIso } from './i18n';
import type { LocationDTO, TimeMode } from './types';
import { isValidIsoDate, normalizeIndianPhone } from './validation';

export interface ParsedMobileNote {
  titleHi: string;
  phoneNumbers: string[];
  eventDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timeMode: TimeMode;
  locationText: string;
  matchedLocationId: number | null;
  venueHi: string;
  isHighlighted: boolean;
}

const DEFAULT_FALLBACK_LOCATIONS: Array<{ nameHi: string; aliases: string[] }> = [
  { nameHi: 'नर्मदापुरम', aliases: ['narmadapuram', 'hoshangabad', 'होशंगाबाद'] },
  { nameHi: 'इटारसी', aliases: ['itarsi', 'etarsi'] },
  { nameHi: 'माखननगर', aliases: ['makhan nagar', 'makhannagar', 'babai', 'barbi', 'बाबई'] },
  { nameHi: 'सोहागपुर', aliases: ['sohagpur', 'suhagpur'] },
  { nameHi: 'शाहगंज', aliases: ['shahganj'] },
  { nameHi: 'पचमढ़ी', aliases: ['pachmarhi', 'pachmari'] },
  { nameHi: 'पिपरिया', aliases: ['pipariya', 'piparia'] },
  { nameHi: 'भोपाल', aliases: ['bhopal'] },
];

export function extractIndianPhones(text: string): string[] {
  const matches = text.match(/(?:\+?91[\s-]?)?[6-9](?:[\s-]?\d){9}/g) ?? [];
  const valid: string[] = [];
  for (const m of matches) {
    const norm = normalizeIndianPhone(m);
    if (/^[6-9]\d{9}$/.test(norm) && !valid.includes(norm)) {
      valid.push(norm);
    }
  }
  return valid;
}

export function extractDateIso(text: string, refDate = getTodayIso()): string {
  // YYYY-MM-DD
  const iso = text.match(/\b(20\d{2})-(0?[1-9]|1[0-2])-(0?[1-9]|[12]\d|3[01])\b/);
  if (iso) {
    const candidate = `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
    if (isValidIsoDate(candidate)) return candidate;
  }

  // DD.MM.YY or DD/MM/YYYY or DD-MM-YY
  const dmy = text.match(/\b(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](20\d{2}|\d{2})\b/);
  if (dmy) {
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    const candidate = `${year}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
    if (isValidIsoDate(candidate)) return candidate;
  }

  const lower = text.toLowerCase();
  if (text.includes('परसों') || lower.includes('parso')) {
    return addDaysIso(refDate, 2);
  }
  if (text.includes('कल') || lower.includes('kal') || lower.includes('tomorrow')) {
    return addDaysIso(refDate, 1);
  }
  if (text.includes('आज') || lower.includes('aaj') || lower.includes('today')) {
    return refDate;
  }
  return refDate;
}

function to24h(hour: number, minute: number, periodHint: string): string {
  let h = hour;
  const hint = periodHint.toLowerCase();
  if (hint === 'pm' || hint.includes('दोप') || hint.includes('dop') || hint.includes('शाम') || hint.includes('shaam') || hint.includes('sham') || hint.includes('रात') || hint.includes('raat')) {
    if (h >= 1 && h < 12) h += 12;
  } else if (hint === 'am' || hint.includes('सुबह') || hint.includes('subah')) {
    if (h === 12) h = 0;
  }
  h = Math.max(0, Math.min(23, h));
  const m = Math.max(0, Math.min(59, minute));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function extractTimeInfo(text: string): {
  startTime: string;
  endTime: string;
  timeMode: TimeMode;
} {
  // Range with Hindi/English period word: e.g. "दोप. 2 से 5", "14:00 - 17:00", "2 to 5 pm"
  const periodMatch = text.match(/(सुबह|दोप\.?|दोपहर|शाम|रात|subah|dop\.?|dopahar|shaam|sham|raat)/i);
  const period = periodMatch?.[1] ?? '';

  const rangeMatch = text.match(
    /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:से|to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i
  );
  if (rangeMatch) {
    const h1 = Number(rangeMatch[1]);
    const m1 = Number(rangeMatch[2] || 0);
    const p1 = rangeMatch[3] || rangeMatch[6] || period;
    const h2 = Number(rangeMatch[4]);
    const m2 = Number(rangeMatch[5] || 0);
    const p2 = rangeMatch[6] || period;
    if (h1 <= 23 && h2 <= 23) {
      return {
        startTime: to24h(h1, m1, p1),
        endTime: to24h(h2, m2, p2),
        timeMode: 'exact',
      };
    }
  }

  // Single 12h time with am/pm: "7pm", "10:30 am"
  const ampm = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (ampm) {
    return {
      startTime: to24h(Number(ampm[1]), Number(ampm[2] || 0), ampm[3]),
      endTime: '',
      timeMode: 'open_ended',
    };
  }

  // Hindi "बजे" pattern: "शाम 7 बजे", "दोप. 12 बजे से"
  const baje = text.match(/(?:(सुबह|दोप\.?|दोपहर|शाम|रात|subah|dop\.?|dopahar|shaam|sham|raat)\s*)?(\d{1,2})(?::(\d{2}))?\s*(?:बजे|baje)/i);
  if (baje) {
    const h = Number(baje[2]);
    if (h <= 23) {
      return {
        startTime: to24h(h, Number(baje[3] || 0), baje[1] || period),
        endTime: '',
        timeMode: 'open_ended',
      };
    }
  }

  // 24h HH:mm
  const hhmm = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (hhmm) {
    return {
      startTime: `${hhmm[1].padStart(2, '0')}:${hhmm[2]}`,
      endTime: '',
      timeMode: 'open_ended',
    };
  }

  return { startTime: '', endTime: '', timeMode: 'unspecified' };
}

export function parseQuickNote(
  rawText: string,
  locations: LocationDTO[] = [],
  refDate = getTodayIso()
): ParsedMobileNote {
  const clean = rawText.trim();
  const phoneNumbers = extractIndianPhones(clean);
  const eventDate = extractDateIso(clean, refDate);
  const { startTime, endTime, timeMode } = extractTimeInfo(clean);
  const lower = clean.toLowerCase();

  let matchedLocationId: number | null = null;
  let locationText = '';

  // Match against DB locations first (longest alias/name wins)
  const candidates: Array<{ id: number; label: string; token: string }> = [];
  for (const loc of locations) {
    candidates.push({ id: loc.id, label: loc.nameHi, token: loc.nameHi.toLowerCase() });
    candidates.push({ id: loc.id, label: loc.nameHi, token: loc.nameEn.toLowerCase() });
    for (const a of loc.aliases || []) {
      if (a.trim().length >= 3) {
        candidates.push({ id: loc.id, label: loc.nameHi, token: a.trim().toLowerCase() });
      }
    }
  }
  candidates.sort((a, b) => b.token.length - a.token.length);

  for (const c of candidates) {
    if (lower.includes(c.token)) {
      matchedLocationId = c.id;
      locationText = c.label;
      break;
    }
  }

  // Offline fallback list if locations aren't loaded yet on phone
  if (!locationText) {
    for (const fb of DEFAULT_FALLBACK_LOCATIONS) {
      if (lower.includes(fb.nameHi.toLowerCase()) || fb.aliases.some((a) => lower.includes(a))) {
        locationText = fb.nameHi;
        break;
      }
    }
  }

  const isHighlighted = /(!|★|जरूरी|महत्वपूर्ण|vip|urgent|imp\b)/i.test(clean);

  // First concise line becomes title
  const firstLine = clean.split(/\r?\n/)[0]?.trim() || clean;
  const titleHi = firstLine.length > 100 ? firstLine.slice(0, 100) + '…' : firstLine;

  return {
    titleHi,
    phoneNumbers,
    eventDate,
    endDate: eventDate,
    startTime,
    endTime,
    timeMode,
    locationText,
    matchedLocationId,
    venueHi: locationText,
    isHighlighted,
  };
}

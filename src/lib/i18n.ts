import type { ProgramDTO, ProgramStatus, UiLanguage } from './types';

export const UI_STRINGS: Record<UiLanguage, Record<string, string>> = {
  hi: {
    appName: 'कार्यक्रम सूची',
    appTagline: 'ऑफलाइन कार्यक्रम प्रबंधन',
    navSchedule: 'मुख्य सूची',
    navVisited: 'हो चुके',
    navPrint: 'प्रिंट (A4)',
    navLocations: 'स्थान',
    navBackups: 'बैकअप',
    navSettings: 'सेटिंग्स',
    searchPlaceholder: 'स्थान (जैसे Babai / माखननगर), नाम, कार्यक्रम या फ़ोन खोजें...',
    addProgram: 'नया कार्यक्रम',
    quickAddHint: 'Ctrl+N',
    exportExcel: 'Excel डाउनलोड',
    printA4: 'A4 प्रिंट',
    saveSnapshot: 'लिस्ट सेव करें',
    snapshotSaved: 'पिछली सूची का बैकअप सेव हो गया',
    allCities: 'सभी शहर / कस्बे',
    allTypes: 'सभी प्रकार',
    allTimes: 'सभी समय',
    allStatuses: 'सभी स्थिति',
    morning: 'सुबह (12 से पहले)',
    afternoon: 'दोपहर (12–4)',
    evening: 'शाम (4–8)',
    night: 'रात (8+)',
    unspecified: 'समय तय नहीं',
    highlightedOnly: 'केवल चिन्हित',
    sortBy: 'क्रम',
    sortCity: 'शहर अनुसार (रूट क्रम)',
    sortCityAlpha: 'शहर नाम अनुसार (अ → ह / A → Z)',
    sortPerson: 'व्यक्ति / आयोजक नाम (अ → ह)',
    sortPersonDesc: 'व्यक्ति / आयोजक नाम (ह → अ)',
    sortTime: 'समय (सुबह → रात)',
    sortTimeDesc: 'समय (रात → सुबह)',
    sortDateDesc: 'दिनांक (नया → पुराना)',
    sortDistance: 'दूरी अनुसार (पास → दूर)',
    sortHighlight: 'चिन्हित पहले',
    sortEndingSoon: 'समापन पहले',
    fromLocation: 'कहाँ से दूरी',
    dateFrom: 'दिनांक से',
    dateTo: 'दिनांक तक',
    singleDay: '1 दिन',
    twoDays: '2 दिन',
    thisWeek: '7 दिन',
    colSno: 'क्र.',
    colProgram: 'कार्यक्रम / आयोजक',
    colVenue: 'स्थान / पता',
    colTime: 'समय',
    colDate: 'दिनांक',
    colCity: 'शहर / कस्बा',
    colType: 'प्रकार',
    colPhone: 'फ़ोन नं.',
    colStatus: 'स्थिति',
    colDistance: 'दूरी',
    colNotes: 'टिप्पणी',
    noPrograms: 'इस फ़िल्टर में कोई कार्यक्रम नहीं मिला।',
    totalEvents: 'कुल कार्यक्रम',
    highlighted: 'चिन्हित',
    closingToday: 'आज समापन',
    pending: 'लंबित',
    confirmed: 'पुष्टि',
    visited: 'पूर्ण',
    skipped: 'नहीं जाना',
    delegated: 'प्रतिनिधि',
    edit: 'बदलें',
    duplicate: 'कॉपी',
    archive: 'हटाएं',
    cancel: 'रद्द करें',
    save: 'सेव करें',
    delete: 'हटाएं',
    resetFilters: 'फ़िल्टर साफ करें',
    dayLabel: 'दिन',
    closingBadge: 'समापन',
    startsBadge: 'प्रारंभ',
    updatedAt: 'अपडेट',
    printedAt: 'प्रिंट समय',
    approxDistance: 'अनुमानित',
    openInMaps: 'Maps',
    showArchived: 'हटाए गए दिखाएं',
    statusLabel: 'स्थिति',
    scheduleHeading: 'कार्यक्रम',
    saveAndAddMore: 'सेव + अगला जोड़ें',
    autoTranslate: 'HI ↔ EN अनुवाद',
    multiDay: 'कई दिन चलने वाला कार्यक्रम',
    stickyLocation: 'अगले कार्यक्रम के लिए शहर/दिनांक यही रखें',
    duplicateWarning: 'मिलता-जुलता कार्यक्रम पहले से मौजूद है',
    offlineReady: 'ऑफलाइन',
    km: 'कि.मी.',
    min: 'मिनट',
    resultsCount: 'परिणाम',
    markVisited: 'हो गया (Visited)',
    undoVisited: 'वापस लंबित करें',
    visitedHistory: 'पूर्ण कार्यक्रमों का इतिहास (Visited)',
    visitedSubtitle: 'यहाँ पहले से पूर्ण किए गए सभी कार्यक्रम दिनांक अनुसार सुरक्षित रहते हैं।',
    noVisitedYet: 'अभी कोई कार्यक्रम "हो गया" मार्क नहीं किया गया है।',
    markedVisitedToast: 'हो गया मार्क किया — "हो चुके" सूची में दिखेगा',
    markedPendingToast: 'वापस लंबित सूची में भेजा गया',
    allDates: 'सभी दिनांक',
    pendingOnly: 'केवल बाकी',
    visitedOnly: 'केवल हो चुके',
  },
  en: {
    appName: 'KaryaKram Suchi',
    appTagline: 'Offline Program Manager',
    markVisited: 'Mark Visited',
    undoVisited: 'Undo (Pending)',
    visitedHistory: 'Visited Programs History',
    visitedSubtitle: 'All previously visited programs are saved here across all dates.',
    noVisitedYet: 'No programs have been marked as visited yet.',
    markedVisitedToast: 'Marked as visited — saved in Visited list',
    markedPendingToast: 'Moved back to pending',
    allDates: 'All Dates',
    pendingOnly: 'Pending Only',
    visitedOnly: 'Visited Only',
    navSchedule: 'Schedule',
    navVisited: 'Visited',
    navPrint: 'Print (A4)',
    navLocations: 'Locations',
    navBackups: 'Backups',
    navSettings: 'Settings',
    searchPlaceholder: 'Search city (e.g. Babai / माखननगर), host, event or phone...',
    addProgram: 'Add Program',
    quickAddHint: 'Ctrl+N',
    exportExcel: 'Export Excel',
    printA4: 'Print A4',
    saveSnapshot: 'Save Snapshot',
    snapshotSaved: 'Previous list backup saved',
    allCities: 'All Cities / Towns',
    allTypes: 'All Types',
    allTimes: 'All Times',
    allStatuses: 'All Statuses',
    morning: 'Morning (<12)',
    afternoon: 'Afternoon (12–4)',
    evening: 'Evening (4–8)',
    night: 'Night (8+)',
    unspecified: 'Time TBD',
    highlightedOnly: 'Highlighted Only',
    sortBy: 'Sort',
    sortCity: 'By City (Route Order)',
    sortCityAlpha: 'By City Name (A → Z)',
    sortPerson: 'By Person / Host Name (A → Z)',
    sortPersonDesc: 'By Person / Host Name (Z → A)',
    sortTime: 'Time (Early → Late)',
    sortTimeDesc: 'Time (Late → Early)',
    sortDateDesc: 'Date (Newest First)',
    sortDistance: 'By Distance (Nearest)',
    sortHighlight: 'Highlighted First',
    sortEndingSoon: 'Ending Soon',
    fromLocation: 'Distance From',
    dateFrom: 'From',
    dateTo: 'To',
    singleDay: '1 Day',
    twoDays: '2 Days',
    thisWeek: '7 Days',
    colSno: 'S.No.',
    colProgram: 'Program / Host',
    colVenue: 'Venue / Address',
    colTime: 'Time',
    colDate: 'Date',
    colCity: 'City / Town',
    colType: 'Type',
    colPhone: 'Phone',
    colStatus: 'Status',
    colDistance: 'Dist.',
    colNotes: 'Notes',
    noPrograms: 'No programs match the current filters.',
    totalEvents: 'Total Events',
    highlighted: 'Highlighted',
    closingToday: 'Closing Today',
    pending: 'Pending',
    confirmed: 'Confirmed',
    visited: 'Visited',
    skipped: 'Skipped',
    delegated: 'Delegated',
    edit: 'Edit',
    duplicate: 'Copy',
    archive: 'Archive',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    resetFilters: 'Reset Filters',
    dayLabel: 'Day',
    closingBadge: 'Closing',
    startsBadge: 'Starts',
    updatedAt: 'Updated',
    printedAt: 'Printed',
    approxDistance: 'Approx.',
    openInMaps: 'Maps',
    showArchived: 'Show archived',
    statusLabel: 'Status',
    scheduleHeading: 'Program Schedule',
    saveAndAddMore: 'Save & Add Another',
    autoTranslate: 'HI ↔ EN Translate',
    multiDay: 'Multi-day program',
    stickyLocation: 'Keep city & date for next entry',
    duplicateWarning: 'A similar program already exists',
    offlineReady: 'Offline',
    km: 'km',
    min: 'min',
    resultsCount: 'items',
  },
  hinglish: {
    appName: 'KaryaKram Suchi',
    appTagline: 'Offline Karyakram Manager',
    navSchedule: 'Main List',
    navVisited: 'Ho Chuke',
    navPrint: 'Print (A4)',
    navLocations: 'Locations',
    navBackups: 'Backups',
    navSettings: 'Settings',
    markVisited: 'Ho Gaya (Visited)',
    undoVisited: 'Wapas Pending Karein',
    visitedHistory: 'Visited Karyakram History',
    visitedSubtitle: 'Pehle visit kiye gaye sabhi karyakram yahan date-wise saved rehte hain.',
    noVisitedYet: 'Abhi koi karyakram visited mark nahi hua hai.',
    markedVisitedToast: 'Visited mark ho gaya — "Ho Chuke" mein dikhega',
    markedPendingToast: 'Wapas pending kar diya',
    allDates: 'Sabhi Dates',
    pendingOnly: 'Sirf Pending',
    visitedOnly: 'Sirf Visited',
    searchPlaceholder: 'Jagah (jaise Babai / माखननगर), naam, program ya phone khojein...',
    addProgram: 'Naya Karyakram',
    quickAddHint: 'Ctrl+N',
    exportExcel: 'Excel Export',
    printA4: 'A4 Print',
    saveSnapshot: 'List Save Karein',
    snapshotSaved: 'Pichli list ka backup save ho gaya',
    allCities: 'Sabhi Shahar / Kasbe',
    allTypes: 'Sabhi Types',
    allTimes: 'Sabhi Time',
    allStatuses: 'Sabhi Status',
    morning: 'Subah (<12)',
    afternoon: 'Dopahar (12–4)',
    evening: 'Shaam (4–8)',
    night: 'Raat (8+)',
    unspecified: 'Time Fix Nahi',
    highlightedOnly: 'Sirf Chinhit',
    sortBy: 'Sort',
    sortCity: 'Shahar Wise (Route Order)',
    sortCityAlpha: 'Shahar Naam (A → Z)',
    sortPerson: 'Person / Aayojak Naam (A → Z)',
    sortPersonDesc: 'Person / Aayojak Naam (Z → A)',
    sortTime: 'Samay (Subah → Raat)',
    sortTimeDesc: 'Samay (Raat → Subah)',
    sortDateDesc: 'Tarikh (Naya → Purana)',
    sortDistance: 'Doori Wise (Paas → Door)',
    sortHighlight: 'Chinhit Pehle',
    sortEndingSoon: 'Samapan Pehle',
    fromLocation: 'Kahan Se Doori',
    dateFrom: 'Date Se',
    dateTo: 'Date Tak',
    singleDay: '1 Din',
    twoDays: '2 Din',
    thisWeek: '7 Din',
    colSno: 'No.',
    colProgram: 'Karyakram / Aayojak',
    colVenue: 'Jagah / Pata',
    colTime: 'Samay',
    colDate: 'Tarikh',
    colCity: 'Shahar',
    colType: 'Prakar',
    colPhone: 'Phone',
    colStatus: 'Status',
    colDistance: 'Doori',
    colNotes: 'Notes',
    noPrograms: 'Is filter mein koi karyakram nahi mila.',
    totalEvents: 'Total',
    highlighted: 'Chinhit',
    closingToday: 'Aaj Samapan',
    pending: 'Pending',
    confirmed: 'Confirmed',
    visited: 'Done',
    skipped: 'Skip',
    delegated: 'Delegated',
    edit: 'Edit',
    duplicate: 'Copy',
    archive: 'Hataayein',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    resetFilters: 'Filter Clear',
    dayLabel: 'Din',
    closingBadge: 'Samapan',
    startsBadge: 'Start',
    updatedAt: 'Update',
    printedAt: 'Print Time',
    approxDistance: 'Approx.',
    openInMaps: 'Maps',
    showArchived: 'Purane dikhaayein',
    statusLabel: 'Status',
    scheduleHeading: 'Karyakram Suchi',
    saveAndAddMore: 'Save + Agla Jodein',
    autoTranslate: 'HI ↔ EN Translate',
    multiDay: 'Multi-day karyakram',
    stickyLocation: 'Agle entry ke liye shahar/date yahi rakhein',
    duplicateWarning: 'Milta-julta karyakram pehle se hai',
    offlineReady: 'Offline',
    km: 'km',
    min: 'min',
    resultsCount: 'items',
  },
};

export function t(lang: UiLanguage, key: string): string {
  return UI_STRINGS[lang]?.[key] ?? UI_STRINGS.hi[key] ?? key;
}

const WEEKDAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_HINGLISH = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];

export function formatShortDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y.slice(2)}`;
}

export function formatDayHeading(dateStr: string, lang: 'hi' | 'en' | 'hinglish' | 'bilingual'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const wd = dt.getUTCDay();
  const short = formatShortDate(dateStr);

  if (lang === 'hi') return `कार्यक्रम ${short} ${WEEKDAYS_HI[wd]}`;
  if (lang === 'en') return `Schedule ${short} ${WEEKDAYS_EN[wd]}`;
  if (lang === 'hinglish') return `Karyakram ${short} ${WEEKDAYS_HINGLISH[wd]}`;
  return `कार्यक्रम ${short} ${WEEKDAYS_HI[wd]} (${WEEKDAYS_EN[wd]})`;
}

export function formatDateRangeCompact(start: string, end: string, lang: 'hi' | 'en' | 'bilingual'): string {
  if (!start) return '';
  if (!end || start === end) return formatShortDate(start);
  const s = start.split('-');
  const e = end.split('-');
  if (s[0] === e[0] && s[1] === e[1]) {
    if (lang === 'hi') return `शु. ${s[2]} से ${e[2]} तक`;
    if (lang === 'en') return `${s[2]}–${e[2]}.${s[1]}.${s[0].slice(2)}`;
    return `शु. ${s[2]} से ${e[2]} तक (${s[2]}–${e[2]}.${s[1]})`;
  }
  const sShort = formatShortDate(start);
  const eShort = formatShortDate(end);
  if (lang === 'hi') return `${sShort} से ${eShort} तक`;
  return `${sShort} – ${eShort}`;
}

export function formatTimeDisplay(
  p: Pick<ProgramDTO, 'startTime' | 'endTime' | 'timeMode' | 'timeNoteHi' | 'timeNoteEn'>,
  lang: 'hi' | 'en' | 'hinglish' | 'bilingual'
): string {
  if (lang === 'hi' && p.timeNoteHi) return p.timeNoteHi;
  if (lang === 'en' && p.timeNoteEn) return p.timeNoteEn;
  if (p.timeMode === 'unspecified' || !p.startTime) {
    return p.timeNoteHi || p.timeNoteEn || '';
  }

  const fmtSingleHi = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    const period = h < 12 ? 'सुबह' : h < 16 ? 'दोप.' : h < 20 ? 'शाम' : 'रात';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const hh = String(h12).padStart(2, '0');
    return { period, label: m > 0 ? `${hh}:${String(m).padStart(2, '0')}` : hh };
  };

  const fmtSingleEn = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    const ampm = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  if (lang === 'en') {
    if (p.timeMode === 'open_ended' || !p.endTime) return `${fmtSingleEn(p.startTime)} onwards`;
    return `${fmtSingleEn(p.startTime)} – ${fmtSingleEn(p.endTime)}`;
  }

  const s = fmtSingleHi(p.startTime);
  if (lang === 'hinglish') {
    const prefix = s.period === 'सुबह' ? 'Subah' : s.period === 'दोप.' ? 'Dop.' : s.period === 'शाम' ? 'Shaam' : 'Raat';
    if (p.timeMode === 'open_ended' || !p.endTime) return `${prefix} ${s.label} baje se`;
    const e = fmtSingleHi(p.endTime);
    return `${prefix} ${s.label} se ${e.label} tak`;
  }

  let hiText = `${s.period} ${s.label} बजे से।`;
  if (p.timeMode !== 'open_ended' && p.endTime) {
    const e = fmtSingleHi(p.endTime);
    hiText = `${s.period} ${s.label} से ${e.label} तक।`;
  }

  if (lang === 'bilingual') {
    const enText =
      p.timeMode === 'open_ended' || !p.endTime
        ? `${fmtSingleEn(p.startTime)}+`
        : `${fmtSingleEn(p.startTime)}–${fmtSingleEn(p.endTime)}`;
    return `${hiText} (${enText})`;
  }
  return hiText;
}

export function getStatusLabel(status: ProgramStatus, lang: UiLanguage): string {
  return t(lang, status);
}

export function getStatusColors(status: ProgramStatus): string {
  switch (status) {
    case 'confirmed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'visited':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'skipped':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    case 'delegated':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function pickText(hi: string, en: string, lang: UiLanguage | PrintLangLike): string {
  if (lang === 'en') return en || hi || '';
  if (lang === 'bilingual') {
    if (hi && en && hi.trim().toLowerCase() !== en.trim().toLowerCase()) {
      return `${hi} / ${en}`;
    }
    return hi || en || '';
  }
  return hi || en || '';
}

type PrintLangLike = 'hi' | 'en' | 'bilingual';

export function formatTimestampLocal(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function listDatesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  if (!start) return out;
  const finish = end && end >= start ? end : start;
  let cursor = start;
  let safety = 0;
  while (cursor <= finish && safety < 62) {
    out.push(cursor);
    cursor = addDaysIso(cursor, 1);
    safety += 1;
  }
  return out;
}

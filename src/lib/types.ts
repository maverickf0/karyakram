export type UiLanguage = 'hi' | 'en' | 'hinglish';
export type LocationType = 'city' | 'town' | 'tehsil' | 'village' | 'ward';
export type TimeMode = 'exact' | 'open_ended' | 'unspecified';
export type PriorityLevel = 'normal' | 'high' | 'must_attend';
export type ProgramStatus = 'pending' | 'confirmed' | 'visited' | 'skipped' | 'delegated';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintLayout = 'classic' | 'detailed' | 'compact';
export type PrintLanguage = 'hi' | 'en' | 'bilingual';
export type SortMode =
  | 'city'
  | 'city_alpha'
  | 'person'
  | 'person_desc'
  | 'time'
  | 'time_desc'
  | 'date_desc'
  | 'distance'
  | 'highlight'
  | 'ending_soon';

export interface LocationDTO {
  id: number;
  parentId: number | null;
  nameHi: string;
  nameEn: string;
  type: LocationType;
  aliases: string[];
  latitude: number | null;
  longitude: number | null;
  sortOrder: number;
  isActive: boolean;
}

export interface VenueDTO {
  id: number;
  locationId: number;
  locationNameHi?: string;
  nameHi: string;
  nameEn: string;
  nameHinglish: string;
  createdAt: string;
}

export interface ProgramTypeDTO {
  id: number;
  nameHi: string;
  nameEn: string;
  nameHinglish: string;
  colorHex: string;
  sortOrder: number;
}

export interface ProgramDTO {
  id: number;
  programTypeId: number | null;
  locationId: number;
  cityGroupId: number | null;
  titleHi: string;
  titleEn: string;
  hostPrefix: string;
  hostNameHi: string;
  hostNameEn: string;
  hostRole: string;
  contactPerson: string;
  phoneNumbers: string[];
  venueHi: string;
  venueEn: string;
  addressDetail: string;
  wardNo: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  startTime: string; // HH:mm or ''
  endTime: string;   // HH:mm or ''
  timeMode: TimeMode;
  timeNoteHi: string;
  timeNoteEn: string;
  isHighlighted: boolean;
  priority: PriorityLevel;
  status: ProgramStatus;
  delegatedTo: string;
  notes: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  // Hydrated fields
  location?: LocationDTO;
  cityGroup?: LocationDTO | null;
  programType?: ProgramTypeDTO | null;
  // Computed per-query fields
  activeDate?: string;
  dayNumber?: number;
  totalDays?: number;
  isClosingDay?: boolean;
  distanceKm?: number | null;
  durationMin?: number | null;
  distanceSource?: string | null;
}

export interface DistanceDTO {
  fromLocationId: number;
  toLocationId: number;
  distanceKm: number;
  durationMin: number | null;
  source: string;
  updatedAt: string;
}

export interface SnapshotDTO {
  id: number;
  scopeKey: string;
  label: string;
  trigger: 'manual' | 'print' | 'export' | 'pre_import' | 'pre_restore';
  itemCount: number;
  filePath: string;
  dateFrom: string;
  dateTo: string;
  createdAt: string;
}

export interface DbBackupFileDTO {
  slot: 1 | 2;
  fileName: string;
  exists: boolean;
  sizeBytes: number;
  updatedAt: string | null;
}

export interface AppSettings {
  uiLanguage: UiLanguage;
  highlightLabelHi: string;
  highlightLabelEn: string;
  highlightLabelHinglish: string;
  baseLocationId: number | null;
  defaultPrintOrientation: PrintOrientation;
  defaultPrintLayout: PrintLayout;
  defaultPrintLanguage: PrintLanguage;
  defaultStackDays: boolean;
  customHeaderEnabled: boolean;
  customHeaderTitleHi: string;
  customHeaderTitleEn: string;
  customHeaderSubtitleHi: string;
  customHeaderSubtitleEn: string;
  customFooterText: string;
  distanceConnector: 'manual' | 'haversine';
  translationConnector: 'offline_glossary';
  transliterationConnector: 'offline_phonetic';
  syncPin: string;
  autoImportMobileNotes: boolean;
  lastUpdatedAt: string;
}

export type MobileNoteStatus = 'pending_review' | 'imported' | 'dismissed';

export interface MobileNoteDTO {
  id: number;
  clientNoteId: string;
  deviceLabel: string;
  rawText: string;
  titleHi: string;
  hostNameHi: string;
  venueHi: string;
  locationText: string;
  matchedLocationId: number | null;
  phoneNumbers: string[];
  eventDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timeMode: TimeMode;
  isHighlighted: boolean;
  status: MobileNoteStatus;
  linkedProgramId: number | null;
  hasDuplicateWarning: boolean;
  createdOnPhoneAt: string;
  receivedAt: string;
}

export interface SyncInfoDTO {
  lanIps: string[];
  port: number;
  primaryUrl: string;
  syncPin: string;
  autoImportMobileNotes: boolean;
  pendingCount: number;
  qrDataUrl: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  uiLanguage: 'hi',
  highlightLabelHi: 'चिन्हित',
  highlightLabelEn: 'Highlighted',
  highlightLabelHinglish: 'Chinhit',
  baseLocationId: null,
  defaultPrintOrientation: 'portrait',
  defaultPrintLayout: 'classic',
  defaultPrintLanguage: 'hi',
  defaultStackDays: true,
  customHeaderEnabled: false,
  customHeaderTitleHi: '',
  customHeaderTitleEn: '',
  customHeaderSubtitleHi: '',
  customHeaderSubtitleEn: '',
  customFooterText: '',
  distanceConnector: 'manual',
  translationConnector: 'offline_glossary',
  transliterationConnector: 'offline_phonetic',
  syncPin: '',
  autoImportMobileNotes: false,
  lastUpdatedAt: '',
};

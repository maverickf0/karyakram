'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Download,
  Pencil,
  Plus,
  Settings,
  Star,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LogoMark } from '@/components/Logo';
import { TranslitInput } from '@/components/TranslitInput';
import { TitleAutocomplete } from '@/components/TitleAutocomplete';
import { VenueAutocomplete } from '@/components/VenueAutocomplete';
import {
  addDaysIso,
  formatDateRangeCompact,
  formatShortDate,
  formatTimeDisplay,
  getTodayIso,
} from '@/lib/i18n';
import { normalizeIndianPhone } from '@/lib/validation';
import { OFFLINE_CITIES } from '@/lib/india-cities';
import type { LocationDTO, ProgramTypeDTO, TimeMode, VenueDTO } from '@/lib/types';

interface LocalMobileNote {
  clientNoteId: string;
  rawText: string; // description / notes
  titleHi: string;
  hostNameHi: string;
  venueHi: string;
  locationText: string;
  eventDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  timeMode: TimeMode;
  phoneNumbers: string[];
  isHighlighted: boolean;
  createdOnPhoneAt: string;
  syncStatus: 'pending' | 'synced';
}

interface PhoneConfig {
  serverUrl: string;
  pin: string;
  deviceLabel: string;
}

const STORAGE_NOTES_KEY = 'ks_mobile_notes_v1';
const STORAGE_CFG_KEY = 'ks_mobile_cfg_v1';
const STORAGE_LOCS_KEY = 'ks_mobile_locs_v1';
const STORAGE_TYPES_KEY = 'ks_mobile_types_v1';
const STORAGE_VENUES_KEY = 'ks_mobile_venues_v1';

const TITLE_PRESETS = [
  'लड़के की शादी (वर की शादी)',
  'लड़की की शादी (वधू की शादी)',
  'श्रीमद् भागवत कथा',
  'शिव महापुराण कथा',
  'रसोई',
  'भण्डारा',
];

const DEFAULT_CITIES = [
  'नर्मदापुरम',
  'इटारसी',
  'माखननगर',
  'सोहागपुर',
  'शाहगंज',
  'पचमढ़ी',
  'डोलरिया',
  'पाटनी',
  'आंचलखेड़ा',
  'मारागांव',
  'मानागांव',
  'पिपरिया',
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function MobileAppInner() {
  const sp = useSearchParams();
  const pinFromQr = sp.get('pin') || '';
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const citySelectRef = useRef<HTMLSelectElement | null>(null);

  const today = getTodayIso();

  const [notes, setNotes] = useState<LocalMobileNote[]>([]);
  const [cachedLocs, setCachedLocs] = useState<LocationDTO[]>([]);
  const [cachedTypes, setCachedTypes] = useState<ProgramTypeDTO[]>([]);
  const [cachedVenues, setCachedVenues] = useState<VenueDTO[]>([]);
  const [cfg, setCfg] = useState<PhoneConfig>({
    serverUrl: '',
    pin: '',
    deviceLabel: 'PA Phone',
  });

  // Fixed Desktop-matching Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleHi, setTitleHi] = useState('');
  const [locationText, setLocationText] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [eventDate, setEventDate] = useState(today);
  const [multiDay, setMultiDay] = useState(false);
  const [endDate, setEndDate] = useState(today);
  const [timeMode, setTimeMode] = useState<TimeMode>('exact');
  const [startTime, setStartTime] = useState('12:00');
  const [endTime, setEndTime] = useState('');
  const [venueHi, setVenueHi] = useState('');
  const [description, setDescription] = useState('');
  const [isHighlighted, setIsHighlighted] = useState(false);

  // Collapsed extra details
  const [showMore, setShowMore] = useState(false);
  const [hostNameHi, setHostNameHi] = useState('');
  const [phoneInput, setPhoneInput] = useState('');

  // Validation & UI state
  const [errors, setErrors] = useState<{ title?: string; city?: string; phone?: string; date?: string }>({});
  const [showSettings, setShowSettings] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(true);
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    try {
      const savedNotes = JSON.parse(localStorage.getItem(STORAGE_NOTES_KEY) || '[]');
      if (Array.isArray(savedNotes)) setNotes(savedNotes);
    } catch {
      // ignore
    }

    try {
      const savedLocs = JSON.parse(localStorage.getItem(STORAGE_LOCS_KEY) || '[]');
      if (Array.isArray(savedLocs)) setCachedLocs(savedLocs);
    } catch {
      // ignore
    }

    try {
      const savedTypes = JSON.parse(localStorage.getItem(STORAGE_TYPES_KEY) || '[]');
      if (Array.isArray(savedTypes)) setCachedTypes(savedTypes);
    } catch {
      // ignore
    }

    try {
      const savedVenues = JSON.parse(localStorage.getItem(STORAGE_VENUES_KEY) || '[]');
      if (Array.isArray(savedVenues)) setCachedVenues(savedVenues);
    } catch {
      // ignore
    }

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    let loadedCfg: PhoneConfig = { serverUrl: origin, pin: '', deviceLabel: 'PA Phone' };
    try {
      const raw = localStorage.getItem(STORAGE_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        loadedCfg = {
          serverUrl: parsed.serverUrl || origin,
          pin: parsed.pin || '',
          deviceLabel: parsed.deviceLabel || 'PA Phone',
        };
      }
    } catch {
      // ignore
    }
    if (/^\d{6}$/.test(pinFromQr)) {
      loadedCfg.pin = pinFromQr;
      loadedCfg.serverUrl = origin;
      localStorage.setItem(STORAGE_CFG_KEY, JSON.stringify(loadedCfg));
      showToast('ऑफिस PC से जुड़ने का PIN सेव हो गया!');
    }
    setCfg(loadedCfg);

    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onInstall);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Automatically refresh cities, program types & saved venues from the paired PC on launch!
    const refreshCatalogSilent = async () => {
      const base = (loadedCfg.serverUrl || '').replace(/\/+$/, '');
      if (!base || !navigator.onLine) return;
      if (/^https?:\/\/localhost(?::\d+)?$/i.test(base) && typeof window !== 'undefined' && window.location.protocol !== 'http:') return;
      try {
        const res = await fetch(`${base}/api/mobile/ping?pin=${encodeURIComponent(loadedCfg.pin)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.locations)) {
          const mapped: LocationDTO[] = data.locations.map(
            (l: { id: number; nameHi: string; nameEn: string; aliases: string[] }) => ({
              ...l,
              parentId: null,
              type: 'town',
              latitude: null,
              longitude: null,
              sortOrder: 100,
              isActive: true,
            })
          );
          setCachedLocs(mapped);
          localStorage.setItem(STORAGE_LOCS_KEY, JSON.stringify(mapped));
        }
        if (Array.isArray(data.programTypes)) {
          setCachedTypes(data.programTypes);
          localStorage.setItem(STORAGE_TYPES_KEY, JSON.stringify(data.programTypes));
        }
        if (Array.isArray(data.venues)) {
          setCachedVenues(data.venues);
          localStorage.setItem(STORAGE_VENUES_KEY, JSON.stringify(data.venues));
        }
      } catch {
        // Offline or away from office Wi-Fi — keep cached data silently
      }
    };
    refreshCatalogSilent();

    const onReconnect = () => refreshCatalogSilent();
    window.addEventListener('online', onReconnect);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onReconnect);
      window.removeEventListener('beforeinstallprompt', onInstall);
    };
  }, [pinFromQr]);

  const cityChoices = useMemo(() => {
    const set = new Set<string>();
    for (const l of cachedLocs) set.add(l.nameHi);
    for (const c of DEFAULT_CITIES) set.add(c);
    for (const oc of OFFLINE_CITIES) set.add(oc.nameHi);
    return Array.from(set);
  }, [cachedLocs]);

  const pendingNotes = useMemo(
    () => notes.filter((n) => n.syncStatus === 'pending'),
    [notes]
  );

  const persistNotes = (next: LocalMobileNote[]) => {
    setNotes(next);
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const persistCfg = (next: PhoneConfig) => {
    setCfg(next);
    try {
      localStorage.setItem(STORAGE_CFG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitleHi('');
    setLocationText('');
    setCustomCity('');
    setEventDate(today);
    setMultiDay(false);
    setEndDate(today);
    setTimeMode('exact');
    setStartTime('12:00');
    setEndTime('');
    setVenueHi('');
    setDescription('');
    setHostNameHi('');
    setPhoneInput('');
    setIsHighlighted(false);
    setShowMore(false);
    setErrors({});
  };

  const startEditNote = (n: LocalMobileNote) => {
    setEditingId(n.clientNoteId);
    setTitleHi(n.titleHi || n.rawText);
    if (cityChoices.includes(n.locationText)) {
      setLocationText(n.locationText);
      setCustomCity('');
    } else if (n.locationText) {
      setLocationText('__other__');
      setCustomCity(n.locationText);
    } else {
      setLocationText('');
      setCustomCity('');
    }
    setEventDate(n.eventDate || today);
    const isMulti = Boolean(n.endDate && n.endDate !== n.eventDate);
    setMultiDay(isMulti);
    setEndDate(n.endDate || n.eventDate || today);
    setTimeMode(n.timeMode || 'unspecified');
    setStartTime(n.startTime || '');
    setEndTime(n.endTime || '');
    setVenueHi(n.venueHi || '');
    setDescription(n.rawText === n.titleHi ? '' : n.rawText || '');
    setHostNameHi(n.hostNameHi || '');
    setPhoneInput((n.phoneNumbers || []).join(', '));
    setIsHighlighted(Boolean(n.isHighlighted));
    setShowMore(Boolean(n.hostNameHi || (n.phoneNumbers && n.phoneNumbers.length > 0)));
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { title?: string; city?: string; phone?: string; date?: string } = {};

    const cleanTitle = titleHi.trim();
    const finalCity =
      locationText === '__other__' ? customCity.trim() : locationText.trim();

    if (!cleanTitle) {
      nextErrors.title = 'कृपया कार्यक्रम का नाम लिखें या ऊपर से चुनें।';
    }
    if (!finalCity) {
      nextErrors.city = 'कृपया शहर / कस्बा चुनें।';
    }
    const finalEndDate = multiDay ? endDate : eventDate;
    if (multiDay && finalEndDate < eventDate) {
      nextErrors.date = 'समापन दिनांक प्रारंभ दिनांक से पहले नहीं हो सकती।';
    }

    const validPhones: string[] = [];
    if (phoneInput.trim()) {
      const parts = phoneInput.split(/[,;/\s]+/).filter(Boolean);
      const bad: string[] = [];
      for (const raw of parts) {
        const norm = normalizeIndianPhone(raw);
        if (/^[6-9]\d{9}$/.test(norm)) {
          if (!validPhones.includes(norm)) validPhones.push(norm);
        } else {
          bad.push(raw);
        }
      }
      if (bad.length > 0) {
        nextErrors.phone = `कृपया सही 10-अंकीय फ़ोन नंबर लिखें (${bad.join(', ')})।`;
      } else if (validPhones.length > 2) {
        nextErrors.phone = 'अधिकतम 2 फ़ोन नंबर ही जोड़ सकते हैं।';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.title) titleInputRef.current?.focus();
      else if (nextErrors.city) citySelectRef.current?.focus();
      return;
    }

    const record: LocalMobileNote = {
      clientNoteId: editingId || makeUuid(),
      titleHi: cleanTitle,
      locationText: finalCity,
      eventDate,
      endDate: finalEndDate,
      timeMode,
      startTime: timeMode === 'unspecified' ? '' : startTime,
      endTime: timeMode === 'exact' ? endTime : '',
      venueHi: venueHi.trim(),
      rawText: description.trim(),
      hostNameHi: hostNameHi.trim(),
      phoneNumbers: validPhones,
      isHighlighted,
      createdOnPhoneAt: new Date().toISOString(),
      syncStatus: 'pending',
    };

    if (editingId) {
      persistNotes(notes.map((n) => (n.clientNoteId === editingId ? record : n)));
      showToast('✓ कार्यक्रम अपडेट हो गया!');
    } else {
      persistNotes([record, ...notes]);
      showToast('✓ कार्यक्रम फ़ोन में सुरक्षित सेव हो गया!');
    }
    resetForm();
  };

  const deleteNote = (n: LocalMobileNote) => {
    if (!confirm(`"${n.titleHi}" को फ़ोन से हटाएँ?`)) return;
    persistNotes(notes.filter((x) => x.clientNoteId !== n.clientNoteId));
    if (editingId === n.clientNoteId) resetForm();
  };

  const clearSynced = () => {
    persistNotes(notes.filter((n) => n.syncStatus === 'pending'));
  };

  const applyCatalogSnapshot = (payload: {
    locations?: Array<{ id: number; nameHi: string; nameEn: string; aliases: string[] }>;
    programTypes?: ProgramTypeDTO[];
    venues?: VenueDTO[];
  }) => {
    if (Array.isArray(payload.locations)) {
      const mapped: LocationDTO[] = payload.locations.map((l) => ({
        ...l,
        parentId: null,
        type: 'town',
        latitude: null,
        longitude: null,
        sortOrder: 100,
        isActive: true,
      }));
      setCachedLocs(mapped);
      localStorage.setItem(STORAGE_LOCS_KEY, JSON.stringify(mapped));
    }
    if (Array.isArray(payload.programTypes)) {
      setCachedTypes(payload.programTypes);
      localStorage.setItem(STORAGE_TYPES_KEY, JSON.stringify(payload.programTypes));
    }
    if (Array.isArray(payload.venues)) {
      setCachedVenues(payload.venues);
      localStorage.setItem(STORAGE_VENUES_KEY, JSON.stringify(payload.venues));
    }
  };

  const testConnection = async () => {
    const base = cfg.serverUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/mobile/ping?pin=${encodeURIComponent(cfg.pin)}`);
      if (!res.ok) {
        showToast('ऑफिस PC से संपर्क नहीं हुआ। Wi-Fi चेक करें।');
        return;
      }
      const data = await res.json();
      applyCatalogSnapshot(data);
      if (data.pinValid === false) {
        showToast('PC मिला, पर 6-अंकीय PIN गलत है!');
      } else {
        showToast('✓ ऑफिस PC से कनेक्शन सफल! शहर, सुझाव और गार्डन अपडेट हो गए।');
      }
    } catch {
      showToast('PC नहीं मिला — क्या दोनों एक ही ऑफिस Wi-Fi पर हैं?');
    }
  };

  const handleSyncNow = async () => {
    if (pendingNotes.length === 0) {
      showToast('भेजने के लिए कोई नया कार्यक्रम नहीं है');
      return;
    }
    if (!/^\d{6}$/.test(cfg.pin)) {
      setShowSettings(true);
      showToast('पहले सेटिंग्स में 6-अंकीय PIN डालें');
      return;
    }

    setSyncing(true);
    const base = cfg.serverUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/mobile/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: cfg.pin,
          deviceLabel: cfg.deviceLabel || 'PA Phone',
          notes: pendingNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'सिंक असफल रहा');
        return;
      }

      const syncedSet = new Set<string>(data.syncedIds || []);
      const updated = notes.map((n) =>
        syncedSet.has(n.clientNoteId) ? { ...n, syncStatus: 'synced' as const } : n
      );
      persistNotes(updated);
      if (data.catalog) {
        applyCatalogSnapshot(data.catalog);
      }
      showToast(
        `✓ ${data.createdCount} कार्यक्रम ऑफिस PC पर पहुँच गए और सूचियाँ अपडेट हुईं!` +
          (data.autoImportedCount > 0 ? ` (${data.autoImportedCount} सीधे सूची में जुड़े)` : '')
      );
    } catch {
      showToast('सिंक नहीं हो सका — ऑफिस Wi-Fi से जुड़कर दोबारा कोशिश करें।');
    } finally {
      setSyncing(false);
    }
  };

  const exportOfflineFile = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            deviceLabel: cfg.deviceLabel,
            notes: pendingNotes.length ? pendingNotes : notes,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `field-programs-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const inputCls =
    'min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-base font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-500 focus:border-[#1E3A5F] focus:outline-none';
  const labelCls = 'mb-1.5 block text-base font-bold text-slate-900';

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-[#F5F5F2] pb-32">
      {/* Screen-reader + visual toast */}
      <div aria-live="polite" className="fixed left-1/2 top-4 z-50 w-[92%] max-w-md -translate-x-1/2">
        {toast && (
          <div
            role="status"
            className="rounded-xl border-2 border-white bg-[#1E3A5F] px-4 py-3 text-center text-base font-bold text-white shadow-xl"
          >
            {toast}
          </div>
        )}
      </div>

      {/* Top App Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#1E3A5F] px-4 py-3 text-white shadow-md">
        <div className="flex items-center gap-3">
          <LogoMark size={38} />
          <div className="leading-tight">
            <h1 className="text-xl font-bold">कार्यक्रम सूची</h1>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-100">
              {online ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              )}
              {online ? 'Wi-Fi / Online' : 'ऑफलाइन (फ़ोन में सेव होगा)'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="min-h-[40px] rounded-lg bg-amber-500 px-3 text-sm font-bold text-white"
            >
              ऐप लगाएँ
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            aria-label="ऑफिस PC सेटिंग्स खोलें"
            aria-expanded={showSettings}
          >
            <Settings className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="space-y-5 p-4">
        {/* PC Connection Settings */}
        {showSettings && (
          <section
            aria-label="ऑफिस PC कनेक्शन सेटिंग्स"
            className="space-y-3 rounded-2xl border-2 border-[#1E3A5F] bg-white p-4 shadow-md"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E3A5F]">ऑफिस PC कनेक्शन</h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="सेटिंग्स बंद करें"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg hover:bg-slate-100"
              >
                <X className="h-5 w-5 text-slate-700" />
              </button>
            </div>
            <div>
              <label htmlFor="cfg-url" className={labelCls}>
                ऑफिस PC पता (URL)
              </label>
              <input
                id="cfg-url"
                type="url"
                value={cfg.serverUrl}
                onChange={(e) => persistCfg({ ...cfg, serverUrl: e.target.value })}
                placeholder="http://192.168.1.10:3000"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-pin" className={labelCls}>
                  6-अंकीय PIN
                </label>
                <input
                  id="cfg-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={cfg.pin}
                  onChange={(e) =>
                    persistCfg({ ...cfg, pin: e.target.value.replace(/\D/g, '') })
                  }
                  placeholder="123456"
                  className={`${inputCls} text-lg tracking-widest`}
                />
              </div>
              <div>
                <label htmlFor="cfg-device" className={labelCls}>
                  फ़ोन का नाम
                </label>
                <input
                  id="cfg-device"
                  type="text"
                  value={cfg.deviceLabel}
                  onChange={(e) => persistCfg({ ...cfg, deviceLabel: e.target.value })}
                  placeholder="PA Phone"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={testConnection}
                className="min-h-[48px] flex-1 rounded-xl bg-[#1E3A5F] text-base font-bold text-white"
              >
                कनेक्शन जांचें
              </button>
              <button
                type="button"
                onClick={exportOfflineFile}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 text-base font-bold text-slate-800"
                aria-label="ऑफलाइन फ़ाइल डाउनलोड करें"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                फ़ाइल
              </button>
            </div>
          </section>
        )}

        {/* Fixed Format Entry Form (Matches Desktop!) */}
        <form
          onSubmit={handleSaveNote}
          noValidate
          className="space-y-4 rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm"
          aria-labelledby="form-heading"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <h2 id="form-heading" className="text-xl font-bold text-[#1E3A5F]">
              {editingId ? 'कार्यक्रम बदलें' : 'नया कार्यक्रम जोड़ें'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-sm font-bold text-slate-700"
              >
                रद्द करें
              </button>
            )}
          </div>

          {/* 1. Program Name + Editable Autocomplete Dropdown + 1-Tap Preset Chips */}
          <div>
            <TitleAutocomplete
              id="m-title"
              inputRef={titleInputRef}
              label="1. कार्यक्रम का नाम"
              required
              offlineDirect
              programTypes={cachedTypes}
              onAddNewOption={async (nameHi) => {
                const newOpt: ProgramTypeDTO = {
                  id: -Date.now(),
                  nameHi,
                  nameEn: nameHi,
                  nameHinglish: nameHi,
                  colorHex: '#1E3A5F',
                  sortOrder: 99,
                };
                const next = [...cachedTypes, newOpt];
                setCachedTypes(next);
                try {
                  localStorage.setItem(STORAGE_TYPES_KEY, JSON.stringify(next));
                } catch {
                  // ignore
                }
                const base = cfg.serverUrl.replace(/\/+$/, '');
                if (base && online) {
                  fetch(`${base}/api/program-types`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nameHi }),
                  }).catch(() => {});
                }
                return newOpt;
              }}
              onDeleteOption={async (pt) => {
                const next = cachedTypes.filter((x) => x.id !== pt.id);
                setCachedTypes(next);
                try {
                  localStorage.setItem(STORAGE_TYPES_KEY, JSON.stringify(next));
                } catch {
                  // ignore
                }
                const base = cfg.serverUrl.replace(/\/+$/, '');
                if (base && online && pt.id > 0) {
                  fetch(`${base}/api/program-types/${pt.id}`, {
                    method: 'DELETE',
                  }).catch(() => {});
                }
              }}
              ariaInvalid={Boolean(errors.title)}
              ariaDescribedBy={errors.title ? 'err-title' : undefined}
              value={titleHi}
              onChange={(val) => {
                setTitleHi(val);
                if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
              }}
              placeholder="उदा. shaadi, katha, bhandara"
              inputClassName={`${inputCls} ${errors.title ? 'border-red-600 bg-red-50' : ''}`}
            />
            {errors.title && (
              <p id="err-title" role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {errors.title}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="जल्दी कार्यक्रम चुनें">
              {TITLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTitleHi(preset);
                    if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
                  }}
                  className={`min-h-[40px] rounded-full border-2 px-3.5 text-sm font-bold transition ${
                    titleHi === preset
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-slate-50 text-slate-800 active:bg-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 2. City / Town */}
          <div>
            <label htmlFor="m-city" className={labelCls}>
              2. शहर / कस्बा <span className="text-red-600">*</span>
            </label>
            <select
              ref={citySelectRef}
              id="m-city"
              required
              aria-invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? 'err-city' : undefined}
              value={locationText}
              onChange={(e) => {
                setLocationText(e.target.value);
                if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
              }}
              className={`${inputCls} ${errors.city ? 'border-red-600 bg-red-50' : ''}`}
            >
              <option value="">— शहर चुनें —</option>
              {cityChoices.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__other__">+ अन्य नया शहर लिखें</option>
            </select>
            {locationText === '__other__' && (
              <TranslitInput
                id="m-custom-city"
                offlineDirect
                value={customCity}
                onChange={(val) => {
                  setCustomCity(val);
                  if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                }}
                placeholder="नए शहर या गाँव का नाम लिखें (जैसे pipariya)"
                inputClassName={inputCls}
                className="mt-2"
              />
            )}
            {errors.city && (
              <p id="err-city" role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {errors.city}
              </p>
            )}
          </div>

          {/* 3. Phone Number (always visible near the top!) */}
          <div>
            <label htmlFor="m-phone" className={labelCls}>
              3. फ़ोन नंबर (अधिकतम 2, कॉमा से)
            </label>
            <input
              id="m-phone"
              type="tel"
              inputMode="tel"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'err-phone' : undefined}
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value.replace(/[^\d,\s+\-;/]/g, ''));
                if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
              }}
              placeholder="9575861077, 7479449442"
              className={`${inputCls} ${errors.phone ? 'border-red-600 bg-red-50' : ''}`}
            />
            {errors.phone && (
              <p id="err-phone" role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {errors.phone}
              </p>
            )}
          </div>

          {/* 4. Date + Quick Chips + Multi-Day */}
          <fieldset className="space-y-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between">
              <legend className="text-base font-bold text-slate-900">4. दिनांक</legend>
              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-sm font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={multiDay}
                  onChange={(e) => {
                    setMultiDay(e.target.checked);
                    if (!e.target.checked) setEndDate(eventDate);
                  }}
                  className="h-5 w-5 accent-[#1E3A5F]"
                />
                कई दिन चलेगा
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2" role="group" aria-label="जल्दी दिनांक चुनें">
              {[
                { label: 'आज', val: today },
                { label: 'कल', val: addDaysIso(today, 1) },
                { label: 'परसों', val: addDaysIso(today, 2) },
              ].map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => {
                    setEventDate(d.val);
                    if (!multiDay || endDate < d.val) setEndDate(d.val);
                  }}
                  className={`min-h-[44px] rounded-xl border-2 text-base font-bold ${
                    eventDate === d.val && !multiDay
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-white text-slate-900'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <div className={`grid gap-2.5 ${multiDay ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <div>
                <label htmlFor="m-date" className="mb-1 block text-xs font-bold text-slate-700">
                  {multiDay ? 'प्रारंभ दिनांक' : 'दिनांक चुनें'}
                </label>
                <input
                  id="m-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => {
                    setEventDate(e.target.value);
                    if (!multiDay || endDate < e.target.value) setEndDate(e.target.value);
                  }}
                  className={inputCls}
                />
              </div>
              {multiDay && (
                <div>
                  <label htmlFor="m-end-date" className="mb-1 block text-xs font-bold text-slate-700">
                    समापन दिनांक
                  </label>
                  <input
                    id="m-end-date"
                    type="date"
                    min={eventDate}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
              )}
            </div>
            {errors.date && (
              <p role="alert" className="text-sm font-bold text-red-700">
                {errors.date}
              </p>
            )}
          </fieldset>

          {/* 4. Time */}
          <fieldset className="space-y-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 p-3.5">
            <legend className="text-base font-bold text-slate-900">5. समय</legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['exact', 'से – तक'],
                  ['open_ended', 'बजे से'],
                  ['unspecified', 'तय नहीं'],
                ] as Array<[TimeMode, string]>
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={timeMode === mode}
                  onClick={() => setTimeMode(mode)}
                  className={`min-h-[44px] rounded-xl border-2 text-sm font-bold ${
                    timeMode === mode
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-white text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {timeMode !== 'unspecified' && (
              <div className={`grid gap-2.5 ${timeMode === 'exact' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <div>
                  <label htmlFor="m-start-time" className="mb-1 block text-xs font-bold text-slate-700">
                    शुरू समय
                  </label>
                  <input
                    id="m-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={inputCls}
                  />
                </div>
                {timeMode === 'exact' && (
                  <div>
                    <label htmlFor="m-end-time" className="mb-1 block text-xs font-bold text-slate-700">
                      समाप्ति समय
                    </label>
                    <input
                      id="m-end-time"
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                )}
              </div>
            )}
          </fieldset>

          {/* 6. Venue (with city-scoped saved gardens & past venues!) */}
          <VenueAutocomplete
            id="m-venue"
            label="6. स्थान / पता"
            offlineDirect
            hideManageLink
            apiBaseUrl={cfg.serverUrl}
            value={venueHi}
            onChange={setVenueHi}
            locationId={
              (() => {
                const match = cachedLocs.find(
                  (l) =>
                    l.nameHi.trim().toLowerCase() === locationText.trim().toLowerCase() ||
                    l.nameEn.trim().toLowerCase() === locationText.trim().toLowerCase()
                );
                return match ? match.id : '';
              })()
            }
            cityName={locationText === '__other__' ? customCity.trim() : locationText.trim()}
            venues={cachedVenues}
            onVenueCreated={(created) => {
              const next = cachedVenues.some((v) => v.id === created.id)
                ? cachedVenues
                : [...cachedVenues, created];
              setCachedVenues(next);
              try {
                localStorage.setItem(STORAGE_VENUES_KEY, JSON.stringify(next));
              } catch {
                // ignore
              }
            }}
            onSelectVenue={(v) => {
              if (!locationText && v.locationNameHi) {
                setLocationText(v.locationNameHi);
              }
            }}
            placeholder="उदा. mangal bhawan / गार्डन"
            inputClassName={inputCls}
          />

          {/* 7. Description */}
          <TranslitInput
            id="m-desc"
            label="7. विवरण / अन्य जानकारी"
            multiline
            offlineDirect
            value={description}
            onChange={setDescription}
            placeholder="कोई भी अतिरिक्त जानकारी यहाँ लिखें..."
            inputClassName={`${inputCls} min-h-[80px] resize-none leading-relaxed`}
          />

          {/* 7. Highlight Toggle */}
          <button
            type="button"
            aria-pressed={isHighlighted}
            onClick={() => setIsHighlighted((v) => !v)}
            className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 text-base font-bold transition ${
              isHighlighted
                ? 'border-amber-500 bg-[#FFF3BF] text-amber-950'
                : 'border-slate-300 bg-white text-slate-800'
            }`}
          >
            <Star
              className={`h-5 w-5 ${isHighlighted ? 'fill-amber-500 text-amber-600' : ''}`}
              aria-hidden="true"
            />
            {isHighlighted ? 'चिन्हित (पीला रंग चालू है)' : 'चिन्हित करें (पीला रंग)'}
          </button>

          {/* Collapsed More Details */}
          <div className="rounded-xl border-2 border-slate-200 bg-slate-50">
            <button
              type="button"
              aria-expanded={showMore}
              onClick={() => setShowMore((v) => !v)}
              className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-base font-bold text-[#1E3A5F]"
            >
              <span>{showMore ? 'कम विवरण दिखाएँ' : '+ और विवरण (आयोजक / परिवार)'}</span>
              {showMore ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </button>
            {showMore && (
              <div className="space-y-3 border-t border-slate-200 p-4">
                <TranslitInput
                  id="m-host"
                  label="आयोजक / परिवार का नाम"
                  offlineDirect
                  value={hostNameHi}
                  onChange={setHostNameHi}
                  placeholder="उदा. mahesh sahu ji"
                  inputClassName={inputCls}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] text-lg font-bold text-white shadow-md active:scale-[0.99]"
          >
            <Plus className="h-6 w-6" aria-hidden="true" />
            {editingId ? 'अपडेट सेव करें' : 'कार्यक्रम सेव करें'}
          </button>
        </form>

        {/* Saved Programs List */}
        <section aria-label="सेव किए गए कार्यक्रम" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              सेव कार्यक्रम ({notes.length}) •{' '}
              <span className="text-amber-800">{pendingNotes.length} सिंक बाकी</span>
            </h2>
            {notes.some((n) => n.syncStatus === 'synced') && (
              <button
                type="button"
                onClick={clearSynced}
                className="min-h-[36px] text-sm font-bold text-slate-600 underline"
              >
                सिंक हुए हटाएँ
              </button>
            )}
          </div>

          {notes.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white py-10 text-center text-base font-semibold text-slate-600">
              अभी कोई कार्यक्रम सेव नहीं है।
            </div>
          ) : (
            <div className="space-y-3">
              {notes.map((n) => (
                <article
                  key={n.clientNoteId}
                  className={`rounded-2xl border-2 p-4 shadow-sm ${
                    n.isHighlighted
                      ? 'border-amber-500 bg-[#FFF3BF]'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    {n.syncStatus === 'synced' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        PC पर सिंक हो गया
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
                        सिंक बाकी (फ़ोन में सुरक्षित)
                      </span>
                    )}
                    <div className="flex items-center gap-1">
                      {n.syncStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() => startEditNote(n)}
                          aria-label={`${n.titleHi} बदलें`}
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteNote(n)}
                        aria-label={`${n.titleHi} हटाएँ`}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-950">
                    {n.titleHi}
                    {n.eventDate && n.endDate && n.eventDate !== n.endDate && (
                      <span className="ml-1.5 text-sm font-semibold text-slate-700">
                        ({formatDateRangeCompact(n.eventDate, n.endDate, 'hi')})
                      </span>
                    )}
                  </h3>
                  {n.hostNameHi && (
                    <p className="text-base font-medium text-slate-800">{n.hostNameHi}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold text-slate-800">
                    {n.locationText && <span>शहर: {n.locationText}</span>}
                    {n.eventDate && <span>दिनांक: {formatShortDate(n.eventDate)}</span>}
                    {formatTimeDisplay(
                      {
                        startTime: n.startTime,
                        endTime: n.endTime,
                        timeMode: n.timeMode,
                        timeNoteHi: '',
                        timeNoteEn: '',
                      },
                      'hi'
                    ) && (
                      <span>
                        समय:{' '}
                        {formatTimeDisplay(
                          {
                            startTime: n.startTime,
                            endTime: n.endTime,
                            timeMode: n.timeMode,
                            timeNoteHi: '',
                            timeNoteEn: '',
                          },
                          'hi'
                        )}
                      </span>
                    )}
                  </div>
                  {n.venueHi && (
                    <p className="mt-1 text-sm font-medium text-slate-800">स्थान: {n.venueHi}</p>
                  )}
                  {n.phoneNumbers && n.phoneNumbers.length > 0 && (
                    <p className="mt-1 text-sm font-bold text-[#1E3A5F]">
                      फ़ोन: {n.phoneNumbers.join(', ')}
                    </p>
                  )}
                  {n.rawText && n.rawText !== n.titleHi && (
                    <p className="mt-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1.5 text-sm text-slate-800">
                      {n.rawText}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Big Accessible Sticky Bottom Sync Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-slate-300 bg-white p-3 shadow-lg">
        <div className="mx-auto max-w-lg">
          <button
            type="button"
            disabled={syncing || pendingNotes.length === 0}
            onClick={handleSyncNow}
            className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl text-lg font-bold shadow transition ${
              pendingNotes.length > 0
                ? 'bg-emerald-700 text-white active:scale-[0.99]'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            <CloudUpload className="h-6 w-6" aria-hidden="true" />
            {syncing
              ? 'ऑफिस PC पर भेजा जा रहा है...'
              : pendingNotes.length > 0
                ? `PC से सिंक करें (${pendingNotes.length} नए)`
                : 'सभी कार्यक्रम सिंक हो चुके हैं'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MobileNotesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-lg font-semibold">लोड हो रहा है...</div>}>
      <MobileAppInner />
    </Suspense>
  );
}

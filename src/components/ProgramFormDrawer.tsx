'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Languages,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { getTodayIso, t } from '@/lib/i18n';
import type {
  LocationDTO,
  PriorityLevel,
  ProgramDTO,
  ProgramStatus,
  ProgramTypeDTO,
  TimeMode,
  UiLanguage,
  VenueDTO,
} from '@/lib/types';
import { TranslitInput } from './TranslitInput';
import { TitleAutocomplete } from './TitleAutocomplete';
import { CityAutocomplete, type CityChoice } from './CityAutocomplete';
import { VenueAutocomplete } from './VenueAutocomplete';

interface ProgramFormDrawerProps {
  open: boolean;
  onOpen?: () => void;
  onClose: () => void;
  onSaved: (keepOpen?: boolean) => void;
  lang: UiLanguage;
  locations: LocationDTO[];
  programTypes: ProgramTypeDTO[];
  editingProgram?: ProgramDTO | null;
  defaultDate?: string;
  highlightLabel: string;
}

const HOST_PREFIX_PRESETS = [
  '',
  'श्री',
  'श्रीमती',
  'सुश्री',
  'डॉ.',
  'स्व.',
  'स्व. श्री',
  'शोका.',
  'द्वारा',
  'आयोजक',
];
const HOST_ROLE_PRESETS = ['', 'सरपंच', 'पार्षद', 'ठेकेदार', 'अध्यक्ष', 'सचिव'];
const CUSTOM_VALUE = '__custom__';

export function ProgramFormDrawer({
  open,
  onOpen,
  onClose,
  onSaved,
  lang,
  locations,
  programTypes,
  editingProgram,
  defaultDate,
  highlightLabel,
}: ProgramFormDrawerProps) {
  const initialDate = defaultDate || getTodayIso();

  // Basic Info (always visible)
  const [titleHi, setTitleHi] = useState('');
  const [locationId, setLocationId] = useState<number | ''>('');
  const [cityQuery, setCityQuery] = useState('');
  const [selectedCityEn, setSelectedCityEn] = useState('');
  const [startDate, setStartDate] = useState(initialDate);
  const [endDate, setEndDate] = useState(initialDate);
  const [multiDay, setMultiDay] = useState(false);
  const [timeMode, setTimeMode] = useState<TimeMode>('exact');
  const [startTime, setStartTime] = useState('12:00');
  const [endTime, setEndTime] = useState('');
  const [venueHi, setVenueHi] = useState('');
  const [notes, setNotes] = useState('');
  const [isHighlighted, setIsHighlighted] = useState(false);

  // Extra Details (collapsed by default)
  const [showMore, setShowMore] = useState(false);
  const [programTypeId, setProgramTypeId] = useState<number | ''>('');
  const [customTypeMode, setCustomTypeMode] = useState(false);
  const [customTypeInput, setCustomTypeInput] = useState('');
  const [cityGroupId, setCityGroupId] = useState<number | ''>('');
  const [titleEn, setTitleEn] = useState('');
  const [hostPrefix, setHostPrefix] = useState('');
  const [customPrefixMode, setCustomPrefixMode] = useState(false);
  const [hostNameHi, setHostNameHi] = useState('');
  const [hostNameEn, setHostNameEn] = useState('');
  const [hostRole, setHostRole] = useState('');
  const [customRoleMode, setCustomRoleMode] = useState(false);
  const [contactPerson, setContactPerson] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [venueEn, setVenueEn] = useState('');
  const [wardNo, setWardNo] = useState('');
  const [addressDetail, setAddressDetail] = useState('');
  const [timeNoteHi, setTimeNoteHi] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('normal');
  const [status, setStatus] = useState<ProgramStatus>('pending');
  const [delegatedTo, setDelegatedTo] = useState('');
  const [stickyCityDate, setStickyCityDate] = useState(false);

  useEffect(() => {
    try {
      setStickyCityDate(localStorage.getItem('ks_sticky_city_date') === 'true');
    } catch {
      // ignore storage failure
    }
  }, []);

  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicates, setDuplicates] = useState<ProgramDTO[]>([]);
  const [localTypes, setLocalTypes] = useState<ProgramTypeDTO[]>(programTypes);
  const [localLocations, setLocalLocations] = useState<LocationDTO[]>(locations);
  const [savedVenues, setSavedVenues] = useState<VenueDTO[]>([]);

  useEffect(() => {
    setLocalTypes(programTypes);
  }, [programTypes]);

  useEffect(() => {
    setLocalLocations(locations);
  }, [locations]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/venues', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items)) setSavedVenues(d.items);
      })
      .catch(() => {});
  }, [open]);

  const extraFilledCount = [
    programTypeId || customTypeInput ? '1' : '',
    hostRole,
    wardNo,
    contactPerson,
    titleEn,
    notes,
  ].filter((x) => String(x).trim().length > 0).length;

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setDuplicates([]);
    setShowMore(false);

    if (editingProgram) {
      setTitleHi(editingProgram.titleHi);
      setLocationId(editingProgram.locationId);
      const matchLoc = locations.find((l) => l.id === editingProgram.locationId);
      setCityQuery(matchLoc?.nameHi || editingProgram.location?.nameHi || '');
      setSelectedCityEn(matchLoc?.nameEn || editingProgram.location?.nameEn || '');
      setCityGroupId(editingProgram.cityGroupId ?? '');
      setStartDate(editingProgram.startDate);
      setEndDate(editingProgram.endDate);
      setMultiDay(editingProgram.startDate !== editingProgram.endDate);
      setTimeMode(editingProgram.timeMode);
      setStartTime(editingProgram.startTime || '');
      setEndTime(editingProgram.endTime || '');
      setTimeNoteHi(editingProgram.timeNoteHi || '');
      setVenueHi(editingProgram.venueHi);
      setNotes(editingProgram.notes);
      setIsHighlighted(editingProgram.isHighlighted);

      setProgramTypeId(editingProgram.programTypeId ?? '');
      setCustomTypeMode(false);
      setCustomTypeInput('');
      setTitleEn(editingProgram.titleEn);
      setHostPrefix(editingProgram.hostPrefix);
      setCustomPrefixMode(
        Boolean(editingProgram.hostPrefix) &&
          !HOST_PREFIX_PRESETS.includes(editingProgram.hostPrefix)
      );
      setHostNameHi(editingProgram.hostNameHi);
      setHostNameEn(editingProgram.hostNameEn);
      setHostRole(editingProgram.hostRole);
      setCustomRoleMode(
        Boolean(editingProgram.hostRole) &&
          !HOST_ROLE_PRESETS.includes(editingProgram.hostRole)
      );
      setContactPerson(editingProgram.contactPerson);
      setPhoneInput(editingProgram.phoneNumbers.join(', '));
      setVenueEn(editingProgram.venueEn);
      setWardNo(editingProgram.wardNo);
      setAddressDetail(editingProgram.addressDetail);
      setPriority(editingProgram.priority);
      setStatus(editingProgram.status);
      setDelegatedTo(editingProgram.delegatedTo);
    } else {
      resetFields(false);
      if (locations.length > 0 && !locationId) {
        setLocationId(locations[0].id);
        setCityQuery(locations[0].nameHi);
        setSelectedCityEn(locations[0].nameEn);
        setCityGroupId(locations[0].parentId ?? locations[0].id);
      }
      setStartDate(initialDate);
      setEndDate(initialDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingProgram]);

  const resetFields = (respectSticky: boolean) => {
    setProgramTypeId('');
    setCustomTypeMode(false);
    setCustomTypeInput('');
    setTitleHi('');
    setTitleEn('');
    setHostPrefix('');
    setCustomPrefixMode(false);
    setHostNameHi('');
    setHostNameEn('');
    setHostRole('');
    setCustomRoleMode(false);
    setContactPerson('');
    setPhoneInput('');
    setVenueHi('');
    setVenueEn('');
    setWardNo('');
    setAddressDetail('');
    setTimeNoteHi('');
    setIsHighlighted(false);
    setPriority('normal');
    setStatus('pending');
    setDelegatedTo('');
    setNotes('');
    setDuplicates([]);
    setErrorMsg('');
    if (!respectSticky) {
      setLocationId(locations[0]?.id ?? '');
      setCityQuery(locations[0]?.nameHi ?? '');
      setSelectedCityEn(locations[0]?.nameEn ?? '');
      setStartDate(initialDate);
      setEndDate(initialDate);
      setMultiDay(false);
    }
  };

  const handleLocationChange = (locIdStr: string) => {
    const id = Number(locIdStr);
    setLocationId(id);
    const loc = locations.find((l) => l.id === id);
    if (loc) setCityGroupId(loc.parentId ?? loc.id);
  };

  const handleAutoTranslate = async () => {
    setTranslating(true);
    try {
      const translateOne = async (text: string, to: 'hi' | 'en') => {
        if (!text.trim()) return '';
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, from: 'auto', to }),
        });
        if (!res.ok) return '';
        const data = await res.json();
        return data.text || '';
      };

      if (titleHi && !titleEn) setTitleEn(await translateOne(titleHi, 'en'));
      if (hostNameHi && !hostNameEn) setHostNameEn(await translateOne(hostNameHi, 'en'));
      if (venueHi && !venueEn) setVenueEn(await translateOne(venueHi, 'en'));
    } finally {
      setTranslating(false);
    }
  };

  const handleCitySelect = (choice: CityChoice) => {
    setCityQuery(choice.nameHi);
    setSelectedCityEn(choice.nameEn);
    if (choice.existingId) {
      setLocationId(choice.existingId);
      setCityGroupId(choice.parentId ?? choice.existingId);
    } else {
      setLocationId('');
      setCityGroupId('');
    }
  };

  const submitForm = async (options?: { force?: boolean; addAnother?: boolean }) => {
    setErrorMsg('');
    const cityText = cityQuery.trim();
    if (!titleHi.trim() && !titleEn.trim()) {
      setErrorMsg('कार्यक्रम का नाम लिखें / Program title is required');
      return;
    }
    if (!locationId && !cityText) {
      setErrorMsg('शहर / कस्बा चुनें या लिखें / Select or type a city');
      return;
    }

    const phoneList = phoneInput
      .split(/[,;/]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedValidPhones: string[] = [];
    const invalidPhones: string[] = [];
    for (const raw of phoneList) {
      const digits = raw.replace(/\D/g, '');
      const norm =
        digits.length === 12 && digits.startsWith('91')
          ? digits.slice(2)
          : digits.length === 11 && digits.startsWith('0')
            ? digits.slice(1)
            : digits;
      if (/^[6-9]\d{9}$/.test(norm)) {
        if (!parsedValidPhones.includes(norm)) parsedValidPhones.push(norm);
      } else {
        invalidPhones.push(raw);
      }
    }
    if (invalidPhones.length > 0) {
      setErrorMsg(`सही 10 अंकों का फ़ोन नंबर लिखें / Invalid phone: ${invalidPhones.join(', ')}`);
      return;
    }
    if (parsedValidPhones.length > 2) {
      setErrorMsg('अधिकतम 2 फ़ोन नंबर ही जोड़ सकते हैं / Maximum 2 phone numbers allowed');
      return;
    }

    const safeReadJson = async (res: Response) => {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) return res.json();
      const txt = await res.text();
      return { error: `HTTP ${res.status}: ${txt.slice(0, 120) || 'Unexpected response'}` };
    };

    setSaving(true);
    try {
      let resolvedLocationId = locationId ? Number(locationId) : 0;
      let resolvedCityGroupId: number | null = cityGroupId ? Number(cityGroupId) : null;

      if (!resolvedLocationId && cityText) {
        const hiName = cityText;
        const enName = selectedCityEn.trim() || hiName;
        const existingLoc = localLocations.find(
          (l) =>
            l.nameHi.trim().toLowerCase() === hiName.toLowerCase() ||
            l.nameEn.trim().toLowerCase() === hiName.toLowerCase() ||
            l.nameEn.trim().toLowerCase() === enName.toLowerCase()
        );
        if (existingLoc) {
          resolvedLocationId = existingLoc.id;
          resolvedCityGroupId = existingLoc.parentId ?? existingLoc.id;
        } else {
          const locRes = await fetch('/api/locations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              nameHi: hiName,
              nameEn: enName,
              type: 'town',
              aliases: [],
              sortOrder: 100,
              isActive: true,
            }),
          });
          const locData = await safeReadJson(locRes);
          if (!locRes.ok || !locData.item?.id) {
            setErrorMsg(locData.error || 'नया शहर सेव नहीं हो पाया');
            setSaving(false);
            return;
          }
          resolvedLocationId = Number(locData.item.id);
          resolvedCityGroupId = resolvedLocationId;
        }
        setLocationId(resolvedLocationId);
        setCityGroupId(resolvedCityGroupId);
      }

      let resolvedProgramTypeId: number | null = programTypeId ? Number(programTypeId) : null;
      if (customTypeMode && customTypeInput.trim()) {
        const ptRes = await fetch('/api/program-types', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nameHi: customTypeInput.trim() }),
        });
        const ptData = await safeReadJson(ptRes);
        if (!ptRes.ok || !ptData.item?.id) {
          setErrorMsg(ptData.error || 'नया प्रकार सेव नहीं हो पाया');
          setSaving(false);
          return;
        }
        resolvedProgramTypeId = Number(ptData.item.id);
      }

      const payload = {
        programTypeId: resolvedProgramTypeId,
        locationId: resolvedLocationId,
        cityGroupId: resolvedCityGroupId,
        titleHi: titleHi.trim(),
        titleEn: titleEn.trim(),
        hostPrefix: hostPrefix.trim(),
        hostNameHi: hostNameHi.trim(),
        hostNameEn: hostNameEn.trim(),
        hostRole: hostRole.trim(),
        contactPerson: contactPerson.trim(),
        phoneNumbers: parsedValidPhones,
        venueHi: venueHi.trim(),
        venueEn: venueEn.trim(),
        addressDetail: addressDetail.trim(),
        wardNo: wardNo.trim(),
        startDate,
        endDate: multiDay ? endDate : startDate,
        startTime: timeMode === 'unspecified' ? '' : startTime,
        endTime: timeMode === 'exact' ? endTime : '',
        timeMode,
        timeNoteHi: timeNoteHi.trim(),
        timeNoteEn: '',
        isHighlighted,
        priority,
        status,
        delegatedTo: status === 'delegated' ? delegatedTo.trim() : '',
        notes: notes.trim(),
        force: Boolean(options?.force),
      };

      const url = editingProgram ? `/api/programs/${editingProgram.id}` : '/api/programs';
      const method = editingProgram ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await safeReadJson(res);
      if (res.status === 409 && data.warning === 'duplicate') {
        setDuplicates(data.duplicates || []);
        return;
      }

      if (!res.ok) {
        const firstErr = data.details
          ? Object.values(data.details).flat().join(' • ')
          : data.error || 'Save failed';
        setErrorMsg(String(firstErr));
        return;
      }

      setDuplicates([]);
      if (options?.addAnother && !editingProgram) {
        resetFields(stickyCityDate);
        onSaved(true);
      } else {
        resetFields(stickyCityDate);
        onSaved(false);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setErrorMsg(`Server error: ${msg}`);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onOpen?.()}
        className="group flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-left text-[15px] font-semibold text-slate-700 shadow-sm transition hover:border-[#1E3A5F] hover:text-[#1E3A5F]"
      >
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#1E3A5F] text-white transition group-hover:scale-105">
            <Plus className="h-4 w-4" />
          </span>
          {t(lang, 'addProgram')}
          <span className="hidden text-xs font-normal text-slate-400 sm:inline">
            • तुरंत सूची में जोड़ने के लिए क्लिक करें
          </span>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-400 group-hover:text-[#1E3A5F]" />
      </button>
    );
  }

  const inputCls =
    'h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15';
  const labelRowCls = 'mb-1.5 flex h-8 items-center justify-between gap-2';
  const labelCls = 'truncate text-sm font-semibold text-slate-700';

  const handleAddNewProgramOption = async (nameHi: string): Promise<ProgramTypeDTO | null> => {
    try {
      const res = await fetch('/api/program-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nameHi }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const created = data.item as ProgramTypeDTO;
      if (created) {
        setLocalTypes((prev) =>
          prev.some((x) => x.id === created.id) ? prev : [...prev, created]
        );
      }
      return created;
    } catch {
      return null;
    }
  };

  return (
    <section
      id="inline-program-form"
      className="rounded-xl border border-slate-300 border-t-4 border-t-[#1E3A5F] bg-white shadow-sm"
    >
      {/* Clean Subtle Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#1E3A5F]/10 text-[#1E3A5F]">
            <Plus className="h-4 w-4" />
          </span>
          <h2 className="text-base font-bold text-[#1E3A5F]">
            {editingProgram ? t(lang, 'edit') : t(lang, 'addProgram')}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Balanced 2-Row Quick-Entry Grid */}
      <div className="space-y-3.5 px-5 py-4">
        {errorMsg && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-sm font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        {duplicates.length > 0 && (
          <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
            <div className="mb-1 flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {t(lang, 'duplicateWarning')}
            </div>
            <ul className="mb-2 list-disc space-y-0.5 pl-5 text-xs font-medium">
              {duplicates.map((d) => (
                <li key={d.id}>
                  {d.titleHi || d.titleEn} — {d.startDate}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => submitForm({ force: true })}
              className="rounded-md bg-amber-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              फिर भी सेव करें
            </button>
          </div>
        )}

        {/* Row 1: Razor-aligned 12-col grid (all label rows h-8, all inputs h-[46px]) */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-12">
          <TitleAutocomplete
            className="lg:col-span-4"
            label="कार्यक्रम का नाम"
            required
            value={titleHi}
            onChange={setTitleHi}
            programTypes={localTypes}
            onSelectType={(pt) => setProgramTypeId(pt.id)}
            onAddNewOption={handleAddNewProgramOption}
            onDeleteOption={async (pt) => {
              const res = await fetch(`/api/program-types/${pt.id}`, { method: 'DELETE' });
              if (res.ok) {
                setLocalTypes((prev) => prev.filter((x) => x.id !== pt.id));
                if (programTypeId === pt.id) setProgramTypeId('');
              }
            }}
            placeholder="उदा. shaadi, katha, bhandara"
          />

          <div className="lg:col-span-2">
            <div className={labelRowCls}>
              <label className={labelCls}>उपसर्ग</label>
            </div>
            <select
              value={customPrefixMode ? CUSTOM_VALUE : hostPrefix}
              onChange={(e) => {
                if (e.target.value === CUSTOM_VALUE) {
                  setCustomPrefixMode(true);
                  if (HOST_PREFIX_PRESETS.includes(hostPrefix)) setHostPrefix('');
                } else {
                  setCustomPrefixMode(false);
                  setHostPrefix(e.target.value);
                }
              }}
              className={inputCls}
            >
              {HOST_PREFIX_PRESETS.map((p) => (
                <option key={p} value={p}>{p || '—'}</option>
              ))}
              <option value={CUSTOM_VALUE}>अन्य...</option>
            </select>
            {customPrefixMode && (
              <input
                type="text"
                autoComplete="off"
                value={hostPrefix}
                onChange={(e) => setHostPrefix(e.target.value)}
                placeholder="Mr. / पं."
                className={`${inputCls} mt-1.5`}
              />
            )}
          </div>

          <TranslitInput
            className="lg:col-span-3"
            label="आयोजक / परिवार का नाम"
            value={hostNameHi}
            onChange={setHostNameHi}
            placeholder="उदा. महेश साहू जी"
          />

          <div className="lg:col-span-3">
            {(() => {
              const tokens = phoneInput
                .split(/[,;/]+/)
                .map((s) => s.trim())
                .filter(Boolean);
              const valid: string[] = [];
              const bad: Array<{ raw: string; len: number }> = [];
              let hasDuplicate = false;
              for (const raw of tokens) {
                const digits = raw.replace(/\D/g, '');
                const norm =
                  digits.length === 12 && digits.startsWith('91')
                    ? digits.slice(2)
                    : digits.length === 11 && digits.startsWith('0')
                      ? digits.slice(1)
                      : digits;
                if (/^[6-9]\d{9}$/.test(norm)) {
                  if (valid.includes(norm)) {
                    hasDuplicate = true;
                  } else {
                    valid.push(norm);
                  }
                } else {
                  bad.push({ raw, len: norm.length });
                }
              }
              const tooMany = valid.length > 2;
              const hasError = bad.length > 0 || tooMany;
              return (
                <>
                  <div className={labelRowCls}>
                    <label className={labelCls}>फ़ोन नं. (अधिकतम 2)</label>
                    {tooMany ? (
                      <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
                        Max 2!
                      </span>
                    ) : bad.length > 0 ? (
                      <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
                        {bad.length} गलत
                      </span>
                    ) : valid.length > 0 ? (
                      <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        ✓ {valid.length}/2
                      </span>
                    ) : null}
                  </div>
                  <input
                    type="text"
                    inputMode="tel"
                    autoComplete="off"
                    value={phoneInput}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^\d,\s+\-;/]/g, '');
                      setPhoneInput(cleaned);
                    }}
                    placeholder="9575861077, 7479449442"
                    className={`${inputCls} ${
                      hasError
                        ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                        : ''
                    }`}
                  />
                  {tooMany && (
                    <p className="mt-1 text-xs font-bold text-red-700">
                      अधिकतम 2 फ़ोन नंबर ही जोड़ सकते हैं ({valid.length} लिखे गए)।
                    </p>
                  )}
                  {!tooMany && bad.length > 0 && (
                    <p className="mt-1 text-xs font-bold text-red-700">
                      सही 10-अंक (6–9 से शुरू):{' '}
                      {bad.map((b) => `${b.raw} (${b.len} अंक)`).join(', ')}
                    </p>
                  )}
                  {!hasError && hasDuplicate && (
                    <p className="mt-1 text-xs font-bold text-amber-700">
                      एक ही नंबर दो बार लिखा है — केवल 1 बार सेव होगा।
                    </p>
                  )}
                  {!hasError && valid.length === 2 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {valid.map((num) => (
                        <span
                          key={num}
                          className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800"
                        >
                          {num}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>

        {/* Row 2: Where & When (exact same h-8 label rows + h-[46px] inputs) */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <div className={labelRowCls}>
              <label className={labelCls}>
                शहर / कस्बा <span className="text-red-600">*</span>
              </label>
            </div>
            <CityAutocomplete
              value={cityQuery}
              locations={localLocations}
              onCityCreated={(created) => {
                setLocalLocations((prev) =>
                  prev.some((l) => l.id === created.id) ? prev : [...prev, created]
                );
              }}
              onChangeText={(txt) => {
                setCityQuery(txt);
                setSelectedCityEn('');
                const exact = localLocations.find(
                  (l) =>
                    l.nameHi.trim().toLowerCase() === txt.trim().toLowerCase() ||
                    l.nameEn.trim().toLowerCase() === txt.trim().toLowerCase()
                );
                if (exact) {
                  setLocationId(exact.id);
                  setCityGroupId(exact.parentId ?? exact.id);
                } else {
                  setLocationId('');
                }
              }}
              onSelect={handleCitySelect}
            />
          </div>

          <VenueAutocomplete
            className="lg:col-span-3"
            label="स्थान / पता"
            value={venueHi}
            onChange={setVenueHi}
            locationId={locationId}
            cityName={cityQuery.trim()}
            venues={savedVenues}
            onVenueCreated={(created) => {
              setSavedVenues((prev) =>
                prev.some((v) => v.id === created.id) ? prev : [...prev, created]
              );
            }}
            onSelectVenue={(v) => {
              if (!locationId && v.locationId) {
                const matchLoc = localLocations.find((l) => l.id === v.locationId);
                if (matchLoc) {
                  setLocationId(matchLoc.id);
                  setCityGroupId(matchLoc.parentId ?? matchLoc.id);
                  setCityQuery(matchLoc.nameHi);
                  setSelectedCityEn(matchLoc.nameEn);
                }
              }
            }}
            placeholder="उदा. मंगल भवन / गार्डन"
          />

          <div className="lg:col-span-3">
            <div className={labelRowCls}>
              <label className={labelCls}>दिनांक</label>
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={multiDay}
                  onChange={(e) => {
                    setMultiDay(e.target.checked);
                    if (!e.target.checked) setEndDate(startDate);
                  }}
                  className="h-3.5 w-3.5 accent-[#1E3A5F]"
                />
                कई दिन
              </label>
            </div>
            <div className={`grid gap-1.5 ${multiDay ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (!multiDay || endDate < e.target.value) setEndDate(e.target.value);
                }}
                className={inputCls}
              />
              {multiDay && (
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputCls}
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className={labelRowCls}>
              <label className={labelCls}>समय</label>
              <div className="flex shrink-0 gap-1">
                {(
                  [
                    ['exact', 'से–तक'],
                    ['open_ended', 'बजे से'],
                    ['unspecified', 'तय नहीं'],
                  ] as Array<[TimeMode, string]>
                ).map(([mode, lbl]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTimeMode(mode)}
                    className={`h-7 rounded-md border px-2 text-xs font-bold transition ${
                      timeMode === mode
                        ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                        : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            {timeMode !== 'unspecified' ? (
              <div className={`grid gap-1.5 ${timeMode === 'exact' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputCls}
                />
                {timeMode === 'exact' && (
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={inputCls}
                  />
                )}
              </div>
            ) : (
              <div className="flex h-[46px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-400">
                तय नहीं
              </div>
            )}
          </div>
        </div>

        {/* Expandable Extra Details (only visible when toggled) */}
        {showMore && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3.5 md:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <div className={labelRowCls}>
                <label className={labelCls}>प्रकार (Type)</label>
              </div>
              <select
                value={customTypeMode ? CUSTOM_VALUE : programTypeId}
                onChange={(e) => {
                  if (e.target.value === CUSTOM_VALUE) {
                    setCustomTypeMode(true);
                    setProgramTypeId('');
                  } else {
                    setCustomTypeMode(false);
                    setCustomTypeInput('');
                    setProgramTypeId(e.target.value ? Number(e.target.value) : '');
                  }
                }}
                className={inputCls}
              >
                <option value="">— सामान्य —</option>
                {localTypes.map((pt) => (
                  <option key={pt.id} value={pt.id}>{pt.nameHi}</option>
                ))}
                <option value={CUSTOM_VALUE}>अन्य (नया लिखें)...</option>
              </select>
              {customTypeMode && (
                <div className="mt-1.5">
                  <TranslitInput
                    value={customTypeInput}
                    onChange={setCustomTypeInput}
                    placeholder="नया प्रकार लिखें"
                  />
                </div>
              )}
            </div>

            <div className="lg:col-span-3">
              <div className={labelRowCls}>
                <label className={labelCls}>पद / भूमिका</label>
              </div>
              <select
                value={customRoleMode ? CUSTOM_VALUE : hostRole}
                onChange={(e) => {
                  if (e.target.value === CUSTOM_VALUE) {
                    setCustomRoleMode(true);
                    if (HOST_ROLE_PRESETS.includes(hostRole)) setHostRole('');
                  } else {
                    setCustomRoleMode(false);
                    setHostRole(e.target.value);
                  }
                }}
                className={inputCls}
              >
                {HOST_ROLE_PRESETS.map((r) => (
                  <option key={r} value={r}>{r || '—'}</option>
                ))}
                <option value={CUSTOM_VALUE}>अन्य (लिखें)...</option>
              </select>
              {customRoleMode && (
                <div className="mt-1.5">
                  <TranslitInput
                    value={hostRole}
                    onChange={setHostRole}
                    placeholder="उदा. विधायक"
                  />
                </div>
              )}
            </div>

            <TranslitInput
              className="lg:col-span-2"
              label="संपर्क व्यक्ति"
              value={contactPerson}
              onChange={setContactPerson}
              placeholder="दिनेश"
            />

            <div className="lg:col-span-2">
              <div className={labelRowCls}>
                <label className={labelCls}>वार्ड नं.</label>
              </div>
              <input
                type="text"
                value={wardNo}
                onChange={(e) => setWardNo(e.target.value)}
                placeholder="12"
                className={inputCls}
              />
            </div>

            <div className="lg:col-span-2">
              <div className={labelRowCls}>
                <label className={labelCls}>स्थिति</label>
              </div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProgramStatus)}
                className={inputCls}
              >
                <option value="pending">{t(lang, 'pending')}</option>
                <option value="confirmed">{t(lang, 'confirmed')}</option>
                <option value="visited">{t(lang, 'visited')}</option>
                <option value="delegated">{t(lang, 'delegated')}</option>
                <option value="skipped">{t(lang, 'skipped')}</option>
              </select>
            </div>

            <TranslitInput
              className="lg:col-span-9"
              label="विवरण / नोट्स"
              value={notes}
              onChange={setNotes}
              placeholder="अतिरिक्त जानकारी..."
            />

            <div className="lg:col-span-3">
              <div className={labelRowCls}>
                <label className={labelCls}>Title (English)</label>
              </div>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-12">
              {!editingProgram ? (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={stickyCityDate}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setStickyCityDate(next);
                      try {
                        localStorage.setItem('ks_sticky_city_date', String(next));
                      } catch {
                        // ignore storage failure
                      }
                    }}
                    className="h-3.5 w-3.5 accent-[#1E3A5F]"
                  />
                  {t(lang, 'stickyLocation')}
                </label>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={handleAutoTranslate}
                disabled={translating}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Languages className="h-3.5 w-3.5" />
                {translating ? '...' : 'HI ↔ EN अनुवाद'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Single-line Clean Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/80 px-5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsHighlighted((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
              isHighlighted
                ? 'border-amber-500 bg-[#FFF3BF] text-amber-950'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Star className={`h-4 w-4 ${isHighlighted ? 'fill-amber-500 text-amber-600' : ''}`} />
            {highlightLabel}
          </button>

          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-sm font-semibold text-[#1E3A5F] hover:bg-blue-50"
          >
            {showMore ? 'कम विकल्प' : 'और विवरण'}
            {!showMore && extraFilledCount > 0 && (
              <span className="rounded-full bg-[#1E3A5F] px-1.5 py-0.2 text-[11px] font-bold text-white">
                {extraFilledCount}
              </span>
            )}
            {showMore ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3.5 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-200/70"
          >
            {t(lang, 'cancel')}
          </button>
          {!editingProgram && (
            <button
              type="button"
              disabled={saving}
              onClick={() => submitForm({ addAnother: true })}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F] bg-white px-3.5 py-1.5 text-sm font-bold text-[#1E3A5F] hover:bg-blue-50"
            >
              <Plus className="h-4 w-4" />
              अगला
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => submitForm()}
            className="rounded-lg bg-[#1E3A5F] px-5 py-1.5 text-sm font-bold text-white shadow-sm hover:bg-[#152B47]"
          >
            {saving ? '...' : t(lang, 'save')}
          </button>
        </div>
      </div>
    </section>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ProgramFormDrawer } from '@/components/ProgramFormDrawer';
import { PaginationBar } from '@/components/PaginationBar';
import { OFFLINE_CITIES } from '@/lib/india-cities';
import {
  addDaysIso,
  formatDateRangeCompact,
  formatDayHeading,
  formatTimeDisplay,
  pickText,
  t,
} from '@/lib/i18n';
import type {
  LocationDTO,
  ProgramDTO,
  ProgramTypeDTO,
  SortMode,
} from '@/lib/types';

export default function ScheduleBoardPage() {
  const { settings, lang } = useApp();

  const [dateFrom, setDateFrom] = useState('2026-12-26');
  const [dateTo, setDateTo] = useState('2026-12-27');
  const [query, setQuery] = useState('');
  const [cityId, setCityId] = useState('all');
  const [timeSlot, setTimeSlot] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [highlightedOnly, setHighlightedOnly] = useState(false);
  const [sort, setSort] = useState<SortMode>('city');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);

  const [programs, setPrograms] = useState<ProgramDTO[]>([]);
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [programTypes, setProgramTypes] = useState<ProgramTypeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramDTO | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchActiveIdx, setSearchActiveIdx] = useState(-1);

  const citySuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const out: Array<{ key: string; nameHi: string; nameEn: string; aliases: string[]; saved: boolean }> = [];

    for (const loc of locations) {
      if (
        loc.nameHi.toLowerCase().includes(q) ||
        loc.nameEn.toLowerCase().includes(q) ||
        loc.aliases.some((a) => a.toLowerCase().includes(q))
      ) {
        seen.add(loc.nameHi.toLowerCase());
        seen.add(loc.nameEn.toLowerCase());
        out.push({ key: `db-${loc.id}`, nameHi: loc.nameHi, nameEn: loc.nameEn, aliases: loc.aliases, saved: true });
      }
    }
    for (const c of OFFLINE_CITIES) {
      if (seen.has(c.nameHi.toLowerCase()) || seen.has(c.nameEn.toLowerCase())) continue;
      if (
        c.nameHi.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        (c.aliases || []).some((a) => a.toLowerCase().includes(q))
      ) {
        out.push({ key: `off-${c.nameEn}`, nameHi: c.nameHi, nameEn: c.nameEn, aliases: c.aliases || [], saved: false });
      }
    }
    return out.slice(0, 8);
  }, [locations, query]);

  const highlightLabel =
    lang === 'en'
      ? settings.highlightLabelEn
      : lang === 'hinglish'
        ? settings.highlightLabelHinglish
        : settings.highlightLabelHi;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const loadMeta = useCallback(async () => {
    const [locRes, typeRes] = await Promise.all([
      fetch('/api/locations', { cache: 'no-store' }),
      fetch('/api/program-types', { cache: 'no-store' }),
    ]);
    if (locRes.ok) {
      const ld = await locRes.json();
      setLocations(ld.items || []);
    }
    if (typeRes.ok) {
      const td = await typeRes.json();
      setProgramTypes(td.items || []);
    }
  }, []);

  const loadPrograms = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      qs.set('expandDays', 'true');
      if (query.trim()) qs.set('q', query.trim());
      if (cityId !== 'all') qs.set('cityId', cityId);
      if (timeSlot !== 'all') qs.set('timeSlot', timeSlot);
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (highlightedOnly) qs.set('highlightedOnly', 'true');
      qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('pageSize', pageSize === 0 ? 'all' : String(pageSize));

      const res = await fetch(`/api/programs?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPrograms(data.items || []);
        setTotalCount(typeof data.total === 'number' ? data.total : (data.items?.length || 0));
      }
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, query, cityId, timeSlot, statusFilter, highlightedOnly, sort, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [dateFrom, dateTo, query, cityId, timeSlot, statusFilter, highlightedOnly, sort]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const timer = setTimeout(loadPrograms, 100);
    return () => clearTimeout(timer);
  }, [loadPrograms]);

  // Auto-refresh live when new entries sync in from the PA's phone
  useEffect(() => {
    const onSynced = () => {
      loadMeta();
      loadPrograms();
    };
    window.addEventListener('karyakram:synced', onSynced);
    return () => window.removeEventListener('karyakram:synced', onSynced);
  }, [loadMeta, loadPrograms]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditing(null);
        setDrawerOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const topCities = useMemo(() => locations.filter((l) => !l.parentId), [locations]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ProgramDTO[]>();
    for (const p of programs) {
      const k = p.activeDate || p.startDate;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(p);
    }
    return Array.from(map.entries()).sort((a, b) =>
      sort === 'date_desc' ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0])
    );
  }, [programs, sort]);

  const toggleHighlight = async (p: ProgramDTO) => {
    await fetch(`/api/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isHighlighted: !p.isHighlighted }),
    });
    loadPrograms();
  };

  const toggleVisited = async (p: ProgramDTO) => {
    const nextStatus = p.status === 'visited' ? 'pending' : 'visited';
    const res = await fetch(`/api/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showToast(
        nextStatus === 'visited'
          ? t(lang, 'markedVisitedToast')
          : t(lang, 'markedPendingToast')
      );
      loadPrograms();
    }
  };

  const archiveProgram = async (p: ProgramDTO) => {
    if (!confirm(`"${p.titleHi || p.titleEn}" को सूची से हटाएँ?`)) return;
    await fetch(`/api/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isArchived: true }),
    });
    showToast('कचरा पेटी में भेजा गया (बैकअप → कचरा पेटी से 30 दिन तक वापस लाएँ)');
    loadPrograms();
  };

  const buildFilterQs = () => {
    const qs = new URLSearchParams();
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    if (query.trim()) qs.set('q', query.trim());
    if (cityId !== 'all') qs.set('cityId', cityId);
    if (timeSlot !== 'all') qs.set('timeSlot', timeSlot);
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (highlightedOnly) qs.set('highlightedOnly', 'true');
    qs.set('sort', sort);
    qs.set('groupByCity', sort === 'city' ? 'true' : 'false');
    return qs.toString();
  };

  const isCityGrouped = sort === 'city' || sort === 'city_alpha';

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1E3A5F] px-5 py-3 text-base font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Simple Classic Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-lg font-bold text-slate-800">
          {t(lang, 'totalEvents')}: <span className="text-[#1E3A5F]">{totalCount}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`/api/export/excel?${buildFilterQs()}&orientation=${sort === 'city' ? 'portrait' : 'landscape'}&lang=${lang === 'en' ? 'en' : 'hi'}`}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-emerald-700 bg-white px-4 py-2.5 text-base font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <Download className="h-5 w-5" />
            {t(lang, 'exportExcel')}
          </a>
          <Link
            href={`/print?${buildFilterQs()}`}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-[#1E3A5F] bg-white px-4 py-2.5 text-base font-bold text-[#1E3A5F] hover:bg-slate-100"
          >
            <Printer className="h-5 w-5" />
            {t(lang, 'printA4')}
          </Link>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-[#152B47]"
          >
            <Plus className="h-5 w-5" />
            {t(lang, 'addProgram')}
          </button>
        </div>
      </div>

      {/* Simple, Spacious Search & Filter Box */}
      <section className="space-y-4 rounded-xl border-2 border-slate-300 bg-white p-4 shadow-sm sm:p-5">
        {/* Big Search Input with Offline City Autocomplete */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            name="ks-main-search"
            autoComplete="new-password"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchActiveIdx(-1);
            }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                if (citySuggestions.length === 0) return;
                e.preventDefault();
                if (!searchFocused) {
                  setSearchFocused(true);
                  setSearchActiveIdx(0);
                } else {
                  setSearchActiveIdx((prev) => (prev + 1) % citySuggestions.length);
                }
              } else if (e.key === 'ArrowUp') {
                if (citySuggestions.length === 0) return;
                e.preventDefault();
                if (!searchFocused) {
                  setSearchFocused(true);
                  setSearchActiveIdx(citySuggestions.length - 1);
                } else {
                  setSearchActiveIdx((prev) => (prev <= 0 ? citySuggestions.length - 1 : prev - 1));
                }
              } else if (e.key === 'Enter' && searchFocused && searchActiveIdx >= 0 && citySuggestions[searchActiveIdx]) {
                e.preventDefault();
                setQuery(citySuggestions[searchActiveIdx].nameHi);
                setSearchFocused(false);
                setSearchActiveIdx(-1);
              } else if (e.key === 'Escape') {
                setSearchFocused(false);
                setSearchActiveIdx(-1);
              }
            }}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full rounded-lg border-2 border-slate-300 bg-slate-50 py-3 pl-12 pr-4 text-lg font-medium text-slate-900 placeholder:text-slate-500 focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
          />
          {searchFocused && citySuggestions.length > 0 && (
            <div role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border-2 border-slate-300 bg-white shadow-lg">
              {citySuggestions.map((loc, idx) => {
                const isActive = searchActiveIdx === idx;
                return (
                  <button
                    key={loc.key}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setSearchActiveIdx(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setQuery(loc.nameHi);
                      setSearchFocused(false);
                      setSearchActiveIdx(-1);
                    }}
                    className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-left text-base last:border-b-0 ${
                      isActive ? 'bg-blue-100 ring-1 ring-inset ring-[#1E3A5F]/40' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold text-slate-900">
                      <MapPin className="h-4 w-4 text-[#D97706]" />
                      {loc.nameHi}
                      {loc.nameEn && loc.nameEn !== loc.nameHi && (
                        <span className="font-medium text-slate-500">({loc.nameEn})</span>
                      )}
                    </span>
                    {loc.aliases.length > 0 && (
                      <span className="truncate text-xs font-medium text-slate-500">
                        {loc.aliases.slice(0, 3).join(', ')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Large Filters Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'dateFrom')}
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                if (dateTo < e.target.value) setDateTo(e.target.value);
              }}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'dateTo')}
            </label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'colCity')}
            </label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900"
            >
              <option value="all">{t(lang, 'allCities')}</option>
              {topCities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameHi}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'colTime')}
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900"
            >
              <option value="all">{t(lang, 'allTimes')}</option>
              <option value="morning">{t(lang, 'morning')}</option>
              <option value="afternoon">{t(lang, 'afternoon')}</option>
              <option value="evening">{t(lang, 'evening')}</option>
              <option value="night">{t(lang, 'night')}</option>
              <option value="unspecified">{t(lang, 'unspecified')}</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'sortBy')}
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-[#1E3A5F]"
            >
              <option value="city">{t(lang, 'sortCity')}</option>
              <option value="city_alpha">{t(lang, 'sortCityAlpha')}</option>
              <option value="person">{t(lang, 'sortPerson')}</option>
              <option value="person_desc">{t(lang, 'sortPersonDesc')}</option>
              <option value="time">{t(lang, 'sortTime')}</option>
              <option value="time_desc">{t(lang, 'sortTimeDesc')}</option>
              <option value="date_desc">{t(lang, 'sortDateDesc')}</option>
              <option value="highlight">{t(lang, 'sortHighlight')}</option>
              <option value="ending_soon">{t(lang, 'sortEndingSoon')}</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setHighlightedOnly((v) => !v)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2 text-base font-bold transition ${
                highlightedOnly
                  ? 'border-amber-500 bg-[#FFF3BF] text-amber-950'
                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Star className={`h-4 w-4 ${highlightedOnly ? 'fill-amber-500 text-amber-600' : ''}`} />
              {highlightLabel}
            </button>
            <button
              type="button"
              title={t(lang, 'resetFilters')}
              onClick={() => {
                setQuery('');
                setCityId('all');
                setTimeSlot('all');
                setStatusFilter('all');
                setHighlightedOnly(false);
                setSort('city');
              }}
              className="rounded-lg border-2 border-slate-300 bg-white p-2.5 text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Quick Date Buttons + Status Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDateTo(dateFrom)}
              className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800 hover:bg-slate-200"
            >
              {t(lang, 'singleDay')}
            </button>
            <button
              type="button"
              onClick={() => setDateTo(addDaysIso(dateFrom, 1))}
              className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800 hover:bg-slate-200"
            >
              {t(lang, 'twoDays')}
            </button>
            <button
              type="button"
              onClick={() => setDateTo(addDaysIso(dateFrom, 6))}
              className="rounded-md border border-slate-300 bg-slate-100 px-3 py-1 text-sm font-bold text-slate-800 hover:bg-slate-200"
            >
              {t(lang, 'thisWeek')}
            </button>

            <span className="mx-1 hidden h-5 w-px bg-slate-300 sm:inline-block" />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`rounded-md border px-3 py-1 text-sm font-bold ${
                statusFilter === 'visited'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-white text-slate-800'
              }`}
            >
              <option value="all">{t(lang, 'allStatuses')}</option>
              <option value="pending">{t(lang, 'pendingOnly')}</option>
              <option value="visited">{t(lang, 'visitedOnly')}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Inline Collapsible Add / Edit Form Directly Above the Table */}
      <ProgramFormDrawer
        open={drawerOpen}
        onOpen={() => {
          setEditing(null);
          setDrawerOpen(true);
        }}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        onSaved={() => {
          showToast(editing ? 'अपडेट हो गया' : 'कार्यक्रम सूची में जुड़ गया');
          setEditing(null);
          loadMeta();
          loadPrograms();
        }}
        lang={lang}
        locations={locations}
        programTypes={programTypes}
        editingProgram={editing}
        defaultDate={dateFrom}
        highlightLabel={highlightLabel}
      />

      {/* Classic Sheet-Style Program Table */}
      {loading ? (
        <div className="rounded-xl border-2 border-slate-300 bg-white py-20 text-center text-lg font-semibold text-slate-600">
          लोड हो रहा है / Loading...
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-400 bg-white py-20 text-center">
          <p className="text-lg font-semibold text-slate-700">{t(lang, 'noPrograms')}</p>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white"
          >
            <Plus className="h-5 w-5" />
            {t(lang, 'addProgram')}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map(([dateStr, dayItems]) => {
            let serial = 1;
            let lastCityKey = '';
            const totalCols = 5 + (isCityGrouped ? 0 : 1);

            return (
              <div
                key={dateStr}
                className="rounded-xl border-2 border-slate-400 bg-white shadow-sm"
              >
                {/* Classic Bold Sticky Day Banner */}
                <div className="sticky top-[66px] z-20 flex h-14 items-center justify-center rounded-t-[10px] border-b-2 border-slate-400 bg-[#1E3A5F] px-5 text-center text-white shadow-sm">
                  <h2 className="text-2xl font-bold tracking-wide">
                    {formatDayHeading(dateStr, lang)}
                  </h2>
                </div>

                <div className="overflow-x-clip">
                  <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
                    <thead>
                      <tr className="text-base font-bold text-slate-900">
                        <th className="sticky top-[122px] z-10 w-14 border-b-2 border-r border-slate-300 border-b-slate-400 bg-slate-100 px-3 py-3 text-center shadow-sm">
                          {t(lang, 'colSno')}
                        </th>
                        {!isCityGrouped && (
                          <th className="sticky top-[122px] z-10 w-40 border-b-2 border-r border-slate-300 border-b-slate-400 bg-slate-100 px-4 py-3 shadow-sm">
                            {t(lang, 'colCity')}
                          </th>
                        )}
                        <th className="sticky top-[122px] z-10 border-b-2 border-r border-slate-300 border-b-slate-400 bg-slate-100 px-4 py-3 shadow-sm">
                          {t(lang, 'colProgram')}
                        </th>
                        <th className="sticky top-[122px] z-10 w-[30%] border-b-2 border-r border-slate-300 border-b-slate-400 bg-slate-100 px-4 py-3 shadow-sm">
                          {t(lang, 'colVenue')}
                        </th>
                        <th className="sticky top-[122px] z-10 w-44 border-b-2 border-r border-slate-300 border-b-slate-400 bg-slate-100 px-4 py-3 shadow-sm">
                          {t(lang, 'colTime')}
                        </th>
                        <th className="sticky top-[122px] z-10 w-48 border-b-2 border-b-slate-400 bg-slate-100 px-3 py-3 text-center shadow-sm">
                          {lang === 'en' ? 'Actions' : 'कार्रवाई'}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayItems.map((p) => {
                        const cityObj = p.cityGroup ?? p.location;
                        const cityKey = String(cityObj?.id ?? 0);
                        const cityLabel = cityObj
                          ? pickText(cityObj.nameHi, cityObj.nameEn, lang === 'hinglish' ? 'hi' : lang)
                          : '—';
                        const showCityRow = isCityGrouped && cityKey !== lastCityKey;
                        if (showCityRow) lastCityKey = cityKey;

                        const title = pickText(p.titleHi, p.titleEn, lang === 'hinglish' ? 'hi' : lang);
                        const host = pickText(p.hostNameHi, p.hostNameEn, lang === 'hinglish' ? 'hi' : lang);
                        const venue = pickText(p.venueHi, p.venueEn, lang === 'hinglish' ? 'hi' : lang);

                        return (
                          <React.Fragment key={`${dateStr}-${p.id}`}>
                            {showCityRow && (
                              <tr className="border-y-2 border-slate-400 bg-slate-200/80">
                                <td
                                  colSpan={totalCols}
                                  className="px-4 py-2 text-center text-xl font-bold text-slate-900"
                                >
                                  {cityLabel}
                                </td>
                              </tr>
                            )}
                            <tr
                              className={`border-b border-slate-300 transition hover:bg-slate-50 ${
                                p.isHighlighted ? 'row-highlighted' : 'bg-white'
                              }`}
                            >
                              <td className="border-r border-slate-300 px-3 py-4 text-center text-lg font-bold text-slate-900">
                                {serial++}
                              </td>

                              {!isCityGrouped && (
                                <td className="border-r border-slate-300 px-4 py-4 text-[17px] font-bold text-slate-900">
                                  {cityLabel}
                                </td>
                              )}

                              <td className="border-r border-slate-300 px-4 py-4 text-[17px] leading-relaxed text-slate-900">
                                <div className="flex flex-wrap items-center gap-2 font-bold text-slate-950">
                                  <span>{title}</span>
                                  {p.startDate !== p.endDate && (
                                    <span className="font-semibold text-slate-800">
                                      ({formatDateRangeCompact(p.startDate, p.endDate, lang === 'en' ? 'en' : 'hi')})
                                    </span>
                                  )}
                                  {p.status === 'visited' && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600 bg-emerald-100 px-2.5 py-0.5 text-sm font-bold text-emerald-900">
                                      <CheckCircle2 className="h-4 w-4" />
                                      {t(lang, 'visited')}
                                    </span>
                                  )}
                                </div>
                                {(p.hostPrefix || host || p.hostRole) && (
                                  <div className="mt-1.5 border-t border-slate-300/80 pt-1 text-base font-medium text-slate-800">
                                    {[p.hostPrefix, host, p.hostRole].filter(Boolean).join(' ')}
                                  </div>
                                )}
                                {p.phoneNumbers.length > 0 && (
                                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                    {p.phoneNumbers.map((ph) => (
                                      <a
                                        key={ph}
                                        href={`tel:${ph}`}
                                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-0.5 text-[15px] font-bold text-[#1E3A5F] hover:bg-blue-50"
                                      >
                                        <Phone className="h-4 w-4" />
                                        {ph}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </td>

                              <td className="border-r border-slate-300 px-4 py-4 text-[16.5px] leading-relaxed text-slate-900">
                                <div>
                                  {venue}
                                  {p.wardNo ? ` (${lang === 'en' ? 'Ward' : 'वार्ड नं.'} ${p.wardNo})` : ''}
                                </div>
                                {p.contactPerson && (
                                  <div className="mt-0.5 text-[15px] font-medium text-slate-700">
                                    {p.contactPerson}
                                  </div>
                                )}
                                {p.notes && (
                                  <div className="mt-1 text-[14px] text-slate-700">
                                    {p.notes}
                                  </div>
                                )}
                              </td>

                              <td className="border-r border-slate-300 px-4 py-4 text-[17px] font-bold text-slate-900">
                                {formatTimeDisplay(p, lang) || (
                                  <span className="font-normal text-slate-400">—</span>
                                )}
                              </td>

                              <td className="px-2 py-3 text-center">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    title={p.status === 'visited' ? t(lang, 'undoVisited') : t(lang, 'markVisited')}
                                    onClick={() => toggleVisited(p)}
                                    className={`rounded-lg border p-2 transition ${
                                      p.status === 'visited'
                                        ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                                        : 'border-slate-300 bg-white text-emerald-700 hover:bg-emerald-50'
                                    }`}
                                  >
                                    <CheckCircle2 className="h-5 w-5" />
                                  </button>
                                  <button
                                    type="button"
                                    title={highlightLabel}
                                    onClick={() => toggleHighlight(p)}
                                    className="rounded-lg border border-slate-300 bg-white p-2 hover:bg-amber-100"
                                  >
                                    <Star
                                      className={`h-5 w-5 ${
                                        p.isHighlighted
                                          ? 'fill-amber-500 text-amber-600'
                                          : 'text-slate-500'
                                      }`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    title={t(lang, 'edit')}
                                    onClick={() => {
                                      setEditing(p);
                                      setDrawerOpen(true);
                                      setTimeout(() => {
                                        document.getElementById('inline-program-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                      }, 50);
                                    }}
                                    className="rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100"
                                  >
                                    <Pencil className="h-5 w-5" />
                                  </button>
                                  <button
                                    type="button"
                                    title={t(lang, 'archive')}
                                    onClick={() => archiveProgram(p)}
                                    className="rounded-lg border border-slate-300 bg-white p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-5 w-5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}

          {!loading && totalCount > 0 && (
            <PaginationBar
              page={page}
              pageSize={pageSize}
              total={totalCount}
              lang={lang}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Download,
  Pencil,
  Phone,
  Printer,
  RotateCcw,
  Search,
  Undo2,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { ProgramFormDrawer } from '@/components/ProgramFormDrawer';
import { PaginationBar } from '@/components/PaginationBar';
import {
  formatDateRangeCompact,
  formatShortDate,
  formatTimeDisplay,
  pickText,
  t,
} from '@/lib/i18n';
import type { LocationDTO, ProgramDTO, ProgramTypeDTO, SortMode } from '@/lib/types';

export default function VisitedHistoryPage() {
  const { settings, lang } = useApp();

  const [query, setQuery] = useState('');
  const [cityId, setCityId] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sort, setSort] = useState<SortMode>('date_desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);

  const [programs, setPrograms] = useState<ProgramDTO[]>([]);
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [programTypes, setProgramTypes] = useState<ProgramTypeDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState<ProgramDTO | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  useEffect(() => {
    Promise.all([
      fetch('/api/locations', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/program-types', { cache: 'no-store' }).then((r) => r.json()),
    ]).then(([ld, td]) => {
      setLocations(ld.items || []);
      setProgramTypes(td.items || []);
    });
  }, []);

  const loadVisited = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('status', 'visited');
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      if (query.trim()) qs.set('q', query.trim());
      if (cityId !== 'all') qs.set('cityId', cityId);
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
  }, [dateFrom, dateTo, query, cityId, sort, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [dateFrom, dateTo, query, cityId, sort]);

  useEffect(() => {
    const timer = setTimeout(loadVisited, 100);
    return () => clearTimeout(timer);
  }, [loadVisited]);

  const topCities = useMemo(() => locations.filter((l) => !l.parentId), [locations]);

  const undoVisited = async (p: ProgramDTO) => {
    const res = await fetch(`/api/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'pending' }),
    });
    if (res.ok) {
      showToast(t(lang, 'markedPendingToast'));
      loadVisited();
    }
  };

  const exportQs = (() => {
    const qs = new URLSearchParams();
    qs.set('status', 'visited');
    qs.set('allDates', 'true');
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    if (query.trim()) qs.set('q', query.trim());
    if (cityId !== 'all') qs.set('cityId', cityId);
    qs.set('sort', sort);
    qs.set('groupByCity', sort === 'city' || sort === 'city_alpha' ? 'true' : 'false');
    qs.set('showStatus', 'true');
    qs.set('showNotes', 'true');
    qs.set('expandDays', 'false');
    return qs.toString();
  })();

  return (
    <div className="mx-auto max-w-[1380px] space-y-5 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1E3A5F] px-5 py-3 text-base font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-emerald-800">
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            {t(lang, 'visitedHistory')}
          </h1>
          <p className="text-base text-slate-700">{t(lang, 'visitedSubtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`/api/export/excel?${exportQs}&orientation=landscape&lang=${lang === 'en' ? 'en' : 'hi'}`}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-emerald-700 bg-white px-4 py-2.5 text-base font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <Download className="h-5 w-5" />
            {t(lang, 'exportExcel')}
          </a>
          <Link
            href={`/print?${exportQs}`}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-[#1E3A5F] bg-white px-4 py-2.5 text-base font-bold text-[#1E3A5F] hover:bg-slate-100"
          >
            <Printer className="h-5 w-5" />
            {t(lang, 'printA4')}
          </Link>
        </div>
      </div>

      {/* Filters */}
      <section className="space-y-4 rounded-xl border-2 border-slate-300 bg-white p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, 'searchPlaceholder')}
            className="w-full rounded-lg border-2 border-slate-300 bg-slate-50 py-3 pl-12 pr-4 text-lg font-medium text-slate-900 placeholder:text-slate-500 focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'dateFrom')} ({t(lang, 'allDates')})
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'dateTo')}
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 px-3 py-2 text-base font-semibold"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'colCity')}
            </label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold"
            >
              <option value="all">{t(lang, 'allCities')}</option>
              {topCities.map((c) => (
                <option key={c.id} value={c.id}>{c.nameHi}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-bold text-slate-700">
              {t(lang, 'sortBy')}
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-bold text-[#1E3A5F]"
            >
              <option value="date_desc">{t(lang, 'sortDateDesc')}</option>
              <option value="person">{t(lang, 'sortPerson')}</option>
              <option value="person_desc">{t(lang, 'sortPersonDesc')}</option>
              <option value="city">{t(lang, 'sortCity')}</option>
              <option value="city_alpha">{t(lang, 'sortCityAlpha')}</option>
              <option value="time">{t(lang, 'sortTime')}</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCityId('all');
                setDateFrom('');
                setDateTo('');
                setSort('date_desc');
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-base font-bold text-slate-800 hover:bg-slate-100"
            >
              <RotateCcw className="h-5 w-5" />
              {t(lang, 'resetFilters')}
            </button>
          </div>
        </div>
      </section>

      {/* Inline Edit Form (only when editing) */}
      {drawerOpen && editing && (
        <ProgramFormDrawer
          open={drawerOpen}
          onClose={() => {
            setDrawerOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            showToast('अपडेट हो गया');
            loadVisited();
          }}
          lang={lang}
          locations={locations}
          programTypes={programTypes}
          editingProgram={editing}
          highlightLabel={highlightLabel}
        />
      )}

      {/* Visited Table */}
      <div className="rounded-xl border-2 border-emerald-700/40 bg-white shadow-sm">
        <div className="sticky top-[66px] z-20 flex h-12 items-center justify-between rounded-t-[10px] border-b-2 border-emerald-700/30 bg-emerald-800 px-5 text-white shadow-sm">
          <span className="text-lg font-bold">{t(lang, 'visitedOnly')}</span>
          <span className="rounded-full bg-white/20 px-3 py-0.5 text-base font-bold">
            {totalCount}
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-lg font-semibold text-slate-600">
            लोड हो रहा है / Loading...
          </div>
        ) : programs.length === 0 ? (
          <div className="py-16 text-center text-lg font-semibold text-slate-600">
            <p>{t(lang, 'noVisitedYet')}</p>
            <Link
              href="/"
              className="mt-3 inline-block rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white"
            >
              {t(lang, 'navSchedule')}
            </Link>
          </div>
        ) : (
          <div className="overflow-x-clip">
            <table className="w-full min-w-[780px] border-separate border-spacing-0 text-left">
              <thead>
                <tr className="text-base font-bold text-slate-900">
                  <th className="sticky top-[114px] z-10 w-14 border-b-2 border-r border-slate-300 bg-slate-100 px-3 py-3 text-center shadow-sm">
                    {t(lang, 'colSno')}
                  </th>
                  <th className="sticky top-[114px] z-10 w-32 border-b-2 border-r border-slate-300 bg-slate-100 px-3 py-3 shadow-sm">
                    {t(lang, 'colDate')}
                  </th>
                  <th className="sticky top-[114px] z-10 w-36 border-b-2 border-r border-slate-300 bg-slate-100 px-3 py-3 shadow-sm">
                    {t(lang, 'colCity')}
                  </th>
                  <th className="sticky top-[114px] z-10 border-b-2 border-r border-slate-300 bg-slate-100 px-4 py-3 shadow-sm">
                    {t(lang, 'colProgram')}
                  </th>
                  <th className="sticky top-[114px] z-10 w-[26%] border-b-2 border-r border-slate-300 bg-slate-100 px-4 py-3 shadow-sm">
                    {t(lang, 'colVenue')}
                  </th>
                  <th className="sticky top-[114px] z-10 w-36 border-b-2 border-r border-slate-300 bg-slate-100 px-3 py-3 shadow-sm">
                    {t(lang, 'colTime')}
                  </th>
                  <th className="sticky top-[114px] z-10 w-36 border-b-2 border-slate-300 bg-slate-100 px-3 py-3 text-center shadow-sm">
                    {lang === 'en' ? 'Actions' : 'कार्रवाई'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {programs.map((p, idx) => {
                  const cityObj = p.cityGroup ?? p.location;
                  const cityLabel = cityObj
                    ? pickText(cityObj.nameHi, cityObj.nameEn, lang === 'hinglish' ? 'hi' : lang)
                    : '—';
                  const title = pickText(p.titleHi, p.titleEn, lang === 'hinglish' ? 'hi' : lang);
                  const host = pickText(p.hostNameHi, p.hostNameEn, lang === 'hinglish' ? 'hi' : lang);
                  const venue = pickText(p.venueHi, p.venueEn, lang === 'hinglish' ? 'hi' : lang);

                  return (
                    <tr
                      key={p.id}
                      className="border-b border-slate-300 bg-white hover:bg-emerald-50/40"
                    >
                      <td className="border-r border-slate-300 px-3 py-4 text-center text-lg font-bold">
                        {pageSize === 0 ? idx + 1 : (page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-4 text-base font-bold text-slate-800 whitespace-nowrap">
                        {formatShortDate(p.startDate)}
                        {p.startDate !== p.endDate && (
                          <div className="text-xs font-medium text-slate-600">
                            {formatDateRangeCompact(p.startDate, p.endDate, lang === 'en' ? 'en' : 'hi')}
                          </div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-4 text-base font-bold text-slate-900">
                        {cityLabel}
                      </td>
                      <td className="border-r border-slate-300 px-4 py-4 text-[17px] leading-relaxed">
                        <div className="font-bold text-slate-950">{title}</div>
                        {(p.hostPrefix || host || p.hostRole) && (
                          <div className="text-base font-medium text-slate-800">
                            {[p.hostPrefix, host, p.hostRole].filter(Boolean).join(' ')}
                          </div>
                        )}
                        {p.phoneNumbers.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-2">
                            {p.phoneNumbers.map((ph) => (
                              <a
                                key={ph}
                                href={`tel:${ph}`}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[15px] font-bold text-[#1E3A5F]"
                              >
                                <Phone className="h-4 w-4" />
                                {ph}
                              </a>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-4 py-4 text-base leading-relaxed">
                        <div>{venue}</div>
                        {p.notes && (
                          <div className="mt-1 text-sm text-slate-700">{p.notes}</div>
                        )}
                      </td>
                      <td className="border-r border-slate-300 px-3 py-4 text-base font-bold text-slate-800">
                        {formatTimeDisplay(p, lang) || '—'}
                      </td>
                      <td className="px-2 py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title={t(lang, 'edit')}
                            onClick={() => {
                              setEditing(p);
                              setDrawerOpen(true);
                            }}
                            className="rounded-lg border border-slate-300 bg-white p-2 text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            title={t(lang, 'undoVisited')}
                            onClick={() => undoVisited(p)}
                            className="rounded-lg border border-amber-400 bg-amber-50 p-2 text-amber-800 hover:bg-amber-100"
                          >
                            <Undo2 className="h-5 w-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
  );
}

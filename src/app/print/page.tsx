'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import { PrintSheet } from '@/components/PrintSheet';
import { t } from '@/lib/i18n';
import type {
  PrintLanguage,
  PrintLayout,
  PrintOrientation,
  ProgramDTO,
  SortMode,
} from '@/lib/types';

function PrintStudioInner() {
  const sp = useSearchParams();
  const { settings, lang } = useApp();

  const snapshotIdParam = sp.get('snapshotId');
  const allDatesParam = sp.get('allDates') === 'true';
  const [dateFrom, setDateFrom] = useState(
    sp.get('dateFrom') ?? (allDatesParam ? '' : '2026-12-26')
  );
  const [dateTo, setDateTo] = useState(
    sp.get('dateTo') ?? (allDatesParam ? '' : '2026-12-27')
  );
  const [query] = useState(sp.get('q') || '');
  const [cityId] = useState(sp.get('cityId') || 'all');
  const [typeId] = useState(sp.get('typeId') || 'all');
  const [timeSlot] = useState(sp.get('timeSlot') || 'all');
  const [statusFilter] = useState(sp.get('status') || 'all');
  const [highlightedOnly, setHighlightedOnly] = useState(
    sp.get('highlightedOnly') === 'true'
  );
  const [sort, setSort] = useState<SortMode>((sp.get('sort') as SortMode) || 'city');
  const [fromLocationId] = useState(sp.get('fromLocationId') || '');

  // Print options
  const [orientation, setOrientation] = useState<PrintOrientation>('portrait');
  const [layout, setLayout] = useState<PrintLayout>('classic');
  const [language, setLanguage] = useState<PrintLanguage>('hi');
  const [groupByCity, setGroupByCity] = useState(sp.get('groupByCity') !== 'false');
  const [stackDays, setStackDays] = useState(true);
  const [showPhones, setShowPhones] = useState(false);
  const [showType, setShowType] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showDayBadge, setShowDayBadge] = useState(false);
  const [highlightMode, setHighlightMode] = useState<'yellow' | 'bw' | 'none'>('yellow');
  const [fontScale, setFontScale] = useState<'compact' | 'normal' | 'large'>('normal');
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const [programs, setPrograms] = useState<ProgramDTO[]>([]);
  const [snapshotTitle, setSnapshotTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [openingPreview, setOpeningPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [isDesktopApp, setIsDesktopApp] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.karyakramDesktop?.previewPrintPdf) {
      setIsDesktopApp(true);
    }
  }, []);

  const handleSortChange = (nextSort: SortMode) => {
    setSort(nextSort);
    // Automatically group by city for city sorts, and flatten for time/date sorts
    if (nextSort === 'city' || nextSort === 'city_alpha') {
      setGroupByCity(true);
    } else {
      setGroupByCity(false);
    }
  };

  const applyPreset = (preset: PrintLayout) => {
    setLayout(preset);
    if (preset === 'classic') {
      setOrientation('portrait');
      setGroupByCity(true);
      setShowPhones(false);
      setShowType(false);
      setShowStatus(false);
      setShowNotes(false);
      setFontScale('normal');
    } else if (preset === 'detailed') {
      setOrientation('landscape');
      setGroupByCity(true);
      setShowPhones(true);
      setShowType(true);
      setShowStatus(true);
      setShowNotes(true);
      setFontScale('compact');
    } else {
      setOrientation('portrait');
      setGroupByCity(true);
      setShowPhones(true);
      setShowType(false);
      setShowStatus(false);
      setShowNotes(false);
      setFontScale('large');
    }
  };

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      if (snapshotIdParam) {
        const res = await fetch(`/api/backups/${snapshotIdParam}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          setSnapshotTitle(data.snapshot?.label || 'Snapshot');
          setPrograms(data.items || []);
        }
        return;
      }

      const qs = new URLSearchParams();
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      qs.set('expandDays', allDatesParam ? 'false' : 'true');
      if (query) qs.set('q', query);
      if (cityId !== 'all') qs.set('cityId', cityId);
      if (typeId !== 'all') qs.set('typeId', typeId);
      if (timeSlot !== 'all') qs.set('timeSlot', timeSlot);
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (highlightedOnly) qs.set('highlightedOnly', 'true');
      qs.set('sort', sort);
      if (fromLocationId) qs.set('fromLocationId', fromLocationId);

      const res = await fetch(`/api/programs?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPrograms(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, [
    snapshotIdParam,
    dateFrom,
    dateTo,
    query,
    cityId,
    typeId,
    timeSlot,
    statusFilter,
    highlightedOnly,
    sort,
    fromLocationId,
  ]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handlePrint = async () => {
    if (!snapshotIdParam) {
      await fetch('/api/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: `Print (${dateFrom} – ${dateTo})`,
          dateFrom,
          dateTo,
          trigger: 'print',
        }),
      }).catch(() => {});
    }
    window.print();
  };

  const excelHref = (() => {
    const qs = new URLSearchParams();
    if (snapshotIdParam) qs.set('snapshotId', snapshotIdParam);
    if (dateFrom) qs.set('dateFrom', dateFrom);
    if (dateTo) qs.set('dateTo', dateTo);
    if (query) qs.set('q', query);
    if (cityId !== 'all') qs.set('cityId', cityId);
    if (typeId !== 'all') qs.set('typeId', typeId);
    if (timeSlot !== 'all') qs.set('timeSlot', timeSlot);
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (highlightedOnly) qs.set('highlightedOnly', 'true');
    qs.set('sort', sort);
    qs.set('orientation', orientation);
    qs.set('layout', layout);
    qs.set('lang', language);
    qs.set('groupByCity', String(groupByCity));
    qs.set('showPhones', String(showPhones));
    qs.set('showDistance', 'false');
    qs.set('showStatus', String(showStatus));
    qs.set('showNotes', String(showNotes));
    qs.set('highlightFill', String(highlightMode === 'yellow'));
    return `/api/export/excel?${qs.toString()}`;
  })();

  const filterSummaryParts: string[] = [];
  if (snapshotTitle) filterSummaryParts.push(`Snapshot: ${snapshotTitle}`);
  if (query) filterSummaryParts.push(`खोज: ${query}`);
  if (highlightedOnly) filterSummaryParts.push(settings.highlightLabelHi || 'चिन्हित');

  return (
    <div className="min-h-screen bg-slate-200/70">
      <style jsx global>{`
        @page {
          size: A4 ${orientation};
          margin: ${orientation === 'landscape' ? '8mm' : '10mm'};
        }
      `}</style>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-4 lg:flex-row">
        {/* Simple, Big-Font Print Sidebar */}
        <aside className="no-print w-full shrink-0 space-y-5 rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm lg:sticky lg:top-[86px] lg:max-h-[calc(100vh-104px)] lg:w-[370px] lg:overflow-y-auto lg:overscroll-contain">
          <div className="flex items-center justify-between border-b-2 border-slate-200 pb-3">
            <h1 className="text-xl font-bold text-[#1E3A5F]">प्रिंट सेटिंग्स (A4)</h1>
            <Link
              href={snapshotIdParam ? '/backups' : '/'}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              वापस
            </Link>
          </div>

          {/* Dates */}
          {!snapshotIdParam && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-800">
                  {t(lang, 'dateFrom')}
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    if (dateTo < e.target.value) setDateTo(e.target.value);
                  }}
                  className="w-full rounded-lg border-2 border-slate-300 px-2.5 py-2 text-base font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-slate-800">
                  {t(lang, 'dateTo')}
                </label>
                <input
                  type="date"
                  min={dateFrom}
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full rounded-lg border-2 border-slate-300 px-2.5 py-2 text-base font-semibold"
                />
              </div>
            </div>
          )}

          {/* Orientation */}
          <div>
            <label className="mb-1.5 block text-base font-bold text-slate-900">
              पेज का आकार (A4)
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['portrait', 'landscape'] as PrintOrientation[]).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOrientation(o)}
                  className={`rounded-lg border-2 px-3 py-2.5 text-base font-bold transition ${
                    orientation === o
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {o === 'portrait' ? 'खड़ा (Portrait)' : 'आड़ा (Landscape)'}
                </button>
              ))}
            </div>
          </div>

          {/* Sort Properly */}
          <div>
            <label className="mb-1.5 block text-base font-bold text-slate-900">
              क्रम से लगाएँ (Sort)
            </label>
            <select
              value={sort}
              onChange={(e) => handleSortChange(e.target.value as SortMode)}
              className="w-full rounded-lg border-2 border-slate-300 bg-white px-3 py-2.5 text-base font-bold text-[#1E3A5F]"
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

          {/* Font Size */}
          <div>
            <label className="mb-1.5 block text-base font-bold text-slate-900">
              अक्षर का आकार (Font Size)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['compact', 'छोटा'],
                  ['normal', 'सामान्य'],
                  ['large', 'बड़ा'],
                ] as Array<['compact' | 'normal' | 'large', string]>
              ).map(([size, lbl]) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontScale(size)}
                  className={`rounded-lg border-2 py-2 text-base font-bold ${
                    fontScale === size
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="mb-1.5 block text-base font-bold text-slate-900">
              भाषा (Language)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['hi', 'हिन्दी'],
                  ['en', 'English'],
                  ['bilingual', 'दोनों'],
                ] as Array<[PrintLanguage, string]>
              ).map(([l, lbl]) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLanguage(l)}
                  className={`rounded-lg border-2 py-2 text-base font-bold ${
                    language === l
                      ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Collapsed More Options */}
          <div className="rounded-xl border-2 border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setShowMoreOptions((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-base font-bold text-[#1E3A5F] hover:bg-slate-100"
            >
              <span>{showMoreOptions ? 'कम विकल्प' : 'और विकल्प (कॉलम, रंग...)'}</span>
              {showMoreOptions ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </button>

            {showMoreOptions && (
              <div className="space-y-4 border-t border-slate-200 p-4">
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-slate-800">
                    Layout Preset
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['classic', 'Classic'],
                        ['detailed', 'Detailed'],
                        ['compact', 'Travel'],
                      ] as Array<[PrintLayout, string]>
                    ).map(([preset, lbl]) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className={`rounded-lg border-2 px-2 py-1.5 text-sm font-bold ${
                          layout === preset
                            ? 'border-amber-500 bg-amber-50 text-amber-950'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-800">
                    Highlight
                  </label>
                  <select
                    value={highlightMode}
                    onChange={(e) => setHighlightMode(e.target.value as 'yellow' | 'bw' | 'none')}
                    className="w-full rounded-lg border-2 border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold"
                  >
                    <option value="yellow">पीला रंग (Yellow)</option>
                    <option value="bw">काला-सफेद (★)</option>
                    <option value="none">बंद (Off)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm font-semibold text-slate-800">
                  {[
                    ['शहर समूह', groupByCity, setGroupByCity],
                    ['दिन साथ में', stackDays, setStackDays],
                    ['फ़ोन कॉलम', showPhones, setShowPhones],
                    ['प्रकार कॉलम', showType, setShowType],
                    ['स्थिति कॉलम', showStatus, setShowStatus],
                    ['विवरण कॉलम', showNotes, setShowNotes],
                    ['दिन संख्या', showDayBadge, setShowDayBadge],
                    ['केवल चिन्हित', highlightedOnly, setHighlightedOnly],
                  ].map(([lbl, checked, setter]) => (
                    <label key={lbl as string} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked as boolean}
                        onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
                        className="h-4 w-4 accent-[#1E3A5F]"
                      />
                      {lbl as string}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="sticky -bottom-5 -mx-5 space-y-2.5 border-t-2 border-slate-200 bg-white px-5 pb-5 pt-3">
            {previewError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                {previewError}
              </p>
            )}
            {isDesktopApp ? (
              <>
                <button
                  type="button"
                  disabled={openingPreview || loading}
                  onClick={async () => {
                    setPreviewError('');
                    setOpeningPreview(true);
                    try {
                      const res = await window.karyakramDesktop?.previewPrintPdf({
                        landscape: orientation === 'landscape',
                      });
                      if (!res?.ok) {
                        setPreviewError(res?.error || 'PDF प्रीव्यू नहीं खुल पाया');
                      }
                    } finally {
                      setOpeningPreview(false);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-3 text-lg font-bold text-white shadow hover:bg-[#152B47] disabled:opacity-60"
                >
                  <Printer className="h-5 w-5" />
                  {openingPreview ? 'प्रीव्यू खुल रहा है...' : 'प्रिंट प्रीव्यू / Save PDF'}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E3A5F] bg-white px-4 py-2 text-sm font-bold text-[#1E3A5F] hover:bg-slate-50"
                >
                  सीधा प्रिंट करें (Direct Print)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handlePrint}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-3 text-lg font-bold text-white shadow hover:bg-[#152B47]"
              >
                <Printer className="h-5 w-5" />
                प्रिंट / Save PDF
              </button>
            )}
            <a
              href={excelHref}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-emerald-700 bg-emerald-50 px-4 py-2.5 text-base font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-5 w-5" />
              Excel डाउनलोड
              <Download className="h-4 w-4" />
            </a>
          </div>
        </aside>

        {/* Live A4 Preview */}
        <div className="flex-1 overflow-x-auto pb-8">
          {loading ? (
            <div className="rounded-xl bg-white py-20 text-center text-lg font-semibold text-slate-600 shadow-sm">
              प्रीव्यू तैयार हो रहा है...
            </div>
          ) : (
            <PrintSheet
              programs={programs}
              settings={settings}
              orientation={orientation}
              layout={layout}
              language={language}
              groupByCity={groupByCity}
              stackDays={stackDays}
              showPhones={showPhones}
              showType={showType}
              showDistance={false}
              showStatus={showStatus}
              showNotes={showNotes}
              showDayBadge={showDayBadge}
              highlightMode={highlightMode}
              fontScale={fontScale}
              filterSummary={filterSummaryParts.join(' • ')}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function PrintPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-base text-slate-600">Loading Print Studio...</div>}>
      <PrintStudioInner />
    </Suspense>
  );
}

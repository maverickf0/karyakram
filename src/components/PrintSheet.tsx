'use client';

import React from 'react';
import {
  formatDateRangeCompact,
  formatDayHeading,
  formatTimeDisplay,
  formatTimestampLocal,
  getStatusLabel,
  pickText,
  t,
} from '@/lib/i18n';
import type {
  AppSettings,
  PrintLanguage,
  PrintLayout,
  PrintOrientation,
  ProgramDTO,
} from '@/lib/types';

export interface PrintSheetProps {
  programs: ProgramDTO[];
  settings: AppSettings;
  orientation: PrintOrientation;
  layout: PrintLayout;
  language: PrintLanguage;
  groupByCity: boolean;
  stackDays: boolean;
  showPhones: boolean;
  showType: boolean;
  showDistance: boolean;
  showStatus: boolean;
  showNotes: boolean;
  showDayBadge: boolean;
  highlightMode: 'yellow' | 'bw' | 'none';
  fontScale: 'compact' | 'normal' | 'large';
  filterSummary?: string;
}

export function PrintSheet({
  programs,
  settings,
  orientation,
  layout,
  language,
  groupByCity,
  stackDays,
  showPhones,
  showType,
  showDistance,
  showStatus,
  showNotes,
  showDayBadge,
  highlightMode,
  fontScale,
  filterSummary,
}: PrintSheetProps) {
  const uiLang = language === 'bilingual' ? 'hi' : language;

  const byDate = new Map<string, ProgramDTO[]>();
  for (const p of programs) {
    const d = p.activeDate || p.startDate;
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d)!.push(p);
  }
  const orderedDates = Array.from(byDate.keys());

  const textSizeClass =
    fontScale === 'compact'
      ? 'text-[12.5px] leading-snug'
      : fontScale === 'large'
        ? 'text-[16px] leading-relaxed'
        : 'text-[14px] leading-normal';

  const cellPadClass =
    fontScale === 'compact'
      ? 'px-2 py-1.5'
      : fontScale === 'large'
        ? 'px-3 py-2.5'
        : 'px-2.5 py-2';

  let colCount = 4; // sno, program, venue, time
  if (layout === 'detailed' && !groupByCity) colCount += 1;
  if (layout !== 'detailed' && !groupByCity) colCount += 1;
  if (showType) colCount += 1;
  if (showPhones) colCount += 1;
  if (showDistance) colCount += 1;
  if (showStatus) colCount += 1;
  if (showNotes) colCount += 1;

  const customHeader =
    settings.customHeaderEnabled &&
    (settings.customHeaderTitleHi || settings.customHeaderTitleEn);

  const paperClass =
    orientation === 'landscape' ? 'a4-paper-landscape' : 'a4-paper-portrait';

  return (
    <div
      className={`print-canvas mx-auto bg-white p-6 shadow-md ring-1 ring-slate-300 ${paperClass} ${
        highlightMode === 'bw' ? 'print-bw' : ''
      } ${textSizeClass}`}
    >
      {customHeader && (
        <div className="mb-3 border-b-2 border-black pb-2 text-center">
          <h1 className="text-xl font-bold text-black">
            {pickText(settings.customHeaderTitleHi, settings.customHeaderTitleEn, language)}
          </h1>
          {(settings.customHeaderSubtitleHi || settings.customHeaderSubtitleEn) && (
            <p className="text-sm text-slate-700">
              {pickText(
                settings.customHeaderSubtitleHi,
                settings.customHeaderSubtitleEn,
                language
              )}
            </p>
          )}
        </div>
      )}

      {orderedDates.length === 0 ? (
        <div className="py-16 text-center text-base text-slate-600">
          {t(uiLang, 'noPrograms')}
        </div>
      ) : (
        orderedDates.map((dateStr, dIdx) => {
          const dayItems = byDate.get(dateStr)!;
          let serial = 1;
          let lastCityKey = '';

          return (
            <section
              key={dateStr}
              className={`${
                !stackDays && dIdx > 0 ? 'day-section-break' : dIdx > 0 ? 'mt-6' : ''
              }`}
            >
              <div className="day-heading mb-2 text-center">
                <h2
                  className={`font-bold text-black ${
                    fontScale === 'compact' ? 'text-base' : 'text-xl'
                  }`}
                >
                  {formatDayHeading(dateStr, language)}
                </h2>
                {dIdx === 0 && filterSummary && (
                  <p className="text-xs text-slate-600">{filterSummary}</p>
                )}
              </div>

              <table className="print-table w-full border-collapse border-2 border-black">
                <thead>
                  <tr className="bg-slate-100 text-black">
                    <th className={`w-10 border border-black text-center font-bold ${cellPadClass}`}>
                      {t(uiLang, 'colSno')}
                    </th>
                    {!groupByCity && (
                      <th className={`w-32 border border-black text-left font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colCity')}
                      </th>
                    )}
                    {showType && (
                      <th className={`w-28 border border-black text-left font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colType')}
                      </th>
                    )}
                    <th className={`border border-black text-left font-bold ${cellPadClass}`}>
                      {t(uiLang, 'colProgram')}
                    </th>
                    {showPhones && (
                      <th className={`w-32 border border-black text-left font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colPhone')}
                      </th>
                    )}
                    <th className={`border border-black text-left font-bold ${cellPadClass}`}>
                      {t(uiLang, 'colVenue')}
                    </th>
                    <th className={`w-32 border border-black text-left font-bold ${cellPadClass}`}>
                      {t(uiLang, 'colTime')}
                    </th>
                    {showDistance && (
                      <th className={`w-20 border border-black text-center font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colDistance')}
                      </th>
                    )}
                    {showStatus && (
                      <th className={`w-24 border border-black text-center font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colStatus')}
                      </th>
                    )}
                    {showNotes && (
                      <th className={`w-32 border border-black text-left font-bold ${cellPadClass}`}>
                        {t(uiLang, 'colNotes')}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {dayItems.map((p) => {
                    const cityObj = p.cityGroup ?? p.location;
                    const cityKey = String(cityObj?.id ?? 0);
                    const cityLabel = cityObj
                      ? pickText(cityObj.nameHi, cityObj.nameEn, language)
                      : '—';
                    const showCityHeader = groupByCity && cityKey !== lastCityKey;
                    if (showCityHeader) lastCityKey = cityKey;

                    const title = pickText(p.titleHi, p.titleEn, language);
                    const host = pickText(p.hostNameHi, p.hostNameEn, language);
                    const venue = pickText(p.venueHi, p.venueEn, language);
                    const isYellow = highlightMode === 'yellow' && p.isHighlighted;
                    const isBwStar = highlightMode === 'bw' && p.isHighlighted;

                    return (
                      <React.Fragment key={`${dateStr}-${p.id}`}>
                        {showCityHeader && (
                          <tr className="city-group-row bg-slate-100">
                            <td
                              colSpan={colCount}
                              className={`border border-black text-center font-bold text-black ${
                                fontScale === 'compact' ? 'py-1 text-sm' : 'py-1.5 text-base'
                              }`}
                            >
                              {cityLabel}
                            </td>
                          </tr>
                        )}
                        <tr className={isYellow || isBwStar ? 'row-highlighted' : ''}>
                          <td className={`border border-black text-center font-bold ${cellPadClass}`}>
                            {serial++}
                            {isBwStar ? ' ★' : ''}
                          </td>
                          {!groupByCity && (
                            <td className={`border border-black font-semibold ${cellPadClass}`}>
                              {cityLabel}
                            </td>
                          )}
                          {showType && (
                            <td className={`border border-black ${cellPadClass}`}>
                              {p.programType
                                ? pickText(p.programType.nameHi, p.programType.nameEn, language)
                                : '—'}
                            </td>
                          )}
                          <td className={`border border-black ${cellPadClass}`}>
                            <span className="font-bold text-black">{title}</span>
                            {p.startDate !== p.endDate && (
                              <span className="ml-1 font-medium text-black">
                                ({formatDateRangeCompact(p.startDate, p.endDate, language)})
                              </span>
                            )}
                            {(p.hostPrefix || host || p.hostRole) && (
                              <span>
                                {' – '}
                                {[p.hostPrefix, host, p.hostRole].filter(Boolean).join(' ')}
                              </span>
                            )}
                            {!showPhones && p.phoneNumbers.length > 0 && (
                              <span className="ml-1.5 font-semibold">
                                {p.phoneNumbers.join(', ')}
                              </span>
                            )}
                            {showDayBadge && p.totalDays && p.totalDays > 1 && (
                              <span className="ml-1.5 inline-block rounded border border-black px-1.5 text-[11px] font-bold">
                                {p.isClosingDay
                                  ? t(uiLang, 'closingBadge')
                                  : `${t(uiLang, 'dayLabel')} ${p.dayNumber}/${p.totalDays}`}
                              </span>
                            )}
                          </td>
                          {showPhones && (
                            <td className={`border border-black whitespace-nowrap font-semibold ${cellPadClass}`}>
                              {p.phoneNumbers.join('\n') || '—'}
                            </td>
                          )}
                          <td className={`border border-black ${cellPadClass}`}>
                            {venue}
                            {p.wardNo ? ` (${language === 'en' ? 'Ward' : 'वार्ड नं.'} ${p.wardNo})` : ''}
                            {p.addressDetail ? ` ${p.addressDetail}` : ''}
                            {p.contactPerson ? ` | ${p.contactPerson}` : ''}
                          </td>
                          <td className={`border border-black font-semibold ${cellPadClass}`}>
                            {formatTimeDisplay(p, language)}
                          </td>
                          {showDistance && (
                            <td className={`border border-black text-center font-semibold ${cellPadClass}`}>
                              {p.distanceKm != null
                                ? `${p.distanceSource === 'haversine' ? '~' : ''}${p.distanceKm} km`
                                : '—'}
                            </td>
                          )}
                          {showStatus && (
                            <td className={`border border-black text-center ${cellPadClass}`}>
                              {getStatusLabel(p.status, uiLang)}
                            </td>
                          )}
                          {showNotes && (
                            <td className={`border border-black ${cellPadClass}`}>
                              {p.notes || ''}
                            </td>
                          )}
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </section>
          );
        })
      )}

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400 pt-2 text-xs text-slate-600">
        <span>
          {settings.customHeaderEnabled && settings.customFooterText
            ? settings.customFooterText
            : t(uiLang, 'appName')}
        </span>
        <span>
          {t(uiLang, 'totalEvents')}: {programs.length} • {t(uiLang, 'printedAt')}:{' '}
          {formatTimestampLocal(new Date().toISOString())}
        </span>
      </footer>
    </div>
  );
}

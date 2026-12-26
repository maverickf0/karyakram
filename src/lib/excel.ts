import ExcelJS from 'exceljs';
import {
  formatDateRangeCompact,
  formatDayHeading,
  formatTimeDisplay,
  formatTimestampLocal,
  getStatusLabel,
  pickText,
  t,
} from './i18n';
import type {
  AppSettings,
  PrintLanguage,
  PrintLayout,
  PrintOrientation,
  ProgramDTO,
} from './types';

export interface ExcelExportOptions {
  programs: ProgramDTO[];
  settings: AppSettings;
  orientation: PrintOrientation;
  layout: PrintLayout;
  language: PrintLanguage;
  groupByCity: boolean;
  showPhones: boolean;
  showDistance: boolean;
  showStatus: boolean;
  showNotes: boolean;
  showHighlightFill: boolean;
  dateFrom?: string;
  dateTo?: string;
}

const FONT_NAME = 'Nirmala UI';

export function buildProgramLine(p: ProgramDTO, lang: PrintLanguage): string {
  const title = pickText(p.titleHi, p.titleEn, lang);
  const host = pickText(p.hostNameHi, p.hostNameEn, lang);
  const parts: string[] = [title];
  if (p.startDate !== p.endDate) {
    parts.push(`(${formatDateRangeCompact(p.startDate, p.endDate, lang)})`);
  }
  const hostChunk = [p.hostPrefix, host, p.hostRole].filter(Boolean).join(' ').trim();
  if (hostChunk) parts.push(`– ${hostChunk}`);
  return parts.filter(Boolean).join(' ');
}

export function buildVenueLine(p: ProgramDTO, lang: PrintLanguage, includePhone = false): string {
  const venue = pickText(p.venueHi, p.venueEn, lang);
  const parts: string[] = [];
  if (venue) parts.push(venue);
  if (p.wardNo) parts.push(lang === 'en' ? `Ward ${p.wardNo}` : `वार्ड नं. ${p.wardNo}`);
  if (p.addressDetail) parts.push(p.addressDetail);
  if (p.contactPerson) parts.push(p.contactPerson);
  if (includePhone && p.phoneNumbers.length > 0) parts.push(p.phoneNumbers.join(', '));
  return parts.join(' ');
}

export async function generateScheduleWorkbook(options: ExcelExportOptions): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'कार्यक्रम सूची (KaryaKram Suchi)';
  wb.created = new Date();

  const {
    programs,
    settings,
    orientation,
    layout,
    language,
    groupByCity,
    showPhones,
    showDistance,
    showStatus,
    showNotes,
    showHighlightFill,
  } = options;

  const langForUi = language === 'bilingual' ? 'hi' : language;
  const sheetName = language === 'en' ? 'Program Schedule' : 'कार्यक्रम सूची';
  const ws = wb.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: settings.customHeaderEnabled ? 4 : 3 }],
    pageSetup: {
      paperSize: 9, // A4
      orientation,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.4,
        bottom: 0.4,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  // Determine columns
  const cols: Array<{ key: string; header: string; width: number }> = [
    { key: 'sno', header: t(langForUi, 'colSno'), width: 6 },
  ];

  if (layout === 'detailed') {
    cols.push({ key: 'date', header: t(langForUi, 'colDate'), width: 12 });
    if (!groupByCity) {
      cols.push({ key: 'city', header: t(langForUi, 'colCity'), width: 15 });
    }
    cols.push({ key: 'type', header: t(langForUi, 'colType'), width: 14 });
  } else if (!groupByCity) {
    cols.push({ key: 'city', header: t(langForUi, 'colCity'), width: 14 });
  }

  cols.push({ key: 'program', header: t(langForUi, 'colProgram'), width: layout === 'detailed' ? 38 : 42 });
  if (showPhones) {
    cols.push({ key: 'phone', header: t(langForUi, 'colPhone'), width: 17 });
  }
  cols.push({ key: 'venue', header: t(langForUi, 'colVenue'), width: layout === 'detailed' ? 30 : 34 });
  cols.push({ key: 'time', header: t(langForUi, 'colTime'), width: 16 });
  if (showDistance) {
    cols.push({ key: 'distance', header: t(langForUi, 'colDistance'), width: 11 });
  }
  if (showStatus) {
    cols.push({ key: 'status', header: t(langForUi, 'colStatus'), width: 12 });
  }
  if (showNotes) {
    cols.push({ key: 'notes', header: t(langForUi, 'colNotes'), width: 20 });
  }

  ws.columns = cols.map((c) => ({ key: c.key, width: c.width }));
  const colCount = cols.length;

  // Title Row
  let rowIndex = 1;
  const headingText =
    settings.customHeaderEnabled && (settings.customHeaderTitleHi || settings.customHeaderTitleEn)
      ? pickText(settings.customHeaderTitleHi, settings.customHeaderTitleEn, language)
      : options.dateFrom && options.dateFrom === options.dateTo
        ? formatDayHeading(options.dateFrom, language)
        : language === 'en'
          ? 'Program Schedule'
          : 'कार्यक्रम सूची';

  ws.mergeCells(rowIndex, 1, rowIndex, colCount);
  const titleCell = ws.getCell(rowIndex, 1);
  titleCell.value = headingText;
  titleCell.font = { name: FONT_NAME, size: 14, bold: true, color: { argb: 'FF1E3A5F' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF4FA' } };
  ws.getRow(rowIndex).height = 28;
  rowIndex += 1;

  // Optional Custom Subtitle Row
  if (settings.customHeaderEnabled && (settings.customHeaderSubtitleHi || settings.customHeaderSubtitleEn)) {
    ws.mergeCells(rowIndex, 1, rowIndex, colCount);
    const subCell = ws.getCell(rowIndex, 1);
    subCell.value = pickText(settings.customHeaderSubtitleHi, settings.customHeaderSubtitleEn, language);
    subCell.font = { name: FONT_NAME, size: 10, italic: true, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(rowIndex).height = 20;
    rowIndex += 1;
  }

  // Metadata row
  ws.mergeCells(rowIndex, 1, rowIndex, colCount);
  const metaCell = ws.getCell(rowIndex, 1);
  const dateRangeNote =
    options.dateFrom && options.dateTo
      ? `${options.dateFrom} – ${options.dateTo}`
      : '';
  metaCell.value = `${dateRangeNote ? dateRangeNote + '  |  ' : ''}${t(langForUi, 'totalEvents')}: ${programs.length}  |  ${t(langForUi, 'printedAt')}: ${formatTimestampLocal(new Date().toISOString())}`;
  metaCell.font = { name: FONT_NAME, size: 9, color: { argb: 'FF64748B' } };
  metaCell.alignment = { horizontal: 'right', vertical: 'middle' };
  ws.getRow(rowIndex).height = 18;
  rowIndex += 1;

  // Column Header Row
  const headerRow = ws.getRow(rowIndex);
  cols.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder();
  });
  headerRow.height = 24;
  const headerRowNum = rowIndex;
  rowIndex += 1;

  // AutoFilter on flat mode
  if (!groupByCity) {
    ws.autoFilter = {
      from: { row: headerRowNum, column: 1 },
      to: { row: headerRowNum, column: colCount },
    };
  }

  // Group by activeDate first (when multi-day rows expanded), then optionally by city
  const dateBuckets = new Map<string, ProgramDTO[]>();
  for (const p of programs) {
    const dKey = p.activeDate || p.startDate;
    if (!dateBuckets.has(dKey)) dateBuckets.set(dKey, []);
    dateBuckets.get(dKey)!.push(p);
  }

  const orderedDates = Array.from(dateBuckets.keys());
  let multiDaySheet = orderedDates.length > 1;

  for (const dateKey of orderedDates) {
    const dayItems = dateBuckets.get(dateKey)!;
    if (multiDaySheet) {
      ws.mergeCells(rowIndex, 1, rowIndex, colCount);
      const dayCell = ws.getCell(rowIndex, 1);
      dayCell.value = formatDayHeading(dateKey, language);
      dayCell.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF1E293B' } };
      dayCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      dayCell.alignment = { horizontal: 'center', vertical: 'middle' };
      dayCell.border = thinBorder();
      ws.getRow(rowIndex).height = 22;
      rowIndex += 1;
    }

    let serial = 1;
    let lastCityKey = '';

    for (const p of dayItems) {
      const cityObj = p.cityGroup ?? p.location;
      const cityLabel = cityObj ? pickText(cityObj.nameHi, cityObj.nameEn, language) : '';
      const cityKey = `${cityObj?.id ?? 0}`;

      if (groupByCity && cityKey !== lastCityKey) {
        ws.mergeCells(rowIndex, 1, rowIndex, colCount);
        const cCell = ws.getCell(rowIndex, 1);
        cCell.value = cityLabel || '—';
        cCell.font = { name: FONT_NAME, size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
        cCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cCell.alignment = { horizontal: 'center', vertical: 'middle' };
        cCell.border = thinBorder();
        ws.getRow(rowIndex).height = 21;
        rowIndex += 1;
        lastCityKey = cityKey;
      }

      const row = ws.getRow(rowIndex);
      const values: Record<string, string | number> = {
        sno: serial++,
        date: p.activeDate || p.startDate,
        city: cityLabel,
        type: p.programType ? pickText(p.programType.nameHi, p.programType.nameEn, language) : '',
        program: buildProgramLine(p, language),
        phone: p.phoneNumbers.join(', '),
        venue: buildVenueLine(p, language, !showPhones),
        time: formatTimeDisplay(p, language),
        distance:
          p.distanceKm != null
            ? `${p.distanceSource === 'haversine' ? '~' : ''}${p.distanceKm} km`
            : '—',
        status: getStatusLabel(p.status, langForUi),
        notes: p.notes || '',
      };

      const isYellow = showHighlightFill && p.isHighlighted;
      cols.forEach((col, i) => {
        const cell = row.getCell(i + 1);
        cell.value = values[col.key] ?? '';
        cell.font = {
          name: FONT_NAME,
          size: 10,
          color: { argb: 'FF0F172A' },
          bold: col.key === 'sno' && p.isHighlighted,
        };
        cell.alignment = {
          horizontal: col.key === 'sno' || col.key === 'distance' || col.key === 'status' ? 'center' : 'left',
          vertical: 'middle',
          wrapText: true,
        };
        cell.border = thinBorder();
        if (isYellow) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
        }
      });

      // Estimate row height cleanly for Hindi text wrapping
      const maxLen = Math.max(
        String(values.program ?? '').length,
        String(values.venue ?? '').length
      );
      row.height = Math.max(24, Math.min(72, Math.ceil(maxLen / 42) * 18 + 8));
      rowIndex += 1;
    }
  }

  // Summary Sheet
  const summaryName = language === 'en' ? 'Summary' : 'सारांश';
  const sum = wb.addWorksheet(summaryName, {
    pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1 },
  });
  sum.columns = [
    { header: language === 'en' ? 'Category' : 'विवरण', width: 28 },
    { header: language === 'en' ? 'Count' : 'संख्या', width: 12 },
  ];
  sum.getRow(1).font = { name: FONT_NAME, bold: true, color: { argb: 'FFFFFFFF' } };
  sum.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };

  const uniqueIds = new Set(programs.map((p) => p.id));
  const highlightedCount = programs.filter((p) => p.isHighlighted).length;
  sum.addRow([language === 'en' ? 'Total Entries (Rows)' : 'कुल पंक्तियाँ', programs.length]);
  sum.addRow([language === 'en' ? 'Unique Programs' : 'विशिष्ट कार्यक्रम', uniqueIds.size]);
  sum.addRow([settings.highlightLabelHi || 'चिन्हित', highlightedCount]);
  sum.addRow(['', '']);

  sum.addRow([language === 'en' ? 'By City / Town' : 'शहर अनुसार', '']).font = {
    name: FONT_NAME,
    bold: true,
  };
  const byCity = new Map<string, number>();
  for (const p of programs) {
    const obj = p.cityGroup ?? p.location;
    const label = obj ? pickText(obj.nameHi, obj.nameEn, language) : '—';
    byCity.set(label, (byCity.get(label) ?? 0) + 1);
  }
  for (const [city, count] of byCity.entries()) {
    sum.addRow([city, count]);
  }

  sum.addRow(['', '']);
  sum.addRow([language === 'en' ? 'By Program Type' : 'प्रकार अनुसार', '']).font = {
    name: FONT_NAME,
    bold: true,
  };
  const byType = new Map<string, number>();
  for (const p of programs) {
    const label = p.programType
      ? pickText(p.programType.nameHi, p.programType.nameEn, language)
      : language === 'en'
        ? 'General'
        : 'सामान्य';
    byType.set(label, (byType.get(label) ?? 0) + 1);
  }
  for (const [tp, count] of byType.entries()) {
    sum.addRow([tp, count]);
  }

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function thinBorder(): Partial<ExcelJS.Borders> {
  return {
    top: { style: 'thin', color: { argb: 'FF94A3B8' } },
    left: { style: 'thin', color: { argb: 'FF94A3B8' } },
    bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
    right: { style: 'thin', color: { argb: 'FF94A3B8' } },
  };
}

import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

export async function GET() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Import Template');
  ws.columns = [
    { header: 'Title (कार्यक्रम)', width: 32 },
    { header: 'Host (आयोजक)', width: 28 },
    { header: 'Location (शहर/गांव)', width: 20 },
    { header: 'Venue (स्थान/पता)', width: 28 },
    { header: 'Start Date (YYYY-MM-DD)', width: 18 },
    { header: 'End Date (YYYY-MM-DD)', width: 18 },
    { header: 'Start Time (HH:mm)', width: 16 },
    { header: 'Phone(s)', width: 20 },
    { header: 'Highlight (yes/no)', width: 14 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
  ws.addRow([
    'श्रीमद् भागवत कथा',
    'श्री समिति',
    'माखननगर',
    'वार्ड नं. 12 मंदिर के पास',
    '2026-12-28',
    '2026-12-30',
    '14:00',
    '9876543210',
    'yes',
  ]);
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="karyakram-suchi-template.xlsx"',
    },
  });
}

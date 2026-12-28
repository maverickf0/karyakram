'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  History,
  Printer,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { formatDateRangeCompact, formatTimeDisplay, formatTimestampLocal } from '@/lib/i18n';
import { RecycleBinSection } from '@/components/RecycleBinSection';
import type { DbBackupFileDTO, ProgramDTO, SnapshotDTO } from '@/lib/types';

export default function BackupsPage() {
  const [snapshots, setSnapshots] = useState<SnapshotDTO[]>([]);
  const [dbBackups, setDbBackups] = useState<DbBackupFileDTO[]>([]);
  const [previewItems, setPreviewItems] = useState<ProgramDTO[] | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const loadBackups = useCallback(async () => {
    const res = await fetch('/api/backups', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setSnapshots(data.snapshots || []);
      setDbBackups(data.dbBackups || []);
    }
  }, []);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleUpdateWeeklyBackup = async () => {
    const res = await fetch('/api/backups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: `पूरे इतिहास का बैकअप (${new Date().toLocaleDateString('en-IN')})`,
        trigger: 'manual',
      }),
    });
    if (res.ok) {
      showToast('पूरे इतिहास का बैकअप अपडेट हो गया (पुरानी कॉपी हटा दी गई)');
      loadBackups();
    }
  };

  const handlePreview = async (snap: SnapshotDTO) => {
    const res = await fetch(`/api/backups/${snap.id}`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setPreviewTitle(snap.label);
      setPreviewItems(data.items || []);
    }
  };

  const handleRestoreSnapshot = async (snap: SnapshotDTO) => {
    if (!confirm(`"${snap.label}" को वापस लाएँ?`)) return;
    const res = await fetch(`/api/backups/${snap.id}/restore`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      showToast(`${d.restoredCount} कार्यक्रम वापस आ गए`);
      setPreviewItems(null);
      loadBackups();
    }
  };

  const handleRestoreDb = async () => {
    if (!confirm('पूरे इतिहास के डेटाबेस बैकअप को रिस्टोर करें?')) return;
    const res = await fetch('/api/backups/db/1', { method: 'POST' });
    if (res.ok) {
      showToast('डेटाबेस रिस्टोर हो गया! पेज रिफ्रेश करें।');
      loadBackups();
    }
  };

  const handleUploadDbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm(`"${file.name}" से पूरा डेटाबेस रिस्टोर करें? वर्तमान डेटा बैकअप में सुरक्षित रहेगा।`)) {
      e.target.value = '';
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/backups/db/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) {
      showToast('✓ USB बैकअप फ़ाइल सफलतापूर्वक रिस्टोर हो गई! पेज रीलोड करें।');
      loadBackups();
    } else {
      showToast(data.error || 'रिस्टोर असफल रहा');
    }
    e.target.value = '';
  };

  const weeklySnap = snapshots[0];
  const weeklyDb = dbBackups[0];

  const nextAutoDate = weeklyDb?.updatedAt
    ? new Date(new Date(weeklyDb.updatedAt).getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(
        'en-IN',
        { day: '2-digit', month: 'short', year: 'numeric' }
      )
    : '';

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1E3A5F] px-5 py-3 text-base font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E3A5F]">
            पूरा बैकअप (सभी रिकॉर्ड — सप्ताह में 1 बार अपडेट)
          </h1>
          <p className="text-base text-slate-700">
            इसमें <strong>शुरू से अब तक का सारा डेटा</strong> (पुराने, नए व हो चुके कार्यक्रम) रहता है।
            हर 7 दिन में केवल <strong>1 नवीनतम कॉपी</strong> अपडेट होती है और पुरानी हट जाती है।
          </p>
        </div>
        <button
          type="button"
          onClick={handleUpdateWeeklyBackup}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white hover:bg-[#152B47]"
        >
          <Save className="h-5 w-5" />
          अभी पूरा बैकअप अपडेट करें
        </button>
      </div>

      {/* Single Full History List Snapshot */}
      <section className="space-y-4 rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <History className="h-5 w-5 text-[#D97706]" />
          <h2 className="text-lg font-bold text-slate-900">
            सभी कार्यक्रमों का बैकअप (Full History Snapshot)
          </h2>
        </div>

        {!weeklySnap ? (
          <p className="py-6 text-center text-base text-slate-600">
            अभी कोई बैकअप नहीं है। &quot;अभी बैकअप अपडेट करें&quot; दबाएँ।
          </p>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-lg font-bold text-slate-900">{weeklySnap.label}</h3>
              <p className="mt-0.5 text-base text-slate-700">
                {weeklySnap.itemCount} कार्यक्रम • {formatTimestampLocal(weeklySnap.createdAt)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handlePreview(weeklySnap)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
              >
                <Eye className="h-4 w-4" /> देखें
              </button>
              <Link
                href={`/print?snapshotId=${weeklySnap.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3A5F] bg-white px-3.5 py-2 text-sm font-bold text-[#1E3A5F] hover:bg-slate-100"
              >
                <Printer className="h-4 w-4" /> प्रिंट
              </Link>
              <a
                href={`/api/export/excel?snapshotId=${weeklySnap.id}&showStatus=true&showNotes=true&highlightFill=false`}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-emerald-700 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-900 hover:bg-emerald-100"
              >
                <FileSpreadsheet className="h-4 w-4" /> Excel
              </a>
              <button
                type="button"
                onClick={() => handleRestoreSnapshot(weeklySnap)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-amber-700"
              >
                <RotateCcw className="h-4 w-4" /> वापस लाएँ
              </button>
            </div>
          </div>
        )}
      </section>

      {previewItems && (
        <section className="rounded-xl border-2 border-amber-300 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">
              प्रीव्यू: {previewTitle} ({previewItems.length} कुल •{' '}
              <span className="text-emerald-700">
                {previewItems.filter((x) => x.status === 'visited').length} पूर्ण
              </span>
              )
            </h3>
            <button
              type="button"
              onClick={() => setPreviewItems(null)}
              className="text-sm font-bold text-slate-600 hover:text-slate-900"
            >
              बंद करें
            </button>
          </div>
          <div className="max-h-96 overflow-auto rounded-lg border border-slate-300">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="sticky top-0 bg-slate-100 font-bold text-slate-800">
                <tr>
                  <th className="px-3 py-2 whitespace-nowrap">दिनांक</th>
                  <th className="px-3 py-2">शहर / स्थान</th>
                  <th className="px-3 py-2">कार्यक्रम / आयोजक</th>
                  <th className="px-3 py-2 whitespace-nowrap">समय</th>
                  <th className="px-3 py-2">फ़ोन</th>
                  <th className="px-3 py-2">विवरण</th>
                  <th className="px-3 py-2 text-center">स्थिति</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {previewItems.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 whitespace-nowrap align-top">
                      <div className="font-semibold">{p.startDate}</div>
                      {p.startDate !== p.endDate && (
                        <div className="text-xs text-slate-600">
                          {formatDateRangeCompact(p.startDate, p.endDate, 'hi')}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="font-semibold text-slate-900">
                        {p.cityGroup?.nameHi || p.location?.nameHi || '—'}
                      </div>
                      <div className="text-xs text-slate-700">
                        {p.venueHi}
                        {p.wardNo ? ` (वार्ड नं. ${p.wardNo})` : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <div className="font-bold text-slate-900">{p.titleHi || p.titleEn}</div>
                      {(p.hostPrefix || p.hostNameHi || p.hostRole) && (
                        <div className="text-xs text-slate-700">
                          {[p.hostPrefix, p.hostNameHi, p.hostRole].filter(Boolean).join(' ')}
                        </div>
                      )}
                      {p.contactPerson && (
                        <div className="text-xs text-slate-600">{p.contactPerson}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap align-top text-xs font-semibold text-slate-800">
                      {formatTimeDisplay(p, 'hi') || '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap align-top">
                      {p.phoneNumbers.join(', ') || '—'}
                    </td>
                    <td className="px-3 py-2 align-top text-xs text-slate-700">
                      {p.notes || '—'}
                    </td>
                    <td className="px-3 py-2 text-center whitespace-nowrap align-top">
                      {p.status === 'visited' ? (
                        <span className="inline-block rounded-full border border-emerald-600 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                          ✓ पूर्ण (Visited)
                        </span>
                      ) : (
                        <span className="inline-block rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {p.status === 'confirmed'
                            ? 'पुष्टि'
                            : p.status === 'delegated'
                              ? 'प्रतिनिधि'
                              : p.status === 'skipped'
                                ? 'नहीं जाना'
                                : 'बाकी (Pending)'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Single Weekly Database File */}
      <section className="space-y-4 rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#1E3A5F]" />
            <h2 className="text-lg font-bold text-slate-900">
              पूरा डेटाबेस बैकअप (1 File)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-2 border-[#1E3A5F] bg-white px-3.5 py-2 text-sm font-bold text-[#1E3A5F] hover:bg-blue-50">
              <Upload className="h-4 w-4" /> USB फ़ाइल से रिस्टोर (.sqlite)
              <input
                type="file"
                accept=".sqlite,.db"
                onChange={handleUploadDbFile}
                className="hidden"
              />
            </label>
            <a
              href="/api/backups/db/current"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" /> वर्तमान DB डाउनलोड (USB)
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-base font-bold text-slate-900">
              {weeklyDb?.fileName || 'full_history_backup.sqlite'}
            </p>
            <p className="text-sm text-slate-700">
              {weeklyDb?.exists
                ? `${Math.round(weeklyDb.sizeBytes / 1024)} KB • अपडेट: ${formatTimestampLocal(weeklyDb.updatedAt || '')}${nextAutoDate ? ` • अगला ऑटो अपडेट: ${nextAutoDate}` : ''}`
                : 'अभी उपलब्ध नहीं'}
            </p>
          </div>
          {weeklyDb?.exists && (
            <div className="flex gap-2">
              <a
                href="/api/backups/db/1"
                className="rounded-lg border-2 border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
              >
                डाउनलोड
              </a>
              <button
                type="button"
                onClick={handleRestoreDb}
                className="rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#152B47]"
              >
                रिस्टोर
              </button>
            </div>
          )}
        </div>
      </section>

      <RecycleBinSection onToast={showToast} />
    </div>
  );
}

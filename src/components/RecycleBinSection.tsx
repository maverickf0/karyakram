'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { formatDateRangeCompact, formatTimeDisplay, formatTimestampLocal } from '@/lib/i18n';
import type { ProgramDTO } from '@/lib/types';

interface TrashedProgram extends ProgramDTO {
  deletedAt: string;
  daysLeft: number;
}

interface RecycleBinSectionProps {
  onToast: (msg: string) => void;
}

export function RecycleBinSection({ onToast }: RecycleBinSectionProps) {
  const [items, setItems] = useState<TrashedProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadTrash = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/trash', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrash();
  }, [loadTrash]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((p) => {
      const hay = `${p.titleHi} ${p.titleEn} ${p.hostNameHi} ${p.venueHi} ${p.location?.nameHi || ''} ${p.phoneNumbers.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search]);

  const handleRestore = async (p: TrashedProgram) => {
    const res = await fetch(`/api/programs/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isArchived: false }),
    });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== p.id));
      onToast(`✓ "${p.titleHi || p.titleEn}" वापस सूची में जुड़ गया`);
    } else {
      onToast('वापस लाने में त्रुटि');
    }
  };

  const handleDeletePermanent = async (p: TrashedProgram) => {
    if (
      !confirm(
        `"${p.titleHi || p.titleEn}" को हमेशा के लिए हटाएँ?\nइसके बाद यह वापस नहीं लाया जा सकेगा।`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/programs/${p.id}?hard=true`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== p.id));
      onToast('हमेशा के लिए हटा दिया गया');
    } else {
      onToast('हटाने में त्रुटि');
    }
  };

  const handleEmptyBin = async () => {
    if (
      !confirm(
        `कचरा पेटी के सभी ${items.length} कार्यक्रम हमेशा के लिए हटाएँ?\nयह कार्रवाई वापस नहीं हो सकती।`
      )
    ) {
      return;
    }
    const res = await fetch('/api/trash', { method: 'DELETE' });
    if (res.ok) {
      setItems([]);
      onToast('कचरा पेटी खाली हो गई');
    } else {
      onToast('कचरा पेटी खाली नहीं हो पाई');
    }
  };

  return (
    <section
      id="recycle-bin"
      className="space-y-4 rounded-2xl border-2 border-red-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <Trash2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              कचरा पेटी / Recycle Bin ({items.length})
            </h2>
            <p className="text-xs text-slate-600">
              हटाए गए कार्यक्रम यहाँ <strong>30 दिन (1 महीना)</strong> सुरक्षित रहते हैं — उसके बाद अपने आप हमेशा के लिए हट जाते हैं।
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleEmptyBin}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-red-300 bg-red-50 px-3.5 py-2 text-sm font-bold text-red-800 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
            कचरा पेटी खाली करें
          </button>
        )}
      </div>

      {items.length > 0 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="हटाए गए कार्यक्रम खोजें..."
            className="w-full rounded-lg border-2 border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm font-medium focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
          />
        </div>
      )}

      {loading ? (
        <p className="py-6 text-center text-sm font-semibold text-slate-500">
          लोड हो रहा है...
        </p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-8 text-center text-sm font-medium text-slate-500">
          {items.length === 0
            ? 'कचरा पेटी खाली है — अभी कोई कार्यक्रम हटाया नहीं गया है।'
            : 'इस खोज में कोई हटाया गया कार्यक्रम नहीं मिला।'}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {filtered.map((p) => {
            const cityName = p.cityGroup?.nameHi || p.location?.nameHi || '—';
            const title = p.titleHi || p.titleEn || 'कार्यक्रम';
            const urgent = p.daysLeft <= 5;
            return (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 p-4 hover:bg-slate-50 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-slate-900">{title}</span>
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {cityName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                        urgent
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {p.daysLeft > 0
                        ? `${p.daysLeft} दिन बाद स्वतः हटेगा`
                        : 'आज स्वतः हटेगा'}
                    </span>
                  </div>
                  <div className="text-sm text-slate-700">
                    {[p.hostPrefix, p.hostNameHi, p.venueHi]
                      .filter(Boolean)
                      .join(' • ')}
                    {p.phoneNumbers.length > 0 ? ` • ${p.phoneNumbers.join(', ')}` : ''}
                  </div>
                  <div className="text-xs font-medium text-slate-500">
                    कार्यक्रम: {formatDateRangeCompact(p.startDate, p.endDate, 'hi')}
                    {formatTimeDisplay(p, 'hi') ? ` • ${formatTimeDisplay(p, 'hi')}` : ''}
                    {p.deletedAt ? ` • हटाया गया: ${formatTimestampLocal(p.deletedAt)}` : ''}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleRestore(p)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#152B47]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    वापस लाएँ
                  </button>
                  <button
                    type="button"
                    title="हमेशा के लिए हटाएँ"
                    onClick={() => handleDeletePermanent(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    हटाएँ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

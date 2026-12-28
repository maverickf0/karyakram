'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { UiLanguage } from '@/lib/types';

interface PaginationBarProps {
  page: number;
  pageSize: number; // 0 means "all"
  total: number;
  lang: UiLanguage;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
}

const SIZE_OPTIONS = [25, 50, 100, 0] as const;

export function PaginationBar({
  page,
  pageSize,
  total,
  lang,
  onPageChange,
  onPageSizeChange,
}: PaginationBarProps) {
  if (total === 0) return null;

  const isAll = pageSize === 0;
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(totalPages, Math.max(1, page));
  const start = isAll ? 1 : (safePage - 1) * pageSize + 1;
  const end = isAll ? total : Math.min(total, safePage * pageSize);

  const go = (next: number) => {
    onPageChange(next);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-slate-300 bg-white px-4 py-3 shadow-sm">
      <div className="text-sm font-bold text-slate-700">
        {lang === 'en'
          ? `Showing ${start}–${end} of ${total}`
          : `कुल ${total} में से ${start}–${end} दिखा रहे हैं`}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <span>{lang === 'en' ? 'Per page:' : 'प्रति पेज:'}</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="rounded-lg border-2 border-slate-300 bg-slate-50 px-2.5 py-1 text-sm font-bold text-[#1E3A5F]"
          >
            {SIZE_OPTIONS.map((sz) => (
              <option key={sz} value={sz}>
                {sz === 0 ? (lang === 'en' ? 'All' : 'सभी') : sz}
              </option>
            ))}
          </select>
        </label>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => go(safePage - 1)}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              {lang === 'en' ? 'Prev' : 'पिछला'}
            </button>

            <span className="px-2 text-sm font-bold text-[#1E3A5F]">
              {safePage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => go(safePage + 1)}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {lang === 'en' ? 'Next' : 'अगला'}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

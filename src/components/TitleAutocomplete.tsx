'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Languages, Plus, Trash2 } from 'lucide-react';
import { OfflinePhoneticConnector } from '@/lib/connectors/transliteration';
import type { ProgramTypeDTO } from '@/lib/types';

interface TitleAutocompleteProps {
  id?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  programTypes: ProgramTypeDTO[];
  onSelectType?: (pt: ProgramTypeDTO) => void;
  onAddNewOption?: (nameHi: string) => Promise<ProgramTypeDTO | null>;
  onDeleteOption?: (pt: ProgramTypeDTO) => Promise<void>;
  label?: string;
  required?: boolean;
  placeholder?: string;
  offlineDirect?: boolean;
  inputClassName?: string;
  labelRowClassName?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
}

const DEFAULT_FALLBACK_TEMPLATES: ProgramTypeDTO[] = [
  { id: -1, nameHi: 'लड़के की शादी (वर की शादी)', nameEn: 'Groom Wedding', nameHinglish: 'ladke ki shaadi shadi var marriage', colorHex: '#DB2777', sortOrder: 1 },
  { id: -2, nameHi: 'लड़की की शादी (वधू की शादी)', nameEn: 'Bride Wedding', nameHinglish: 'ladki ki shaadi shadi vadhu marriage', colorHex: '#EC4899', sortOrder: 2 },
  { id: -3, nameHi: 'श्रीमद् भागवत कथा', nameEn: 'Shrimad Bhagwat Katha', nameHinglish: 'bhagwat katha shrimad', colorHex: '#D97706', sortOrder: 3 },
  { id: -4, nameHi: 'शिव महापुराण कथा', nameEn: 'Shiv Mahapuran Katha', nameHinglish: 'shiv mahapuran katha', colorHex: '#EA580C', sortOrder: 4 },
  { id: -5, nameHi: 'रसोई / शोक सभा', nameEn: 'Rasoi / Condolence', nameHinglish: 'rasoi shok sabha', colorHex: '#64748B', sortOrder: 5 },
  { id: -6, nameHi: 'भण्डारा', nameEn: 'Bhandara', nameHinglish: 'bhandara prasad', colorHex: '#16A34A', sortOrder: 6 },
  { id: -7, nameHi: 'बैठक / मीटिंग', nameEn: 'Meeting', nameHinglish: 'baithak meeting sabha', colorHex: '#0F766E', sortOrder: 7 },
];

export function TitleAutocomplete({
  id,
  inputRef,
  value,
  onChange,
  programTypes,
  onSelectType,
  onAddNewOption,
  onDeleteOption,
  label,
  required,
  placeholder = 'उदा. shaadi, katha, bhandara',
  offlineDirect = false,
  inputClassName = '',
  labelRowClassName = 'mb-1.5 flex h-8 items-center justify-between gap-2',
  ariaInvalid,
  ariaDescribedBy,
  className = '',
}: TitleAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [translitOn, setTranslitOn] = useState(true);
  const [wordSuggestions, setWordSuggestions] = useState<string[]>([]);
  const [lastWord, setLastWord] = useState('');
  const [adding, setAdding] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const offlineEngine = useMemo(() => new OfflinePhoneticConnector(), []);

  const catalog = programTypes.length > 0 ? programTypes : DEFAULT_FALLBACK_TEMPLATES;

  const matchedTemplates = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return catalog;
    const words = q.split(/\s+/).filter(Boolean);
    return catalog.filter((pt) => {
      const hay = `${pt.nameHi} ${pt.nameEn} ${pt.nameHinglish}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [catalog, value]);

  const exactMatchExists = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return catalog.some((pt) => pt.nameHi.trim().toLowerCase() === q);
  }, [catalog, value]);

  const showAddOption = Boolean(onAddNewOption && value.trim().length >= 2 && !exactMatchExists);
  const totalOptions = matchedTemplates.length + (showAddOption ? 1 : 0);

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, open]);

  useEffect(() => {
    if (!open || activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-opt-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open || !translitOn) {
      setWordSuggestions([]);
      return;
    }
    const tokens = value.split(/\s+/);
    const tail = tokens[tokens.length - 1] ?? '';
    if (!tail || !/[a-zA-Z]{2,}$/.test(tail)) {
      setWordSuggestions([]);
      setLastWord('');
      return;
    }
    setLastWord(tail);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (offlineDirect) {
        setWordSuggestions(await offlineEngine.transliterateWord(tail, 'hi'));
        return;
      }
      try {
        const res = await fetch(`/api/transliterate?q=${encodeURIComponent(tail)}&target=hi`);
        if (res.ok) {
          const d = await res.json();
          if (Array.isArray(d.suggestions) && d.suggestions.length > 0) {
            setWordSuggestions(d.suggestions);
            return;
          }
        }
      } catch {
        // fallback offline
      }
      setWordSuggestions(await offlineEngine.transliterateWord(tail, 'hi'));
    }, 60);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value, open, translitOn, offlineDirect, offlineEngine]);

  const applyTemplate = (pt: ProgramTypeDTO) => {
    onChange(pt.nameHi);
    if (pt.id > 0) onSelectType?.(pt);
    setOpen(false);
  };

  const applyWord = (hindiWord: string) => {
    if (!lastWord) return;
    const idx = value.lastIndexOf(lastWord);
    const next = idx >= 0 ? value.slice(0, idx) + hindiWord + ' ' : `${value}${hindiWord} `;
    onChange(next);
    setWordSuggestions([]);
  };

  const handleSaveNewOption = async () => {
    const clean = value.trim();
    if (!clean || !onAddNewOption) return;
    setAdding(true);
    try {
      const created = await onAddNewOption(clean);
      if (created) {
        onSelectType?.(created);
        setOpen(false);
      }
    } finally {
      setAdding(false);
    }
  };

  const baseInputClass =
    inputClassName ||
    'h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15';

  return (
    <div className={`relative ${className}`}>
      {label && (
        <div className={labelRowClassName}>
          <label htmlFor={id} className="truncate text-sm font-semibold text-slate-700">
            {label}
            {required && <span className="ml-0.5 text-red-600">*</span>}
          </label>
          <button
            type="button"
            tabIndex={-1}
            aria-pressed={translitOn}
            onClick={() => setTranslitOn((v) => !v)}
            title="Hinglish → हिन्दी सुझाव"
            className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-bold transition ${
              translitOn
                ? 'border-amber-400 bg-amber-100 text-amber-900'
                : 'border-slate-300 bg-slate-100 text-slate-600'
            }`}
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{translitOn ? 'हिन्दी' : 'EN'}</span>
          </button>
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        type="text"
        autoComplete="off"
        value={value}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            if (totalOptions === 0) return;
            e.preventDefault();
            if (!open) {
              setOpen(true);
              setActiveIndex(0);
            } else {
              setActiveIndex((prev) => (prev + 1) % totalOptions);
            }
          } else if (e.key === 'ArrowUp') {
            if (totalOptions === 0) return;
            e.preventDefault();
            if (!open) {
              setOpen(true);
              setActiveIndex(totalOptions - 1);
            } else {
              setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
            }
          } else if (e.key === 'Enter' && open && activeIndex >= 0) {
            e.preventDefault();
            if (activeIndex < matchedTemplates.length) {
              applyTemplate(matchedTemplates[activeIndex]);
            } else if (showAddOption) {
              handleSaveNewOption();
            }
          } else if (e.key === 'Escape') {
            setOpen(false);
            setActiveIndex(-1);
          } else if (e.key === 'Tab') {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className={baseInputClass}
      />

      {open && (matchedTemplates.length > 0 || wordSuggestions.length > 0 || showAddOption) && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border-2 border-slate-300 bg-white shadow-xl"
        >
          {wordSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-200 bg-amber-50 p-2">
              <span className="text-xs font-bold text-amber-900">{lastWord} →</span>
              {wordSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyWord(s);
                  }}
                  className="rounded-md border border-amber-400 bg-white px-2.5 py-1 text-sm font-bold text-slate-900 hover:bg-amber-100"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {matchedTemplates.map((pt, idx) => {
            const isActive = activeIndex === idx;
            return (
              <div
                key={pt.id}
                role="option"
                data-opt-idx={idx}
                aria-selected={isActive || value.trim() === pt.nameHi}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2 text-left text-[15px] transition-colors last:border-b-0 ${
                  isActive
                    ? 'border-l-4 border-l-[#1E3A5F] bg-blue-100 pl-2.5 text-[#0F2642]'
                    : 'hover:bg-blue-50'
                }`}
              >
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applyTemplate(pt);
                  }}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 py-0.5 text-left"
                >
                  <span className="truncate font-bold text-slate-900">{pt.nameHi}</span>
                  <span className="shrink-0 text-xs font-medium text-slate-500">{pt.nameEn}</span>
                </button>
                {onDeleteOption && pt.id > 0 && (
                  <button
                    type="button"
                    title="सूची से हटाएँ"
                    aria-label={`${pt.nameHi} हटाएँ`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (confirm(`"${pt.nameHi}" को सुझाव सूची से हटाएँ?`)) {
                        onDeleteOption(pt);
                      }
                    }}
                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          {showAddOption && (
            <button
              type="button"
              role="option"
              data-opt-idx={matchedTemplates.length}
              aria-selected={activeIndex === matchedTemplates.length}
              disabled={adding}
              onMouseEnter={() => setActiveIndex(matchedTemplates.length)}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSaveNewOption();
              }}
              className={`flex w-full items-center gap-2 border-t border-slate-200 px-3.5 py-2.5 text-left text-sm font-bold text-emerald-900 transition-colors ${
                activeIndex === matchedTemplates.length
                  ? 'border-l-4 border-l-emerald-700 bg-emerald-200 pl-2.5'
                  : 'bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              {adding ? 'जोड़ रहे हैं...' : `"${value.trim()}" को सूची में स्थायी रूप से जोड़ें`}
            </button>
          )}

          {totalOptions > 0 && (
            <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500">
              <span>↑↓ • Enter • Esc</span>
              <Link
                href="/settings#program-types"
                onMouseDown={(e) => e.stopPropagation()}
                className="font-bold text-[#1E3A5F] hover:underline"
              >
                सूची प्रबंधित करें →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

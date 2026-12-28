'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Languages, Plus } from 'lucide-react';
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
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
          if (e.key === 'Escape') setOpen(false);
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className={baseInputClass}
      />

      {open && (matchedTemplates.length > 0 || wordSuggestions.length > 0 || (onAddNewOption && value.trim().length >= 2 && !exactMatchExists)) && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border-2 border-slate-300 bg-white shadow-xl"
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

          {matchedTemplates.map((pt) => (
            <button
              key={pt.id}
              type="button"
              role="option"
              aria-selected={value.trim() === pt.nameHi}
              onMouseDown={(e) => {
                e.preventDefault();
                applyTemplate(pt);
              }}
              className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-[15px] hover:bg-blue-50 last:border-b-0"
            >
              <span className="font-bold text-slate-900">{pt.nameHi}</span>
              <span className="shrink-0 text-xs font-medium text-slate-500">{pt.nameEn}</span>
            </button>
          ))}

          {onAddNewOption && value.trim().length >= 2 && !exactMatchExists && (
            <button
              type="button"
              disabled={adding}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSaveNewOption();
              }}
              className="flex w-full items-center gap-2 border-t border-slate-200 bg-emerald-50 px-3.5 py-2.5 text-left text-sm font-bold text-emerald-900 hover:bg-emerald-100"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {adding ? 'जोड़ रहे हैं...' : `"${value.trim()}" को सूची में स्थायी रूप से जोड़ें`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

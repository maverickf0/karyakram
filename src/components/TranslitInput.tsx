'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Languages } from 'lucide-react';
import { OfflinePhoneticConnector } from '@/lib/connectors/transliteration';

interface TranslitInputProps {
  id?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  multiline?: boolean;
  defaultTranslit?: boolean;
  offlineDirect?: boolean;
  inputClassName?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
  className?: string;
}

export function TranslitInput({
  id,
  inputRef,
  value,
  onChange,
  placeholder,
  label,
  required,
  multiline,
  defaultTranslit = true,
  offlineDirect = false,
  inputClassName = '',
  ariaInvalid,
  ariaDescribedBy,
  className = '',
}: TranslitInputProps) {
  const [translitOn, setTranslitOn] = useState(defaultTranslit);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lastWord, setLastWord] = useState('');
  const [focused, setFocused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offlineEngine = useMemo(() => new OfflinePhoneticConnector(), []);

  useEffect(() => {
    if (!translitOn || !focused) {
      setSuggestions([]);
      return;
    }
    const tokens = value.split(/\s+/);
    const tail = tokens[tokens.length - 1] ?? '';
    if (!tail || !/[a-zA-Z]{2,}$/.test(tail)) {
      setSuggestions([]);
      setLastWord('');
      return;
    }
    setLastWord(tail);

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (offlineDirect) {
        const local = await offlineEngine.transliterateWord(tail, 'hi');
        setSuggestions(local);
        return;
      }
      try {
        const res = await fetch(`/api/transliterate?q=${encodeURIComponent(tail)}&target=hi`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
            setSuggestions(data.suggestions);
            return;
          }
        }
      } catch {
        // Fallback to offline engine below
      }
      const local = await offlineEngine.transliterateWord(tail, 'hi');
      setSuggestions(local);
    }, offlineDirect ? 60 : 120);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value, translitOn, focused, offlineDirect, offlineEngine]);

  const applySuggestion = (hindiWord: string) => {
    if (!lastWord) return;
    const idx = value.lastIndexOf(lastWord);
    const next = idx >= 0 ? value.slice(0, idx) + hindiWord + ' ' : `${value}${hindiWord} `;
    onChange(next);
    setSuggestions([]);
  };

  const baseInputClass =
    inputClassName ||
    (multiline
      ? 'w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 py-2 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15'
      : 'h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15');

  return (
    <div className={`relative ${className}`}>
      {label && (
        <div className="mb-1.5 flex h-8 items-center justify-between gap-2">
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

      {multiline ? (
        <textarea
          id={id}
          rows={2}
          value={value}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      ) : (
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={value}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 200)}
          placeholder={placeholder}
          className={baseInputClass}
        />
      )}

      {focused && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Hinglish से हिन्दी सुझाव"
          className="absolute left-0 right-0 top-full z-50 mt-1 flex flex-wrap gap-2 rounded-xl border-2 border-amber-400 bg-amber-50 p-2 shadow-lg"
        >
          <span className="self-center px-1 text-sm font-bold text-amber-900">
            {lastWord} →
          </span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              role="option"
              aria-selected="false"
              onMouseDown={(e) => {
                e.preventDefault();
                applySuggestion(s);
              }}
              className="min-h-[38px] rounded-lg border border-amber-400 bg-white px-3.5 py-1 text-base font-bold text-slate-950 shadow-sm active:bg-amber-200 hover:bg-amber-100"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

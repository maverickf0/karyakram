'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { MapPin, Plus, X } from 'lucide-react';
import {
  OfflinePhoneticConnector,
  transliterateDevanagariToLatin,
} from '@/lib/connectors/transliteration';
import { OFFLINE_CITIES } from '@/lib/india-cities';
import type { LocationDTO } from '@/lib/types';
import { TranslitInput } from './TranslitInput';

export interface CityChoice {
  existingId?: number;
  parentId?: number | null;
  nameHi: string;
  nameEn: string;
  aliases?: string[];
  saved: boolean;
}

interface CityAutocompleteProps {
  value: string;
  onChangeText: (text: string) => void;
  onSelect: (choice: CityChoice) => void;
  onCityCreated?: (created: LocationDTO) => void;
  locations: LocationDTO[];
  placeholder?: string;
  className?: string;
}

function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function CityAutocomplete({
  value,
  onChangeText,
  onSelect,
  onCityCreated,
  locations,
  placeholder = 'शहर लिखें (उदा. Bhopal / भोपाल / पिपरिया)',
  className = '',
}: CityAutocompleteProps) {
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [newCityHi, setNewCityHi] = useState('');
  const [newCityEn, setNewCityEn] = useState('');
  const [addError, setAddError] = useState('');
  const [savingCity, setSavingCity] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const offlineEngine = useMemo(() => new OfflinePhoneticConnector(), []);

  const suggestions = useMemo<CityChoice[]>(() => {
    const q = value.trim().toLowerCase();
    const savedChoices: CityChoice[] = locations.map((loc) => ({
      existingId: loc.id,
      parentId: loc.parentId,
      nameHi: loc.nameHi,
      nameEn: loc.nameEn,
      aliases: loc.aliases,
      saved: true,
    }));

    const seenKeys = new Set(
      savedChoices.flatMap((c) => [c.nameHi.toLowerCase(), c.nameEn.toLowerCase()])
    );

    const offlineChoices: CityChoice[] = OFFLINE_CITIES.filter(
      (c) => !seenKeys.has(c.nameHi.toLowerCase()) && !seenKeys.has(c.nameEn.toLowerCase())
    ).map((c) => ({
      nameHi: c.nameHi,
      nameEn: c.nameEn,
      aliases: c.aliases,
      saved: false,
    }));

    const pool = [...savedChoices, ...offlineChoices];
    if (!q) return savedChoices.slice(0, 8);

    const matches = pool.filter((c) => {
      if (c.nameHi.toLowerCase().includes(q)) return true;
      if (c.nameEn.toLowerCase().includes(q)) return true;
      return (c.aliases || []).some((a) => a.toLowerCase().includes(q));
    });

    // Prefer prefix matches first, then saved DB cities
    matches.sort((a, b) => {
      const aPre =
        a.nameHi.toLowerCase().startsWith(q) || a.nameEn.toLowerCase().startsWith(q) ? 0 : 1;
      const bPre =
        b.nameHi.toLowerCase().startsWith(q) || b.nameEn.toLowerCase().startsWith(q) ? 0 : 1;
      if (aPre !== bPre) return aPre - bPre;
      if (a.saved !== b.saved) return a.saved ? -1 : 1;
      return a.nameEn.localeCompare(b.nameEn);
    });

    return matches.slice(0, 8);
  }, [locations, value]);

  const exactMatchExists = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    const savedHit = locations.some(
      (l) =>
        l.nameHi.trim().toLowerCase() === q ||
        l.nameEn.trim().toLowerCase() === q
    );
    if (savedHit) return true;
    return OFFLINE_CITIES.some(
      (c) =>
        c.nameHi.trim().toLowerCase() === q ||
        c.nameEn.trim().toLowerCase() === q
    );
  }, [locations, value]);

  const showAddOption = value.trim().length >= 2 && !exactMatchExists;
  const totalNavItems = suggestions.length + (showAddOption ? 1 : 0);

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, focused]);

  useEffect(() => {
    if (!focused || activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-city-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, focused]);

  const openAddCityPanel = async () => {
    const raw = value.trim();
    setAddError('');
    setAddFormOpen(true);
    setFocused(false);
    setActiveIndex(-1);
    if (!raw) {
      setNewCityHi('');
      setNewCityEn('');
      return;
    }
    if (hasDevanagari(raw)) {
      setNewCityHi(raw);
      const latin = transliterateDevanagariToLatin(raw);
      setNewCityEn(latin ? toTitleCase(latin) : '');
    } else {
      setNewCityEn(toTitleCase(raw));
      try {
        const hiSuggestions = await offlineEngine.transliterateWord(raw, 'hi');
        setNewCityHi(hiSuggestions[0] || '');
      } catch {
        setNewCityHi('');
      }
    }
  };

  const handleSaveNewCity = async () => {
    const hi = newCityHi.trim();
    const en = newCityEn.trim();
    if (!hi || !en) {
      setAddError('कृपया हिन्दी और English दोनों नाम भरें।');
      return;
    }
    setAddError('');
    setSavingCity(true);
    try {
      const aliases = Array.from(
        new Set(
          [en, value.trim()].filter(
            (x) => x && x.toLowerCase() !== hi.toLowerCase()
          )
        )
      );
      const res = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nameHi: hi,
          nameEn: en,
          type: 'town',
          aliases,
          sortOrder: 100,
          isActive: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.item?.id) {
        setAddError(data.error || 'नया शहर सेव नहीं हो पाया।');
        return;
      }
      const created = data.item as LocationDTO;
      onCityCreated?.(created);
      onSelect({
        existingId: created.id,
        parentId: created.parentId,
        nameHi: created.nameHi,
        nameEn: created.nameEn,
        aliases: created.aliases,
        saved: true,
      });
      setAddFormOpen(false);
      setNewCityHi('');
      setNewCityEn('');
    } catch {
      setAddError('सर्वर से संपर्क नहीं हो पाया।');
    } finally {
      setSavingCity(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <input
        type="text"
        name="ks-city-autocomplete"
        autoComplete="new-password"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value={value}
        onChange={(e) => {
          onChangeText(e.target.value);
          if (!addFormOpen) setFocused(true);
        }}
        onFocus={() => {
          if (!addFormOpen) setFocused(true);
        }}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            if (totalNavItems === 0) return;
            e.preventDefault();
            if (!focused) {
              setFocused(true);
              setActiveIndex(0);
            } else {
              setActiveIndex((prev) => (prev + 1) % totalNavItems);
            }
          } else if (e.key === 'ArrowUp') {
            if (totalNavItems === 0) return;
            e.preventDefault();
            if (!focused) {
              setFocused(true);
              setActiveIndex(totalNavItems - 1);
            } else {
              setActiveIndex((prev) => (prev <= 0 ? totalNavItems - 1 : prev - 1));
            }
          } else if (e.key === 'Enter' && focused && activeIndex >= 0) {
            e.preventDefault();
            if (activeIndex < suggestions.length) {
              onSelect(suggestions[activeIndex]);
              setFocused(false);
              setActiveIndex(-1);
            } else if (showAddOption) {
              openAddCityPanel();
            }
          } else if (e.key === 'Escape') {
            setFocused(false);
            setActiveIndex(-1);
            setAddFormOpen(false);
          } else if (e.key === 'Tab') {
            setFocused(false);
            setActiveIndex(-1);
          }
        }}
        placeholder={placeholder}
        className="h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15"
      />

      {focused && !addFormOpen && (suggestions.length > 0 || showAddOption) && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border-2 border-slate-300 bg-white shadow-xl"
        >
          {suggestions.map((c, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={`${c.saved ? 's' : 'o'}-${c.existingId ?? idx}-${c.nameEn}`}
                type="button"
                role="option"
                data-city-idx={idx}
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(c);
                  setFocused(false);
                  setActiveIndex(-1);
                }}
                className={`flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-base last:border-b-0 ${
                  isActive
                    ? 'border-l-4 border-l-[#1E3A5F] bg-blue-100 pl-2.5'
                    : 'hover:bg-blue-50'
                }`}
              >
                <span className="flex items-center gap-2 font-bold text-slate-900">
                  <MapPin className="h-4 w-4 shrink-0 text-[#D97706]" />
                  <span>{c.nameHi}</span>
                  {c.nameEn && c.nameEn !== c.nameHi && (
                    <span className="font-medium text-slate-500">({c.nameEn})</span>
                  )}
                </span>
                {c.saved && (
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-800">
                    सेव
                  </span>
                )}
              </button>
            );
          })}

          {showAddOption && (
            <button
              type="button"
              role="option"
              data-city-idx={suggestions.length}
              aria-selected={activeIndex === suggestions.length}
              onMouseEnter={() => setActiveIndex(suggestions.length)}
              onMouseDown={(e) => {
                e.preventDefault();
                openAddCityPanel();
              }}
              className={`flex w-full items-center gap-2 border-t border-slate-200 px-3.5 py-2.5 text-left text-sm font-bold text-emerald-900 ${
                activeIndex === suggestions.length
                  ? 'border-l-4 border-l-emerald-700 bg-emerald-200 pl-2.5'
                  : 'bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>&quot;{value.trim()}&quot; नया शहर जोड़ें (हिन्दी + English)</span>
            </button>
          )}

          <div className="sticky bottom-0 flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500">
            <span>↑↓ चुनें • Enter</span>
            <Link
              href="/locations"
              onMouseDown={(e) => e.stopPropagation()}
              className="font-bold text-[#1E3A5F] hover:underline"
            >
              शहर जोड़ें / हटाएँ →
            </Link>
          </div>
        </div>
      )}

      {addFormOpen && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[290px] space-y-2.5 rounded-xl border-2 border-[#1E3A5F] bg-white p-3 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1E3A5F]">नया शहर जोड़ें (दोनों भाषा)</span>
            <button
              type="button"
              onClick={() => setAddFormOpen(false)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="बंद करें"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {addError && (
            <p className="rounded bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-700">
              {addError}
            </p>
          )}
          <div className="space-y-2">
            <TranslitInput
              label="हिन्दी नाम"
              required
              offlineDirect
              value={newCityHi}
              onChange={setNewCityHi}
              placeholder="उदा. सोपुर / नर्मदा"
              inputClassName="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm font-semibold text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                English Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={newCityEn}
                onChange={(e) => setNewCityEn(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveNewCity();
                  } else if (e.key === 'Escape') {
                    setAddFormOpen(false);
                  }
                }}
                placeholder="e.g. Sheopur / Sopur"
                className="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm font-semibold text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setAddFormOpen(false)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              रद्द करें
            </button>
            <button
              type="button"
              disabled={savingCity}
              onClick={handleSaveNewCity}
              className="rounded-lg bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#152B47] disabled:opacity-60"
            >
              {savingCity ? 'सेव...' : 'शहर सेव करें'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

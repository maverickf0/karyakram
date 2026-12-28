'use client';

import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { OFFLINE_CITIES } from '@/lib/india-cities';
import type { LocationDTO } from '@/lib/types';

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
  locations: LocationDTO[];
  placeholder?: string;
  className?: string;
}

export function CityAutocomplete({
  value,
  onChangeText,
  onSelect,
  locations,
  placeholder = 'शहर लिखें (उदा. Bhopal / भोपाल / पिपरिया)',
  className = '',
}: CityAutocompleteProps) {
  const [focused, setFocused] = useState(false);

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
        onChange={(e) => onChangeText(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 160)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setFocused(false);
        }}
        placeholder={placeholder}
        className="h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15"
      />

      {focused && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-lg border-2 border-slate-300 bg-white shadow-xl">
          {suggestions.map((c, idx) => (
            <button
              key={`${c.saved ? 's' : 'o'}-${c.existingId ?? idx}-${c.nameEn}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(c);
                setFocused(false);
              }}
              className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-base hover:bg-blue-50 last:border-b-0"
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
          ))}
        </div>
      )}
    </div>
  );
}

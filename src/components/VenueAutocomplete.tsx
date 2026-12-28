'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Building2, Languages, Plus } from 'lucide-react';
import { OfflinePhoneticConnector } from '@/lib/connectors/transliteration';
import type { VenueDTO } from '@/lib/types';

interface VenueAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  locationId: number | '';
  cityName?: string;
  onSelectVenue?: (venue: VenueDTO) => void;
  venues: VenueDTO[];
  onVenueCreated?: (created: VenueDTO) => void;
  label?: string;
  placeholder?: string;
  offlineDirect?: boolean;
  apiBaseUrl?: string;
  hideManageLink?: boolean;
  inputClassName?: string;
  className?: string;
}

export function VenueAutocomplete({
  id,
  value,
  onChange,
  locationId,
  cityName,
  onSelectVenue,
  venues,
  onVenueCreated,
  label = 'स्थान / पता',
  placeholder = 'उदा. मंगल भवन / गार्डन',
  offlineDirect = false,
  apiBaseUrl = '',
  hideManageLink = false,
  inputClassName = '',
  className = '',
}: VenueAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [translitOn, setTranslitOn] = useState(true);
  const [wordSuggestions, setWordSuggestions] = useState<string[]>([]);
  const [lastWord, setLastWord] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offlineEngine = useMemo(() => new OfflinePhoneticConnector(), []);

  // Show only the selected city's saved venues when a city is selected;
  // fallback to matching by cityName if locationId isn't hydrated yet.
  const cityPool = useMemo(() => {
    if (locationId) {
      return venues.filter((v) => v.locationId === Number(locationId));
    }
    const cleanCity = (cityName || '').trim().toLowerCase();
    if (cleanCity) {
      const byName = venues.filter(
        (v) => (v.locationNameHi || '').trim().toLowerCase() === cleanCity
      );
      if (byName.length > 0) return byName;
    }
    return venues;
  }, [venues, locationId, cityName]);

  const matchedVenues = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return cityPool;
    const words = q.split(/\s+/).filter(Boolean);
    return cityPool.filter((v) => {
      const hay = `${v.nameHi} ${v.nameEn} ${v.nameHinglish} ${v.locationNameHi || ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [cityPool, value]);

  const exactExistsInCity = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return cityPool.some(
      (v) =>
        v.id > 0 &&
        (v.nameHi.trim().toLowerCase() === q ||
          (v.nameEn && v.nameEn.trim().toLowerCase() === q))
    );
  }, [cityPool, value]);

  const showAddOption = Boolean(value.trim().length >= 2 && !exactExistsInCity);
  const totalOptions = matchedVenues.length + (showAddOption ? 1 : 0);

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, open, locationId]);

  useEffect(() => {
    if (!open || activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-venue-idx="${activeIndex}"]`);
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
          const data = await res.json();
          if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
            setWordSuggestions(data.suggestions);
            return;
          }
        }
      } catch {
        // Fallback offline
      }
      setWordSuggestions(await offlineEngine.transliterateWord(tail, 'hi'));
    }, offlineDirect ? 60 : 90);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [value, open, translitOn, offlineDirect, offlineEngine]);

  const showFlash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2500);
  };

  const applyWord = (hindiWord: string) => {
    if (!lastWord) return;
    const idx = value.lastIndexOf(lastWord);
    const next = idx >= 0 ? value.slice(0, idx) + hindiWord + ' ' : `${value}${hindiWord} `;
    onChange(next);
    setWordSuggestions([]);
  };

  const applyVenue = (v: VenueDTO) => {
    onChange(v.nameHi);
    onSelectVenue?.(v);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleSaveVenue = async () => {
    const clean = value.trim();
    if (!clean) return;
    if (!locationId) {
      showFlash('पहले शहर / कस्बा चुनें');
      return;
    }
    setSaving(true);
    const base = apiBaseUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/venues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationId: Number(locationId),
          nameHi: clean,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.item?.id) {
        showFlash(data.error || 'स्थान सेव नहीं हो पाया');
        return;
      }
      const created = data.item as VenueDTO;
      onVenueCreated?.(created);
      onChange(created.nameHi);
      setOpen(false);
      setActiveIndex(-1);
      showFlash('✓ स्थान सेव हो गया');
    } catch {
      if (offlineDirect) {
        const localCreated: VenueDTO = {
          id: Date.now(),
          locationId: Number(locationId),
          locationNameHi: cityName,
          nameHi: clean,
          nameEn: '',
          nameHinglish: clean,
          createdAt: new Date().toISOString(),
        };
        onVenueCreated?.(localCreated);
        onChange(clean);
        setOpen(false);
        setActiveIndex(-1);
        showFlash('✓ फ़ोन में सेव हो गया (सिंक पर PC पर जाएगा)');
      } else {
        showFlash('सर्वर से संपर्क नहीं हो पाया');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div className="mb-1.5 flex h-8 items-center justify-between gap-2">
        <label htmlFor={id} className="truncate text-sm font-semibold text-slate-700">
          {label}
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

      <input
        id={id}
        type="text"
        autoComplete="off"
        value={value}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => { setOpen(false); setActiveIndex(-1); }, 180)}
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
            if (activeIndex < matchedVenues.length) {
              applyVenue(matchedVenues[activeIndex]);
            } else if (showAddOption && !saving) {
              handleSaveVenue();
            }
          } else if (e.key === 'Escape' || e.key === 'Tab') {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        placeholder={placeholder}
        className={
          inputClassName ||
          'h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50/60 px-3 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/15'
        }
      />

      {feedback && (
        <p className="mt-1 text-xs font-bold text-emerald-700">{feedback}</p>
      )}

      {open && (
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

          {matchedVenues.length > 0 ? (
            <div className="border-b border-slate-100 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-500">
              {locationId && cityName
                ? `${cityName} के स्थान / गार्डन`
                : 'सेव / उपयोग किए गए स्थान व गार्डन'}
            </div>
          ) : (
            !showAddOption && (
              <div className="px-3.5 py-3 text-xs font-medium text-slate-500">
                {locationId && cityName
                  ? `${cityName} में अभी कोई स्थान/गार्डन सेव नहीं है। नाम लिखें और सेव करें, या नीचे सूची से जोड़ें।`
                  : 'पहले शहर चुनें — या सीधे स्थान / गार्डन का नाम लिखें।'}
              </div>
            )
          )}

          {matchedVenues.map((v, idx) => {
            const isActive = activeIndex === idx;
            return (
              <button
                key={`${v.id}-${v.locationId}`}
                type="button"
                role="option"
                data-venue-idx={idx}
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyVenue(v);
                }}
                className={`flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-[15px] transition-colors last:border-b-0 ${
                  isActive
                    ? 'border-l-4 border-l-[#1E3A5F] bg-blue-100 pl-2.5 text-[#0F2642]'
                    : 'hover:bg-blue-50'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 font-bold text-slate-900">
                  <Building2 className="h-4 w-4 shrink-0 text-[#1E3A5F]" />
                  <span className="truncate">{v.nameHi}</span>
                </span>
                {!locationId && v.locationNameHi ? (
                  <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                    {v.locationNameHi}
                  </span>
                ) : v.id > 0 ? (
                  <span className="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    सेव
                  </span>
                ) : (
                  <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                    पिछला
                  </span>
                )}
              </button>
            );
          })}

          {showAddOption && (
            <button
              type="button"
              role="option"
              data-venue-idx={matchedVenues.length}
              aria-selected={activeIndex === matchedVenues.length}
              disabled={saving}
              onMouseEnter={() => setActiveIndex(matchedVenues.length)}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSaveVenue();
              }}
              className={`flex w-full items-center gap-2 border-t border-slate-200 px-3.5 py-2.5 text-left text-sm font-bold text-emerald-900 transition-colors ${
                activeIndex === matchedVenues.length
                  ? 'border-l-4 border-l-emerald-700 bg-emerald-200 pl-2.5'
                  : 'bg-emerald-50 hover:bg-emerald-100'
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>
                {saving
                  ? 'सेव हो रहा है...'
                  : locationId
                    ? `"${value.trim()}" को ${cityName || 'इस शहर'} के लिए सेव करें`
                    : `"${value.trim()}" सेव करें (पहले शहर चुनें)`}
              </span>
            </button>
          )}

          <div className="sticky bottom-0 flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-500">
            <span>↑↓ चुनें • Enter</span>
            {!hideManageLink && (
              <Link
                href="/locations#venues"
                onMouseDown={(e) => e.stopPropagation()}
                className="font-bold text-[#1E3A5F] hover:underline"
              >
                स्थान सूची / हटाएँ →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

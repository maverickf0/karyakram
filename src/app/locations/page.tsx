'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { TranslitInput } from '@/components/TranslitInput';
import type { LocationDTO, LocationType, VenueDTO } from '@/lib/types';

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [venues, setVenues] = useState<VenueDTO[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<number | null>(null);
  const [searchCity, setSearchCity] = useState('');
  const [toast, setToast] = useState('');

  // Add City inline panel
  const [showAddCity, setShowAddCity] = useState(false);
  const [nameHi, setNameHi] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [type, setType] = useState<LocationType>('town');
  const [parentId, setParentId] = useState('');
  const [aliasesInput, setAliasesInput] = useState('');
  const [sortOrder, setSortOrder] = useState('50');
  const [showCityAdvanced, setShowCityAdvanced] = useState(false);

  // Edit Selected City inline panel
  const [editingCity, setEditingCity] = useState(false);
  const [editHi, setEditHi] = useState('');
  const [editEn, setEditEn] = useState('');
  const [editType, setEditType] = useState<LocationType>('town');
  const [editParentId, setEditParentId] = useState('');
  const [editAliases, setEditAliases] = useState('');
  const [editOrder, setEditOrder] = useState('100');

  // Add Venue / Garden form (always visible for the selected city)
  const [venueNameHi, setVenueNameHi] = useState('');
  const [venueNameEn, setVenueNameEn] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const loadAll = useCallback(async () => {
    const [locRes, venueRes] = await Promise.all([
      fetch('/api/locations', { cache: 'no-store' }),
      fetch('/api/venues?includeHistory=0', { cache: 'no-store' }),
    ]);
    if (locRes.ok) {
      const ld = await locRes.json();
      const items: LocationDTO[] = ld.items || [];
      setLocations(items);
      setSelectedCityId((prev) => {
        if (prev && items.some((l) => l.id === prev)) return prev;
        return items[0]?.id ?? null;
      });
    }
    if (venueRes.ok) {
      const vd = await venueRes.json();
      setVenues(vd.items || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const locById = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations]);
  const topCities = useMemo(() => locations.filter((l) => !l.parentId), [locations]);

  const venueCountByCity = useMemo(() => {
    const map = new Map<number, number>();
    for (const v of venues) {
      map.set(v.locationId, (map.get(v.locationId) ?? 0) + 1);
    }
    return map;
  }, [venues]);

  const filteredCities = useMemo(() => {
    const q = searchCity.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (loc) =>
        loc.nameHi.toLowerCase().includes(q) ||
        loc.nameEn.toLowerCase().includes(q) ||
        loc.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [locations, searchCity]);

  const selectedCity = selectedCityId ? locById.get(selectedCityId) ?? null : null;

  const selectedCityVenues = useMemo(() => {
    if (!selectedCityId) return [];
    return venues.filter((v) => v.locationId === selectedCityId);
  }, [venues, selectedCityId]);

  const openCityEditor = (loc: LocationDTO) => {
    setEditHi(loc.nameHi);
    setEditEn(loc.nameEn);
    setEditType(loc.type);
    setEditParentId(loc.parentId ? String(loc.parentId) : '');
    setEditAliases(loc.aliases.join(', '));
    setEditOrder(String(loc.sortOrder));
    setEditingCity(true);
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const hi = nameHi.trim();
    const en = nameEn.trim();
    if (!hi || !en) {
      showToast('कृपया हिन्दी और English दोनों नाम भरें');
      return;
    }
    const aliases = aliasesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nameHi: hi,
        nameEn: en,
        type,
        parentId: parentId ? Number(parentId) : null,
        aliases,
        sortOrder: Number(sortOrder) || 100,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setNameHi('');
      setNameEn('');
      setAliasesInput('');
      setParentId('');
      setShowAddCity(false);
      setShowCityAdvanced(false);
      if (d.item?.id) setSelectedCityId(d.item.id);
      setEditingCity(false);
      showToast('✓ नया शहर जुड़ गया');
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || 'शहर सेव नहीं हो पाया');
    }
  };

  const handleSaveCityEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCity) return;
    const hi = editHi.trim();
    const en = editEn.trim();
    if (!hi || !en) {
      showToast('हिन्दी और English दोनों नाम ज़रूरी हैं');
      return;
    }
    const aliases = editAliases
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/locations/${selectedCity.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nameHi: hi,
        nameEn: en,
        type: editType,
        parentId: editParentId ? Number(editParentId) : null,
        aliases,
        sortOrder: Number(editOrder) || 100,
      }),
    });
    if (res.ok) {
      setEditingCity(false);
      showToast('✓ शहर की जानकारी अपडेट हो गई');
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || 'अपडेट नहीं हो पाया');
    }
  };

  const handleDeleteCity = async (loc: LocationDTO) => {
    if (!confirm(`"${loc.nameHi} (${loc.nameEn})" को सूची से हटाएँ?`)) return;
    const res = await fetch(`/api/locations/${loc.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || 'हटा नहीं सके — इस शहर में कार्यक्रम जुड़े हैं');
      return;
    }
    setEditingCity(false);
    if (selectedCityId === loc.id) setSelectedCityId(null);
    showToast('शहर हटा दिया गया');
    loadAll();
  };

  const handleSaveVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCity) {
      showToast('पहले बाईं तरफ से कोई शहर चुनें');
      return;
    }
    if (!venueNameHi.trim()) {
      showToast('गार्डन / स्थान का नाम लिखें');
      return;
    }
    const res = await fetch('/api/venues', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId: selectedCity.id,
        nameHi: venueNameHi.trim(),
        nameEn: venueNameEn.trim(),
      }),
    });
    if (res.ok) {
      setVenueNameHi('');
      setVenueNameEn('');
      showToast(`✓ ${selectedCity.nameHi} में जुड़ गया`);
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || 'स्थान सेव नहीं हो पाया');
    }
  };

  const handleUpdateVenue = async (v: VenueDTO, patch: { nameHi?: string; nameEn?: string }) => {
    const nextHi = (patch.nameHi ?? v.nameHi).trim();
    const nextEn = (patch.nameEn ?? v.nameEn).trim();
    if (!nextHi) return;
    if (nextHi === v.nameHi && nextEn === v.nameEn) return;
    const res = await fetch(`/api/venues/${v.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nameHi: nextHi, nameEn: nextEn }),
    });
    if (res.ok) {
      showToast('स्थान अपडेट हो गया');
      loadAll();
    }
  };

  const handleDeleteVenue = async (v: VenueDTO) => {
    if (!confirm(`"${v.nameHi}" को इस शहर से हटाएँ?`)) return;
    const res = await fetch(`/api/venues/${v.id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('स्थान हटा दिया गया');
      loadAll();
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-5 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Simple Clear Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/settings"
            className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-[#1E3A5F]"
          >
            <ArrowLeft className="h-4 w-4" />
            सेटिंग्स पर वापस जाएँ
          </Link>
          <h1 className="text-2xl font-bold text-[#1E3A5F]">शहर और गार्डन / स्थान सूची</h1>
          <p className="text-base text-slate-600">
            <strong>1.</strong> बाईं तरफ से शहर चुनें &nbsp;•&nbsp; <strong>2.</strong> दाईं तरफ उस शहर के गार्डन, भवन या मंदिर जोड़ें।
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAddCity((v) => !v);
            setShowCityAdvanced(false);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white shadow-sm hover:bg-[#152B47]"
        >
          {showAddCity ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          {showAddCity ? 'बंद करें' : 'नया शहर जोड़ें'}
        </button>
      </div>

      {/* Collapsible Clean Add City Card */}
      {showAddCity && (
        <form
          onSubmit={handleAddLocation}
          className="space-y-3 rounded-2xl border-2 border-[#1E3A5F] bg-white p-5 shadow-md"
        >
          <h2 className="text-lg font-bold text-[#1E3A5F]">नया शहर / कस्बा जोड़ें</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <TranslitInput
              label="हिन्दी नाम"
              required
              offlineDirect
              placeholder="उदा. श्योपुर / सोपुर"
              value={nameHi}
              onChange={setNameHi}
              inputClassName="h-[46px] w-full rounded-lg border-2 border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
            <div>
              <div className="mb-1.5 flex h-8 items-center">
                <label className="text-sm font-semibold text-slate-700">
                  English Name <span className="text-red-600">*</span>
                </label>
              </div>
              <input
                required
                placeholder="e.g. Sheopur / Sopur"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="h-[46px] w-full rounded-lg border-2 border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-6 text-base font-bold text-white hover:bg-[#152B47]"
            >
              <Plus className="h-5 w-5" /> शहर सेव करें
            </button>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowCityAdvanced((v) => !v)}
              className="text-sm font-semibold text-[#1E3A5F] hover:underline"
            >
              {showCityAdvanced ? '− कम विकल्प' : '+ और विकल्प (उपनाम / समूह / क्रम)'}
            </button>
            {showCityAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">प्रकार</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as LocationType)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="city">शहर (City)</option>
                    <option value="town">कस्बा (Town)</option>
                    <option value="tehsil">तहसील (Tehsil)</option>
                    <option value="village">ग्राम (Village)</option>
                    <option value="ward">वार्ड (Ward)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">किस शहर के अंदर?</label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="">मुख्य शहर</option>
                    {topCities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nameHi}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">अन्य नाम (Aliases)</label>
                  <input
                    placeholder="उदा. Babai, Barbi"
                    value={aliasesInput}
                    onChange={(e) => setAliasesInput(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">क्रम (Sort Order)</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            )}
          </div>
        </form>
      )}

      {/* Master-Detail Two-Column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN: Cities List */}
        <section className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-sm lg:col-span-4">
          <div className="border-b border-slate-200 bg-slate-50 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                शहर / कस्बे ({locations.length})
              </h2>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                placeholder="शहर खोजें..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm font-medium focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-[560px] divide-y divide-slate-100 overflow-y-auto">
            {filteredCities.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">कोई शहर नहीं मिला।</p>
            ) : (
              filteredCities.map((loc) => {
                const isSelected = loc.id === selectedCityId;
                const count = venueCountByCity.get(loc.id) ?? 0;
                const parentName = loc.parentId ? locById.get(loc.parentId)?.nameHi : '';
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setSelectedCityId(loc.id);
                      setEditingCity(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition ${
                      isSelected
                        ? 'border-l-4 border-l-[#1E3A5F] bg-[#1E3A5F]/10 text-[#1E3A5F]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <MapPin
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-[#1E3A5F]' : 'text-[#D97706]'
                          }`}
                        />
                        <span className="truncate text-base font-bold text-slate-900">
                          {loc.nameHi}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate pl-6 text-xs font-medium text-slate-500">
                        {loc.nameEn}
                        {parentName ? ` • ${parentName}` : ''}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {count > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            isSelected
                              ? 'bg-[#1E3A5F] text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                      <ChevronRight
                        className={`h-4 w-4 ${
                          isSelected ? 'text-[#1E3A5F]' : 'text-slate-300'
                        }`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Selected City Details & Saved Gardens / Venues */}
        <section
          id="venues"
          className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-sm lg:col-span-8"
        >
          {!selectedCity ? (
            <div className="flex h-full min-h-[300px] items-center justify-center p-8 text-center text-base font-medium text-slate-500">
              बाईं तरफ से कोई शहर चुनें या &quot;नया शहर जोड़ें&quot; पर क्लिक करें।
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {/* Selected City Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold text-[#1E3A5F]">
                      {selectedCity.nameHi}
                      <span className="ml-2 text-base font-medium text-slate-500">
                        ({selectedCity.nameEn})
                      </span>
                    </h2>
                    <p className="text-xs font-semibold text-slate-500">
                      {selectedCityVenues.length} सेव किए गए गार्डन / भवन / स्थान
                      {selectedCity.aliases.length > 0
                        ? ` • उपनाम: ${selectedCity.aliases.join(', ')}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      editingCity ? setEditingCity(false) : openCityEditor(selectedCity)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {editingCity ? 'बंद करें' : 'शहर बदलें'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCity(selectedCity)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    हटाएँ
                  </button>
                </div>
              </div>

              {/* Optional Edit Selected City Panel */}
              {editingCity && (
                <form onSubmit={handleSaveCityEdit} className="space-y-3 bg-blue-50/50 p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <TranslitInput
                      label="हिन्दी नाम"
                      required
                      offlineDirect
                      value={editHi}
                      onChange={setEditHi}
                      inputClassName="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold focus:border-[#1E3A5F] focus:outline-none"
                    />
                    <div>
                      <div className="mb-1.5 flex h-8 items-center">
                        <label className="text-sm font-semibold text-slate-700">
                          English Name <span className="text-red-600">*</span>
                        </label>
                      </div>
                      <input
                        required
                        value={editEn}
                        onChange={(e) => setEditEn(e.target.value)}
                        className="h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold focus:border-[#1E3A5F] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">प्रकार</label>
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as LocationType)}
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm"
                      >
                        <option value="city">शहर</option>
                        <option value="town">कस्बा</option>
                        <option value="tehsil">तहसील</option>
                        <option value="village">ग्राम</option>
                        <option value="ward">वार्ड</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">मुख्य शहर</label>
                      <select
                        value={editParentId}
                        onChange={(e) => setEditParentId(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm"
                      >
                        <option value="">कोई नहीं</option>
                        {topCities
                          .filter((c) => c.id !== selectedCity.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nameHi}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">उपनाम (कॉमा से)</label>
                      <input
                        value={editAliases}
                        onChange={(e) => setEditAliases(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">क्रम</label>
                      <input
                        type="number"
                        value={editOrder}
                        onChange={(e) => setEditOrder(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingCity(false)}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-sm font-bold text-slate-600"
                    >
                      रद्द करें
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1E3A5F] px-5 py-1.5 text-sm font-bold text-white hover:bg-[#152B47]"
                    >
                      बदलाव सेव करें
                    </button>
                  </div>
                </form>
              )}

              {/* Add Venue / Garden Form for the Selected City */}
              <form onSubmit={handleSaveVenue} className="space-y-2 p-5">
                <p className="text-sm font-bold text-slate-800">
                  {selectedCity.nameHi} में नया गार्डन / भवन / मंदिर जोड़ें
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <TranslitInput
                    label="गार्डन / स्थान (हिन्दी)"
                    required
                    offlineDirect
                    placeholder="उदा. मंगलदीप गार्डन"
                    value={venueNameHi}
                    onChange={setVenueNameHi}
                    inputClassName="h-[46px] w-full rounded-lg border-2 border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
                  />
                  <div>
                    <div className="mb-1.5 flex h-8 items-center">
                      <label className="text-sm font-semibold text-slate-700">
                        English Name (वैकल्पिक)
                      </label>
                    </div>
                    <input
                      placeholder="e.g. Mangaldeep Garden"
                      value={venueNameEn}
                      onChange={(e) => setVenueNameEn(e.target.value)}
                      className="h-[46px] w-full rounded-lg border-2 border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-[46px] items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-6 text-base font-bold text-white hover:bg-[#152B47]"
                  >
                    <Plus className="h-5 w-5" /> जोड़ें
                  </button>
                </div>
              </form>

              {/* Saved Venues List for the Selected City */}
              <div className="p-5">
                {selectedCityVenues.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
                    <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                    <p className="text-base font-bold text-slate-700">
                      {selectedCity.nameHi} में अभी कोई गार्डन / स्थान सेव नहीं है
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      ऊपर नाम लिखकर &quot;+ जोड़ें&quot; दबाएँ — फिर नया कार्यक्रम बनाते समय यह अपने आप सुझाव में दिखेगा।
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      सेव किए गए स्थान (बदलने के लिए सीधे नाम पर क्लिक करें)
                    </p>
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                      {selectedCityVenues.map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center gap-2 px-3 py-2.5 hover:bg-slate-50"
                        >
                          <Building2 className="h-4 w-4 shrink-0 text-[#1E3A5F]" />
                          <input
                            type="text"
                            defaultValue={v.nameHi}
                            onBlur={(e) => handleUpdateVenue(v, { nameHi: e.target.value })}
                            className="min-w-[180px] flex-1 rounded-md border border-transparent px-2 py-1 text-base font-bold text-slate-900 hover:border-slate-300 focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
                          />
                          <input
                            type="text"
                            defaultValue={v.nameEn}
                            placeholder="English Name"
                            onBlur={(e) => handleUpdateVenue(v, { nameEn: e.target.value })}
                            className="min-w-[160px] flex-1 rounded-md border border-transparent px-2 py-1 text-sm text-slate-600 hover:border-slate-300 focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            title="स्थान हटाएँ"
                            onClick={() => handleDeleteVenue(v)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

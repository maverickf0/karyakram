'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Route, Save, Trash2 } from 'lucide-react';
import type { DistanceDTO, LocationDTO, LocationType } from '@/lib/types';

export default function LocationsPage() {
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [distances, setDistances] = useState<DistanceDTO[]>([]);
  const [toast, setToast] = useState('');

  // New location form
  const [nameHi, setNameHi] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [type, setType] = useState<LocationType>('city');
  const [parentId, setParentId] = useState('');
  const [aliasesInput, setAliasesInput] = useState('');
  const [sortOrder, setSortOrder] = useState('50');
  const [showExtraFields, setShowExtraFields] = useState(false);

  // New manual distance form
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [km, setKm] = useState('');
  const [minutes, setMinutes] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const loadAll = useCallback(async () => {
    const [locRes, distRes] = await Promise.all([
      fetch('/api/locations', { cache: 'no-store' }),
      fetch('/api/distances', { cache: 'no-store' }),
    ]);
    if (locRes.ok) {
      const ld = await locRes.json();
      setLocations(ld.items || []);
    }
    if (distRes.ok) {
      const dd = await distRes.json();
      setDistances(dd.items || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const topCities = locations.filter((l) => !l.parentId);
  const locById = new Map(locations.map((l) => [l.id, l]));

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const hi = nameHi.trim();
    if (!hi) return;
    const en = nameEn.trim() || hi;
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
      setNameHi('');
      setNameEn('');
      setAliasesInput('');
      showToast('शहर जुड़ गया / Added');
      loadAll();
    }
  };

  const handleUpdateAliases = async (loc: LocationDTO, newAliases: string) => {
    const aliases = newAliases
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch(`/api/locations/${loc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aliases }),
    });
    if (res.ok) {
      showToast('उपनाम अपडेट हो गए');
      loadAll();
    }
  };

  const handleUpdateOrder = async (loc: LocationDTO, orderVal: number) => {
    const res = await fetch(`/api/locations/${loc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sortOrder: orderVal }),
    });
    if (res.ok) loadAll();
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const d = await res.json();
      showToast(d.error || 'हटा नहीं सके');
      return;
    }
    showToast('हटा दिया गया');
    loadAll();
  };

  const handleSaveDistance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromId || !toId || !km) return;
    const res = await fetch('/api/distances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromLocationId: Number(fromId),
        toLocationId: Number(toId),
        distanceKm: Number(km),
        durationMin: minutes ? Number(minutes) : null,
      }),
    });
    if (res.ok) {
      setKm('');
      setMinutes('');
      showToast('दूरी सेव हो गई');
      loadAll();
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-[#1E3A5F]">स्थान, उपनाम एवं दूरी प्रबंधन</h1>
        <p className="text-base text-slate-700">
          पुराने/वैकल्पिक नाम (जैसे <strong>Babai, Barbi, बाबई</strong> → <strong>माखननगर</strong>)
          यहाँ जोड़ें।
        </p>
      </div>

      {/* Add Location Form (Simple by default) */}
      <form
        onSubmit={handleAddLocation}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            required
            placeholder="शहर / कस्बे का नाम लिखें (उदा. पिपरिया)"
            value={nameHi}
            onChange={(e) => setNameHi(e.target.value)}
            className="flex-1 rounded-lg border-2 border-slate-300 px-3.5 py-2.5 text-base font-medium"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white hover:bg-[#152B47]"
          >
            <Plus className="h-5 w-5" /> जोड़ें
          </button>
          <button
            type="button"
            onClick={() => setShowExtraFields((v) => !v)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            {showExtraFields ? 'कम विकल्प' : 'और विकल्प'}
          </button>
        </div>

        {showExtraFields && (
          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-5">
            <input
              placeholder="English Name (वैकल्पिक)"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LocationType)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            >
              <option value="city">शहर (City)</option>
              <option value="town">कस्बा (Town)</option>
              <option value="tehsil">तहसील (Tehsil)</option>
              <option value="village">ग्राम (Village)</option>
              <option value="ward">वार्ड (Ward)</option>
            </select>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            >
              <option value="">मुख्य शहर (Top Level)</option>
              {topCities.map((c) => (
                <option key={c.id} value={c.id}>
                  अंतर्गत: {c.nameHi}
                </option>
              ))}
            </select>
            <input
              placeholder="उपनाम (कॉमा से: Babai, Barbi)"
              value={aliasesInput}
              onChange={(e) => setAliasesInput(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              title="Sort Order"
              placeholder="क्रम (50)"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-center text-sm"
            />
          </div>
        )}
      </form>

      {/* Locations Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left text-base">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-100 text-sm font-bold text-slate-800">
                <th className="w-20 px-3 py-3 text-center">क्रम</th>
                <th className="px-4 py-3">स्थान (HI / EN)</th>
                <th className="px-4 py-3">प्रकार / समूह</th>
                <th className="px-4 py-3">खोज उपनाम (Aliases)</th>
                <th className="w-20 px-3 py-3 text-right">हटाएँ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {locations.map((loc) => (
                <tr key={loc.id} className="hover:bg-slate-50">
                  <td className="px-3 py-3 text-center">
                    <input
                      type="number"
                      defaultValue={loc.sortOrder}
                      onBlur={(e) => handleUpdateOrder(loc, Number(e.target.value) || 100)}
                      className="w-16 rounded border-2 border-slate-200 px-1.5 py-1 text-center text-sm font-bold"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 font-bold text-slate-900">
                      <MapPin className="h-4 w-4 text-[#D97706]" />
                      {loc.nameHi}
                      <span className="font-medium text-slate-600">({loc.nameEn})</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-slate-700">
                    {loc.type}
                    {loc.parentId && locById.get(loc.parentId) && (
                      <span className="ml-1.5 rounded bg-slate-200 px-2 py-0.5 font-semibold">
                        → {locById.get(loc.parentId)!.nameHi}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      defaultValue={loc.aliases.join(', ')}
                      onBlur={(e) => handleUpdateAliases(loc, e.target.value)}
                      className="w-full rounded border-2 border-transparent bg-transparent px-2 py-1 text-sm font-medium text-slate-800 hover:border-slate-300 focus:border-[#1E3A5F] focus:bg-white focus:outline-none"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(loc.id)}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Distance Manager */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Route className="h-5 w-5 text-[#1E3A5F]" />
          <div>
            <h2 className="text-base font-bold text-[#1E3A5F]">मैन्युअल दूरी सूची (Offline)</h2>
            <p className="text-xs text-slate-500">
              भविष्य में OSRM / Google Maps कनेक्टर जोड़ने पर दूरी स्वतः आ जाएगी। अभी यहाँ मैन्युअल कि.मी. सेव कर सकते हैं।
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveDistance} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          <select
            required
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          >
            <option value="">कहाँ से (From)</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.nameHi}</option>
            ))}
          </select>
          <select
            required
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          >
            <option value="">कहाँ तक (To)</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.nameHi}</option>
            ))}
          </select>
          <input
            required
            type="number"
            step="0.5"
            placeholder="कि.मी. (km)"
            value={km}
            onChange={(e) => setKm(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="समय (मिनट, Optional)"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-2 text-sm font-semibold text-white hover:bg-[#152B47]"
          >
            <Save className="h-4 w-4" /> सेव करें
          </button>
        </form>

        {distances.length > 0 && (
          <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2 lg:grid-cols-3">
            {distances.map((d) => {
              const from = locById.get(d.fromLocationId);
              const to = locById.get(d.toLocationId);
              return (
                <div
                  key={`${d.fromLocationId}-${d.toLocationId}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-800">
                    {from?.nameHi ?? d.fromLocationId} ↔ {to?.nameHi ?? d.toLocationId}
                  </span>
                  <span className="font-bold text-[#1E3A5F]">
                    {d.distanceKm} km {d.durationMin ? `· ${d.durationMin} min` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

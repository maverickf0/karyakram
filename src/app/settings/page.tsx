'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import type { LocationDTO, ProgramTypeDTO } from '@/lib/types';
import type { DesktopUpdateStatus } from '@/types/electron';

interface ConnectorEntry {
  id: string;
  label: string;
  description: string;
  requiresNetwork: boolean;
  isPaid: boolean;
  configured: boolean;
}

interface ConnectorSummary {
  translation: ConnectorEntry[];
  transliteration: ConnectorEntry[];
  distance: ConnectorEntry[];
}

export default function SettingsPage() {
  const { settings, updateSettings } = useApp();
  const [locations, setLocations] = useState<LocationDTO[]>([]);
  const [programTypes, setProgramTypes] = useState<ProgramTypeDTO[]>([]);
  const [newOptHi, setNewOptHi] = useState('');
  const [newOptEn, setNewOptEn] = useState('');
  const [newOptHinglish, setNewOptHinglish] = useState('');
  const [connectors, setConnectors] = useState<ConnectorSummary | null>(null);
  const [toast, setToast] = useState('');
  const [importing, setImporting] = useState(false);
  const [appVersion, setAppVersion] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<DesktopUpdateStatus>({ state: 'idle' });

  const [highlightHi, setHighlightHi] = useState(settings.highlightLabelHi);
  const [highlightEn, setHighlightEn] = useState(settings.highlightLabelEn);
  const [baseLocationId, setBaseLocationId] = useState<string>(
    settings.baseLocationId ? String(settings.baseLocationId) : ''
  );
  const [distanceConnector, setDistanceConnector] = useState(settings.distanceConnector);

  const [customHeaderEnabled, setCustomHeaderEnabled] = useState(settings.customHeaderEnabled);
  const [customTitleHi, setCustomTitleHi] = useState(settings.customHeaderTitleHi);
  const [customTitleEn, setCustomTitleEn] = useState(settings.customHeaderTitleEn);
  const [customSubHi, setCustomSubHi] = useState(settings.customHeaderSubtitleHi);
  const [customFooter, setCustomFooter] = useState(settings.customFooterText);

  useEffect(() => {
    setHighlightHi(settings.highlightLabelHi);
    setHighlightEn(settings.highlightLabelEn);
    setBaseLocationId(settings.baseLocationId ? String(settings.baseLocationId) : '');
    setDistanceConnector(settings.distanceConnector);
    setCustomHeaderEnabled(settings.customHeaderEnabled);
    setCustomTitleHi(settings.customHeaderTitleHi);
    setCustomTitleEn(settings.customHeaderTitleEn);
    setCustomSubHi(settings.customHeaderSubtitleHi);
    setCustomFooter(settings.customFooterText);
  }, [settings]);

  useEffect(() => {
    Promise.all([
      fetch('/api/locations').then((r) => r.json()),
      fetch('/api/settings').then((r) => r.json()),
      fetch('/api/program-types').then((r) => r.json()),
    ]).then(([locData, setData, typeData]) => {
      setLocations(locData.items || []);
      setConnectors(setData.connectors || null);
      setProgramTypes(typeData.items || []);
    });

    const bridge = typeof window !== 'undefined' ? window.karyakramDesktop : undefined;
    if (bridge) {
      bridge.getVersion().then(setAppVersion).catch(() => {});
      return bridge.onUpdateStatus(setUpdateStatus);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      highlightLabelHi: highlightHi.trim() || 'चिन्हित',
      highlightLabelEn: highlightEn.trim() || 'Highlighted',
      baseLocationId: baseLocationId ? Number(baseLocationId) : null,
      distanceConnector,
      customHeaderEnabled,
      customHeaderTitleHi: customTitleHi.trim(),
      customHeaderTitleEn: customTitleEn.trim(),
      customHeaderSubtitleHi: customSubHi.trim(),
      customFooterText: customFooter.trim(),
    });
    showToast('सेटिंग्स सेव हो गईं / Settings saved');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/import/excel', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        showToast(`${data.importedCount} कार्यक्रम इंपोर्ट हो गए (पिछला बैकअप सुरक्षित)`);
      } else {
        showToast(data.error || 'Import failed');
      }
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-[#1E3A5F]">सेटिंग्स, हेडर एवं कनेक्टर्स</h1>
        <p className="text-base text-slate-700">
          कस्टम प्रिंट हेडर, हाइलाइट नाम, दूरी इंजन, Excel इंपोर्ट एवं भविष्य के प्लगइन।
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* General & Highlight Settings */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">सामान्य सेटिंग्स</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-800">
                पीले हाइलाइट का नाम (Hindi)
              </label>
              <input
                value={highlightHi}
                onChange={(e) => setHighlightHi(e.target.value)}
                placeholder="जैसे: चिन्हित / महत्वपूर्ण / पुष्टि"
                className="w-full rounded-lg border-2 border-slate-300 px-3.5 py-2.5 text-base font-medium"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-800">
                Yellow Highlight Label (English)
              </label>
              <input
                value={highlightEn}
                onChange={(e) => setHighlightEn(e.target.value)}
                placeholder="e.g. Highlighted / Priority / Confirmed"
                className="w-full rounded-lg border-2 border-slate-300 px-3.5 py-2.5 text-base font-medium"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-800">
                दूरी के लिए डिफ़ॉल्ट प्रारंभिक स्थान
              </label>
              <select
                value={baseLocationId}
                onChange={(e) => setBaseLocationId(e.target.value)}
                className="w-full rounded-lg border-2 border-slate-300 px-3.5 py-2.5 text-base font-medium"
              >
                <option value="">— कोई नहीं —</option>
                {locations
                  .filter((l) => !l.parentId)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nameHi} ({l.nameEn})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-800">
                दूरी गणना मोड (Offline)
              </label>
              <select
                value={distanceConnector}
                onChange={(e) =>
                  setDistanceConnector(e.target.value as 'manual' | 'haversine')
                }
                className="w-full rounded-lg border-2 border-slate-300 px-3.5 py-2.5 text-base font-medium"
              >
                <option value="manual">Manual Distances Only (सटीक)</option>
                <option value="haversine">Manual + Offline Approx. Estimate (Haversine)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Optional Custom Print Header (OFF by default) */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                कस्टम प्रिंट हेडर (Optional / भविष्य के लिए)
              </h2>
              <p className="text-xs text-slate-500">
                बंद रहने पर प्रिंट में सामान्य &quot;कार्यक्रम सूची&quot; शीर्षक ही छपता है।
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#1E3A5F]">
              <input
                type="checkbox"
                checked={customHeaderEnabled}
                onChange={(e) => setCustomHeaderEnabled(e.target.checked)}
                className="h-4 w-4 rounded accent-[#1E3A5F]"
              />
              चालू करें
            </label>
          </div>

          {customHeaderEnabled && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
              <input
                value={customTitleHi}
                onChange={(e) => setCustomTitleHi(e.target.value)}
                placeholder="कस्टम शीर्षक (हिन्दी)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={customTitleEn}
                onChange={(e) => setCustomTitleEn(e.target.value)}
                placeholder="Custom Title (English)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={customSubHi}
                onChange={(e) => setCustomSubHi(e.target.value)}
                placeholder="उप-शीर्षक / पता (Optional)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={customFooter}
                onChange={(e) => setCustomFooter(e.target.value)}
                placeholder="फ़ुटर टेक्स्ट (Optional)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-[#152B47]"
          >
            <Save className="h-4 w-4" /> सेटिंग्स सेव करें
          </button>
        </div>
      </form>

      {/* Desktop App Auto-Update Status */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              डेस्कटॉप ऐप अपडेट (GitHub Releases Auto-Update)
            </h2>
            <p className="text-xs text-slate-600">
              {appVersion
                ? `वर्तमान वर्शन: v${appVersion} — GitHub पर नया रिलीज़ आते ही ऐप अपने आप अपडेट दिखाता है।`
                : 'यह सुविधा पैक किए गए Desktop App (.exe) में सक्रिय रहती है।'}
            </p>
          </div>
          {appVersion && (
            <button
              type="button"
              disabled={updateStatus.state === 'checking' || updateStatus.state === 'downloading'}
              onClick={() => window.karyakramDesktop?.checkForUpdates()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-sm font-bold text-white hover:bg-[#152B47] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${updateStatus.state === 'checking' ? 'animate-spin' : ''}`}
              />
              {updateStatus.state === 'checking' ? 'जांचा जा रहा है...' : 'अपडेट जांचें'}
            </button>
          )}
        </div>
        {appVersion && updateStatus.state !== 'idle' && (
          <p className="text-sm font-semibold text-slate-700">
            {updateStatus.state === 'not-available' && '✓ आपका ऐप नवीनतम वर्शन पर है।'}
            {updateStatus.state === 'available' && `नया अपडेट v${updateStatus.version} उपलब्ध है — ऊपर दिए गए बैनर से डाउनलोड करें।`}
            {updateStatus.state === 'downloading' && `डाउनलोड हो रहा है: ${updateStatus.percent}%`}
            {updateStatus.state === 'downloaded' && `✓ v${updateStatus.version} तैयार है — रीस्टार्ट करके इंस्टॉल करें।`}
            {updateStatus.state === 'offline' && 'ऑफलाइन होने के कारण अपडेट जांचा नहीं जा सका।'}
            {updateStatus.state === 'error' && `अपडेट त्रुटि: ${updateStatus.message}`}
          </p>
        )}
      </section>

      {/* Reusable Program Title Suggestions Manager */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            कार्यक्रम सुझाव सूची (Editable Title Options)
          </h2>
          <p className="text-xs text-slate-600">
            यहाँ जोड़े गए विकल्प &quot;कार्यक्रम का नाम&quot; लिखते ही स्वतः खुलेंगे (जैसे <strong>shaadi</strong> लिखने पर <strong>लड़के की शादी / लड़की की शादी</strong>)।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            value={newOptHi}
            onChange={(e) => setNewOptHi(e.target.value)}
            placeholder="हिन्दी नाम (उदा. गृह प्रवेश)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={newOptEn}
            onChange={(e) => setNewOptEn(e.target.value)}
            placeholder="English (Griha Pravesh)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            value={newOptHinglish}
            onChange={(e) => setNewOptHinglish(e.target.value)}
            placeholder="खोज शब्द (griha pravesh pooja)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              if (!newOptHi.trim()) return;
              const res = await fetch('/api/program-types', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  nameHi: newOptHi.trim(),
                  nameEn: newOptEn.trim(),
                  nameHinglish: newOptHinglish.trim(),
                }),
              });
              if (res.ok) {
                const d = await res.json();
                setProgramTypes((prev) =>
                  prev.some((x) => x.id === d.item.id) ? prev : [...prev, d.item]
                );
                setNewOptHi('');
                setNewOptEn('');
                setNewOptHinglish('');
                showToast('✓ नया सुझाव जुड़ गया');
              }
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1E3A5F] px-3 py-2 text-sm font-bold text-white hover:bg-[#152B47]"
          >
            <Plus className="h-4 w-4" /> जोड़ें
          </button>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {programTypes.map((pt) => (
            <div key={pt.id} className="flex flex-wrap items-center gap-2 p-2.5 text-sm">
              <input
                type="text"
                defaultValue={pt.nameHi}
                onBlur={async (e) => {
                  const val = e.target.value.trim();
                  if (!val || val === pt.nameHi) return;
                  const res = await fetch(`/api/program-types/${pt.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nameHi: val }),
                  });
                  if (res.ok) {
                    setProgramTypes((prev) =>
                      prev.map((x) => (x.id === pt.id ? { ...x, nameHi: val } : x))
                    );
                    showToast('सुझाव अपडेट हो गया');
                  }
                }}
                className="min-w-[180px] flex-1 rounded border border-transparent px-2 py-1 font-bold text-slate-900 hover:border-slate-300 focus:border-[#1E3A5F] focus:outline-none"
              />
              <input
                type="text"
                defaultValue={pt.nameHinglish}
                onBlur={async (e) => {
                  const val = e.target.value.trim();
                  if (val === pt.nameHinglish) return;
                  const res = await fetch(`/api/program-types/${pt.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nameHinglish: val }),
                  });
                  if (res.ok) {
                    setProgramTypes((prev) =>
                      prev.map((x) => (x.id === pt.id ? { ...x, nameHinglish: val } : x))
                    );
                    showToast('खोज शब्द अपडेट हो गया');
                  }
                }}
                placeholder="खोज शब्द"
                className="min-w-[160px] flex-1 rounded border border-transparent px-2 py-1 text-xs text-slate-600 hover:border-slate-300 focus:border-[#1E3A5F] focus:outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/program-types/${pt.id}`, { method: 'DELETE' });
                  setProgramTypes((prev) => prev.filter((x) => x.id !== pt.id));
                  showToast('हटा दिया गया');
                }}
                className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Excel Bulk Import */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Excel इंपोर्ट (.xlsx)</h2>
        <p className="text-xs text-slate-600">
          टेम्प्लेट डाउनलोड करें, डेटा भरें, और एक क्लिक में जोड़ें। इंपोर्ट से पहले वर्तमान सूची का बैकअप स्वतः बन जाता है।
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/import/template"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> टेम्प्लेट डाउनलोड
          </a>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            <Upload className="h-4 w-4" />
            {importing ? 'इंपोर्ट हो रहा है...' : 'Excel अपलोड करें'}
            <input
              type="file"
              accept=".xlsx"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* Pluggable Connectors / Plugins Panel */}
      {connectors && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Plug className="h-5 w-5 text-[#D97706]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                प्लगइन एवं कनेक्टर्स (Future Ready)
              </h2>
              <p className="text-xs text-slate-500">
                अभी सब कुछ फ्री और ऑफलाइन चल रहा है। बाद में केवल API/URL जोड़कर इन्हें सक्रिय किया जा सकता है।
              </p>
            </div>
          </div>

          {(
            [
              ['Translation Connectors', connectors.translation],
              ['Transliteration Connectors', connectors.transliteration],
              ['Distance & Maps Connectors', connectors.distance],
            ] as Array<[string, ConnectorEntry[]]>
          ).map(([groupTitle, list]) => (
            <div key={groupTitle} className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {groupTitle}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {list.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3 text-xs ${
                      c.configured
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{c.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.configured
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {c.configured && <CheckCircle2 className="h-3 w-3" />}
                        {c.configured ? 'Active (Offline)' : 'Plugin Slot'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

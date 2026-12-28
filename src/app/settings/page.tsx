'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '@/components/AppProvider';
import type { ProgramTypeDTO } from '@/lib/types';
import type { DesktopUpdateStatus } from '@/types/electron';

export default function SettingsPage() {
  const { settings, updateSettings } = useApp();
  const [programTypes, setProgramTypes] = useState<ProgramTypeDTO[]>([]);
  const [newOptHi, setNewOptHi] = useState('');
  const [newOptEn, setNewOptEn] = useState('');
  const [newOptHinglish, setNewOptHinglish] = useState('');
  const [toast, setToast] = useState('');
  const [importing, setImporting] = useState(false);
  const [appVersion, setAppVersion] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<DesktopUpdateStatus>({ state: 'idle' });

  const [highlightHi, setHighlightHi] = useState(settings.highlightLabelHi);
  const [highlightEn, setHighlightEn] = useState(settings.highlightLabelEn);

  const [customHeaderEnabled, setCustomHeaderEnabled] = useState(settings.customHeaderEnabled);
  const [customTitleHi, setCustomTitleHi] = useState(settings.customHeaderTitleHi);
  const [customTitleEn, setCustomTitleEn] = useState(settings.customHeaderTitleEn);
  const [customSubHi, setCustomSubHi] = useState(settings.customHeaderSubtitleHi);
  const [customFooter, setCustomFooter] = useState(settings.customFooterText);

  useEffect(() => {
    setHighlightHi(settings.highlightLabelHi);
    setHighlightEn(settings.highlightLabelEn);
    setCustomHeaderEnabled(settings.customHeaderEnabled);
    setCustomTitleHi(settings.customHeaderTitleHi);
    setCustomTitleEn(settings.customHeaderTitleEn);
    setCustomSubHi(settings.customHeaderSubtitleHi);
    setCustomFooter(settings.customFooterText);
  }, [settings]);

  useEffect(() => {
    fetch('/api/program-types')
      .then((r) => r.json())
      .then((typeData) => {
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
        <h1 className="text-2xl font-bold text-[#1E3A5F]">सेटिंग्स</h1>
        <p className="text-base text-slate-700">
          शहर व गार्डन सूची, कार्यक्रम सुझाव, Excel इंपोर्ट और अन्य विकल्प।
        </p>
      </div>

      {/* City / Location Management Shortcut */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1E3A5F]/20 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            शहर एवं प्रमुख स्थान / गार्डन सूची (जोड़ें, बदलें व हटाएँ)
          </h2>
          <p className="text-xs text-slate-600">
            दोनों भाषाओं (हिन्दी + English) में शहर जोड़ें और हर शहर के गार्डन / भवन / मंदिर (जैसे मंगलदीप गार्डन) सेव या डिलीट करें।
          </p>
        </div>
        <Link
          href="/locations"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2 text-sm font-bold text-white hover:bg-[#152B47]"
        >
          <MapPin className="h-4 w-4" />
          स्थान व गार्डन सूची →
        </Link>
      </section>

      {/* Reusable Program Title Suggestions / Types Manager */}
      <section id="program-types" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            कार्यक्रम प्रकार / सुझाव सूची (जोड़ें व हटाएँ)
          </h2>
          <p className="text-xs text-slate-600">
            यही सूची &quot;कार्यक्रम का नाम&quot; लिखते समय खुलती है और &quot;प्रकार (Type)&quot; में भी काम आती है। नीचे से कोई भी नया विकल्प जोड़ें या <strong>हटाएँ</strong> बटन से डिलीट करें।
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
                title="सूची से हटाएँ"
                aria-label={`${pt.nameHi} हटाएँ`}
                onClick={async () => {
                  if (!confirm(`"${pt.nameHi}" को सुझाव सूची से हटाएँ?`)) return;
                  const res = await fetch(`/api/program-types/${pt.id}`, { method: 'DELETE' });
                  if (res.ok) {
                    setProgramTypes((prev) => prev.filter((x) => x.id !== pt.id));
                    showToast('✓ हटा दिया गया');
                  } else {
                    showToast('हटा नहीं सके');
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                हटाएँ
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

      {/* Less-frequently-used settings moved to the bottom */}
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
    </div>
  );
}

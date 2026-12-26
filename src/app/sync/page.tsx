'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
  Wifi,
  XCircle,
} from 'lucide-react';
import { formatShortDate, formatTimestampLocal } from '@/lib/i18n';
import type { MobileNoteDTO, SyncInfoDTO } from '@/lib/types';

export default function SyncHubPage() {
  const [info, setInfo] = useState<SyncInfoDTO | null>(null);
  const [notes, setNotes] = useState<MobileNoteDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [cityOverrides, setCityOverrides] = useState<Record<number, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    try {
      const [infoRes, notesRes] = await Promise.all([
        fetch('/api/sync/info', { cache: 'no-store' }),
        fetch('/api/mobile/notes', { cache: 'no-store' }),
      ]);
      if (infoRes.ok) setInfo(await infoRes.json());
      if (notesRes.ok) {
        const d = await notesRes.json();
        setNotes(d.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 8000); // auto-refresh inbox every 8s when open
    return () => clearInterval(timer);
  }, [loadAll]);

  const regeneratePin = async () => {
    if (!confirm('नया PIN बनाएँ? पुराने फ़ोन में नया QR स्कैन करना होगा।')) return;
    const res = await fetch('/api/sync/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'regenerate_pin' }),
    });
    if (res.ok) {
      setInfo(await res.json());
      showToast('नया 6-अंकीय PIN बन गया');
    }
  };

  const toggleAutoImport = async (next: boolean) => {
    const res = await fetch('/api/sync/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ autoImportMobileNotes: next }),
    });
    if (res.ok) {
      setInfo(await res.json());
      showToast(
        next
          ? 'अब मोबाइल नोट सीधे मुख्य सूची में जुड़ेंगे'
          : 'अब मोबाइल नोट पहले जाँच के लिए यहाँ रुकेंगे'
      );
    }
  };

  const handleNoteAction = async (id: number, action: 'import' | 'dismiss') => {
    const res = await fetch(`/api/mobile/notes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        cityNameHi: action === 'import' ? cityOverrides[id] : undefined,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setNotes(d.items || []);
      showToast(
        action === 'import'
          ? d.createdCityName
            ? `✓ नया शहर "${d.createdCityName}" बना और कार्यक्रम जुड़ गया!`
            : '✓ मुख्य सूची में जोड़ दिया गया'
          : 'हटाया गया'
      );
      loadAll();
    }
  };

  const handleDeleteNote = async (id: number) => {
    const res = await fetch(`/api/mobile/notes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const d = await res.json();
      setNotes(d.items || []);
      showToast('नोट डिलीट हो गया');
    }
  };

  const handleImportAll = async () => {
    const res = await fetch('/api/mobile/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'import_all' }),
    });
    if (res.ok) {
      const d = await res.json();
      setNotes(d.items || []);
      showToast(`✓ ${d.importedCount} नोट मुख्य सूची में जुड़ गए!`);
      loadAll();
    }
  };

  const handleUploadJsonFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !info) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await fetch('/api/mobile/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: info.syncPin,
          deviceLabel: parsed.deviceLabel || 'JSON File',
          notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        }),
      });
      if (res.ok) {
        const d = await res.json();
        showToast(`✓ फ़ाइल से ${d.createdCount} नोट प्राप्त हुए!`);
        loadAll();
      }
    } catch {
      showToast('फ़ाइल पढ़ी नहीं जा सकी');
    } finally {
      e.target.value = '';
    }
  };

  const copyText = (text: string) => {
    navigator.clipboard?.writeText(text);
    showToast('कॉपी हो गया');
  };

  const pendingNotes = notes.filter((n) => n.status === 'pending_review');
  const recentNotes = notes.filter((n) => n.status !== 'pending_review').slice(0, 20);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-5 sm:px-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 rounded-xl bg-[#1E3A5F] px-5 py-3 text-base font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-[#1E3A5F]">
            <Smartphone className="h-7 w-7 text-[#D97706]" />
            मोबाइल नोट्स एवं Wi-Fi सिंक
          </h1>
          <p className="text-base text-slate-700">
            PA फ़ोन पर ऑफलाइन नोट लिखें, फिर ऑफिस Wi-Fi पर एक टैप में सीधे इस PC सूची में सिंक करें।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50">
            <Upload className="h-4 w-4" /> .json इंपोर्ट
            <input
              type="file"
              accept=".json"
              onChange={handleUploadJsonFallback}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3A5F] bg-white px-4 py-2 text-sm font-bold text-[#1E3A5F] hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" /> रिफ्रेश
          </button>
        </div>
      </div>

      {/* QR Pairing Card */}
      <section className="grid grid-cols-1 gap-5 rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm md:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-50 p-4 md:col-span-4">
          {info?.qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={info.qrDataUrl}
              alt="Mobile Pairing QR Code"
              className="h-52 w-52 rounded-lg bg-white p-2 shadow-sm"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center text-sm text-slate-500">
              QR लोड हो रहा है...
            </div>
          )}
          <p className="mt-2 text-center text-sm font-bold text-slate-700">
            फ़ोन कैमरे से स्कैन करें (एक ही Wi-Fi पर)
          </p>
        </div>

        <div className="flex flex-col justify-between space-y-4 md:col-span-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-base font-bold text-emerald-800">
              <Wifi className="h-5 w-5" />
              ऑफिस Wi-Fi पर मोबाइल ऐप खोलें:
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 rounded-lg border-2 border-slate-300 bg-slate-50 px-3.5 py-2.5 text-base font-bold text-[#1E3A5F] break-all">
                {info?.primaryUrl || 'http://127.0.0.1:3000/mobile'}
              </code>
              {info?.primaryUrl && (
                <button
                  type="button"
                  onClick={() => copyText(info.primaryUrl)}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Copy className="h-4 w-4" /> कॉपी
                </button>
              )}
              <Link
                href="/mobile"
                target="_blank"
                className="rounded-lg bg-[#1E3A5F] px-3.5 py-2.5 text-sm font-bold text-white hover:bg-[#152B47]"
              >
                यहाँ खोलें
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <div className="flex items-center gap-2 rounded-xl border-2 border-amber-300 bg-[#FFF3BF] px-4 py-2">
                <span className="text-sm font-bold text-amber-900">Pairing PIN:</span>
                <span className="text-2xl font-bold tracking-widest text-slate-950">
                  {info?.syncPin || '------'}
                </span>
              </div>
              <button
                type="button"
                onClick={regeneratePin}
                className="rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
              >
                नया PIN बनाएँ
              </button>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-base font-bold text-slate-900">
              <input
                type="checkbox"
                checked={Boolean(info?.autoImportMobileNotes)}
                onChange={(e) => toggleAutoImport(e.target.checked)}
                className="h-5 w-5 accent-[#1E3A5F]"
              />
              मोबाइल से आने वाले नोट सीधे मुख्य सूची में जोड़ें (बिना रोके)
            </label>
            <p className="text-sm text-slate-600">
              <strong>टिप:</strong> फ़ोन में खुलने के बाद Chrome मेनू से <strong>Add to Home Screen</strong> करें —
              बिना इंटरनेट के भी नोट ऐप जैसा खुलेगा। यदि फ़ोन से कनेक्ट न हो, तो Windows Firewall में Node.js के लिए Private/Wi-Fi <strong>Allow</strong> करें।
            </p>
          </div>
        </div>
      </section>

      {/* Pending Review Inbox */}
      <section className="overflow-hidden rounded-xl border-2 border-amber-400 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 bg-amber-100 px-5 py-3">
          <h2 className="text-lg font-bold text-amber-950">
            मोबाइल से आए नए नोट्स (Pending: {pendingNotes.length})
          </h2>
          {pendingNotes.length > 0 && (
            <button
              type="button"
              onClick={handleImportAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              सभी एक साथ सूची में जोड़ें
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-10 text-center text-base text-slate-600">लोड हो रहा है...</div>
        ) : pendingNotes.length === 0 ? (
          <div className="py-10 text-center text-base text-slate-600">
            कोई नया मोबाइल नोट बाकी नहीं है।
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingNotes.map((n) => (
              <div
                key={n.id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-800">
                      {n.deviceLabel}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatTimestampLocal(n.receivedAt)}
                    </span>
                    {n.hasDuplicateWarning && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800">
                        <AlertTriangle className="h-3.5 w-3.5" /> संभवतः डुप्लिकेट
                      </span>
                    )}
                  </div>
                  <p className="text-lg font-bold text-slate-900">
                    {n.titleHi || n.rawText}
                  </p>
                  {n.hostNameHi && (
                    <p className="text-sm font-semibold text-slate-800">{n.hostNameHi}</p>
                  )}
                  {n.venueHi && (
                    <p className="text-sm font-medium text-slate-700">स्थान: {n.venueHi}</p>
                  )}
                  {n.rawText && n.rawText !== n.titleHi && (
                    <p className="whitespace-pre-wrap text-sm text-slate-700">{n.rawText}</p>
                  )}
                  <div className="flex flex-wrap gap-2 text-sm font-semibold text-slate-700">
                    {n.locationText && <span>📍 {n.locationText}</span>}
                    {n.eventDate && <span>• 📅 {formatShortDate(n.eventDate)}</span>}
                    {n.startTime && <span>• ⏰ {n.startTime}</span>}
                    {n.phoneNumbers.length > 0 && <span>• 📞 {n.phoneNumbers.join(', ')}</span>}
                  </div>
                  {!n.matchedLocationId && n.locationText && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs">
                      <span className="font-bold text-amber-900">
                        नया शहर (सूची में जुड़ जाएगा) — हिन्दी नाम जाँचें:
                      </span>
                      <input
                        type="text"
                        value={cityOverrides[n.id] ?? n.locationText}
                        onChange={(e) =>
                          setCityOverrides((prev) => ({ ...prev, [n.id]: e.target.value }))
                        }
                        className="rounded border border-amber-400 bg-white px-2 py-1 text-sm font-bold text-slate-900"
                      />
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => handleNoteAction(n.id, 'import')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4" /> सूची में जोड़ें
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNoteAction(n.id, 'dismiss')}
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <XCircle className="h-4 w-4" /> छोड़ें
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Synced History */}
      {recentNotes.length > 0 && (
        <section className="overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-100 px-5 py-2.5 text-base font-bold text-slate-800">
            हाल ही में प्रोसेस हुए नोट्स ({recentNotes.length})
          </div>
          <div className="divide-y divide-slate-200">
            {recentNotes.map((n) => (
              <div key={n.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <span
                    className={`mr-2 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
                      n.status === 'imported'
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {n.status === 'imported' ? '✓ सूची में जुड़ा' : 'छोड़ा गया'}
                  </span>
                  <span className="font-semibold text-slate-900">{n.titleHi}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    ({n.deviceLabel} • {formatTimestampLocal(n.receivedAt)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(n.id)}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { QrCode, CheckCircle2, AlertCircle, X } from 'lucide-react';
import MobileNotesPage from '@/app/mobile/page';
import { QrScannerModal } from './components/QrScannerModal';
import { MobileUpdateBanner } from './components/MobileUpdateBanner';

const STORAGE_CFG_KEY = 'ks_mobile_cfg_v1';
const STORAGE_LOCS_KEY = 'ks_mobile_locs_v1';
const STORAGE_TYPES_KEY = 'ks_mobile_types_v1';
const STORAGE_VENUES_KEY = 'ks_mobile_venues_v1';
const STORAGE_SKIPPED_KEY = 'ks_mobile_pair_skipped_v1';

function isPairedConfig(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_CFG_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const url = String(parsed.serverUrl || '').trim();
    const pin = String(parsed.pin || '').trim();
    if (!url || /^https?:\/\/localhost/i.test(url)) return false;
    return /^\d{6}$/.test(pin);
  } catch {
    return false;
  }
}

function parsePairPayload(raw: string): { serverUrl: string; pin: string } | null {
  const txt = raw.trim();
  try {
    const urlObj = new URL(txt);
    // Standard Desktop QR format: http://192.168.x.x:3000/mobile?pin=123456
    const pinParam = urlObj.searchParams.get('pin') || '';
    const customUrl = urlObj.searchParams.get('url') || '';
    if (customUrl && /^\d{6}$/.test(pinParam)) {
      return { serverUrl: customUrl.replace(/\/+$/, ''), pin: pinParam };
    }
    if (/^\d{6}$/.test(pinParam) && (urlObj.protocol === 'http:' || urlObj.protocol === 'https:')) {
      return { serverUrl: urlObj.origin, pin: pinParam };
    }
  } catch {
    // Try JSON format just in case
    try {
      const json = JSON.parse(txt);
      if (json?.serverUrl && /^\d{6}$/.test(String(json.pin || ''))) {
        return {
          serverUrl: String(json.serverUrl).replace(/\/+$/, ''),
          pin: String(json.pin),
        };
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export default function App() {
  const [paired, setPaired] = useState(false);
  const [skippedPrompt, setSkippedPrompt] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [appKey, setAppKey] = useState(0);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setPaired(isPairedConfig());
    try {
      setSkippedPrompt(localStorage.getItem(STORAGE_SKIPPED_KEY) === 'true');
    } catch {
      // ignore
    }
  }, []);

  const showBanner = (kind: 'ok' | 'err', text: string) => {
    setBanner({ kind, text });
    setTimeout(() => setBanner(null), 4500);
  };

  const handleQrScanned = async (rawText: string) => {
    setScannerOpen(false);
    const parsed = parsePairPayload(rawText);
    if (!parsed) {
      showBanner('err', 'यह कार्यक्रम सूची का सही QR कोड नहीं है।');
      return;
    }

    const nextCfg = {
      serverUrl: parsed.serverUrl,
      pin: parsed.pin,
      deviceLabel: 'PA Android Phone',
    };
    try {
      localStorage.setItem(STORAGE_CFG_KEY, JSON.stringify(nextCfg));
      localStorage.removeItem(STORAGE_SKIPPED_KEY);
    } catch {
      // ignore
    }

    setPaired(true);
    setSkippedPrompt(false);

    // Try pinging immediately to cache latest cities & program title options
    try {
      const res = await fetch(
        `${parsed.serverUrl}/api/mobile/ping?pin=${encodeURIComponent(parsed.pin)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.locations)) {
          const mapped = data.locations.map(
            (l: { id: number; nameHi: string; nameEn: string; aliases: string[] }) => ({
              ...l,
              parentId: null,
              type: 'town',
              latitude: null,
              longitude: null,
              sortOrder: 100,
              isActive: true,
            })
          );
          localStorage.setItem(STORAGE_LOCS_KEY, JSON.stringify(mapped));
        }
        if (Array.isArray(data.programTypes)) {
          localStorage.setItem(STORAGE_TYPES_KEY, JSON.stringify(data.programTypes));
        }
        if (Array.isArray(data.venues)) {
          localStorage.setItem(STORAGE_VENUES_KEY, JSON.stringify(data.venues));
        }
        showBanner('ok', '✓ ऑफिस PC से जुड़ गया! शहर और सुझाव अपडेट हो गए।');
      } else {
        showBanner('ok', '✓ PC सेटिंग सेव हुई (ऑफिस Wi-Fi पर सिंक करें)।');
      }
    } catch {
      showBanner('ok', '✓ PC सेटिंग सेव हुई — ऑफिस Wi-Fi पर सिंक करें।');
    }

    // Remount MobileNotesPage so it reads freshly saved config + cached cities/types
    setAppKey((k) => k + 1);
  };

  return (
    <div className="relative min-h-screen bg-[#f5f5f2]">
      <MobileUpdateBanner />
      {banner && (
        <div
          className={`fixed left-3 right-3 top-3 z-[90] mx-auto flex max-w-md items-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold shadow-xl ${
            banner.kind === 'ok'
              ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
              : 'border-red-500 bg-red-50 text-red-800'
          }`}
        >
          {banner.kind === 'ok' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0" />
          )}
          <span className="flex-1">{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Simple 1-tap Welcome Pairing Banner (only until paired or skipped) */}
      {!paired && !skippedPrompt && (
        <div className="sticky top-0 z-40 border-b-2 border-[#1E3A5F] bg-[#1E3A5F] p-4 text-white shadow-md">
          <div className="mx-auto flex max-w-lg flex-col gap-3">
            <div>
              <h2 className="text-lg font-bold">ऑफिस PC से जुड़ें (केवल 1 बार)</h2>
              <p className="text-xs text-blue-100">
                PC में &quot;मोबाइल&quot; टैब खोलें और नीचे बटन दबाकर QR कोड स्कैन करें। कोई नंबर टाइप नहीं करना होगा।
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-base font-bold text-slate-950 shadow hover:bg-amber-300"
              >
                <QrCode className="h-5 w-5" />
                ऑफिस PC का QR स्कैन करें
              </button>
              <button
                type="button"
                onClick={() => {
                  setSkippedPrompt(true);
                  try {
                    localStorage.setItem(STORAGE_SKIPPED_KEY, 'true');
                  } catch {
                    // ignore
                  }
                }}
                className="min-h-[48px] rounded-xl border border-white/30 px-3.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                बाद में
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Full Mobile Notes App — 100% reused with zero duplication! */}
      <MobileNotesPage key={appKey} />

      {/* Always-accessible 1-tap QR Scan button floating neatly above the Sync bar */}
      <button
        type="button"
        onClick={() => setScannerOpen(true)}
        aria-label="ऑफिस PC का QR स्कैन करें"
        className="fixed bottom-[86px] right-4 z-40 inline-flex items-center gap-1.5 rounded-full border-2 border-[#1E3A5F] bg-white px-3.5 py-2 text-xs font-bold text-[#1E3A5F] shadow-lg active:scale-95"
      >
        <QrCode className="h-4 w-4" />
        <span>{paired ? 'QR बदलें' : 'QR स्कैन'}</span>
      </button>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={handleQrScanned}
      />
    </div>
  );
}

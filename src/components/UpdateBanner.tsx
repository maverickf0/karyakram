'use client';

import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Sparkles, X } from 'lucide-react';
import type { DesktopUpdateStatus } from '@/types/electron';

export function UpdateBanner() {
  const [status, setStatus] = useState<DesktopUpdateStatus>({ state: 'idle' });
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const bridge = typeof window !== 'undefined' ? window.karyakramDesktop : undefined;
    if (!bridge?.onUpdateStatus) return;
    const unsubscribe = bridge.onUpdateStatus((payload) => {
      setStatus(payload);
      if (payload.state === 'available' || payload.state === 'downloaded') {
        setDismissed(false);
      }
    });
    return unsubscribe;
  }, []);

  if (dismissed) return null;
  if (
    status.state !== 'available' &&
    status.state !== 'downloading' &&
    status.state !== 'downloaded'
  ) {
    return null;
  }

  const handleDownload = () => {
    window.karyakramDesktop?.downloadUpdate();
  };

  const handleInstall = () => {
    window.karyakramDesktop?.installUpdate();
  };

  return (
    <div className="no-print border-b-2 border-amber-400 bg-[#FFF3BF] px-4 py-2.5 text-slate-950">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-base font-bold">
          <Sparkles className="h-5 w-5 text-amber-700" />
          {status.state === 'available' && (
            <span>नया अपडेट उपलब्ध है (v{status.version})!</span>
          )}
          {status.state === 'downloading' && (
            <span>अपडेट डाउनलोड हो रहा है... {status.percent}%</span>
          )}
          {status.state === 'downloaded' && (
            <span>अपडेट तैयार है (v{status.version}) — रीस्टार्ट करके इंस्टॉल करें।</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {status.state === 'available' && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#152B47]"
            >
              <Download className="h-4 w-4" />
              डाउनलोड करें
            </button>
          )}
          {status.state === 'downloading' && (
            <div className="h-3 w-36 overflow-hidden rounded-full bg-amber-200">
              <div
                className="h-full bg-[#1E3A5F] transition-all"
                style={{ width: `${status.percent}%` }}
              />
            </div>
          )}
          {status.state === 'downloaded' && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <RefreshCw className="h-4 w-4" />
              रीस्टार्ट और इंस्टॉल करें
            </button>
          )}
          {status.state !== 'downloading' && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Close"
              className="rounded-lg p-1 text-slate-700 hover:bg-amber-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

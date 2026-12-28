'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Smartphone, X } from 'lucide-react';

interface SyncStatusSnapshot {
  pendingCount: number;
  latestId: number;
  latestTitle: string;
  latestDevice: string;
  latestStatus: string;
  latestReceivedAt: string;
}

export function MobileSyncNotifier() {
  const pathname = usePathname();
  const initializedRef = useRef(false);
  const lastSeenIdRef = useRef(0);
  const [alertInfo, setAlertInfo] = useState<{
    device: string;
    title: string;
    count: number;
    imported: boolean;
  } | null>(null);

  useEffect(() => {
    if (pathname.startsWith('/mobile')) return;

    let active = true;
    const poll = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch('/api/mobile/status', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as SyncStatusSnapshot;

        // Notify Navbar badge & listeners of latest pendingCount
        window.dispatchEvent(
          new CustomEvent('karyakram:pending-count', { detail: data.pendingCount })
        );

        if (!initializedRef.current) {
          initializedRef.current = true;
          lastSeenIdRef.current = data.latestId;
          return;
        }

        if (data.latestId > lastSeenIdRef.current) {
          const addedCount = Math.max(1, data.latestId - lastSeenIdRef.current);
          lastSeenIdRef.current = data.latestId;

          setAlertInfo({
            device: data.latestDevice || 'PA Phone',
            title: data.latestTitle,
            count: addedCount,
            imported: data.latestStatus === 'imported',
          });

          // Automatically refresh Schedule Board when auto-import added straight to sheet!
          window.dispatchEvent(new CustomEvent('karyakram:synced'));

          // Auto-hide after 10 seconds
          setTimeout(() => {
            setAlertInfo((cur) => (cur?.title === data.latestTitle ? null : cur));
          }, 10000);
        }
      } catch {
        // ignore transient errors
      }
    };

    poll();
    const interval = setInterval(poll, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pathname]);

  if (pathname.startsWith('/mobile') || !alertInfo) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-6 right-6 z-[60] w-[92vw] max-w-md overflow-hidden rounded-2xl border-2 border-emerald-600 bg-white shadow-2xl"
    >
      <div className="flex items-start gap-3 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
          <Smartphone className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold text-emerald-900">
            {alertInfo.device} से {alertInfo.count > 1 ? `${alertInfo.count} नए कार्यक्रम` : 'नया कार्यक्रम'} आया!
          </p>
          {alertInfo.title && (
            <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">
              &ldquo;{alertInfo.title}&rdquo;
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {alertInfo.imported ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
                ✓ मुख्य सूची में जुड़ गया
              </span>
            ) : (
              <Link
                href="/sync"
                onClick={() => setAlertInfo(null)}
                className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-sm font-bold text-white hover:bg-emerald-800"
              >
                अभी देखें और जोड़ें
              </Link>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAlertInfo(null)}
          aria-label="Close notification"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

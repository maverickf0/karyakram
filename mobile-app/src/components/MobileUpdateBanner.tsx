import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';

const RELEASES_API = 'https://api.github.com/repos/maverickf0/karyakram/releases?per_page=15';

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
}

interface GitHubRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  html_url: string;
  assets: GitHubReleaseAsset[];
}

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function MobileUpdateBanner() {
  const currentVersion =
    typeof __MOBILE_APP_VERSION__ !== 'undefined' ? __MOBILE_APP_VERSION__ : '1.0.0';
  const [updateInfo, setUpdateInfo] = useState<{
    version: string;
    downloadUrl: string;
  } | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const res = await fetch(RELEASES_API, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok || !active) return;
        const releases = (await res.json()) as GitHubRelease[];
        if (!Array.isArray(releases)) return;

        let best: { version: string; downloadUrl: string } | null = null;
        for (const rel of releases) {
          if (rel.draft || rel.prerelease) continue;
          if (!rel.tag_name.startsWith('mobile-v')) continue;
          const ver = rel.tag_name.replace(/^mobile-v/, '').trim();
          if (compareSemver(ver, currentVersion) <= 0) continue;
          if (best && compareSemver(ver, best.version) <= 0) continue;

          const apkAsset = rel.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));
          best = {
            version: ver,
            downloadUrl: apkAsset?.browser_download_url || rel.html_url,
          };
        }

        if (active && best) {
          setUpdateInfo(best);
        }
      } catch {
        // Offline or rate-limited — stay silent
      }
    };

    const timer = setTimeout(check, 2500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [currentVersion]);

  if (!updateInfo || dismissed) return null;

  return (
    <div className="sticky top-0 z-50 border-b-2 border-amber-500 bg-amber-50 px-3 py-2.5 text-amber-950 shadow">
      <div className="mx-auto flex max-w-lg items-center gap-2.5">
        <RefreshCw className="h-5 w-5 shrink-0 text-amber-700" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">
            नया मोबाइल अपडेट उपलब्ध है (v{updateInfo.version})
          </p>
          <p className="text-[11px] font-medium text-amber-900/80">
            आपका वर्शन: v{currentVersion} • डेटा सुरक्षित रहेगा
          </p>
        </div>
        <a
          href={updateInfo.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-[#152B47]"
        >
          <Download className="h-3.5 w-3.5" />
          अपडेट
        </a>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="बंद करें"
          className="shrink-0 rounded p-1 text-amber-800 hover:bg-amber-200/70"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

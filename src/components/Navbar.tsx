'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  History,
  Printer,
  Settings,
  Smartphone,
} from 'lucide-react';
import { t } from '@/lib/i18n';
import type { UiLanguage } from '@/lib/types';
import { useApp } from './AppProvider';
import { LogoMark } from './Logo';

const LANG_OPTIONS: Array<{ value: UiLanguage; label: string }> = [
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
  { value: 'hinglish', label: 'Hinglish' },
];

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang } = useApp();
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<number>;
      if (typeof ce.detail === 'number') setPendingSyncCount(ce.detail);
    };
    window.addEventListener('karyakram:pending-count', handler);
    return () => window.removeEventListener('karyakram:pending-count', handler);
  }, []);

  // Hide desktop navbar on the standalone mobile note app
  if (pathname.startsWith('/mobile')) return null;

  const links = [
    { href: '/', label: t(lang, 'navSchedule'), icon: CalendarDays, badge: 0 },
    { href: '/visited', label: t(lang, 'navVisited'), icon: CheckCircle2, badge: 0 },
    { href: '/sync', label: lang === 'en' ? 'Mobile Sync' : 'मोबाइल', icon: Smartphone, badge: pendingSyncCount },
    { href: '/print', label: t(lang, 'navPrint'), icon: Printer, badge: 0 },
    { href: '/backups', label: t(lang, 'navBackups'), icon: History, badge: 0 },
    { href: '/settings', label: t(lang, 'navSettings'), icon: Settings, badge: 0 },
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-[#1E3A5F] bg-white shadow-sm">
      <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark size={40} />
          <span className="text-2xl font-bold tracking-tight text-[#1E3A5F]">
            {t(lang, 'appName')}
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5">
          {links.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[15px] font-semibold transition ${
                  active
                    ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center rounded-lg border border-slate-300 bg-slate-100 p-1">
          {LANG_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setLang(opt.value)}
              className={`rounded-md px-3 py-1 text-sm font-bold transition ${
                lang === opt.value
                  ? 'bg-[#1E3A5F] text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

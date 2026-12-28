'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled page error:', error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center p-6">
      <div className="w-full space-y-4 rounded-2xl border-2 border-red-200 bg-white p-6 text-center shadow-sm">
        <AlertTriangle className="mx-auto h-12 w-12 text-red-600" />
        <h1 className="text-2xl font-bold text-slate-900">
          कुछ गलत हो गया (Something went wrong)
        </h1>
        <p className="text-base text-slate-600">
          आपका डेटा सुरक्षित है। कृपया दोबारा कोशिश करें या मुख्य सूची पर जाएँ।
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-base font-bold text-white hover:bg-[#152B47]"
          >
            <RotateCw className="h-4 w-4" />
            दोबारा कोशिश करें
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-5 py-2.5 text-base font-bold text-slate-800 hover:bg-slate-100"
          >
            <Home className="h-4 w-4" />
            मुख्य सूची
          </Link>
        </div>
      </div>
    </div>
  );
}

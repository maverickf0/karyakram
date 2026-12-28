'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="hi">
      <body style={{ fontFamily: 'Nirmala UI, system-ui, sans-serif', background: '#f5f5f2', padding: 40, textAlign: 'center' }}>
        <div style={{ maxWidth: 460, margin: '60px auto', background: '#fff', padding: 32, borderRadius: 16, border: '2px solid #fecaca' }}>
          <h1 style={{ color: '#991b1b', fontSize: 22 }}>कुछ गलत हो गया</h1>
          <p style={{ color: '#475569' }}>आपका डेटा सुरक्षित है। कृपया नीचे दबाकर ऐप दोबारा खोलें।</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 22px', fontSize: 16, fontWeight: 700, cursor: 'pointer' }}
          >
            दोबारा खोलें
          </button>
        </div>
      </body>
    </html>
  );
}

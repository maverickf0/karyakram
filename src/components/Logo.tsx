import React from 'react';

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label="कार्यक्रम सूची Logo"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" fill="#1E3A5F" />
      <path
        d="M20 15h19a4 4 0 0 1 4 4v25a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4Z"
        fill="#FFFFFF"
        fillOpacity="0.14"
        stroke="#FFFFFF"
        strokeWidth="2.4"
      />
      <path
        d="M22 25h14M22 32h14M22 39h8"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="44" cy="41" r="9.5" fill="#D97706" stroke="#1E3A5F" strokeWidth="2" />
      <path
        d="M44 36.6a3 3 0 0 0-3 3c0 2.3 3 5.2 3 5.2s3-2.9 3-5.2a3 3 0 0 0-3-3Zm0 4.1a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

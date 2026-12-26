import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['better-sqlite3', 'exceljs'],
  reactStrictMode: true,
};

export default nextConfig;

import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootSrc = path.resolve(__dirname, '../src');

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  define: {
    'process.env': {},
    __MOBILE_APP_VERSION__: JSON.stringify(process.env.MOBILE_VERSION || '1.0.0'),
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': rootSrc,
      'next/navigation': path.resolve(__dirname, './src/shims/next-navigation.ts'),
      'next/link': path.resolve(__dirname, './src/shims/next-link.tsx'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});

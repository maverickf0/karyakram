import type { Metadata } from 'next';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-devanagari/700.css';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';
import { Navbar } from '@/components/Navbar';
import { UpdateBanner } from '@/components/UpdateBanner';
import { MobileSyncNotifier } from '@/components/MobileSyncNotifier';

export const metadata: Metadata = {
  title: 'कार्यक्रम सूची | KaryaKram Suchi',
  description: 'ऑफलाइन कार्यक्रम प्रबंधन, फ़िल्टर, प्रिंट (A4 Portrait/Landscape) एवं Excel एक्सपोर्ट',
  manifest: '/manifest.json',
};

export const viewport = {
  themeColor: '#1e3a5f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col" suppressHydrationWarning>
        <AppProvider>
          <Navbar />
          <UpdateBanner />
          <main className="flex-1 w-full">{children}</main>
          <MobileSyncNotifier />
        </AppProvider>
      </body>
    </html>
  );
}

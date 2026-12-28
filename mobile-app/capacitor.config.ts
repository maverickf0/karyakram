import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.karyakramsuchi.mobile',
  appName: 'कार्यक्रम नोट्स',
  webDir: 'dist',
  server: {
    // http://localhost is a secure context (allows camera QR scan!)
    // AND allows cleartext Wi-Fi sync to http://192.168.x.x:3000 (no Mixed Content block!)
    androidScheme: 'http',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#f5f5f2',
  },
};

export default config;

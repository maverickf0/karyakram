export type DesktopUpdateStatus =
  | { state: 'idle' }
  | { state: 'checking' }
  | { state: 'available'; version: string; releaseDate?: string }
  | { state: 'not-available'; version: string }
  | { state: 'downloading'; percent: number }
  | { state: 'downloaded'; version: string }
  | { state: 'offline'; message: string }
  | { state: 'error'; message: string };

export interface KaryaKramDesktopBridge {
  isDesktop: boolean;
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{ ok: boolean; error?: string; dev?: boolean }>;
  downloadUpdate: () => Promise<{ ok: boolean; error?: string }>;
  installUpdate: () => Promise<{ ok: boolean }>;
  previewPrintPdf: (options?: { landscape?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateStatus: (cb: (status: DesktopUpdateStatus) => void) => () => void;
}

declare global {
  interface Window {
    karyakramDesktop?: KaryaKramDesktopBridge;
  }
}

export {};

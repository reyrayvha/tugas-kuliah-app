/**
 * Konfigurasi aplikasi yang dibaca dari environment variables (.env).
 * Nilai default dipakai bila variabel belum diatur (misal di Vercel).
 */
export interface AppConfig {
  appName: string;
  appVersion: string;
  storageKey: string;
  mode: string;
}

export const config: AppConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'TugasKu',
  appVersion: import.meta.env.VITE_APP_VERSION || '1.0.0',
  storageKey: import.meta.env.VITE_STORAGE_KEY || 'tugasku.tasks',
  mode: import.meta.env.MODE,
};

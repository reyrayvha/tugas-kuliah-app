/// <reference types="vite/client" />

// Tipe untuk environment variables yang dipakai aplikasi (lihat .env.example)
interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_STORAGE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

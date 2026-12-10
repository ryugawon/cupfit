/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 백엔드 주소 (예: https://cupfit-api.example.com). 비우면 같은 주소의 /api */
  readonly VITE_API_URL?: string;
}

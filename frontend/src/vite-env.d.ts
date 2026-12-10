/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 백엔드 주소 (예: https://cupfit-api.example.com). 비우면 같은 주소의 /api */
  readonly VITE_API_URL?: string;
  /** 배포 경로 (기본 /cupfit/ — GitHub Pages). Vercel 루트에 올릴 땐 / */
  readonly VITE_BASE_PATH?: string;
}

import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ command, mode }) => ({
  // 앱이 올라가는 주소의 경로
  //   - 배포(npm run build): GitHub Pages 주소 https://ryugawon.github.io/cupfit/ 에 맞춰 '/cupfit/'
  //     다른 곳(예: Vercel 루트)에 올릴 땐 환경변수 VITE_BASE_PATH=/ 로 바꿔요
  //   - 개발(npm run dev)·테스트: 지금처럼 http://localhost:5173/
  base: command === "build" ? (loadEnv(mode, ".", "VITE_").VITE_BASE_PATH || "/cupfit/") : "/",
  plugins: [react()],
  server: {
    port: 5173,
    // /api 로 시작하는 요청은 백엔드(FastAPI, 8000번)로 넘겨요
    proxy: { "/api": "http://127.0.0.1:8000" },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.ts"],
  },
}));

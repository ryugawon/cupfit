// 시작 화면 크기 맞춤 검사 실행기 (새 패키지 없이, 컴퓨터에 있는 Edge/Chrome을 화면 없이 띄워요)
// 사용법: 개발 서버(npm run dev)를 켠 뒤  npm run test:layout
//   다른 주소:  set LAYOUT_URL=http://127.0.0.1:5173  (기본값)
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.env.LAYOUT_URL ?? "http://127.0.0.1:5173";
const browsers = [
  process.env.BROWSER_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const browser = browsers.find((p) => existsSync(p));
if (!browser) { console.error("Edge나 Chrome을 찾지 못했어요. BROWSER_PATH 로 경로를 알려주세요."); process.exit(2); }

const profile = mkdtempSync(join(tmpdir(), "cupfit-layout-")); // 내 브라우저 설정과 섞이지 않게 임시 프로필
let html;
try {
  html = execFileSync(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    `--user-data-dir=${profile}`, "--window-size=2000,1200", "--virtual-time-budget=60000",
    "--dump-dom", `${base}/e2e/start-layout.html`,
  ], { encoding: "utf8", timeout: 120000, maxBuffer: 10 * 1024 * 1024 });
} finally {
  rmSync(profile, { recursive: true, force: true });
}
const m = html.match(/RESULT:(.*?)<\/pre>/s);
if (!m) { console.error("결과를 읽지 못했어요. 개발 서버가 켜져 있는지 확인하세요:", base); process.exit(2); }
const results = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"));
let failed = 0;
for (const r of results) {
  const ok = r.errors.length === 0;
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${r.name}${r.summary ? "  — " + Object.entries(r.summary).map(([k, v]) => `${k} ${v}`).join(", ") : ""}`);
  for (const e of r.errors) console.log(`    - ${e}`);
}
console.log(failed ? `\n${failed}개 크기에서 문제가 있어요` : `\n모든 크기(${results.length}개)에서 스크롤 없이 꽉 차고 버튼이 다 보여요`);
process.exit(failed ? 1 : 0);

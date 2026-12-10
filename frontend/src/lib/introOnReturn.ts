// 새로고침하지 않아도 01(시작 화면)이 먼저 나오게 하는 도우미
//
// 1) 앱으로 돌아오면 01부터
//    - 다른 앱·탭에 RETURN_AFTER_MS 넘게 있다가 돌아오면 (휴대폰 홈 화면 아이콘으로 다시 열 때 포함)
//    - 뒤로 가기 등으로 브라우저가 저장해 둔 화면을 그대로 꺼내 보여줄 때 (pageshow persisted)
//    단, 입력 중인 화면(온보딩·엑셀 올리기·마감 재고·메뉴 수정)은 입력이 날아가지 않게 그대로 둬요.
// 2) 새 버전 자동 반영
//    GitHub Pages는 예전 페이지를 잠시 기억해요. 열 때·돌아올 때 새 버전이 있으면 저절로 새로 불러와요.
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { resetIntro } from "./intro";

export const RETURN_AFTER_MS = 30_000; // 30초 넘게 다른 곳에 있다가 돌아오면 01부터

/** 입력 중일 수 있는 화면: 돌아와도 01로 보내지 않아요 */
export const isEditingPath = (path: string) =>
  path === "/start" || path.startsWith("/onboarding") || path === "/upload" || path === "/stock" || path.endsWith("/edit");

/** 서버의 최신 index.html 안에 지금 쓰는 화면 코드 파일이 없으면 = 새 버전이 나왔어요 */
export function isStaleBuild(latestHtml: string, currentScriptSrc: string): boolean {
  const file = currentScriptSrc.split("/").pop() ?? "";
  return file !== "" && latestHtml.includes("<script") && !latestHtml.includes(file);
}

const RELOAD_KEY = "cupfit.reloadedFor";

/** 배포된 화면에서만: 새 버전이 있으면 한 번 새로 불러오기 (같은 버전으로 계속 새로고침되지 않게 막음) */
async function reloadIfNewVersion() {
  if (!import.meta.env.PROD) return;
  const current = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')?.src;
  if (!current) return;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}?v=${Date.now()}`, { cache: "no-store" });
    const html = await res.text();
    if (!isStaleBuild(html, current)) return;
    const latest = html.match(/assets\/index-[^"']+\.js/)?.[0] ?? "new";
    if (sessionStorage.getItem(RELOAD_KEY) === latest) return; // 이미 한 번 시도함
    sessionStorage.setItem(RELOAD_KEY, latest);
    window.location.reload();
  } catch {
    // 인터넷이 끊겼으면 다음 기회에
  }
}

export function useIntroOnReturn() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => { void reloadIfNewVersion(); }, []);

  useEffect(() => {
    let hiddenAt: number | null = null;
    const backToIntro = () => {
      if (isEditingPath(pathname)) return;
      resetIntro();
      navigate("/start", { replace: true });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      void reloadIfNewVersion();
      if (hiddenAt !== null && Date.now() - hiddenAt >= RETURN_AFTER_MS) backToIntro();
      hiddenAt = null;
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return; // 처음 열 때는 이미 01부터 나와요
      void reloadIfNewVersion();
      backToIntro();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [pathname, navigate]);
}

// 화면 모드 정하기
//
// 1) 실제 화면 폭: 1024px 이상이면 '넓은 화면' (창 크기를 바꾸면 바로 다시 계산)
// 2) 사장님이 고른 보기 모드 (오른쪽 아래 "모바일 | PC" 버튼, 브라우저에 저장)
//      auto   = 화면 폭에 따라 자동 (기본값)
//      mobile = 넓은 화면에서도 가운데 휴대폰 크기 + 휴대폰 테두리
//      pc     = 상단 메뉴가 있는 넓은 대시보드
// 실제 휴대폰처럼 좁은 화면(1024px 미만)에서는 고른 모드와 상관없이 항상 모바일이에요.
import { createContext, useContext, useEffect, useState } from "react";

export const DESKTOP_QUERY = "(min-width: 1024px)";
const STORAGE_KEY = "cupfit.viewMode";

export type ViewMode = "auto" | "mobile" | "pc";

export type ViewState = {
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
  screenWide: boolean; // 실제 화면이 1024px 이상인지 (전환 버튼은 이때만 보여요)
  desktop: boolean; // 지금 PC(대시보드) 레이아웃으로 그리는지
  phoneFrame: boolean; // 넓은 화면인데 모바일로 보는 중 → 휴대폰 테두리
};

function matches(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia(DESKTOP_QUERY).matches;
}

/** 실제 화면 폭이 1024px 이상인지 */
export function useScreenWide(): boolean {
  const [wide, setWide] = useState(matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

function readMode(): ViewMode {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
  return saved === "mobile" || saved === "pc" ? saved : "auto";
}

/** App 맨 위에서 한 번 계산해서 ViewContext로 아래 화면들에 나눠줘요 */
export function useViewState(): ViewState {
  const screenWide = useScreenWide();
  const [mode, setModeState] = useState<ViewMode>(readMode);
  const setMode = (next: ViewMode) => {
    localStorage.setItem(STORAGE_KEY, next); // 새로고침해도 유지
    setModeState(next);
  };
  const desktop = screenWide && mode !== "mobile";
  return { mode, setMode, screenWide, desktop, phoneFrame: screenWide && mode === "mobile" };
}

export const ViewContext = createContext<ViewState | null>(null);

/** 지금 PC(대시보드) 레이아웃으로 그려야 하는지. App 밖(테스트 등)에서는 화면 폭만 봐요. */
export function useIsDesktop(): boolean {
  const view = useContext(ViewContext);
  const wide = useScreenWide();
  return view ? view.desktop : wide;
}

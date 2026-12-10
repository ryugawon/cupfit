// 화면 01: 시작 화면
//   - PC(1024px 이상): 전체 화면 인트로. 누르면 왼쪽 위(상단 로고 자리)로 빨려 들어가며 사라져요.
//   - 모바일: 지금 모습 그대로. 누르면 페이드아웃만 해요.
import type { MouseEvent } from "react";
import Logo from "../components/Logo";
import { useIntroExit, type IntroExit } from "../lib/useIntroExit";
import { useIsDesktop } from "../lib/useIsDesktop";

export const DESKTOP_EXIT_MS = 700; // PC: 빨려 들어가는 효과 0.7초
export const MOBILE_EXIT_MS = 400; // 모바일: 페이드아웃 0.4초

export default function Welcome() {
  const desktop = useIsDesktop();
  return desktop ? <DesktopIntro /> : <MobileWelcome />;
}

/** 버튼 클릭이 '화면 전체 클릭'으로 한 번 더 실행되지 않게 */
const only = (action: () => void) => (e: MouseEvent) => {
  e.stopPropagation();
  action();
};

function Actions({ exit, className }: { exit: IntroExit; className?: string }) {
  return (
    <div className={className}>
      <button type="button" className="btn primary" onClick={only(exit.start)}>내일 몇 개 구울지 알아보기</button>
      <p className="welcome-hint">판매 엑셀만 있으면 3분이면 돼요</p>
      <button type="button" className="welcome-sample" onClick={only(exit.startSample)} disabled={exit.leaving}>
        샘플 카페로 먼저 둘러보기 ›
      </button>
      {exit.error && <p className="welcome-error" role="alert">{exit.error}</p>}
    </div>
  );
}

/** PC 전체 화면 인트로 */
function DesktopIntro() {
  const exit = useIntroExit(DESKTOP_EXIT_MS);
  const classes = ["intro", exit.leaving ? "leaving" : "", exit.reducedMotion ? "reduced-motion" : ""].join(" ").trim();
  return (
    <div className={classes} onClick={exit.start} data-testid="intro">
      <div className="intro-center">
        <div className="rise rise-1">
          <CupIllustration />
          <h1 className="intro-title"><span className="cup">Cup</span><span className="fit">Fit</span></h1>
        </div>
        <div className="rise rise-2">
          <p className="intro-tagline">감 말고, 내일 몇 개.</p>
          <p className="intro-desc">판매 기록으로 내일 굽기·발주 수량을 매일 저녁 알려드려요</p>
        </div>
        <Actions exit={exit} className="rise rise-3 intro-actions" />
      </div>
      <p className="intro-tap">아무 곳이나 눌러서 시작</p>
    </div>
  );
}

/** 모바일 시작 화면 (지금 모습 그대로 + 누르면 페이드아웃) */
function MobileWelcome() {
  const exit = useIntroExit(MOBILE_EXIT_MS);
  return (
    <div className={`welcome${exit.leaving ? " leaving fade" : ""}`} onClick={exit.start} data-testid="intro">
      <div className="center">
        <h1 style={{ margin: "0 0 6px" }}><Logo variant="large" /></h1>
        <p style={{ fontSize: 18 }}>카페 생산·발주 비서</p>
        <p className="tagline">감 말고, 내일 몇 개.</p>
        <p>매일 저녁, 내일 굽기 수량과<br />발주 리스트를 한 화면에 정리해 드려요</p>
      </div>
      <Actions exit={exit} className="welcome-actions" />
    </div>
  );
}

/** 시안 01의 컵 그림 (김 + 속도선 + 커피 + 초록 선) */
function CupIllustration() {
  return (
    <svg className="intro-cup" viewBox="0 0 120 120" role="img" aria-label="CupFit 컵 아이콘">
      {/* 김 */}
      <path d="M52 14c-4 5 4 8 0 13M66 14c-4 5 4 8 0 13" fill="none" stroke="#F7EFE5" strokeWidth="3.5" strokeLinecap="round" />
      {/* 속도선 */}
      <path d="M14 50h7M10 61h11M14 72h7" stroke="#8a7566" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M10 61h11" stroke="#3DDC97" strokeWidth="3.5" strokeLinecap="round" />
      {/* 컵 */}
      <path d="M30 40h58l-6 56a6 6 0 0 1-6 5H42a6 6 0 0 1-6-5z" fill="none" stroke="#F7EFE5" strokeWidth="6" strokeLinejoin="round" />
      <path d="M34.6 62h48.8l-4 33.5a3 3 0 0 1-3 2.5H41.6a3 3 0 0 1-3-2.5z" fill="#B07A55" />
      <path d="M34.6 62h48.8" stroke="#3DDC97" strokeWidth="4" />
      <path d="M88 50a12 12 0 0 1 0 24" fill="none" stroke="#F7EFE5" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

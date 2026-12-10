// 화면 01: 시작 화면 (/start) — 시안 01을 이미지 없이 HTML/CSS로 그려요.
//   - 휴대폰·컴퓨터·휴대폰 프레임 어디서든 그 화면에 딱 맞게 꽉 차요 (스크롤 없음).
//     배치는 CSS(global.css '시작 화면')가 화면 상자 크기를 보고 정해요:
//       세로 휴대폰 = 위 로고 · 가운데 문구 · 아래 버튼
//       넓은 화면(1024px 이상) = 가운데 크게, 버튼 360px
//       높이가 낮은 가로 화면 = 왼쪽 로고 · 오른쪽 문구와 버튼 (2단)
//   - PC: 누르면 왼쪽 위(상단 로고 자리)로 빨려 들어가며 사라져요. 맨 아래 "아무 곳이나 눌러서 시작".
//   - 모바일: 누르면 페이드아웃.
import { useEffect, type MouseEvent } from "react";
import { useIntroExit, type IntroExit } from "../lib/useIntroExit";
import { useIsDesktop } from "../lib/useIsDesktop";

export const DESKTOP_EXIT_MS = 700; // PC: 빨려 들어가는 효과 0.7초
export const MOBILE_EXIT_MS = 400; // 모바일: 페이드아웃 0.4초
const START_BG = "#2B1D16";

export default function Welcome() {
  const desktop = useIsDesktop();
  // 사라지는 효과 상태는 여기 한 곳에서: 모바일↔PC(또는 창 크기)가 바뀌어도 01은 그대로, 모양만 바뀌어요
  const exit = useIntroExit(desktop ? DESKTOP_EXIT_MS : MOBILE_EXIT_MS);
  useBrowserBarColor(START_BG);
  return desktop ? <DesktopIntro exit={exit} /> : <MobileWelcome exit={exit} />;
}

/** 시작 화면에 있는 동안 휴대폰 브라우저 위쪽 막대 색을 배경색과 같게 */
function useBrowserBarColor(color: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const before = meta.content;
    meta.content = color;
    return () => { meta.content = before; };
  }, [color]);
}

/** 버튼 클릭이 '화면 전체 클릭'으로 한 번 더 실행되지 않게 */
const only = (action: () => void) => (e: MouseEvent) => {
  e.stopPropagation();
  action();
};

type Parts = { exit: IntroExit; desc: React.ReactNode; rise: boolean };

/** 휴대폰·PC가 함께 쓰는 시작 화면 내용 (로고 → 문구 → 버튼) */
function StartContent({ exit, desc, rise }: Parts) {
  const r = (n: number) => (rise ? ` rise rise-${n}` : "");
  return (
    <div className="start-inner">
      <div className={`start-brand${r(1)}`}>
        <CupIllustration />
        <h1 className="start-title"><span className="cup">Cup</span><span className="fit">Fit</span></h1>
        <p className="start-sub">카페 생산·발주 비서</p>
      </div>
      <div className={`start-copy${r(2)}`}>
        <p className="start-tagline">감 말고, 내일 몇 개.</p>
        <p className="start-desc">{desc}</p>
      </div>
      <div className={`start-actions${r(3)}`}>
        <button type="button" className="btn primary" onClick={only(exit.start)}>내일 몇 개 구울지 알아보기</button>
        <p className="welcome-hint">판매 엑셀만 있으면 3분이면 돼요</p>
        <button type="button" className="welcome-sample" onClick={only(exit.startSample)} disabled={exit.leaving}>
          샘플 카페로 먼저 둘러보기 ›
        </button>
        {exit.error && <p className="welcome-error" role="alert">{exit.error}</p>}
      </div>
    </div>
  );
}

/** PC 전체 화면 인트로 */
function DesktopIntro({ exit }: { exit: IntroExit }) {
  const classes = ["start intro", exit.leaving ? "leaving" : "", exit.reducedMotion ? "reduced-motion" : ""].join(" ").trim();
  return (
    <div className={classes} onClick={exit.start} data-testid="intro">
      <StartContent exit={exit} rise desc="판매 기록으로 내일 굽기·발주 수량을 매일 저녁 알려드려요" />
      <p className="intro-tap">아무 곳이나 눌러서 시작</p>
    </div>
  );
}

/** 모바일 시작 화면 (누르면 페이드아웃) */
function MobileWelcome({ exit }: { exit: IntroExit }) {
  return (
    <div className={`start mobile${exit.leaving ? " leaving fade" : ""}`} onClick={exit.start} data-testid="intro">
      <StartContent exit={exit} rise={false} desc={<>매일 저녁, 내일 굽기 수량과<br />발주 리스트를 한 화면에 정리해 드려요</>} />
    </div>
  );
}

/** 시안 01의 컵 그림 (김 + 속도선 + 커피 + 초록 선) */
function CupIllustration() {
  return (
    <svg className="start-cup" viewBox="0 0 120 120" role="img" aria-label="CupFit 컵 아이콘">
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

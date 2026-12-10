// CupFit 로고 (컵 아이콘 + "CupFit" 글자) — 모든 화면에서 이 컴포넌트를 써요.
//
// 누르면:
//   - 홈(/home)이 아닌 화면 → /home 으로 이동
//   - 이미 홈 화면        → 이동하지 않고 화면 맨 위로 스크롤
//   - 시작·온보딩 화면     → 아무 일도 안 함 (아직 설정이 안 끝났으니까)
import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CupLogo } from "./ui";

/** 로고를 눌러도 움직이지 않는 화면인지 */
export const isSetupPath = (path: string) => path === "/start" || path.startsWith("/onboarding");

/** 로고가 들어 있는 스크롤 영역(.screen)을 맨 위로 올려요 */
function scrollToTop(from: HTMLElement) {
  // 로고가 화면 안에 있으면 그 화면을, 상단 메뉴 바에 있으면 내용 화면을 올려요
  const area = from.closest<HTMLElement>(".screen") ?? document.querySelector<HTMLElement>(".screen");
  if (!area) return;
  if (typeof area.scrollTo === "function") area.scrollTo({ top: 0, behavior: "smooth" });
  else area.scrollTop = 0;
}

export default function Logo({ variant = "small" }: { variant?: "small" | "large" }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const clickable = !isSetupPath(pathname);

  const content =
    variant === "large" ? (
      <>
        <CupLogo size={96} />
        <span className="logo-text large">Cup<span>Fit</span></span>
      </>
    ) : (
      <>
        <CupLogo size={40} />
        <span className="logo-text">Cup<span>Fit</span></span>
      </>
    );

  if (!clickable) {
    // 누를 수 없는 로고: 버튼이 아니라 그냥 그림이라 손가락 커서도 안 나와요
    return <div className={`logo ${variant}`} aria-label="CupFit">{content}</div>;
  }

  function onClick(e: MouseEvent<HTMLButtonElement>) {
    if (pathname === "/home") scrollToTop(e.currentTarget);
    else navigate("/home");
  }

  return (
    <button type="button" className={`logo ${variant} clickable`} aria-label="CupFit 홈으로" onClick={onClick}>
      {content}
    </button>
  );
}

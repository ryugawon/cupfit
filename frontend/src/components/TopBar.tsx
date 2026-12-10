// 컴퓨터 상단 메뉴 바 (1024px 이상): 로고 · 탭 · 가게 이름과 설정
import { Link, useLocation } from "react-router-dom";
import Logo from "./Logo";
import { isTabActive, NAV_TABS } from "./nav";

export default function TopBar({ storeName }: { storeName: string }) {
  const { pathname } = useLocation();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Logo />
        <nav className="topnav" aria-label="상단 메뉴">
          {NAV_TABS.map((t) => {
            const active = isTabActive(t, pathname);
            return (
              <Link key={t.to} to={t.to} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="topbar-right">
          {storeName && <span className="topbar-store">{storeName}</span>}
          {/* 설정: 가게 이름·파는 메뉴는 메뉴 화면에서 바꿔요 */}
          <Link to="/menu" className="topbar-settings" aria-label="설정" title="설정 (가게 이름 · 파는 메뉴)">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}

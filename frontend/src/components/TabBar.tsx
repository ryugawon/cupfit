// 모바일 하단 탭 바 (1024px 미만)
import { Link, useLocation } from "react-router-dom";
import { isTabActive, NAV_TABS } from "./nav";

export default function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav className="tabbar" aria-label="하단 탭">
      {NAV_TABS.map((t) => {
        const active = isTabActive(t, pathname);
        return (
          <Link key={t.to} to={t.to} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            <span className="icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={t.icon} />
              </svg>
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

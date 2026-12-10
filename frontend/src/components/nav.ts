// 탭 목록 — 모바일 하단 탭 바와 컴퓨터 상단 메뉴가 함께 써요.
export type NavTab = { to: string; match: string[]; label: string; icon: string };

export const NAV_TABS: NavTab[] = [
  { to: "/home", match: ["/home", "/promo", "/upload"], label: "홈", icon: "M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z" },
  { to: "/forecast", match: ["/forecast"], label: "예측", icon: "M4 19h16M7 16V11M12 16V7M17 16v-3" },
  { to: "/order", match: ["/order"], label: "발주", icon: "M5 6h2l2 9h8l2-6H8M10 19h.01M16 19h.01" },
  { to: "/stock", match: ["/stock"], label: "재고", icon: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" },
  { to: "/menu", match: ["/menu"], label: "메뉴", icon: "M6 7h12M6 12h12M6 17h8" },
];

/** 지금 주소가 이 탭에 속하는지 (예: /menu/3 은 메뉴 탭) */
export const isTabActive = (tab: NavTab, pathname: string) =>
  tab.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));

// 항상 01부터: 새로고침·다시 열기 → 01, 01 다음은 온보딩 여부로 결정,
// 01에서 모바일↔PC를 바꿔도 01 그대로, 다른 화면에서 바꾸면 그 화면 그대로
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { isIntroSeen, markIntroSeen, resetIntro } from "../lib/intro";
import { DESKTOP_EXIT_MS, MOBILE_EXIT_MS } from "../pages/Welcome";

// ----- 가짜 화면 폭 (창 크기 바꾸기 흉내) -----
let wide = true;
const listeners = new Set<() => void>();
function installMatchMedia() {
  window.matchMedia = ((query: string) => ({
    get matches() { return query.includes("1024") ? wide : false; },
    media: query,
    onchange: null,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  })) as unknown as typeof window.matchMedia;
}
function resize(toWide: boolean) {
  wide = toWide;
  act(() => listeners.forEach((cb) => cb()));
}

vi.mock("../api/client", () => ({
  ApiError: class extends Error {},
  api: {
    status: vi.fn(async () => ({ store_name: "하윤커피", onboarded: true, has_sales: true, last_sales_date: "2026-12-10", today: "2026-12-11", is_sample: false })),
    briefing: vi.fn(async () => ({
      store_name: "하윤커피", is_sample: false, today: "2026-12-11", tomorrow: "2026-12-12", tomorrow_label: "12.12 (토)",
      is_weekend: true, has_sales: true, last_sales_date: "2026-12-10", bake: [], bake_adopted: false,
      orders: { supplier_count: 0, item_count: 0, lines: [], missing_stock: false },
      leftovers: [], closing_entered_today: true,
      yesterday: { date: "2026-12-10", date_label: "12.10 (목)", status: "no_sales", items: [] },
    })),
    forecast: vi.fn(async () => ({ target_date: "2026-12-12", date_label: "12.12 (토)", weekday: "토", basis: "same_weekday", weeks_used: 4, weeks_wanted: 4, weekday_effect: 18, accuracy: 91, items: [] })),
    menus: vi.fn(async () => []),
    inventory: vi.fn(async () => ({ date: "2026-12-11", date_label: "12.11 (금)", saved: false, desserts: [], ingredients: [] })),
    ingredientsPreview: vi.fn(async () => ({ ingredients: [] })),
    loadSample: vi.fn(async () => ({ is_sample: true })),
  },
}));

function Where() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}
/** 브라우저로 이 주소를 새로 열거나 새로고침한 것처럼 (01을 아직 안 지난 상태) */
function reloadAt(path: string) {
  resetIntro();
  render(<MemoryRouter initialEntries={[path]}><App /><Where /></MemoryRouter>);
}
/** 이번 방문에 이미 01을 지난 상태로 이 화면을 보고 있을 때 */
function visitAt(path: string) {
  markIntroSeen();
  render(<MemoryRouter initialEntries={[path]}><App /><Where /></MemoryRouter>);
}
const path = () => screen.getByTestId("path").textContent;
const start = () => screen.getByTestId("intro");
const tick = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };
const pick = (label: "모바일" | "PC") => fireEvent.click(screen.getByRole("button", { name: label }));

beforeEach(() => {
  wide = true;
  listeners.clear();
  installMatchMedia();
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  // @ts-expect-error 다른 테스트 파일에 영향이 없게 가짜 matchMedia 제거
  delete window.matchMedia;
});

describe("새로고침·다시 열기 → 항상 01부터", () => {
  it("온보딩을 끝낸 사람이 /home 에서 새로고침해도 01이 먼저 나와요", () => {
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/home");
    expect(path()).toBe("/start");
    expect(screen.getByText("감 말고, 내일 몇 개.")).toBeInTheDocument();
  });

  it("어느 주소로 들어와도(/forecast, /, 모르는 주소) 01부터", () => {
    localStorage.setItem("cupfit.onboarded", "1");
    for (const p of ["/forecast", "/", "/nothing-here"]) {
      reloadAt(p);
      expect(path()).toBe("/start");
      document.body.innerHTML = "";
    }
  });

  it("온보딩을 끝낸 사람은 01을 누르면 /home 으로 (새로고침했던 주소가 아니라)", async () => {
    vi.useFakeTimers();
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/forecast");
    fireEvent.click(start());
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/home");
  });

  it("온보딩을 아직 안 끝낸 사람은 01을 누르면 /onboarding/menu", async () => {
    vi.useFakeTimers();
    reloadAt("/home");
    fireEvent.click(start());
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/onboarding/menu");
  });

  it("01은 한 번 지나가면 같은 방문 중에는 다시 안 나와요 (/start 로 와도 다음 화면으로)", async () => {
    vi.useFakeTimers();
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/start");
    fireEvent.click(start());
    await tick(DESKTOP_EXIT_MS);
    expect(isIntroSeen()).toBe(true);
    document.body.innerHTML = "";
    visitAt("/start"); // 예: 뒤로 가기로 /start 에 다시 옴
    expect(path()).toBe("/home");
  });
});

describe("01에서 모바일 ↔ PC 를 바꿔도 01 그대로", () => {
  it("전환 버튼으로 바꾸면 모드에 맞는 01로 바뀌고, 사라지거나 넘어가지 않아요", async () => {
    vi.useFakeTimers();
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/start");
    expect(start()).toHaveClass("intro"); // PC 01
    pick("모바일");
    expect(path()).toBe("/start");
    expect(start()).toHaveClass("start", "mobile"); // 모바일 01
    expect(start()).not.toHaveClass("leaving");
    pick("PC");
    expect(start()).toHaveClass("intro");
    expect(start()).not.toHaveClass("leaving");
    await tick(2000); // 시간이 지나도 저절로 넘어가지 않아요
    expect(path()).toBe("/start");
    expect(isIntroSeen()).toBe(false);
  });

  it("창 크기를 줄였다 늘려도 01 그대로", async () => {
    vi.useFakeTimers();
    reloadAt("/start");
    resize(false);
    expect(start()).toHaveClass("mobile");
    resize(true);
    expect(start()).toHaveClass("intro");
    await tick(2000);
    expect(path()).toBe("/start");
    expect(start()).not.toHaveClass("leaving");
  });

  it("바꾼 뒤에 누르면 한 번만, 바뀐 모드의 효과로 넘어가요", async () => {
    vi.useFakeTimers();
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/start");
    pick("모바일");
    fireEvent.click(start());
    expect(start()).toHaveClass("leaving", "fade");
    await tick(MOBILE_EXIT_MS);
    expect(path()).toBe("/home");
  });

  it("사라지는 도중에 모드를 바꿔도 효과는 한 번만 이어지고 다음 화면으로 가요", async () => {
    vi.useFakeTimers();
    localStorage.setItem("cupfit.onboarded", "1");
    reloadAt("/start");
    fireEvent.click(start());
    pick("모바일");
    expect(start()).toHaveClass("leaving"); // 다시 처음부터 01이 되지 않아요
    fireEvent.click(start()); // 또 눌러도 무시
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/home");
  });
});

describe("01을 지난 뒤 모드를 바꾸면 보던 화면 그대로", () => {
  beforeEach(() => localStorage.setItem("cupfit.onboarded", "1"));

  it("홈에서 모바일 ↔ PC 를 바꾸면 홈에 그대로 있어요", async () => {
    visitAt("/home");
    expect(await screen.findByText("내일 준비, 딱 맞게")).toBeInTheDocument();
    pick("모바일");
    expect(path()).toBe("/home");
    expect(screen.getByRole("navigation", { name: "하단 탭" })).toBeInTheDocument();
    pick("PC");
    expect(path()).toBe("/home");
    expect(screen.getByRole("navigation", { name: "상단 메뉴" })).toBeInTheDocument();
    expect(screen.queryByTestId("intro")).toBeNull();
  });

  it("창 크기가 바뀌어도 보던 화면(예측) 그대로", async () => {
    visitAt("/forecast");
    resize(false);
    resize(true);
    expect(path()).toBe("/forecast");
    expect(screen.queryByTestId("intro")).toBeNull();
  });

  it("앱 안에서 CupFit 로고를 누르면 01이 아니라 /home", async () => {
    visitAt("/forecast");
    fireEvent.click(await screen.findByRole("button", { name: "CupFit 홈으로" }));
    expect(path()).toBe("/home");
  });
});

// ----- 새로고침하지 않아도 01: 앱으로 돌아올 때 -----
import { isEditingPath, isStaleBuild, RETURN_AFTER_MS } from "../lib/introOnReturn";

function setVisibility(state: "hidden" | "visible") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  act(() => { document.dispatchEvent(new Event("visibilitychange")); });
}

describe("새로고침하지 않아도 앱으로 돌아오면 01부터", () => {
  beforeEach(() => localStorage.setItem("cupfit.onboarded", "1"));
  afterEach(() => setVisibility("visible"));

  it("다른 앱·탭에 30초 넘게 있다가 돌아오면 01이 먼저 나와요", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    visitAt("/home");
    await screen.findByText("내일 준비, 딱 맞게");
    setVisibility("hidden");
    await tick(RETURN_AFTER_MS);
    setVisibility("visible");
    expect(path()).toBe("/start");
    expect(isIntroSeen()).toBe(false);
    // 01을 누르면 다시 홈으로
    fireEvent.click(start());
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/home");
  });

  it("잠깐(30초 안) 다녀오면 보던 화면 그대로", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    visitAt("/forecast");
    setVisibility("hidden");
    await tick(RETURN_AFTER_MS - 1000);
    setVisibility("visible");
    expect(path()).toBe("/forecast");
  });

  it("뒤로 가기 등으로 저장된 화면을 다시 꺼내 보여줄 때(pageshow)도 01부터", () => {
    visitAt("/order");
    const e = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(e, "persisted", { value: true });
    act(() => { window.dispatchEvent(e); });
    expect(path()).toBe("/start");
  });

  it("입력 중인 화면(마감 재고·온보딩·엑셀 올리기·메뉴 수정)은 오래 다녀와도 그대로", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    visitAt("/stock");
    setVisibility("hidden");
    await tick(RETURN_AFTER_MS * 10);
    setVisibility("visible");
    expect(path()).toBe("/stock");
    for (const p of ["/onboarding/menu", "/onboarding/upload", "/upload", "/menu/3/edit", "/stock"]) expect(isEditingPath(p)).toBe(true);
    for (const p of ["/home", "/forecast", "/order", "/menu", "/promo"]) expect(isEditingPath(p)).toBe(false);
  });
});

describe("새 버전 자동 반영", () => {
  const html = (file: string) => `<!doctype html><script type="module" src="/cupfit/assets/${file}"></script>`;
  it("서버의 최신 페이지에 지금 코드 파일이 없으면 새 버전이에요", () => {
    expect(isStaleBuild(html("index-NEW.js"), "https://ryugawon.github.io/cupfit/assets/index-OLD.js")).toBe(true);
    expect(isStaleBuild(html("index-OLD.js"), "https://ryugawon.github.io/cupfit/assets/index-OLD.js")).toBe(false);
    expect(isStaleBuild("오류 페이지", "https://ryugawon.github.io/cupfit/assets/index-OLD.js")).toBe(false); // 이상한 응답이면 새로고침 안 함
  });
});

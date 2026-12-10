// 화면 이동 테스트: 버튼·탭을 누르면 맞는 주소(화면)로 넘어가는지 확인해요.
// 서버(api)는 가짜로 바꿔서, 백엔드 없이도 테스트가 돌아가요.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { api } from "../api/client";
import type { Briefing } from "../api/types";

const briefing: Briefing = {
  store_name: "하윤커피", is_sample: false, today: "2026-12-11", tomorrow: "2026-12-12", tomorrow_label: "12.12 (토)",
  is_weekend: true, has_sales: true, last_sales_date: "2026-12-10",
  bake: [{ menu_id: 1, name: "휘낭시에", category: "dessert", is_baked: true, predicted: 14, low: 12, high: 15, days_used: 4, basis: "same_weekday", adopted: null }],
  bake_adopted: false,
  orders: { supplier_count: 1, item_count: 1, lines: [{ name: "우유 1L", order_packs: 13, pack_name: "팩" }], missing_stock: false },
  leftovers: [{ menu_id: 2, name: "스콘", qty: 4, shelf_life_days: 2 }],
  closing_entered_today: true,
  yesterday: { date: "2026-12-10", date_label: "12.10 (목)", status: "no_sales", items: [] },
};

const menu = { id: 1, name: "휘낭시에", category: "dessert", is_baked: true, is_active: true, price: 3200, shelf_life_days: 3, batch_size: 12 };

vi.mock("../api/client", () => ({
  ApiError: class extends Error {},
  api: {
    status: vi.fn(async () => ({ store_name: "하윤커피", onboarded: true, has_sales: true, last_sales_date: "2026-12-10", today: "2026-12-11", is_sample: false })),
    briefing: vi.fn(async () => briefing),
    adopt: vi.fn(async () => ({ adopted_count: 1 })),
    menus: vi.fn(async () => [menu]),
    ingredientsPreview: vi.fn(async () => ({ ingredients: ["버터"] })),
    selectMenus: vi.fn(async () => ({ menu_count: 1, ingredients: ["버터"] })),
    previewSales: vi.fn(async () => ({ file_name: "s.xlsx", start: "2026-11-13", end: "2026-12-10", days: 28, total_rows: 388, total_qty: 4350, daily_avg: 155, matched_menu_count: 7, file_menu_count: 7, unknown_menus: [], errors: [], error_count: 0 })),
    uploadSales: vi.fn(async () => ({ saved_rows: 196 })),
    forecast: vi.fn(async () => ({ target_date: "2026-12-12", date_label: "12.12 (토)", weekday: "토", basis: "same_weekday", weeks_used: 4, weeks_wanted: 4, weekday_effect: 18, accuracy: 91, items: [] })),
    orders: vi.fn(async () => ({ target_date: "2026-12-12", stock_date: null, suppliers: [], order_supplier_count: 0, order_item_count: 0, missing_stock: false })),
    inventory: vi.fn(async () => ({ date: "2026-12-11", date_label: "12.11 (금)", saved: false, desserts: [], ingredients: [] })),
    menu: vi.fn(async () => ({ ...menu, recipe: [{ ingredient_id: 1, name: "버터", unit: "g", amount: 180, tomorrow_amount: 210 }], tomorrow_qty: 14, tomorrow_label: "12.12 (토)" })),
    loadSample: vi.fn(async () => ({ is_sample: true })),
    exitSample: vi.fn(async () => ({ reset: true })),
    promo: vi.fn(async () => ({ leftover: { menu_id: 2, name: "스콘", qty: 4, shelf_life_days: 2 }, set: { drink: "아메리카노", price: 6500 }, drafts: { instagram: ["인스타 초안"], daangn: ["당근 초안"], naver: ["네이버 초안"] } })),
  },
}));

/** 지금 주소를 화면에 적어두는 작은 도우미 (테스트에서 확인용) */
function Where() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><App /><Where /></MemoryRouter>);
}

const path = () => screen.getByTestId("path").textContent;

describe("처음 실행 (첫 화면 01 → 04)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("앱을 열면 시안 01 사진이 첫 화면으로 보여요 (탭 바 없음)", () => {
    open("/");
    expect(path()).toBe("/");
    expect(screen.getByRole("img", { name: /CupFit 카페 생산·발주 비서/ })).toHaveAttribute("src", "/splash.png");
    expect(screen.queryByRole("navigation", { name: "하단 탭" })).toBeNull();
  });

  it("2초 뒤 자동으로 홈(04)으로 넘어가요", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    localStorage.setItem("cupfit.onboarded", "1");
    open("/");
    act(() => { vi.advanceTimersByTime(1900); });
    expect(path()).toBe("/"); // 아직 2초 전
    act(() => { vi.advanceTimersByTime(200); });
    expect(await screen.findByText("내일 준비, 딱 맞게")).toBeInTheDocument();
    expect(path()).toBe("/home");
  });

  it("사진을 누르면 기다리지 않고 바로 홈으로", async () => {
    localStorage.setItem("cupfit.onboarded", "1");
    open("/");
    fireEvent.click(screen.getByRole("button", { name: /CupFit 첫 화면/ }));
    expect(await screen.findByText("내일 준비, 딱 맞게")).toBeInTheDocument();
    expect(path()).toBe("/home");
  });

  it("처음 여는 사람은 첫 화면 다음에 /start", () => {
    open("/");
    fireEvent.click(screen.getByRole("button", { name: /CupFit 첫 화면/ }));
    expect(path()).toBe("/start");
    expect(screen.queryByRole("navigation", { name: "하단 탭" })).toBeNull(); // 시작 화면엔 탭 바 없음
  });

  it("온보딩 전에 탭 화면 주소로 들어오면 /start 로", () => {
    open("/home");
    expect(path()).toBe("/start");
  });
});

describe("온보딩 버튼", () => {
  beforeEach(() => localStorage.clear());

  it("시작하기 → 메뉴 선택 → 업로드 → 홈, 그리고 완료를 기억해요", async () => {
    open("/start");
    fireEvent.click(screen.getByRole("button", { name: "내일 몇 개 구울지 알아보기" }));
    await waitFor(() => expect(path()).toBe("/onboarding/menu")); // 페이드아웃이 끝나면 이동
    expect(screen.queryByRole("navigation", { name: "하단 탭" })).toBeNull();

    // 이미 '사용 중'인 메뉴는 선택된 상태로 시작해요
    const item = await screen.findByRole("button", { name: /휘낭시에/ });
    expect(item).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await screen.findByText("최근 판매 기록을 올려주세요");
    expect(path()).toBe("/onboarding/upload");

    const file = new File(["x"], "sales.xlsx");
    fireEvent.change(screen.getByLabelText("판매 엑셀 파일 선택"), { target: { files: [file] } });
    await screen.findByText("읽어온 내용");
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await screen.findByText("내일 준비, 딱 맞게");
    expect(path()).toBe("/home");
    expect(localStorage.getItem("cupfit.onboarded")).toBe("1");
  });
});

describe("탭 화면 버튼", () => {
  beforeEach(() => localStorage.setItem("cupfit.onboarded", "1"));

  it("홈 '발주 리스트 보기' → /order", async () => {
    open("/home");
    fireEvent.click(await screen.findByText("발주 리스트 보기 ›"));
    expect(path()).toBe("/order");
    expect(await screen.findByText("오늘 밤 발주")).toBeInTheDocument();
  });

  it("홈 '홍보글 초안 보기' → /promo, '← 뒤로' → /home", async () => {
    open("/home");
    fireEvent.click(await screen.findByText("홍보글 초안 보기 ›"));
    expect(path()).toBe("/promo");
    expect(await screen.findByText("인스타 초안")).toBeInTheDocument();
    fireEvent.click(screen.getByText("당근 소식"));
    expect(screen.getByTestId("draft")).toHaveTextContent("당근 초안");
    fireEvent.click(screen.getByText("← 뒤로"));
    expect(path()).toBe("/home");
  });

  it("메뉴 탭에서 메뉴를 누르면 레시피 화면으로", async () => {
    open("/menu");
    fireEvent.click(await screen.findByText("휘낭시에"));
    expect(path()).toBe("/menu/1");
    expect(await screen.findByText("1회 굽기")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /메뉴/, current: "page" })).toBeInTheDocument(); // 메뉴 탭이 초록색
  });

  it.each([
    ["예측", "/forecast", "내일 예측"],
    ["발주", "/order", "오늘 밤 발주"],
    ["재고", "/stock", "마감 재고"],
    ["메뉴", "/menu", "메뉴"],
    ["홈", "/home", "내일 준비, 딱 맞게"],
  ])("하단 탭 '%s' → %s, 누른 탭만 초록색", async (label, to, heading) => {
    open(label === "홈" ? "/menu" : "/home");
    const nav = await screen.findByRole("navigation", { name: "하단 탭" });
    const tab = [...nav.querySelectorAll("a")].find((a) => a.textContent === label)!;
    fireEvent.click(tab);
    expect(path()).toBe(to);
    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
    const active = [...nav.querySelectorAll("a.active")].map((a) => a.textContent);
    expect(active).toEqual([label]);
  });
});

describe("로고가 들어간 실제 화면", () => {
  it("홈 화면 로고는 누를 수 있고, 시작 화면 로고는 누를 수 없어요", async () => {
    localStorage.setItem("cupfit.onboarded", "1");
    open("/home");
    expect(await screen.findByRole("button", { name: "CupFit 홈으로" })).toBeInTheDocument();
  });

  it("시작 화면 로고는 홈으로 가는 링크가 아니에요 (누르면 화면 전체처럼 시작)", () => {
    localStorage.clear();
    open("/start");
    expect(screen.queryByRole("button", { name: "CupFit 홈으로" })).toBeNull();
    expect(path()).toBe("/start");
  });
});

describe("시작 화면 문구", () => {
  beforeEach(() => localStorage.clear());

  it("메인 버튼, 안내 글씨, 샘플 링크가 차례로 있어요", () => {
    open("/start");
    expect(screen.queryByText("3분 만에 시작하기")).toBeNull();
    expect(screen.getByRole("button", { name: "내일 몇 개 구울지 알아보기" })).toHaveClass("btn", "primary");
    expect(screen.getByText("판매 엑셀만 있으면 3분이면 돼요")).toHaveClass("welcome-hint");
    expect(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" })).toHaveClass("welcome-sample");
  });
});

describe("샘플 카페", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(api.loadSample).mockClear();
    vi.mocked(api.exitSample).mockClear();
  });

  it("'샘플 카페로 먼저 둘러보기' → 샘플을 넣고 /home", async () => {
    vi.mocked(api.briefing).mockResolvedValueOnce({ ...briefing, is_sample: true });
    open("/start");
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    expect(await screen.findByText("내일 준비, 딱 맞게")).toBeInTheDocument();
    expect(api.loadSample).toHaveBeenCalledTimes(1);
    expect(path()).toBe("/home");
    expect(localStorage.getItem("cupfit.onboarded")).toBe("1");
    expect(screen.getByRole("button", { name: /샘플 카페로 보는 중/ })).toBeInTheDocument();
  });

  it("샘플이 아니면 홈에 띠가 없어요", async () => {
    localStorage.setItem("cupfit.onboarded", "1");
    open("/home");
    await screen.findByText("내일 준비, 딱 맞게");
    expect(screen.queryByText(/샘플 카페로 보는 중/)).toBeNull();
  });

  it("띠 '내 가게로 시작하기' → 샘플을 지우고 /onboarding/menu", async () => {
    localStorage.setItem("cupfit.onboarded", "1");
    vi.mocked(api.briefing).mockResolvedValueOnce({ ...briefing, is_sample: true });
    open("/home");
    fireEvent.click(await screen.findByRole("button", { name: /내 가게로 시작하기/ }));
    expect(await screen.findByText("파는 메뉴를 골라주세요")).toBeInTheDocument();
    expect(api.exitSample).toHaveBeenCalledTimes(1);
    expect(path()).toBe("/onboarding/menu");
    expect(localStorage.getItem("cupfit.onboarded")).toBeNull();
  });

  it("내 가게 데이터가 이미 있으면 샘플을 넣지 않고 안내해요", async () => {
    vi.mocked(api.loadSample).mockRejectedValueOnce(new Error("이미 내 가게 데이터가 있어서 샘플을 넣지 않았어요."));
    open("/start");
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("이미 내 가게 데이터가 있어서");
    expect(path()).toBe("/start");
  });
});

// 컴퓨터 레이아웃 테스트 (창 폭 1024px 이상)
// 창 폭은 window.matchMedia 를 가짜로 바꿔서 흉내내요. 창 크기 바꾸기도 시험해요.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { api } from "../api/client";
import type { Briefing } from "../api/types";

// ----- 가짜 창 폭 -----
let wide = true;
const listeners = new Set<() => void>();
function installMatchMedia() {
  window.matchMedia = ((query: string) => ({
    get matches() { return wide && query.includes("1024"); },
    media: query,
    onchange: null,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  })) as unknown as typeof window.matchMedia;
}
/** 창 크기를 바꾼 것처럼 */
function resize(toWide: boolean) {
  wide = toWide;
  act(() => listeners.forEach((cb) => cb()));
}

// ----- 가짜 서버 -----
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
const menus = [
  { id: 1, name: "휘낭시에", category: "dessert", is_baked: true, is_active: true, price: 3200, shelf_life_days: 3, batch_size: 12 },
  { id: 2, name: "스콘", category: "dessert", is_baked: true, is_active: true, price: 3500, shelf_life_days: 2, batch_size: 8 },
];

vi.mock("../api/client", () => ({
  ApiError: class extends Error {},
  api: {
    status: vi.fn(async () => ({ store_name: "하윤커피", onboarded: true, has_sales: true, last_sales_date: "2026-12-10", today: "2026-12-11", is_sample: false })),
    briefing: vi.fn(async () => briefing),
    adopt: vi.fn(),
    menus: vi.fn(async () => menus),
    menu: vi.fn(async (id: number) => {
      const m = menus.find((x) => x.id === id)!;
      return { ...m, recipe: [{ ingredient_id: id, name: id === 1 ? "아몬드가루" : "박력분", unit: "g", amount: 120, tomorrow_amount: 140 }], tomorrow_qty: 14, tomorrow_label: "12.12 (토)" };
    }),
    forecast: vi.fn(async () => ({
      target_date: "2026-12-12", date_label: "12.12 (토)", weekday: "토", basis: "same_weekday", weeks_used: 4, weeks_wanted: 4, weekday_effect: 18, accuracy: 91,
      items: [
        { menu_id: 1, name: "휘낭시에", category: "dessert", is_baked: true, predicted: 14, low: 12, high: 15, days_used: 4, basis: "same_weekday", adopted: null },
        { menu_id: 5, name: "아메리카노", category: "drink", is_baked: false, predicted: 72, low: 65, high: 80, days_used: 4, basis: "same_weekday", adopted: null },
      ],
    })),
    orders: vi.fn(async () => ({
      target_date: "2026-12-12", stock_date: "2026-12-11", order_supplier_count: 1, order_item_count: 1, missing_stock: false,
      suppliers: [{ supplier_id: 1, name: "우유 대리점", note: "마감 22:00", order_cycle: "daily", items: [
        { ingredient_id: 1, name: "우유 1L", pack_name: "팩", need_amount: 15369, unit: "ml", need_packs: 16, stock_packs: 3, stock_entered: true, order_packs: 13, days_left: null },
      ] }],
    })),
    inventory: vi.fn(async () => ({
      date: "2026-12-11", date_label: "12.11 (금)", saved: false,
      desserts: [{ item_type: "menu", item_id: 2, name: "스콘", qty: 4, from_date: "2026-12-10" }],
      ingredients: [{ item_type: "ingredient", item_id: 1, name: "우유 1L", qty: 3, from_date: null, pack_name: "팩" }],
    })),
    promo: vi.fn(async () => ({ leftover: { menu_id: 2, name: "스콘", qty: 4, shelf_life_days: 2 }, set: { drink: "아메리카노", price: 6500 }, drafts: { instagram: ["인스타 초안"], daangn: ["당근 초안"], naver: ["네이버 초안"] } })),
    ingredientsPreview: vi.fn(async () => ({ ingredients: [] })),
  },
}));

function Where() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}
function open(path: string) {
  render(<MemoryRouter initialEntries={[path]}><App /><Where /></MemoryRouter>);
}
const path = () => screen.getByTestId("path").textContent;
const topNav = () => screen.queryByRole("navigation", { name: "상단 메뉴" });
const bottomNav = () => screen.queryByRole("navigation", { name: "하단 탭" });

beforeEach(() => {
  wide = true;
  listeners.clear();
  installMatchMedia();
  localStorage.setItem("cupfit.onboarded", "1");
});
afterEach(() => {
  // @ts-expect-error 테스트가 끝나면 가짜 matchMedia를 지워요 (다른 테스트는 모바일로)
  delete window.matchMedia;
});

describe("컴퓨터 상단 메뉴", () => {
  it("로고 · 탭 5개 · 가게 이름 · 설정이 있고, 하단 탭 바는 없어요", async () => {
    open("/home");
    await screen.findByText("내일 준비, 딱 맞게");
    const nav = topNav()!;
    expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual(["홈", "예측", "발주", "재고", "메뉴"]);
    expect(screen.getByText("하윤커피")).toHaveClass("topbar-store");
    expect(screen.getByRole("link", { name: "설정" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "CupFit 홈으로" }).length).toBeGreaterThan(0);
    expect(bottomNav()).toBeNull();
    expect(document.querySelector(".app")).toHaveClass("desktop");
  });

  it("탭을 누르면 이동하고, 지금 탭만 초록(active)이에요", async () => {
    open("/home");
    await screen.findByText("내일 준비, 딱 맞게");
    fireEvent.click(within(topNav()!).getByText("발주"));
    expect(path()).toBe("/order");
    const active = [...topNav()!.querySelectorAll("a.active")].map((a) => a.textContent);
    expect(active).toEqual(["발주"]);
    expect(within(topNav()!).getByText("발주")).toHaveAttribute("aria-current", "page");
  });

  it("상단 로고를 누르면 /home", async () => {
    open("/forecast");
    await screen.findByRole("heading", { name: "내일 예측" });
    fireEvent.click(within(document.querySelector(".topbar") as HTMLElement).getByRole("button", { name: "CupFit 홈으로" }));
    expect(path()).toBe("/home");
  });
});

describe("컴퓨터 화면 내용", () => {
  it("홈: 카드 4개를 2열 그리드로", async () => {
    open("/home");
    await screen.findByText("내일 준비, 딱 맞게");
    const grid = document.querySelector(".home-grid")!;
    expect(grid.querySelectorAll(":scope > .card")).toHaveLength(4);
  });

  it("예측: 표 + 요약 카드", async () => {
    open("/forecast");
    const table = await screen.findByRole("table", { name: "디저트 예측" });
    expect(within(table).getByText("휘낭시에")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "음료 예측" })).toBeInTheDocument();
    expect(screen.getByText("요약")).toBeInTheDocument();
    expect(screen.getByText("디저트 합계")).toBeInTheDocument();
  });

  it("발주: 거래처 표 + 요약 카드", async () => {
    open("/order");
    const table = await screen.findByRole("table", { name: "우유 대리점 발주" });
    expect(within(table).getByText("13팩")).toBeInTheDocument();
    expect(screen.getByText("주문할 곳")).toBeInTheDocument();
  });

  it("재고: 표 안에서 −/+ 로 입력", async () => {
    open("/stock");
    const table = await screen.findByRole("table", { name: "디저트 재고" });
    fireEvent.click(within(table).getByLabelText("스콘 늘리기"));
    expect(within(table).getByLabelText("스콘 수량")).toHaveTextContent("5");
    expect(screen.getByRole("button", { name: "저장하고 내일 예측 받기" })).toBeInTheDocument();
  });

  it("메뉴: 왼쪽 목록 + 오른쪽 레시피, 누르면 바로 바뀌어요", async () => {
    open("/menu");
    const recipe = await screen.findByRole("region", { name: "레시피" });
    expect((await within(recipe).findAllByText("아몬드가루")).length).toBeGreaterThan(0); // 첫 메뉴(휘낭시에)
    fireEvent.click(screen.getByRole("link", { name: /스콘/ }));
    expect(path()).toBe("/menu/2");
    expect((await within(screen.getByRole("region", { name: "레시피" })).findAllByText("박력분")).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /스콘/ })).toHaveClass("selected");
  });

  it("홍보글: 가운데 넓은 카드 + '← 뒤로'", async () => {
    open("/promo");
    expect(await screen.findByText("인스타 초안")).toBeInTheDocument();
    expect(document.querySelector(".page.narrow")).not.toBeNull();
    fireEvent.click(screen.getByText("← 뒤로"));
    expect(path()).toBe("/home");
  });

  it("첫 화면(/): 시안 01 사진을 화면 전체 에스프레소 배경 위에, 카드·메뉴 없이", () => {
    localStorage.clear();
    open("/");
    expect(document.querySelector(".splash-screen > .splash img")).toHaveAttribute("src", "/splash.png");
    expect(document.querySelector(".setup-card")).toBeNull();
    expect(topNav()).toBeNull();
    expect(bottomNav()).toBeNull();
  });

  it("첫 화면(/): 01을 누르면 바로 넘어가요 (처음 쓰는 사람 → 시작 화면)", () => {
    localStorage.clear();
    open("/");
    fireEvent.click(screen.getByRole("button", { name: /CupFit 첫 화면/ }));
    expect(path()).toBe("/start");
  });

  it("첫 화면(/): 온보딩을 끝낸 사람은 01을 누르면 홈으로", () => {
    localStorage.setItem("cupfit.onboarded", "1");
    open("/");
    fireEvent.click(screen.getByRole("button", { name: /CupFit 첫 화면/ }));
    expect(path()).toBe("/home");
  });

  it("시작 화면: 화면 전체를 채우는 인트로, 상단 메뉴 없음", () => {
    localStorage.clear();
    open("/start");
    expect(document.querySelector(".intro-screen > .intro")).not.toBeNull();
    expect(document.querySelector(".setup-card")).toBeNull(); // 카드가 아니라 전체 화면
    expect(topNav()).toBeNull();
    expect(bottomNav()).toBeNull();
  });
});

describe("창 크기 바꾸기", () => {
  it("넓게 ↔ 좁게: 상단 메뉴 ↔ 하단 탭 바가 바로 바뀌어요", async () => {
    open("/forecast");
    await screen.findByRole("table", { name: "디저트 예측" });
    expect(topNav()).not.toBeNull();

    resize(false); // 1024px 미만으로 줄임
    expect(topNav()).toBeNull();
    expect(bottomNav()).not.toBeNull();
    expect(screen.queryByRole("table")).toBeNull(); // 모바일 카드 모양
    expect(path()).toBe("/forecast"); // 주소는 그대로

    resize(true); // 다시 넓힘
    expect(topNav()).not.toBeNull();
    expect(bottomNav()).toBeNull();
    expect(screen.getByRole("table", { name: "디저트 예측" })).toBeInTheDocument();
  });
});

// api 모킹이 쓰였는지 (타입 import 유지용)
void api;

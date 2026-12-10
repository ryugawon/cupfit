// "모바일 | PC" 전환 버튼 테스트
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { resetIntro } from "../lib/intro";

// ----- 가짜 화면 폭 -----
let wide = true;
const listeners = new Set<() => void>();
window.matchMedia = ((query: string) => ({
  get matches() { return wide; },
  media: query,
  onchange: null,
  addEventListener: (_: string, cb: () => void) => listeners.add(cb),
  removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  addListener: () => undefined,
  removeListener: () => undefined,
  dispatchEvent: () => true,
})) as unknown as typeof window.matchMedia;
function resize(toWide: boolean) {
  wide = toWide;
  act(() => listeners.forEach((cb) => cb()));
}

// ----- 가짜 서버 (홈 화면에 필요한 만큼만) -----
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
  },
}));

function open(path = "/home") {
  if (path === "/start") resetIntro(); // 새로 연 것처럼 01부터
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}
const toggle = () => screen.queryByRole("group", { name: "화면 보기 전환" });
const btn = (label: string) => screen.getByRole("button", { name: label });
const app = () => document.querySelector(".app")!;
const topNav = () => screen.queryByRole("navigation", { name: "상단 메뉴" });
const bottomNav = () => screen.queryByRole("navigation", { name: "하단 탭" });

beforeEach(() => {
  wide = true;
  localStorage.clear();
  localStorage.setItem("cupfit.onboarded", "1");
});

describe("모바일 | PC 전환 버튼", () => {
  it("넓은 화면 기본값은 자동 → PC, 'PC'가 초록(선택)이에요", async () => {
    open();
    await screen.findByText("내일 준비, 딱 맞게");
    expect(toggle()).not.toBeNull();
    expect(btn("PC")).toHaveAttribute("aria-pressed", "true");
    expect(btn("PC")).toHaveClass("on");
    expect(btn("모바일")).toHaveAttribute("aria-pressed", "false");
    expect(app()).toHaveClass("desktop");
    expect(topNav()).not.toBeNull();
  });

  it("'모바일'을 누르면 휴대폰 테두리 + 하단 탭 바, 그리고 저장돼요", async () => {
    open();
    await screen.findByText("내일 준비, 딱 맞게");
    fireEvent.click(btn("모바일"));
    expect(app()).toHaveClass("phone");
    expect(app()).not.toHaveClass("desktop");
    expect(bottomNav()).not.toBeNull();
    expect(topNav()).toBeNull();
    expect(btn("모바일")).toHaveClass("on");
    expect(localStorage.getItem("cupfit.viewMode")).toBe("mobile");
  });

  it("'PC'를 누르면 다시 넓은 대시보드", async () => {
    localStorage.setItem("cupfit.viewMode", "mobile");
    open();
    await screen.findByText("내일 준비, 딱 맞게");
    fireEvent.click(btn("PC"));
    expect(app()).toHaveClass("desktop");
    expect(topNav()).not.toBeNull();
    expect(localStorage.getItem("cupfit.viewMode")).toBe("pc");
  });

  it("새로고침해도(다시 열어도) 고른 모드가 유지돼요", async () => {
    const first = open();
    await screen.findByText("내일 준비, 딱 맞게");
    fireEvent.click(btn("모바일"));
    first.unmount(); // 앱을 닫았다가
    open(); // 다시 열기
    await screen.findByText("내일 준비, 딱 맞게");
    expect(app()).toHaveClass("phone");
    expect(btn("모바일")).toHaveAttribute("aria-pressed", "true");
  });

  it("시작·온보딩 화면에도 버튼이 떠 있어요", () => {
    localStorage.clear();
    open("/start");
    expect(toggle()).not.toBeNull();
  });
});

describe("실제 휴대폰 크기 (1024px 미만)", () => {
  it("버튼을 숨기고, PC를 골라뒀어도 모바일로만 보여요", async () => {
    wide = false;
    localStorage.setItem("cupfit.viewMode", "pc");
    open();
    await screen.findByText("내일 준비, 딱 맞게");
    expect(toggle()).toBeNull();
    expect(app()).not.toHaveClass("desktop");
    expect(app()).not.toHaveClass("phone"); // 진짜 휴대폰이라 테두리도 없음
    expect(bottomNav()).not.toBeNull();
  });

  it("넓은 창을 좁히면 버튼이 사라지고 모바일, 다시 넓히면 고른 모드로", async () => {
    localStorage.setItem("cupfit.viewMode", "mobile");
    open();
    await screen.findByText("내일 준비, 딱 맞게");
    expect(app()).toHaveClass("phone");

    resize(false);
    expect(toggle()).toBeNull();
    expect(app()).not.toHaveClass("phone");
    expect(bottomNav()).not.toBeNull();

    resize(true);
    expect(toggle()).not.toBeNull();
    expect(app()).toHaveClass("phone"); // 저장해 둔 '모바일' 그대로
  });
});

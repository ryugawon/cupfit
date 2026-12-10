// 시작 화면(/start) 인트로 테스트: PC 전체 화면 + 사라지는 효과, 모바일 페이드아웃
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { resetIntro } from "../lib/intro";
import { api } from "../api/client";
import { DESKTOP_EXIT_MS, MOBILE_EXIT_MS } from "../pages/Welcome";

// ----- 가짜 화면 폭 / '동작 줄이기' 설정 -----
let wide = true;
let reduced = false;
function installMatchMedia() {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("1024") ? wide : query.includes("reduce") ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  })) as unknown as typeof window.matchMedia;
}

vi.mock("../api/client", () => ({
  ApiError: class extends Error {},
  api: {
    status: vi.fn(async () => ({ store_name: "하윤커피", onboarded: true, has_sales: true, last_sales_date: "2026-12-10", today: "2026-12-11", is_sample: true })),
    briefing: vi.fn(async () => ({
      store_name: "하윤커피", is_sample: true, today: "2026-12-11", tomorrow: "2026-12-12", tomorrow_label: "12.12 (토)",
      is_weekend: true, has_sales: true, last_sales_date: "2026-12-10", bake: [], bake_adopted: false,
      orders: { supplier_count: 0, item_count: 0, lines: [], missing_stock: false },
      leftovers: [], closing_entered_today: true,
      yesterday: { date: "2026-12-10", date_label: "12.10 (목)", status: "no_sales", items: [] },
    })),
    menus: vi.fn(async () => []),
    ingredientsPreview: vi.fn(async () => ({ ingredients: [] })),
    loadSample: vi.fn(async () => ({ is_sample: true })),
  },
}));

function Where() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}
function open() {
  resetIntro(); // 새로 연 것처럼 01부터
  render(<MemoryRouter initialEntries={["/start"]}><App /><Where /></MemoryRouter>);
}
const path = () => screen.getByTestId("path").textContent;
const intro = () => screen.getByTestId("intro");
/** 시간을 ms만큼 흘려보내기 (가짜 시계) */
const tick = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); };

beforeEach(() => {
  vi.useFakeTimers();
  wide = true;
  reduced = false;
  installMatchMedia();
  localStorage.clear();
  vi.mocked(api.loadSample).mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  // @ts-expect-error 다른 테스트 파일에 영향이 없게 가짜 matchMedia 제거
  delete window.matchMedia;
});

describe("PC 시작 화면 (1024px 이상)", () => {
  it("화면 전체 인트로에 시안 01의 내용이 순서대로 있어요", () => {
    open();
    expect(intro()).toHaveClass("intro");
    expect(document.querySelector(".start-screen")).not.toBeNull();
    expect(screen.getByRole("img", { name: "CupFit 컵 아이콘" })).toBeInTheDocument();
    const title = screen.getByRole("heading", { level: 1 });
    expect(title).toHaveTextContent("CupFit");
    expect(title.querySelector(".cup")).toHaveTextContent("Cup");
    expect(title.querySelector(".fit")).toHaveTextContent("Fit");
    expect(screen.getByText("감 말고, 내일 몇 개.")).toHaveClass("start-tagline");
    expect(screen.getByText("판매 기록으로 내일 굽기·발주 수량을 매일 저녁 알려드려요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "내일 몇 개 구울지 알아보기" })).toBeInTheDocument();
    expect(screen.getByText("판매 엑셀만 있으면 3분이면 돼요")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" })).toBeInTheDocument();
    expect(screen.getByText("아무 곳이나 눌러서 시작")).toHaveClass("intro-tap");
    // 로고 → 문구 → 버튼 순서로 올라오기
    expect([...document.querySelectorAll(".rise")].map((el) => el.className)).toEqual([
      "start-brand rise rise-1", "start-copy rise rise-2", "start-actions rise rise-3",
    ]);
  });

  it("아무 곳이나 누르면 0.7초 효과 뒤 처음 쓰는 사람은 /onboarding/menu", async () => {
    open();
    fireEvent.click(screen.getByText("감 말고, 내일 몇 개."));
    expect(intro()).toHaveClass("leaving");
    await tick(DESKTOP_EXIT_MS - 1);
    expect(path()).toBe("/start"); // 효과 중엔 아직 그대로
    await tick(1);
    expect(path()).toBe("/onboarding/menu");
    expect(document.querySelector("main.screen")).toHaveClass("fade-in"); // 다음 화면 페이드인
  });

  it("온보딩을 끝낸 사람은 /home", async () => {
    localStorage.setItem("cupfit.onboarded", "1");
    open();
    fireEvent.click(screen.getByRole("button", { name: "내일 몇 개 구울지 알아보기" }));
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/home");
  });

  it("Enter 키로도 시작해요", async () => {
    open();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(intro()).toHaveClass("leaving");
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/onboarding/menu");
  });

  it("버튼에 초점이 있을 때 누른 Enter는 그 버튼이 처리해요 (화면 전체 시작 X)", () => {
    open();
    fireEvent.keyDown(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }), { key: "Enter" });
    expect(intro()).not.toHaveClass("leaving");
  });

  it("샘플 링크는 화면 전체 클릭이 같이 실행되지 않고, 샘플로 /home", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    expect(intro()).toHaveClass("leaving");
    await tick(DESKTOP_EXIT_MS);
    expect(api.loadSample).toHaveBeenCalledTimes(1);
    expect(path()).toBe("/home"); // /onboarding/menu 가 아니라
    expect(localStorage.getItem("cupfit.onboarded")).toBe("1");
  });

  it("효과 중에 여러 번 눌러도 한 번만 실행돼요", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    fireEvent.click(intro());
    fireEvent.click(screen.getByRole("button", { name: "내일 몇 개 구울지 알아보기" }));
    fireEvent.keyDown(window, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    await tick(DESKTOP_EXIT_MS);
    expect(api.loadSample).toHaveBeenCalledTimes(1);
    expect(path()).toBe("/home"); // 처음 누른 샘플대로
  });

  it("샘플이 거절되면 화면을 되돌리고 안내해요", async () => {
    vi.mocked(api.loadSample).mockRejectedValueOnce(new Error("이미 내 가게 데이터가 있어서 샘플을 넣지 않았어요."));
    open();
    fireEvent.click(screen.getByRole("button", { name: "샘플 카페로 먼저 둘러보기 ›" }));
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/start");
    expect(intro()).not.toHaveClass("leaving");
    expect(screen.getByRole("alert")).toHaveTextContent("이미 내 가게 데이터가 있어서");
  });

  it("'동작 줄이기'가 켜져 있으면 이동·축소 없이 페이드만 (reduced-motion)", async () => {
    reduced = true;
    open();
    expect(intro()).toHaveClass("reduced-motion");
    fireEvent.click(intro());
    expect(intro()).toHaveClass("leaving");
    await tick(DESKTOP_EXIT_MS);
    expect(path()).toBe("/onboarding/menu");
  });
});

describe("모바일 시작 화면 (1024px 미만)", () => {
  beforeEach(() => { wide = false; });

  it("지금 모습 그대로이고, 누르면 페이드아웃 뒤 이동해요", async () => {
    open();
    expect(intro()).toHaveClass("start", "mobile");
    expect(document.querySelector(".intro")).toBeNull(); // PC 인트로가 아니에요
    expect(document.querySelector(".setup-card")).toBeNull(); // 카드 없이 화면 전체
    expect(screen.getByRole("img", { name: "CupFit 컵 아이콘" })).toBeInTheDocument(); // 시안 01처럼 컵 + 로고
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("CupFit");
    expect(document.querySelector(".rise")).toBeNull(); // 올라오는 효과는 PC만
    expect(screen.queryByText("아무 곳이나 눌러서 시작")).toBeNull();
    fireEvent.click(intro());
    expect(intro()).toHaveClass("leaving", "fade");
    await tick(MOBILE_EXIT_MS - 1);
    expect(path()).toBe("/start");
    await tick(1);
    expect(path()).toBe("/onboarding/menu");
  });
});

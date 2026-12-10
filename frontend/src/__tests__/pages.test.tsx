import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { Briefing, Orders } from "../api/types";
import { HomeView } from "../pages/Home";
import { OrdersView } from "../pages/Orders";

const briefing: Briefing = {
  store_name: "하윤커피",
  is_sample: false,
  today: "2026-12-11",
  tomorrow: "2026-12-12",
  tomorrow_label: "12.12 (토)",
  is_weekend: true,
  has_sales: true,
  last_sales_date: "2026-12-10",
  bake: [
    { menu_id: 1, name: "휘낭시에", category: "dessert", is_baked: true, predicted: 14, low: 12, high: 15, days_used: 4, basis: "same_weekday", adopted: null },
  ],
  bake_adopted: false,
  orders: { supplier_count: 2, item_count: 2, lines: [{ name: "우유 1L", order_packs: 13, pack_name: "팩" }, { name: "버터 450g", order_packs: 1, pack_name: "개" }], missing_stock: false },
  leftovers: [{ menu_id: 2, name: "스콘", qty: 4, shelf_life_days: 2 }],
  closing_entered_today: true,
  yesterday: { date: "2026-12-10", date_label: "12.10 (목)", status: "ok", source: "saved", items: [{ menu_id: 1, name: "휘낭시에", recommended: 12, actual: 11, verdict: "거의 딱 맞았어요" }] },
};

describe("홈 브리핑", () => {
  it("카드 4개를 보여줘요", () => {
    const onAdopt = vi.fn();
    render(<MemoryRouter><HomeView data={briefing} onAdopt={onAdopt} /></MemoryRouter>);
    expect(screen.getByText("하윤커피 사장님, 오늘도 수고하셨어요")).toBeInTheDocument();
    expect(screen.getByText("내일 12.12 (토)")).toBeInTheDocument();
    expect(screen.getByText("12~15")).toBeInTheDocument();
    expect(screen.getByText("2곳 · 2품목")).toBeInTheDocument();
    expect(screen.getByText("13팩")).toBeInTheDocument();
    expect(screen.getByText("오늘 남은 스콘 4개")).toBeInTheDocument();
    expect(screen.getByText("거의 딱 맞았어요")).toBeInTheDocument();
    fireEvent.click(screen.getByText("모두 채택"));
    expect(onAdopt).toHaveBeenCalled();
  });

  it("판매 기록이 없는 첫날에도 깨지지 않아요", () => {
    const empty: Briefing = {
      ...briefing, has_sales: false, bake: [], leftovers: [], closing_entered_today: false,
      orders: { supplier_count: 0, item_count: 0, lines: [], missing_stock: true },
      yesterday: { ...briefing.yesterday, status: "no_sales", items: [] },
    };
    render(<MemoryRouter><HomeView data={empty} onAdopt={() => undefined} /></MemoryRouter>);
    expect(screen.getByText(/판매 기록을 올리면 추천이 나와요/)).toBeInTheDocument();
    expect(screen.getByText("오늘 마감 재고를 아직 안 넣었어요")).toBeInTheDocument();
  });
});

describe("발주 화면", () => {
  const orders: Orders = {
    target_date: "2026-12-12", stock_date: "2026-12-11", order_supplier_count: 1, order_item_count: 1, missing_stock: false,
    suppliers: [{
      supplier_id: 1, name: "우유 대리점", note: "마감 22:00", order_cycle: "daily",
      items: [
        { ingredient_id: 1, name: "우유 1L", pack_name: "팩", need_amount: 15369, unit: "ml", need_packs: 16, stock_packs: 3, stock_entered: true, order_packs: 13, days_left: null },
        { ingredient_id: 2, name: "생크림 1L", pack_name: "팩", need_amount: 500, unit: "ml", need_packs: 1, stock_packs: 1, stock_entered: true, order_packs: 0, days_left: null },
      ],
    }],
  };

  it("필요·재고·주문량을 보여주고 메시지를 복사해요", () => {
    const onCopy = vi.fn();
    render(<MemoryRouter><OrdersView orders={orders} storeName="하윤커피" onCopy={onCopy} /></MemoryRouter>);
    expect(screen.getByText("필요 16 · 재고 3")).toBeInTheDocument();
    expect(screen.getByText("13팩")).toBeInTheDocument();
    expect(screen.getByText("주문 안 함")).toBeInTheDocument();
    fireEvent.click(screen.getByText("카톡 주문 메시지 복사"));
    expect(onCopy.mock.calls[0][0]).toContain("- 우유 1L 13팩");
  });
});

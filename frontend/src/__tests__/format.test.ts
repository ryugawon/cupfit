import { describe, expect, it } from "vitest";
import { amountText, orderMessage, percentOf, shortDate, won } from "../lib/format";

describe("format", () => {
  it("금액·날짜·양 표시", () => {
    expect(won(3200)).toBe("3,200원");
    expect(shortDate("2026-11-13")).toBe("11.13");
    expect(amountText(18, "g")).toBe("18g");
    expect(amountText(2.333, "ml")).toBe("2.3ml");
  });

  it("범위 막대 위치는 0~100% 사이", () => {
    expect(percentOf(5, 20)).toBe(25);
    expect(percentOf(50, 20)).toBe(100);
    expect(percentOf(3, 0)).toBe(0);
  });

  it("주문 메시지는 주문량이 있는 줄만 넣어요", () => {
    const msg = orderMessage("하윤커피", "우유 대리점", [
      { name: "우유 1L", order_packs: 13, pack_name: "팩" },
      { name: "생크림 1L", order_packs: 0, pack_name: "팩" },
    ]);
    expect(msg).toContain("- 우유 1L 13팩");
    expect(msg).not.toContain("생크림");
    expect(orderMessage("", "x", [{ name: "a", order_packs: 0, pack_name: "개" }])).toBe("");
  });
});

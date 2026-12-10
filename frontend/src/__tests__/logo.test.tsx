// CupFit 로고 테스트: 어느 화면에서 누르면 어떻게 되는지
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import Logo from "../components/Logo";
import { resetIntro } from "../lib/intro";

function Where() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

/** 실제 앱처럼 스크롤 영역(.screen) 안에 로고를 넣어서 그려요 */
function open(path: string) {
  if (path === "/start") resetIntro(); // 새로 연 것처럼 01부터
  render(
    <MemoryRouter initialEntries={[path]}>
      <main className="screen" data-testid="screen">
        <Routes>
          <Route path="*" element={<Logo />} />
        </Routes>
      </main>
      <Where />
    </MemoryRouter>,
  );
}

const path = () => screen.getByTestId("path").textContent;

afterEach(() => vi.restoreAllMocks());

describe("CupFit 로고", () => {
  it.each(["/forecast", "/order", "/stock", "/menu", "/menu/1", "/promo"])("%s 에서 누르면 /home 으로", (from) => {
    open(from);
    fireEvent.click(screen.getByRole("button", { name: "CupFit 홈으로" }));
    expect(path()).toBe("/home");
  });

  it("이미 홈이면 이동하지 않고 맨 위로 스크롤만 해요", () => {
    const scrollTo = vi.fn();
    Element.prototype.scrollTo = scrollTo as unknown as typeof Element.prototype.scrollTo;
    open("/home");
    fireEvent.click(screen.getByRole("button", { name: "CupFit 홈으로" }));
    expect(path()).toBe("/home");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(scrollTo.mock.contexts[0]).toBe(screen.getByTestId("screen")); // 화면 영역을 올려요
  });

  it("누를 수 있는 로고는 손가락 커서용 표시(clickable)가 있어요", () => {
    open("/forecast");
    expect(screen.getByRole("button", { name: "CupFit 홈으로" })).toHaveClass("logo", "clickable");
  });

  it.each(["/start", "/onboarding/menu", "/onboarding/upload"])("%s 에서는 눌러도 이동하지 않아요", (from) => {
    open(from);
    expect(screen.queryByRole("button", { name: "CupFit 홈으로" })).toBeNull(); // 버튼이 아님
    const logo = screen.getByLabelText("CupFit");
    expect(logo).not.toHaveClass("clickable"); // 손가락 커서도 안 나와요
    fireEvent.click(logo);
    expect(path()).toBe(from);
  });
});

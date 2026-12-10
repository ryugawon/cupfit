import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { RangeBar, Stepper } from "../components/ui";

function StepperHarness() {
  const [v, setV] = useState(1);
  return <Stepper label="스콘" value={v} onChange={setV} />;
}

describe("Stepper (−/+ 입력)", () => {
  it("늘리고 줄이되 0 아래로는 안 내려가요", () => {
    render(<StepperHarness />);
    const out = screen.getByLabelText("스콘 수량");
    fireEvent.click(screen.getByLabelText("스콘 늘리기"));
    expect(out).toHaveTextContent("2");
    fireEvent.click(screen.getByLabelText("스콘 줄이기"));
    fireEvent.click(screen.getByLabelText("스콘 줄이기"));
    fireEvent.click(screen.getByLabelText("스콘 줄이기"));
    expect(out).toHaveTextContent("0");
  });
});

describe("RangeBar (예측 범위 막대)", () => {
  it("범위와 추천 위치를 퍼센트로 그려요", () => {
    render(<RangeBar low={12} high={15} value={14} scaleMax={20} />);
    expect(screen.getByTestId("band").style.left).toBe("60%");
    expect(screen.getByTestId("band").style.width).toBe("15%");
    expect(screen.getByTestId("mark").style.left).toBe("70%");
  });
});

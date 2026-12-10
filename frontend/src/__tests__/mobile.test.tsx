// 휴대폰에서 쓸 때 필요한 것들 테스트
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SalesUploader from "../components/SalesUploader";
import html from "../../index.html?raw";
import manifestText from "../../public/manifest.webmanifest?raw";

describe("모바일", () => {
  it("'홈 화면에 추가' 아이콘·이름이 있어요", () => {
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('rel="manifest"');
    const manifest = JSON.parse(manifestText);
    expect(manifest.short_name).toBe("CupFit");
    expect(manifest.start_url).toBe("./"); // /cupfit/ 아래에서도 맞게 상대 주소
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["192x192", "512x512"]);
  });

  it("엑셀 파일 고르기는 확장자와 파일 종류를 함께 알려줘요 (아이폰에서 회색으로 막히지 않게)", () => {
    render(<MemoryRouter><SalesUploader onSaved={() => undefined} buttonLabel="저장" /></MemoryRouter>);
    const accept = screen.getByLabelText("판매 엑셀 파일 선택").getAttribute("accept") ?? "";
    expect(accept).toContain(".xlsx");
    expect(accept).toContain("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });
});

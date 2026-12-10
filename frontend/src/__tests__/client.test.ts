// 서버 연결 테스트: VITE_API_URL, 연결이 안 될 때 샘플 데이터(하윤커피)로 보이기
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const html = () => new Response("<!doctype html><html></html>", { status: 200, headers: { "Content-Type": "text/html" } });

/** 환경변수를 바꾼 뒤 client 모듈을 새로 불러와요 (모듈 안의 '샘플 모드' 표시도 초기화) */
async function loadClient(apiUrl = "") {
  vi.resetModules();
  vi.stubEnv("VITE_API_URL", apiUrl);
  return import("../api/client");
}

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("서버 주소 (VITE_API_URL)", () => {
  it("설정한 주소 앞에 붙여서 요청해요 (끝의 / 는 떼요)", async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    const { api } = await loadClient("https://cupfit-api.example.com/");
    await api.status();
    expect(fetchMock).toHaveBeenCalledWith("https://cupfit-api.example.com/api/status", undefined);
  });

  it("비워두면 같은 주소의 /api 로 요청해요", async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    const { api } = await loadClient("");
    await api.status();
    expect(fetchMock).toHaveBeenCalledWith("/api/status", undefined);
  });
});

describe("백엔드 연결이 안 되면 샘플 데이터", () => {
  it("요청이 실패하면 하윤커피 샘플로, 그 뒤로는 서버에 다시 묻지 않아요", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { api, isOffline } = await loadClient("https://down.example.com");
    const b = await api.briefing();
    expect(b.store_name).toBe("하윤커피");
    expect(b.is_sample).toBe(true);
    expect(b.offline).toBe(true);
    expect(b.bake.length).toBeGreaterThan(0);
    expect(isOffline()).toBe(true);
    await api.forecast();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("JSON 대신 웹페이지가 오면(Vercel의 index.html) 샘플로", async () => {
    fetchMock.mockResolvedValue(html());
    const { api } = await loadClient("");
    const s = await api.status();
    expect(s.offline).toBe(true);
    expect(s.onboarded).toBe(true);
  });

  it("샘플 모드에서 저장하면 안내 문구로 거절해요", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { api } = await loadClient("");
    await expect(api.saveInventory("2026-12-10", [])).rejects.toThrow("저장되지 않아요");
    await expect(api.exitSample()).rejects.toThrow("샘플 카페");
  });

  it("샘플 모드에서도 '모두 채택'과 샘플 둘러보기는 돼요", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { api } = await loadClient("");
    const { resetDemo } = await import("../demo/demoApi");
    resetDemo();
    expect(await api.loadSample()).toEqual({ is_sample: true });
    await api.adopt();
    const b = await api.briefing();
    expect(b.bake_adopted).toBe(true);
    expect(b.bake.every((i) => i.adopted === i.predicted)).toBe(true);
  });

  it("온보딩 원재료 미리보기도 샘플 데이터로 보여줘요", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { api } = await loadClient("");
    const menus = await api.menus(true);
    const americano = menus.find((m) => m.name === "아메리카노")!;
    expect((await api.ingredientsPreview([americano.id])).ingredients).toEqual(["하우스 블렌드"]);
  });
});

describe("백엔드가 보낸 진짜 오류는 그대로", () => {
  it("JSON 오류(예: 404 메뉴 없음)는 샘플로 바꾸지 않고 안내해요", async () => {
    fetchMock.mockResolvedValue(json({ detail: "메뉴를 찾을 수 없어요" }, 404));
    const { api, isOffline } = await loadClient("");
    await expect(api.menu(999)).rejects.toThrow("메뉴를 찾을 수 없어요");
    expect(isOffline()).toBe(false);
  });
});

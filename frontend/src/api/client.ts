// 백엔드(FastAPI) 호출 함수 모음. 화면에서는 이 함수들만 쓰면 돼요.
//
// 서버 주소: 환경변수 VITE_API_URL (예: https://cupfit-api.example.com)
//   - 비워두면 같은 주소의 /api 로 요청해요 (개발할 땐 Vite가 백엔드로 넘겨줘요)
// 백엔드에 연결되지 않으면 샘플 카페(하윤커피) 데이터로 보여줘요 → src/demo/demoApi.ts
import { demoRequest } from "../demo/demoApi";
import { ApiError } from "./errors";
import type {
  Briefing, Forecast, Ingredient, Inventory, MenuDetail, MenuSummary, Orders, Promo, SalesSummary, Status,
} from "./types";

export { ApiError };

/** 서버 주소 (끝의 / 는 떼요) */
export const API_BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

// 배포했는데 서버 주소가 없으면 처음부터 샘플 모드
let offline = import.meta.env.PROD && !API_BASE;

/** 지금 샘플 모드(백엔드 연결 안 됨)인지 */
export const isOffline = () => offline;

/** 백엔드가 아닌 곳이 대답했는지 (예: Vercel이 /api 주소에 index.html 을 돌려준 경우) */
const notBackend = (res: Response) =>
  !(res.headers.get("content-type") ?? "").includes("application/json");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  if (offline) return demoRequest<T>(path, init);
  let res: Response;
  try {
    res = await fetch(API_BASE + path, init);
  } catch {
    offline = true; // 서버가 꺼져 있거나 주소가 틀림 → 샘플로
    return demoRequest<T>(path, init);
  }
  if (notBackend(res)) {
    offline = true;
    return demoRequest<T>(path, init);
  }
  if (!res.ok) {
    let message = `요청이 실패했어요 (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail)) message = "입력값을 확인해 주세요";
    } catch {
      /* 본문이 JSON이 아니면 기본 문구 사용 */
    }
    throw new ApiError(message);
  }
  return res.json() as Promise<T>;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const fileForm = (file: File): RequestInit => {
  const form = new FormData();
  form.append("file", file);
  return { method: "POST", body: form };
};

export const api = {
  status: () => request<Status>("/api/status"),
  setStore: (store_name: string) => request<{ store_name: string }>("/api/store", json("PUT", { store_name })),

  menus: (includeInactive = false) =>
    request<MenuSummary[]>(`/api/menus${includeInactive ? "?include_inactive=true" : ""}`),
  menu: (id: number) => request<MenuDetail>(`/api/menus/${id}`),
  updateMenu: (
    id: number,
    body: {
      price: number;
      shelf_life_days: number | null;
      batch_size: number;
      recipe: { ingredient_id: number; amount: number }[];
    },
  ) => request<MenuDetail>(`/api/menus/${id}`, json("PUT", body)),
  ingredients: () => request<Ingredient[]>("/api/ingredients"),
  selectMenus: (menu_ids: number[]) =>
    request<{ menu_count: number; ingredients: string[] }>("/api/onboarding/menus", json("POST", { menu_ids })),
  ingredientsPreview: (ids: number[]) =>
    request<{ ingredients: string[] }>(`/api/onboarding/ingredients-preview?menu_ids=${ids.join(",")}`),

  previewSales: (file: File) => request<SalesSummary>("/api/sales/preview", fileForm(file)),
  uploadSales: (file: File) => request<SalesSummary>("/api/sales/upload", fileForm(file)),

  forecast: () => request<Forecast>("/api/forecast"),
  adopt: () => request<{ adopted_count: number }>("/api/forecast/adopt", json("POST", {})),

  inventory: () => request<Inventory>("/api/inventory"),
  saveInventory: (date: string, items: { item_type: string; item_id: number; qty: number }[]) =>
    request<{ saved_count: number }>("/api/inventory", json("PUT", { date, items })),

  orders: () => request<Orders>("/api/orders"),
  briefing: () => request<Briefing>("/api/briefing"),
  promo: () => request<Promo>("/api/promo"),

  loadSample: () => request<{ is_sample: boolean }>("/api/sample/load", { method: "POST" }),
  exitSample: () => request<{ reset: boolean }>("/api/sample/exit", { method: "POST" }),
};

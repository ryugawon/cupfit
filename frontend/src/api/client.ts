// 백엔드(FastAPI) 호출 함수 모음. 화면에서는 이 함수들만 쓰면 돼요.
import type {
  Briefing, Forecast, Ingredient, Inventory, MenuDetail, MenuSummary, Orders, Promo, SalesSummary, Status,
} from "./types";

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError("서버에 연결할 수 없어요. 백엔드가 켜져 있는지 확인해 주세요.");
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

// 백엔드에 연결되지 않을 때 쓰는 '샘플 카페(하윤커피)' 응답
//
// sample-snapshot.json 은 백엔드(Python)가 미리 계산해 둔 화면 데이터예요.
//   다시 만들기: backend 폴더에서  .venv\Scripts\python -m scripts.export_demo_snapshot
// 여기서는 숫자를 새로 계산하지 않고, 저장해 둔 응답을 그대로 돌려줘요.
import { ApiError } from "../api/errors";
import snapshot from "./sample-snapshot.json";

export const OFFLINE_MESSAGE =
  "서버에 연결되지 않아 샘플 카페(하윤커피)만 볼 수 있어요. 바꾼 내용은 저장되지 않아요.";

const responses = snapshot.responses as Record<string, unknown>;
let adopted = false; // '모두 채택'은 이 화면에서만 기억해요 (새로고침하면 처음으로)

const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

type Baked = { is_baked: boolean; predicted: number; adopted: number | null };
const applyAdopted = (items: Baked[]) => {
  if (adopted) for (const i of items) if (i.is_baked) i.adopted = i.predicted;
};

function get(path: string): unknown {
  const [route, query = ""] = path.split("?");

  if (route === "/api/onboarding/ingredients-preview") {
    const ids = new URLSearchParams(query).get("menu_ids")?.split(",") ?? [];
    const byMenu = snapshot.ingredients_by_menu as Record<string, string[]>;
    const names = new Set(ids.flatMap((id) => byMenu[id] ?? []));
    return { ingredients: snapshot.ingredient_order.filter((n) => names.has(n)) };
  }

  if (!(path in responses)) throw new ApiError(OFFLINE_MESSAGE);
  const data = copy(responses[path]) as Record<string, unknown>;

  if (route === "/api/status" || route === "/api/briefing") data.offline = true;
  if (route === "/api/briefing") {
    applyAdopted(data.bake as Baked[]);
    if (adopted) data.bake_adopted = true;
  }
  if (route === "/api/forecast") applyAdopted(data.items as Baked[]);
  return data;
}

/** 백엔드 대신 응답해요. 저장하는 요청은 안내 문구와 함께 거절해요. */
export async function demoRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  if (method === "GET") return get(path) as T;

  if (path === "/api/sample/load") return { is_sample: true } as T; // 이미 샘플이에요
  if (path === "/api/forecast/adopt") {
    adopted = true;
    const bake = (responses["/api/briefing"] as { bake: Baked[] }).bake;
    return { adopted_count: bake.length } as T;
  }
  throw new ApiError(OFFLINE_MESSAGE);
}

/** 테스트용: 채택 상태 초기화 */
export function resetDemo() {
  adopted = false;
}

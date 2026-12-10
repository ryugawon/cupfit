// 숫자·날짜를 화면용 글자로 바꾸는 작은 함수들

/** 3200 → "3,200원" */
export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

/** "2026-11-13" → "11.13" */
export const shortDate = (iso: string | null) => {
  if (!iso) return "-";
  const [, m, d] = iso.split("-");
  return `${Number(m)}.${d}`;
};

/** 메뉴 단위: 음료는 잔, 디저트는 개 */
export const countUnit = (category: "dessert" | "drink") => (category === "drink" ? "잔" : "개");

/** 레시피 양: 18 → "18g", 6 → "6개" */
export const amountText = (amount: number, unit: string) =>
  `${Number.isInteger(amount) ? amount : Math.round(amount * 10) / 10}${unit}`;

/** 범위 막대 위치(%) 계산: 값이 scaleMax의 몇 %인지 (0~100) */
export const percentOf = (value: number, scaleMax: number) =>
  scaleMax <= 0 ? 0 : Math.max(0, Math.min(100, (value / scaleMax) * 100));

/** 거래처 주문 메시지 (정해진 틀에 숫자만 넣어요. LLM 아님) */
export function orderMessage(
  storeName: string,
  supplierName: string,
  lines: { name: string; order_packs: number; pack_name: string }[],
) {
  const items = lines.filter((l) => l.order_packs > 0);
  if (items.length === 0) return "";
  const who = storeName ? `${storeName}입니다` : "안녕하세요";
  return [
    `${supplierName} 사장님, ${who}.`,
    "내일 주문 부탁드립니다.",
    ...items.map((l) => `- ${l.name} ${l.order_packs}${l.pack_name}`),
    "감사합니다!",
  ].join("\n");
}

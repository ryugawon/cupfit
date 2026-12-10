// 온보딩: 메뉴 고르기(화면 02) → 판매 엑셀 올리기(화면 03)
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { MenuSummary } from "../api/types";
import SalesUploader from "../components/SalesUploader";
import { Card, ErrorNote, Loading, Progress, useLoad } from "../components/ui";
import { markOnboarded } from "../lib/onboarding";

const TOTAL = 2;

function StepTitle({ step, title, sub }: { step: number; title: string; sub: string }) {
  return (
    <>
      <Progress step={step} total={TOTAL} />
      <p className="eyebrow">{step} / {TOTAL} 단계</p>
      <h1 className="title">{title}</h1>
      <p className="sub">{sub}</p>
    </>
  );
}

export function OnboardingMenus() {
  const navigate = useNavigate();
  const { data: menus, error } = useLoad(() => api.menus(true));
  const [picked, setPicked] = useState<Set<number> | null>(null);
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [saveError, setSaveError] = useState("");

  // 처음엔 이미 '사용 중'인 메뉴를 골라둔 상태로 시작
  const selected = picked ?? new Set((menus ?? []).filter((m) => m.is_active).map((m) => m.id));

  useEffect(() => {
    const ids = [...selected];
    if (ids.length === 0) { setIngredients([]); return; }
    api.ingredientsPreview(ids).then((r) => setIngredients(r.ingredients)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [[...selected].sort().join(",")]);

  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!menus) return <Loading />;

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setPicked(next);
  };

  async function next() {
    try {
      await api.selectMenus([...selected]);
      navigate("/onboarding/upload");
    } catch (e) {
      setSaveError((e as Error).message);
    }
  }

  const group = (category: MenuSummary["category"]) => (
    <div className="select-grid">
      {menus.filter((m) => m.category === category).map((m) => (
        <button key={m.id} type="button" className={`select-item ${selected.has(m.id) ? "on" : ""}`}
          aria-pressed={selected.has(m.id)} onClick={() => toggle(m.id)}>
          {m.name}
          {selected.has(m.id) && <span className="check">✓</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="page no-tab">
      <StepTitle step={1} title="파는 메뉴를 골라주세요" sub="기본 레시피가 자동으로 들어가요. 우리 가게 레시피는 나중에 고치면 돼요." />
      <p className="section-label">디저트</p>
      {group("dessert")}
      <p className="section-label">음료</p>
      {group("drink")}
      <div style={{ height: 20 }} />
      {selected.size > 0 && (
        <Card tone="mint">
          <p className="card-text" style={{ margin: 0 }}><b>{selected.size}개 선택</b> · 원재료 {ingredients.length}종이 자동 연결돼요</p>
          <p className="card-text muted" style={{ fontSize: 14 }}>{ingredients.slice(0, 5).join(", ")}{ingredients.length > 5 ? " 등" : ""}</p>
        </Card>
      )}
      {saveError && <ErrorNote message={saveError} />}
      <button className="btn primary" disabled={selected.size === 0} onClick={next}>다음</button>
    </div>
  );
}

export function OnboardingSales() {
  const navigate = useNavigate();
  const finish = () => {
    markOnboarded(); // 다음에 앱을 열면 바로 /home
    navigate("/home");
  };
  return (
    <div className="page no-tab">
      <StepTitle step={2} title="최근 판매 기록을 올려주세요" sub="최근 4주 기록이면 내일 예측을 바로 시작할 수 있어요." />
      <SalesUploader buttonLabel="다음" onSaved={finish} />
      <button type="button" className="text-link" onClick={finish}>나중에 올릴게요</button>
    </div>
  );
}

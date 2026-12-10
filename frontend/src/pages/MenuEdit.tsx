// 레시피 수정
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Ingredient, MenuDetail } from "../api/types";
import { Card, ErrorNote, Header, Loading, useLoad } from "../components/ui";

export default function MenuEdit() {
  const id = Number(useParams().id);
  const { data, error } = useLoad(() => Promise.all([api.menu(id), api.ingredients()]));
  if (error) return <div className="page narrow"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  return <EditForm menu={data[0]} ingredients={data[1]} />;
}

type Line = { ingredient_id: number; amount: string };

function EditForm({ menu, ingredients }: { menu: MenuDetail; ingredients: Ingredient[] }) {
  const navigate = useNavigate();
  const [price, setPrice] = useState(String(menu.price));
  const [shelf, setShelf] = useState(menu.shelf_life_days === null ? "" : String(menu.shelf_life_days));
  const [batch, setBatch] = useState(String(menu.batch_size));
  const [lines, setLines] = useState<Line[]>(menu.recipe.map((r) => ({ ingredient_id: r.ingredient_id, amount: String(r.amount) })));
  const [error, setError] = useState("");

  const unitOf = (id: number) => ingredients.find((i) => i.id === id)?.unit ?? "";

  function validate(): string {
    if (!/^\d+$/.test(price)) return "판매가는 0 이상의 숫자로 넣어주세요";
    if (shelf !== "" && !/^\d+$/.test(shelf)) return "보관 기간은 0 이상의 숫자로 넣어주세요";
    if (!/^\d+$/.test(batch) || Number(batch) < 1) return "1회 만드는 개수는 1 이상이어야 해요";
    for (const l of lines) {
      if (!(Number(l.amount) > 0)) return "재료 양은 0보다 커야 해요";
    }
    const ids = lines.map((l) => l.ingredient_id);
    if (new Set(ids).size !== ids.length) return "같은 재료가 두 번 들어 있어요";
    return "";
  }

  async function save() {
    const problem = validate();
    if (problem) { setError(problem); return; }
    try {
      await api.updateMenu(menu.id, {
        price: Number(price),
        shelf_life_days: shelf === "" ? null : Number(shelf),
        batch_size: Number(batch),
        recipe: lines.map((l) => ({ ingredient_id: l.ingredient_id, amount: Number(l.amount) })),
      });
      navigate(`/menu/${menu.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const unused = ingredients.find((i) => !lines.some((l) => l.ingredient_id === i.id));

  return (
    <div className="page narrow">
      <Header back={{ to: `/menu/${menu.id}`, label: menu.name }} title="레시피 수정" />
      <Card title="기본 정보">
        <label className="field"><span>판매가 (원)</span><input className="input small" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label className="field"><span>보관 기간 (일, 비워두면 없음)</span><input className="input small" inputMode="numeric" value={shelf} onChange={(e) => setShelf(e.target.value)} /></label>
        <label className="field"><span>1회 만드는 개수</span><input className="input small" inputMode="numeric" value={batch} onChange={(e) => setBatch(e.target.value)} /></label>
      </Card>
      <Card title="재료" meta={`${batch || "?"}개 만들 때 사용량`}>
        {lines.map((l, idx) => (
          <div className="edit-row" key={idx}>
            <select className="input small" aria-label="재료" value={l.ingredient_id}
              onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, ingredient_id: Number(e.target.value) } : x))}>
              {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
            </select>
            <input className="input small" aria-label="양" inputMode="decimal" value={l.amount} placeholder={unitOf(l.ingredient_id)}
              onChange={(e) => setLines(lines.map((x, i) => i === idx ? { ...x, amount: e.target.value } : x))} />
            <button type="button" className="icon-btn" aria-label="재료 빼기" onClick={() => setLines(lines.filter((_, i) => i !== idx))}>×</button>
          </div>
        ))}
        {unused && (
          <button type="button" className="card-link" onClick={() => setLines([...lines, { ingredient_id: unused.id, amount: "" }])}>+ 재료 추가</button>
        )}
      </Card>
      {error && <ErrorNote message={error} />}
      <button className="btn primary" onClick={save}>저장</button>
    </div>
  );
}

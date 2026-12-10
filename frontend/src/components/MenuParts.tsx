// 메뉴 화면 부품 — 모바일(목록 → 상세 따로)과 컴퓨터(왼쪽 목록 + 오른쪽 상세)가 함께 써요.
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { MenuSummary } from "../api/types";
import { amountText, countUnit, won } from "../lib/format";
import { Card, ErrorNote, Loading, Toast, useLoad } from "./ui";

/** 디저트·음료 메뉴 목록 카드. selectedId가 있으면 그 메뉴를 강조해요. */
export function MenuListCards({ menus, selectedId }: { menus: MenuSummary[]; selectedId?: number }) {
  const list = (title: string, items: MenuSummary[]) => items.length > 0 && (
    <Card title={title}>
      {items.map((m) => (
        <Link key={m.id} to={`/menu/${m.id}`} className={`row menu-link ${m.id === selectedId ? "selected" : ""}`}
          aria-current={m.id === selectedId ? "true" : undefined}>
          <span className="row-name">{m.name}</span>
          <span className="muted">{won(m.price)} ›</span>
        </Link>
      ))}
    </Card>
  );
  return (
    <>
      {list("디저트", menus.filter((m) => m.category === "dessert"))}
      {list("음료", menus.filter((m) => m.category === "drink"))}
    </>
  );
}

/** 가게 이름 (홈 인사말과 컴퓨터 상단 메뉴에 쓰여요) */
export function StoreName() {
  const { data } = useLoad(api.status);
  const [name, setName] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const value = name ?? data?.store_name ?? "";

  async function save() {
    try {
      await api.setStore(value);
      window.dispatchEvent(new Event("cupfit:store-changed"));
      setToast("저장했어요");
    } catch (e) {
      setToast((e as Error).message);
    }
  }

  return (
    <Card title="가게 이름">
      <div className="btn-row" style={{ marginTop: 8 }}>
        <input className="input small" aria-label="가게 이름" placeholder="예: 하윤커피" value={value} maxLength={50}
          onChange={(e) => setName(e.target.value)} />
        <button className="btn primary small" disabled={!value.trim()} onClick={save}>저장</button>
      </div>
      {toast && <Toast message={toast} onDone={() => setToast("")} />}
    </Card>
  );
}

/** 메뉴 레시피 내용 (화면 09). 제목 부분은 화면마다 달라서 밖에서 넣어요. */
export function MenuDetailContent({ id, title }: { id: number; title?: (name: string, chip: string) => React.ReactNode }) {
  const { data: m, error } = useLoad(() => api.menu(id), [id]);
  if (error) return <ErrorNote message={error} />;
  if (!m || m.id !== id) return <Loading />;

  const unit = countUnit(m.category);
  const verb = m.is_baked ? "굽기" : "판매";
  return (
    <>
      {title?.(m.name, m.category === "dessert" ? "디저트" : "음료")}
      <Card title={m.batch_size > 1 ? "1회 굽기" : "레시피"} meta={`${m.batch_size}${unit} 기준`}>
        {m.recipe.length === 0 && <p className="card-text muted">레시피가 없어요. 아래에서 추가해 주세요.</p>}
        {m.recipe.map((r) => (
          <div className="row" key={r.ingredient_id}>
            <span className="row-name">{r.name}</span>
            <span className="strong">{amountText(r.amount, r.unit)}</span>
          </div>
        ))}
      </Card>

      {m.is_active && m.recipe.length > 0 && (
        <Card tone="mint" title={`내일 ${m.tomorrow_qty}${unit} ${verb} 기준 필요량`}>
          <p className="card-text">
            {m.recipe.map((r, i) => (
              <span key={r.ingredient_id}>{i > 0 && " · "}{r.name} <b>{amountText(r.tomorrow_amount, r.unit)}</b></span>
            ))}
          </p>
        </Card>
      )}

      <Card title="판매 정보">
        <div className="row"><span className="row-name">판매가</span><span className="strong">{won(m.price)}</span></div>
        {m.shelf_life_days !== null && (
          <div className="row"><span className="row-name">보관 기간</span><span className="strong">{m.shelf_life_days}일</span></div>
        )}
      </Card>

      <Link className="btn outline" to={`/menu/${m.id}/edit`}>레시피 수정</Link>
    </>
  );
}

/** 컴퓨터: 왼쪽 메뉴 목록 + 오른쪽 선택한 메뉴 레시피. 아무것도 안 골랐으면 첫 메뉴를 보여줘요. */
export function MenuSplit({ selectedId }: { selectedId?: number }) {
  const { data: menus, error } = useLoad(() => api.menus());
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!menus) return <Loading />;
  const shown = selectedId ?? menus[0]?.id;

  return (
    <div className="page">
      <div className="header"><div><p className="eyebrow">메뉴를 고르면 오른쪽에 레시피가 보여요</p><h1 className="title">메뉴</h1></div></div>
      <div className="split menu-split">
        <aside>
          <MenuListCards menus={menus} selectedId={shown} />
          <StoreName />
          <Link className="btn outline" to="/onboarding/menu">파는 메뉴 바꾸기</Link>
        </aside>
        <section aria-label="레시피">
          {shown !== undefined ? (
            <MenuDetailContent id={shown} title={(name, chip) => (
              <div className="card-head detail-title"><h2 className="title" style={{ fontSize: 24 }}>{name}</h2><span className="chip">{chip}</span></div>
            )} />
          ) : (
            <Card><p className="card-text muted">파는 메뉴가 없어요.</p></Card>
          )}
        </section>
      </div>
    </div>
  );
}

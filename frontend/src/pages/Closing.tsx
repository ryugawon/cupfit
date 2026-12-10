// 화면 08: 마감 재고 (모바일: −/+ 목록 / 컴퓨터: 넓은 표 + 요약 카드)
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { Inventory, InventoryRow } from "../api/types";
import { Card, ErrorNote, Header, Loading, Stepper, useLoad } from "../components/ui";
import { shortDate } from "../lib/format";
import { useIsDesktop } from "../lib/useIsDesktop";

const key = (r: InventoryRow) => `${r.item_type}-${r.item_id}`;

export default function Closing() {
  const { data, error } = useLoad(api.inventory);
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  return <ClosingForm inventory={data} />;
}

function ClosingForm({ inventory }: { inventory: Inventory }) {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const all = [...inventory.desserts, ...inventory.ingredients];
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(all.map((r) => [key(r), r.qty])));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const prefilled = !inventory.saved && all.some((r) => r.from_date);

  async function save() {
    setBusy(true);
    try {
      await api.saveInventory(inventory.date, all.map((r) => ({ item_type: r.item_type, item_id: r.item_id, qty: qty[key(r)] })));
      navigate("/forecast");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const stepper = (r: InventoryRow) => (
    <Stepper label={r.name} value={qty[key(r)]} onChange={(v) => setQty({ ...qty, [key(r)]: v })} />
  );
  const saveButton = <button className="btn primary" disabled={busy} onClick={save}>저장하고 내일 예측 받기</button>;
  const header = (
    <Header eyebrow="남은 개수만 눌러주세요 · 10초" title="마감 재고" right={<span className="chip mint">{inventory.date_label}</span>} />
  );

  if (desktop) {
    const groups: [string, InventoryRow[], string][] = [
      ["디저트", inventory.desserts, "개"],
      ["원재료 (포장 개수)", inventory.ingredients, ""],
    ];
    return (
      <div className="page">
        {header}
        <div className="split">
          <div>
            {groups.filter(([, rows]) => rows.length > 0).map(([title, rows]) => (
              <Card key={title} title={title}>
                <table className="table" aria-label={`${title} 재고`}>
                  <thead><tr><th>품목</th><th>지난 입력</th><th className="num">남은 수량</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={key(r)}>
                        <td className="strong">{r.name}</td>
                        <td className="muted">{r.from_date ? `${shortDate(r.from_date)} · ${r.qty}${r.pack_name ?? "개"}` : "처음 입력"}</td>
                        <td className="num"><div className="stepper-cell">{stepper(r)}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            ))}
          </div>
          <aside className="side">
            <Card title="요약" meta={inventory.date_label}>
              <div className="row"><span className="row-name">디저트</span><span className="strong">{inventory.desserts.length}개 품목</span></div>
              <div className="row"><span className="row-name">원재료</span><span className="strong">{inventory.ingredients.length}개 품목</span></div>
              <div className="row"><span className="row-name">상태</span><span className="strong">{inventory.saved ? "오늘 저장됨" : "아직 저장 안 함"}</span></div>
              {prefilled && <p className="card-text muted" style={{ fontSize: 13 }}>지난번 입력한 값을 미리 채워뒀어요.</p>}
            </Card>
            {error && <ErrorNote message={error} />}
            {saveButton}
          </aside>
        </div>
      </div>
    );
  }

  const section = (title: string, rows: InventoryRow[]) => rows.length > 0 && (
    <Card title={title}>
      {rows.map((r) => (
        <div className="row" key={key(r)}>
          <span className="row-name">{r.name}</span>
          {stepper(r)}
        </div>
      ))}
    </Card>
  );

  return (
    <div className="page">
      {header}
      {prefilled && <p className="sub" style={{ margin: "-8px 0 12px" }}>지난번 입력한 값을 미리 채워뒀어요.</p>}
      {section("디저트", inventory.desserts)}
      {section("원재료 (포장 개수)", inventory.ingredients)}
      {error && <ErrorNote message={error} />}
      {saveButton}
    </div>
  );
}

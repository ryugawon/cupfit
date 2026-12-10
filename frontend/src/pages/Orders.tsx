// 화면 07: 오늘 밤 발주 (모바일: 카드 / 컴퓨터: 거래처별 표 + 요약 카드)
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { OrderLine, Orders, SupplierOrder } from "../api/types";
import { Card, ErrorNote, Header, Loading, Toast, useLoad } from "../components/ui";
import { orderMessage, shortDate } from "../lib/format";
import { useIsDesktop } from "../lib/useIsDesktop";

export default function OrdersPage() {
  const { data, error } = useLoad(() => Promise.all([api.orders(), api.status()]));
  const desktop = useIsDesktop();
  const [toast, setToast] = useState("");
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  const [orders, status] = data;

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast("복사했어요. 카톡에 붙여넣기 하세요");
    } catch {
      setToast("복사하지 못했어요. 직접 선택해서 복사해 주세요");
    }
  }

  return (
    <OrdersView orders={orders} storeName={status.store_name} onCopy={copy} desktop={desktop}
      toast={toast} clearToast={() => setToast("")} />
  );
}

const copyLabel = (s: SupplierOrder) => (s.order_cycle === "daily" ? "카톡 주문 메시지 복사" : "주문 목록 복사");

const subText = (line: OrderLine, weekly: boolean) =>
  weekly
    ? line.days_left !== null ? `${line.days_left}일 뒤 소진 예상 · 재고 ${line.stock_packs}` : `재고 ${line.stock_packs}`
    : `필요 ${line.need_packs} · 재고 ${line.stock_packs}`;

export function OrdersView({ orders, storeName, onCopy, desktop = false, toast, clearToast }: {
  orders: Orders; storeName: string; onCopy: (text: string) => void; desktop?: boolean; toast?: string; clearToast?: () => void;
}) {
  const missing = orders.missing_stock && (
    <p className="notice">재고를 입력하지 않은 재료는 0개로 계산했어요. <Link className="strong" to="/stock">마감 재고 입력 ›</Link></p>
  );
  const empty = orders.suppliers.length === 0 && <Card><p className="card-text muted">파는 메뉴의 레시피에 재료가 없어요.</p></Card>;

  if (desktop) {
    return (
      <div className="page">
        <Header eyebrow="레시피로 자동 계산했어요" title="오늘 밤 발주" />
        <div className="split">
          <div>
            {empty}
            {orders.suppliers.map((s) => {
              const message = orderMessage(storeName, s.name, s.items);
              const weekly = s.order_cycle === "weekly";
              return (
                <Card key={s.name} title={s.name} meta={s.note}>
                  <table className="table" aria-label={`${s.name} 발주`}>
                    <thead>
                      <tr><th>재료</th><th className="num">필요</th><th className="num">재고</th><th className="num">주문</th><th>메모</th></tr>
                    </thead>
                    <tbody>
                      {s.items.map((i) => (
                        <tr key={i.ingredient_id}>
                          <td className="strong">{i.name}</td>
                          <td className="num">{i.need_packs}</td>
                          <td className="num">{i.stock_packs}</td>
                          <td className="num">
                            {i.order_packs > 0 ? <span className="big-cell">{i.order_packs}{i.pack_name}</span> : <span className="muted strong">주문 안 함</span>}
                          </td>
                          <td className="muted">
                            {weekly && i.days_left !== null ? `${i.days_left}일 뒤 소진 예상` : ""}
                            {!i.stock_entered ? " 재고 미입력" : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {message && <button className="btn dark inline" onClick={() => onCopy(message)}>{copyLabel(s)}</button>}
                </Card>
              );
            })}
          </div>
          <aside className="side">
            <Card title="요약">
              <div className="row"><span className="row-name">주문할 곳</span><span className="big">{orders.order_supplier_count}<small>곳</small></span></div>
              <div className="row"><span className="row-name">주문 품목</span><span className="big">{orders.order_item_count}<small>개</small></span></div>
              <div className="row"><span className="row-name">재고 기준일</span><span className="strong">{shortDate(orders.stock_date)}</span></div>
            </Card>
            {missing}
          </aside>
        </div>
        {toast && clearToast && <Toast message={toast} onDone={clearToast} />}
      </div>
    );
  }

  return (
    <div className="page">
      <Header eyebrow="레시피로 자동 계산했어요" title="오늘 밤 발주" />
      {missing}
      {empty}
      {orders.suppliers.map((s) => {
        const message = orderMessage(storeName, s.name, s.items);
        const weekly = s.order_cycle === "weekly";
        return (
          <Card key={s.name} title={s.name} meta={s.note}>
            {s.items.map((i) => (
              <div className="row" key={i.ingredient_id}>
                <div>
                  <div className="row-name">{i.name}</div>
                  <div className="row-sub">{subText(i, weekly)}{!i.stock_entered && " (미입력)"}</div>
                </div>
                {i.order_packs > 0
                  ? <span className="big">{i.order_packs}{i.pack_name}</span>
                  : <span className="strong muted">주문 안 함</span>}
              </div>
            ))}
            {message && <button className="btn dark" onClick={() => onCopy(message)}>{copyLabel(s)}</button>}
          </Card>
        );
      })}
      {toast && clearToast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}

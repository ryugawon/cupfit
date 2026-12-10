// 화면 04: 홈 브리핑
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import type { Briefing } from "../api/types";
import Logo from "../components/Logo";
import { Card, ErrorNote, Loading, Toast, useLoad } from "../components/ui";
import { clearOnboarded } from "../lib/onboarding";

export default function Home() {
  const { data, error, reload } = useLoad(api.briefing);
  const [toast, setToast] = useState("");
  if (error) return <div className="page"><ErrorNote message={error} /></div>;
  if (!data) return <Loading />;
  return <HomeView data={data} onAdopt={async () => { await api.adopt(); setToast("내일 굽기 수량을 채택했어요"); reload(); }} toast={toast} clearToast={() => setToast("")} />;
}

export function HomeView({ data, onAdopt, toast, clearToast }: {
  data: Briefing; onAdopt: () => void; toast?: string; clearToast?: () => void;
}) {
  const leftover = data.leftovers[0];
  return (
    <div className="page">
      {data.offline ? <OfflineBanner /> : data.is_sample && <SampleBanner />}
      <div className="logo-row"><Logo /></div>
      <p className="eyebrow">{data.store_name ? `${data.store_name} 사장님, ` : ""}오늘도 수고하셨어요</p>
      <h1 className="title" style={{ marginBottom: 16 }}>내일 준비, 딱 맞게</h1>
      <div className="chips">
        <span className="chip mint">내일 {data.tomorrow_label}</span>
        {data.is_weekend && <span className="chip">주말</span>}
      </div>

      {/* 카드 4개: 모바일은 세로 한 줄, 컴퓨터는 2열 그리드 */}
      <div className="home-grid">
        {/* 1. 내일 굽기 추천 */}
        <Card
          title="내일 굽기 추천"
          meta={data.has_sales && data.bake.length > 0 && (
            <button className="btn primary small" disabled={data.bake_adopted} onClick={onAdopt}>
              {data.bake_adopted ? "채택했어요" : "모두 채택"}
            </button>
          )}
        >
          {!data.has_sales ? (
            <p className="card-text muted">판매 기록을 올리면 추천이 나와요. <Link className="green strong" to="/upload">엑셀 올리기 ›</Link></p>
          ) : data.bake.length === 0 ? (
            <p className="card-text muted">미리 굽는 디저트가 없어요.</p>
          ) : (
            data.bake.map((b) => (
              <div className="row" key={b.menu_id}>
                <span className="row-name">{b.name}</span>
                <span><span className="big">{b.adopted ?? b.predicted}<small>개</small></span><span className="range">{b.low}~{b.high}</span></span>
              </div>
            ))
          )}
        </Card>

        {/* 2. 오늘 밤 발주 */}
        <Card title="오늘 밤 발주" meta={data.orders.item_count > 0 ? `${data.orders.supplier_count}곳 · ${data.orders.item_count}품목` : undefined}>
          {data.orders.item_count === 0 ? (
            <p className="card-text muted">{data.has_sales ? "오늘은 주문할 게 없어요." : "판매 기록이 있어야 계산할 수 있어요."}</p>
          ) : (
            <p className="card-text" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {data.orders.lines.map((l, i) => (
                <span key={l.name}>{i > 0 && " · "}{l.name} <b>{l.order_packs}{l.pack_name}</b></span>
              ))}
            </p>
          )}
          {data.orders.missing_stock && data.has_sales && <p className="card-text muted" style={{ fontSize: 13 }}>재고를 입력하지 않은 재료는 0개로 계산했어요</p>}
          <Link className="card-link" to="/order">발주 리스트 보기 ›</Link>
        </Card>

        {/* 3. 남은 재고 */}
        {leftover ? (
          <Card tone="mint" title={`오늘 남은 ${leftover.name} ${leftover.qty}개`}>
            <p className="card-text">
              {leftover.shelf_life_days ? `보관 ${leftover.shelf_life_days}일 · ` : ""}내일 오전 세트로 먼저 팔아볼까요?
            </p>
            {data.leftovers.length > 1 && (
              <p className="card-text muted" style={{ fontSize: 14 }}>
                그 밖에 {data.leftovers.slice(1).map((l) => `${l.name} ${l.qty}개`).join(", ")}
              </p>
            )}
            <Link className="card-link" to="/promo">홍보글 초안 보기 ›</Link>
          </Card>
        ) : !data.closing_entered_today ? (
          <Card tone="mint" title="오늘 마감 재고를 아직 안 넣었어요">
            <p className="card-text">남은 개수를 넣으면 발주가 더 정확해져요.</p>
            <Link className="card-link" to="/stock">마감 재고 입력하기 ›</Link>
          </Card>
        ) : (
          <Card tone="mint" title="오늘 남은 디저트가 없어요"><p className="card-text">딱 맞게 팔았어요!</p></Card>
        )}

        {/* 4. 어제 추천 vs 실제 */}
        <Card title="어제 추천 vs 실제" meta={data.yesterday.date_label}>
          {data.yesterday.status === "no_sales" ? (
            <p className="card-text muted">어제 판매 기록을 올리면 비교해 드려요. <Link className="green strong" to="/upload">엑셀 올리기 ›</Link></p>
          ) : (
            <>
              {data.yesterday.items.map((y) => (
                <div className="row" key={y.menu_id} style={{ display: "block" }}>
                  <div className="row-sub" style={{ marginTop: 0 }}>{y.name}</div>
                  <div style={{ marginTop: 4 }}>
                    추천 <b>{y.recommended}개</b> → 판매 <b>{y.actual}개</b> · <b className={y.verdict.startsWith("거의") ? "green" : ""}>{y.verdict}</b>
                  </div>
                </div>
              ))}
              {data.yesterday.source === "recomputed" && (
                <p className="card-text muted" style={{ fontSize: 13 }}>어제 저장된 추천이 없어서, 그때까지의 기록으로 다시 계산했어요.</p>
              )}
            </>
          )}
        </Card>

      </div>

      <Link className="text-link" to="/upload">판매 엑셀 올리기 · 마지막 기록 {data.last_sales_date ?? "없음"}</Link>
      {toast && clearToast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}

/** 백엔드에 연결되지 않아 샘플로 보는 중일 때 (눌러도 아무 일 없음) */
function OfflineBanner() {
  return <div className="sample-banner offline" role="status">서버에 연결되지 않아 <b>샘플 카페</b>로 보는 중이에요</div>;
}

/** 샘플 카페로 보는 중일 때 홈 맨 위에 보이는 띠. 누르면 샘플을 지우고 내 가게 설정을 시작해요. */
function SampleBanner() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  async function startOwn() {
    try {
      await api.exitSample();
      clearOnboarded();
      navigate("/onboarding/menu");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <button type="button" className="sample-banner" onClick={startOwn}>
        샘플 카페로 보는 중 · <b>내 가게로 시작하기 ›</b>
      </button>
      {error && <ErrorNote message={error} />}
    </>
  );
}

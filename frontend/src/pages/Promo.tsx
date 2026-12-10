// 화면 05: 남은 재고 홍보글 초안 (정해진 틀에 숫자만 채워요. AI 아님)
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { Promo, PromoChannel } from "../api/types";
import { Card, ErrorNote, Loading, Toast, useLoad } from "../components/ui";

const CHANNELS: { key: PromoChannel; label: string }[] = [
  { key: "instagram", label: "인스타그램" },
  { key: "daangn", label: "당근 소식" },
  { key: "naver", label: "네이버 소식" },
];

export default function PromoPage() {
  const { data, error } = useLoad(api.promo);
  return (
    <div className="page narrow">
      <Link className="back-btn" to="/home">← 뒤로</Link>
      <h1 className="title" style={{ marginBottom: 20 }}>남은 재고 홍보</h1>
      {error && <ErrorNote message={error} />}
      {!data && !error && <Loading />}
      {data && <PromoView data={data} />}
    </div>
  );
}

export function PromoView({ data }: { data: Promo }) {
  const [channel, setChannel] = useState<PromoChannel>("instagram");
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState("");

  if (!data.leftover || !data.drafts) {
    return (
      <Card tone="mint" title="오늘 남은 디저트가 없어요">
        <p className="card-text">마감 재고에 남은 개수를 넣으면 홍보글 초안을 만들어 드려요.</p>
        <Link className="card-link" to="/stock">마감 재고 입력하기 ›</Link>
      </Card>
    );
  }

  const drafts = data.drafts[channel];
  const text = drafts[version % drafts.length];

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setToast("복사했어요");
    } catch {
      setToast("복사하지 못했어요. 직접 선택해서 복사해 주세요");
    }
  }

  return (
    <>
      <Card tone="mint">
        <p className="card-text" style={{ margin: 0, fontSize: 17 }}>오늘 남은 <b>{data.leftover.name} {data.leftover.qty}개</b></p>
        <p className="card-text muted" style={{ fontSize: 14 }}>
          {data.leftover.shelf_life_days ? `보관 ${data.leftover.shelf_life_days}일 · ` : ""}내일 오전에 먼저 팔기 좋아요
        </p>
      </Card>

      <div className="segment" role="tablist">
        {CHANNELS.map((c) => (
          <button key={c.key} role="tab" aria-selected={channel === c.key} className={channel === c.key ? "on" : ""}
            onClick={() => { setChannel(c.key); setVersion(0); }}>{c.label}</button>
        ))}
      </div>

      <div className="card draft" data-testid="draft">{text}</div>
      <p className="sub" style={{ margin: "4px 4px 16px" }}>정해진 틀에 오늘 숫자를 넣어 만들었어요. 가격·수량은 올리기 전에 꼭 확인해 주세요.</p>

      <div className="btn-row">
        <button className="btn outline" onClick={() => setVersion((v) => v + 1)}>다시 쓰기</button>
        <button className="btn primary" onClick={copy}>복사하기</button>
      </div>
      {toast && <Toast message={toast} onDone={() => setToast("")} />}
    </>
  );
}

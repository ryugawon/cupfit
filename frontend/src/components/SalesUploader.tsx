// 판매 엑셀 올리기 (화면 03) — 온보딩과 '판매 엑셀 올리기' 화면에서 함께 써요
import { useState } from "react";
import { api } from "../api/client";
import type { SalesSummary } from "../api/types";
import { shortDate } from "../lib/format";
import { Card, ErrorNote } from "./ui";

export default function SalesUploader({ onSaved, buttonLabel }: { onSaved: (s: SalesSummary) => void; buttonLabel: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function choose(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setSummary(null);
    setError("");
    setBusy(true);
    try {
      setSummary(await api.previewSales(f)); // 1) 먼저 읽기만 해서 확인
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!file) return;
    setBusy(true);
    try {
      onSaved(await api.uploadSales(file)); // 2) 확인 후 저장
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <label className="dropzone">
        <input type="file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={(e) => choose(e.target.files?.[0])} aria-label="판매 엑셀 파일 선택" />
        <div style={{ fontSize: 40 }}>📄</div>
        {file ? (
          <>
            <div className="strong" style={{ fontSize: 18, marginTop: 8 }}>{file.name}</div>
            {summary && <div className="muted" style={{ marginTop: 4 }}>{summary.days}일치 · {summary.total_rows.toLocaleString()}줄 읽음</div>}
          </>
        ) : (
          <>
            <div className="strong" style={{ marginTop: 8 }}>여기를 눌러 엑셀 파일을 고르세요</div>
            <div className="muted" style={{ marginTop: 4, fontSize: 14 }}>첫 줄에 날짜 · 메뉴 · 수량 열이 있어야 해요</div>
          </>
        )}
      </label>

      {busy && <p className="muted">읽는 중…</p>}
      {error && <ErrorNote message={error} />}

      {summary && (
        <Card title="읽어온 내용" meta="확인해 주세요">
          <div className="row"><span className="row-name">기간</span><span className="strong">{shortDate(summary.start)} ~ {shortDate(summary.end)}</span></div>
          <div className="row"><span className="row-name">하루 평균 판매</span><span className="strong">{summary.daily_avg.toLocaleString()}건</span></div>
          <div className="row"><span className="row-name">매칭된 메뉴</span><span className="strong">{summary.matched_menu_count} / {summary.file_menu_count}</span></div>
          {summary.unknown_menus.length > 0 && (
            <p className="card-text muted">등록 안 된 메뉴라 건너뛴 것: {summary.unknown_menus.join(", ")}</p>
          )}
          {summary.error_count > 0 && (
            <div className="card-text">
              <span className="strong" style={{ color: "var(--warn)" }}>문제가 있는 줄 {summary.error_count}개 (건너뜀)</span>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, fontSize: 14 }}>
                {summary.errors.map((e) => <li key={e.row}>{e.row}번째 줄: {e.message}</li>)}
              </ul>
            </div>
          )}
        </Card>
      )}

      <button className="btn primary" disabled={!summary || busy || summary.days === 0} onClick={save}>{buttonLabel}</button>
    </>
  );
}

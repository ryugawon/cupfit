// 화면 01: 시작 화면
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import Logo from "../components/Logo";
import { markOnboarded } from "../lib/onboarding";

export default function Welcome() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function trySample() {
    setBusy(true);
    setError("");
    try {
      await api.loadSample(); // 샘플 카페(하윤커피) 데이터 넣기
      markOnboarded();
      navigate("/home");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="welcome">
      <div className="center">
        <h1 style={{ margin: "0 0 6px" }}><Logo variant="large" /></h1>
        <p style={{ fontSize: 18 }}>카페 생산·발주 비서</p>
        <p className="tagline">감 말고, 내일 몇 개.</p>
        <p>매일 저녁, 내일 굽기 수량과<br />발주 리스트를 한 화면에 정리해 드려요</p>
      </div>
      <Link className="btn primary" to="/onboarding/menu">내일 몇 개 구울지 알아보기</Link>
      <p className="welcome-hint">판매 엑셀만 있으면 3분이면 돼요</p>
      <button type="button" className="welcome-sample" onClick={trySample} disabled={busy}>
        {busy ? "샘플 카페 준비 중…" : "샘플 카페로 먼저 둘러보기 ›"}
      </button>
      {error && <p className="welcome-error" role="alert">{error}</p>}
    </div>
  );
}

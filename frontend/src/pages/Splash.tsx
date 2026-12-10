// 앱을 열면(/) 처음 보이는 화면: 시안 01 사진을 잠깐 보여주고 홈(04)으로 넘어가요.
// 사진을 누르면 기다리지 않고 바로 넘어가요.
// 아직 온보딩을 안 한 사람은 홈 대신 시작 화면(/start)으로 가요.
import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { isOnboarded } from "../lib/onboarding";

export const SPLASH_MS = 2000; // 첫 화면을 보여주는 시간 (2초)

export default function Splash() {
  const navigate = useNavigate();
  const next = useCallback(
    () => navigate(isOnboarded() ? "/home" : "/start", { replace: true }),
    [navigate],
  );

  useEffect(() => {
    const timer = setTimeout(next, SPLASH_MS);
    return () => clearTimeout(timer);
  }, [next]);

  return (
    <button type="button" className="splash" onClick={next} aria-label="CupFit 첫 화면, 누르면 넘어가요">
      <img src={`${import.meta.env.BASE_URL}splash.png`} alt="CupFit 카페 생산·발주 비서 — 감 말고, 내일 몇 개." />
    </button>
  );
}

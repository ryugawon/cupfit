// 시작 화면이 '사라지면서 다음 화면으로 넘어가는' 규칙 (PC·모바일 공통)
//
// - 화면 아무 곳 / 메인 버튼 / Enter → 시작
//     처음 쓰는 사람 → /onboarding/menu,  온보딩을 끝낸 사람 → /home
// - '샘플 카페로 먼저 둘러보기' → 같은 효과 뒤 샘플 데이터를 넣고 /home
// - 효과 중에 여러 번 눌러도 한 번만 실행돼요
// - 다음 화면은 살짝 페이드인 (state.fadeIn)
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { isOnboarded, markOnboarded } from "./onboarding";

export type IntroExit = {
  leaving: boolean; // 사라지는 효과 중인지
  reducedMotion: boolean; // 컴퓨터의 '동작 줄이기' 설정
  error: string;
  start: () => void; // 기본 시작
  startSample: () => void; // 샘플 카페로 시작
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useIntroExit(durationMs: number): IntroExit {
  const navigate = useNavigate();
  const running = useRef(false); // 한 번만 실행되게 막는 표시
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [reducedMotion] = useState(prefersReducedMotion);

  const go = (to: string) => navigate(to, { state: { fadeIn: true } });

  const start = useCallback(() => {
    if (running.current) return;
    running.current = true;
    setError("");
    setLeaving(true);
    setTimeout(() => go(isOnboarded() ? "/home" : "/onboarding/menu"), durationMs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  const startSample = useCallback(() => {
    if (running.current) return;
    running.current = true;
    setError("");
    setLeaving(true);
    // 효과와 샘플 넣기를 동시에 하고, 둘 다 끝나면 이동
    Promise.all([api.loadSample(), wait(durationMs)])
      .then(() => {
        markOnboarded();
        go("/home");
      })
      .catch((e: Error) => {
        // 실패하면(예: 내 가게 데이터가 이미 있음) 화면을 되돌리고 안내해요
        running.current = false;
        setLeaving(false);
        setError(e.message);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  // Enter 키로 시작. 단, 버튼·링크 위에서 누른 Enter는 그 버튼이 처리해요.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const target = e.target;
      if (target instanceof Element && target.closest("button, a, input, select, textarea")) return;
      start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [start]);

  return { leaving, reducedMotion, error, start, startSample };
}

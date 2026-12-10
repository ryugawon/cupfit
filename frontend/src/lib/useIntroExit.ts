// 시작 화면이 '사라지면서 다음 화면으로 넘어가는' 규칙 (PC·모바일 공통)
//
// - 화면 아무 곳 / 메인 버튼 / Enter → 시작
//     처음 쓰는 사람 → /onboarding/menu,  온보딩을 끝낸 사람 → /home
// - '샘플 카페로 먼저 둘러보기' → 같은 효과 뒤 샘플 데이터를 넣고 /home
// - 효과 중에 여러 번 눌러도 한 번만 실행돼요
// - 시작 화면(Welcome)에서 한 번만 불러 써요. 그래서 모바일↔PC를 바꿔도(화면 모양만 바뀜)
//   이 상태는 그대로라서 효과가 새로 실행되거나 01이 잘못 사라지지 않아요.
// - 다음 화면으로 넘어가는 순간 '이번 방문에 01을 지남'으로 기억해요
// - 다음 화면은 살짝 페이드인 (state.fadeIn)
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { markIntroSeen, pathAfterIntro } from "./intro";
import { markOnboarded } from "./onboarding";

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

  // 효과 시간: 누른 순간의 화면(모바일/PC) 기준. 도중에 모드를 바꿔도 이미 시작한 효과는 그대로 끝나요.
  const duration = useRef(durationMs);
  duration.current = durationMs;

  const go = (to: string) => {
    markIntroSeen();
    // replace: 뒤로 가기로 01에 돌아오지 않게
    navigate(to, { replace: true, state: { fadeIn: true } });
  };

  const start = useCallback(() => {
    if (running.current) return;
    running.current = true;
    setError("");
    setLeaving(true);
    setTimeout(() => go(pathAfterIntro()), duration.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startSample = useCallback(() => {
    if (running.current) return;
    running.current = true;
    setError("");
    setLeaving(true);
    // 효과와 샘플 넣기를 동시에 하고, 둘 다 끝나면 이동
    Promise.all([api.loadSample(), wait(duration.current)])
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
  }, []);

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

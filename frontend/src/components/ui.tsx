// 여러 화면에서 같이 쓰는 작은 부품들
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { percentOf } from "../lib/format";

export function Header(props: { eyebrow?: string; title: string; back?: { to: string; label: string }; right?: ReactNode }) {
  return (
    <div className="header">
      <div>
        {props.back && <Link className="back" to={props.back.to}>‹ {props.back.label}</Link>}
        {props.eyebrow && <p className="eyebrow">{props.eyebrow}</p>}
        <h1 className="title">{props.title}</h1>
      </div>
      {props.right}
    </div>
  );
}

export function Card(props: { title?: ReactNode; meta?: ReactNode; tone?: "mint" | "warn"; children?: ReactNode }) {
  return (
    <section className={`card ${props.tone ?? ""}`}>
      {(props.title || props.meta) && (
        <div className="card-head">
          {props.title && <h2 className="card-title">{props.title}</h2>}
          {props.meta && <span className="card-meta">{props.meta}</span>}
        </div>
      )}
      {props.children}
    </section>
  );
}

/** −/+ 버튼으로 숫자 고르기 (0 아래로는 안 내려가요) */
export function Stepper(props: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="stepper">
      <button type="button" aria-label={`${props.label} 줄이기`} onClick={() => props.onChange(Math.max(0, props.value - 1))}>−</button>
      <output aria-label={`${props.label} 수량`}>{props.value}</output>
      <button type="button" aria-label={`${props.label} 늘리기`} onClick={() => props.onChange(props.value + 1)}>+</button>
    </div>
  );
}

/** 예측 범위 막대: 연한 띠 = 최소~최대, 진한 막대 = 추천 수량 */
export function RangeBar(props: { low: number; high: number; value: number; scaleMax: number }) {
  const left = percentOf(props.low, props.scaleMax);
  const right = percentOf(props.high, props.scaleMax);
  return (
    <div className="rangebar" role="img" aria-label={`예측 범위 ${props.low}~${props.high}, 추천 ${props.value}`}>
      <div className="band" data-testid="band" style={{ left: `${left}%`, width: `${Math.max(right - left, 2)}%` }} />
      <div className="mark" data-testid="mark" style={{ left: `${percentOf(props.value, props.scaleMax)}%` }} />
    </div>
  );
}

export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="progress" aria-label={`${step} / ${total} 단계`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < step ? "on" : ""} />)}
    </div>
  );
}

/** 3초 넘게 걸리면 덧붙이는 안내 (무료 서버는 쉬다가 깨어나는 데 최대 1분쯤 걸려요) */
export const SLOW_LOADING_MS = 3000;

export function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_LOADING_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p className="loading" role="status">
      불러오는 중…
      {slow && <><br /><small>서버를 깨우는 중이에요. 처음 열 때는 1분쯤 걸릴 수 있어요.</small></>}
    </p>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return <p className="notice" role="alert">{message}</p>;
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [message, onDone]);
  return <div className="toast" role="status">{message}</div>;
}

/** 화면이 열릴 때 서버에서 데이터를 한 번 불러오는 도우미 */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let alive = true;
    load()
      .then((d) => alive && setData(d))
      .catch((e: Error) => alive && setError(e.message));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, reload };
}

export function CupLogo({ size = 40 }: { size?: number }) {
  return <img src={`${import.meta.env.BASE_URL}cup.svg`} width={size} height={size} alt="" />;
}
